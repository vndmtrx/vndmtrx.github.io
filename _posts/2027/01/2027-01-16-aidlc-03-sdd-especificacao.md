---
layout: post
title: "SDD na prática: especificação viva antes do primeiro commit de código"
subtitle: "O que é Spec-Driven Development, como escrever especificações que agentes de IA obedecem sem cair no Cascata 2.0 e como aplicamos isso no laboratório"
date: 2027-01-16 09:00:00 GMT-3
author:
  - "Eduardo N. S. R."
category: Tutoriais
permalink: /tutoriais/ciclo-de-vida-ia/03-sdd-especificacao/
tags: [SDD, Spec Kit, AI-DLC, Engenharia de Software, Arquitetura]
series: Ciclo de Vida de Software na Era da IA
ref_id: aidlc-03-sdd-especificacao
mermaid: true
cite: true
published: true
---

Entregue a um mestre de obras um guardanapo rabiscado dizendo "levanta uma casa de três quartos com cozinha integrada" e volte duas semanas depois. As paredes vão estar de pé, o cimento vai estar seco e a porta do banheiro vai acabar abrindo batendo no vaso sanitário. No desenvolvimento de software acontece a mesma coisa: ter um excelente modelo de domínio na mão não impede ninguém de destruir um projeto na hora de abrir o editor de código. Você pode passar dias refinando a Linguagem Ubíqua e fechando invariantes sólidas, mas se no minuto seguinte jogar um pedido solto no chat do agente de IA, o modelo vai preencher cada lacuna operacional por conta própria, escolhendo o framework da moda, inventando sessão em memória que morre no primeiro balanceador de carga e misturando regra de negócio com detalhe de banco. É exatamente nesse intervalo entre entender o problema e gerar código que entra o Spec-Driven Development, ou SDD.

> [!NOTE] Nota da Série
> Este é o **Capítulo 03** da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Inception (Concepção). Os artefatos de especificação usados como laboratório neste post (`constitution.md`, `spec.md`, `plan.md` e `tasks.md`) vivem na pasta `docs/sdd/` (tag `cap-03-sdd`) do repositório parceiro [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

No texto anterior da série, {% include post-ref.html ref_id="aidlc-02-ddd-dominio" text="DDD na prática" %}, fechamos a análise de domínio sem escolher linguagem, banco de dados nem framework. Foi uma abstinência deliberada: antes de discutir tecnologia, precisávamos entender o problema real. Seguindo na fase de **Inception** (Concepção), hoje o foco principal é dissecar o SDD como disciplina de engenharia: o que ele realmente é, como se diferencia de um PRD tradicional ou de um prompt longo, como escrever requisitos que agentes de IA conseguem obedecer sem alucinar e quando não vale a pena usá-lo. Só na reta final descemos ao nosso laboratório para ver como esses conceitos se materializam nos arquivos do projeto.

{% include toc.html %}

## A especificação não nasceu com a IA (mas a IA mudou o seu preço)

Quem tem mais de quinze anos de estrada em Engenharia de Software costuma torcer o nariz quando ouve a expressão "desenvolvimento orientado a especificação". A reação faz todo sentido. Durante décadas, especificar software era sinônimo de produzir um SRS (*Software Requirements Specification*) de duzentas páginas seguindo a norma IEEE 830, depois evoluída para a ISO/IEC/IEEE 29148[^1]. O documento levava meses para ficar pronto, era impresso em pasta de elástico, recebia assinaturas solenes e ficava desatualizado na segunda semana de desenvolvimento.

Ian Sommerville distingue requisitos de usuário (escritos em linguagem natural para quem paga a conta) de requisitos de sistema, detalhados o bastante para servir de contrato técnico[^2]. Karl Wiegers e Joy Beatty reforçam o mesmo ponto: os defeitos mais caros costumam nascer de requisitos ambíguos ou omissos, muito antes da primeira linha de código[^3].

O gargalo histórico sempre foi o custo de manter esse papel sincronizado com o sistema real.

Quando humanos escreviam cada linha à mão, atualizar o documento depois de cada mudança de escopo parecia trabalho dobrado. O Manifesto Ágil reagiu a esse excesso burocrático priorizando "software em funcionamento mais que documentação abrangente", como discutimos na abertura da série em {% include post-ref.html ref_id="aidlc-01-dlcs-ao-ai-dlc" text="Do Cascata ao AI-DLC" %}. Em equipes pequenas e coesas, a memória compartilhada do time compensava a falta de documentação formal.

Com agentes de IA no fluxo de trabalho, essa equação virou de cabeça para baixo. Um agente não tem memória implícita das conversas de corredor, não participou da reunião com o cliente e não sente vergonha de inventar uma regra de negócio plausível quando encontra um vácuo. Se você entrega um prompt vago, entra no que chamamos nos posts anteriores de desenvolvimento vislumbrado: o código aparece rápido, compila bonito e viola sem aviso todas as regras que você achou que eram óbvias. Em contrapartida, o custo de manter uma especificação estruturada em Markdown versionada junto ao repositório despencou, porque os próprios agentes conseguem lê-la, checar inconsistências e usá-la como restrição direta de trabalho.

## O que SDD realmente é (e o que ele não é)

Muita gente confunde SDD com "escrever um prompt bem comprido" ou "subir o PRD do time de produto no repositório". São três animais completamente diferentes, e misturar os três explica boa parte das frustrações recentes com agentes autônomos.

> [!NOTE] O que significa PRD?
> **PRD** é a sigla em inglês para *Product Requirements Document* (Documento de Requisitos de Produto). É o artefato clássico usado por times de produto para descrever objetivos de negócio, personas, métricas de sucesso e visão de alto nível de uma funcionalidade, mas que costuma deixar abertas decisões técnicas e casos de borda críticos para quem vai implementar.

| Artefato | Onde vive | Mistura "o quê" com "como"? | Serve como régua de revisão? |
| :--- | :--- | :--- | :--- |
| **Prompt longo de chat** | Histórico efêmero de uma conversa | Sim, quase sempre mistura regra, stack e estilo | Não: some assim que a janela de contexto fecha |
| **PRD tradicional** | Confluence, Notion ou Google Docs | Pouco, mas costuma ser vago em casos de borda | Parcialmente: ótimo para produto, raso para arquitetura |
| **Spec viva (SDD)** | Versionada no Git ao lado do código | Não: separa princípios, comportamento e plano técnico | Sim: humano e agente auditam o código contra ela |

No SDD, a especificação deixa de ser um pedido pontual de geração e passa a ser um conjunto de fronteiras versionadas. Ela separa explicitamente quatro perguntas que, quando misturadas num mesmo parágrafo, fazem qualquer modelo de linguagem se perder:

1. **O que nunca pode ser violado?** Isso vai para a **Constituição** (`constitution.md`), que funciona como um conjunto de invariantes arquiteturais e restrições negativas.
2. **O que o sistema deve fazer e sob quais condições?** Isso vai para a **Especificação** (`spec.md`), agnóstica de tecnologia, focada em comportamento observável, requisitos não-funcionais e casos de borda.
3. **Como vamos construir isso tecnicamente?** Isso vai para o **Plano Técnico** (`plan.md`), onde linguagem, framework, banco de dados, mensageria e decisões arquiteturais (ADRs, *Architecture Decision Records*) são travados.
4. **Em qual ordem verificável executamos?** Isso vai para a **Lista de Tarefas** (`tasks.md`), quebrando o plano em fatias pequenas com critério objetivo de pronto.

Essa separação resolve uma falha clássica de modelos de linguagem: quando você pede "crie um serviço de pagamentos em Java com Spring e garanta que não cobre duas vezes", o modelo precisa decidir ao mesmo tempo o contrato de negócio, a estratégia de idempotência, o esquema do banco e a estrutura de pastas. Quando cada decisão já foi fechada na sua camada própria, o agente para de improvisar arquitetura e passa a executar engenharia dentro de limites claros.

A `constitution.md` atua como guarda-corpo permanente: por ser enxuta, cabe em toda sessão de trabalho e barra atalhos perigosos (como sugerir um `DELETE` físico num ledger ou guardar estado de sessão em memória) antes mesmo da primeira linha de código existir.

Já a `spec.md` é o oráculo de comportamento, servindo de régua tanto para quem implementa quanto para quem revisa o Pull Request.

O `plan.md`, por sua vez, é o antídoto contra a mania que modelos de linguagem têm de importar bibliotecas novas a cada prompt. Com a stack e os ADRs travados no plano, o agente sabe exatamente quais componentes existem e quais fronteiras de módulo precisa respeitar. Por fim, `tasks.md` controla o escopo por iteração: em vez de pedir ao modelo para construir o sistema inteiro de uma vez (receita garantida para alucinação e perda de foco), você entrega uma tarefa atômica por vez, com critério binário de verificação.

Essa divisão de responsabilidades explica por que SDD funciona tão bem com agentes modernos: ele não tenta transformar a IA em um oráculo mágico, mas reduz o problema grande e ambíguo em subproblemas pequenos, verificáveis e rastreáveis.

## A anatomia de um requisito que a IA obedece

Escrever uma especificação para humanos tolera alguma margem de interpretação porque colegas experientes preenchem lacunas com bom senso. Com agentes de IA, toda lacuna vira um dado viciado que o modelo joga a cada geração. Por isso, a qualidade do SDD depende diretamente da qualidade dos requisitos escritos.

Considere dois exemplos genéricos de backend, comuns em qualquer sistema web. Primeiro, um requisito mal escrito sobre autenticação:

> "O sistema deve autenticar o usuário de forma segura, rápida e amigável, mantendo a sessão ativa para boa experiência no celular."

Parece razoável numa reunião de diretoria, mas é inútil para um agente. "Segura" significa sessão em cookie, JWT sem expiração ou OAuth2? "Mantendo a sessão ativa" significa 15 minutos, 12 horas ou 30 dias? O modelo vai chutar uma combinação qualquer e você só vai descobrir o estrago na auditoria.

Agora veja o mesmo requisito escrito no formato verificável que o SDD exige:

> "O endpoint de login valida credenciais contra o provedor corporativo com timeout máximo de 3 segundos. Em caso de sucesso, emite um token de acesso com validade de 15 minutos e um token de renovação revogável com validade de 12 horas. Credenciais inválidas retornam erro padronizado sem revelar se o usuário existe. Após 5 falhas consecutivas em 10 minutos, o endereço entra em bloqueio temporário."

O segundo texto tem quase o mesmo tamanho do primeiro, mas fecha quatro decisões críticas: latência limite, ciclo de vida de sessão, comportamento de erro seguro e proteção contra força bruta.

O mesmo vale para um fluxo de pagamento ou checkout:

- **Requisito vago:** "O pagamento deve ser resiliente a falhas de rede e avisar o cliente por e-mail."
- **Requisito verificável:** "Todo comando de cobrança exige cabeçalho `Idempotency-Key` único por tentativa. Retentativas com a mesma chave dentro de 24 horas retornam o resultado original sem nova cobrança. A confirmação por e-mail é despachada de forma assíncrona; indisponibilidade do servidor SMTP nunca pode falhar a resposta HTTP da cobrança."

Repare no padrão: um bom requisito de SDD sempre responde a quatro perguntas curtas. Qual é o gatilho? Qual é o estado esperado em caso de sucesso? O que acontece quando a dependência falha? E o que é estritamente proibido?

Antes de aprovar qualquer `spec.md` para virar `plan.md`, vale passar por um teste rápido de quatro perguntas de bancada:

1. **Teste da troca de stack:** se você apagar o nome da linguagem e do banco de dados da sua cabeça, o documento continua fazendo sentido completo? Se não, há decisão técnica vazando para a camada de requisitos.
2. **Teste do estagiário e do agente:** duas pessoas diferentes (ou dois agentes rodando em paralelo) leriam o mesmo requisito e implementariam o mesmo comportamento nos casos de borda? Se a resposta for "depende", falta uma rodada de clarificação.
3. **Teste da falha explícita:** para cada integração externa citada (autenticação, fila, pagamento, GPS, e-mail), está escrito o que o sistema faz quando ela cai ou responde lento?
4. **Teste da exclusão:** o documento deixa claro o que está **fora de escopo** nesta versão? Sem uma lista explícita de fora de escopo, agentes de IA adoram inventar funcionalidades extras que ninguém pediu.

Se a sua especificação passar por esses quatro filtros, ela já está pronta para guiar o desenho técnico sem transformar a próxima etapa em um jogo de adivinhação.

## Os três níveis de SDD e o ciclo vivo no dia a dia

Nem todo mundo que diz fazer SDD está falando da mesma coisa. Em uma análise publicada no site de Martin Fowler, Birgitta Böckeler organizou as práticas atuais de Spec-Driven Development em três níveis distintos de maturidade e acoplamento[^4]:

| Nível de SDD | Papel da especificação | O que acontece depois da implementação | Risco principal |
| :--- | :--- | :--- | :--- |
| **Spec-first** | Guia inicial para gerar código de uma entrega específica | A especificação vira registro histórico e raramente volta a ser editada | Descolamento rápido entre documento e sistema real |
| **Spec-anchored** | Artefato vivo mantido no repositório ao longo da evolução do produto | Mudanças relevantes passam primeiro pela spec antes de alterar o código | Exige disciplina de revisão para a spec não envelhecer |
| **Spec-as-source** | A especificação é o código-fonte de alto nível; o código gerado é derivado | Humanos editam apenas a spec e regeneram a implementação | Ainda experimental na maioria das stacks corporativas |

Essa taxonomia evita muita discussão estéril. Prometer *spec-as-source* hoje para um sistema corporativo com integrações legadas e requisitos rígidos de segurança costuma ser receita para frustração. Por outro lado, ficar no *spec-first* descartável resolve apenas a primeira semana do projeto. O ponto doce para engenharia séria hoje é o **spec-anchored**: a especificação mora no Git ao lado do código, define o que não pode ser violado e evolui junto com cada mudança real de comportamento.

```mermaid
flowchart TB
    DDD["Modelo de Dominio (DDD)"]
    CONST["constitution.md\nPrincipios inegociaveis"]
    SPEC["spec.md\nO que e Por que (agnostico)"]
    CLARIFY["Clarificacao de Ambiguidades"]
    PLAN["plan.md\nStack, Arquitetura e ADRs"]
    TASKS["tasks.md\nTarefas atomicas e verificaveis"]

    DDD --> CONST
    DDD --> SPEC
    CONST --> CLARIFY
    SPEC --> CLARIFY
    CLARIFY --> PLAN
    PLAN --> TASKS
```

Repare na linha de corte no diagrama acima. Tudo o que está acima de `plan.md` é agnóstico de tecnologia. Se amanhã você decidir trocar Java por Go, ou Vue por Svelte, `constitution.md` e `spec.md` continuam válidos sem mudar uma vírgula. Já `plan.md` e `tasks.md` pertencem ao mundo concreto da arquitetura e da execução.

### Como evitar o spec drift no dia a dia

O maior inimigo do modelo *spec-anchored* tem nome: **spec drift**, o momento silencioso em que o código evolui para um lado e a especificação fica parada no passado.

Quando isso acontece, a spec perde a confiança do time e vira exatamente o papel morto que o Manifesto Ágil combateu. Três sinais entregam que o *spec drift* já começou no seu repositório: desenvolvedores param de ler `spec.md` antes de abrir um PR, agentes começam a gerar código que contradiz o comportamento atual em produção porque confiaram num documento velho, e ninguém sabe dizer qual requisito ainda vale.

O antídoto é um ritual simples de revisão: toda mudança de código que altera comportamento observável precisa atualizar `spec.md` no mesmo Pull Request. A `constitution.md`, por sua vez, quase não muda (só quando um princípio estrutural do produto é revisto de verdade), e `tasks.md` pode ser arquivado ou renovado a cada ciclo de entrega sem peso na consciência.

## Spec Kit versus AI-DLC: duas escolas, o mesmo problema

Duas iniciativas abertas ajudaram a consolidar esse vocabulário no último ciclo: o **Spec Kit** do GitHub[^5] e o **AI-DLC Workflows** da AWS Labs[^6]. Ambas atacam a mesma dor: tirar o desenvolvimento com IA do improviso de chat e colocá-lo sobre artefatos versionados com revisão humana explícita.

O `github/spec-kit` aposta em um fluxo enxuto centrado nos quatro artefatos (`constitution.md`, `spec.md`, `plan.md` e `tasks.md`) e em uma etapa dedicada de clarificação (`/speckit.clarify`). Antes de planejar a solução técnica, o agente ou o engenheiro varre a `spec.md` caçando lacunas marcadas como `[NEEDS CLARIFICATION]` e força decisões explícitas com quem conhece o negócio.

Já o `awslabs/aidlc-workflows` olha o problema pela lente de um ciclo de vida corporativo completo, dividido em três grandes fases (**Inception**, **Construction** e **Operations**), com etapas formais de aprovação humana (*gates*) entre cada transição. Em vez de deixar o agente sair construindo depois de um único prompt, o fluxo obriga a passagem por análise de requisitos, desenho de componentes e revisão de riscos antes da geração de código. O foco aqui é governança de ponta a ponta em ambientes onde o custo de um erro em produção é alto.

| Dimensão | `github/spec-kit` | `awslabs/aidlc-workflows` |
| :--- | :--- | :--- |
| **Foco principal** | Ergonomia de artefatos por *feature* dentro do repositório Git | Governança de ciclo de vida ponta a ponta (Inception -> Construction -> Operations) |
| **Artefatos centrais** | `constitution.md`, `spec.md`, `plan.md`, `tasks.md` | Documentos de intenção, desenho de unidades/componentes e planos de verificação |
| **Aprovação humana** | Clarificação (`/speckit.clarify`) e revisão antes de gerar tarefas | Aprovação explícita obrigatória em cada transição de fase |
| **Perfil de uso** | Projetos ágeis, times pequenos e médios, evolução iterativa | Ambientes corporativos regulados ou sistemas com múltiplos times |
| **Risco se mal aplicado** | Virar template repetitivo para mudanças triviais | Virar cerimônia pesada que desacelera entregas simples |

Na prática, as duas abordagens são complementares. O `spec-kit` brilha na ergonomia dos artefatos dentro do repositório; o `aidlc-workflows` lembra que nenhum artefato substitui a responsabilidade humana nos pontos de decisão.

## O fantasma do Cascata 2.0 e quando não usar SDD

Seria desonesto vender SDD como solução infalível sem encarar a crítica mais pertinente feita a ele. Tanto Martin Fowler quanto Kent Beck têm alertado, em suas reflexões sobre IA generativa e design iterativo, que o entusiasmo com especificações corre o risco de ressuscitar o pior do modelo Cascata sob uma nova roupagem[^7][^8]. Se a equipe passa a escrever dezenas de páginas de Markdown burocrático que ninguém lê, só para alimentar um agente que vai gerar milhares de linhas de código sem supervisão, apenas trocamos o PDF pesado dos anos 1990 por arquivos `.md` igualmente mortos.

> [!WARNING] Sinal vermelho de teatro burocrático
> Se a sua `spec.md` está maior do que o código que ela deveria orientar, ou se você gasta mais tempo formatando templates de tarefa do que testando hipóteses reais com o cliente, o SDD deixou de ser ferramenta de clareza e virou burocracia.

Saber quando não usar SDD é tão importante quanto saber aplicá-lo. Não faz sentido abrir constituição, especificação e plano técnico para:

- **Correção trivial de bug:** um erro de digitação, uma máscara de CPF ou um ajuste de margem no CSS se resolve com um teste de regressão e um commit direto.
- **Script descartável ou exploração rápida (*spike*):** quando você ainda está descobrindo se uma biblioteca funciona ou limpando um CSV único, especificar demais só atrapalha o aprendizado.
- **Prototipação visual descartável:** testar três layouts diferentes para descobrir o que o usuário prefere pede velocidade de iteração, não contrato rígido.

Em contrapartida, SDD paga o investimento com juros altos sempre que existem invariantes de negócio que custam caro quebrar, integrações entre múltiplos serviços, requisitos de auditoria ou segurança, ou mais de um agente (ou humano) trabalhando em paralelo na mesma base de código.

## No laboratório: aplicando SDD ao a-que-ponto-chegamos

Com a teoria assentada, vamos ver como esses princípios funcionam na prática no nosso laboratório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos). Os arquivos completos já estão publicados no repositório; aqui destacamos apenas as decisões-chave que ilustram o método.

### Por que organizamos em docs/sdd em vez do layout padrão do Spec Kit

Quem rodar o utilitário oficial do `github/spec-kit` vai ver que ele cria `.specify/memory/constitution.md` e `specs/001-livro-de-bordo/{spec,plan,tasks}.md`. No nosso repositório, optamos por padronizar tudo em `docs/sdd/`, espelhando o `docs/ddd/` da etapa anterior:

```text
docs/
  ddd/
    ubiquitous-language.md
    bounded-contexts.md
    aggregates-and-invariants.md
  sdd/
    constitution.md
    spec.md
    plan.md
    tasks.md
```

A escolha é pragmática: mantém a trilha cronológica do SDLC visível sem pastas ocultas e reforça que SDD é uma disciplina de engenharia, não um casamento obrigatório com uma CLI específica.

### Quatro lacunas que a clarificação resolveu antes do código

Mesmo com o domínio de frota fechado no post anterior, a etapa de clarificação (`/speckit.clarify`) expôs quatro pontos onde um agente teria chutado sozinho se não tivéssemos decidido explicitamente:

1. **Conectividade móvel na v1:** em vez de embarcar em um *offline-first* complexo com sincronização local, a `spec.md` travou **online-first resiliente** (preserva o formulário se o sinal cair e garante retentativa segura sem duplicação), traduzido no `plan.md` pelo cabeçalho `Idempotency-Key` validado em Redis e PostgreSQL.
2. **Sessão LDAP stateless:** a `spec.md` exigiu sessão válida durante o turno sem estado local na instância; no `plan.md`, traduzimos isso para **Spring Security**[^9] com adaptador LDAP, **JWT** de 15 minutos e **Refresh Token** de 12 horas no **Redis**[^10].
3. **Notificações educativas fora do caminho crítico:** a `spec.md` proibiu que falhas de e-mail travem o lançamento no celular; no `plan.md`, fechamos despacho assíncrono via **RabbitMQ**[^11] e **Mailpit**[^12] (`axllent/mailpit:v1.34.0`) em Docker Compose para validar o envio real em ambiente local.
4. **Autonomia da gestão na v1:** a `spec.md` incluiu um CRUD enxuto para o `Setor de Gestão da Frota` cadastrar veículos (com geração de QR Code), gerenciar condutores habilitados e auditar/retificar o ledger, mapeado no `plan.md` para `ROLE_GESTAO_FROTA`.

> [!TIP] Mas Dudu, e o contrato visual ou o media kit das telas?
> Calma, jovem. Nesta etapa de SDD, fechamos apenas as restrições mensuráveis de usabilidade (como tela a partir de 360px, operação com uma mão, alto contraste sob luz solar direta e o fluxo obrigatório de duas telas). Não faz sentido desenhar paleta de cores, tipografia ou *design tokens* agora enquanto o foco é validar requisitos e arquitetura. O contrato visual entra na hora certa, lá na etapa de EDD, quando esse *media kit* vai servir de régua objetiva para avaliar a interface e barrar regressões visuais geradas por IA.

### Os quatro artefatos e a stack travada no plan.md

No repositório, `constitution.md` reúne oito artigos inegociáveis (ledger `append-only`, separação entre Autor e Condutor, operação não-bloqueante, retificação exclusiva da gestão, telemetria passiva, arquitetura stateless e idempotente, isolamento de dependências externas e especificação antes de código). A `spec.md` detalha `RF-01` a `RF-10`, `RNF-01` a `RNF-07` e cinco casos de borda sem amarrar linguagem, framework ou banco de dados.

Só no `plan.md` a stack entra em cena: Java 25 + Spring Boot 4.2.1 (REST stateless + Spring HATEOAS[^13] para ações válidas do veículo), PostgreSQL 16[^14] com Flyway, Redis 7, RabbitMQ, Mailpit e Vue 3[^15] + TypeScript + Vite no frontend *mobile-first*. Vale um registro de transparência sobre a evolução do laboratório: na tag histórica `cap-03-sdd`, o `plan.md` e o `tasks.md` partiram de Java 21 e Spring Boot 3; durante a fase de construção, atualizamos a stack para Java 25 e Spring Boot 4.2.1 no `main` para refletir a versão final em execução, mantendo o histórico original da tag `cap-03-sdd` preservado. Por fim, `tasks.md` quebra o trabalho em 17 tarefas atômicas (`T-001` a `T-017`) em cinco fases.

```mermaid
flowchart TB
    CLIENT["SPA Mobile-First\nVue 3 + TS + Vite"]
    API["API REST Stateless\nJava + Spring Boot + Security"]
    PG["PostgreSQL\nLedger + Cadastros"]
    REDIS["Redis\nRefresh + Idempotency"]
    LDAP["LDAP\nAuth (ou Stub)"]
    RMQ["RabbitMQ\nNotificacoes"]
    WORKER["Worker de E-mail\nSMTP / Mailpit"]

    CLIENT -->|HTTPS + JWT + Idempotency-Key| API
    API --> PG
    API --> REDIS
    API --> LDAP
    API --> RMQ
    RMQ --> WORKER
```

Para ver como as quatro camadas se encaixam sem repetição, basta acompanhar uma única regra de negócio (esquecer de fechar a viagem anterior): em `constitution.md` (Artigo 3) ela nasce como princípio não-bloqueante; em `spec.md` (`RF-03` e `RF-09`) vira auto-fechamento educativo (`AUTOMATICA_POR_NOVA_SAIDA`) com aviso assíncrono; em `plan.md` (`ADR-02` e `ADR-04`) vira transação ACID no PostgreSQL + fila no RabbitMQ testada com Mailpit; e em `tasks.md` (`T-008` e `T-013`) vira duas tarefas verificáveis prontas para execução.

## Onde estamos no ciclo de vida

Lembra do cenário da abertura, em que um ótimo modelo de domínio vai pelo ralo nos primeiros dez minutos de chat com um agente? É exatamente essa ponte quebrada que o SDD conserta. Se você fizer checkout da tag `cap-03-sdd` no repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos), vai notar que nesse checkpoint continuamos com zero linhas de código de aplicação, apenas `docs/ddd/` e `docs/sdd/`. Resolver ambiguidade de negócio e travar arquitetura em texto custa minutos; corrigir os mesmos erros depois que um agente gerou cinquenta arquivos custa dias de refatoração.

Ao mesmo tempo, é importante reconhecer o limite natural do SDD. Uma especificação escrita em português, por mais clara e bem estruturada que seja, ainda depende de interpretação e não é verificada pelo compilador nem pela suíte de CI. Ela reduz muito o espaço de alucinação, mas não substitui validação automatizada. Nos próximos posts, vamos transformar essas especificações em comportamentos executáveis, contratos rígidos e testes determinísticos antes de soltar o agente na implementação final.

## Referências

[^1]: **ISO/IEC/IEEE 29148:2018: Systems and software engineering, Life cycle processes, Requirements engineering** {*IEEE Standards Association*} ([Link](https://standards.ieee.org/ieee/29148/6937/))
[^2]: **Software Engineering (10th ed.)** {*Ian Sommerville, Pearson*} ([Link](https://software-engineering-book.com/))
[^3]: **Software Requirements (3rd ed.)** {*Karl Wiegers e Joy Beatty, Microsoft Press*} ([Link](https://www.microsoftpressstore.com/store/software-requirements-9780735679665))
[^4]: **Understanding Spec-Driven-Development: Kiro, spec-kit, and Tessl** {*Birgitta Böckeler, MartinFowler.com*} ([Link](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html))
[^5]: **Spec Kit: Toolkit to help you get started with Spec-Driven Development** {*GitHub*} ([Link](https://github.com/github/spec-kit))
[^6]: **AI-DLC Workflows: AI-Driven Development Life Cycle** {*AWS Labs*} ([Link](https://github.com/awslabs/aidlc-workflows))
[^7]: **Exploring Generative AI** {*Martin Fowler, MartinFowler.com*} ([Link](https://martinfowler.com/articles/exploring-gen-ai.html))
[^8]: **Software Design: Tidy First?** {*Kent Beck, Substack*} ([Link](https://tidyfirst.substack.com/))
[^9]: **Spring Security: Authentication and Access-Control Framework** {*Spring Official Documentation*} ([Link](https://spring.io/projects/spring-security))
[^10]: **Redis Documentation** {*Redis*} ([Link](https://redis.io/docs/latest/))
[^11]: **RabbitMQ: Reliable Messaging** {*RabbitMQ*} ([Link](https://www.rabbitmq.com/))
[^12]: **Mailpit: Email and SMTP testing tool for developers** {*Axllent*} ([Link](https://mailpit.axllent.org/))
[^13]: **Spring HATEOAS** {*Spring Official Documentation*} ([Link](https://spring.io/projects/spring-hateoas))
[^14]: **PostgreSQL Documentation** {*PostgreSQL Global Development Group*} ([Link](https://www.postgresql.org/docs/current/))
[^15]: **Vue.js: The Progressive JavaScript Framework** {*Vue.js*} ([Link](https://vuejs.org/))
