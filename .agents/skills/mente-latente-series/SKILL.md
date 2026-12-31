---
name: mente-latente-series
description: >
  Convenções, princípios pedagógicos ("Castelo de Tijolos") e roteiro da série "Mente Latente" (98 capítulos + 9 Extras de ML com PyTorch) no blog vndmtrx.github.io. Ative ao escrever, rascunhar, planejar ou revisar posts desta série.
---

# Skill: Série Mente Latente

Herda integralmente voz, antipadrões, ritmo, invariantes e validação (`scripts/lint_post.py`) de [blog-posts](../blog-posts/SKILL.md).

---

## 1. Convenções da Série

- **Front Matter Obrigatório:**
  ```yaml
  category: Tutoriais
  series: Mente Latente
  title: "ML :: [Título do Post]"
  subtitle: "[Tagline técnica marcante]"
  tags: [TagEspecifica1, TagEspecifica2, Machine Learning, Inteligência Artificial]
  math: true # Sempre que houver fórmulas KaTeX
  mermaid: true # Sempre que houver diagramas Mermaid
  labs: true # Sempre que o post embutir laboratórios visuais JS ({% include lab.html %})
  ```
- **Trilha e Repositório:** Página em `tutoriais/mente-latente.md` (`/tutoriais/mente-latente/`), metadados em `_data/series.yml` e repositório parceiro [vndmtrx/mente_latente](https://github.com/vndmtrx/mente_latente), onde cada post é um módulo Python importável (`cap_01_introducao/`, `cap_02_tensores_basico/`, ...).
- **Callout de Abertura (na introdução, sempre APÓS o 1º parágrafo para não poluir o `post.excerpt` do Jekyll, e antes do primeiro `##`):**
  ```markdown
  > [!NOTE] Nota da Série
  > Este post faz parte da série **Mente Latente**, onde construímos Aprendizado de Máquina tijolo por tijolo com **PyTorch**, dos primeiros tensores e do Perceptron até Transformers. Os notebooks de exploração, módulos reutilizáveis e testes `pytest` de cada capítulo estão no repositório parceiro [vndmtrx/mente_latente](https://github.com/vndmtrx/mente_latente).
  ```
- **Taxonomia de Cores dos Callouts (GFM Admonitions do blog):**
  - **Azul (`> [!NOTE] Embedding Pessoal: ...`):** Analogias autorais, lente epistemológica/biológica e visões pessoais (respiro cognitivo de 1 a 2 parágrafos curtos iluminando o código logo abaixo; também usado para a `Nota da Série`).
  - **Roxo (`> [!IMPORTANT]`):** Conceitos obrigatórios de teoria que o leitor não pode pular.
  - **Verde (`> [!TIP]`):** Dicas práticas de PyTorch, Jupyter, `uv` e atalhos de bancada.
  - **Laranja/Amarelo (`> [!WARNING]`):** Tropeços lógicos e armadilhas comuns (ex.: Softmax duplo, *lookahead bias*, *broadcasting* silencioso).
  - **Vermelho (`> [!CAUTION]`):** Quebras críticas (ex.: *Data Leakage*, `NaN` / explosão de gradiente, *Dying ReLU*).
- **Voz Coletiva ("Nós") e Horizonte de Livro:** Diferente de crônicas/ensaios em 1ª pessoa do singular, na **Mente Latente** prefira a **1ª pessoa do plural ("nós": "medimos", "construímos", "não vamos copiar")**, tratando quem lê como parceiro de bancada. Escreva com estrutura durável e progressiva pensando na possível consolidação futura da série em **livro**.
- **Override de Exercícios (Obrigatório):** Todo post técnico exige `## Exercícios` calibrados ao nível do capítulo (nos primeiros capítulos, começar simples e sem geração de gráficos), seguindo [formatacao-avancada.md](../blog-posts/references/formatacao-avancada.md). Varie os cenários e números em relação aos exemplos do corpo (sem clonar os dados do texto, mas 100% reproduzíveis com o que foi ensinado), mantenha `caderno.ipynb` sem gabarito/spoilers e **teste todas as soluções dos blocos `<details>` em `test_cap_XX.py` via `pytest`**.
- **Sem Citações Numeradas para Frente:** Evite citar números de capítulos ou fases futuras ("no Capítulo 4", "na Fase 3") no texto; use referências genéricas ("nos posts futuros"). Citações para trás (posts já publicados via `post-ref.html`) são bem-vindas.
- **Diagramas Mermaid:** Seguir [formatacao-avancada.md](../blog-posts/references/formatacao-avancada.md).
- **Laboratórios Visuais Interativos JS:** Quando o capítulo incluir widgets embutidos (`labs: true` + `{% include lab.html ... %}`), seguir o contrato técnico, o Design System `--lab-*` e a regra de autossuficiência sem JS (fallback para RSS/livro) definidos em [_docs/SPEC-LABS.md](../../../_docs/SPEC-LABS.md).
- **Extensão e Foco (Sem Copiar o Manual):** Use ~3.500 palavras de prosa apenas como referência elástica, nunca como meta rígida que gere enchimento em capítulos introdutórios (*easy*). Não reescreva o manual do PyTorch/NumPy: foque no alicerce (*groundwork*) que sustenta a série, desconstrua abstrações com calma e aponte com links diretos para a documentação oficial para catálogos extensos de API.
- **Benchmarks e Extras:** Quando houver medições de hardware/benchmark (reaproveitando `medir_tempo` / `executar_baseline_hardware` de `cap_01_introducao`), separe-as em uma seção `## Extra` no final para não pesar o fluxo didático principal.

---

## 2. Princípios Pedagógicos ("Castelo de Tijolos")

1. **Construcionismo (Construir -> Quebrar -> Consertar -> Construir):** Use o Jupyter Notebook e o módulo PyTorch como "objeto para pensar com". Construa uma peça funcional, quebre-a intencionalmente nos testes de limite e exercícios (ex.: subir `eta` até divergir, remover não linearidade no XOR, provocar *data leakage*), diagnostique pelo *debugging* e consolide um tijolo mais sólido.
2. **Lente Epistemológica e Biológica ("Embedding Pessoal"):** Nos capítulos com salto conceitual real (nunca forçado em posts puramente de setup/oficina), ancore conceitos abstratos em comportamentos biológicos, físicos ou cotidianos usando callouts azuis `> [!NOTE] Embedding Pessoal: ...` (1 a 2 parágrafos curtos que iluminam o código sem virar tratado filosófico). Sempre discuta a analogia escolhida com o autor antes de cravar.
3. **Zero Saltos Mágicos:** Nunca pule simplificações algébricas ou idiomatismos como se fossem óbvios. Toda compressão (absorver o bias como $w_0 \cdot 1$, usar $X W^T$, `log-sum-exp`, `/ sqrt(d_k)` ou reparametrização) deve ser aberta passo a passo no Jupyter antes da forma compacta.
4. **Um Problema por Post:** Não misture conceitos grandes (Softmax e Gradiente Descendente têm posts próprios). Priorize **o porquê da tecnologia** sobre dedução formal de livro-texto; matemática entra apenas quando destrava a implementação em PyTorch.
5. **Imutabilidade dos Tijolos Assentados:** Módulos de capítulos já publicados (`cap_XX_...`) são estáveis. Não quebre assinaturas antigas retroativamente; versões evoluídas nascem no capítulo novo.
6. **Fluxo Jupyter -> Módulo -> `pytest` (com Testes Oráculo):** Experimente célula a célula em `caderno.ipynb`, consolide em `codigo.py` (exposto via `__init__.py` para importação nos capítulos seguintes) e valide invariantes e *shapes* em `test_cap_XX.py` via `pytest`. Sempre que implementarmos do zero uma primitiva que existe no PyTorch (MSE, BCE, Softmax, Cross-Entropy, Backprop, ReLU/GELU, Dropout, BatchNorm, LayerNorm, Self-Attention, LoRA, etc.), inclua **testes oráculo** (`torch.allclose` contra `torch.nn.functional` / `torch.nn`) e casos de borda (estabilidade numérica, *shapes* extremos, tensores não-contíguos, sem mutação *in-place* silenciosa).

---

## 3. Referências sob Demanda

- **Roteiro completo (Post 0 + 13 Fases / 98 capítulos + 9 Extras):** [references/roteiro.md](references/roteiro.md)
- **Especificação Editorial e Contrato de Livro dos Posts:** [_docs/SPEC-POSTS.md](../../../_docs/SPEC-POSTS.md)
- **Especificação Técnica e Design System dos Laboratórios Visuais JS:** [_docs/SPEC-LABS.md](../../../_docs/SPEC-LABS.md)
- **Mapa Epistemológico e Catálogo de Analogias ("Embedding Pessoal"):** [references/lente-epistemologica.md](references/lente-epistemologica.md)
- **Padrão de Imagens, Gráficos Matplotlib e Dark Mode (`.plot-invert`):** [references/imagens-e-graficos.md](references/imagens-e-graficos.md)

> [!TIP] Eficiência de Tokens e Anti-Bleed
> **Não leia os arquivos de referência inteiros.** Inspecione apenas o intervalo de linhas do Capítulo/Fase correspondente em `references/roteiro.md` e `references/lente-epistemologica.md` e transforme os tópicos em prosa natural (sem copiar listas simétricas para o post).
