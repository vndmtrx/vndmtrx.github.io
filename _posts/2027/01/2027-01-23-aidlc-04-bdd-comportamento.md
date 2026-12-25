---
layout: post
title: "BDD na prática: comportamento verificável antes do primeiro teste"
subtitle: "Como Three Amigos, Example Mapping e Gherkin declarativo fecham o vão entre a especificação e o código na era dos agentes de IA"
author:
  - "Eduardo N. S. R."
date: 2027-01-23 09:00:00 GMT-3
ref_id: aidlc-04-bdd-comportamento
permalink: /tutoriais/ciclo-de-vida-ia/04-bdd-comportamento/
category: Tutoriais
series: Ciclo de Vida de Software na Era da IA
tags: [BDD, Gherkin, Engenharia de Software, IA, SDLC]
cite: true
mermaid: true
published: true
---

Você escreve uma especificação limpa, separa o domínio em fronteiras bem pensadas e, três semanas depois, descobre que o sistema entregue faz a coisa errada direitinho. Quase nunca é falta de braço técnico. O buraco mora no espaço entre uma frase de requisito escrita em prosa e o que o sistema faz de verdade quando alguém aperta um botão fora da ordem esperada.

> [!NOTE] Nota da Série
> Este é o **Capítulo 04** da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Inception (Concepção). Os cenários em Gherkin usados como laboratório neste post vivem na pasta `docs/bdd/` (tag `cap-04-bdd`) do projeto [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

Nos capítulos anteriores, percorremos a evolução histórica dos ciclos de vida até o AI-DLC em {% include post-ref.html ref_id="aidlc-01-dlcs-ao-ai-dlc" text="Do Cascata ao AI-DLC" %}, modelamos a linguagem e as fronteiras de negócio em {% include post-ref.html ref_id="aidlc-02-ddd-dominio" text="DDD na prática" %} e transformamos decisões em especificação viva e plano técnico em {% include post-ref.html ref_id="aidlc-03-sdd-especificacao" text="SDD na prática" %}. Até aqui, sabemos o que o sistema precisa fazer e por quê. Falta encerrar a fase de **Inception** (Concepção) respondendo a uma pergunta bem prática: diante de um caso de borda real, como a gente prova que o sistema se comportou do jeito que combinamos antes de entrar na construção?

É nesse ponto que entra o **BDD (*Behavior-Driven Development*)**. Poucas disciplinas de engenharia de software foram tão mal interpretadas na última década quanto essa prática. Muita equipe ainda acha que BDD é "escrever testes de clique no navegador usando Cucumber com palavras em português" (o que costuma gerar uma suíte lenta, quebradiça e odiada por todo mundo no time). Quando você tira essa caricatura da frente e olha para o que o BDD realmente é, descobre uma das ferramentas mais úteis que existem para trabalhar com agentes de IA sem cair no desenvolvimento vislumbrado.

{% include toc.html %}

## Por que o BDD nasceu e por que tanta gente o usa errado

Em 2006, Dan North publicou o artigo *Introducing BDD*[^1] tentando resolver um problema pedagógico que ele encontrava toda vez que ensinava TDD (*Test-Driven Development*) para equipes de desenvolvimento. As pessoas travavam nas mesmas perguntas básicas: por onde eu começo a testar, o que devo testar, o que posso deixar de fora e, acima de tudo, que nome eu dou para esse teste? Essa busca por uma linguagem comum de comportamento acabou consolidada na indústria como um pilar das práticas ágeis de qualidade[^11].

A sacada de North foi direta.

Ele percebeu que a palavra "teste" induzia os desenvolvedores a pensar em verificação de implementação interna (métodos, classes, getters, setters), quando o que importa para quem paga a conta é o **comportamento observável** do sistema. Quando você troca a pergunta "qual teste eu escrevo para a classe `PedidoService`?" pela pergunta "qual comportamento o sistema deve exibir quando um cliente tenta aplicar um cupom expirado?", a conversa deixa de ser sobre código interno e passa a ser sobre o problema real.

Essa mudança de foco tem parentesco direto com o que Gojko Adzic consolidou poucos anos depois sob o nome de *Specification by Example*[^2] (e que Martin Fowler também documentou como uma das formas mais eficazes de alinhar requisitos e validação[^3]). A ideia central nos dois movimentos é a mesma: humanos são péssimos em detectar contradições em regras abstratas, mas são excelentes em apontar absurdos quando você coloca um exemplo concreto na mesa.

Pense em um requisito inocente de um sistema de reservas de salas de reunião: *"Usuários podem cancelar reservas com antecedência sem penalidade"*. Todo mundo lê essa frase na reunião de planejamento e balança a cabeça concordando. Só que "com antecedência" significa 24 horas para o gerente, 15 minutos para o funcionário que está correndo pelo corredor e "qualquer segundo antes do horário de início" para o desenvolvedor que vai programar o `if`. Pior: se você jogar essa frase para um agente de IA gerar código, ele vai escolher um valor arbitrário (quase sempre 24 horas, porque aparece muito em tutoriais na internet), escrever testes que validam o próprio chute e te entregar tudo verde no terminal. Na engenharia de software clássica, o SWEBOK v4.0 (*Software Engineering Body of Knowledge*)[^12] já alertava há décadas que validação de requisitos exige critérios verificáveis e livres de ambiguidade; com agentes autônomos, ignorar isso só acelera o erro.

Agora troque a frase abstrata por três exemplos concretos:

1. Reserva marcada para 14h00, cancelamento pedido às 13h30 -> cancelado sem penalidade.
2. Reserva marcada para 14h00, cancelamento pedido às 13h55 -> cancelado com registro de cancelamento tardio.
3. Reserva marcada para 14h00, cancelamento pedido às 14h05 -> rejeitado porque o horário já começou.

Repare no efeito. Antes mesmo de abrir o editor de código, o espaço para chute sumiu. Ninguém precisou adivinhar o que "antecedência" significava.

Então por que tanta gente odeia BDD hoje em dia? Porque a indústria cometeu o clássico pecado de confundir a **disciplina** com a **ferramenta**[^4]. Equipes pularam completamente a etapa de conversa e descoberta de exemplos, escreveram o código do jeito que acharam melhor e, no final da sprint, mandaram o time de QA traduzir cliques de Selenium ou Playwright para arquivos `.feature` cheios de `Quando eu clico no botão "#btn-submit-form"`. Isso gera o pior dos dois mundos: você paga todo o custo de manter uma camada extra de texto e expressões regulares sem ganhar nenhum benefício de clareza de domínio.

## Os três pilares do BDD na prática

A documentação oficial do Cucumber organiza o BDD em um ciclo de três práticas encadeadas: **Descoberta (*Discovery*)**, **Formulação (*Formulation*)** e **Automação (*Automation*)**[^4]. Muita equipe tenta começar pela terceira e se pergunta por que o barco afundou.

```mermaid
flowchart TB
    A["1. Descoberta\nThree Amigos +\nExample Mapping"] --> B["2. Formulação\nCenários Gherkin\ndeclarativos"]
    B --> C["3. Automação\nStep Definitions +\nDocumentação Viva"]
    C --> D["Feedback contínuo\nRegras validadas\na cada build"]
    D -. "Nova regra ou\ncaso de borda" .-> A
```

O diagrama acima resume o fluxo que sustenta o BDD de verdade. A automação é apenas a consequência final de uma conversa bem feita. Vamos destrinchar os dois primeiros estágios com calma, porque é neles que a maioria dos erros de interpretação de regra morre antes de virar código em produção.

### Three Amigos: três visões diferentes sobre o mesmo problema

O termo **Three Amigos** (*Três Amigos*) descreve uma reunião curta e focada, geralmente de 20 a 30 minutos antes de uma funcionalidade entrar em desenvolvimento, reunindo três perspectivas complementares[^5]:

- **Negócio / Produto (o "o quê" e o "por quê"):** conhece o problema real, as exceções operacionais do dia a dia e o impacto de cada decisão no usuário final.
- **Desenvolvimento (o "como"):** enxerga restrições técnicas, concorrência, idempotência, custo de manutenção e casos de borda que o negócio nem sabia que existiam.
- **Qualidade / Auditoria (o "e se..."):** tem o olhar treinado para quebrar suposições otimistas, perguntar o que acontece quando a rede cai, quando dois usuários apertam o botão no mesmo segundo ou quando alguém digita um valor absurdo.

Não precisa ter três cargos formais separados em uma empresa gigante para aplicar *Three Amigos*. Em um time pequeno ou até em um projeto solo com um agente de IA, você usa as três lentes de forma deliberada: primeiro olha como dono do problema, depois como arquiteto e por fim como auditor cético tentando furar a regra. O segredo é nunca deixar apenas a lente do "caminho feliz" comandar a especificação.

### Example Mapping: mapeando regras, exemplos e dúvidas em 25 minutos

Dentro da conversa dos *Three Amigos*, uma técnica criada por Matt Wynne chamada **Example Mapping**[^6] evita que a reunião vire um debate filosófico sem fim. Originalmente feita com cartões coloridos em uma mesa (ou em um quadro simples de texto), ela separa a conversa em quatro tipos de informação:

- **Cartão amarelo (História / Funcionalidade):** o recorte específico que está sendo discutido naquele momento.
- **Cartões azuis (Regras de negócio):** cada critério de aceite conhecido.
- **Cartões verdes (Exemplos concretos):** ilustrações numéricas e situacionais debaixo de cada regra, mostrando tanto o caminho normal quanto as exceções.
- **Cartões vermelhos (Dúvidas em aberto):** tudo aquilo que ninguém na sala sabe responder com certeza naquele instante.

O sinal de alerta visual é imediato. Se uma história acumulou oito cartões azuis de regras, ela está grande demais e precisa ser fatiada. Se uma regra azul acumulou seis cartões verdes de exemplos contraditórios, a regra está mal formulada. E se a mesa ficou cheia de cartões vermelhos de dúvidas, você acabou de economizar dias de retrabalho: essa história **não está pronta** para ir para o código (nem para um agente de IA).

## Gherkin sem dor: declarativo versus imperativo

Depois que a conversa de *Descoberta* fechou as regras e eliminou os cartões vermelhos, entramos na **Formulação**: registrar os exemplos em uma sintaxe estruturada que humanos leem sem esforço e máquinas conseguem executar. A sintaxe padrão do ecossistema BDD é o **Gherkin**[^7].

O Gherkin tem meia dúzia de palavras-chave (`Funcionalidade`, `Contexto`, `Cenário`, `Esquema do Cenário`, `Exemplos`, e o trio `Dado`, `Quando`, `Então`, além de `E` / `Mas` para encadear passos). Em inglês, o trio clássico é `Given / When / Then`[^8], cuja estrutura mapeia diretamente o padrão *Arrange / Act / Assert* que já conhecemos de testes automatizados:

- **`Dado` (*Given*):** estabelece o estado inicial do mundo antes da ação acontecer.
- **`Quando` (*When*):** descreve o único evento ou ação de negócio que dispara o comportamento.
- **`Então` (*Then*):** verifica o resultado observável no domínio ou na resposta do sistema.

Parece trivial até você ver o jeito errado que domina metade dos repositórios corporativos. Compare os dois cenários abaixo para a mesma regra de um sistema genérico de aprovação de reembolso de despesas.

Primeiro, o **antipadrão imperativo** (acoplado à interface gráfica):

```gherkin
# RUIM: cenário imperativo acoplado à UI
Cenário: Reprovar reembolso acima do teto sem comprovante
  Dado que eu abro o navegador na URL "/login"
  E eu preencho o campo "#email" com "joao@empresa.com"
  E eu preencho o campo "#senha" com "123456"
  E eu clico no botão "Entrar"
  E eu clico no menu "Despesas" e depois em "Novo Reembolso"
  Quando eu preencho o campo "#valor" com "450.00"
  E eu deixo o campo "#anexo-recibo" vazio
  E eu clico no botão "#btn-enviar"
  Então eu devo ver um toast vermelho com a classe ".alert-danger"
  E o texto do toast deve conter "Anexe o comprovante"
```

Olhe o desastre que isso é. Se o designer trocar o toast vermelho por uma mensagem inline abaixo do campo, ou mudar o ID do botão de `#btn-enviar` para `#submit-expense`, o cenário quebra mesmo com a regra de negócio 100% intacta. Pior: ninguém consegue ler esse bloco em cinco segundos e entender qual é o teto de valor que exige comprovante.

Agora veja o mesmo comportamento escrito no **estilo declarativo** (focado em intenção e linguagem ubíqua):

```gherkin
# BOM: cenário declarativo focado no comportamento do domínio
Cenário: Exigir comprovante para reembolso acima do teto de R$ 200,00
  Dado que o teto para reembolso sem comprovante é R$ 200,00
  E que o colaborador "João" está autenticado
  Quando "João" solicita um reembolso de R$ 450,00 sem anexar comprovante
  Então a solicitação é rejeitada por ausência de comprovante obrigatório
```

A diferença é da água para o vinho. O cenário declarativo sobrevive a reescritas completas de frontend, roda em milissegundos se você quiser conectá-lo direto na camada de aplicação (sem precisar subir um navegador para testar aritmética de reembolso) e serve como **Documentação Viva (*Living Documentation*)** real. Se um desenvolvedor novo ou um agente de IA abrir esse arquivo daqui a seis meses, ele entende a regra de negócio na primeira leitura.

### Esquema do Cenário para regras tabulares

Quando uma mesma regra varia apenas nos valores de entrada e no resultado esperado (limites de faixa, cálculos com tolerância de arredondamento, tabelas de permissão), escrever cinco cenários quase idênticos polui a leitura. Para isso existe o `Esquema do Cenário` (`Scenario Outline`) com a tabela `Exemplos` (`Examples`):

```gherkin
Esquema do Cenário: Aplicação de taxa de cancelamento conforme antecedência
  Dado que existe uma reserva confirmada para "14:00"
  Quando o usuário solicita o cancelamento às "<horario_pedido>"
  Então o resultado do cancelamento deve ser "<resultado>"

  Exemplos:
    | horario_pedido | resultado                          |
    | 13:30          | cancelado sem penalidade           |
    | 13:55          | cancelado com registro tardio      |
    | 14:05          | rejeitado por horário já iniciado  |
```

Com uma única tabela, você documenta o caminho feliz, o limite da fronteira e o caso de rejeição. Sem repetição burocrática, sem ambiguidade.

> [!TIP] Mas Dudu, eu preciso mesmo instalar o Cucumber para fazer BDD?
> Calma, respira. Você não precisa casar com o Cucumber para praticar BDD. Se o seu time tem gente de negócio, auditoria ou QA lendo e revisando os cenários, o Gherkin com Cucumber (ou Reqnroll, Behave, Godog) se justifica fácil. Mas se for um time pequeno só de devs que já fechou os exemplos no *Example Mapping*, nada impede de escrever esses mesmos cenários `Dado / Quando / Então` como documentação no repositório e traduzi-los direto para métodos bem nomeados no JUnit ou Vitest. A disciplina está na conversa e nos exemplos verificáveis, não na dependência do `pom.xml`.

## Documentação Viva e a pirâmide de testes

Um erro frequente de quem descobre o BDD é achar que todo arquivo `.feature` precisa rodar de ponta a ponta contra o navegador real, banco real, fila real e servidor SMTP real. Se você fizer isso com 120 cenários, sua suíte vai levar 25 minutos para rodar, vai falhar aleatoriamente por causa de *timeout* de animação CSS e o time inteiro vai começar a ignorar o CI.

A solução clássica, bem documentada tanto no *The Cucumber Book*[^9] quanto na discussão da Pirâmide de Testes de Martin Fowler[^10], é separar **o que** o cenário descreve de **como** a camada de *step definitions* o executa. Um cenário declarativo bem escrito pode ser executado em três níveis distintos, dependendo do risco que ele cobre:

1. **Na camada de domínio / aplicação (rápido e determinístico):** a maior parte das regras de negócio (cálculos, transições de estado, invariantes de agregado, permissões) roda em milissegundos, direto contra os casos de uso, usando repositórios em memória ou bancos isolados.
2. **Na camada de API / contrato HTTP:** cenários que envolvem autenticação, cabeçalhos de idempotência, códigos de status e serialização rodam contra a API sem precisar de navegador.
3. **De ponta a ponta (E2E) com navegador:** apenas uma fatia enxuta de jornadas críticas de usuário justifica o custo de subir um navegador real.

Essa disciplina mantém o feedback rápido e garante que a documentação viva continue realmente viva. Documentação em wiki ou Confluence morre na semana seguinte ao deploy porque ninguém lembra de atualizar quando a regra muda. Um arquivo `.feature` ligado à suíte de testes não consegue mentir por muito tempo: se o código divergir do comportamento descrito, o build quebra e obriga você a escolher qual dos dois está errado.

## Por que o BDD virou peça-chave na era dos agentes de IA

Se o BDD já ajudava times humanos a pararem de brigar sobre o que "estava combinado", trabalhando com agentes de IA ele virou o freio de mão que impede o modelo de inventar regra de negócio por conta própria.

No capítulo anterior, vimos que o SDD (*Spec-Driven Development*) organiza o projeto em artefatos claros (`constitution.md`, `spec.md`, `plan.md`, `tasks.md`). O problema é que a linguagem natural de uma especificação ainda carrega graus de liberdade. Quando você pede para um agente implementar um requisito como *"o sistema deve bloquear cancelamentos tardios sem prejudicar reservas recorrentes"*, um modelo de linguagem precisa preencher dezenas de microdecisões: qual é o minuto exato que define "tardio"? A regra vale só para a ocorrência do dia ou derruba a série inteira? O usuário recebe aviso ou erro seco? Se um administrador cancelar depois do prazo, a trava também se aplica?

No desenvolvimento vislumbrado, o agente preenche todos esses espaços em branco sozinho, sem te avisar, e ainda escreve testes unitários que confirmam as próprias suposições. O código compila, os testes passam, o PR parece bonito e o bug de regra de negócio só aparece em produção.

Quando você coloca arquivos `.feature` no repositório **antes** de pedir código ao agente, o comportamento do modelo muda na hora. Primeiro, o espaço de ambiguidade encolhe porque os cenários Gherkin funcionam como exemplos *few-shot* formais: o agente não precisa adivinhar o que fazer na borda quando ela está escrita em `Dado / Quando / Então`. Segundo, você ganha um oráculo independente de aceite. Como os cenários foram fechados na conversa de *Three Amigos* com o humano, o agente não pode "alterar a régua para fazer o teste passar". Por fim, a revisão humana volta a escalar: revisar 800 linhas de código gerado por IA cansa e deixa passar sutilezas, enquanto 40 linhas de Gherkin declarativo em português expõem em dois minutos qualquer regra que o modelo entendeu errado.

Só não caia na inocência de achar que o `.feature` sozinho blinda o projeto contra malandragem probabilística. Se você deixar o agente livre para escrever os *step definitions* sem supervisão, ele pode manter o `.feature` intacto e enfiar um *mock* que sempre retorna sucesso ou uma asserção vazia só para pintar o terminal de verde. A regra de higiene aqui é seca: o cenário precisa falhar primeiro pelo motivo certo antes da implementação, e os *step definitions* nunca podem simular a regra de domínio que dizem estar testando.

```mermaid
flowchart TB
    S["SDD (spec.md)\nO que o sistema faz\ne quais seus limites"] --> B["BDD (docs/bdd/*.feature)\nExemplos concretos de\ncomportamento verificável"]
    B --> I["Agente de IA + Código\nImplementação guiada\npor cenários fechados"]
    B -. "Oráculo de aceite\n(não alterável pelo agente)" .-> V["Verificação automatizada\nComportamento provado"]
    I --> V
```

Repare no papel do BDD nessa cadeia: ele é a ponte exata entre a intenção humana (SDD) e a execução determinística que veremos nos próximos posts. Sem essa ponte, a especificação fica abstrata demais e os testes de unidade ficam perto demais da implementação. E isso também responde à dúvida clássica de quem olha para os dois diretórios e acha que está duplicando papelada: o `spec.md` delimita o escopo, os perfis e os requisitos gerais do produto; os arquivos `.feature` descem ao nível de exemplos concretos de entrada e saída apenas onde existem regras de negócio com casos de borda. Um não substitui o outro, nem repete o mesmo texto.

## Quando NÃO usar BDD

Nenhuma disciplina de engenharia serve para tudo, e defender BDD como solução universal seria cair no mesmo dogmatismo que criticamos desde o primeiro capítulo. Um cadastro burocrático de categorias com nome e descrição, sem transição de estado nem cálculo de borda, não ganha nada com Gherkin; um teste de integração direto na API resolve o problema com um décimo do ruído. O mesmo vale para algoritmos matemáticos ou de baixo nível (parsers binários, compressão, ordenação), que se beneficiam muito mais de testes unitários parametrizados e *property-based testing* do que de prosa em `Dado / Quando / Então`.

Também não faz sentido escrever documentação viva para protótipos descartáveis de descoberta visual que podem ir para o lixo na sexta-feira. E existe um sinal vermelho definitivo: se o time escreve os `.feature` depois do código pronto apenas para cumprir meta de cobertura ou agradar auditoria, pare. Você está pagando o imposto do BDD sem receber o retorno.

A regra de bolso que eu uso é simples: use BDD onde existe regra de negócio com casos de borda, múltiplos perfis de usuário ou impacto operacional se alguém interpretar errado. Onde a lógica é trivial, mantenha simples.

## Aplicando BDD no laboratório a-que-ponto-chegamos

Com a disciplina na mesa, vamos olhar o que ela produziu no nosso projeto parceiro, o [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos). Até o final do capítulo anterior, já tínhamos a modelagem de domínio em `docs/ddd/` e a especificação viva mais o plano técnico em `docs/sdd/`. Ainda não escrevemos uma única linha de código de aplicação, e continuaremos assim neste capítulo: o objetivo agora é fechar o comportamento verificável em `docs/bdd/*.feature`.

Para mostrar como a etapa de **Descoberta (*Three Amigos*)** funciona de verdade, fizemos uma rodada direta de perguntas sobre os buracos que o `spec.md` ainda deixava em aberto. Olhe quantas decisões críticas de negócio só apareceram quando colocamos casos de borda concretos na mesa:

1. **Chegada sem viagem aberta:** e se o condutor esqueceu de lançar a saída (ou a viagem dele já foi auto-fechada porque outro colega pegou o carro) e agora ele tenta registrar uma chegada? Decisão fechada: o sistema **bloqueia a chegada**, informa que não há viagem aberta (sem vazar quem pegou o carro depois) e orienta acionar o Setor de Gestão da Frota para eventual registro retroativo.
2. **Condutor com CNH vencida no cadastro:** o requisito `RF-10` da especificação (`docs/sdd/spec.md`) guarda a validade da habilitação. Se a CNH consta vencida no relógio do servidor no momento de sair do pátio, o carro pode sair? De jeito nenhum. Decisão fechada: **bloquear a saída**, avisar que a CNH está expirada e **desabilitar automaticamente o condutor** até a adequação do documento junto ao Setor de Gestão da Frota. A única exceção é se a CNH vencer *durante* uma viagem já em andamento: nesse caso, a chegada em trânsito não é travada, mas o sistema dispara alerta para a gestão e desabilita o condutor para qualquer nova saída.
3. **Conferência aritmética no abastecimento:** bombas de combustível arredondam centavos entre litros, preço por litro e valor total (e às vezes a própria bomba tem problema de aferição). Decisão fechada: permitir cadastrar os três valores exatamente como aparecem na bomba, aplicando conferência matemática (`litros * precoPorLitro` contra `valorTotal`) com tolerância de R$ 0,05. Se passar disso, a Tela de Confirmação exibe um aviso para o condutor revisar, mas nunca bloqueia: se ele confirmar mantendo a diferença, o lançamento é gravado e o sistema dispara uma notificação de auditoria para o Setor de Gestão da Frota.
4. **Retificação em cadeia e recálculo do hodômetro vigente:** quando o Setor de Gestão da Frota emite um `EventoRetificado` corrigindo um hodômetro digitado errado (por exemplo, `150000` para `15000`), a divergência vinculada passa a resolvida e o valor retificado vira o hodômetro efetivo para os cálculos futuros. E se a própria gestão errar na retificação? Pode emitir um novo `EventoRetificado` apontando para o mesmo evento original, preservando toda a trilha imutável.
5. **Conflito de chave de idempotência com conteúdo diferente:** reenviar a mesma `Idempotency-Key` com os mesmos dados devolve o evento original sem duplicar. Mas se a mesma chave chegar com um hodômetro diferente (bug de cliente ou tentativa de manipulação), o sistema **rejeita com conflito** sem sobrescrever o evento original.

Repare que nenhuma dessas cinco regras estava óbvia apenas lendo o resumo de alto nível do projeto. Sem uma sessão de *Three Amigos*, um agente de IA teria chutado pelo menos três delas ao contrário (por exemplo, deixando um condutor de CNH vencida sair do pátio sem desabilitá-lo, ou sobrescrevendo o registro original na retificação).

### Estrutura dos cenários em docs/bdd

Organizamos os comportamentos do `a-que-ponto-chegamos` em quatro arquivos `.feature` declarativos dentro de `docs/bdd/` (16 blocos Gherkin no total: 15 blocos `Cenário` e 1 `Esquema do Cenário` com 3 `Exemplos`, somando 18 casos executáveis no Cucumber), todos usando `# language: pt` e estritamente fiéis à Linguagem Ubíqua definida no DDD:

- `docs/bdd/ciclo-viagem-e-auto-fechamento.feature`
- `docs/bdd/divergencia-hodometro-e-retificacao.feature`
- `docs/bdd/abastecimento-e-pedagio.feature`
- `docs/bdd/resiliencia-telemetria-e-acesso.feature`

Vamos olhar dois trechos reais desses arquivos para ver a escrita declarativa em ação. Primeiro, os cenários de auto-fechamento educativo e CNH vencida em `ciclo-viagem-e-auto-fechamento.feature`:

```gherkin
# language: pt
Funcionalidade: Ciclo de viagem e auto-fechamento educativo no livro de bordo
  Como servidor autenticado utilizando um veículo compartilhado
  Quero registrar saídas e chegadas de forma rápida e sem travar o próximo condutor
  Para manter o histórico de movimentação confiável sem depender de pranchetas de papel

  Cenário: Auto-fechamento educativo ao registrar saída sobre viagem ainda aberta
    Dado que o veículo "ABC-1D23" possui uma viagem em andamento iniciada por "João Pereira" com hodômetro 42100 km
    Quando a condutora "Maria Silva" registra uma nova saída com origem "Garagem Central", destino "Sede Administrativa", modo "RESERVA_EXTERNA", referência "RES-2026-041" e hodômetro 42240 km
    Então o livro de bordo grava primeiro uma "ChegadaRegistrada" com origem "AUTOMATICA_POR_NOVA_SAIDA" e hodômetro 42240 km
    E grava em seguida a nova "SaidaRegistrada" para "Maria Silva" com hodômetro 42240 km na mesma operação atômica
    E uma notificação educativa assíncrona é enfileirada para "João Pereira"
    E "Maria Silva" não recebe alertas nem detalhes sobre o esquecimento de "João Pereira"

  Cenário: Bloquear saída e desabilitar condutor com CNH vencida no pátio
    Dado que o condutor "Roberto Lima" está ativo no cadastro com habilitação vencida em "2026-11-30"
    E que a data atual do servidor é "2026-12-23"
    E que o veículo "ABC-1D23" não possui viagem em andamento
    Quando "Roberto Lima" tenta registrar uma saída com origem "Garagem Central", destino "Almoxarifado", modo "USO_SETORIAL" e hodômetro 42250 km
    Então o sistema bloqueia a saída informando que a CNH consta como expirada no cadastro
    E o cadastro do condutor "Roberto Lima" é desabilitado automaticamente até a adequação do documento junto ao Setor de Gestão da Frota
    E nenhum evento de "SaidaRegistrada" é gravado no livro de bordo
```

Note o que **não** aparece em nenhum lugar desses cenários: não há menção a Spring Boot, PostgreSQL, Redis, Vue, botões HTML ou status HTTP 201. Eles descrevem estritamente o comportamento do domínio `LivroDeBordo`.

Agora veja como o `Esquema do Cenário` resolve a conferência aritmética da bomba em `abastecimento-e-pedagio.feature`:

```gherkin
  Esquema do Cenário: Conferência aritmética dos valores da bomba no abastecimento
    Quando "Carlos Souza" confirma um abastecimento com hodômetro 60450 km, <litros> litros, preço por litro <preco_litro> e valor total <valor_total>
    Então o sistema deve produzir o resultado "<resultado>"

    Exemplos:
      | litros | preco_litro | valor_total | resultado                                                               |
      | 40.00  | 5.89        | 235.60      | AbastecimentoRegistrado aceito sem alerta                               |
      | 33.33  | 6.00        | 200.00      | AbastecimentoRegistrado aceito dentro da tolerância                     |
      | 40.00  | 5.89        | 350.00      | AbastecimentoRegistrado aceito com notificação de auditoria para gestão |
```

Com três linhas na tabela de exemplos, fechamos o caso exato, o arredondamento real de bomba (33,33 litros a R$ 6,00 = R$ 199,98 contra R$ 200,00 no cupom, diferença de R$ 0,02 dentro da tolerância) e a divergência acima de R$ 0,05 que aceita o registro e dispara notificação de auditoria para a gestão. Qualquer desenvolvedor humano ou agente de IA que implementar essa regra agora tem um critério verificável para ligar na suíte de testes (desde, claro, que os *step definitions* não sejam escritos para burlar o próprio cenário).

Os quatro arquivos completos já estão versionados na tag `cap-04-bdd` do repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos)[^13], na pasta `docs/bdd/`, mantendo a pureza desta etapa: domínio fechado, especificação viva fechada e comportamento verificável fechado, ainda antes do primeiro commit de código de produção.

## Fechamento

O BDD não existe para transformar testes em redações literárias nem para forçar equipes a manter automação frágil de interface. Ele existe para forçar a conversa difícil antes da hora cara: tirar as suposições escondidas da cabeça de cada envolvido, testá-las contra exemplos concretos de borda e registrar o combinado em um formato que tanto o humano quanto a máquina conseguem auditar.

Na era dos agentes de IA, onde gerar código ficou barato e gerar o código errado em cinco segundos ficou ainda mais barato, ter cenários declarativos em Gherkin no repositório muda o papel do engenheiro. Você deixa de revisar se o modelo acertou a sintaxe e passa a garantir que ele obedeceu ao comportamento combinado. Com a tag `cap-04-bdd` encerramos a fase de **Inception** (Concepção) e cruzamos a transição (*gate*) para a fase de **Construction** (Construção): nos próximos posts, vamos usar esses cenários como régua para fechar as próximas camadas de engenharia até colocar o sistema inteiro de pé.

## Referências

[^1]: **Introducing BDD** {*Dan North*} ([Link](https://dannorth.net/blog/introducing-bdd/))
[^2]: **Specification by Example: How Successful Teams Deliver the Right Software** {*Gojko Adzic, Manning*} ([Link](https://www.manning.com/books/specification-by-example))
[^3]: **SpecificationByExample** {*Martin Fowler*} ([Link](https://martinfowler.com/bliki/SpecificationByExample.html))
[^4]: **BDD Introduction** {*Cucumber Documentation*} ([Link](https://cucumber.io/docs/bdd/))
[^5]: **Three Amigos** {*Agile Alliance Glossary*} ([Link](https://www.agilealliance.org/glossary/three-amigos/))
[^6]: **Introducing Example Mapping** {*Matt Wynne, Cucumber Blog*} ([Link](https://cucumber.io/blog/bdd/example-mapping-introduction/))
[^7]: **Gherkin Reference** {*Cucumber Documentation*} ([Link](https://cucumber.io/docs/gherkin/reference/))
[^8]: **GivenWhenThen** {*Martin Fowler*} ([Link](https://martinfowler.com/bliki/GivenWhenThen.html))
[^9]: **The Cucumber Book, Second Edition** {*Matt Wynne, Aslak Hellesøy, Steve Tooke, Pragmatic Bookshelf*} ([Link](https://pragprog.com/titles/hwcuc2/the-cucumber-book-second-edition/))
[^10]: **TestPyramid** {*Martin Fowler*} ([Link](https://martinfowler.com/bliki/TestPyramid.html))
[^11]: **Behavior Driven Development (BDD)** {*Agile Alliance Glossary*} ([Link](https://www.agilealliance.org/glossary/bdd/))
[^12]: **Guide to the Software Engineering Body of Knowledge (SWEBOK v4.0)** {*IEEE Computer Society*} ([Link](https://www.computer.org/education/bodies-of-knowledge/software-engineering))
[^13]: **Repositório a-que-ponto-chegamos** {*GitHub vndmtrx/a-que-ponto-chegamos*} ([Link](https://github.com/vndmtrx/a-que-ponto-chegamos))
