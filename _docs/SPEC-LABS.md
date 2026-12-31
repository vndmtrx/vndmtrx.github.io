# Especificação Técnica e Design System — Laboratórios Visuais Interativos (`SPEC-LABS`)

Este documento define a arquitetura, o Design System, os contratos de autoria e a estratégia de testes dos **laboratórios visuais interativos em JavaScript vanilla** da série **Mente Latente** em `vndmtrx.github.io`.

Ele evolui os princípios didáticos do protótipo [estudo_dirigido.html](file:///home/dudu/du/dev/pytorch/ppgco-pgc112-ia/mini_projeto_2/estudo_dirigido.html) + [estudo_dirigido_motor.js](file:///home/dudu/du/dev/pytorch/ppgco-pgc112-ia/mini_projeto_2/estudo_dirigido_motor.js) e incorpora padrões de UX observados na auditoria técnica de interfaces educacionais de ML (referência externa catalogada fora do repositório).

---

## 1. Princípios Arquiteturais

1. **Zero dependências externas e zero *build step*:** JavaScript vanilla (ES2022+), HTML5 nativo (`<dialog>`) e CSS moderno (Grid, Custom Properties, Shadow DOM). Sem npm, sem bundler, sem frameworks de UI no blog.
2. **Motor numérico puro separado da interface (`core/` vs `widgets/`):**
   - Toda matemática, indexação, fatiamento, cálculo de `stride`, *broadcasting*, forward/backward ou orçamento de VRAM vive em `assets/js/labs/core/*.js`.
   - Os arquivos de `core/` são **dual-export** (compatíveis com `module.exports` no Node.js para `node --test` e com o escopo global `window.MenteLatenteLabs` no navegador, sem depender de `package.json`).
   - Os motores puros **nunca** tocam em `document` ou `window` para calcular resultados.
3. **Isolamento por Shadow DOM:**
   - Todo widget monta sua UI dentro de um Web Component (`<ml-lab>`) com Shadow DOM aberto (`mode: 'open'`).
   - Isso blinda o lab contra interferências do host: `article table { width: 100% }` em `_post.scss`, injeção de âncoras em `h2/h3` por `qol.js`, botões de cópia de `code-copy.js`, varredura global do KaTeX (`renderMathInElement(document.body)`) e estilos do Pico CSS.
   - **Regra de ouro:** dentro do Shadow DOM, use **CSS Grid** e **SVG** — nunca `<table>` para grades de tensores — e renderize equações com HTML/SVG/CSS semântico (pílulas de símbolos, `<sub>`/`<sup>`, frações flex), sem depender do KaTeX do host.
4. **Progressive Enhancement (RSS, Livro e Sem JS):**
   - O HTML estático entregue pelo include `{% include lab.html %}` já contém título, resumo didático e link direto para a página standalone `/labs/<slug>/`.
   - Leitores de feed RSS (`jekyll-feed`), navegadores sem JS e exportações futuras para livro exibem esse cartão limpo sem quebrar a leitura.
5. **Independência do Pico CSS (Pronto para Astro v3.0):**
   - Os componentes consomem exclusivamente tokens `--lab-*`. Hoje eles são mapeados no `:root` para a paleta Monokai Dark / Clean Light do blog (`_sass/components/_labs.scss`); na migração para Astro v3.0 (que removerá `pico.min.css`), basta remapear esse único arquivo de tokens.

---

## 2. Design System (`--lab-*`)

### 2.1 Paleta Semântica e Contraste

O Design System herda a identidade editorial do blog (**Monokai Clássico** no tema escuro e **Clean Neutral** no tema claro) combinada com a clareza de painéis técnicos (bordas finas `1px`, raios contidos, fundo opcional em grade sutil e uso disciplinado de cores semânticas).

| Token | Light Mode | Dark Mode | Papel Semântico |
|---|---|---|---|
| `--lab-bg` | `#ffffff` | `#272822` | Fundo principal da área de visualização |
| `--lab-surface` | `#f8f9fa` | `#34352f` | Cabeçalho, barra de controles, cards internos |
| `--lab-surface-alt` | `#f1f3f5` | `#1e1f1c` | Fundo de fórmulas, código inline, células inativas |
| `--lab-fg` | `#212529` | `#f8f8f2` | Texto principal e valores numéricos |
| `--lab-muted` | `#6c757d` | `#a59f85` | Rótulos secundários, índices de eixo, legendas |
| `--lab-border` | `#dee2e6` | `#414339` | Divisórias finas `1px` e contornos de células |
| `--lab-grid-line` | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.05)` | Grade técnica de fundo opcional |
| `--lab-accent` | `#007a8a` | `#66d9ef` | Foco ativo, seleção primária, eixo 0 / dado principal |
| `--lab-accent-soft` | `rgba(0, 122, 138, 0.14)` | `rgba(102, 217, 239, 0.16)` | Destaque de célula/linha ativa |
| `--lab-ok` | `#46851b` | `#a6e22e` | Resultado validado, `contiguous=True`, acerto |
| `--lab-ok-soft` | `rgba(70, 133, 27, 0.14)` | `rgba(166, 226, 46, 0.16)` | Fundo suave de acerto / view válida |
| `--lab-warn` | `#c8551b` | `#fd971f` | Alerta técnico, `stride=0` (broadcast), cópia implícita |
| `--lab-warn-soft` | `rgba(200, 85, 27, 0.14)` | `rgba(253, 151, 31, 0.16)` | Fundo suave de alerta / elemento reciclado |
| `--lab-err` | `#d62850` | `#f92672` | `RuntimeError`, incompatibilidade de shape, falha |
| `--lab-err-soft` | `rgba(214, 40, 80, 0.14)` | `rgba(249, 38, 114, 0.16)` | Fundo suave de erro |
| `--lab-purple` | `#7048c4` | `#ae81ff` | Dimensão/eixo secundário, metadados de `storage` |
| `--lab-purple-soft` | `rgba(112, 72, 196, 0.14)` | `rgba(174, 129, 255, 0.16)` | Fundo suave de destaque secundário |

### 2.2 Tipografia, Geometria e Layout

- **Tipografia:** `--lab-font-sans` (pilha sans do sistema, herdada do blog) para rótulos e explicações; `--lab-font-mono` (`ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`) com `font-variant-numeric: tabular-nums` obrigatório para todos os números, `shape`, `stride` e endereços de memória (evita trepidação visual ao atualizar valores).
- **Geometria:** raio discreto (`--lab-radius: 6px` para containers, `4px` para botões e células), bordas de `1px solid var(--lab-border)`, espaçamento compacto que caiba confortavelmente na coluna de `~800px` do post e aproveite a largura total em modal (`95vw x 92vh`) e na página standalone `/labs/<slug>/`.
- **Responsividade:** abaixo de `640px`, grades amplas (como 24 horas do INMET) usam rolagem horizontal suave com cabeçalho de linha fixo ou modo compacto; controles quebram em linhas sem sobreposição.

### 2.3 Padrões de UX Reutilizáveis

Os widgets da série compartilham cinco microinterações padronizadas:

1. **Shell Unificado (`<ml-lab>`):** cabeçalho compacto em linha única com badge do capítulo, título do experimento e ações em botões de ícone/emoji (`2rem × 2rem`) com tooltip nativo (`title`) e `aria-label` (seguindo o padrão dos blocos de código do blog):
   - `⛶` (*"Expandir em tela cheia"*, alternando para `✖️` / *"Fechar (Esc)"* quando aberto): teleporta o nó do Web Component para um `<dialog class="ml-lab-dialog">` nativo no mesmo padrão visual do modal do Pix do blog (overlay fixo com `backdrop-filter: blur(5px)`, card centralizado `.ml-lab-dialog-mount`, trava de scroll `body.ml-lab-modal-open` e fechamento por `Esc` ou clique fora), preservando 100% do estado atual ao abrir e devolver ao post.
   - `↗️` (*"Abrir em página dedicada"*): abre `/labs/<slug>/` em nova aba.
2. **Pílulas de Símbolos Interativas:** em fórmulas nativas (ex.: `idx = offset + i · s₀ + j · s₁`), cada símbolo (`offset`, `i`, `s₀`, `j`, `s₁`) é uma pílula clicável/hover que destaca simultaneamente a parte correspondente no diagrama/grade e mostra sua explicação em uma linha de inspeção.
3. **Micro-modo "Preveja e Confira" (*Calculation Check*):** bloco opcional com pergunta quantitativa curta (ex.: *"Qual índice na RAM corresponde a `M[2, 1]` após `transpose`?"*), campo numérico, botão **Conferir** com feedback imediato e acordeão `<details>` com a conta passo a passo.
4. **Controles de Transporte (`Play / Pause / Step / Reset`):** padrão obrigatório para futuros labs iterativos (`otimizacao-2d`, treino de Perceptron/MLP, `Prefill -> Decode`).
5. **Acessibilidade Nativa:** todos os botões de estado usam `aria-pressed`, saídas dinâmicas de erro/resultado usam `aria-live="polite"`, e todo controle possui `:focus-visible` de alto contraste.

---

## 3. Contrato de Autoria nos Posts

### 3.1 Front Matter
Ative o carregamento sob demanda dos assets dos labs apenas nos posts que os utilizam:

```yaml
labs: true
```

*(Quando novas famílias forem criadas além de `tensor-grid`, `labs` também poderá aceitar uma lista, ex.: `labs: [tensor-grid, rede-matriz]`, mantendo `labs: true` como atalho para o conjunto base + `tensor-grid`.)*

### 3.2 Include no Markdown
```liquid
{% include lab.html
   id="cap02-reducao-eixos"
   widget="tensor-grid"
   preset="cap02-reducao-eixos"
   title="Tesoura no shape: reduções por eixo no INMET"
   caption="Alterne entre mean(), mean(dim=1) e mean(dim=0) para ver qual eixo desaparece."
   summary="Laboratório interativo sobre o tensor cidades_2d (3 cidades x 24 horas) mostrando como dim=1 colapsa horas e dim=0 colapsa cidades." %}
```

Parâmetros suportados por `_includes/lab.html`:
- `id` *(obrigatório)*: slug único correspondente à página standalone `/labs/<id>/`.
- `widget` *(obrigatório)*: nome da família de widget (ex.: `tensor-grid`).
- `preset` *(obrigatório)*: identificador do experimento dentro do widget.
- `title` *(obrigatório)*: título exibido no cabeçalho do card e no fallback RSS.
- `caption` *(opcional)*: legenda curta abaixo do card (estilo figura técnica de livro).
- `summary` *(recomendado)*: texto de fallback exibido em RSS, impressão e navegadores sem JS.
- `mode` *(opcional, padrão `"inline"`)*: `"inline"` monta o Web Component diretamente com teleporte para `<dialog>`; `"iframe"` incorpora `/labs/<id>/` em um `<iframe>` *same-origin*.

---

## 4. Páginas Standalone `/labs/<slug>/` e Cabeçalhos HTTP

- **Coleção Jekyll `_labs/`:** configurada em `_config.yml` com `output: true`, `permalink: /labs/:name/`, `layout: lab` e `sitemap: false`.
- **Noindex:** `_layouts/lab.html` inclui `<meta name="robots" content="noindex, follow">` para concentrar o SEO nos capítulos da série.
- **Cabeçalhos Cloudflare Pages (`_headers`):**
  - `/*` mantém `X-Frame-Options: DENY`.
  - `/labs/*` remove `X-Frame-Options` herdado (`! X-Frame-Options`) e define `X-Frame-Options: SAMEORIGIN` + `Content-Security-Policy: frame-ancestors 'self'`.
- **Cache-busting:** como `/assets/*` usa `max-age=604800`, os scripts e estilos dos labs são carregados com `?v={{ site.time | date: '%s' }}`.

---

## 5. Estrutura de Diretórios e Testes Automatizados

```text
_docs/
  SPEC-POSTS.md                    # Spec editorial e book-ready (ignorada pelo Jekyll)
  SPEC-LABS.md                     # Esta especificação (ignorada pelo Jekyll)
_labs/
  cap02-reducao-eixos.html         # Páginas standalone (/labs/<slug>/)
  cap02-hadamard-matmul.html
  cap03-slicing-mascaras.html
  cap03-broadcasting.html
  cap04-memoria-stride.html
_tests/
  labs/
    tensor-grid-motor.test.js      # Suíte node:test (ignorada pelo Jekyll)
assets/js/labs/
  core/
    dados-inmet-dia.js             # Recorte real cidades_2d (3x24) do INMET
    tensor-grid-motor.js           # Motor numérico puro (dual-export)
  widgets/
    ml-lab-shell.js                # Web Component <ml-lab> + modal <dialog>
    tensor-grid.js                 # Família tensor-grid (Caps 02-04)
```

### Contrato de Testes (`node --test`)
- Todo novo motor em `assets/js/labs/core/` exige um arquivo correspondente em `_tests/labs/*.test.js` usando `node:test` e `node:assert/strict` (zero `node_modules`).
- Os testes funcionam como **oráculos numéricos**: validam os resultados exatos contra os números gerados pelo PyTorch em `vndmtrx/mente_latente` (incluindo médias do INMET, erros de *broadcasting*, `stride`, `is_contiguous`, mutação compartilhada de *views* e `RuntimeError` em `transpose().view(-1)`).
- O job `test-labs` em `.github/workflows/deploy.yml` roda `node --test _tests/labs/*.test.js` em paralelo ao build do Jekyll e bloqueia o deploy em caso de falha.

---

## 6. Mapa de Famílias de Widgets

| Família | Capítulos-Alvo | Experimentos Principais |
|---|---|---|
| **`tensor-grid`** *(MVP atual)* | Caps 02, 03, 04 | Reduções por eixo (`mean`), `*` vs `@` `2x2`, fatiamento (`view`) vs máscara booleana (cópia 1D) vs `where`, regra de *broadcasting* com `stride=0` e armadilhas, buffer linear 1D + `stride` + `contiguous` + *"Preveja o índice na RAM"*. |
| **`rede-matriz`** | Caps 05, 06, 11, 14–17, 21 | Neurônio/Perceptron -> camada densa `XW^T + b` com *hover* destacando sinapses de entrada/saída, pesos editáveis e fronteira de decisão 2D. |
| **`otimizacao-2d`** | Caps 07–09, 12, 24–27 | Superfície de perda com clique para "soltar a bolinha", campo de gradientes, taxa `eta` (convergência vs divergência) e comparação SGD / Momentum / Adam. |
| **`conv-atencao`** | Fase 6 e Fase 10 | Janela deslizante 2D (`kernel`, `stride`, `padding`) e mapa de calor interativo de `QK^T / sqrt(d_k)` + máscara causal. |
| **`orcamento-vram`** | Cap 98, Extras E3 e E4 | Calculadora de VRAM (pesos + gradientes + AdamW + ativações) e simulador de KV Cache `Prefill -> Decode` alternando `MHA / GQA / MQA`. |
