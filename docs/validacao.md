# Validação e regressões

[Voltar ao README](../README.md)

## Verificações do repositório

Execute na raiz do AccioDesign.

```bash
npm test
npm run typecheck
npm run build
```

`npm test` compila a suíte com esbuild e usa `node:test`. Os testes cobrem templates, persistência, temas, catálogo, estrutura do frontend e determinismo do ZIP. A suíte também confere o frontmatter YAML, as referências e o Engineering Quality Gate nas duas entradas da skill, compara os cinco arquivos portáteis com a fonte canônica e verifica a ausência de `.agents` no ZIP. O typecheck gera tipos de rota e executa o TypeScript. O build gera o cliente e o servidor em `build/`, executável por `npm run start`.

## CI híbrido em pull requests

O CI tem dois caminhos conforme a autoria do PR e o repositório de origem da branch.

| Autor do PR | Origem da branch | Onde validar |
| --- | --- | --- |
| `leogoecking` | Próprio AccioDesign | AccioCI, no repositório privado com runner isolado |
| `leogoecking` | Fork | GitHub Actions em `ubuntu-latest` |
| Colaborador ou Dependabot | Próprio AccioDesign ou fork | GitHub Actions em `ubuntu-latest` |

O job externo usa o evento `pull_request` e executa `npm ci`, `npm run typecheck`, `npm test` e `npm run build` com Node.js 24. Ele tem permissão `contents: read`, desabilita a persistência das credenciais de checkout e cancela execuções obsoletas do mesmo PR. A execução em forks segue a política de aprovação do GitHub para o repositório. [Workflow do CI externo](../.github/workflows/external-ci.yml) · [Eventos de pull request e forks](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request)

Para revisar um PR interno, use o resultado do AccioCI associado ao SHA atual do PR. O GitHub pode exibir sucesso para um job ignorado pela condição, embora as etapas de validação não tenham rodado. Trate esse resultado como **não executado** ao registrar a evidência. [Comportamento de jobs condicionais](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-jobs-with-conditions)

## Testes de navegador e pacote

Para evitar usar dados de trabalho, inicie um servidor dedicado em um terminal.

```bash
ACCIO_DATA_DIR="$(mktemp -d)" npm run dev -- --host 127.0.0.1 --port 5199 --strictPort
```

Em outro terminal, execute os comandos abaixo na raiz do projeto. Os scripts de navegador usam Chromium via agent-browser. Os testes do frontend usam também `npm` e `unzip`. A comparação de imagens usa ImageMagick. O ambiente deve ter os executáveis disponíveis no `PATH`.

```bash
bash tests/export.browser.sh
bash tests/navigation.browser.sh
bash tests/editor-save.browser.sh
node tests/executable-export.mjs
```

Os três primeiros verificam o download, a proteção de alterações pendentes, a navegação e o salvamento. O último exporta os três templates e a estrutura em branco, extrai os ZIPs e executa instalação, typecheck e build fora do repositório. Em seguida, substitua `<diretório-impresso>` pelo caminho que o script exibiu.

```bash
node tests/executable-export.browser.mjs <diretório-impresso>
```

A comparação executa os builds independentes, mede estilos e estados renderizados, testa a busca da tabela administrativa e grava os PNGs e o relatório em `capturas/` no diretório temporário. Na validação original da exportação React foram comparados 12 pares em 1440×900, 768×1024 e 390×844. Sistema administrativo e Em branco coincidiram. Dashboard operacional e Central de atendimento tiveram diferença normalizada de até 0,018% na configuração testada.

## Runtime React

```bash
node tests/stable-export-runtime.browser.mjs
```

O teste extrai um frontend, instala, compila e usa Chromium para atualizar um formulário aninhado em abas. Verifica foco, conteúdo digitado, identidade dos nós do DOM, aba ativa, atualização dos dados e inclusão, remoção e reordenação de blocos e slots. Na validação da estabilização, o campo permaneceu focado com o texto digitado durante as três atualizações, e os 12 PNGs de comparação permaneceram idênticos aos da validação anterior.

## Responsividade

```bash
ACCIO_TEST_RESPONSIVE=1 node tests/executable-export.mjs
node tests/responsive-layout.browser.mjs <diretório-impresso>
bash tests/responsive-width-controls.browser.sh
```

A matriz inclui os três templates, a estrutura em branco, uma composição com os 40 blocos e dois documentos com shell curto em modo Fluido e legado. Cada cenário usa uma combinação de largura, navegação, densidade e tema em Experimentar, Editar, Apresentar e no frontend exportado. O script redimensiona a janela, mede largura, altura e overflow, e verifica a identidade do nó de layout. A regressão do shell longo rola até o último formulário. O relatório `responsividade.json` fica ao lado dos sete pacotes extraídos, dentro de `TMPDIR` ou do diretório temporário do sistema. O último comando verifica a persistência da largura ao alternar entre os modos.

Na validação da responsividade global, as 168 verificações passaram em 390×844, 768×1024, 1366×768, 1920×1080, 2560×1440 e 3440×1440. O shell curto ocupou a altura disponível em modo Fluido, o longo permitiu rolar até o formulário e a página permaneceu sem overflow horizontal. A grade passou de uma para quatro colunas e a tabela rolou na própria região. Dos 21 pares comparados, 15 coincidiram, com diferença normalizada máxima de 0,016%.

## Descoberta da skill

Os testes de descoberta anteriores usaram Codex CLI 0.172.0 via `skills/list` e Antigravity CLI 1.5.18 pelos comandos disponíveis em uma sessão ACP, com a skill em um workspace temporário. A distribuição global passou pela homologação do operador nos dois agentes.

Na mudança para a distribuição portátil, o Skills CLI 1.9.0 instalou a skill de `leogoecking/AccioDesign` no escopo global de um ambiente isolado com Codex, Antigravity e Antigravity CLI selecionados. Foram conferidos os cinco arquivos em `~/.agents/skills/acciodesign/` e a instalação adicional para Antigravity em `~/.gemini/config/skills/acciodesign/`. A atualização por nome e escopo confirmou que a instalação já estava atualizada. Veja instalação e resolução de duplicidade no [README](../README.md#instalação-e-ativação).

A instalação local a partir da pasta portátil e a remoção no escopo do projeto também foram testadas nesse ambiente. A cópia global permaneceu disponível. Ao abrir um ZIP novo extraído, o Codex CLI listou uma única entrada global ativa e o Antigravity CLI via ACP expôs um único comando `acciodesign`. A verificação consultou apenas a descoberta local.

## Distribuição portátil e documentação

Dois downloads do mesmo projeto no build de produção foram idênticos. Após a extração, os cinco arquivos da skill correspondiam à fonte canônica, com referências válidas na entrada portátil e na entrada legada. O teste de navegador confirmou o download e a ausência de `.agents`. Os três templates e a estrutura em branco passaram por instalação, typecheck, build e execução independente. Na comparação em Chromium, seis dos 12 pares de capturas coincidiram, com diferença normalizada máxima de 0,019%. O filtro da tabela administrativa também foi exercitado.

As três imagens do README foram capturadas na aplicação atual com dados demonstrativos. Os links internos foram conferidos, incluindo as âncoras da documentação e da skill. Os dois diagramas foram renderizados pelo Mermaid CLI.

## Gráficos e análise de dados (Fase 8.1)

```bash
npm test
node tests/analytics-blocks.browser.mjs
```

A suíte `Fase 8.1` em [tests/phase3.test.ts](../tests/phase3.test.ts) valida o registro da categoria **Gráficos e análise** (5 novos blocos, totalizando 25 no catálogo), os utilitários de formatação `pt-BR` e sanitização de IDs SVG em [chart-utils.ts](../app/puck/components/chart-utils.ts), o isolamento seletivo de dependências no exportador (projetos sem gráficos não incluem `recharts`, `chart.tsx` nem `chart-utils.ts`) e o determinismo do ZIP em cada bloco individual.

O script [tests/analytics-blocks.browser.mjs](../tests/analytics-blocks.browser.mjs) executa no Chromium headless via CDP contra o servidor de produção (`react-router-serve`) e o frontend React extraído de forma independente (`npm install`, `typecheck`, `build` e `vite preview`):

- Validação de estados vazios (`data: []`), séries zeradas (`0`), múltiplas instâncias simultâneas (`AreaChart` e `SparklineCard`) e ausência de colisão de IDs internos de SVG (`defs [id]` e `[data-chart]`).
- Validação em **Experimentar** (Claro/Escuro com troca de presets e densidade no iframe), **Editar** (categoria `Gráficos e análise` no Puck), **Apresentar** (Desktop `1440x900` e Mobile `390x844` sem overflow) e **frontend exportado** (renderização com 6 superfícies `svg.recharts-surface` ativas, 0 erros de console/página, 0 warnings `width(-1)` e paridade visual/DOM idêntica entre Apresentar e o pacote exportado).
- Capturas registradas em [docs/screenshots/](../docs/screenshots/): `analytics-composition-light.png`, `analytics-composition-dark.png`, `analytics-exported-frontend.png` e `analytics-mobile.png`.

## Informações e atividades (Fase 8.2)

```bash
npx impeccable detect app/components/ui/fallback-avatar.tsx app/components/ui/copy-button.tsx app/puck/config/components/activity-timeline/activity-timeline.tsx app/puck/config/components/record-list/record-list.tsx app/puck/config/components/progress-card/progress-card.tsx app/puck/config/components/agenda-card/agenda-card.tsx app/puck/config/components/notification-list/notification-list.tsx --json
npm test && npm run typecheck && npm run build
node tests/information-blocks.browser.mjs
```

- A suíte unitária cobre o catálogo com 30 blocos, contratos TokenBridge, empacotamento seletivo dos primitivos Spell UI (`fallback-avatar.tsx`, `copy-button.tsx`) e de `licenses/LICENSE-SPELLUI-MIT.txt` apenas quando o projeto usa `RecordList` ou `NotificationList`, além da ausência de `recharts` fora da categoria de gráficos (17/17 testes).
- A verificação real no navegador valida estados vazios, estados real/erro e sucesso no `CopyButton` (`data-copy-status`), strings longas sem quebra em `390x844` sem overflow horizontal, Modo Experimentar (Ocean Breeze Dark + densidades Compacto/Padrão/Confortável), categoria no Editor Puck com edição ao vivo de propriedades, Modo Apresentar com alternância interativa de leitura no `NotificationList`, build + execução do frontend React exportado e paridade DOM/visual em desktop (`1440x900`), tablet (`768x1024`) e mobile (`390x844`).
- Capturas registradas em [docs/screenshots/](../docs/screenshots/): `information-composition-light.png`, `information-composition-dark.png`, `information-exported-frontend.png` e `information-mobile.png`.

## Formulários e interação (Fase 8.3)

```bash
impeccable detect app/components/ui/switch.tsx app/components/ui/label-input.tsx app/components/ui/rich-button.tsx app/components/ui/animated-checkbox.tsx app/puck/config/components/auth-form/auth-form.tsx app/puck/config/components/settings-panel/settings-panel.tsx app/puck/config/components/file-upload/file-upload.tsx app/puck/config/components/stepper-form/stepper-form.tsx app/puck/config/components/quick-actions/quick-actions.tsx --json
npm test && npm run typecheck && npm run build
node tests/interaction-blocks.browser.mjs
```

- A suíte unitária cobre a categoria ampliada **Formulários e interação** (35 blocos no catálogo preservando os 30 anteriores), contratos TokenBridge, empacotamento seletivo de `switch.tsx`, `label-input.tsx`, `rich-button.tsx`, `animated-checkbox.tsx` e `licenses/LICENSE-SPELLUI-MIT.txt`, validação local de arquivos, acessibilidade ARIA das primitivas, coleta recursiva de slots no `StepperForm` e reconciliação de estado sem reinicialização em referência equivalente no `SettingsPanel` (`22/22` testes).
- A verificação real no navegador valida os cinco blocos individualmente e em composição nos quatro modos (**Experimentar** em Ocean Breeze Dark + 3 densidades, **Editar** no Puck sem submissões/navegações/seletores involuntários e com edição ao vivo, **Apresentar** em desktop e mobile `390x844`, e **frontend React exportado** fora do repositório com `npm install`, `typecheck`, `build` e `vite preview`), além de seleção/rejeição/remoção local de arquivos via CDP, preservação de valores entre etapas no `StepperForm`, estabilidade de foco/valores e igualdade de métricas DOM entre Apresentar e frontend exportado.
- Capturas registradas em [docs/screenshots/](../docs/screenshots/): `interaction-composition-light.png`, `interaction-composition-dark.png`, `interaction-exported-frontend.png` e `interaction-mobile.png`.

## Feedback e estados (Fase 8.4)

```bash
impeccable detect app/components/ui/alert.tsx app/components/ui/alert-dialog.tsx app/components/ui/spinner.tsx app/components/ui/bars-spinner.tsx app/puck/config/components/alert-banner/alert-banner.tsx app/puck/config/components/empty-state/empty-state.tsx app/puck/config/components/loading-state/loading-state.tsx app/puck/config/components/confirmation-dialog/confirmation-dialog.tsx app/puck/config/components/system-status/system-status.tsx --json
npm test && npm run typecheck && npm run build
node tests/feedback-blocks.browser.mjs
```

- A suíte unitária cobre a categoria **Feedback e estados** (`AlertBanner`, `EmptyState`, `LoadingState`, `ConfirmationDialog`, `SystemStatus`, expandindo o catálogo de 35 para 40 blocos), contratos TokenBridge, empacotamento seletivo de `alert.tsx`, `alert-dialog.tsx`, `spinner.tsx`, `bars-spinner.tsx`, `rich-button.tsx` e `licenses/LICENSE-SPELLUI-MIT.txt`, semântica ARIA, presets de `EmptyState`, classes `motion-reduce`, estado controlado e derivação consolidada em `deriveOverallSystemStatus` (`26/26` testes).
- A verificação real no navegador valida os cinco blocos individualmente e em composição nos quatro modos (**Experimentar** em Ocean Breeze Dark + 3 densidades com portal do `AlertDialog` contido no iframe, **Editar** no Puck com prévia segura inline do `ConfirmationDialog`, bloqueio de ações involuntárias e edição ao vivo, **Apresentar** em desktop `1440x900` e mobile `390x844` sem overflow, e **frontend React exportado** fora do repositório com `npm install`, `typecheck`, `build` e `vite preview`), os cinco modos do `LoadingState`, suspensão de animações sob `prefers-reduced-motion: reduce`, fechamento por `Escape`/Cancelar/Confirmar com retorno de foco no `ConfirmationDialog`, props controladas/callbacks externos em harness React e igualdade programática das métricas DOM entre Apresentar e o frontend exportado.
- Capturas registradas em [docs/screenshots/](../docs/screenshots/): `feedback-composition-light.png`, `feedback-composition-dark.png`, `feedback-exported-frontend.png` e `feedback-mobile.png`.

## Variantes visuais (Fase 9.1)

```bash
impeccable detect --json app/puck/config/fields/visual-variant-field.tsx app/puck/config/components/dashboard-card/dashboard-card.tsx app/puck/config/components/kpi-card/kpi-card.tsx app/puck/config/components/stats/stats.tsx app/puck/config/components/card-grid/card-grid.tsx app/puck/config/components/user-summary-card/user-summary-card.tsx
npm test && npm run typecheck && npm run build
node tests/visual-variants.browser.mjs
```

- A suíte unitária cobre o contrato [visual-variants.ts](../app/puck/components/visual-variants.ts), o fallback `"original"` para valores ausentes ou desconhecidos, os 40 blocos preservados sem registro de variantes como novos blocos, a renderização SSR de todas as 20 combinações com dados e slots preservados, o registro de `varianteVisual` em `components.md` e `variantesVisuais` em `DESIGN.md`, e o empacotamento seletivo sem `@puckeditor/core` ou campos do editor (`30/30` testes em `11` suítes).
- A verificação real no navegador valida todas as 20 combinações em desktop (`1440x900`), tablet (`768x1024`) e mobile (`390x844`) sem overflow, fallback legado para `"original"`, **Experimentar** em Ocean Breeze Dark + 3 densidades, **Editar** no Puck com troca imediata na prévia e persistência após recarregamento, paridade entre **Apresentar** e o **frontend React exportado** fora do repositório (`npm install`, `typecheck`, `build` e `vite preview`), além de harness React confirmando identidade DOM, foco, valor digitado e contador interno intactos no slot de `DashboardCard` ao alternar entre as 4 variantes.
- Capturas registradas em [docs/screenshots/](../docs/screenshots/): `variants-dashboard-card.png`, `variants-kpi-card.png`, `variants-stats.png`, `variants-card-grid.png`, `variants-user-summary-card.png`, `variants-composition-dark.png` e `variants-exported-frontend.png`.

## Variantes de navegação e estrutura (Fase 9.2)

Execute o servidor com um diretório de dados temporário e rode o teste na raiz do projeto, em outro terminal.

```bash
ACCIO_DATA_DIR="$(mktemp -d)" npm run dev -- --host 127.0.0.1 --port 5222 --strictPort
```

```bash
node tests/navigation-layout-variants.browser.mjs
```

O teste usa Chromium, agent-browser, npm e unzip. As capturas PNG, os relatórios axe e o frontend extraído ficam no diretório temporário impresso pelo teste. Defina `ACCIO_TEST_URL` ou `ACCIO_CHROME` para usar outro servidor ou executável.

| Bloco | Opções adicionadas | Diferenças de composição |
| --- | --- | --- |
| AppSidebar | Minimal, Floating, Executive | Navegação compacta, painel com recuo ou marca empilhada com grupos mais espaçados. |
| Header | Minimal, Centered, Executive | Marca e controles em uma linha, marca central com navegação abaixo ou duas faixas com comandos separados da marca. |
| PageHeader | Editorial, Compact, Executive | Título em destaque e ações abaixo, faixa de baixa altura ou grade com comandos à direita. |
| BreadcrumbNav | Minimal, Segmented, Pill | Trilha tipográfica aberta, segmentos em uma faixa comum ou níveis em pílulas independentes. |
| Footer | Minimal, Columns, Editorial | Links em linhas compactas, informações gerais acima da grade ou marca dominante seguida por uma faixa de metadados. |

### Resultados

- `npm test` passou com 34 testes em 12 suítes. A cobertura inclui as 15 variantes individuais, fallback Original, slots e links preservados, contratos e ZIP determinístico. Typecheck, build, `git diff --check` e detector Impeccable passaram. O repositório não define um script de lint.
- As três composições passaram em 1440×1000, 768×1024 e 390×844, com Clean Slate Claro e Ocean Breeze Escuro. Também foram exercitados Rail compacto e Topo com os três estilos de AppSidebar. O teste mediu diferenças de tamanho, tipografia ou distribuição nos cinco componentes e conferiu a largura da página após o redimensionamento.
- O Chromium confirmou a ativação de links por teclado, a abertura de menus com Enter e o fechamento com Escape, incluindo a volta do foco. Nos seis relatórios axe em mobile, as violações detectadas se limitaram aos rótulos de Stats já existentes com o token `muted-foreground` do Ocean Breeze Escuro. O axe marcou como inconclusivos alguns itens parcialmente ocultos pela rolagem horizontal do menu. As novas variantes usam combinações de tokens com mais contraste nos trechos ajustados, preservando a paleta aprovada.
- Os cinco seletores foram alterados no Puck. O teste conferiu a prévia, o estado salvo após recarregar, a presença das variantes em Experimentar e a igualdade do documento no ZIP. O frontend isolado passou por instalação, typecheck, build e execução. As coordenadas e dimensões medidas dos blocos coincidiram com Apresentar nos três tamanhos. Na composição executiva, a maior diferença normalizada entre os pares de PNGs da apresentação e da exportação foi de 0,0086%.

- Passaram também as regressões da Fase 9.1, de exportação, de navegação, de salvamento do editor e de estabilidade dos slots do frontend. O script de controle de largura também passou contra o build de produção. No servidor de desenvolvimento, ele excedeu o tempo de espera na condição final e uma leitura direta no Chromium confirmou a largura de 1440 px e o modo Centralizado após a transição de Editar para Apresentar.

### Capturas da auditoria

- Composição essencial, com navegação compacta e rodapé em linhas. [Desktop Claro](./screenshots/navigation-variants-essential-light.png)
- Composição editorial, com AppSidebar flutuante, marca central e rodapé em colunas. [Desktop Escuro](./screenshots/navigation-variants-editorial-dark.png) · [Tablet Escuro](./screenshots/navigation-variants-tablet.png)
- Composição executiva, com navegação em faixas e destaque para a marca no rodapé. [Desktop Claro](./screenshots/navigation-variants-executive-light.png) · [Mobile Escuro](./screenshots/navigation-variants-mobile.png)
- Composição executiva com navegação no topo. [Desktop Claro](./screenshots/navigation-variants-topnav.png)
- A mesma composição executiva executada a partir do ZIP extraído. [Frontend React](./screenshots/navigation-variants-exported.png)
