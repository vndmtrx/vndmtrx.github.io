---
layout: post
title: "Lean 4: por que é tão complicado provar o que parece óbvio?"
subtitle: "Quando explicar AND, OR e NOT vira tratado de metafísica: entrando no mundo das provas formais e da Lógica Proposicional"
author:
  - "Eduardo N. S. R."
date: 2026-12-09 22:00:00 GMT-3
ref_id: lean4-parte-2-provas-logica
permalink: /posts/lean4-parte-2-provas-logica/
category: Tutoriais
tags: [Lean 4, Provas Formais, Lógica Proposicional, Teoria dos Tipos, draft]
math: true
published: false
---

<!-- ROTEIRO EDITORIAL — PARTE 2 (para continuar em qualquer chat futuro)
- Continuação direta de: `_posts/2026/12/2026-12-09-lean4-provas-formais-do-zero.md` (ref_id: `lean4-provas-formais-do-zero`).
- Premissa/Tom: responder à pergunta do título ("por que é tão complicado provar o que parece óbvio?"):
  no papel, lógica parece só AND/OR/NOT/XOR, mas quando você vai provar de verdade aparece a diferença
  entre calcular (`Bool`, Mundo 1) e demonstrar (`Prop`, Mundo 2).
- Voz autoral: seguir skill `blog-posts` (1ª pessoa direta, humor seco/autoirônico sem piada pronta de TI,
  sem `cite: true`, 0 erros/avisos no `lint_post.py`, validar todos os blocos no container `lean4-lab`).
- Progressão sugerida (enxuta, sem catálogo enciclopédico):
  1. **Provas sobre o código cotidiano da Parte 1** (antes de qualquer `P` e `Q` abstrato!):
     - `dobro 21 = 42` (`rfl`) e `dobro x = x + x` para todo `x : Nat`.
     - `proximoSinal (proximoSinal (proximoSinal c)) = c` para toda cor `c : Semaforo` (`cases c` + `rfl` — mostra `cases` no Mundo 2 como o irmão do `match` no Mundo 1!).
     - `dividirSeguro a 0 = Resposta.erro "divisão por zero"` para todo `a : Nat`.
  2. **Lendo o Infoview no Mundo 2:** catraca `⊢` (contexto acima, alvo abaixo), `intro`, `exact`, `apply`,
     e uma nota curta de Modo Termo (`fun h => h`, conectando com o `fun` da Parte 1) vs Modo Tática (`by`).
  3. **Colinha de atalhos Unicode** (`\to`, `\and`, `\or`, `\not`, `\iff`, `\<`/`\>`) só agora que vão ser usados.
  4. **Ato 1 — Lógica Proposicional enxuta em `Prop` (APENAS 5 teoremas representativos, SEM catálogo de 11):**
     - `modus_ponens` (implicação = chamada de função)
     - `and_comm_ex` (conjunção = tupla/struct)
     - `or_comm_ex` (disjunção = Either/match)
     - `demorgan_or` (negação como `P -> False` — ainda 100% construtiva!)
     - `dupla_negacao` (e opcionalmente `terceiro_excluido`) — a virada para Lógica Clássica com `Classical.em`.
     *(Cortar associatividades, distributividades e contraposições repetitivas do texto final; ficam aqui só como arquivo de referência.)*
  5. **Ato 2 — Semântica, AST e a Interpretação $I(P)$ (`inductive Formula` + `eval I` em `Bool`):** explicar
     com clareza a diferença entre Sintaxe/Dedução (`Prop`) e Semântica/Modelo (`Bool` / tabela-verdade),
     fechando com `eval_terceiro_excluido` sem precisar de `Classical.em` (e 2 ou 3 metateoremas curtos, sem inflar).
  6. **Gancho para a Parte 3:** Peano e Cantor do zero.
-->

Na Parte 1, desligamos de propósito o lado "provador de teoremas" do Lean 4 para aprender a andar no terreno que já conhecemos: dados, funções (`def`), tipos indutivos (`inductive`) e execução com `#eval`. Agora que a bancada está de pé e a sintaxe já não assusta, chegou a hora de cruzar a ponte para o segundo mundo do compilador.

## Material preservado para reescrita narrativa

### Atalhos Unicode para Lógica no VS Code

- `\to` + `Espaço` -> `→` (implicação / função)
- `\and` + `Espaço` -> `∧` (E lógico)
- `\or` + `Espaço` -> `∨` (OU lógico)
- `\not` + `Espaço` -> `¬` (negação)
- `\iff` + `Espaço` -> `↔` (se e somente se)
- `\<` e `\>` -> `⟨` e `⟩` (pares / tuplas anônimas)

### 1. Primeiras provas sobre código da Parte 1 e leitura do Infoview

```lean
def dobro (x : Nat) : Nat := x * 2

-- Igualdade por computação (rfl = reflexivity)
theorem dois_mais_dois : 2 + 2 = 4 := by
  rfl

-- Provando propriedades sobre a função `dobro`
theorem dobro_de_21 : dobro 21 = 42 := by
  rfl

theorem dobro_eh_soma (x : Nat) : dobro x = x + x := by
  unfold dobro
  exact Nat.mul_two x

-- Modo Termo vs Modo Tática
theorem identidade_termo (P : Prop) : P → P :=
  fun h => h

theorem identidade_tatica (P : Prop) : P → P := by
  intro h
  exact h

-- Raciocínio de trás para frente com apply
theorem cadeia_implicacao (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by
  apply hqr
  apply hpq
  exact hp
```

### 2. Ato 1: Lógica Proposicional nativa em Prop (`LogicaProp.lean`)

```lean
-- Implicação e Modus Ponens
theorem modus_ponens (P Q : Prop) : P → (P → Q) → Q := by
  intro hp hpq
  exact hpq hp

-- Conjunção (∧)
theorem and_comm_ex (P Q : Prop) : P ∧ Q → Q ∧ P := by
  intro h
  cases h with
  | intro hp hq =>
    constructor
    · exact hq
    · exact hp

theorem and_assoc_ex (P Q R : Prop) : (P ∧ Q) ∧ R ↔ P ∧ (Q ∧ R) := by
  constructor
  · intro h
    rcases h with ⟨⟨hp, hq⟩, hr⟩
    exact ⟨hp, hq, hr⟩
  · intro h
    rcases h with ⟨hp, hq, hr⟩
    exact ⟨⟨hp, hq⟩, hr⟩

-- Disjunção (∨)
theorem or_comm_ex (P Q : Prop) : P ∨ Q → Q ∨ P := by
  intro h
  cases h with
  | inl hp =>
    right
    exact hp
  | inr hq =>
    left
    exact hq

theorem or_assoc_ex (P Q R : Prop) : (P ∨ Q) ∨ R ↔ P ∨ (Q ∨ R) := by
  constructor
  · intro h
    rcases h with (hp | hq) | hr
    · left; exact hp
    · right; left; exact hq
    · right; right; exact hr
  · intro h
    rcases h with hp | (hq | hr)
    · left; left; exact hp
    · left; right; exact hq
    · right; exact hr

-- Distributividade
theorem and_or_distrib (P Q R : Prop) : P ∧ (Q ∨ R) ↔ (P ∧ Q) ∨ (P ∧ R) := by
  constructor
  · intro ⟨hp, hqr⟩
    cases hqr with
    | inl hq => left; exact ⟨hp, hq⟩
    | inr hr => right; exact ⟨hp, hr⟩
  · intro h
    cases h with
    | inl hpq => exact ⟨hpq.1, Or.inl hpq.2⟩
    | inr hpr => exact ⟨hpr.1, Or.inr hpr.2⟩

theorem or_and_distrib (P Q R : Prop) : P ∨ (Q ∧ R) ↔ (P ∨ Q) ∧ (P ∨ R) := by
  constructor
  · intro h
    cases h with
    | inl hp => exact ⟨Or.inl hp, Or.inl hp⟩
    | inr hqr => exact ⟨Or.inr hqr.1, Or.inr hqr.2⟩
  · intro ⟨hpq, hpr⟩
    cases hpq with
    | inl hp => left; exact hp
    | inr hq =>
      cases hpr with
      | inl hp => left; exact hp
      | inr hr => right; exact ⟨hq, hr⟩

-- Negação (¬P = P → False), Contradição e De Morgan 1 (construtivas)
theorem explosao (P Q : Prop) : P → ¬P → Q := by
  intro hp hnp
  exact False.elim (hnp hp)

theorem intro_dupla_neg (P : Prop) : P → ¬¬P := by
  intro hp hnp
  exact hnp hp

theorem contraposicao_ida (P Q : Prop) : (P → Q) → (¬Q → ¬P) := by
  intro hpq hnq hp
  exact hnq (hpq hp)

theorem demorgan_or (P Q : Prop) : ¬(P ∨ Q) ↔ ¬P ∧ ¬Q := by
  constructor
  · intro hnpq
    constructor
    · intro hp
      exact hnpq (Or.inl hp)
    · intro hq
      exact hnpq (Or.inr hq)
  · intro ⟨hnp, hnq⟩ hpq
    cases hpq with
    | inl hp => exact hnp hp
    | inr hq => exact hnq hq

-- Lógica Clássica (Classical.em e Classical.byContradiction)
theorem terceiro_excluido (P : Prop) : P ∨ ¬P := by
  exact Classical.em P

theorem dupla_negacao (P : Prop) : ¬¬P → P := by
  intro hnnp
  cases Classical.em P with
  | inl hp  => exact hp
  | inr hnp => exact False.elim (hnnp hnp)

theorem contraposicao_volta (P Q : Prop) : (¬Q → ¬P) → (P → Q) := by
  intro h hp
  exact Classical.byContradiction (fun hnq => h hnq hp)

theorem demorgan_and (P Q : Prop) : ¬(P ∧ Q) ↔ ¬P ∨ ¬Q := by
  constructor
  · intro hnpq
    cases Classical.em P with
    | inl hp =>
      right
      intro hq
      exact hnpq ⟨hp, hq⟩
    | inr hnp =>
      left
      exact hnp
  · intro h ⟨hp, hq⟩
    cases h with
    | inl hnp => exact hnp hp
    | inr hnq => exact hnq hq
```

### 3. Ato 2: Semântica, AST e a Interpretação $I(P)$ (`Interpretacao.lean`)

```lean
inductive Formula where
  | var : String → Formula
  | not : Formula → Formula
  | and : Formula → Formula → Formula
  | or  : Formula → Formula → Formula
  | imp : Formula → Formula → Formula
  deriving Repr

def eval (I : String → Bool) : Formula → Bool
  | Formula.var nome => I nome
  | Formula.not p    => !(eval I p)
  | Formula.and p q  => (eval I p) && (eval I q)
  | Formula.or  p q  => (eval I p) || (eval I q)
  | Formula.imp p q  => !(eval I p) || (eval I q)

def minhaInterp (nome : String) : Bool :=
  match nome with
  | "P" => true
  | "Q" => false
  | _   => false

#eval eval minhaInterp (Formula.and (Formula.var "P") (Formula.var "Q"))
#eval eval minhaInterp (Formula.imp (Formula.var "P") (Formula.var "Q"))

theorem eval_and_comm (I : String → Bool) (p q : Formula) :
    eval I (Formula.and p q) = eval I (Formula.and q p) := by
  simp [eval, Bool.and_comm]

theorem eval_or_comm (I : String → Bool) (p q : Formula) :
    eval I (Formula.or p q) = eval I (Formula.or q p) := by
  simp [eval, Bool.or_comm]

theorem eval_double_neg (I : String → Bool) (p : Formula) :
    eval I (Formula.not (Formula.not p)) = eval I p := by
  simp [eval]

theorem eval_demorgan_and (I : String → Bool) (p q : Formula) :
    eval I (Formula.not (Formula.and p q)) =
      eval I (Formula.or (Formula.not p) (Formula.not q)) := by
  simp [eval, Bool.not_and]

theorem eval_demorgan_or (I : String → Bool) (p q : Formula) :
    eval I (Formula.not (Formula.or p q)) =
      eval I (Formula.and (Formula.not p) (Formula.not q)) := by
  simp [eval, Bool.not_or]

theorem eval_terceiro_excluido (I : String → Bool) (p : Formula) :
    eval I (Formula.or p (Formula.not p)) = true := by
  simp [eval]
```
