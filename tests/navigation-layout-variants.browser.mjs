// Run against AccioDesign using a temporary ACCIO_DATA_DIR.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { build } from "esbuild";
import JSZip from "jszip";

const base = process.env.ACCIO_TEST_URL ?? "http://127.0.0.1:5222";
const output = process.env.ACCIO_TEST_OUTPUT ?? await fs.mkdtemp(path.join(os.tmpdir(), "accio-navigation-"));
const session = process.env.ACCIO_BROWSER_SESSION ?? `accio-navigation-${process.pid}`;
const chromium = process.env.ACCIO_CHROME ?? "/usr/bin/chromium";
const previewPort = process.env.ACCIO_PREVIEW_PORT ?? "5223";
const viewports = [["desktop", 1440, 1000], ["tablet", 768, 1024], ["mobile", 390, 844]];
const variants = [
  { name: "essencial", shell: "minimal", header: "minimal", page: "compact", breadcrumb: "minimal", footer: "minimal" },
  { name: "editorial", shell: "floating", header: "centered", page: "editorial", breadcrumb: "segmented", footer: "columns" },
  { name: "executiva", shell: "executive", header: "executive", page: "executive", breadcrumb: "pill", footer: "editorial" },
];

function browser(...args) {
  return execFileSync("agent-browser", ["--session", session, "--executable-path", chromium, ...args], {
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  });
}

function evaluate(expression) {
  return JSON.parse(browser("--json", "eval", expression)).data.result;
}

const waitFor = (expression) => browser("wait", "--fn", `Boolean(${expression})`);
const present = (id) => `${base}/projects/${id}`;

async function fixtureData() {
  await fs.mkdir(".cache", { recursive: true });
  const directory = await fs.mkdtemp(".cache/navigation-fixture-");
  try {
    const bundle = path.join(directory, "fixture.mjs");
    await build({
      stdin: {
        contents: `
          import { createThemeFromPreset } from "./app/theme/schema";
          const themes = Object.fromEntries(["light", "dark"].map((mode) => [
            mode, createThemeFromPreset(mode === "dark" ? "ocean-breeze" : "clean-slate", mode),
          ]));
          console.log(JSON.stringify(themes));
        `,
        loader: "ts",
        resolveDir: process.cwd(),
      },
      outfile: bundle, bundle: true, platform: "node", format: "esm", packages: "external",
    });
    return JSON.parse(execFileSync(process.execPath, [bundle], { encoding: "utf8" }));
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
}

const link = (label, url) => ({ label, url: `#${url}` });

function content(v) {
  const block = (type, id, variant, props) => ({
    type,
    props: { id, ...(variant ? { visualVariant: variant } : {}), ...props },
  });
  const projects = link("Projetos", "projetos");
  const collection = link("Acervo digital", "acervo");
  const activity = link("Atividade", "atividade");
  return [block("AppSidebar", "workspace", v.shell, {
    brandName: "Cartografia",
    brandSubtitle: "Estúdio de pesquisa",
    brandIcon: "globe",
    user: { name: "Nina Costa", role: "Coordenação", initials: "NC" },
    groups: [
      { title: "Workspace", items: [
        { ...projects, icon: "layout-dashboard", active: true, badge: "8" },
        { ...collection, icon: "database" }, { ...activity, icon: "activity" },
      ] },
      { title: "Gestão", items: [
        { ...link("Equipe", "equipe"), icon: "users" },
        { ...link("Configurações", "configuracoes"), icon: "settings" },
      ] },
    ],
    content: [
      block("Header", "header", v.header, {
        companyName: "Observatório territorial",
        primaryNavigation: [
          link("Planejamento", "planejamento"),
          {
            label: "Recursos", description: "Materiais de referência para o trabalho de campo.",
            items: [link("Guia de campo", "guia"), link("Metodologia", "metodologia")],
            cta: { ...link("Abrir biblioteca", "biblioteca"), variant: "outline" },
          },
        ],
        secondaryNavigation: [{ ...link("Relatórios", "relatorios"), variant: "outline" }],
      }),
      block("BreadcrumbNav", "breadcrumb", v.breadcrumb, {
        items: [link("Workspace", "workspace"), projects],
        currentPage: "Expedições",
        badge: { label: "Em andamento", variant: "secondary" },
        action: { ...link("Histórico", "historico"), variant: "ghost", size: "sm" },
      }),
      block("PageHeader", "page", v.page, {
        title: "Expedições de campo",
        subtitle: "Acompanhe o levantamento de campo, a coleta de registros e as próximas saídas da equipe.",
        badge: { label: "Ciclo 04", variant: "outline" },
        actions: [
          { ...link("Ver calendário", "calendario"), variant: "outline" },
          { ...link("Nova expedição", "nova"), variant: "secondary", icon: "plus" },
        ],
        showSeparator: true,
      }),
      block("Stats", "indicators", null, {
        layout: "inline",
        statistics: [
          { label: "Expedições ativas", value: "08" },
          { label: "Registros de campo", value: "124" },
          { label: "Locais cadastrados", value: "32" },
          { label: "Saídas programadas", value: "16" },
        ],
      }),
      block("Footer", "footer", v.footer, {
        companyName: "Cartografia",
        tagLine: "Pesquisa de campo e documentação do território.",
        address: "Estúdio de pesquisa\nRecife, PE",
        legalLinks: [link("Privacidade", "privacidade"), link("Termos de uso", "termos")],
        navigation: [
          { label: "Pesquisa", items: [projects, collection] },
          { label: "Documentação", items: [link("Metodologia", "metodologia"), link("Guia de campo", "guia")] },
          { label: "Estúdio", items: [link("Equipe", "equipe"), link("Contato", "contato")] },
        ],
      }),
    ],
  })];
}

async function getZip(id) {
  const response = await fetch(`${present(id)}/export`);
  assert.equal(response.status, 200);
  const bytes = Buffer.from(await response.arrayBuffer());
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
  const design = JSON.parse(await zip.file("design.json").async("string"));
  return { bytes, zip, design };
}

async function createProject() {
  const res = await fetch(`${base}/?index`, {
    method: "POST",
    body: new URLSearchParams({ intent: "create", templateId: "em-branco", name: "Expedições de campo" }),
    redirect: "manual",
  });
  const location = res.headers.get("location");
  assert.match(location ?? "", /^\/play\/proj-/);
  return location.split("/").at(-1);
}

async function save(id, design) {
  const response = await fetch(`${base}/play/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: design }),
  });
  assert.equal(response.status, 200);
}

const visualSignature = `(() => {
  const shell = document.querySelector('[data-testid=app-sidebar-shell]');
  const header = shell.querySelector('header');
  const breadcrumb = shell.querySelector('[data-slot=breadcrumb-list]');
  const title = shell.querySelector('h1');
  const footer = shell.querySelector('[aria-label="Navegação do rodapé"]').previousElementSibling;
  return [
    shell.querySelector('[data-slot=sidebar]').offsetWidth,
    header.offsetHeight,
    getComputedStyle(title).fontSize,
    [getComputedStyle(breadcrumb).gap, getComputedStyle(breadcrumb).padding, getComputedStyle(breadcrumb.querySelector('[data-slot=breadcrumb-separator]')).display].join("/"),
    getComputedStyle(footer.querySelector('h2')).fontSize,
  ];
})()`;
const expected = (v) => [v.shell, v.header, v.breadcrumb, v.page, "original", v.footer];
const readVariants = `Array.from(document.querySelectorAll("[data-visual-variant]"), el => el.dataset.visualVariant)`;
const noOverflow = `document.documentElement.scrollWidth <= innerWidth + 1`;

async function capture(name) {
  evaluate("document.fonts.ready.then(() => true)");
  browser("screenshot", "--full", path.join(output, `${name}.png`));
}

function checkComposition(v, mode, navigationMode) {
  waitFor(`document.querySelector('[data-theme-mode="${mode}"]') && document.querySelector('a[href="#privacidade"]')`);
  assert.deepEqual(evaluate(readVariants), expected(v));
  assert.equal(evaluate(noOverflow), true, `${v.name} ${mode} ${navigationMode} overflow`);
  assert.equal(evaluate(`document.querySelector('[data-testid=app-sidebar-shell]').dataset.navMode`), navigationMode);
  assert.equal(evaluate(`document.querySelector('[aria-label="Trilha de navegação"] [aria-current="page"]').textContent`), "Expedições");
  assert.equal(evaluate(`document.querySelector('a[aria-current=page]').getAttribute('href')`), "#projetos");
  assert.equal(evaluate(`document.querySelector('h1').textContent`), "Expedições de campo");
}

function verifyMenuKeys(desktop) {
  const menu = desktop ? "header button[data-slot=navigation-menu-trigger]" : 'button[aria-label="Abrir menu"]';
  browser("focus", menu);
  browser("press", "Enter");
  waitFor(`${desktop ? "document.querySelector('header button[aria-expanded=true]')" : "document.activeElement.getAttribute('aria-expanded') === 'true'"}`);
  waitFor(`Array.from(document.querySelectorAll('header a[href="#guia"]')).some(el => el.getClientRects().length)`);
  if (!desktop) {
    assert.equal(evaluate(`Boolean(document.querySelector('header a[href="#biblioteca"]'))`), true);
    browser("press", "Tab");
    assert.equal(evaluate("document.activeElement.getAttribute('href')"), "#planejamento");
  }
  browser("press", "Escape");
  waitFor(`document.activeElement.getAttribute('aria-expanded') === 'false'`);
  assert.match(evaluate("document.activeElement.outerHTML"), desktop ? /Recursos/ : /Abrir menu/);
  evaluate("document.activeElement.blur()");
}

function verifyLinkKeys() {
  for (const selector of [
    'a[aria-current="page"][href="#projetos"]',
    '[aria-label="Trilha de navegação"] a[href="#workspace"]',
    '[aria-label="Navegação do rodapé"] a[href="#contato"]',
  ]) {
    const href = evaluate(`(() => {
      const link = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el => el.getClientRects().length);
      link.focus();
      return link.hash;
    })()`);
    browser("press", "Enter");
    assert.equal(evaluate("location.hash"), href);
  }
  evaluate(`history.replaceState(null, "", location.pathname); document.activeElement.blur(); window.scrollTo(0, 0)`);
}

function selectBlock(id, variant) {
  const find = `document.querySelector('#preview-frame').contentDocument.querySelector('[data-puck-component*="${id}"]')`;
  waitFor(`document.querySelector('#preview-frame')?.contentDocument?.querySelector('[data-puck-component*="${id}"]')`);
  evaluate(`(() => {
    const node = ${find};
    node.dispatchEvent(new node.ownerDocument.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
  })()`);
  waitFor(`document.querySelector('[data-testid=visual-variant-select]')`);
  assert.equal(evaluate("document.querySelector('[data-testid=visual-variant-select]').value"), variant);
}

let preview;
const palette = await fixtureData();
await fs.mkdir(output, { recursive: true });
console.log(`Evidências em ${output}`);
try {
  browser("open", base);
  assert.match(browser("snapshot", "-i"), /AccioDesign/);
  const [id, editorId] = await Promise.all([createProject(), createProject()]);
  const { design: seed } = await getZip(id);
  const preset = (v, mode, navigationMode) => {
    const design = structuredClone(seed);
    Object.assign(design.root.props, {
      theme: palette[mode], navigationMode, layoutWidth: { mode: "fluid" },
    });
    design.content = content(v);
    return design;
  };

  const signatures = [];
  for (const v of variants) {
    for (const mode of ["light", "dark"]) {
      await save(id, preset(v, mode, "sidebar"));
      browser("open", present(id));
      for (const [device, width, height] of viewports) {
        browser("set", "viewport", String(width), String(height));
        checkComposition(v, mode, "sidebar");
        if (device !== "tablet") {
          verifyMenuKeys(device === "desktop");
          verifyLinkKeys();
        }
        await capture(`${v.name}-${mode}-${device}`);
        if (device === "desktop" && mode === "light") signatures.push(evaluate(visualSignature));
      }
      const audit = JSON.parse(browser("--json", "a11y", "--selector", "[data-testid=app-sidebar-shell]"));
      await fs.writeFile(path.join(output, `a11y-${v.name}-${mode}.json`), JSON.stringify(audit.data, null, 2));
      assert.equal(audit.success, true, audit.error);
      const violations = audit.data.violations ?? audit.data.result?.violations;
      assert.ok(Array.isArray(violations), "Resultado axe sem lista de violações");
      const findings = violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => ({ id, target })));
      const outOfScope = evaluate(`${JSON.stringify(findings)}.filter(({ id, target }) =>
        id === "color-contrast" && target.length === 1 &&
        document.querySelector(target[0])?.closest('[data-visual-variant="original"]'))`);
      // Ocean Breeze's muted foreground already affects the unchanged Stats block.
      assert.deepEqual(findings.filter(({ target }) =>
        !outOfScope.some((finding) => String(finding.target) === String(target))), []);
    }
    for (const navigationMode of ["rail", "topnav"]) {
      await save(id, preset(v, "light", navigationMode));
      browser("open", present(id));
      for (const [device, width, height] of [viewports[0], viewports[2]]) {
        browser("set", "viewport", String(width), String(height));
        checkComposition(v, "light", navigationMode);
        if (device === "desktop") await capture(`${v.name}-${navigationMode}`);
      }
    }
    console.log(`Composição ${v.name}: temas, tamanhos, navegação e teclado`);
  }

  for (const [index, component] of ["AppSidebar", "Header", "PageHeader", "BreadcrumbNav", "Footer"].entries()) {
    assert.equal(new Set(signatures.map((signature) => signature[index])).size, variants.length, `Composição de ${component}`);
  }

  const first = variants[0];
  const last = variants[2];
  await save(editorId, preset(first, "light", "sidebar"));
  browser("set", "viewport", "1440", "1000");
  browser("open", `${present(editorId)}/edit`);
  for (const [blockId, prop] of Object.entries({
    header: "header", breadcrumb: "breadcrumb", page: "page", footer: "footer", workspace: "shell",
  })) {
    selectBlock(blockId, first[prop]);
    browser("select", "[data-testid=visual-variant-select]", last[prop]);
    waitFor(`(() => {
      const target = document.querySelector('#preview-frame').contentDocument.querySelector('[data-puck-component*="${blockId}"]');
      const block = target?.matches('[data-visual-variant]') ? target : target?.querySelector('[data-visual-variant]');
      return block?.dataset.visualVariant === "${last[prop]}";
    })()`);
  }
  browser("click", "[data-testid=editor-save-button]");
  waitFor('document.querySelector("[data-testid=editor-save-button]").disabled');
  browser("open", `${present(editorId)}/edit`);
  selectBlock("workspace", last.shell);
  const { bytes, zip, design } = await getZip(editorId);
  assert.deepEqual(design.content, content(last));
  assert.deepEqual(JSON.parse(await zip.file("frontend/src/design.json").async("string")), design);
  assert.deepEqual((await getZip(editorId)).bytes, bytes);

  browser("open", `${base}/play/${editorId}`);
  waitFor(`document.querySelector('[data-testid=playground-preview-iframe]')?.contentDocument?.querySelector('[data-visual-variant="pill"]')`);
  console.log("Puck: 5 seletores, Salvar, recarga, Experimentar e ZIP determinístico");

  const extracted = await fs.mkdtemp(path.join(output, "export-"));
  const standalone = path.join(extracted, "frontend");
  const archive = path.join(output, "design.zip");
  await fs.writeFile(archive, bytes);
  execFileSync("unzip", ["-q", archive, "frontend/*", "-d", extracted]);
  for (const args of [["install", "--no-audit", "--no-fund"], ["run", "typecheck"], ["run", "build"]]) {
    execFileSync("npm", args, { cwd: standalone, stdio: "inherit" });
  }
  preview = spawn("npm", ["exec", "--", "vite", "preview", "--host", "127.0.0.1", "--port", previewPort, "--strictPort"], {
    cwd: standalone, detached: true, stdio: ["ignore", "ignore", "inherit"],
  });
  const standaloneUrl = `http://127.0.0.1:${previewPort}`;
  for (let i = 0; i < 80; i++) {
    if (await fetch(standaloneUrl).then((res) => res.ok, () => false)) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  const metrics = `(async () => {
    await document.fonts.ready;
    return [...document.querySelectorAll('[data-visual-variant]')].map((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    });
  })()`;
  for (const [device, width, height] of viewports) {
    browser("set", "viewport", String(width), String(height));
    browser("open", present(editorId));
    checkComposition(last, "light", "sidebar");
    const original = evaluate(metrics);
    await capture(`present-${device}`);
    browser("open", standaloneUrl);
    checkComposition(last, "light", "sidebar");
    assert.deepEqual(evaluate(metrics), original, `Paridade no viewport ${device}`);
    await capture(`frontend-${device}`);
  }
  console.log("Frontend isolado: paridade geométrica em desktop, tablet e mobile");
} finally {
  if (preview?.pid) process.kill(-preview.pid, "SIGTERM");
  browser("close");
}
