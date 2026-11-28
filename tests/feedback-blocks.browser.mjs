import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";

const PORT = 4194;
const PREVIEW_PORT = 4195;
const HARNESS_PORT = 4196;
const CDP_PORT = 9244;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const NPM_BIN = fs.existsSync("/home/leogoecking/.local/share/mise/shims/npm")
  ? "/home/leogoecking/.local/share/mise/shims/npm"
  : "npm";

const repoRoot = process.cwd();
const screenshotsDir = path.join(repoRoot, "docs", "screenshots");
const tempDataDir = `/tmp/accio-fb-data-${process.pid}`;
const exportExtractDir = `/tmp/accio-fb-export-${process.pid}`;
const chromeProfileDir = `/tmp/accio-fb-chrome-${process.pid}`;

fs.mkdirSync(screenshotsDir, { recursive: true });
fs.mkdirSync(tempDataDir, { recursive: true });
fs.mkdirSync(exportExtractDir, { recursive: true });
fs.mkdirSync(chromeProfileDir, { recursive: true });

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await wait(150);
  }
  throw new Error(`Timeout waiting for ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.errors = [];
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });

    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === "Runtime.exceptionThrown") {
        const details = msg.params?.exceptionDetails;
        this.errors.push(
          `Runtime.exceptionThrown: ${details?.text || ""} ${details?.exception?.description || ""}`
        );
      } else if (
        msg.method === "Runtime.consoleAPICalled" &&
        msg.params?.type === "error"
      ) {
        const text = (msg.params.args || [])
          .map((arg) => arg.value ?? arg.description ?? "")
          .join(" ");
        this.errors.push(`console.error: ${text}`);
      }
    });

    await this.send("Page.enable");
    await this.send("Runtime.enable");
    await this.send("DOM.enable");
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(
        `Eval error: ${res.exceptionDetails.text} ${res.exceptionDetails.exception?.description || ""}`
      );
    }
    return res.result?.value;
  }

  async pressKey(key, code, virtualKeyCode, text) {
    await this.send("Page.bringToFront");
    await this.send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key,
      code,
      ...(text ? { text, unmodifiedText: text } : {}),
      windowsVirtualKeyCode: virtualKeyCode,
      nativeVirtualKeyCode: virtualKeyCode,
    });
    await this.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key,
      code,
      windowsVirtualKeyCode: virtualKeyCode,
      nativeVirtualKeyCode: virtualKeyCode,
    });
  }

  async waitFor(predicateExpr, timeoutMs = 15000, label = "condition") {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ok = await this.eval(`Boolean(${predicateExpr})`);
      if (ok) return;
      await wait(150);
    }
    throw new Error(`Timeout waiting for ${label}: ${predicateExpr}`);
  }

  async setViewport(width, height, mobile = false) {
    await this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile,
    });
    await wait(300);
  }

  async goto(url) {
    await this.send("Page.navigate", { url });
    await this.waitFor(
      `document.readyState === 'complete'`,
      15000,
      `navigate ${url}`
    );
    await wait(450);
  }

  async screenshot(filename, fullPage = false) {
    await wait(350);
    const { data } = await this.send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      ...(fullPage ? { captureBeyondViewport: true } : {}),
    });
    const outPath = path.join(screenshotsDir, filename);
    fs.writeFileSync(outPath, Buffer.from(data, "base64"));
    return outPath;
  }

  close() {
    this.ws.close();
  }
}

async function createProject(templateId, name) {
  const res = await fetch(`${BASE_URL}/?index`, {
    method: "POST",
    body: new URLSearchParams({ intent: "create", templateId, name }),
    redirect: "manual",
  });
  const location = res.headers.get("location");
  assert.match(location ?? "", /^\/play\/proj-/);
  const id = location.split("/").at(-1);
  const zipRes = await fetch(`${BASE_URL}/projects/${id}/export`);
  assert.equal(zipRes.status, 200);
  const zip = await JSZip.loadAsync(Buffer.from(await zipRes.arrayBuffer()));
  const design = JSON.parse(await zip.file("design.json").async("string"));
  return { id, design };
}

async function saveProject(id, data, name) {
  const res = await fetch(`${BASE_URL}/play/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, data }),
  });
  assert.equal(res.status, 200);
}

function buildFeedbackCompositionDoc(baseData) {
  const doc = structuredClone(baseData);
  doc.root.props.title = "Central de Feedback e Disponibilidade";
  doc.root.props.layoutWidth = { mode: "fluid" };
  doc.root.props.navigationMode = "sidebar";

  doc.content = [
    {
      type: "AppSidebar",
      props: {
        id: "fb-shell",
        brandName: "Núcleo Gestão",
        brandSubtitle: "Confiabilidade e Estados",
        brandIcon: "layers",
        bordered: true,
        groups: [
          {
            title: "Monitoramento e Avisos",
            items: [
              {
                label: "Estado geral",
                url: "#status",
                icon: "activity",
                badge: "4",
                active: true,
              },
              {
                label: "Alertas ativos",
                url: "#alertas",
                icon: "bell",
                badge: "1",
                active: false,
              },
            ],
          },
        ],
        user: {
          name: "Carla Mendes",
          role: "Engenharia de Operação",
          initials: "CM",
        },
        content: [
          {
            type: "PageHeader",
            props: {
              id: "fb-header",
              title: "Feedback, Estados e Disponibilidade",
              subtitle:
                "Comunicação de alertas, estados vazios, carregamento, confirmação segura e saúde declarada de serviços.",
              badge: {
                label: "Fase 8.4",
                url: "",
                variant: "secondary",
              },
              actions: [
                {
                  label: "Atualizar visão",
                  url: "#atualizar",
                  variant: "outline",
                  size: "default",
                  icon: "activity",
                },
              ],
              showSeparator: true,
              padding: { top: "none", bottom: "small" },
            },
          },
          {
            type: "AlertBanner",
            props: {
              id: "fb-alert",
              status: "warning",
              variant: "default",
              title: "Janela de manutenção programada para sábado",
              description:
                "A conciliação em lote ficará pausada das 02h às 03h (horário de Brasília) sem perda de fila.",
              icon: "none",
              actionLabel: "Ver cronograma",
              actionUrl: "",
              actionTone: "primary",
              secondaryActionLabel: "Detalhes técnicos",
              secondaryActionUrl: "",
              dismissible: true,
              padding: { top: "none", bottom: "small" },
            },
          },
          {
            type: "DashboardGrid",
            props: {
              id: "fb-top-grid",
              columns: "2",
              gap: "md",
              padding: { top: "none", bottom: "small" },
              items: [
                {
                  type: "EmptyState",
                  props: {
                    id: "fb-empty",
                    preset: "no-records",
                    variant: "centered",
                    icon: "inbox",
                    badgeLabel: "Sem registros",
                    title: "Nenhuma fatura encontrada neste filtro",
                    description:
                      "Ajuste o período selecionado ou crie um novo lançamento manual para esta competência.",
                    primaryActionLabel: "Novo lançamento",
                    primaryActionUrl: "",
                    primaryActionTone: "primary",
                    secondaryActionLabel: "Limpar filtros",
                    secondaryActionUrl: "",
                    padding: { top: "none", bottom: "none" },
                  },
                },
                {
                  type: "LoadingState",
                  props: {
                    id: "fb-loading",
                    loading: true,
                    mode: "bars",
                    size: "md",
                    title: "Sincronizando dados operacionais",
                    message:
                      "Aguarde enquanto os registros são consultados na integração de destino.",
                    itemCount: 3,
                    columns: 4,
                    padding: { top: "none", bottom: "none" },
                  },
                },
              ],
            },
          },
          {
            type: "ConfirmationDialog",
            props: {
              id: "fb-confirm",
              variant: "destructive",
              triggerLabel: "Revogar chave de API",
              triggerTone: "destructive",
              icon: "none",
              title: "Confirmar revogação da credencial?",
              description:
                "Integrações ativas que utilizam esta chave deixarão de autenticar até que um novo segredo seja configurado.",
              confirmLabel: "Revogar credencial",
              cancelLabel: "Manter chave",
              previewInEditor: true,
              disabled: false,
              padding: { top: "none", bottom: "small" },
            },
          },
          {
            type: "SystemStatus",
            props: {
              id: "fb-status",
              title: "Disponibilidade de Integrações",
              description:
                "Visão consolidada de disponibilidade declarada dos serviços críticos da operação.",
              lastUpdated: "Atualizado há 2 min",
              variant: "default",
              showLatency: true,
              showLastUpdated: true,
              services: [
                {
                  id: "api-pagamentos",
                  name: "Gateway de Pagamentos",
                  status: "operational",
                  latencyMs: 84,
                  updatedAt: "16:58",
                  incidentDescription: "",
                },
                {
                  id: "emissor-nf",
                  name: "Emissor Fiscal Estadual (SEFAZ)",
                  status: "degraded",
                  latencyMs: 640,
                  updatedAt: "16:55",
                  incidentDescription:
                    "Tempo de resposta acima do normal; fila de contingência mantendo emissões.",
                },
                {
                  id: "webhooks-erp",
                  name: "Webhooks ERP Corporativo",
                  status: "maintenance",
                  latencyMs: 120,
                  updatedAt: "16:40",
                  incidentDescription:
                    "Reindexação programada sem impacto em entregas críticas.",
                },
                {
                  id: "portal-clientes",
                  name: "Portal de Autoatendimento",
                  status: "operational",
                  latencyMs: 52,
                  updatedAt: "16:59",
                  incidentDescription: "",
                },
              ],
              padding: { top: "none", bottom: "none" },
            },
          },
        ],
      },
    },
  ];
  return doc;
}

async function main() {
  const server = spawn(
    path.join(repoRoot, "node_modules", ".bin", "react-router-serve"),
    [path.join(repoRoot, "build", "server", "index.js")],
    {
      cwd: repoRoot,
      env: { ...process.env, PORT: String(PORT), ACCIO_DATA_DIR: tempDataDir },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  const chrome = spawn(
    "/usr/bin/chromium",
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${chromeProfileDir}`,
      "about:blank",
    ],
    { cwd: repoRoot, stdio: ["ignore", "pipe", "pipe"] }
  );

  let client;
  try {
    await waitForHttp(`${BASE_URL}/`);
    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const targets = await (
      await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)
    ).json();
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    client = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await client.connect();
    await client.setViewport(1440, 900, false);

    // 1. Individual 5 blocks + 5 loading modes + prefers-reduced-motion + ConfirmationDialog Escape/Cancel/Confirm/focus + long strings mobile
    const solo = await createProject("em-branco", "Feedback Individual");
    const soloDoc = structuredClone(solo.design);
    soloDoc.content = [
      {
        type: "AlertBanner",
        props: {
          id: "ab-error",
          status: "error",
          variant: "default",
          title: "Falha ao processar remessa fiscal",
          description: "Endpoint de retorno recusou assinatura digital.",
          actionLabel: "Reenviar lote",
          dismissible: true,
        },
      },
      {
        type: "AlertBanner",
        props: {
          id: "ab-info",
          status: "info",
          variant: "compact",
          title: "Sincronização automática habilitada",
          dismissible: false,
        },
      },
      {
        type: "EmptyState",
        props: {
          id: "es-compact",
          preset: "no-results",
          variant: "compact",
          title: "",
          description: "",
          primaryActionLabel: "Limpar busca",
          secondaryActionLabel: "Exportar tudo",
        },
      },
      {
        type: "LoadingState",
        props: { id: "ls-spinner", loading: true, mode: "spinner", size: "sm", title: "Spinner", message: "Aguarde..." },
      },
      {
        type: "LoadingState",
        props: { id: "ls-bars", loading: true, mode: "bars", size: "md", title: "Barras", message: "Consultando..." },
      },
      {
        type: "LoadingState",
        props: { id: "ls-cards", loading: true, mode: "cards", itemCount: 3, title: "Cards", message: "" },
      },
      {
        type: "LoadingState",
        props: { id: "ls-table", loading: true, mode: "table", itemCount: 2, columns: 3, title: "Tabela", message: "" },
      },
      {
        type: "LoadingState",
        props: { id: "ls-list", loading: true, mode: "list", itemCount: 2, title: "Lista", message: "" },
      },
      {
        type: "LoadingState",
        props: { id: "ls-done", loading: false, mode: "spinner" },
      },
      {
        type: "ConfirmationDialog",
        props: {
          id: "cd-solo",
          variant: "neutral",
          triggerLabel: "Arquivar registro",
          title: "Arquivar registro operacional?",
          description: "Esta confirmação é demonstrativa e reversível no sistema real.",
          confirmLabel: "Confirmar arquivamento",
          cancelLabel: "Voltar",
        },
      },
      {
        type: "SystemStatus",
        props: {
          id: "ss-long",
          title: "IntegracaoCorporativaUltraExtensaSemQuebraDeLinhaParaTesteDeContainer",
          variant: "compact",
          services: [
            {
              id: "svc-ext",
              name: "MicroservicoSuperExtensoSemEspacosParaValidacaoDeResponsividadeMobile",
              status: "degraded",
              latencyMs: 740,
              incidentDescription: "TokenTrace: protocolo-degradacao-contínua-0000123456789abcdefghijklmnopqrstuvwxyz",
            },
          ],
        },
      },
    ];
    await saveProject(solo.id, soloDoc, "Feedback Individual");
    await client.goto(`${BASE_URL}/projects/${solo.id}`);
    await client.waitFor(
      `document.body.innerText.includes('Falha ao processar remessa fiscal')
        && document.body.innerText.includes('Nenhum resultado encontrado')
        && document.body.innerText.includes('Arquivar registro')`,
      10000,
      "Solo 8.4 blocks rendered"
    );

    // AlertBanner ARIA & dismiss/restore
    assert.equal(await client.eval(`document.querySelector('[data-alert-status="error"]')?.getAttribute('role')`), "alert");
    assert.equal(await client.eval(`document.querySelector('[data-alert-status="info"]')?.getAttribute('role')`), "status");
    await client.eval(`document.querySelector('[data-alert-status="error"] [data-slot="rich-button"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('[data-slot="alert-demo-status"]'))`, 3000, "AlertBanner action status");
    await client.eval(`document.querySelector('[data-slot="alert-dismiss"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('[data-slot="alert-banner-dismissed"]'))`, 3000, "AlertBanner dismissed");
    await client.eval(`document.querySelector('[data-slot="alert-restore"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('[data-alert-status="error"]'))`, 3000, "AlertBanner restored");

    // EmptyState demo action
    await client.eval(`document.querySelector('[data-empty-preset="no-results"] [data-slot="rich-button"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('[data-slot="empty-state-demo-status"]'))`, 3000, "EmptyState demo status");

    // All 5 LoadingState modes + prefers-reduced-motion check
    const loadingModes = await client.eval(
      `Array.from(document.querySelectorAll('[data-loading-mode]')).map(el => el.getAttribute('data-loading-mode'))`
    );
    assert.deepEqual(loadingModes, ["spinner", "bars", "cards", "table", "list"]);

    await client.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    await wait(120);
    const reducedAnimations = await client.eval(`({
      spinner: getComputedStyle(document.querySelector('[data-slot="spinner"] svg')).animationName,
      bars: getComputedStyle(document.querySelector('[data-slot="bars-spinner"] > span')).animationName,
      skeleton: getComputedStyle(document.querySelector('[data-slot="skeleton"]')).animationName,
    })`);
    assert.deepEqual(reducedAnimations, {
      spinner: "none",
      bars: "none",
      skeleton: "none",
    });
    await client.send("Emulation.setEmulatedMedia", { features: [] });

    // ConfirmationDialog: Escape, Cancel, Confirm & focus restoration on trigger
    await client.eval(`document.querySelector('[data-slot="confirmation-trigger"]').focus()`);
    await client.eval(`document.querySelector('[data-slot="confirmation-trigger"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('[role="alertdialog"]'))`, 3000, "Dialog opened for Escape test");
    await client.pressKey("Escape", "Escape", 27);
    await client.waitFor(`!document.querySelector('[role="alertdialog"]')`, 3000, "Dialog closed on Escape");
    assert.equal(
      await client.eval(`document.activeElement?.getAttribute('data-slot')`),
      "confirmation-trigger",
      "Focus must return to trigger on Escape"
    );

    await client.eval(`document.querySelector('[data-slot="confirmation-trigger"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('[data-slot="confirmation-cancel"]'))`, 3000, "Dialog reopened for Cancel");
    await client.eval(`document.querySelector('[data-slot="confirmation-cancel"]').click()`);
    await client.waitFor(`!document.querySelector('[role="alertdialog"]')`, 3000, "Dialog closed on Cancel");
    assert.equal(
      await client.eval(`document.activeElement?.getAttribute('data-slot')`),
      "confirmation-trigger",
      "Focus must return to trigger on Cancel"
    );

    await client.eval(`document.querySelector('[data-slot="confirmation-trigger"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('[data-slot="confirmation-confirm"]'))`, 3000, "Dialog reopened for Confirm");
    await client.eval(`document.querySelector('[data-slot="confirmation-confirm"]').click()`);
    await client.waitFor(
      `!document.querySelector('[role="alertdialog"]') && Boolean(document.querySelector('[data-slot="confirmation-demo-status"]'))`,
      3000,
      "Dialog confirmed demo outcome"
    );
    assert.equal(
      await client.eval(`document.activeElement?.getAttribute('data-slot')`),
      "confirmation-trigger",
      "Focus must return to trigger on Confirm"
    );

    // Narrow 390x844 long text wrapping
    await client.setViewport(390, 844, true);
    const soloOverflow = await client.eval(
      `document.documentElement.scrollWidth - document.documentElement.clientWidth`
    );
    assert.ok(soloOverflow <= 0, `Solo 8.4 mobile overflow: ${soloOverflow}`);
    console.log("✔ Individual 8.4 blocks, prefers-reduced-motion, AlertDialog Escape/Cancel/Confirm focus & mobile wrapping verified");

    // 2. Full 5-block composition across Experimentar, Editar, Apresentar & Exported
    await client.setViewport(1440, 900, false);
    const comp = await createProject("em-branco", "Painel Feedback e Estados");
    const compDoc = buildFeedbackCompositionDoc(comp.design);
    await saveProject(comp.id, compDoc, "Painel Feedback e Estados");

    // Experimentar: Ocean Breeze Dark + 3 densities + ConfirmationDialog portal inside iframe
    await client.goto(`${BASE_URL}/play/${comp.id}`);
    await client.waitFor(
      `(() => {
        const doc = document.querySelector('[data-testid="playground-preview-iframe"]')?.contentDocument;
        return doc?.body?.innerText.includes('Janela de manutenção programada')
          && doc?.body?.innerText.includes('Disponibilidade de Integrações');
      })()`,
      15000,
      "Playground iframe rendered all 5 feedback blocks"
    );

    await client.eval(`document.querySelector('[data-testid="preset-option-ocean-breeze"]').click()`);
    await client.eval(`document.querySelector('[data-testid="playground-mode-toggle"]').click()`);
    await client.eval(`Array.from(document.querySelectorAll('aside button')).find(b => b.textContent.includes('Estrutura e estilo')).click()`);
    await client.waitFor(`document.querySelector('[data-testid="density-compact"]')`, 5000, "Density controls");

    for (const d of ["compact", "comfortable", "default"]) {
      await client.eval(`document.querySelector('[data-testid="density-${d}"]').click()`);
      await client.waitFor(
        `document.querySelector('[data-testid="playground-preview-iframe"]').contentDocument.querySelector('[data-accio-theme]')?.getAttribute('data-density') === '${d}'`,
        5000,
        `Density ${d}`
      );
    }

    // Verify AlertDialog opens inside the iframe portal container (NOT parent document) & closes cleanly on Escape
    await client.eval(`(() => {
      const iframeDoc = document.querySelector('[data-testid="playground-preview-iframe"]').contentDocument;
      iframeDoc.querySelector('[data-slot="confirmation-trigger"]').click();
    })()`);
    await client.waitFor(
      `Boolean(document.querySelector('[data-testid="playground-preview-iframe"]').contentDocument.querySelector('[role="alertdialog"]'))`,
      3000,
      "ConfirmationDialog portalized inside Playground iframe"
    );
    assert.equal(
      await client.eval(`Boolean(document.querySelector('[role="alertdialog"]'))`),
      false,
      "AlertDialog must NOT portal into parent host document outside iframe"
    );
    await client.pressKey("Escape", "Escape", 27);
    await client.waitFor(
      `!document.querySelector('[data-testid="playground-preview-iframe"]').contentDocument.querySelector('[role="alertdialog"]')`,
      3000,
      "Iframe AlertDialog closed on Escape"
    );

    const iframeOverflow = await client.eval(`(() => {
      const doc = document.querySelector('[data-testid="playground-preview-iframe"]').contentDocument;
      return doc.documentElement.scrollWidth - doc.documentElement.clientWidth;
    })()`);
    assert.ok(iframeOverflow <= 0, `Playground iframe overflow: ${iframeOverflow}`);
    await client.screenshot("feedback-composition-dark.png");
    console.log("✔ Playground Dark Ocean Breeze, 3 densities & iframe AlertDialog portal verified + screenshot saved");

    // Reset back to Default Light & save
    await client.eval(`Array.from(document.querySelectorAll('aside button')).find(b => b.textContent.includes('Temas')).click()`);
    await client.waitFor(`document.querySelector('[data-testid="preset-option-default"]')`, 5000, "Themes tab");
    await client.eval(`document.querySelector('[data-testid="preset-option-default"]').click()`);
    await client.eval(`document.querySelector('[data-testid="playground-mode-toggle"]').click()`);
    await client.eval(`document.querySelector('[data-testid="playground-save-button"]').click()`);
    await client.waitFor(
      `document.querySelector('[data-testid="playground-save-button"]').innerText.includes('Salvo')`,
      5000,
      "Saved light composition"
    );

    // Editar (Puck): category "Feedback e estados", inline preview, guard against involuntary dismiss/portal, live edit
    await client.goto(`${BASE_URL}/projects/${comp.id}/edit`);
    await client.waitFor(
      `(() => {
        const f = document.querySelector('#preview-frame');
        const text = document.body.textContent || '';
        return text.includes('Feedback e estados')
          && text.includes('Banner de Alerta')
          && text.includes('Diálogo de Confirmação')
          && f?.contentDocument?.body?.innerText.includes('Disponibilidade de Integrações');
      })()`,
      15000,
      "Edit mode rendered Feedback e estados category"
    );

    const editorGuardCheck = await client.eval(`(() => {
      const doc = document.querySelector('#preview-frame').contentDocument;
      doc.querySelector('[data-slot="alert-dismiss"]')?.click();
      doc.querySelector('[data-slot="confirmation-trigger"]')?.click();
      return {
        hasInlinePreview: Boolean(doc.querySelector('[data-slot="confirmation-editor-preview"]')),
        hasAlertDialogModal: Boolean(doc.querySelector('[role="alertdialog"]')) || Boolean(document.querySelector('[role="alertdialog"]')),
        alertStillPresent: Boolean(doc.querySelector('[data-alert-status="warning"]')),
        hasDismissedBanner: Boolean(doc.querySelector('[data-slot="alert-banner-dismissed"]')),
      };
    })()`);
    assert.deepEqual(editorGuardCheck, {
      hasInlinePreview: true,
      hasAlertDialogModal: false,
      alertStillPresent: true,
      hasDismissedBanner: false,
    });

    await client.eval(`(() => {
      const f = document.querySelector('#preview-frame');
      const target = [...f.contentDocument.querySelectorAll('[data-puck-component]')].find(el => el.dataset.puckComponent?.includes('fb-status'));
      target?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    })()`);
    await client.waitFor(
      `Array.from(document.querySelectorAll('input')).some(el => el.value === 'Disponibilidade de Integrações' && el.offsetParent !== null)`,
      5000,
      "SystemStatus fields opened in Puck editor"
    );
    await client.eval(`(() => {
      const input = Array.from(document.querySelectorAll('input')).find(el => el.value === 'Disponibilidade de Integrações' && el.offsetParent !== null);
      input.focus();
      input._valueTracker?.setValue('');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'Disponibilidade Atualizada no Editor');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await client.waitFor(
      `document.querySelector('#preview-frame').contentDocument.body.innerText.includes('Disponibilidade Atualizada no Editor')`,
      5000,
      "Edited property reflected live inside Puck preview"
    );
    console.log("✔ Edit mode category, inline confirmation preview, involuntary-action guard & live edit verified");

    // Apresentar (1440x900) & Mobile (390x844)
    await client.goto(`${BASE_URL}/projects/${comp.id}`);
    await client.waitFor(
      `document.body.innerText.includes('Janela de manutenção programada') && document.body.innerText.includes('Disponibilidade de Integrações')`,
      10000,
      "Present mode rendered composition"
    );

    const presentMetrics = await client.eval(`(async () => {
      await document.fonts.ready;
      const scope = document.querySelector('[data-accio-theme]');
      const css = getComputedStyle(scope);
      return {
        mode: scope.dataset.themeMode,
        preset: scope.dataset.themePreset,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        text: scope.textContent.replace(/\\s+/g, ' ').trim(),
        bg: css.backgroundColor,
        fg: css.color,
      };
    })()`);
    assert.ok(presentMetrics.overflow <= 0, `Present overflow: ${presentMetrics.overflow}`);
    await client.screenshot("feedback-composition-light.png", true);

    await client.setViewport(390, 844, true);
    await wait(350);
    const mobileOverflow = await client.eval(
      `document.documentElement.scrollWidth - document.documentElement.clientWidth`
    );
    assert.ok(mobileOverflow <= 0, `Mobile overflow: ${mobileOverflow}`);
    await client.screenshot("feedback-mobile.png");
    console.log("✔ Present mode & Mobile 390x844 verified + screenshots saved");

    // 3. Export ZIP and run standalone frontend outside AccioDesign
    const zipRes = await fetch(`${BASE_URL}/projects/${comp.id}/export`);
    const archivePath = path.join(exportExtractDir, "feedback.zip");
    fs.writeFileSync(archivePath, Buffer.from(await zipRes.arrayBuffer()));
    execFileSync("unzip", ["-q", archivePath, "-d", exportExtractDir]);

    const exportedFrontend = path.join(exportExtractDir, "frontend");
    assert.ok(
      fs.existsSync(path.join(exportedFrontend, "licenses/LICENSE-SPELLUI-MIT.txt")),
      "Exported frontend must include LICENSE-SPELLUI-MIT.txt"
    );
    for (const rel of [
      "src/components/ui/alert.tsx",
      "src/components/ui/alert-dialog.tsx",
      "src/components/ui/spinner.tsx",
      "src/components/ui/bars-spinner.tsx",
      "src/components/ui/rich-button.tsx",
    ]) {
      assert.ok(fs.existsSync(path.join(exportedFrontend, rel)), `Missing exported primitive: ${rel}`);
    }
    const exportedPkg = JSON.parse(
      fs.readFileSync(path.join(exportedFrontend, "package.json"), "utf8")
    );
    assert.equal("recharts" in exportedPkg.dependencies, false);
    assert.equal("@puckeditor/core" in exportedPkg.dependencies, false);

    for (const args of [
      ["install", "--no-audit", "--no-fund"],
      ["run", "typecheck"],
      ["run", "build"],
    ]) {
      const result = spawnSync(NPM_BIN, args, {
        cwd: exportedFrontend,
        encoding: "utf8",
        maxBuffer: 10 * 1024 * 1024,
      });
      if (result.status !== 0) {
        throw new Error(`Exported frontend failed on npm ${args.join(" ")}:\n${result.stdout}\n${result.stderr}`);
      }
    }
    console.log("✔ Standalone exported frontend installed, typechecked and built outside repo");

    const previewServer = spawn(
      process.execPath,
      [
        path.join(exportedFrontend, "node_modules/vite/bin/vite.js"),
        "preview",
        "--host",
        "127.0.0.1",
        "--port",
        String(PREVIEW_PORT),
        "--strictPort",
      ],
      { cwd: exportedFrontend, stdio: "ignore" }
    );
    try {
      const exportedUrl = `http://127.0.0.1:${PREVIEW_PORT}/`;
      await waitForHttp(exportedUrl);
      await client.setViewport(1440, 900, false);
      await client.goto(exportedUrl);
      await client.waitFor(
        `document.body.innerText.includes('Janela de manutenção programada') && document.body.innerText.includes('Disponibilidade de Integrações')`,
        10000,
        "Exported frontend rendered"
      );

      const exportedMetrics = await client.eval(`(async () => {
        await document.fonts.ready;
        const scope = document.querySelector('[data-accio-theme]');
        const css = getComputedStyle(scope);
        return {
          mode: scope.dataset.themeMode,
          preset: scope.dataset.themePreset,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          text: scope.textContent.replace(/\\s+/g, ' ').trim(),
          bg: css.backgroundColor,
          fg: css.color,
        };
      })()`);

      assert.deepStrictEqual(exportedMetrics, presentMetrics);
      await client.screenshot("feedback-exported-frontend.png", true);

      for (const [w, h, mobile] of [[768, 1024, false], [390, 844, true]]) {
        await client.setViewport(w, h, mobile);
        const overflow = await client.eval(
          `document.documentElement.scrollWidth - document.documentElement.clientWidth`
        );
        assert.ok(overflow <= 0, `Exported frontend overflow at ${w}x${h}: ${overflow}`);
      }
      console.log("✔ DOM metrics parity between Apresentar and Exported Frontend verified + screenshot saved");
    } finally {
      previewServer.kill("SIGTERM");
    }

    // 4. Verify controlled states & external property updates in exported React harness
    const harnessMain = `import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AlertBanner } from "~/puck/config/components/alert-banner/alert-banner";
import { ConfirmationDialog } from "~/puck/config/components/confirmation-dialog/confirmation-dialog";
import { LoadingState } from "~/puck/config/components/loading-state/loading-state";
import { SystemStatus, type SystemServiceItem } from "~/puck/config/components/system-status/system-status";
import "./theme.css";

declare global {
  interface Window {
    __fbHarness?: {
      finishLoading: () => void;
      setOutageStatus: () => void;
      openDialogExternally: () => void;
    };
    __fbEvents?: {
      confirmed: number;
      cancelled: number;
      openChanges: boolean[];
      dismissed: number;
    };
  }
}

window.__fbEvents = { confirmed: 0, cancelled: 0, openChanges: [], dismissed: 0 };

function Harness() {
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [services, setServices] = useState<SystemServiceItem[]>([
    { id: "s1", name: "API Central", status: "operational", latencyMs: 42 },
  ]);

  window.__fbHarness = {
    finishLoading: () => setLoading(false),
    setOutageStatus: () =>
      setServices([
        { id: "s1", name: "API Central", status: "operational", latencyMs: 42 },
        { id: "s2", name: "Gateway Fiscal", status: "outage", latencyMs: 0, incidentDescription: "Indisponível" },
      ]),
    openDialogExternally: () => setDialogOpen(true),
  };

  return (
    <div data-accio-theme="" data-theme-mode="light" data-theme-preset="default" className="min-h-screen space-y-6 bg-background p-6 text-foreground">
      <AlertBanner
        status="info"
        variant="default"
        title="Banner controlado"
        dismissible={true}
        dismissed={dismissed}
        onDismiss={() => {
          window.__fbEvents!.dismissed += 1;
          setDismissed(true);
        }}
      />
      <LoadingState loading={loading} mode="spinner" title="Carregando harness">
        <div data-slot="loaded-content">Conteúdo carregado com sucesso</div>
      </LoadingState>
      <ConfirmationDialog
        variant="destructive"
        triggerLabel="Executar exclusão"
        title="Confirmar operação controlada?"
        description="Teste de open controlado"
        confirmLabel="Confirmar"
        cancelLabel="Cancelar"
        open={dialogOpen}
        onOpenChange={(next) => {
          window.__fbEvents!.openChanges.push(next);
          setDialogOpen(next);
        }}
        onConfirm={() => {
          window.__fbEvents!.confirmed += 1;
        }}
        onCancel={() => {
          window.__fbEvents!.cancelled += 1;
        }}
      />
      <SystemStatus title="Status controlado" variant="default" services={services} />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Harness />);
`;
    fs.writeFileSync(path.join(exportedFrontend, "src", "main.tsx"), harnessMain, "utf8");
    for (const args of [["run", "typecheck"], ["run", "build"]]) {
      const result = spawnSync(NPM_BIN, args, {
        cwd: exportedFrontend,
        encoding: "utf8",
        maxBuffer: 10 * 1024 * 1024,
      });
      if (result.status !== 0) {
        throw new Error(`Harness failed on npm ${args.join(" ")}:\n${result.stdout}\n${result.stderr}`);
      }
    }

    const harnessServer = spawn(
      process.execPath,
      [
        path.join(exportedFrontend, "node_modules/vite/bin/vite.js"),
        "preview",
        "--host",
        "127.0.0.1",
        "--port",
        String(HARNESS_PORT),
        "--strictPort",
      ],
      { cwd: exportedFrontend, stdio: "ignore" }
    );
    try {
      const harnessUrl = `http://127.0.0.1:${HARNESS_PORT}/`;
      await waitForHttp(harnessUrl);
      await client.setViewport(1280, 800, false);
      await client.goto(harnessUrl);
      await client.waitFor(
        `document.body.innerText.includes('Banner controlado') && document.body.innerText.includes('Estado geral: Operacional')`,
        10000,
        "Controlled harness mounted"
      );

      // AlertBanner controlled dismiss
      await client.eval(`document.querySelector('[data-slot="alert-dismiss"]').click()`);
      await client.waitFor(`!document.querySelector('[data-alert-status="info"]')`, 3000, "Controlled AlertBanner dismissed");

      // LoadingState controlled loading -> false
      await client.eval(`window.__fbHarness.finishLoading()`);
      await client.waitFor(
        `Boolean(document.querySelector('[data-slot="loaded-content"]'))`,
        3000,
        "LoadingState rendered children after loading=false"
      );

      // SystemStatus external update -> outage
      await client.eval(`window.__fbHarness.setOutageStatus()`);
      await client.waitFor(
        `document.querySelector('[data-slot="overall-status-badge"]').getAttribute('data-overall-status') === 'outage'`,
        3000,
        "SystemStatus derived overall outage state"
      );

      // ConfirmationDialog controlled open + cancel + confirm
      await client.eval(`window.__fbHarness.openDialogExternally()`);
      await client.waitFor(`Boolean(document.querySelector('[data-slot="confirmation-cancel"]'))`, 3000, "Controlled dialog opened externally");
      await client.eval(`document.querySelector('[data-slot="confirmation-cancel"]').click()`);
      await client.waitFor(`!document.querySelector('[role="alertdialog"]')`, 3000, "Controlled dialog cancelled");

      await client.eval(`document.querySelector('[data-slot="confirmation-trigger"]').click()`);
      await client.waitFor(`Boolean(document.querySelector('[data-slot="confirmation-confirm"]'))`, 3000, "Controlled dialog reopened");
      await client.eval(`document.querySelector('[data-slot="confirmation-confirm"]').click()`);
      await client.waitFor(`!document.querySelector('[role="alertdialog"]')`, 3000, "Controlled dialog confirmed");

      const events = await client.eval(`window.__fbEvents`);
      assert.equal(events.dismissed, 1);
      assert.equal(events.cancelled, 1);
      assert.equal(events.confirmed, 1);
      assert.deepEqual(events.openChanges, [false, true, false]);
      console.log("✔ Controlled props & external state updates verified in exported React harness");
    } finally {
      harnessServer.kill("SIGTERM");
    }

    assert.equal(client.errors.length, 0, `Browser errors:\n${client.errors.join("\n")}`);
    console.log("✔ ALL PHASE 8.4 BROWSER + EXPORT VALIDATIONS PASSED WITH 0 ERRORS!");
  } finally {
    if (client) client.close();
    server.kill("SIGTERM");
    chrome.kill("SIGTERM");
    await wait(500);
    fs.rmSync(tempDataDir, { recursive: true, force: true });
    fs.rmSync(exportExtractDir, { recursive: true, force: true });
    fs.rmSync(chromeProfileDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
