---
layout: post
title: "Quando a matemática compila: primeiros passos no Lean 4"
subtitle: "Um guia de sobrevivência pra quem abriu o primeiro tutorial de Lean e achou que tinha errado de curso"
author:
  - "Eduardo N. S. R."
date: 2026-12-09 18:45:00 GMT-3
ref_id: lean4-provas-formais-do-zero
permalink: /posts/lean4-provas-formais-do-zero/
category: Tutoriais
tags: [Lean 4, Verificação Formal, Programação Funcional, Docker, draft]
mermaid: true
published: false
---

Se você já pegou uma calculadora HP48G+ na mão pela primeira vez, conhece bem a sensação: você até aprende a apertar os botões para somar, subtrair, dividir e multiplicar depois de apanhar um pouco da notação RPN, mas sem entender o modelo mental por trás dela (da pilha às funções, aos gráficos e à própria programação embutida), a máquina parece só um brinquedo esquisito e cheio de regras arbitrárias.

Com o **Lean 4**[^1] acontece igualzinho. No papel, lógica devia ser a coisa mais direta do mundo: `AND`, `OR`, `NOT`, `XOR`, saber se `2 + 2` dá `4`. Aí você abre o primeiro tutorial achando que vai ver isso e, em cinco minutos, tá afogado num tratado de epistemologia cheio de símbolo grego, código funcional e prova formal jogados no mesmo caldeirão, copiando um bloco que compila sem fazer ideia do porquê ele funcionou.

Vamos fazer o caminho contrário. Antes de encostar em uma única prova formal, vamos dar dois passos para trás, entender de onde o Lean 4 saiu, separar com calma os dois mundos que moram dentro dele e escrever nossos primeiros programas executáveis num laboratório efêmero com Docker.

> [!NOTE] Do papel ao compilador
> Em {% include post-ref.html ref_id="refatorando-calculo" text="E se a gente refatorasse o Cálculo?" %}, contei por que larguei a licenciatura em Matemática no primeiro semestre por causa de cálculo, enquanto virava noites devorando axiomas de Peano, teoria dos conjuntos, infinitos de Cantor e os teoremas de incompletude de Gödel. Ali, usei *refactoring* como metáfora para reorganizar o ensino da matemática. No **Lean 4**, a analogia vira engenharia de compiladores: axiomas viram tipos indutivos, provas viram funções checadas no *build* e `import` reutiliza teoremas já verificados entre arquivos.

{% include toc.html %}

## De onde veio esse tal de Lean 4 e por que ele virou assunto

O motor dessa história tem DNA brasileiro. **Leonardo de Moura** formou-se na **PUC-Rio** (doutorado em 2000)[^8], entrou na **Microsoft Research** em 2006 e liderou o **Z3**[^9], aquele resolvedor SMT que virou peça padrão em verificadores de nuvem, análise estática e compiladores. Só que resolvedores SMT batem num teto quando encontram quantificadores arbitrários ("para todo número natural `x`...", "existe uma função `f`..."). Para atravessar essa barreira, de Moura iniciou o **Lean** em 2013, misturando teoria dos tipos dependentes com automação.

O salto de patamar veio no **Lean 4** (2021, junto com Sebastian Ullrich)[^10]. Eles reescreveram o compilador, o servidor LSP e o sistema de macros **no próprio Lean** (*self-hosted*), gerando código C nativo capaz de lidar com bibliotecas enormes. Em 2023, de Moura migrou para a **AWS** e cofundou a **Lean FRO**[^11], a organização dedicada a manter o ecossistema de pé.

Em novembro de 2026, essa infraestrutura furou de vez a bolha acadêmica. No dia 20, Levent Alpöge publicou um repositório em Lean 4 para a Hipótese de Riemann e sua versão generalizada (GRH), gerado com apoio do **Claude** e enxugado para cerca de 300 mil linhas; no dia seguinte, a Lean FRO e mantenedores da Mathlib certificaram o pacote sem nenhum `sorry` usando verificadores independentes[^2]. Na mesma semana, Tristan Buckmaster e Alpöge liberaram 600 mil linhas sobre *blowup* em Navier-Stokes 3D[^3][^4], mas apoiadas em um certificado numérico externo citado por hash. Já em 7 de dezembro, Alpöge soltou 41 arquivos sobre a Conjectura ABC[^5] com todas as provas trocadas por `sorry`.

> [!IMPORTANT] `sorry` não é um `# TODO` inofensivo
> No Lean 4, `sorry` invoca o axioma oculto `sorryAx`, que fabrica uma prova falsa para qualquer afirmação (inclusive `2 + 2 = 5`). O compilador aceita para você testar assinaturas no rascunho, mas emite um aviso amarelo e contamina o relatório de `#print axioms`. Sem `sorry`, o *kernel* reduz cada passo até apenas três axiomas base (`propext`, `Classical.choice` e `Quot.sound`).

Mesmo quando o arquivo compila limpo, **Kevin Buzzard**[^6] e **Terence Tao**[^4][^7] lembram o limite do *kernel*: ele garante que cada lance seguiu as regras do tabuleiro, não que você traduziu o problema certo para o enunciado. Um exemplo clássico citado pelo próprio Tao: no Lean, funções costumam ser totais, então a divisão inteira por zero (`x / 0`) devolve `0` por convenção, e não um erro de execução. Se você esquecer dessa convenção ao escrever um teorema, pode provar uma verdade perfeita sobre uma definição torta.

```mermaid
flowchart LR
    IN["<b>1. Rascunho ou IA</b><br>PDF ou código com sorry<br>Pode esconder saltos lógicos"]
    KER["<b>2. Kernel do Lean 4</b><br>Checa tipos e axiomas<br>Recusa passo sem prova"]
    OK["<b>3. Módulo .olean</b><br>Compilou sem sorry<br>Auditoria reduzida às definições"]

    IN --> KER --> OK

    class IN key;
    class KER neutral;
    class OK success;
```

O funil resume a regra do jogo: o *kernel* não te livra de auditar as definições, mas acaba com qualquer salto de fé entre premissas e conclusão.

## Dois passos antes: o mundo que executa e o mundo que prova

Aqui é onde quase todo mundo trava na primeira semana (e eu mesmo apanhei bonito disso antes de enxergar o mapa inteiro).

Quando você abre um tutorial comum, na linha 10 ele te mostra uma função `def dobro (x : Nat) : Nat := x * 2` e roda `#eval dobro 21` para imprimir `42`. Trinta linhas depois, sem avisar que mudou de camada, ele escreve `theorem identidade (P : Prop) : P -> P := by intro h; exact h` e começa a falar de `Prop`, Curry-Howard e táticas. Se você vem de Java, Python ou Elixir, sua cabeça dá um nó imediato: *ué, `theorem` é uma função? Posso rodar `#eval` num teorema? Por que `dobro` usa `def` e a outra coisa usa `theorem`?*

A confusão acontece porque o Lean 4 carrega **duas ferramentas distintas** sob o mesmo teto:

```mermaid
flowchart TB
    L4["<b>Compilador Lean 4</b>"]

    subgraph EXEC["Mundo 1: Computação (Execução)"]
      direction TB
      E1["<b>Objetivo:</b> calcular valores e rodar programas"]
      E2["<b>Peças:</b> def, inductive, match, Nat, String, Bool"]
      E3["<b>Saída:</b> #eval ou binário nativo em C"]
      E1 --> E2 --> E3
    end

    subgraph PROOF["Mundo 2: Verificação (Prova Formal)"]
      direction TB
      P1["<b>Objetivo:</b> garantir propriedades para infinitas entradas"]
      P2["<b>Peças:</b> theorem, Prop, táticas (by), kernel"]
      P3["<b>Saída:</b> checagem em tempo de compilação (apagada depois)"]
      P1 --> P2 --> P3
    end

    L4 --> EXEC
    L4 --> PROOF

    class L4 key;
    class E1,E2,E3 neutral;
    class P1,P2,P3 success;
```

O **Mundo 1 (Computação / Execução)** é uma linguagem de programação funcional de verdade, prima distante de Haskell, OCaml e Elixir. Você define dados (`Nat`, `String`, `Bool`), cria tipos próprios (`inductive`), escreve funções (`def`) e executa tudo com `#eval` ou compila para binário nativo. Código desse mundo **roda**.

O **Mundo 2 (Verificação / Prova)** é o assistente de provas. Você escreve afirmações lógicas (`Prop`) e teoremas (`theorem`) que o *kernel* verifica em tempo de compilação. Uma vez validada a prova, ela é descartada (o termo técnico é *proof irrelevance*): prova não gera instrução de CPU, não devolve `true` nem `false` em tempo de execução e não roda no `#eval`.

Tentar aprender os dois mundos na mesma página é pedir pra desistir na terceira tela.

Por isso, vamos desligar o provador de teoremas hoje. Neste post, a gente vai ficar **100% no Mundo 1**: subir o ambiente no navegador, entender como o editor conversa com você e escrever código funcional em Lean 4 que executa e devolve resultado na tela. Quando a sintaxe e a bancada estiverem no sangue, atravessamos a ponte para o Mundo 2 na Parte 2.

## Subindo a bancada no navegador com Docker Compose

Eu não tenho a menor paciência pra sujar minha máquina instalando gerenciador de *toolchain* (`elan`, `lake`) só pra testar uma linguagem nova. Então vamos subir um laboratório efêmero com Docker Compose: um `code-server` (VS Code no navegador) já com o Lean 4 e a extensão oficial (`leanprover.lean4`) prontos pra uso. Sem volume persistente por enquanto (subiu, testou, derrubou, sistema limpo).

Crie um arquivo `docker-compose.yml` numa pasta vazia:

```yaml
services:
  lean4-studio:
    build:
      context: .
      dockerfile_inline: |
        FROM lscr.io/linuxserver/code-server:latest
        ENV ELAN_HOME=/usr/local/elan \
            PATH="/usr/local/elan/bin:${PATH}"
        RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates git && \
            curl https://elan.lean-lang.org/elan-init.sh -sSf | sh -s -- -y --default-toolchain leanprover/lean4:stable --no-modify-path && \
            lean --version && \
            chmod -R a+rX /usr/local/elan && \
            rm -rf /var/lib/apt/lists/*
        RUN mkdir -p /custom-cont-init.d && \
            printf '#!/usr/bin/with-contenv bash\ns6-setuidgid abc /app/code-server/bin/code-server --extensions-dir /config/extensions --install-extension leanprover.lean4 || true\n' > /custom-cont-init.d/99-lean4 && \
            chmod +x /custom-cont-init.d/99-lean4
    container_name: lean4-lab
    environment:
      - PUID=1000
      - PGID=1000
      - TZ=America/Sao_Paulo
    ports:
      - "8080:8443"
```
{: data-filename="docker-compose.yml"}

Suba o container:

```bash
docker compose up --build
```

Na primeira vez, o Docker baixa a imagem base e puxa a versão estável do Lean 4. Assim que o log avisar que o servidor HTTP está ouvindo na porta `8443` e que a extensão `leanprover.lean4` terminou de instalar, abra `http://localhost:8080` no navegador.

### Conhecendo o Infoview antes de digitar

Lembra da pilha da HP48G+? No Lean 4, a sua pilha mora num painel lateral chamado **Lean Infoview**. Ele só acorda quando há um arquivo `.lean` aberto no editor; se não aparecer sozinho assim que você criar seu primeiro arquivo, clique no ícone `∀` no canto superior direito ou aperte `Ctrl+Shift+Enter` (também funciona via paleta de comandos `Ctrl+Shift+P` -> `Infoview: Toggle Infoview`).

Diferente de um terminal tradicional onde você escreve, salva e roda um comando externo, o Infoview reage em tempo real conforme você move o cursor de linha em linha. Sublinhados azuis no código não são erro: são a saída informativa do compilador (o resultado de um `#eval` ou `#check`, por exemplo). Amarelos avisam de pendências, vermelhos apontam erro de tipo ou sintaxe, e passar o mouse por cima de qualquer palavra-chave abre a documentação embutida. Você não precisa decorar nada de cabeça.

## Primeiros passos no mundo que executa

Crie um arquivo chamado `Basico.lean` dentro do `code-server`, abra o Infoview ao lado e digite este primeiro bloco:

```lean
-- Inspecionando tipos (sem executar)
#check 42
#check "olá, Lean"
#check true

-- Executando expressões (código rodando de verdade)
#eval 2 + 3 * 4
#eval if 10 > 5 then "maior" else "menor"
```

Clique em cima de cada linha e olhe para o Infoview à direita.

Aqui já aparecem as duas ferramentas de diagnóstico que você mais vai usar no dia a dia. O **`#check`** pergunta ao compilador *"qual é o tipo disso aqui?"* sem rodar nada. A notação de dois-pontos (`:`) lê-se *"tem o tipo"*: então `42 : Nat` quer dizer que `42` é um número natural (`Nat`), `"olá, Lean" : String` é uma string e `Bool.true : Bool` é um booleano. Se você já usou *type hints* em Python (`x: int`) ou TypeScript (`x: number`), já conhece essa leitura.

Já o **`#eval`** executa a expressão na hora e imprime o resultado calculado (`14` e `"maior"`).

Agora vamos escrever funções de verdade no mesmo `Basico.lean`. No Lean 4, toda função executável nasce com a palavra-chave `def`:

```lean
-- Funções executáveis com def
def dobro (x : Nat) : Nat :=
  x * 2

-- Dois parâmetros do mesmo tipo podem dividir parênteses (separados por espaço)
def multiplica (x y : Nat) : Nat :=
  x * y

-- Parâmetros de tipos diferentes vão cada um no seu par de parênteses
def linha (c : Char) (n : Nat) : String :=
  String.ofList (List.replicate n c)

def classificaNota (nota : Nat) : String :=
  if nota >= 7 then
    "aprovado"
  else
    "recuperação"

#eval dobro 21
#eval multiplica 6 7
#eval linha '-' 20
#eval classificaNota 8
#eval classificaNota 5
```

Vale gastar trinta segundos lendo a anatomia dessa assinatura, porque ela foge do padrão C/Java/Python. Para começar, **nunca vai vírgula** entre parâmetros. Quando eles compartilham o mesmo tipo, dá para agrupar no mesmo par de parênteses separados por espaço, como em `multiplica (x y : Nat)`. Já quando têm tipos diferentes, cada um vai no seu par de parênteses, como em `linha (c : Char) (n : Nat)` (que repete um caractere quantas vezes você pedir). Na hora de chamar, vale a mesma regra: `dobro 21`, `multiplica 6 7` e `linha '-' 20`, sem parênteses nem vírgula.

Logo depois dos parâmetros vem o tipo de retorno (`: Nat` ou `: String`), seguido pelo operador `:=`, que marca a fronteira entre a assinatura e a implementação (como em Pascal ou Go). E não procure por `return`: em funções puras o corpo é uma expressão só, e o valor que ela calcula já é o resultado devolvido, igual em Elixir ou Lisp.

Passe o cursor nas linhas do `#eval` e confira o Infoview: `42`, `42`, `"--------------------"`, `"aprovado"`, `"recuperação"`. Nada de lógica formal, nada de símbolo assustador, nada de tática misteriosa. Só uma linguagem funcional bem tipada respondendo ao vivo no painel lateral.

> [!NOTE] O que é aquele `String.ofList (List.replicate n c)`?
> Diferente do Python, o Lean 4 não tem um operador `'-' * 20` pronto para multiplicar texto. Para fazer o mesmo efeito, pegamos duas funções emprestadas da biblioteca padrão: `List.replicate n c` monta uma lista com o caractere `c` repetido `n` vezes, e `String.ofList` junta essa lista de caracteres de volta em uma `String`. Não se preocupe com `List` ainda: vamos chegar lá com calma daqui a pouco.

## Criando seus próprios tipos e tratando todos os casos

Nenhuma linguagem funcional vive só de `Nat` e `String`. No dia a dia de programação, o que mais evita bug bobo é modelar o domínio com tipos fechados, daqueles em que o compilador te avisa na hora se você esqueceu de tratar um cenário. No Lean 4, a peça para isso se chama `inductive` (prima direta dos `enum` com dados de Rust ou dos *algebraic data types* de Haskell e OCaml).

Crie um segundo arquivo, `Tipos.lean`, e comece com o exemplo mais pé-no-chão possível: um semáforo de três cores.

```lean
inductive Semaforo where
  | verde
  | amarelo
  | vermelho
  deriving Repr

def proximoSinal (cor : Semaforo) : Semaforo :=
  match cor with
  | Semaforo.verde    => Semaforo.amarelo
  | Semaforo.amarelo  => Semaforo.vermelho
  | Semaforo.vermelho => Semaforo.verde

def podeAvancar (cor : Semaforo) : Bool :=
  match cor with
  | Semaforo.verde => true
  | _              => false

#eval proximoSinal Semaforo.verde
#eval proximoSinal (proximoSinal Semaforo.verde)
#eval podeAvancar Semaforo.vermelho
```

O `deriving Repr` no final do `inductive` pede ao Lean para gerar sozinho uma forma de imprimir valores de `Semaforo` no `#eval` (sem ele, o compilador não saberia como transformar `Semaforo.amarelo` em texto no Infoview).

> [!NOTE] Mas Dudu, e se eu esquecer uma das cores no `match`?
> Boa pergunta, e aqui aparece uma das melhores travas do Lean 4. Como `Semaforo` é um tipo fechado com três variantes conhecidas de antemão, o compilador exige **cobertura total** (o pessoal chama isso de checagem de exaustividade): toda função precisa saber o que devolver para cada caso possível, sem deixar buraco. É daquelas garantias que você só dá valor depois de já ter caçado bug por horas por causa de um `case` esquecido.
>
> Quer ver isso acontecer na prática antes de seguir? Comente a linha `| Semaforo.vermelho => Semaforo.verde` dentro de `proximoSinal` colocando `--` no começo dela (sim, comentário de linha no Lean 4 é `--`, igual a SQL e Haskell; comentário de bloco é `/- ... -/`). O Lean marca o `match` de vermelho na hora e avisa no Infoview qual variante ficou descoberta. Viu o erro? Tire o `--` e seguimos.

E `inductive` vai além de um `enum` fixo: cada variante pode carregar dados próprios dentro dela. Lembra da convenção de divisão por zero que o Terence Tao comentou lá no começo, onde `10 / 0` em `Nat` devolve `0` para manter a função total? Se no seu programa você quiser deixar o erro explícito em vez de engolir um zero silencioso, basta modelar uma `Resposta` (igual ao `Result` de Rust ou `{:ok, valor}` / `{:error, motivo}` em Elixir):

```lean
inductive Resposta where
  | ok (valor : Nat)
  | erro (motivo : String)
  deriving Repr

def dividirSeguro (a b : Nat) : Resposta :=
  if b == 0 then
    Resposta.erro "divisão por zero"
  else
    Resposta.ok (a / b)

def descreve (r : Resposta) : String :=
  match r with
  | Resposta.ok valor    => s!"Deu certo: {valor}"
  | Resposta.erro motivo => s!"Falhou: {motivo}"

#eval dividirSeguro 10 2
#eval dividirSeguro 10 0
#eval descreve (dividirSeguro 10 2)
#eval descreve (dividirSeguro 10 0)
```

Coloque o cursor nos `#eval` finais: os dois primeiros devolvem `Resposta.ok 5` e `Resposta.erro "divisão por zero"`, e os dois últimos mostram o `match` desempacotando o dado de dentro de cada variante (`"Deu certo: 5"` e `"Falhou: divisão por zero"`). Quem já usou `case` em Elixir vai reconhecer esse *pattern matching* na hora, com a diferença de que aqui, se você esquecer de tratar o ramo `Resposta.erro`, o compilador barra o código antes mesmo de executar.

## Listas, recursão e a trava contra loop infinito

Em linguagens funcionais puras, você quase nunca escreve um `for` mutando um acumulador na mão; o padrão mais comum para percorrer uma lista (`List`) é recursão com *pattern matching*. No Lean 4, a lista vazia se escreve `[]` e uma lista com pelo menos um elemento pode ser quebrada em `cabeca :: cauda` (o primeiro item separado do resto, bem parecido com `[cabeca | cauda]` em Elixir).

Crie um arquivo `Listas.lean` e teste uma soma recursiva:

```lean
def somaLista (xs : List Nat) : Nat :=
  match xs with
  | []              => 0
  | cabeca :: cauda => cabeca + somaLista cauda

#eval somaLista [10, 20, 30]
#eval somaLista []
```

Até aqui, nada fora do esperado: o primeiro `#eval` devolve `60` e o segundo devolve `0`.

Mas o Lean 4 tem uma carta na manga que a maioria das linguagens comuns não tem: **checagem de terminação**. Em cada chamada recursiva, o compilador verifica se o argumento está diminuindo estruturalmente (aqui, `cauda` é sempre menor que `cabeca :: cauda`, então uma hora bate no `[]` e para). Se você trocar `somaLista cauda` por `somaLista xs` de propósito, o Lean recusa compilar antes mesmo de você rodar o código, avisando que não conseguiu garantir que a função termina.

E se você precisar de um loop que não tem fim garantido, como um servidor HTTP ou um *parser* interativo? Basta marcar a assinatura com `partial def`. Você continua podendo escrever esse código, só que agora assume explicitamente o risco de não-terminação diante do compilador.

## Registros com campos nomeados

Quando um dado tem vários campos juntos, você não precisa empilhar tudo em tuplas posicionais. O Lean 4 oferece `structure`, que funciona igual a uma `struct` em Rust/Go ou a uma `dataclass` em Python. Pode testar no final do próprio `Listas.lean` ou abrir um `Estrutura.lean`:

```lean
structure Livro where
  titulo : String
  paginas : Nat
  lido : Bool
  deriving Repr

def resumoLivro (l : Livro) : String :=
  let status := if l.lido then "lido" else "na fila"
  s!"{l.titulo} ({l.paginas} págs) - {status}"

def meuLivro : Livro :=
  { titulo := "Gödel, Escher, Bach", paginas := 777, lido := true }

#eval resumoLivro meuLivro
```

Repare no acesso por ponto (`l.titulo`, `l.paginas`, `l.lido`) e no `let` para criar uma variável local dentro da função. Passando o cursor no `#eval`, o Infoview devolve `"Gödel, Escher, Bach (777 págs) - lido"`.

## Funções de alta ordem: passando funções como dados

Falar de programação funcional sem passar função como argumento deixa o prato pela metade. No Lean 4, funções são valores comuns: você pode guardar uma função numa variável, passá-la como parâmetro para outra função ou criar uma função anônima na hora usando `fun`.

Crie `AltaOrdem.lean` e teste estes três exemplos:

```lean
def dobro (x : Nat) : Nat :=
  x * 2

def aplicarDuasVezes (f : Nat -> Nat) (x : Nat) : Nat :=
  f (f x)

#eval aplicarDuasVezes dobro 3
#eval List.map (fun x => x * 2) [1, 2, 3, 4]
#eval List.filter (fun x => x % 2 == 0) [1, 2, 3, 4, 5, 6]

-- Encadeando transformações com o operador pipe (|>)
#eval [1, 2, 3, 4, 5, 6]
  |> List.filter (fun x => x % 2 == 0)
  |> List.map (fun x => x * 10)
```

Olhe com calma para a assinatura `(f : Nat -> Nat)` em `aplicarDuasVezes`: ela diz que o parâmetro `f` não é um número, mas uma função que recebe um `Nat` e devolve outro `Nat`. Quando chamamos `aplicarDuasVezes dobro 3`, o Lean roda `dobro (dobro 3)` e imprime `12`.

Logo abaixo, `List.map` e `List.filter` recebem funções anônimas (`fun x => ...`, equivalentes ao `fn x -> ... end` de Elixir ou `lambda x: ...` de Python) para transformar e filtrar listas sem escrever recursão manual (`[2, 4, 6, 8]` e `[2, 4, 6]`). E sim, o último `#eval` usa o mesmo operador pipe `|>` do Elixir (a única diferença é que, em Lean, o pipe injeta o valor como **último** argumento da função seguinte, o que casa direto com `List.filter` e `List.map`, devolvendo `[20, 40, 60]`). Essa mesma notação de seta (`->`) e o `fun` vão reaparecer na Parte 2 quando cruzarmos para o Mundo 2.

## Saindo do Infoview: rodando um programa no terminal

Muita gente fica com a impressão de que código em Lean 4 só vive dentro do `#eval` no painel lateral do editor. Não vive. O mesmo compilador executa programas completos com entrada e saída (`IO`) direto no terminal.

Para fechar a Parte 1 juntando quase tudo que vimos (`structure`, `List`, recursão, função de alta ordem e `IO`), crie um arquivo chamado `App.lean`:

```lean
structure Livro where
  titulo : String
  paginas : Nat
  lido : Bool

def resumoLivro (l : Livro) : String :=
  let status := if l.lido then "lido" else "na fila"
  s!"- {l.titulo} ({l.paginas} págs) [{status}]"

def totalPaginas (livros : List Livro) : Nat :=
  match livros with
  | []              => 0
  | cabeca :: cauda => cabeca.paginas + totalPaginas cauda

def main : IO Unit := do
  let estante : List Livro := [
    { titulo := "Gödel, Escher, Bach", paginas := 777, lido := true },
    { titulo := "The Little Schemer", paginas := 216, lido := true },
    { titulo := "Theorem Proving in Lean 4", paginas := 320, lido := false }
  ]
  let paginasLidas := estante
    |> List.filter (fun l => l.lido)
    |> totalPaginas
  IO.println "Minha estante:"
  for livro in estante do
    IO.println (resumoLivro livro)
  IO.println s!"Total de páginas: {totalPaginas estante}"
  IO.println s!"Páginas já lidas: {paginasLidas}"
```

Dentro de um bloco `do` em `IO`, o Lean até libera um `for ... in ... do` bem legível para iterar imprimindo na tela. Abra o terminal integrado do `code-server` (pelo menu ou com `Ctrl+\``) e rode o arquivo direto com o compilador:

```bash
lean --run App.lean
```

A saída no terminal aparece na hora:

```text
Minha estante:
- Gödel, Escher, Bach (777 págs) [lido]
- The Little Schemer (216 págs) [lido]
- Theorem Proving in Lean 4 (320 págs) [na fila]
Total de páginas: 1313
Páginas já lidas: 993
```

Você acabou de escrever, tipar e rodar um programa funcional completo em Lean 4 do zero, sem tocar em nenhum jargão de teoria da prova.

## Onde os testes param e a prova começa

Se você acompanhou no `code-server` até aqui, o Lean 4 já deixou de parecer uma caixa-preta. Você subiu a bancada, entendeu o Infoview e usou `def`, `inductive`, `structure`, `match`, `|>` e `IO` para fazer código rodar. A essa altura, o seu conhecimento latente (desculpa o flerte com *machine learning*) já deve estar fazendo as pontes por conta própria com coisas que você já viu em Java, Python, Elixir, OCaml e até (errr...) Haskell.

Agora pare um segundo e olhe para as duas funções que acabamos de escrever: `dobro` e `proximoSinal`.

Com `#eval`, a gente pode testar quantos casos quiser: `dobro 21` dá `42`, `dobro 0` dá `0`, `dobro 100` dá `200`. É a mesma lógica de encher um arquivo de testes unitários com `assert` em Python ou JUnit em Java. Só que `#eval` testa **uma entrada por vez**. Mesmo se você rodasse dez mil testes em cima de `dobro`, eles nunca provariam que `dobro x` vale `x + x` para **todos** os infinitos números naturais `x`, nem que chamar `proximoSinal` três vezes seguidas sempre traz qualquer cor de volta para o ponto de partida.

É nessa fronteira que o Mundo 1 para de dar conta e o Mundo 2 entra em cena.

Na Parte 2, com a sintaxe já assentada e sem esse susto inicial, a gente liga o outro lado do compilador: sai de `def` e `#eval` para `theorem` e `Prop`, aprende a ler a catraca (`⊢`) no Infoview sem pânico e começa a provar propriedades sobre o nosso próprio código antes de encarar a Lógica Proposicional.

## Referências

[^1]: **Linguagem de Programação e Assistente de Provas Lean 4** {*Lean FRO*} ([Link](https://lean-lang.org))
[^2]: **Lean verification of the Riemann Hypothesis** {*Lean FRO & Mathlib Initiative, 21 nov. 2026*} ([Link](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/))
[^3]: **tristanbuckmaster/navier-stokes: Lean 4 formalization of finite-time blowup** {*Tristan Buckmaster & Levent Alpöge, GitHub, nov. 2026*} ([Link](https://github.com/tristanbuckmaster/navier-stokes))
[^4]: **Unforced Euler singularity, unforced Navier-Stokes singularity, and the Generalized Riemann Hypothesis** {*Terence Tao, What's new, 20 nov. 2026*} ([Link](https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/))
[^5]: **Anúncio dos 41 arquivos Lean 4 sobre Conjectura ABC, Vojta e Mordell** {*Levent Alpöge, X, 7 dez. 2026*} ([Link](https://x.com/__alpoge__/status/2130080183470411888))
[^6]: **...and the proof is checked in Lean** {*Kevin Buzzard, Xena Blog, 12 nov. 2026*} ([Link](https://xenaproject.wordpress.com/2026/11/12/and-the-proof-is-checked-in-lean/))
[^7]: **Funções totais e divisão por zero no Lean 4** {*Terence Tao, Mathstodon*} ([Link](https://mathstodon.xyz/@tao/111261621532432850))
[^8]: **Leonardo de Moura** {*Wikipedia*} ([Link](https://en.wikipedia.org/wiki/Leonardo_de_Moura))
[^9]: **Z3 Theorem Prover** {*Microsoft Research / GitHub*} ([Link](https://github.com/Z3Prover/z3))
[^10]: **The Lean 4 Theorem Prover and Programming Language** {*Leonardo de Moura & Sebastian Ullrich, CADE 28, Microsoft Research, 2021*} ([Link](https://www.microsoft.com/en-us/research/publication/the-lean-4-theorem-prover-and-programming-language/))
[^11]: **Lean Focused Research Organization** {*Lean FRO*} ([Link](https://lean-fro.org))
