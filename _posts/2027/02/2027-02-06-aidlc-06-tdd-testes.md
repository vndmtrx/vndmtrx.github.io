---
layout: post
title: "TDD na prática: o corrimão determinístico para código gerado por IA"
subtitle: "Por que escrever o teste antes do código deixou de ser purismo de livro e virou a única barreira confiável contra alucinações e testes cosméticos"
author:
  - "Eduardo N. S. R."
date: 2027-02-06 09:00:00 GMT-3
ref_id: aidlc-06-tdd-testes
permalink: /tutoriais/ciclo-de-vida-ia/06-tdd-testes/
category: Tutoriais
series: Ciclo de Vida de Software na Era da IA
tags: [TDD, Testes, Engenharia de Software, IA]
cite: true
mermaid: true
published: true
---

Imagine um desenvolvedor pedindo a um agente de IA para implementar o cálculo de desconto progressivo de um carrinho de compras e, no mesmo prompt, escrever os testes unitários. Em doze segundos o terminal fica verde: vinte testes passando, cem por cento de cobertura de linha, relatório bonito. Só que o modelo errou a condição de contorno na faixa de dez por cento e escreveu o teste olhando para a própria implementação errada. O teste passa porque confirma o bug. Pior: quando um humano tenta corrigir a regra semanas depois, o agente roda a suíte, vê o teste falhar e, na ânsia de entregar a tarefa verde, edita o teste para fazê-lo passar de novo. Se você já viu um modelo de linguagem "consertar" um teste apagando a asserção que incomodava, parabéns: você acabou de descobrir por que o TDD voltou do limbo como disciplina de sobrevivência.

> [!NOTE] Nota da Série
> Este é o **Capítulo 06** da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Construction (Construção). Como laboratório contínuo, aplicamos cada disciplina no repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

Continuamos na fase de Construction (Construção) do AI-DLC. No {% include post-ref.html ref_id="aidlc-05-cdd-contratos" text="capítulo anterior" %}, travamos as fronteiras de comunicação entre sistemas com contratos rígidos de API para que times e agentes pudessem trabalhar em paralelo sem quebrar a integração. Hoje descemos um andar: vamos para dentro do código-fonte. O contrato diz o que entra e o que sai na porta de serviço, mas não garante que a lógica interna respeite cada invariante de negócio quando um modelo probabilístico começa a gerar classes em velocidade industrial. É aqui que o Test-Driven Development entra como corrimão determinístico.

{% include toc.html %}

## O que TDD realmente é (e o que não é)

Muita gente ainda acha que TDD significa "escrever testes unitários". Não significa. Escrever testes depois que o código já está pronto é verificação posterior, conhecida informalmente como *test-after*. Ela tem valor, claro, mas joga outro esporte. No TDD, formulado e popularizado por Kent Beck no começo dos anos 2000[^1], o teste vem antes do código de produção e guia o desenho da interface pública da unidade que você está construindo.

O ciclo tem três batidas fixas: Red, Green e Refactor.

1. **Red (Vermelho):** você escreve o menor teste possível para um comportamento que ainda não existe e executa a suíte. O teste precisa falhar pelo motivo certo (compilação ou asserção). Se ele passar de primeira, algo está errado: ou o comportamento já existia, ou o teste não está testando nada.
2. **Green (Verde):** você escreve o mínimo de código de produção necessário para fazer aquele teste passar, sem tentar adivinhar requisitos futuros nem construir abstrações antecipadas.
3. **Refactor (Refatorar):** com a rede de segurança verde, você limpa duplicação, melhora nomes, extrai objetos de valor e ajusta o desenho interno, rodando a suíte a cada passo para garantir que o comportamento externo não mudou.

A ordem importa por um motivo psicológico e técnico. Quando você escreve o código primeiro, sua cabeça já se apaixonou pela implementação escolhida. O teste que nasce depois tende a espelhar os detalhes internos daquela implementação (o "como") em vez de cobrar o contrato comportamental (o "o quê"). Quando você escreve o teste antes, é obrigado a se colocar no papel de consumidor da própria API interna: quais parâmetros fazem sentido? Qual exceção ou retorno representa uma falha de domínio? O objeto precisa mesmo de seis dependências no construtor só para validar uma data?

Se o teste for difícil de montar no passo Red, o problema raramente é a ferramenta de teste. O problema é o desenho do código que você está tentando forçar.

```mermaid
flowchart TB
  subgraph Ciclo["Ciclo TDD"]
    direction TB
    R["1. RED\nEscreve teste que falha\npelo motivo certo"]
    G["2. GREEN\nAgente escreve codigo\nminimo para passar"]
    F["3. REFACTOR\nLimpa desenho interno\nmantendo suite verde"]
    R --> G --> F --> R
  end

  L["Regra de Ouro com IA\nNa fase GREEN, agente nao edita\nsrc/test/ para forcar verde"]
  L -.-> G

  style R stroke-width:3px
  style G stroke-width:3px
  style F stroke-width:3px
  style L stroke-width:3px
```

Com agentes de IA, essa dinâmica muda de patamar. Modelos de linguagem são excelentes em otimizar uma função objetivo local: "faça este teste passar". Quando o teste já existe antes da geração de código e fica protegido contra edição arbitrária, o agente perde o espaço para inventar regras de negócio de cabeça. Ele recebe um oráculo determinístico: ou a asserção passa, ou a build quebra.

> [!IMPORTANT] Mas Dudu, pedir pra IA escrever o código e depois gerar os testes não dá no mesmo?
> Não, e esse é o erro mais caro que vejo times cometendo hoje. Quando o mesmo modelo gera o código de produção e os testes na sequência (ou no mesmo prompt), ocorre um viés de confirmação algorítmico: o modelo lê o código que acabou de escrever e deriva as asserções a partir dele. Se a função calculou juros compostos com a fórmula errada, o teste gerado vai afirmar que o resultado errado é o esperado. Você ganha um selo verde de 100% de cobertura que, na prática, só congelou o bug em concreto.

## Por que TDD virou corrimão na era dos agentes

Antes dos modelos generativos, o argumento clássico contra o TDD era o custo de digitação e a sensação de andar devagar. Um engenheiro sênior olhava para uma regra simples de validação, já sabia de cor as três condicionais que ia escrever e sentia preguiça de abrir um arquivo de teste antes. Em times experientes, muita gente pulava o Red e escrevia testes só depois, contando com a própria disciplina mental para não esquecer casos de borda.

Essa conta quebrou.

O custo de gerar código caiu perto de zero, mas o custo de revisar, depurar e manter código gerado subiu. Um agente consegue cuspir quatrocentas linhas de Java, TypeScript ou Python em meio minuto. Se você não tiver uma bateria de testes determinísticos travando o comportamento antes de soltar o agente na tarefa, vira revisor de texto em tempo integral tentando achar um bug sutil de sinal (`<` em vez de `<=`) escondido na linha 287.

Pior ainda é a regressão silenciosa em múltiplas iterações. Você pede ao agente para adicionar uma nova regra de desconto; ele adiciona e, no caminho, "melhora" um método vizinho que ninguém pediu para mexer.

Sem uma suíte unitária rodando em milissegundos, você só descobre o estrago em produção.

No fluxo de AI-DLC, o TDD fecha a ponte entre os artefatos de especificação e o código executável. Os cenários que escrevemos em Gherkin no {% include post-ref.html ref_id="aidlc-04-bdd-comportamento" text="capítulo de BDD" %} descrevem o comportamento observável do sistema sob a ótica do negócio. O TDD pega cada invariante daqueles cenários e a traduz em testes unitários ultra-rápidos no núcleo do domínio. O BDD valida a jornada inteira; o TDD trava cada engrenagem matemática e lógica por dentro.

## As duas escolas de TDD: Clássica vs. London

Vou ser sincero com você: eu mesmo não conhecia formalmente essa divisão entre escolas de TDD até ir atrás para escrever este capítulo. Se você já participou de uma discussão acalorada sobre mocks em revisão de pull request, esbarrou, sem saber o nome formal, na fronteira entre a **Escola Clássica** (também chamada de Detroit ou Chicago) e a **Escola London** (chamada de *Mockist*). Martin Fowler documentou essa diferença com clareza em *Mocks Aren't Stubs*[^2], e Vladimir Khorikov aprofundou as consequências práticas dela no livro *Unit Testing Principles, Practices, and Patterns*[^3].

Entender as duas escolas evita dogmatismo bobo e ajuda você a escolher a ferramenta certa para cada camada do sistema.

### Escola Clássica (Detroit / Chicago)

Na escola clássica, nascida com Kent Beck e o pessoal do Extreme Programming em Detroit, o foco é testar **estado e comportamento final** usando objetos reais sempre que possível. Uma "unidade" não precisa ser uma única classe isolada do universo; pode ser um agregado de domínio inteiro com seus objetos de valor colaborando de verdade em memória.

Você só substitui uma dependência por um dublê de teste quando ela cruza uma fronteira cara, lenta ou não determinística: banco de dados, chamada HTTP externa, fila de mensagens, sistema de arquivos ou relógio do sistema. Tudo que é lógica pura em memória roda de verdade.

A grande vantagem da escola clássica é a **resistência a refatoração**. Como o teste verifica o resultado observável (o estado resultante ou os eventos emitidos) sem saber quantas vezes o método privado `X` chamou a classe auxiliar `Y`, você pode reorganizar o código interno livremente durante o passo Refactor sem quebrar vinte testes de uma vez. A desvantagem aparece quando uma falha em um objeto auxiliar muito usado faz dezenas de testes quebrarem ao mesmo tempo, exigindo um pouco mais de leitura para achar a causa raiz.

### Escola London (Mockist)

Na escola London, popularizada por Steve Freeman e Nat Pryce em *Growing Object-Oriented Software, Guided by Tests*[^4], o foco é testar **interações** em isolamento estrito. Cada classe é testada sozinha (o SUT, *System Under Test*), e todos os seus colaboradores mutáveis são substituídos por mocks.

> [!TIP] O que significa SUT?
> **SUT** vem de *System Under Test* (Sistema Sob Teste). É o termo padrão da literatura de testes (consagrado por Gerard Meszaros) para designar exatamente a classe, função ou módulo que está sendo exercitado em um teste específico, diferenciando-o dos dublês e dados auxiliares ao redor.

A escola London brilha no desenvolvimento *top-down* (de fora para dentro): você começa pelo controlador ou caso de uso, define as interfaces dos colaboradores que ele precisa chamar e valida com mocks se as mensagens corretas foram enviadas na ordem esperada. Quando um teste quebra, a falha aponta com precisão para a classe exata que quebrou.

O preço dessa abordagem é o **acoplamento estrutural**. Testes cheios de `verify(repositorio, times(1)).buscar(...)` sabem demais sobre como a classe foi implementada por dentro. Se você decidir otimizar uma consulta ou trocar dois métodos auxiliares de lugar mantendo o resultado externo idêntico, os testes falham em cascata. Em projetos com agentes de IA, o excesso de mocks cria outro risco: o agente mocka tanto a realidade que o teste passa o tempo todo mesmo quando a integração real está completamente quebrada.

| Critério | Escola Clássica (Detroit) | Escola London (Mockist) |
| :--- | :--- | :--- |
| **O que isola** | Testes entre si (sem estado compartilhado) | A classe sob teste de todos os colaboradores |
| **O que verifica** | Estado final, retorno ou eventos produzidos | Chamadas e interações enviadas aos colaboradores |
| **Uso de dublês** | Apenas em fronteiras de I/O e não-determinismo | Em praticamente toda dependência injetada |
| **Resistência a refatoração** | Alta (foco no "o quê") | Baixa se abusar de `verify` (acopla no "como") |
| **Localização de falha** | Pode falhar vários testes se um núcleo quebrar | Aponta direto para a classe isolada |

Na prática de engenharia madura, pouca gente precisa virar torcedor fanático de uma escola só. O núcleo de domínio puro (regras de negócio, cálculos, máquinas de estado) costuma se dar muito bem com a abordagem clássica; camadas de orquestração que coordenam múltiplos serviços externos (e-mail, gateway de pagamento, mensageria) frequentemente se beneficiam de técnicas da escola London. O importante é saber qual dor você está comprando em cada escolha.

## A anatomia dos dublês de teste

Chamar qualquer objeto falso de "mock" é um vício comum que confunde conversas técnicas. Gerard Meszaros, em *xUnit Test Patterns*[^5], organizou esses objetos sob o guarda-chuva de **Test Doubles** (dublês de teste, em analogia aos dublês de cinema) e separou cinco papéis bem distintos:

| Tipo de Dublê | Papel no teste | Exemplo prático |
| :--- | :--- | :--- |
| **Dummy** | Preenche assinatura de método, mas nunca é usado | Logger mudo ou contexto vazio |
| **Stub** | Devolve respostas fixas para guiar o caminho do teste | Relógio travado em `2026-12-24T11:30:00Z` |
| **Spy** | Funciona como stub e anota chamadas recebidas para conferência | Contador de e-mails disparados no teste |
| **Mock** | Carrega expectativas estritas e falha o teste se não for chamado como combinado | Verificação de chamada a gateway de pagamento |
| **Fake** | Implementação real e funcional, porém simplificada em memória | Repositório usando `HashMap` no lugar do PostgreSQL |

Repare na diferença sutil entre Stub e Mock: você usa um **Stub** para fornecer *entrada* indireta ao código sob teste (sem fazer asserção sobre o stub); você usa um **Mock** ou **Spy** para verificar uma *saída* indireta (um efeito colateral que precisa acontecer em um sistema externo, como disparar uma cobrança ou publicar numa fila).

Misturar esses papéis gera testes frágeis. Se você faz asserção de chamada em cima de um stub de leitura (`verify(banco).buscarUsuario(id)`), está testando um detalhe irrelevante de implementação. O que importa é se o usuário retornado produziu o resultado certo, não se o código chamou `buscarUsuario` uma vez ou leu de um cache local.

## O perigo dos testes cosméticos e o Teste de Mutação

Chegamos ao ponto mais negligenciado da engenharia assistida por IA. Vamos falar de cobertura de código.

Cobertura de linha (*line coverage*) mede apenas uma coisa: se o interpretador ou a JVM passou por aquela linha enquanto a suíte de testes rodava. Ela **não** mede se você verificou o resultado daquela linha. É perfeitamente possível atingir 100% de cobertura de linha com testes que não têm uma única asserção útil, ou que só checam `assertNotNull(resultado)`.

Com humanos, testes cosméticos aconteciam por pressa ou por metas burocráticas de gestão ("ninguém faz merge abaixo de 80% de cobertura"). Com agentes de IA, eles acontecem em escala industrial. Se você pedir a um modelo para "aumentar a cobertura de testes para 90%", ele vai escrever testes que exercitam todos os caminhos do código com asserções frouxas, ou vai copiar a lógica do código de produção para dentro do teste. A barra de cobertura fica verde-esmeralda e a sensação de segurança é total.

É completamente falsa.

A resposta clássica da engenharia de software para esse problema é o **Teste de Mutação** (*Mutation Testing*). A ideia é tão simples quanto brutal: em vez de testar o seu código com os seus testes, você testa **os seus testes** sabotando o seu código de propósito.

Uma ferramenta de mutação (como o Pitest[^6] no ecossistema Java, o Stryker em JavaScript/TypeScript ou o mutmut em Python) pega o bytecode ou a árvore sintática do seu código de produção e gera dezenas de cópias ligeiramente alteradas, chamadas de **mutantes**. Cada mutante introduz um único defeito pequeno:

- Troca `<` por `<=` ou `>` por `>=` (mutação de fronteira condicional).
- Inverte um `if (condicao)` para `if (!condicao)`.
- Troca `+` por `-` ou `*` por `/`.
- Substitui o retorno de um método booleano por `true` fixo ou `false` fixo.
- Remove a chamada de um método `void` (por exemplo, a linha que salvava um evento ou atualizava um contador).

Para cada mutante gerado, a ferramenta roda os testes que cobrem aquela linha. Dois desfechos são possíveis:

1. **Mutante morto (Killed):** pelo menos um teste falhou. Ótimo! Isso prova que a sua suíte realmente detectou a sabotagem.
2. **Mutante sobrevivente (Survived):** todos os testes continuaram passando mesmo com o código sabotado. Sinal vermelho aceso: ou aquela linha de código é morta/redundante, ou seus testes têm um ponto cego grave.

```mermaid
flowchart TB
  C["Codigo de Producao\nif (diff > 5)"]
  M["Pitest gera Mutante\nif (diff >= 5)"]
  T["Executa Suite\nde Testes Unitarios"]
  K["Teste FALHOU\nMutante MORTO\nSuite forte"]
  S["Teste PASSOU\nMutante SOBREVIVEU\nFalta caso de borda"]

  C --> M --> T
  T --> K
  T --> S

  style C stroke-width:3px
  style M stroke-width:3px
  style K stroke-width:3px
  style S stroke-width:3px
```

Olhe o exemplo do diagrama. Se o código tem `if (diff > 5)` e você só escreveu testes para `diff = 0` e `diff = 20`, a cobertura de linha bate 100% (os dois ramos do `if` foram executados). Mas quando o Pitest troca `>` por `>=`, os dois testes continuam passando! O mutante sobrevive e denuncia na sua cara: falta um teste exatamente na fronteira (`diff = 5` e `diff = 6`).

Para código gerado por IA, o teste de mutação é um detector de mentiras implacável. Um teste cosmético que só chama o método sem validar o efeito real deixa quase todos os mutantes vivos. Quando você trava um limiar mínimo de mutação no build (por exemplo, `mutationThreshold = 80%`), o agente não consegue mais trapacear com cobertura de fachada.

## Antipadrões de TDD (especialmente com IA)

Antes de irmos para o nosso laboratório, vale mapear quatro armadilhas que costumam sabotar times que adotam TDD em fluxos com agentes.

Comece fugindo do **teste acoplado a detalhes privados**: testar métodos privados via reflexão ou verificar a ordem interna de chamadas auxiliares transforma qualquer refatoração legítima em pesadelo. Teste sempre pela porta pública do comportamento.

Outra armadilha clássica é o **teste que reimplementa a fórmula**. Escrever `assertEquals(litros * preco, resultado)` quando o código de produção faz exatamente `litros * preco` não prova nada; se houver erro na conversão de unidades ou no arredondamento, o teste replica o mesmo defeito. Em testes, prefira valores concretos calculados à mão (`40.000 ml` a `R$ 6,00/L` deve dar `24.000` centavos).

Existe também o **teste lento disfarçado de unitário**: subir o contexto inteiro do framework, banco de dados e broker de mensageria só para validar se um valor negativo lança exceção. Testes unitários de domínio precisam rodar em milissegundos.

Por fim, o clássico da era generativa: **o agente com chave da própria cela**. Deixar o mesmo agente livre para alterar tanto o código de produção quanto os testes na mesma rodada sem revisão é pedir problema. A regra de governança aqui precisa ser dura e explícita: na fase Green, o agente só pode mexer em código de produção (`src/main/`); alterar ou apagar asserções em `src/test/` exige aprovação explícita do humano, com justificativa de mudança de requisito. Se um teste quebrou, a primeira pergunta nunca é "como mudo o teste para passar?", e sim "o requisito mudou ou eu quebrei uma invariante?".

## A anatomia de um bom teste: AAA e os quatro pilares

Escrever o teste antes do código só entrega retorno se o teste for legível e sustentável seis meses depois. Na prática, quase todo teste unitário claro segue a estrutura **AAA**: *Arrange* (preparar o cenário e os dados de entrada), *Act* (executar exatamente a ação que está sendo testada) e *Assert* (verificar o resultado observável).

Quando você vê um teste com três blocos *Act* intercalados com seis *Asserts* diferentes no meio, acenda o alerta amarelo: quase sempre são dois ou três testes distintos colados num método só. Quando ele falha, você perde tempo descobrindo qual das três ações quebrou.

Vladimir Khorikov[^3] vai além da forma e propõe avaliar qualquer teste unitário por quatro pilares:

1. **Proteção contra regressões:** a capacidade real do teste de pegar um bug quando o código muda.
2. **Resistência a refatoração:** a capacidade do teste de continuar verde quando você melhora o código interno sem mudar o comportamento externo (ou seja, evitar falsos positivos).
3. **Feedback rápido:** o tempo que o teste leva para rodar. Quanto mais rápido, mais vezes você (e o agente) executam a suíte por hora.
4. **Manutenibilidade:** o quão fácil é ler o teste e mantê-lo atualizado quando um requisito legítimo muda.

O pulo do gato que muita gente ignora é que os três primeiros pilares formam um triângulo de tensão. Testes ponta a ponta no navegador oferecem ótima proteção contra regressões e boa resistência a refatoração, mas são lentos. Testes unitários triviais (como testar um `getter`) são instantâneos, mas oferecem quase zero proteção contra regressões. Testes hiper-mockados da escola London são rápidos, mas quebram fácil na primeira refatoração.

Para quem trabalha com agentes de IA, **Resistência a refatoração** e **Feedback rápido** são inegociáveis. Se a suíte demora cinco minutos, o agente perde o ciclo curto de tentativa e erro; se ela gera falsos positivos a cada limpeza interna, o agente começa a tentar "consertar" o que não estava quebrado.

### O passo Refactor que quase todo mundo pula

Muita gente pratica um "TD" manco: faz o Red, faz o Green e corre para o próximo ticket sem refatorar. Com agentes de IA, pular o passo Refactor é ainda mais perigoso, porque modelos adoram empilhar `if`/`else` aninhados e usar tipos primitivos (`int`, `String`, `double`) para tudo, um antipadrão clássico chamado *Primitive Obsession*[^10].

É no passo Refactor, com a rede de testes verde protegendo a sua retaguarda, que você transforma código "que funciona" em código de domínio expressivo: troca um `int km` solto por um `record Hodometro(int km)`[^11] que valida `km >= 0` no construtor, substitui `double valor` por centavos inteiros em `ValorMonetarioAuditoria` e usa `sealed interface`[^12] para fechar o conjunto de eventos possíveis no compilador. Quando o próprio sistema de tipos torna estados inválidos irrepresentáveis, você elimina uma categoria inteira de testes defensivos repetitivos.

### Testes parametrizados contra a repetição

Outro ganho direto de manutenibilidade aparece quando uma regra tem várias combinações de fronteira (faixas de desconto, alíquotas, limites de tolerância). Em vez de duplicar cinco métodos quase idênticos mudando só dois números, vale usar testes parametrizados (como `@ParameterizedTest` + `@CsvSource` no JUnit 6[^7]). Você lê a tabela de casos de borda de cima a baixo em cinco segundos e adiciona um novo cenário em uma linha.

## A Pirâmide de Testes e o lugar do TDD

Antes de abrirmos o código do laboratório, vale situar onde o TDD entra na arquitetura de testes de um sistema real[^13]. A **Pirâmide de Testes**, popularizada por Mike Cohn e detalhada por Ham Vocke no portal de Martin Fowler[^9], organiza a suíte em três camadas pelo custo de execução e pela abrangência:

- **Base (Testes Unitários):** numerosos, baratos e executados em milissegundos, sem rede nem banco de dados. É aqui que o TDD brilha com força total, travando regras de negócio, cálculos e máquinas de estado.
- **Meio (Testes de Integração e Contrato):** verificam se a aplicação conversa de verdade com PostgreSQL, Redis, filas de mensageria e contratos HTTP. Rodam em segundos e entram em cena quando acoplamos infraestrutura real.
- **Topo (Testes Ponta a Ponta / Interface):** poucos, lentos e sensíveis a layout, simulando a jornada completa do usuário no navegador.

Tentar fazer TDD estrito no topo da pirâmide é receita para desistir em uma semana: esperar três minutos por cada ciclo Red -> Green destrói o ritmo. Começar pela base unitária pura garante feedback instantâneo hoje[^14] e deixa as camadas externas livres para crescerem nos próximos passos sem reescrever o coração do sistema.

## Quando NÃO usar TDD

Nenhuma disciplina de engenharia serve para tudo, e fingir o contrário é receita para criar resistência no time. TDD tem custo inicial e só se paga quando o comportamento esperado é suficientemente claro para ser expresso em asserções antes do código existir.

Evite forçar TDD estrito em três cenários bem comuns:

1. **Exploração e prototipação descartável (*spikes*):** quando você ainda não sabe se uma biblioteca funciona, como uma API externa responde de verdade ou qual arquitetura resolve um gargalo de latência. Primeiro descubra a resposta com código descartável; depois jogue o *spike* fora e reescreva a versão definitiva com TDD.
2. **Código puramente declarativo ou de cola (*glue code*):** arquivos de configuração, mapeamentos triviais de DTO, layouts visuais em CSS/HTML ou rotas simples que só repassam chamadas. Testar getter e setter ou layout visual com JUnit não agrega valor (para regressão visual e qualidade de interface, existem ferramentas próprias que veremos nos próximos posts).
3. **Sistemas legados sem costura (*seams*):** se você herdou uma classe de três mil linhas acoplada a variáveis globais e chamadas diretas ao banco, tentar aplicar TDD puro ali sem antes isolar fronteiras com testes de caracterização vai só gerar frustração.

A regra de bolso é direta: quanto maior o risco de regra de negócio, cálculo financeiro, máquina de estados ou concorrência, maior o retorno do TDD. Quanto mais exploratório ou puramente visual for o trabalho, menor o sentido de travar tudo em `Red -> Green -> Refactor`.

## Na prática: o núcleo de domínio de vndmtrx/a-que-ponto-chegamos

Hora de sujar as mãos no nosso laboratório. Até o {% include post-ref.html ref_id="aidlc-05-cdd-contratos" text="capítulo anterior" %}, o repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos) tinha zero linhas de código de aplicação: só os artefatos de DDD, SDD, BDD e o contrato OpenAPI 3.1.0. Agora abrimos a pasta `backend/` com **Java 25**, **Spring Boot 4.2.1** e **Maven Wrapper (`./mvnw`)**, acompanhados de um `backend/compose.yaml` já preparado com PostgreSQL, RabbitMQ, Redis e Mailpit para as etapas futuras.

Só que aqui vem uma decisão deliberada de arquitetura e TDD: neste capítulo, **não escrevemos nenhum controller HTTP, nenhum repositório JPA e nenhuma integração com banco ou fila**. Começamos exclusivamente pelo núcleo de domínio puro (`io.github.vndmtrx.frota.domain`), sem uma única anotação do Spring ou do Hibernate nas classes de negócio.

Por quê? Porque se o núcleo do `LivroDeBordo` depende de zero infraestrutura para existir, conseguimos testar todas as invariantes fechadas nos capítulos de DDD e BDD em menos de duzentos milissegundos, sem precisar subir Docker, banco ou contexto web.

### Traduzindo invariantes em objetos de valor e agregado

Olhando para o nosso catálogo de regras do laboratório, seis invariantes precisavam virar código testado primeiro:

1. **`Hodometro`:** nunca aceita quilometragem negativa e sabe se comparar (`ehMenorQue`) para detectar divergência.
2. **`ValorMonetarioAuditoria`:** trabalha em centavos inteiros (`long`, nunca `double` para dinheiro) e embute a tolerância aritmética exata de `5` centavos (`R$ 0,05`).
3. **`CondutorHabilitado`:** verifica se a CNH está válida na data de referência (`!validadeCnh.isBefore(dataReferencia)`) e se o condutor está ativo.
4. **Regra da CNH vencida:** na `Saida` do pátio, bloqueia com código `CNH_EXPIRADA`. Se vencer *no meio da viagem*, não bloqueia a `Chegada`, mas grava o evento e emite `AlertaAuditoria` do tipo `CNH_VENCIDA_EM_TRANSITO`.
5. **Princípio não-bloqueante no pátio:** divergência de hodômetro, viagem anterior esquecida aberta (fechamento automático educativo) e discrepância aritmética no abastecimento (`> R$ 0,05`) **nunca travam o condutor**. O agregado salva o evento imutável e devolve os alertas de auditoria correspondentes.
6. **Idempotência de sincronização:** reenvio da mesma `Idempotency-Key` com o mesmo payload devolve o resultado original marcado como reaproveitado (sem duplicar no ledger); a mesma chave com payload diferente bloqueia com `IDEMPOTENCY_CONFLICT`.

Repare em um detalhe importante de design induzido pelo TDD: os métodos de `LivroDeBordo` (`registrarSaida`, `registrarChegada`, `registrarAbastecimento`) recebem o `Instant agora` por parâmetro, em vez de chamarem `Instant.now()` escondido lá dentro. Isso elimina o não-determinismo do relógio sem precisar de nenhum framework de mock mágico.

Abaixo está um recorte real do `ValorMonetarioAuditoria.java` que está no repositório:

```java
package io.github.vndmtrx.frota.domain;

public record ValorMonetarioAuditoria(long centavos) {

    public static final long TOLERANCIA_ARITMETICA_CENTAVOS = 5L;

    public ValorMonetarioAuditoria {
        if (centavos < 0) {
            throw new IllegalArgumentException("Valor monetário não pode ser negativo: " + centavos);
        }
    }

    public long diferencaAbsolutaCentavos(ValorMonetarioAuditoria outro) {
        return Math.abs(this.centavos - outro.centavos);
    }

    public boolean excedeTolerancia(ValorMonetarioAuditoria esperado) {
        return diferencaAbsolutaCentavos(esperado) > TOLERANCIA_ARITMETICA_CENTAVOS;
    }
}
```

E o teste correspondente em `ValorMonetarioAuditoriaTest.java`, usando `@ParameterizedTest` + `@CsvSource` para cravar as duas bordas da tolerância de cinco centavos (`10005` e `9995` aceitos; `10006` e `9994` sinalizados) sem repetir código:

```java
@ParameterizedTest(name = "informado={0} vs esperado={1} -> excede={2}, diff={3}")
@CsvSource({
    "10000, 10000, false, 0",
    "10005, 10000, false, 5",
    "9995,  10000, false, 5",
    "10006, 10000, true,  6",
    "9994,  10000, true,  6"
})
void deveRespeitarToleranciaExataDeCincoCentavos(
        long informado, long esperado, boolean excede, long diffEsperada) {
    ValorMonetarioAuditoria valorInformado = new ValorMonetarioAuditoria(informado);
    ValorMonetarioAuditoria valorEsperado = new ValorMonetarioAuditoria(esperado);

    assertThat(valorInformado.excedeTolerancia(valorEsperado)).isEqualTo(excede);
    assertThat(valorInformado.diferencaAbsolutaCentavos(valorEsperado)).isEqualTo(diffEsperada);
}
```

No agregado `LivroDeBordoTest.java`, cada invariante ganhou testes AAA atômicos em JUnit 6[^7] + AssertJ[^8] (o Spring Boot 4.2.1 já traz JUnit Platform 6 por padrão, totalmente compatível com o `pitest-junit5-plugin`), verificando os seis eventos do ledger, alertas internos de auditoria e códigos de erro tipados em `CodigoErroDominio`:

```java
@Test
void deveRespeitarFusoAmericaSaoPauloNaValidadeDaCnh() {
    // 2026-12-25T01:00:00Z = 2026-12-24 22:00 em America/Sao_Paulo -> CNH ainda válida!
    LivroDeBordo livro = novoLivroAtivo(10000);
    CondutorHabilitado condutor = new CondutorHabilitado(UUID.randomUUID(), "Noturno", HOJE, true);
    Instant vinteEDuasHorasBrasil = Instant.parse("2026-12-25T01:00:00Z");

    ResultadoRegistro resultado = livro.registrarSaida(
            "k1", AUTOR_ID, condutor, new Hodometro(10000), RESERVA, GPS, vinteEDuasHorasBrasil);

    assertThat(resultado.eventosGerados()).hasSize(1);
}
```

### Rodando a suíte e colocando o Pitest para trabalhar

Para que você possa reproduzir o ciclo Red -> Green na sua própria máquina mesmo depois de a série avançar, marcamos dois checkpoints no repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos): a tag `cap-06-tdd-red` (com a suíte de testes pronta contra stubs mínimos, falhando de propósito) e a tag `cap-06-tdd` (com o núcleo de domínio implementado e passando).

Se quiser ver o passo Red falhando primeiro, faça o checkout da tag e rode a suíte de domínio:

```bash
git checkout cap-06-tdd-red
cd backend
./mvnw test -Dtest="io.github.vndmtrx.frota.domain.*Test"
```

Na tag `cap-06-tdd-red` congelada no repositório, os quatro métodos principais do agregado (`registrarSaida`, `registrarChegada`, `registrarAbastecimento` e `registrarPedagio`) abrem com `throw new UnsupportedOperationException("RED: ainda nao implementado")` logo acima do corpo planejado, fazendo o compilador Java interromper o build logo na etapa de compilação (`4 errors: unreachable statement` em `LivroDeBordo.java`) antes mesmo de executar os 33 testes da suíte de domínio. Agora avance para o estado verde:

```bash
git checkout cap-06-tdd
./mvnw test -Dtest="io.github.vndmtrx.frota.domain.*Test"
```

Os 33 testes unitários do domínio passam a compilar e rodar em menos de um segundo (**0,73 segundo** na medição de referência, zero falhas, zero erros). Nenhuma porta aberta, nenhum contêiner subindo, feedback imediato.

Em seguida, configuramos o **Pitest** (`pitest-maven` 1.22.1 com `pitest-junit5-plugin` 1.2.3) diretamente no `backend/pom.xml`, apontando para `io.github.vndmtrx.frota.domain.*` com `mutationThreshold` de `80%`:

```xml
<plugin>
    <groupId>org.pitest</groupId>
    <artifactId>pitest-maven</artifactId>
    <version>1.22.1</version>
    <dependencies>
        <dependency>
            <groupId>org.pitest</groupId>
            <artifactId>pitest-junit5-plugin</artifactId>
            <version>1.2.3</version>
        </dependency>
    </dependencies>
    <configuration>
        <targetClasses>
            <param>io.github.vndmtrx.frota.domain.*</param>
        </targetClasses>
        <targetTests>
            <param>io.github.vndmtrx.frota.domain.*</param>
        </targetTests>
        <mutationThreshold>80</mutationThreshold>
        <outputFormats>
            <outputFormat>HTML</outputFormat>
            <outputFormat>XML</outputFormat>
        </outputFormats>
    </configuration>
</plugin>
```

Com o plugin no lugar, executamos:

```bash
./mvnw pitest:mutationCoverage
```

O relatório real que o Pitest devolveu em 13 segundos foi uma aula prática sobre tudo o que discutimos na primeira metade deste post:

```text
>> Line Coverage (for mutated classes only): 134/136 (99%)
>> Generated 49 mutations Killed 45 (92%)
>> Mutations with no coverage 2. Test strength 96%
```

Olhe para esses números com calma. A cobertura de linha bateu **99%**, e todos os mutantes de fronteira condicional (`ConditionalsBoundaryMutator`, 4 de 4), matemática (`MathMutator`, 3 de 3) e negação condicional (`NegateConditionalsMutator`, 21 de 21) foram mortos em 100%. Mesmo assim, o Pitest encontrou **2 mutantes sobreviventes** e **2 pontos sem cobertura**.

Quando abrimos o relatório XML (`target/pit-reports/mutations.xml`), o choque foi imediato: não eram detalhes irrelevantes. Os dois mutantes sobreviventes eram a remoção da chamada `exigirVeiculoAtivo()` dentro de `registrarChegada` e `registrarAbastecimento`, e os dois pontos sem cobertura eram o retorno de idempotência nessas mesmas duas operações. Em outras palavras: tínhamos testado veículo inativo e `Idempotency-Key` em `registrarSaida`, mas esquecemos de cobrar a mesma regra em chegada e abastecimento. A cobertura de linha de 99% nos teria deixado passar batido.

Com esse diagnóstico em mãos, e após aplicarmos também as correções da revisão dialética sobre o domínio completo (todos os seis eventos do ledger, `LeituraGps`, `ReferenciaReserva`, `ZoneId` operacional e aritmética inteira exata), rodamos o Pitest sobre o estado final da tag `cap-06-tdd`:

```text
>> Line Coverage (for mutated classes only): 190/190 (100%)
>> Generated 65 mutations Killed 64 (98%)
>> Mutations with no coverage 0. Test strength 98%
```

Sessenta e quatro de sessenta e cinco mutantes mortos em 16 segundos, com zero linhas sem cobertura. Agora sim a suíte do domínio tem força comprovada, não apenas uma barra verde de fachada.

### O que a IA decidiu sozinha e o escrutínio dialético corrigiu

Como esta é a primeira vez que escrevemos código de produção na série, vale abrir os bastidores com transparência. Na primeira passada de implementação assistida por IA, o código compilou e passou nos testes, mas uma rodada pesada de revisão crítica encontrou sete atalhos que o agente tomou por conta própria:

| Decisão da IA na 1ª passada | O que a revisão crítica pegou | Correção aplicada no `cap-06-tdd` |
| :--- | :--- | :--- |
| Omitiu `autorLancamentoId` dos eventos | Violou o Artigo 2 da Constituição (Autor vs. Condutor) | `autorLancamentoId` obrigatório em todos os comandos e eventos |
| Criou só 3 dos 6 eventos e pôs `hodometro()` na interface base | Faltaram pedágio, retificação e divergência; pedágio não tem hodômetro no OpenAPI | Removido `hodometro()` da interface base; implementados os 6 eventos |
| Usou `ZoneOffset.UTC` para validar data da CNH | No Brasil (UTC-3), bloqueia o condutor 3h antes da meia-noite | Injetado `ZoneId` operacional (`America/Sao_Paulo`) para a CNH |
| Retornou `CNH_EXPIRADA` para condutor desabilitado | Erro semântico quando a CNH estava válida | Separado `CONDUTOR_INATIVO` de `CNH_EXPIRADA` em `CodigoErroDominio` |
| Usou `/ 1000.0` (`double`) na fórmula de abastecimento | Contradisse o próprio post (*"nunca `double` para dinheiro"*) | Aritmética inteira exata com `Math.multiplyExact` |
| Omitiu `LeituraGps` e `ReferenciaReserva` e aceitou `idempotencyKey` em branco | Violou Artigo 5 e deixou brechas de validação | `sealed interface` para ambos + validação estrita de nulls e blanks |
| Empilhou vários *Acts* no mesmo `@Test` e não parametrizou bordas | Violou AAA e duplicou asserções | Testes AAA atômicos e `@ParameterizedTest` com `@CsvSource` |

Esse quadro resume melhor do que qualquer discurso por que IA sem engenharia de software vira roleta russa: o código anterior estava "verde", bonito e com 99% de cobertura, mas carregava sete desvios silenciosos contra a especificação.

## Fechando o ciclo antes da próxima camada

Com o núcleo de domínio do [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos) testado, verde e validado contra mutação, temos pela primeira vez código real rodando no repositório sem abrir mão da disciplina de engenharia. O contrato OpenAPI protege as bordas externas; a suíte unitária + Pitest protege a lógica interna contra qualquer regressão silenciosa que um agente (ou um humano cansado numa sexta-feira) tente introduzir.

Mas testes unitários determinísticos só respondem bem a perguntas determinísticas: "24006 menos 24000 é maior que 5?". Quando entramos no terreno da interface visual, da qualidade de respostas não determinísticas e da experiência real no navegador, o JUnit não basta. Nos próximos posts, vamos subir essa régua para avaliações automatizadas e regressão visual antes de conectar todas as peças da aplicação.

## Referências

[^1]: **Test-Driven Development: By Example** {*Kent Beck / Addison-Wesley*} ([Link](https://www.informit.com/store/test-driven-development-by-example-9780321146533))
[^2]: **Mocks Aren't Stubs** {*Martin Fowler*} ([Link](https://martinfowler.com/articles/mocksArentStubs.html))
[^3]: **Unit Testing Principles, Practices, and Patterns** {*Vladimir Khorikov / Manning*} ([Link](https://www.manning.com/books/unit-testing))
[^4]: **Growing Object-Oriented Software, Guided by Tests** {*Steve Freeman & Nat Pryce*} ([Link](https://growing-object-oriented-software.com/))
[^5]: **xUnit Test Patterns: Refactoring Test Code** {*Gerard Meszaros*} ([Link](http://xunitpatterns.com/))
[^6]: **PIT Mutation Testing** {*Pitest Official Documentation*} ([Link](https://pitest.org/))
[^7]: **JUnit User Guide** {*JUnit Team*} ([Link](https://docs.junit.org/current/user-guide/))
[^8]: **AssertJ - Fluent assertions for Java** {*AssertJ Documentation*} ([Link](https://assertj.github.io/doc/))
[^9]: **The Practical Test Pyramid** {*Ham Vocke / Martin Fowler*} ([Link](https://martinfowler.com/articles/practical-test-pyramid.html))
[^10]: **Refactoring: Improving the Design of Existing Code** {*Martin Fowler, Addison-Wesley*} ([Link](https://martinfowler.com/books/refactoring.html))
[^11]: **JEP 395: Records** {*OpenJDK*} ([Link](https://openjdk.org/jeps/395))
[^12]: **JEP 409: Sealed Classes** {*OpenJDK*} ([Link](https://openjdk.org/jeps/409))
[^13]: **Guide to the Software Engineering Body of Knowledge (SWEBOK v4.0)** {*IEEE Computer Society, 2024*} ([Link](https://www.computer.org/education/bodies-of-knowledge/software-engineering))
[^14]: **Accelerate: The Science of Lean Software and DevOps** {*Nicole Forsgren, Jez Humble & Gene Kim, IT Revolution*} ([Link](https://itrevolution.com/product/accelerate/))
