---
layout: post
title: "Peano e Cantor do Zero no Lean 4"
subtitle: "Construindo os números naturais em três linhas e provando que existem infinitos maiores que outros, sem depender de nenhuma biblioteca"
author:
  - "Eduardo N. S. R."
date: 2026-12-09 23:30:00 GMT-3
ref_id: lean4-parte-3-peano-e-cantor
permalink: /posts/lean4-parte-3-peano-e-cantor/
category: Tutoriais
tags: [Lean 4, Provas Formais, Peano, Cantor, Teoria dos Tipos, draft]
mermaid: true
published: false
---

<!-- ROTEIRO EDITORIAL — PARTE 3 (para continuar em qualquer chat futuro)
- Fechamento da trilogia de Lean 4, conectando de volta ao post `refatorando-calculo`
  ("E se a gente refatorasse o Cálculo?", citado no callout da Parte 1) e às Partes 1 e 2.
- Premissa/Tom: construir matemática fundamental 100% do zero em Lean 4 puro (sem `Nat` pronto,
  sem `Mathlib`, sem nenhum `axiom` extra), mostrando como `inductive` já carrega indução estrutural
  e como a diagonalização de Cantor cabe em ~15 linhas.
- Voz autoral: seguir skill `blog-posts` (1ª pessoa direta, ritmo narrativo, sem piada pronta de TI,
  sem `cite: true`, 0 erros/avisos no `lint_post.py`, validar todos os blocos no container `lean4-lab`).
- Progressão sugerida:
  1. Abertura resgatando o callout da Parte 1 (Peano, Cantor e por que "refatorar" axiomas no papel
     vira código que o kernel verifica).
  2. Ato 1 — Aritmética de Peano do zero (`Peano.lean`):
     - Definir `inductive MeuNat where | zero | suc (n : MeuNat)` (3 linhas!).
     - Definir `soma` por recursão.
     - Provar por indução estrutural (`induction`): `soma_zero_dir`, `zero_soma_esq`,
       `soma_suc`, `soma_comm` (`a + b = b + a`) e `soma_assoc`.
     - Explicar por que não precisamos declarar os axiomas de Peano na mão: o `inductive` do Lean
       já gera indução e injetividade de construtores.
  3. Ato 2 — Aquecimento de Quantificadores + por que não ZFC inteiro:
     - Nova colinha de atalhos Unicode (`\forall` -> `∀`, `\exists` -> `∃`, `\ne` -> `≠`) e 1 exemplo
       curtinho mostrando como provar/desempacotar `∀` (`intro`) e `∃` (`use` ou `⟨testemunha, prova⟩` e `rcases`)
       antes de entrar em Cantor.
     - Explicar em 2 parágrafos a diferença entre fundar em Teoria dos Conjuntos (ZFC) vs Teoria dos
       Tipos Dependentes, e como ainda assim dá para provar o Teorema de Cantor direto sobre funções
       `A -> (A -> Prop)` (subconjuntos como predicados).
  4. Ato 3 — O Teorema de Cantor em ~15 linhas (`Cantor.lean`):
     - Modelar um subconjunto de `A` como um predicado `A -> Prop`.
     - Definir sobrejeção (`∀ s : A -> Prop, ∃ a : A, f a = s`).
     - Provar por diagonalização (`let D : A -> Prop := fun a => ¬ f a a`) que nenhuma função
       `f : A -> (A -> Prop)` é sobrejetiva — provando formalmente que `|A| < |P(A)|` e que existem
       infinitos estritamente maiores que outros!
  5. Ato 4 — "E se tentarmos provar que |P(N)| = |R|?" (a entrada natural da Mathlib e do Lake):
     - Mostrar o degrau real: para provar `|P(N)| = |R|` do zero, precisaríamos construir `Q`,
       definir `R` (cortes de Dedekind ou sequências de Cauchy) e provar Cantor-Schröder-Bernstein.
     - Nota breve sobre a Hipótese do Contínuo (CH) e o `C` de ZFC (`Classical.choice`).
     - Virada: é exatamente aí que entra a `Mathlib` (e o `Lake`) — em vez de reconstruir `R` do zero,
       importamos teoremas já verificados pelo kernel (ex.: `Cardinal.mk_real`), fechando o círculo
       com o "`import` reutiliza teoremas já verificados" da abertura da Parte 1.
     - **NOTA OPERACIONAL OBRIGATÓRIA (Docker/Lake):** sempre instruir `lake exe cache get` para baixar
       os `.olean` pré-compilados da Mathlib (nunca mandar rodar `lake build` sem cache, senão o container
       tenta compilar a Mathlib inteira na CPU por horas).
  6. Fechamento da trilogia: de "dizer que um teorema compilou era piada" até Peano, Cantor e a porta
     aberta para a Mathlib.
-->

## Esqueleto de código base (validar no container `lean4-lab` na redação)

### 1. Aritmética de Peano do zero (`Peano.lean`)

```lean
inductive MeuNat where
  | zero : MeuNat
  | suc  : MeuNat → MeuNat
  deriving Repr

def soma : MeuNat → MeuNat → MeuNat
  | a, MeuNat.zero  => a
  | a, MeuNat.suc b => MeuNat.suc (soma a b)

theorem soma_zero (a : MeuNat) : soma a MeuNat.zero = a := by
  rfl

theorem zero_soma (a : MeuNat) : soma MeuNat.zero a = a := by
  induction a with
  | zero => rfl
  | suc n ih =>
    simp [soma, ih]

theorem soma_suc_esq (a b : MeuNat) :
    soma (MeuNat.suc a) b = MeuNat.suc (soma a b) := by
  induction b with
  | zero => rfl
  | suc n ih =>
    simp [soma, ih]

theorem soma_comm (a b : MeuNat) : soma a b = soma b a := by
  induction b with
  | zero =>
    rw [soma_zero, zero_soma]
  | suc n ih =>
    rw [soma, ih, soma_suc_esq]

theorem soma_assoc (a b c : MeuNat) :
    soma (soma a b) c = soma a (soma b c) := by
  induction c with
  | zero => rfl
  | suc n ih =>
    simp [soma, ih]
```

### 2. Teorema de Cantor por diagonalização (`Cantor.lean`)

```lean
-- Um subconjunto de A é um predicado (A → Prop).
-- Teorema de Cantor: não existe função sobrejetiva f : A → (A → Prop).
theorem cantor {A : Type} (f : A → (A → Prop)) :
    ¬ (∀ S : A → Prop, ∃ a : A, f a = S) := by
  intro hsobre
  -- O conjunto diagonal: elementos que não pertencem à sua própria imagem
  let D : A → Prop := fun a => ¬ f a a
  rcases hsobre D with ⟨a, ha⟩
  have hiff : f a a ↔ ¬ f a a := by
    constructor
    · intro h
      have hD : D a := by rw [← ha]; exact h
      exact hD
    · intro h
      have hD : D a := h
      rw [← ha] at hD
      exact hD
  have hnao : ¬ f a a := fun h => (hiff.mp h) h
  exact hnao (hiff.mpr hnao)
```
