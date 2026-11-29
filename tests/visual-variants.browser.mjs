import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";

const PORT = 4177;
const PREVIEW_PORT = 4178;
const HARNESS_PORT = 4179;
const CDP_PORT = 9227;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const NPM_BIN = fs.existsSync("/home/leogoecking/.local/share/mise/shims/npm")
  ? "/home/leogoecking/.local/share/mise/shims/npm"
  : "npm";

const repoRoot = process.cwd();
const screenshotsDir = path.join(repoRoot, "docs", "screenshots");
const tempDataDir = `/tmp/accio-vv-data-${process.pid}`;
const exportExtractDir = `/tmp/accio-vv-export-${process.pid}`;
const chromeProfileDir = `/tmp/accio-vv-chrome-${process.pid}`;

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

function makeDashboardCardBlock(id, visualVariant) {
  return {
    type: "DashboardCard",
    props: {
      id,
      ...(visualVariant !== undefined ? { visualVariant } : {}),
      title: `Operações (${visualVariant ?? "legado"})`,
      description: "Status consolidado das filas e integrações ativas.",
      icon: "layers",
      badge: { label: "Estável", url: "", variant: "secondary" },
      size: "default",
      bodyText:
        "Processamento assíncrono dentro do SLA previsto nas últimas 24 horas.",
      content: [
        {
          type: "StatusBadgeGroup",
          props: {
            id: `${id}-slot-badges`,
            items: [
              { label: "Fila principal: OK", variant: "secondary", icon: "check" },
              { label: "Latência 84ms", variant: "outline", icon: "activity" },
            ],
          },
        },
      ],
      footerButton: {
        label: "Ver detalhes",
        url: "#detalhes",
        variant: "outline",
        size: "sm",
        icon: "arrow-right",
      },
    },
  };
}

function makeKpiCardBlock(id, visualVariant) {
  return {
    type: "KpiCard",
    props: {
      id,
      ...(visualVariant !== undefined ? { visualVariant } : {}),
      title: `Ticket Médio (${visualVariant ?? "legado"})`,
      value: "R$ 1.240,00",
      delta: "+11,8%",
      trend: "up",
      helperText: "Comparado aos últimos 30 dias",
      icon: "dollar-sign",
      badgeLabel: "Meta atingida",
      badgeVariant: "secondary",
    },
  };
}

function makeStatsBlock(id, visualVariant, layout = "inline") {
  return {
    type: "Stats",
    props: {
      id,
      ...(visualVariant !== undefined ? { visualVariant } : {}),
      layout,
      heading: `Indicadores (${visualVariant ?? "legado"})`,
      description:
        "Acompanhamento consolidado de receita, usuários ativos, conversão e SLA.",
      badge: { label: "Telemetria", url: "", variant: "secondary" },
      buttons: [],
      statistics: [
        { label: "Receita (MRR)", value: "R$ 482.900", percentage: 14.2, direction: "increase", polarity: "positive" },
        { label: "Usuários Ativos", value: "12.480", percentage: 8.4, direction: "increase", polarity: "positive" },
        { label: "Conversão", value: "4,85%", percentage: 0.6, direction: "increase", polarity: "positive" },
        { label: "SLA", value: "99,4%", percentage: 0.3, direction: "decrease", polarity: "negative" },
      ],
      padding: { top: "small", bottom: "small" },
    },
  };
}

function makeCardGridBlock(id, visualVariant) {
  return {
    type: "CardGrid",
    props: {
      id,
      ...(visualVariant !== undefined ? { visualVariant } : {}),
      heading: `Módulos do Painel (${visualVariant ?? "legado"})`,
      description: "Atalhos administrativos para os fluxos principais.",
      badge: { label: "Catálogo", url: "", variant: "secondary" },
      buttons: [],
      columns: "3",
      cards: [
        {
          icon: "users",
          heading: "Gestão de Equipes",
          description: "Convide colaboradores e gerencie papéis de acesso.",
          button: { label: "Gerenciar", url: "#equipes", variant: "outline", size: "sm", icon: "arrow-right" },
        },
        {
          icon: "credit-card",
          heading: "Faturamento",
          description: "Acompanhe faturas, repasses e conciliação bancária.",
          button: { label: "Abrir faturas", url: "#faturas", variant: "outline", size: "sm", icon: "arrow-right" },
        },
        {
          icon: "shield",
          heading: "Auditoria",
          description: "Histórico completo de eventos e alterações críticas.",
          button: { label: "Consultar logs", url: "#auditoria", variant: "outline", size: "sm", icon: "arrow-right" },
        },
      ],
      padding: { top: "small", bottom: "small" },
    },
  };
}

function makeUserSummaryCardBlock(id, visualVariant) {
  return {
    type: "UserSummaryCard",
    props: {
      id,
      ...(visualVariant !== undefined ? { visualVariant } : {}),
      title: `Plantão (${visualVariant ?? "legado"})`,
      description: "Operadores com acesso administrativo ativo.",
      members: [
        { name: "Marina Costa", role: "Líder de Operações", initials: "MC", status: "Online", statusVariant: "default" },
        { name: "Rafael Mendes", role: "Engenharia SRE", initials: "RM", status: "Em atendimento", statusVariant: "secondary" },
        { name: "Juliana Alves", role: "Auditoria", initials: "JA", status: "Disponível", statusVariant: "outline" },
      ],
      footerButton: {
        label: "Gerenciar permissões",
        url: "#permissoes",
        variant: "outline",
        size: "sm",
        icon: "users",
      },
    },
  };
}

function buildCompositionDoc(baseData) {
  const doc = structuredClone(baseData);
  doc.root.props.title = "Painel de Variantes Visuais";
  doc.root.props.layoutWidth = { mode: "fluid" };
  doc.root.props.navigationMode = "sidebar";

  doc.content = [
    {
      type: "AppSidebar",
      props: {
        id: "vv-shell",
        brandName: "Núcleo Gestão",
        brandSubtitle: "Variantes Visuais",
        brandIcon: "layers",
        bordered: true,
        groups: [
          {
            title: "Painel Executivo",
            items: [
              { label: "Visão Geral", url: "#geral", icon: "layout-dashboard", badge: "5", active: true },
              { label: "Equipes", url: "#equipes", icon: "users", badge: "3", active: false },
            ],
          },
        ],
        user: { name: "Carla Mendes", role: "Arquitetura de Produto", initials: "CM" },
        content: [
          {
            type: "PageHeader",
            props: {
              id: "vv-header",
              title: "Variantes Visuais em Composição",
              description: "Mesmos dados e tokens com variações estruturais de composição.",
              badge: "Fase 9.1",
              actions: [
                { label: "Exportar", url: "#exportar", variant: "outline", size: "sm", icon: "download" },
              ],
            },
          },
          {
            type: "DashboardGrid",
            props: {
              id: "vv-kpi-grid",
              columns: "2",
              gap: "md",
              padding: { top: "none", bottom: "small" },
              items: [
                makeKpiCardBlock("vv-kpi-exec", "executive"),
                makeKpiCardBlock("vv-kpi-feat", "featured"),
              ],
            },
          },
          makeStatsBlock("vv-stats-edit", "editorial", "section"),
          {
            type: "DashboardGrid",
            props: {
              id: "vv-cards-grid",
              columns: "2",
              gap: "md",
              padding: { top: "none", bottom: "small" },
              items: [
                makeDashboardCardBlock("vv-dc-edit", "featured"),
                makeUserSummaryCardBlock("vv-usc-prof", "profile"),
              ],
            },
          },
          makeCardGridBlock("vv-grid-out", "outlined"),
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
    const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    client = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await client.connect();

    // Stage 1: Verify all 20 combinations + fallback + viewports + capture screenshots per component
    const gallerySpecs = [
      {
        name: "DashboardCard",
        screenshot: "variants-dashboard-card.png",
        variants: ["original", "minimal", "refined", "featured"],
        wrapInGrid: true,
        make: makeDashboardCardBlock,
      },
      {
        name: "KpiCard",
        screenshot: "variants-kpi-card.png",
        variants: ["original", "minimal", "executive", "featured"],
        wrapInGrid: true,
        make: makeKpiCardBlock,
      },
      {
        name: "Stats",
        screenshot: "variants-stats.png",
        variants: ["original", "segmented", "editorial", "compact"],
        wrapInGrid: false,
        make: (id, v) => makeStatsBlock(id, v, "inline"),
      },
      {
        name: "CardGrid",
        screenshot: "variants-card-grid.png",
        variants: ["original", "outlined", "elevated", "minimal"],
        wrapInGrid: false,
        make: makeCardGridBlock,
      },
      {
        name: "UserSummaryCard",
        screenshot: "variants-user-summary-card.png",
        variants: ["original", "horizontal", "profile", "refined"],
        wrapInGrid: true,
        make: makeUserSummaryCardBlock,
      },
    ];

    for (const spec of gallerySpecs) {
      const proj = await createProject("em-branco", `Variantes ${spec.name}`);
      const doc = structuredClone(proj.design);
      const variantBlocks = spec.variants.map((v, i) => spec.make(`${spec.name}-${i}`, v));
      const fallbackBlock = spec.make(`${spec.name}-fallback`, "desconhecido-legado");

      doc.content = [
        {
          type: "PageHeader",
          props: {
            id: `${spec.name}-hdr`,
            title: `${spec.name} — 4 variantes visuais`,
            description: "Comparação visual com os mesmos dados configurados.",
            badge: "Fase 9.1",
            actions: [],
          },
        },
        ...(spec.wrapInGrid
          ? [
              {
                type: "DashboardGrid",
                props: {
                  id: `${spec.name}-grid`,
                  columns: "2",
                  gap: "md",
                  padding: { top: "small", bottom: "small" },
                  items: variantBlocks,
                },
              },
            ]
          : variantBlocks),
        fallbackBlock,
      ];

      await saveProject(proj.id, doc, `Variantes ${spec.name}`);
      await client.setViewport(1440, 900, false);
      await client.goto(`${BASE_URL}/projects/${proj.id}`);
      // The PageHeader that introduces the gallery has its own variant marker.
      const comparisonBlocks = `Array.from(document.querySelectorAll('[data-visual-variant]'))
        .filter((block) => !block.querySelector("h1"))`;
      await client.waitFor(
        `(${comparisonBlocks}).length === 5`,
        10000,
        `${spec.name} variants rendered`
      );

      // Verify all 4 variants + fallback ("original") and distinct computed style signatures
      const sigs = await client.eval(`(() => {
        const expected = ${JSON.stringify(spec.variants)};
        const blocks = ${comparisonBlocks};
        const nodes = expected.map((v) => blocks.find((el) => el.dataset.visualVariant === v));
        const fallbackNodes = blocks.filter((el) => el.dataset.visualVariant === "original");
        const metrics = nodes.map((el) => {
          if (!el) return null;
          const card = el.matches('[data-slot="card"]') ? el : el.querySelector('[data-slot="card"]') || el.firstElementChild || el;
          const header = el.querySelector('[data-slot="card-header"]');
          const content = el.querySelector('[data-slot="card-content"]');
          const st = getComputedStyle(card);
          const hst = header ? getComputedStyle(header) : null;
          const cst = content ? getComputedStyle(content) : null;
          return [
            st.backgroundColor,
            st.boxShadow,
            st.borderTopWidth,
            st.borderRadius,
            st.paddingTop,
            hst ? hst.backgroundColor + ':' + hst.borderBottomWidth : '',
            cst ? cst.display + ':' + cst.gridTemplateColumns + ':' + (content.firstElementChild?.className || '') : '',
          ].join('|');
        });
        return {
          foundAll: nodes.every(Boolean),
          fallbackCount: fallbackNodes.length,
          distinctCount: new Set(metrics).size,
        };
      })()`);
      assert.equal(sigs.foundAll, true, `All variants present for ${spec.name}`);
      assert.equal(sigs.fallbackCount, 2, `Unknown variant must fall back to original for ${spec.name}`);
      assert.ok(sigs.distinctCount >= 3, `Variants must show distinct visual styles for ${spec.name}: ${sigs.distinctCount}`);

      await client.screenshot(spec.screenshot, true);

      for (const [vw, vh, mobile] of [[768, 1024, false], [390, 844, true]]) {
        await client.setViewport(vw, vh, mobile);
        const overflow = await client.eval(
          `document.documentElement.scrollWidth - document.documentElement.clientWidth`
        );
        assert.ok(overflow <= 0, `${spec.name} overflow at ${vw}x${vh}: ${overflow}`);
      }
    }
    console.log("✔ All 20 component/variant combinations, fallback, screenshots & viewports verified");

    // Stage 2: Experimentar, Editar (live variant switch + persistence), Apresentar & Exported Frontend
    await client.setViewport(1440, 900, false);
    const comp = await createProject("em-branco", "Composição Variantes");
    const compDoc = buildCompositionDoc(comp.design);
    await saveProject(comp.id, compDoc, "Composição Variantes");

    // Experimentar: Ocean Breeze Dark + 3 densities
    await client.goto(`${BASE_URL}/play/${comp.id}`);
    await client.waitFor(
      `(() => {
        const d = document.querySelector('[data-testid="playground-preview-iframe"]')?.contentDocument;
        return Boolean(d?.querySelector('[data-visual-variant="featured"]'))
          && Boolean(d?.querySelector('[data-visual-variant="executive"]'))
          && Boolean(d?.querySelector('[data-visual-variant="editorial"]'))
          && Boolean(d?.querySelector('[data-visual-variant="outlined"]'))
          && Boolean(d?.querySelector('[data-visual-variant="profile"]'));
      })()`,
      15000,
      "Playground iframe rendered all 5 variant blocks"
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
    await client.screenshot("variants-composition-dark.png");

    // Switch back to default light & save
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
    console.log("✔ Playground Dark Ocean Breeze & 3 densities verified + screenshot saved");

    // Editar (Puck): select DashboardCard with slot content, switch visualVariant live, verify description & save persistence
    await client.goto(`${BASE_URL}/projects/${comp.id}/edit`);
    await client.waitFor(
      `(() => {
        const f = document.querySelector('#preview-frame');
        return Boolean(f?.contentDocument?.querySelector('[data-puck-component*="vv-dc-edit"]'));
      })()`,
      15000,
      "Edit mode loaded composition"
    );

    await client.eval(`(() => {
      const f = document.querySelector('#preview-frame');
      const target = [...f.contentDocument.querySelectorAll('[data-puck-component]')].find(el => el.dataset.puckComponent?.includes('vv-dc-edit'));
      target?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    })()`);
    await client.waitFor(
      `Boolean(document.querySelector('[data-testid="visual-variant-select"]'))`,
      5000,
      "VisualVariant selector opened in Puck editor"
    );

    const switchEditorVariant = async (nextId) => {
      await client.eval(`(() => {
        const select = document.querySelector('[data-testid="visual-variant-select"]');
        select.focus();
        select._valueTracker?.setValue('');
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
        setter.call(select, '${nextId}');
        select.dispatchEvent(new Event('change', { bubbles: true }));
      })()`);
    };

    await switchEditorVariant("minimal");
    await client.waitFor(
      `(() => {
        const f = document.querySelector('#preview-frame').contentDocument;
        const desc = document.querySelector('[data-testid="visual-variant-description"]')?.textContent || '';
        return Boolean(f.querySelector('#vv-dc-edit, [data-puck-component*="vv-dc-edit"] [data-visual-variant="minimal"]'))
          || (Boolean(f.querySelector('[data-visual-variant="minimal"]')) && desc.includes('Superfície plana'));
      })()`,
      5000,
      "DashboardCard switched immediately to minimal in Puck"
    );

    await switchEditorVariant("refined");
    await client.waitFor(
      `(() => {
        const f = document.querySelector('#preview-frame').contentDocument;
        const desc = document.querySelector('[data-testid="visual-variant-description"]')?.textContent || '';
        return Boolean(f.querySelector('[data-visual-variant="refined"]'))
          && f.body.innerText.includes('Fila principal: OK')
          && desc.includes('Cabeçalho em faixa superior');
      })()`,
      5000,
      "DashboardCard switched to refined while preserving slot child"
    );

    await client.eval(`document.querySelector('[data-testid="editor-save-button"]').click()`);
    await client.waitFor(
      `document.querySelector('[data-testid="editor-save-button"]').disabled === true`,
      5000,
      "Editor saved visualVariant change"
    );

    // Reload edit page & verify persisted variant
    await client.goto(`${BASE_URL}/projects/${comp.id}/edit`);
    await client.waitFor(
      `Boolean(document.querySelector('#preview-frame')?.contentDocument?.querySelector('[data-visual-variant="refined"]'))`,
      15000,
      "Persisted refined visualVariant verified after reload"
    );
    console.log("✔ Edit mode live variant switching, slot preservation & save persistence verified");

    // Apresentar & Exported Frontend parity
    await client.goto(`${BASE_URL}/projects/${comp.id}`);
    await client.waitFor(
      `Boolean(document.querySelector('[data-visual-variant="refined"]')) && Boolean(document.querySelector('[data-visual-variant="profile"]'))`,
      10000,
      "Present mode rendered persisted composition"
    );

    const presentMetrics = await client.eval(`(async () => {
      await document.fonts.ready;
      return {
        variants: Array.from(document.querySelectorAll('[data-visual-variant]')).map((el) => el.getAttribute('data-visual-variant')),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        hasSlotBadge: document.body.innerText.includes('Fila principal: OK'),
      };
    })()`);
    assert.ok(presentMetrics.variants.includes("refined"));
    assert.ok(presentMetrics.overflow <= 0);
    assert.equal(presentMetrics.hasSlotBadge, true);

    const exportRes = await fetch(`${BASE_URL}/projects/${comp.id}/export`);
    assert.equal(exportRes.status, 200);
    const zipBuffer = Buffer.from(await exportRes.arrayBuffer());
    const zip = await JSZip.loadAsync(zipBuffer);

    for (const entryName of Object.keys(zip.files)) {
      const entry = zip.files[entryName];
      if (entry.dir) continue;
      const outPath = path.join(exportExtractDir, entryName);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, await entry.async("nodebuffer"));
    }

    const exportedFrontend = path.join(exportExtractDir, "frontend");
    const designMd = fs.readFileSync(path.join(exportExtractDir, "DESIGN.md"), "utf8");
    const componentsMd = fs.readFileSync(path.join(exportExtractDir, "components.md"), "utf8");
    assert.match(designMd, /"id": "refined"/);
    assert.match(componentsMd, /"varianteVisual":\{"id":"refined","nome":"Sofisticado"/);
    assert.equal(fs.existsSync(path.join(exportedFrontend, "src/puck/components/visual-variants.ts")), true);
    assert.equal(fs.existsSync(path.join(exportedFrontend, "src/puck/config/fields/visual-variant-field.tsx")), false);

    execFileSync(NPM_BIN, ["install", "--no-audit", "--no-fund"], {
      cwd: exportedFrontend,
      stdio: "inherit",
    });
    for (const args of [["run", "typecheck"], ["run", "build"]]) {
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
      const previewUrl = `http://127.0.0.1:${PREVIEW_PORT}/`;
      await waitForHttp(previewUrl);
      await client.setViewport(1440, 900, false);
      await client.goto(previewUrl);
      await client.waitFor(
        `Boolean(document.querySelector('[data-visual-variant="refined"]'))`,
        10000,
        "Exported frontend rendered"
      );

      const exportedMetrics = await client.eval(`(async () => {
        await document.fonts.ready;
        return {
          variants: Array.from(document.querySelectorAll('[data-visual-variant]')).map((el) => el.getAttribute('data-visual-variant')),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          hasSlotBadge: document.body.innerText.includes('Fila principal: OK'),
        };
      })()`);
      assert.deepStrictEqual(exportedMetrics, presentMetrics);
      await client.screenshot("variants-exported-frontend.png");
      console.log("✔ DOM metrics & visualVariant parity between Apresentar and Exported Frontend verified + screenshot saved");
    } finally {
      previewServer.kill("SIGTERM");
    }

    // Stage 3: React harness verifying focus & state preservation (DashboardCard slot & CardGrid button) + KpiCard featured badges in Light/Dark
    const harnessMain = `import { useState } from "react";
import { createRoot } from "react-dom/client";
import "./theme.css";
import { CardGrid } from "~/puck/config/components/card-grid/card-grid";
import { DashboardCard } from "~/puck/config/components/dashboard-card/dashboard-card";
import { KpiCard } from "~/puck/config/components/kpi-card/kpi-card";
import type {
  CardGridVisualVariant,
  DashboardCardVisualVariant,
} from "~/puck/components/visual-variants";

declare global {
  interface Window {
    __vvHarness?: {
      setVariant: (next: DashboardCardVisualVariant) => void;
      setCardGridVariant: (next: CardGridVisualVariant) => void;
      setThemeMode: (mode: "light" | "dark") => void;
    };
  }
}

function SlotWidget() {
  const [count, setCount] = useState(0);
  const [text, setText] = useState("Inicial");
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <input
        data-testid="slot-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full rounded border border-input px-2 py-1 text-sm"
      />
      <button
        type="button"
        data-testid="slot-counter"
        onClick={() => setCount((c) => c + 1)}
        className="rounded border border-border px-2 py-1 text-xs"
      >
        Cliques: {count}
      </button>
    </div>
  );
}

const stableSlot = ({ className }: { className?: string }) => (
  <div className={className}>
    <SlotWidget />
  </div>
);

function Harness() {
  const [variant, setVariant] = useState<DashboardCardVisualVariant>("original");
  const [gridVariant, setGridVariant] = useState<CardGridVisualVariant>("original");
  const [themeMode, setThemeMode] = useState<"light" | "dark">("light");
  window.__vvHarness = {
    setVariant,
    setCardGridVariant: setGridVariant,
    setThemeMode,
  };

  return (
    <div
      data-accio-theme=""
      data-theme-mode={themeMode}
      data-theme-preset="default"
      className={\`min-h-screen space-y-6 bg-background p-6 text-foreground \${themeMode === "dark" ? "dark" : ""}\`}
    >
      <DashboardCard
        visualVariant={variant}
        title="Card com Estado no Slot"
        description="Preserva foco e estado interno"
        icon="layers"
        size="default"
        badge={{ label: "Ativo", variant: "secondary" }}
        bodyText="Alternância dinâmica de variante."
        footerButton={{ label: "Ação", url: "#acao", variant: "outline", size: "sm" }}
        content={stableSlot}
      />

      <div data-testid="card-grid-harness">
        <CardGrid
          visualVariant={gridVariant}
          heading="Módulos com Foco"
          columns="2"
          cards={[
            {
              icon: "shield",
              heading: "Permissões",
              description: "Controle de papéis.",
              button: { label: "Abrir permissões", url: "#permissoes", variant: "outline", size: "sm" },
            },
            {
              icon: "users",
              heading: "Equipes",
              description: "Operadores ativos.",
              button: { label: "Gerenciar equipes", url: "#equipes", variant: "outline", size: "sm" },
            },
          ]}
        />
      </div>

      <div data-testid="kpi-featured-badges" className="grid grid-cols-2 gap-4">
        <KpiCard visualVariant="featured" title="KPI Default" value="100" trend="up" delta="+5%" badgeLabel="Padrão" badgeVariant="default" />
        <KpiCard visualVariant="featured" title="KPI Secondary" value="200" trend="neutral" delta="0%" badgeLabel="Secundário" badgeVariant="secondary" />
        <KpiCard visualVariant="featured" title="KPI Destructive" value="14" trend="down" delta="-9%" badgeLabel="Crítico" badgeVariant="destructive" />
        <KpiCard visualVariant="featured" title="KPI Outline" value="80%" trend="up" delta="+2%" badgeLabel="Contorno" badgeVariant="outline" />
      </div>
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
      await client.goto(harnessUrl);
      await client.waitFor(`Boolean(document.querySelector('[data-testid="slot-input"]'))`, 10000, "Slot harness mounted");

      await client.eval(`(() => {
        const input = document.querySelector('[data-testid="slot-input"]');
        window.__initialInputNode = input;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(input, 'Valor preservado no slot');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('[data-testid="slot-counter"]').click();
        document.querySelector('[data-testid="slot-counter"]').click();
        input.focus();
      })()`);

      for (const nextVariant of ["minimal", "refined", "featured", "original"]) {
        await client.eval(`window.__vvHarness.setVariant('${nextVariant}')`);
        await client.waitFor(
          `document.querySelector('[data-visual-variant="${nextVariant}"]')`,
          3000,
          `Harness switched to ${nextVariant}`
        );
        const state = await client.eval(`({
          sameNode: document.querySelector('[data-testid="slot-input"]') === window.__initialInputNode,
          focused: document.activeElement === window.__initialInputNode,
          value: document.querySelector('[data-testid="slot-input"]').value,
          counterText: document.querySelector('[data-testid="slot-counter"]').textContent,
        })`);
        assert.deepEqual(state, {
          sameNode: true,
          focused: true,
          value: "Valor preservado no slot",
          counterText: "Cliques: 2",
        });
      }
      console.log("✔ Slot DOM identity, focus, input value & state preserved across all 4 variants");

      // CardGrid button focus preservation across all 4 variants
      await client.eval(`(() => {
        const btn = document.querySelector('[data-testid="card-grid-harness"] a, [data-testid="card-grid-harness"] button');
        window.__initialGridBtn = btn;
        btn.focus();
      })()`);
      assert.equal(
        await client.eval(`document.activeElement === window.__initialGridBtn`),
        true,
        "Initial CardGrid button focused"
      );
      for (const nextGridVariant of ["outlined", "elevated", "minimal", "original"]) {
        await client.eval(`window.__vvHarness.setCardGridVariant('${nextGridVariant}')`);
        await client.waitFor(
          `document.querySelector('[data-testid="card-grid-harness"] [data-visual-variant="${nextGridVariant}"]')`,
          3000,
          `CardGrid switched to ${nextGridVariant}`
        );
        const gridFocusState = await client.eval(`({
          sameNode: document.querySelector('[data-testid="card-grid-harness"] a, [data-testid="card-grid-harness"] button') === window.__initialGridBtn,
          focused: document.activeElement === window.__initialGridBtn,
        })`);
        assert.deepEqual(gridFocusState, { sameNode: true, focused: true });
      }
      console.log("✔ CardGrid button DOM identity & focus preserved across all 4 variants");

      // KpiCard featured badgeVariant semantics & Light/Dark contrast check
      for (const mode of ["light", "dark"]) {
        await client.eval(`window.__vvHarness.setThemeMode('${mode}')`);
        await client.waitFor(
          `document.querySelector('[data-accio-theme]')?.getAttribute('data-theme-mode') === '${mode}'`,
          3000,
          `Theme mode ${mode}`
        );
        const badgeStyles = await client.eval(`(() => {
          const badges = Array.from(document.querySelectorAll('[data-testid="kpi-featured-badges"] [data-slot="badge"]'));
          return badges.map((el) => {
            const st = getComputedStyle(el);
            return {
              variant: el.getAttribute('data-variant'),
              bg: st.backgroundColor,
              border: st.borderColor,
              color: st.color,
            };
          });
        })()`);
        assert.deepEqual(
          badgeStyles.map((b) => b.variant),
          ["default", "secondary", "destructive", "outline"]
        );
        const distinctSignatures = new Set(badgeStyles.map((b) => `${b.bg}|${b.border}|${b.color}`));
        assert.equal(distinctSignatures.size, 4, `All 4 badgeVariants must look distinct in ${mode}`);
        for (const item of badgeStyles) {
          assert.notEqual(item.color, item.bg, `Badge ${item.variant} must have readable contrast in ${mode}`);
        }
        const destructive = badgeStyles.find((b) => b.variant === "destructive");
        const secondary = badgeStyles.find((b) => b.variant === "secondary");
        const def = badgeStyles.find((b) => b.variant === "default");
        assert.notEqual(destructive.bg, "rgba(0, 0, 0, 0)");
        assert.notEqual(destructive.bg, secondary.bg);
        assert.notEqual(destructive.bg, def.bg);
      }
      console.log("✔ KpiCard featured badgeVariant semantics & Light/Dark contrast verified");
    } finally {
      harnessServer.kill("SIGTERM");
    }

    assert.equal(client.errors.length, 0, `Browser errors:\n${client.errors.join("\n")}`);
    console.log("✔ ALL PHASE 9.1 VISUAL VARIANT VALIDATIONS PASSED WITH 0 ERRORS!");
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
