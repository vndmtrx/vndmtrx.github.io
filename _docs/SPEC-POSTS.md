# Especificação Editorial dos Posts — Série Mente Latente (`SPEC-POSTS`)

Este documento define o **contrato editorial, estrutural e de preparo para livro (*book-ready*)** dos capítulos da série **Mente Latente** em `vndmtrx.github.io` (98 capítulos + 9 Extras + repositório parceiro [vndmtrx/mente_latente](https://github.com/vndmtrx/mente_latente)).

Ela complementa — sem duplicar — a skill [blog-posts](../.agents/skills/blog-posts/SKILL.md) (voz, antipadrões, ritmo e 16 invariantes Jekyll), a skill [mente-latente-series](../.agents/skills/mente-latente-series/SKILL.md) (princípios pedagógicos e roteiro) e a especificação irmã [SPEC-LABS.md](SPEC-LABS.md) (laboratórios visuais interativos em JavaScript).

---

## 1. Princípio Central: Espinha Dorsal Fixa, Miolo Livre

Uma série longa com horizonte de livro precisa de **previsibilidade estrutural** para o leitor (saber onde encontrar teoria, código, laboratório visual, síntese e exercícios) sem virar formulário burocrático.

- **Bordas padronizadas:** Abertura (gancho + `Nota da Série` + TOC), fechamento (síntese do tijolo + `## Exercícios` + `## Extra` opcional + `## Referências`), metadados de front matter e contrato de código são fixos.
- **Miolo narrativo livre:** Os títulos `##` e `###` do corpo são autorais e específicos ao problema do capítulo. **Nunca** force cabeçalhos genéricos repetitivos (`## Introdução`, `## Teoria`, `## Código`, `## Conclusão`) em capítulos seguidos.
- **Voz coletiva ("nós"):** Escreva na 1ª pessoa do plural (*"construímos"*, *"medimos"*, *"vamos quebrar"*), tratando quem lê como parceiro de bancada.

---

## 2. Anatomia Padrão de um Capítulo

Todo capítulo técnico da série segue esta sequência de camadas:

| Camada | Obrigatoriedade | Contrato |
|---|---|---|
| **Front Matter** | Obrigatório | `layout: post`, `title: "ML :: ..."`, `subtitle`, `author`, `date` (horário quebrado), `ref_id` imutável, `permalink: /tutoriais/mente-latente/<slug>/`, `category: Tutoriais`, `series: Mente Latente`, `tags` (2–6), `cite: true`, e flags sob demanda (`math: true`, `mermaid: true`, `labs: true`). |
| **1º Parágrafo (Gancho)** | Obrigatório | Abre direto no problema concreto ou na dor técnica. **Zero links** (externos ou `post-ref.html`) e **zero footnotes** `[^n]`, preservando o `post.excerpt` limpo na Home e no RSS. |
| **Callout `Nota da Série`** | Obrigatório | Sempre logo após o 1º parágrafo e antes do primeiro `##`. |
| **Sumário (`toc.html`)** | Obrigatório em capítulos médios/longos | `{% include toc.html %}` no fim da introdução, antes do primeiro `##`. |
| **Embedding Pessoal** | Opcional (quando houver salto conceitual) | Callout azul `> [!NOTE] Embedding Pessoal: ...` de 1 a 2 parágrafos curtos iluminando a intuição biológica/física/epistemológica. Nunca forçado em capítulos puramente de setup. |
| **Miolo (*Castelo de Tijolos*)** | Obrigatório | Segue o arco pedagógico: **Problema real -> Intuição visual (Lab JS / diagrama / gráfico) -> Matemática mínima que destrava o código -> Implementação passo a passo (`caderno.ipynb` -> `codigo.py`) -> Quebra controlada (*construir -> quebrar -> consertar*)**. |
| **Tijolo Assentado (Síntese)** | Recomendado (obrigatório nos capítulos novos a partir da Fase 1) | Fechamento curto (3 a 5 bullets ou 1 parágrafo + resumo de assinaturas) registrando o que ficou pronto e importável em `cap_XX_.../codigo.py` para os próximos capítulos. |
| **`## Exercícios`** | Obrigatório em todo capítulo técnico | 2 a 4 exercícios graduados, cenários/números distintos do corpo do texto, soluções em `<details>` **100% testadas** em `test_cap_XX.py` via `pytest`. `caderno.ipynb` nunca contém gabarito. |
| **`## Extra`** | Opcional | Benchmarks de hardware, medições de VRAM/tempo (`medir_tempo` / `executar_baseline_hardware`) ou aprofundamentos de engenharia que não devem pesar o fluxo principal. |
| **`## Referências`** | Obrigatório quando houver fontes externas | Footnotes numerados `[^1]: **Título** {*Fonte*} ([Link](url))`, sem parênteses crus em URLs. |

---

## 3. Arquétipos de Capítulo

Para evitar enchimento em capítulos introdutórios ou superficialidade em capítulos fundacionais, cada post se enquadra em um dos cinco arquétipos abaixo:

1. **Oficina / Setup** *(ex.: Cap 01 — Introdução ao PyTorch)*
   - Foco: ambiente reproduzível (`uv`, Jupyter, `pytest`, estrutura de módulos, baseline de hardware).
   - Matemática: mínima ou ausente. `Embedding Pessoal`: omitido se não houver salto conceitual.
   - Lab JS: opcional (apresentação ou referência).
2. **Fundação / Dados e Memória** *(ex.: Caps 02–04 — Tensores, Slicing, Broadcasting, Memória/GPU)*
   - Foco: modelo mental de dados, *shapes*, `stride`, `contiguous`, alocação e armadilhas silenciosas.
   - Lab JS: altamente recomendado (família `tensor-grid`) para tornar visível o que o terminal esconde.
   - Extensão: elástica (~2.000–3.500 palavras); nunca copiar o manual do PyTorch.
3. **Algoritmo do Zero** *(ex.: Perceptron, Regressão Linear/Logística, GD, Backprop, Softmax, Cross-Entropy, Adam)*
   - Foco: derivação passo a passo sem saltos mágicos + implementação limpa em PyTorch + **testes oráculo** (`torch.allclose` vs `torch.nn` / `torch.nn.functional`) + experimentos de quebra (ex.: `eta` divergindo, XOR sem não linearidade).
   - Lab JS: altamente recomendado (`rede-matriz`, `otimizacao-2d`).
4. **Arquitetura / Modelo** *(ex.: MLP, CNN, ResNet, RNN/LSTM, Self-Attention, Transformer, GPT)*
   - Foco: composição de tijolos já assentados, orçamento de parâmetros/FLOPs/VRAM, ablações reais e diagnóstico de treino.
   - Lab JS: visualizador de mapa de atenção, convolução deslizante ou orçamento de VRAM/KV Cache.
5. **Extra / Paper e Engenharia de Sistemas** *(ex.: Extras E1–E9 — RoPE, GQA, KV Cache, FlashAttention, LoRA, Quantização)*
   - Foco: ponte entre o paper original, a conta de sistemas (bytes/token, bandwidth, VRAM) e o protótipo enxuto validado por teste.

---

## 4. Contrato *Book-Ready* (Horizonte de Livro)

Todas as regras abaixo existem para que, no futuro, os arquivos Markdown da série possam ser compilados em livro (Typst, LaTeX, Quarto ou EPUB) com retrabalho mínimo:

### 4.1 Autossuficiência sem JavaScript (Regra do Papel)
- Todo laboratório visual inserido com `{% include lab.html ... %}` **deve ser acompanhado de prosa autossuficiente**.
- **Proibido** escrever frases dependentes da interface web como *"clique no botão acima para entender o resultado"* ou *"como você vê na animação"*.
- **Obrigatório** explicar no texto o fenômeno central e fornecer uma legenda/resumo descritivo (`caption` + `summary`) no include. Na edição impressa/PDF, cada `lab.html` degrada naturalmente para um quadro com o resumo + link curto/QR code para `https://vndmtrx.uai.udi.br/labs/<slug>/`.

### 4.2 Referências Cruzadas e Imutabilidade
- **Nunca cite números de capítulos futuros** (*"no Capítulo 12"*, *"na Fase 4"*); a numeração pode mudar na edição de livro. Use expressões genéricas (*"em capítulos futuros"*).
- **Citações para trás** usam exclusivamente `{% include post-ref.html ref_id="..." text="..." %}`. Como `ref_id` é imutável, um conversor de livro mapeia `post-ref.html` diretamente para `\ref{...}` ou link interno de capítulo.

### 4.3 Mapeamento Tipográfico de Callouts (1:1 com Livro Técnico)
Os 5 callouts GFM da série possuem função semântica fixa e mapeiam diretamente para caixas laterais editoriais:
- `> [!NOTE]` -> *Nota da Série* ou *Embedding Pessoal* (contexto, analogia, lente epistemológica).
- `> [!IMPORTANT]` -> *Conceito-Chave* (teoria obrigatória que sustenta os capítulos seguintes).
- `> [!TIP]` -> *Nota de Bancada* (atalhos práticos de PyTorch, Jupyter, `uv` e debugging).
- `> [!WARNING]` -> *Armadilha Comum* (tropeços silenciosos como *broadcasting* indevido ou *lookahead bias*).
- `> [!CAUTION]` -> *Zona de Quebra* (erros críticos como *data leakage*, explosão de gradiente ou `NaN`).

### 4.4 Contrato de Reprodutibilidade (`vndmtrx/mente_latente`)
- **1 capítulo = 1 pacote Python imutável** (`cap_XX_nome/`) com:
  - `caderno.ipynb`: exploração célula a célula, sem spoilers de gabarito;
  - `codigo.py` + `__init__.py`: funções/classes consolidadas e importáveis pelos capítulos seguintes;
  - `test_cap_XX.py`: suíte `pytest` cobrindo o corpo do capítulo, todas as soluções de `## Exercícios` e **testes oráculo** (`torch.allclose` contra `torch.nn` / `torch.nn.functional` + casos de borda) sempre que implementarmos uma primitiva existente no PyTorch.
- **Imutabilidade:** nunca quebre assinaturas de módulos já publicados. Evoluções nascem no módulo do capítulo novo.
- **Datasets:** arquivos de dados reais usados nos exemplos (como `dados_inmet_2026.json`) ficam versionados no repositório parceiro para execução offline reproduzível.

### 4.5 Higiene de Mídia e Equações
- **Equações:** sempre em KaTeX (`$...$` inline, `$$...$$` em bloco) com `math: true` no front matter. Nunca use imagens para equações.
- **Gráficos Matplotlib:** seguir [imagens-e-graficos.md](../.agents/skills/mente-latente-series/references/imagens-e-graficos.md) (alta resolução, fundo claro compatível com `.plot-invert` no dark mode e legível em impressão P&B/colorida).
- **Diagramas Mermaid:** blocos declarativos com `mermaid: true` no front matter (exportáveis para SVG/PDF no build do livro).

---

## 5. Checklist Rápido Antes de Publicar um Capítulo

1. Front matter completo (`ref_id`, `permalink`, `series: Mente Latente`, `date` quebrado, flags `math`/`mermaid`/`labs`).
2. 1º parágrafo sem links nem footnotes; `Nota da Série` logo em seguida; `toc.html` antes do primeiro `##`.
3. Todos os `{% include lab.html %}` têm `caption` + texto autossuficiente no corpo (legível no RSS e no papel).
4. `pytest` verde em `vndmtrx/mente_latente` (incluindo soluções dos exercícios e testes oráculo).
5. `python3 .agents/skills/blog-posts/scripts/lint_post.py <post.md>` com **zero `[ERRO]`** e revisão ativa de todos os `[AVISO]`.
6. Revisão editorial ativa (corte de conectivos burocráticos, listas simétricas e ~15% de adjetivos/advérbios descartáveis).
