import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";

const PORT = 4191;
const PREVIEW_PORT = 4192;
const HARNESS_PORT = 4193;
const CDP_PORT = 9239;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const NPM_BIN = fs.existsSync("/home/leogoecking/.local/share/mise/shims/npm")
  ? "/home/leogoecking/.local/share/mise/shims/npm"
  : "npm";

const repoRoot = process.cwd();
const screenshotsDir = path.join(repoRoot, "docs", "screenshots");
const tempDataDir = `/tmp/accio-inter-data-${process.pid}`;
const exportExtractDir = `/tmp/accio-inter-export-${process.pid}`;
const chromeProfileDir = `/tmp/accio-inter-chrome-${process.pid}`;
const sampleFilesDir = `/tmp/accio-inter-files-${process.pid}`;

fs.mkdirSync(screenshotsDir, { recursive: true });
fs.mkdirSync(tempDataDir, { recursive: true });
fs.mkdirSync(exportExtractDir, { recursive: true });
fs.mkdirSync(chromeProfileDir, { recursive: true });
fs.mkdirSync(sampleFilesDir, { recursive: true });

const validPdfPath = path.join(sampleFilesDir, "comprovante.pdf");
const invalidExePath = path.join(sampleFilesDir, "script.exe");
const largePdfPath = path.join(sampleFilesDir, "muito-grande.pdf");
fs.writeFileSync(validPdfPath, "%PDF-1.4\n%Valid sample\n", "utf8");
fs.writeFileSync(invalidExePath, "MZ-not-allowed", "utf8");
fs.writeFileSync(largePdfPath, Buffer.alloc(1200 * 1024, 65));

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

function buildInteractionCompositionDoc(baseData) {
  const doc = structuredClone(baseData);
  doc.root.props.title = "Central de Formulários e Interação";
  doc.root.props.layoutWidth = { mode: "fluid" };
  doc.root.props.navigationMode = "sidebar";

  doc.content = [
    {
      type: "AppSidebar",
      props: {
        id: "inter-shell",
        brandName: "Núcleo Gestão",
        brandSubtitle: "Operação Interativa",
        brandIcon: "layers",
        bordered: true,
        groups: [
          {
            title: "Fluxos",
            items: [
              {
                label: "Acesso e cadastro",
                url: "#acesso",
                icon: "shield",
                badge: "3",
                active: true,
              },
              {
                label: "Preferências",
                url: "#preferencias",
                icon: "settings",
                badge: "",
                active: false,
              },
            ],
          },
        ],
        user: {
          name: "Beatriz Almeida",
          role: "Gestão Operacional",
          initials: "BA",
        },
        content: [
          {
            type: "PageHeader",
            props: {
              id: "inter-header",
              title: "Formulários, Configurações e Fluxos",
              subtitle:
                "Composição administrativa com acesso, preferências, anexos, etapas e ações rápidas.",
              badge: {
                label: "Fase 8.3",
                url: "",
                variant: "secondary",
              },
              actions: [
                {
                  label: "Documentação",
                  url: "#docs",
                  variant: "outline",
                  size: "default",
                  icon: "file-text",
                },
              ],
              showSeparator: true,
              padding: { top: "none", bottom: "small" },
            },
          },
          {
            type: "DashboardGrid",
            props: {
              id: "inter-top-grid",
              columns: "2",
              gap: "md",
              padding: { top: "none", bottom: "small" },
              items: [
                {
                  type: "AuthForm",
                  props: {
                    id: "inter-auth",
                    mode: "login",
                    allowModeSwitch: true,
                    variant: "default",
                    title: "Acesso ao Painel Administrativo",
                    description:
                      "Entre com suas credenciais ou alterne entre cadastro e recuperação.",
                    badgeLabel: "Seguro",
                    fields: [
                      {
                        label: "Nome completo",
                        name: "fullName",
                        type: "text",
                        placeholder: "Ex.: Beatriz Almeida",
                        required: true,
                        disabled: false,
                        appliesTo: "register",
                      },
                      {
                        label: "E-mail corporativo",
                        name: "email",
                        type: "email",
                        placeholder: "beatriz@empresa.com.br",
                        required: true,
                        disabled: false,
                        appliesTo: "all",
                      },
                      {
                        label: "Senha de acesso",
                        name: "password",
                        type: "password",
                        helperText: "Mínimo de 8 caracteres no sistema real.",
                        required: true,
                        disabled: false,
                        appliesTo: "auth",
                      },
                    ],
                    showRememberMe: true,
                    rememberMeLabel: "Manter sessão conectada neste dispositivo",
                    primaryButtonLabel: "Entrar no painel",
                    primaryButtonTone: "primary",
                    secondaryButtonLabel: "Esqueci minha senha",
                    secondaryButtonUrl: "",
                    disabled: false,
                    errorMessage: "",
                    emptyMessage: "Nenhum campo configurado.",
                    padding: { top: "none", bottom: "none" },
                  },
                },
                {
                  type: "SettingsPanel",
                  props: {
                    id: "inter-settings",
                    title: "Preferências do Workspace",
                    description: "Alertas operacionais, digests e auditoria.",
                    badgeLabel: "Ativo",
                    sections: [
                      {
                        id: "sec-alertas",
                        title: "Notificações operacionais",
                        description: "Regras aplicadas ao turno vigente.",
                        items: [
                          {
                            id: "sla-critico",
                            label: "Alertar SLA em risco",
                            description: "Notifica a equipe 15 min antes do vencimento.",
                            controlType: "switch",
                            checked: true,
                            disabled: false,
                          },
                          {
                            id: "resumo-diario",
                            label: "Resumo diário consolidado",
                            description: "Inclui indicadores financeiros às 18h.",
                            controlType: "checkbox",
                            checked: false,
                            disabled: false,
                          },
                          {
                            id: "frequencia",
                            label: "Periodicidade",
                            description: "Intervalo de geração dos relatórios.",
                            controlType: "select",
                            value: "diario",
                            options: "Imediato|imediato, Diário|diario, Semanal|semanal",
                            disabled: false,
                          },
                        ],
                      },
                      {
                        id: "sec-audit",
                        title: "Conformidade",
                        items: [
                          {
                            id: "trilha-fixa",
                            label: "Auditoria obrigatória",
                            description: "Política corporativa bloqueada para alteração.",
                            controlType: "switch",
                            checked: true,
                            disabled: true,
                          },
                        ],
                      },
                    ],
                    showSaveAction: true,
                    saveButtonLabel: "Salvar preferências",
                    padding: { top: "none", bottom: "none" },
                  },
                },
              ],
            },
          },
          {
            type: "DashboardGrid",
            props: {
              id: "inter-mid-grid",
              columns: "2",
              gap: "md",
              padding: { top: "none", bottom: "small" },
              items: [
                {
                  type: "FileUpload",
                  props: {
                    id: "inter-upload",
                    title: "Anexos e Comprovantes",
                    description: "Selecione documentos PDF ou imagens para validação.",
                    badgeLabel: "Até 10 MB",
                    dropzoneTitle: "Arraste os arquivos aqui ou clique para selecionar",
                    accept: ".pdf,.png,.jpg,.csv",
                    maxSizeMb: 10,
                    maxFiles: 5,
                    multiple: true,
                    disabled: false,
                    status: "idle",
                    progress: 0,
                    defaultFiles: [
                      {
                        id: "demo-1",
                        name: "contrato-social-horizonte.pdf",
                        sizeBytes: 384000,
                      },
                    ],
                    padding: { top: "none", bottom: "none" },
                  },
                },
                {
                  type: "QuickActions",
                  props: {
                    id: "inter-quick-actions",
                    title: "Ações Rápidas Operacionais",
                    description: "Atalhos diretos para rotinas frequentes.",
                    badgeLabel: "Atalhos",
                    layout: "grid",
                    columns: "2",
                    buttonStyle: "rich",
                    actions: [
                      {
                        id: "emitir-os",
                        title: "Emitir ordem",
                        description: "Abre fluxo N2 de atendimento.",
                        actionLabel: "Nova ordem",
                        url: "",
                        icon: "plus",
                        tone: "primary",
                        variant: "default",
                        badge: "Rápido",
                        disabled: false,
                      },
                      {
                        id: "remessa",
                        title: "Exportar remessa",
                        description: "Gera lote validado do período.",
                        actionLabel: "Baixar lote",
                        url: "#remessa",
                        icon: "download",
                        tone: "secondary",
                        variant: "outline",
                        badge: "",
                        disabled: false,
                      },
                      {
                        id: "restrito",
                        title: "Permissões",
                        description: "Restrito à diretoria de TI.",
                        actionLabel: "Auditar",
                        url: "",
                        icon: "shield",
                        tone: "neutral",
                        variant: "outline",
                        badge: "Bloqueado",
                        disabled: true,
                      },
                    ],
                    padding: { top: "none", bottom: "none" },
                  },
                },
              ],
            },
          },
          {
            type: "StepperForm",
            props: {
              id: "inter-stepper",
              title: "Fluxo de Implantação em Etapas",
              description: "Preencha cada etapa mantendo seus dados preservados.",
              allowStepClick: true,
              previousLabel: "Etapa anterior",
              nextLabel: "Próxima etapa",
              completeLabel: "Concluir fluxo",
              steps: [
                {
                  id: "etapa-1",
                  title: "Dados cadastrais",
                  description: "Responsável e contato",
                  content: [
                    {
                      type: "FormBlock",
                      props: {
                        id: "stepper-inner-form",
                        layout: "card",
                        form: {
                          title: "Identificação do solicitante",
                          description: "Estes dados permanecem ao trocar de etapa.",
                          fields: [
                            {
                              label: "Responsável",
                              type: "text",
                              name: "responsavel",
                              placeholder: "Ex.: Ana Souza",
                              required: true,
                            },
                          ],
                          action: "#etapa-1",
                          method: "post",
                          button: {
                            label: "Validar etapa",
                            variant: "outline",
                            size: "sm",
                            icon: "check",
                          },
                        },
                        padding: { top: "none", bottom: "none" },
                      },
                    },
                  ],
                },
                {
                  id: "etapa-2",
                  title: "Confirmação operacional",
                  description: "Resumo antes da conclusão",
                  content: [
                    {
                      type: "Divider",
                      props: {
                        id: "stepper-inner-div",
                        label: "Revise os dados e avance para concluir",
                        variant: "default",
                        padding: { top: "none", bottom: "none" },
                      },
                    },
                  ],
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

    // 1. Individual blocks + empty/disabled/error + file upload/reject + stepper data preservation + narrow mobile
    const solo = await createProject("em-branco", "Interações Individuais");
    const soloDoc = structuredClone(solo.design);
    soloDoc.content = [
      {
        type: "AuthForm",
        props: {
          id: "af-solo",
          mode: "login",
          allowModeSwitch: true,
          variant: "compact",
          title: "Acesso Compacto",
          description: "Validação local e troca de modalidade.",
          fields: [
            {
              label: "Nome completo",
              name: "fullName",
              type: "text",
              required: true,
              appliesTo: "register",
            },
            {
              label: "E-mail corporativo",
              name: "email",
              type: "email",
              required: true,
              appliesTo: "all",
            },
            {
              label: "E-mail secundário",
              name: "backupEmail",
              type: "email",
              required: false,
              appliesTo: "login",
            },
            {
              label: "Senha",
              name: "password",
              type: "password",
              required: true,
              appliesTo: "auth",
            },
            {
              label: "Código da unidade",
              name: "tenantCode",
              type: "text",
              required: true,
              disabled: true,
              appliesTo: "all",
            },
          ],
          showRememberMe: true,
          rememberMeLabel: "Lembrar este dispositivo",
          primaryButtonLabel: "Entrar",
          secondaryButtonLabel: "Recuperar acesso",
        },
      },
      {
        type: "SettingsPanel",
        props: {
          id: "sp-solo",
          title: "Ajustes Rápidos",
          sections: [
            {
              id: "sec-1",
              title: "Operação",
              items: [
                {
                  id: "opt-sw",
                  label: "Modo automático",
                  description: "Ativa fila inteligente",
                  controlType: "switch",
                  checked: false,
                  disabled: false,
                },
                {
                  id: "opt-cb",
                  label: "Confirmar alertas críticos",
                  description: "Exige aceite manual",
                  controlType: "checkbox",
                  checked: false,
                  disabled: false,
                },
                {
                  id: "opt-sel",
                  label: "Intervalo",
                  controlType: "select",
                  value: "diario",
                  options: "Diário|diario, Semanal|semanal",
                  disabled: false,
                },
                {
                  id: "opt-dis",
                  label: "Política bloqueada",
                  controlType: "switch",
                  checked: true,
                  disabled: true,
                },
              ],
            },
          ],
          showSaveAction: true,
        },
      },
      {
        type: "FileUpload",
        props: {
          id: "fu-solo",
          title: "Envio com Limite",
          accept: ".pdf,.png",
          maxSizeMb: 1,
          maxFiles: 2,
          multiple: true,
          status: "idle",
          defaultFiles: [],
        },
      },
      {
        type: "FileUpload",
        props: {
          id: "fu-progress",
          title: "Estado em Transferência",
          status: "uploading",
          progress: 64,
          statusMessage: "Enviando remessa externa...",
          defaultFiles: [],
        },
      },
      {
        type: "StepperForm",
        props: {
          id: "sf-solo",
          title: "Fluxo com Preservação",
          allowStepClick: true,
          steps: [
            {
              id: "s1",
              title: "Etapa 1",
              content: [
                {
                  type: "FormBlock",
                  props: {
                    id: "sf-inner-form",
                    layout: "card",
                    form: {
                      title: "Dados",
                      fields: [
                        {
                          label: "Responsável",
                          type: "text",
                          name: "responsavel",
                          required: true,
                        },
                      ],
                      action: "#",
                      method: "post",
                      button: { label: "Salvar", variant: "outline", size: "sm" },
                    },
                  },
                },
              ],
            },
            {
              id: "s2",
              title: "Etapa 2",
              content: [
                {
                  type: "QuickActions",
                  props: {
                    id: "qa-empty",
                    title: "Sem Atalhos",
                    layout: "list",
                    buttonStyle: "default",
                    actions: [],
                    emptyMessage: "Nenhum atalho aqui.",
                  },
                },
              ],
            },
            {
              id: "s3",
              title: "Etapa 3",
              content: [],
            },
          ],
        },
      },
      {
        type: "QuickActions",
        props: {
          id: "qa-solo",
          title: "Atalhos em Lista",
          layout: "list",
          buttonStyle: "default",
          actions: [
            {
              id: "qa-1",
              title: "Gerar relatório",
              actionLabel: "Gerar",
              icon: "file-text",
              disabled: false,
            },
            {
              id: "qa-2",
              title: "Ação restrita",
              actionLabel: "Bloqueado",
              url: "#nao-navega",
              icon: "lock",
              disabled: true,
            },
          ],
        },
      },
    ];
    await saveProject(solo.id, soloDoc, "Interações Individuais");
    await client.goto(`${BASE_URL}/projects/${solo.id}`);
    await client.waitFor(
      `document.body.innerText.includes('Acesso Compacto') && document.body.innerText.includes('Atalhos em Lista')`,
      10000,
      "Solo blocks rendered"
    );

    // AuthForm: required error -> invalid required email -> invalid optional email -> toggle password -> Space on AnimatedCheckbox -> submit -> switch mode preserving input
    await client.eval(`document.querySelector('[data-auth-mode] button[type="submit"]').click()`);
    await client.waitFor(
      `document.activeElement?.getAttribute('name') === 'email' && document.body.innerText.includes('Informe o campo')`,
      3000,
      "AuthForm required validation focused email"
    );

    // Invalid required email triggers format error & focuses email
    await client.eval(`(() => {
      const email = document.querySelector('[data-auth-mode] input[name="email"]');
      const pw = document.querySelector('[data-auth-mode] input[name="password"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(email, 'email-invalido');
      email.dispatchEvent(new Event('input', { bubbles: true }));
      setter.call(pw, 'Segredo123');
      pw.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('[data-auth-mode] button[type="submit"]').click();
    })()`);
    await client.waitFor(
      `document.activeElement?.getAttribute('name') === 'email'
        && document.querySelector('[data-auth-mode] input[name="email"]').getAttribute('aria-invalid') === 'true'
        && document.body.innerText.includes('endereço de e-mail válido')`,
      3000,
      "AuthForm invalid email format focused email"
    );

    // Valid required email + invalid optional backupEmail triggers format error & focuses backupEmail
    await client.eval(`(() => {
      const email = document.querySelector('[data-auth-mode] input[name="email"]');
      const backup = document.querySelector('[data-auth-mode] input[name="backupEmail"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(email, 'ana@empresa.com.br');
      email.dispatchEvent(new Event('input', { bubbles: true }));
      setter.call(backup, 'opcional@');
      backup.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('[data-auth-mode] button[type="submit"]').click();
    })()`);
    await client.waitFor(
      `document.activeElement?.getAttribute('name') === 'backupEmail'
        && document.querySelector('[data-auth-mode] input[name="backupEmail"]').getAttribute('aria-invalid') === 'true'
        && document.body.innerText.includes('endereço de e-mail válido')`,
      3000,
      "AuthForm invalid optional email focused backupEmail"
    );

    // Clear optional backupEmail, verify password toggle & submit works
    await client.eval(`(() => {
      const backup = document.querySelector('[data-auth-mode] input[name="backupEmail"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(backup, '');
      backup.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('[data-slot="password-toggle"]').click();
    })()`);
    assert.equal(
      await client.eval(`document.querySelector('[data-auth-mode] input[name="password"]').type`),
      "text"
    );
    await client.eval(`document.querySelector('[data-slot="password-toggle"]').click()`);
    assert.equal(
      await client.eval(`document.querySelector('[data-auth-mode] input[name="password"]').type`),
      "password"
    );

    await client.eval(`document.querySelector('[data-auth-mode] [data-slot="animated-checkbox"] [role="checkbox"]').focus()`);
    await client.pressKey(" ", "Space", 32, " ");
    await client.waitFor(
      `document.querySelector('[data-auth-mode] [data-slot="animated-checkbox"] [role="checkbox"]').getAttribute('aria-checked') === 'true'`,
      3000,
      "AuthForm AnimatedCheckbox toggled by Space"
    );

    await client.eval(`document.querySelector('[data-auth-mode] button[type="submit"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('[data-slot="auth-demo-status"]'))`, 3000, "AuthForm demo submit status");

    await client.eval(`document.querySelector('[data-slot="auth-mode-tab"][data-mode="register"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('input[name="fullName"]'))`, 3000, "AuthForm switched to register");
    assert.equal(
      await client.eval(`document.querySelector('[data-auth-mode] input[name="email"]').value`),
      "ana@empresa.com.br",
      "Typed email preserved across mode switch"
    );

    // SettingsPanel keyboard + disabled check
    await client.eval(`document.querySelector('[data-setting-item="opt-sw"] [role="switch"]').focus()`);
    await client.pressKey(" ", "Space", 32, " ");
    await client.waitFor(
      `document.querySelector('[data-setting-item="opt-sw"] [role="switch"]').getAttribute('aria-checked') === 'true'`,
      3000,
      "Switch toggled by Space"
    );
    assert.equal(
      await client.eval(`document.querySelector('[data-setting-item="opt-dis"] [role="switch"]').disabled`),
      true
    );

    // FileUpload real file selection, rejection and focus-preserving removal
    const docRoot = await client.send("DOM.getDocument", { depth: -1 });
    const fileInputNode = await client.send("DOM.querySelector", {
      nodeId: docRoot.root.nodeId,
      selector: 'input[data-slot="file-input"]',
    });
    await client.send("DOM.setFileInputFiles", {
      nodeId: fileInputNode.nodeId,
      files: [validPdfPath, invalidExePath, largePdfPath],
    });
    await client.waitFor(
      `document.querySelectorAll('[data-slot="uploaded-file-item"]').length === 1
        && document.body.innerText.includes('comprovante.pdf')
        && Boolean(document.querySelector('[data-slot="upload-rejection"]'))`,
      5000,
      "FileUpload accepted valid PDF and rejected invalid/large files"
    );
    await client.eval(`document.querySelector('[data-slot="remove-file"]').focus()`);
    await client.pressKey("Enter", "Enter", 13, "\r");
    await client.waitFor(
      `document.querySelectorAll('[data-slot="uploaded-file-item"]').length === 0`,
      3000,
      "File removed by keyboard"
    );
    assert.equal(
      await client.eval(`document.activeElement?.dataset?.slot`),
      "select-files-button",
      "Focus moved cleanly to select button after removing last file"
    );

    // StepperForm ARIA region semantics (no tabpanel), keyboard navigation & value preservation across steps
    const stepperSemantics = await client.eval(`(() => {
      const triggers = Array.from(document.querySelectorAll('[data-slot="stepper-step-trigger"]'));
      const panels = Array.from(document.querySelectorAll('[data-slot="stepper-panel"]'));
      return {
        tabpanelCount: document.querySelectorAll('[role="tabpanel"]').length,
        triggerCount: triggers.length,
        panelCount: panels.length,
        allPanelsSemanticRegion: panels.every((panel, idx) => {
          const trigger = triggers[idx];
          return panel.tagName === 'SECTION'
            && panel.getAttribute('role') === 'region'
            && Boolean(trigger?.id)
            && panel.getAttribute('aria-labelledby') === trigger.id
            && trigger.getAttribute('aria-controls') === panel.id;
        }),
      };
    })()`);
    assert.deepEqual(stepperSemantics, {
      tabpanelCount: 0,
      triggerCount: 3,
      panelCount: 3,
      allPanelsSemanticRegion: true,
    });

    await client.eval(`(() => {
      const input = document.querySelector('[data-slot="stepper-panel"][data-step-index="0"] input[name="responsavel"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'Ana Clara');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);

    // Keyboard navigation between step triggers: focus step 1 trigger -> ArrowRight -> Enter moves to step 2
    await client.eval(`document.querySelector('[data-slot="stepper-step-trigger"][data-step-index="0"]').focus()`);
    await client.pressKey("ArrowRight", "ArrowRight", 39);
    assert.equal(
      await client.eval(`document.activeElement?.getAttribute('data-step-index')`),
      "1",
      "ArrowRight must move focus to second step trigger"
    );
    await client.pressKey("Enter", "Enter", 13, "\r");
    await client.waitFor(
      `document.querySelector('[data-slot="stepper-step-trigger"][data-step-index="1"]').getAttribute('aria-current') === 'step'
        && document.body.innerText.includes('Nenhum atalho aqui.')`,
      3000,
      "Stepper moved to step 2 via keyboard"
    );
    await client.eval(`document.querySelector('[data-slot="stepper-next"]').click()`);
    await client.waitFor(
      `Boolean(document.querySelector('[data-slot="stepper-complete"]'))`,
      3000,
      "Stepper reached final step"
    );
    await client.eval(`document.querySelector('[data-slot="stepper-step-trigger"][data-step-index="0"]').click()`);
    await client.waitFor(
      `document.querySelector('[data-slot="stepper-step-trigger"][data-step-index="0"]').getAttribute('aria-current') === 'step'`,
      3000,
      "Stepper navigated back to step 1"
    );
    assert.equal(
      await client.eval(`document.querySelector('[data-slot="stepper-panel"][data-step-index="0"] input[name="responsavel"]').value`),
      "Ana Clara",
      "StepperForm must preserve values when navigating back and forth"
    );
    await client.eval(`document.querySelector('[data-slot="stepper-step-trigger"][data-step-index="2"]').click()`);
    await client.eval(`document.querySelector('[data-slot="stepper-complete"]').click()`);
    await client.waitFor(`Boolean(document.querySelector('[data-slot="stepper-demo-status"]'))`, 3000, "Stepper completion demo feedback");

    // QuickActions disabled & demo status
    assert.equal(
      await client.eval(`document.querySelector('[data-slot="quick-action-item"][data-disabled="true"] button')?.disabled`),
      true
    );
    await client.eval(`document.querySelector('[data-slot="quick-action-item"] button:not([disabled])').click()`);
    await client.waitFor(`Boolean(document.querySelector('[data-slot="quick-actions-demo-status"]'))`, 3000, "QuickActions demo status");

    await client.setViewport(390, 844, true);
    const soloMobileOverflow = await client.eval(
      `document.documentElement.scrollWidth - document.documentElement.clientWidth`
    );
    assert.ok(soloMobileOverflow <= 0, `Solo mobile overflow: ${soloMobileOverflow}`);
    console.log("✔ Individual 8.3 block interactions, keyboard a11y, validation, upload & stepper preservation verified");

    // 2. Full 5-block composition across Experimentar, Editar, Apresentar & Exported
    await client.setViewport(1440, 900, false);
    const comp = await createProject("em-branco", "Painel Formulários e Interação");
    const compDoc = buildInteractionCompositionDoc(comp.design);
    await saveProject(comp.id, compDoc, "Painel Formulários e Interação");

    // Experimentar: Ocean Breeze Dark + 3 densities
    await client.goto(`${BASE_URL}/play/${comp.id}`);
    await client.waitFor(
      `(() => {
        const doc = document.querySelector('[data-testid="playground-preview-iframe"]')?.contentDocument;
        return doc?.body?.innerText.includes('Acesso ao Painel Administrativo')
          && doc?.body?.innerText.includes('Fluxo de Implantação em Etapas');
      })()`,
      15000,
      "Playground iframe rendered all 5 interaction blocks"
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

    const iframeOverflow = await client.eval(`(() => {
      const doc = document.querySelector('[data-testid="playground-preview-iframe"]').contentDocument;
      return doc.documentElement.scrollWidth - doc.documentElement.clientWidth;
    })()`);
    assert.ok(iframeOverflow <= 0, `Playground iframe overflow: ${iframeOverflow}`);
    await client.screenshot("interaction-composition-dark.png");
    console.log("✔ Playground Dark Ocean Breeze & all 3 densities verified + screenshot saved");

    // Back to default Light and save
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

    // Editar (Puck): verify category "Formulários e interação", live edit, and NO involuntary submission/navigation/file-picker
    await client.goto(`${BASE_URL}/projects/${comp.id}/edit`);
    await client.waitFor(
      `(() => {
        const f = document.querySelector('#preview-frame');
        const text = document.body.textContent || '';
        return text.includes('Formulários e interação')
          && text.includes('Formulário de Acesso')
          && text.includes('Formulário em Etapas')
          && f?.contentDocument?.body?.innerText.includes('Ações Rápidas Operacionais');
      })()`,
      15000,
      "Edit mode rendered Formulários e interação category"
    );

    const editorGuardCheck = await client.eval(`(() => {
      const doc = document.querySelector('#preview-frame').contentDocument;
      const beforeUrl = doc.defaultView.location.href;
      const fileInputDisabled = Boolean(doc.querySelector('input[data-slot="file-input"]')?.disabled);
      const hasActiveQuickLinkInEditor = Boolean(doc.querySelector('[data-slot="quick-action-item"] a[href]'));
      const submitBtn = doc.querySelector('[data-auth-mode] button[type="submit"]');
      submitBtn?.click();
      const quickBtn = doc.querySelector('[data-slot="quick-action-item"] button:not([disabled])');
      quickBtn?.click();
      return {
        fileInputDisabled,
        hasActiveQuickLinkInEditor,
        sameUrl: doc.defaultView.location.href === beforeUrl,
        hasAuthDemoStatus: Boolean(doc.querySelector('[data-slot="auth-demo-status"]')),
        hasQuickDemoStatus: Boolean(doc.querySelector('[data-slot="quick-actions-demo-status"]')),
      };
    })()`);
    assert.deepEqual(editorGuardCheck, {
      fileInputDisabled: true,
      hasActiveQuickLinkInEditor: false,
      sameUrl: true,
      hasAuthDemoStatus: false,
      hasQuickDemoStatus: false,
    });

    await client.eval(`(() => {
      const f = document.querySelector('#preview-frame');
      const target = [...f.contentDocument.querySelectorAll('[data-puck-component]')].find(el => el.dataset.puckComponent?.includes('inter-quick-actions'));
      target?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    })()`);
    await client.waitFor(
      `Array.from(document.querySelectorAll('input')).some(el => el.value === 'Ações Rápidas Operacionais' && el.offsetParent !== null)`,
      5000,
      "QuickActions fields opened in Puck editor"
    );
    await client.eval(`(() => {
      const input = Array.from(document.querySelectorAll('input')).find(el => el.value === 'Ações Rápidas Operacionais' && el.offsetParent !== null);
      input.focus();
      input._valueTracker?.setValue('');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'Ações Rápidas Atualizadas no Editor');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await client.waitFor(
      `document.querySelector('#preview-frame').contentDocument.body.innerText.includes('Ações Rápidas Atualizadas no Editor')`,
      5000,
      "Edited property reflected live inside Puck preview"
    );
    console.log("✔ Edit mode category, live property edit & involuntary-submit/navigation guard verified");

    // Apresentar (1440x900) & Mobile (390x844)
    await client.goto(`${BASE_URL}/projects/${comp.id}`);
    await client.waitFor(
      `document.body.innerText.includes('Acesso ao Painel Administrativo') && document.body.innerText.includes('Fluxo de Implantação em Etapas')`,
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
    await client.screenshot("interaction-composition-light.png", true);

    await client.setViewport(390, 844, true);
    await wait(350);
    const mobileOverflow = await client.eval(
      `document.documentElement.scrollWidth - document.documentElement.clientWidth`
    );
    assert.ok(mobileOverflow <= 0, `Mobile overflow: ${mobileOverflow}`);
    await client.screenshot("interaction-mobile.png");
    console.log("✔ Present mode & Mobile 390x844 verified + screenshots saved");

    // 3. Export ZIP and verify standalone frontend + parity
    const zipRes = await fetch(`${BASE_URL}/projects/${comp.id}/export`);
    const archivePath = path.join(exportExtractDir, "interaction.zip");
    fs.writeFileSync(archivePath, Buffer.from(await zipRes.arrayBuffer()));
    execFileSync("unzip", ["-q", archivePath, "-d", exportExtractDir]);

    const exportedFrontend = path.join(exportExtractDir, "frontend");
    assert.ok(
      fs.existsSync(path.join(exportedFrontend, "licenses/LICENSE-SPELLUI-MIT.txt")),
      "Exported frontend must include LICENSE-SPELLUI-MIT.txt"
    );
    for (const rel of [
      "src/components/ui/label-input.tsx",
      "src/components/ui/rich-button.tsx",
      "src/components/ui/animated-checkbox.tsx",
      "src/components/ui/switch.tsx",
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
        `document.body.innerText.includes('Acesso ao Painel Administrativo') && document.body.innerText.includes('Fluxo de Implantação em Etapas')`,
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
      await client.screenshot("interaction-exported-frontend.png", true);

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

    // 4. Focus/value stability & controlled state in exported SettingsPanel & AuthForm harness
    const harnessMain = `import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AuthForm, type AuthFormField, type AuthFormSubmitPayload } from "~/puck/config/components/auth-form/auth-form";
import { SettingsPanel, type SettingsOptionValue, type SettingsSection } from "~/puck/config/components/settings-panel/settings-panel";
import "./theme.css";

const baseFields: AuthFormField[] = [
  { label: "E-mail", name: "email", type: "email", required: true, appliesTo: "all" },
  { label: "E-mail opcional", name: "backupEmail", type: "email", required: false, appliesTo: "login" },
  { label: "Senha", name: "password", type: "password", required: true, appliesTo: "all" },
  { label: "Tenant bloqueado", name: "tenantCode", type: "text", required: true, disabled: true, appliesTo: "all" },
];

const baseSections: SettingsSection[] = [
  {
    id: "s1",
    title: "Preferências",
    items: [
      { id: "sw1", label: "Notificações ativas", controlType: "switch", checked: false },
      { id: "sel1", label: "Idioma", controlType: "select", value: "pt-BR", options: "Português|pt-BR, English|en-US" },
    ],
  },
];

declare global {
  interface Window {
    __interHarness?: {
      rerenderEquivalent: () => void;
      externalUpdateSelect: () => void;
      toggleControlledSwitch: () => void;
    };
    __authEvents?: {
      rememberChanges: boolean[];
      submits: AuthFormSubmitPayload[];
    };
  }
}

window.__authEvents = { rememberChanges: [], submits: [] };

function Harness() {
  const [fields, setFields] = useState(() => structuredClone(baseFields));
  const [rememberMe, setRememberMe] = useState(true);
  const [sections, setSections] = useState(() => structuredClone(baseSections));
  const [controlledValues, setControlledValues] = useState<Record<string, SettingsOptionValue> | undefined>(undefined);

  window.__interHarness = {
    rerenderEquivalent: () => {
      setFields((curr) => structuredClone(curr));
      setSections((curr) => structuredClone(curr));
    },
    externalUpdateSelect: () => {
      setSections([
        {
          id: "s1",
          title: "Preferências",
          items: [
            { id: "sw1", label: "Notificações ativas", controlType: "switch", checked: false },
            { id: "sel1", label: "Idioma", controlType: "select", value: "en-US", options: "Português|pt-BR, English|en-US" },
          ],
        },
      ]);
    },
    toggleControlledSwitch: () => {
      setControlledValues({ sw1: false });
    },
  };

  return (
    <div data-accio-theme="" data-theme-mode="light" data-theme-preset="default" className="min-h-screen space-y-6 bg-background p-6 text-foreground">
      <AuthForm
        title="Harness Auth"
        mode="login"
        fields={fields}
        rememberMe={rememberMe}
        onRememberMeChange={(checked) => {
          window.__authEvents?.rememberChanges.push(checked);
          setRememberMe(checked);
        }}
        onSubmit={(payload) => {
          window.__authEvents?.submits.push(payload);
        }}
      />
      <SettingsPanel title="Harness Settings" sections={sections} values={controlledValues} />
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
        `document.body.innerText.includes('Harness Auth') && document.body.innerText.includes('Harness Settings')`,
        10000,
        "Exported harness mounted"
      );

      // Focus AuthForm email, type value, toggle SettingsPanel switch, then rerender equivalent props -> focus & values remain
      await client.eval(`(() => {
        const email = document.querySelector('[data-auth-mode] input[name="email"]');
        email.focus();
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(email, 'estavel@empresa.com.br');
        email.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('[data-setting-item="sw1"] [role="switch"]').click();
        window.__emailNode = email;
      })()`);
      await wait(80);
      await client.eval(`window.__interHarness.rerenderEquivalent()`);
      await wait(80);
      const afterEquiv = await client.eval(`({
        sameNode: document.querySelector('[data-auth-mode] input[name="email"]') === window.__emailNode,
        focused: document.activeElement === window.__emailNode,
        emailValue: window.__emailNode.value,
        switchChecked: document.querySelector('[data-setting-item="sw1"] [role="switch"]').getAttribute('aria-checked'),
      })`);
      assert.deepEqual(afterEquiv, {
        sameNode: true,
        focused: true,
        emailValue: "estavel@empresa.com.br",
        switchChecked: "true",
      });

      // External select update changes sel1 while keeping sw1 local override
      await client.eval(`window.__interHarness.externalUpdateSelect()`);
      await wait(80);
      assert.equal(
        await client.eval(`document.querySelector('[data-setting-item="sel1"] select').value`),
        "en-US"
      );
      assert.equal(
        await client.eval(`document.querySelector('[data-setting-item="sw1"] [role="switch"]').getAttribute('aria-checked')`),
        "true"
      );

      // Controlled values override takes effect immediately
      await client.eval(`window.__interHarness.toggleControlledSwitch()`);
      await wait(80);
      assert.equal(
        await client.eval(`document.querySelector('[data-setting-item="sw1"] [role="switch"]').getAttribute('aria-checked')`),
        "false"
      );

      // Controlled AuthForm rememberMe + onRememberMeChange via keyboard Space & payload excludes disabled field
      assert.equal(
        await client.eval(`document.querySelector('[data-auth-mode] [data-slot="animated-checkbox"] [role="checkbox"]').getAttribute('aria-checked')`),
        "true"
      );
      await client.eval(`document.querySelector('[data-auth-mode] [data-slot="animated-checkbox"] [role="checkbox"]').focus()`);
      await client.pressKey(" ", "Space", 32, " ");
      await client.waitFor(
        `document.querySelector('[data-auth-mode] [data-slot="animated-checkbox"] [role="checkbox"]').getAttribute('aria-checked') === 'false'`,
        3000,
        "Controlled rememberMe unchecked via Space"
      );
      await client.pressKey(" ", "Space", 32, " ");
      await client.waitFor(
        `document.querySelector('[data-auth-mode] [data-slot="animated-checkbox"] [role="checkbox"]').getAttribute('aria-checked') === 'true'`,
        3000,
        "Controlled rememberMe rechecked via Space"
      );

      // Invalid optional backupEmail blocks onSubmit
      await client.eval(`(() => {
        const pw = document.querySelector('[data-auth-mode] input[name="password"]');
        const backup = document.querySelector('[data-auth-mode] input[name="backupEmail"]');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(pw, 'SenhaForte1');
        pw.dispatchEvent(new Event('input', { bubbles: true }));
        setter.call(backup, 'invalido@');
        backup.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('[data-auth-mode] button[type="submit"]').click();
      })()`);
      await wait(80);
      assert.equal(await client.eval(`document.activeElement?.getAttribute('name')`), "backupEmail");
      assert.equal(await client.eval(`window.__authEvents.submits.length`), 0);

      // Clearing optional email submits cleanly & excludes disabled tenantCode from payload
      await client.eval(`(() => {
        const backup = document.querySelector('[data-auth-mode] input[name="backupEmail"]');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(backup, '');
        backup.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('[data-auth-mode] button[type="submit"]').click();
      })()`);
      await client.waitFor(`window.__authEvents.submits.length === 1`, 3000, "Controlled AuthForm submitted");
      const authEvents = await client.eval(`window.__authEvents`);
      assert.deepEqual(authEvents.rememberChanges, [false, true]);
      assert.equal(authEvents.submits[0].rememberMe, true);
      assert.equal("tenantCode" in authEvents.submits[0].values, false);
      assert.deepEqual(authEvents.submits[0].values, {
        email: "estavel@empresa.com.br",
        backupEmail: "",
        password: "SenhaForte1",
      });
      console.log("✔ Focus, typed values, controlled rememberMe & disabled-field exclusion verified in exported frontend");
    } finally {
      harnessServer.kill("SIGTERM");
    }

    assert.equal(client.errors.length, 0, `Browser errors:\n${client.errors.join("\n")}`);
    console.log("✔ ALL PHASE 8.3 BROWSER + EXPORT VALIDATIONS PASSED WITH 0 ERRORS!");
  } finally {
    if (client) client.close();
    server.kill("SIGTERM");
    chrome.kill("SIGTERM");
    await wait(500);
    fs.rmSync(tempDataDir, { recursive: true, force: true });
    fs.rmSync(exportExtractDir, { recursive: true, force: true });
    fs.rmSync(chromeProfileDir, { recursive: true, force: true });
    fs.rmSync(sampleFilesDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
