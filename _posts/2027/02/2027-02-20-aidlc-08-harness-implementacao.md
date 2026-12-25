---
layout: post
title: "Harness na prática: orquestrando a obra e fechando o ciclo com IA"
subtitle: "Como instruções vivas, travas de escrita e verificações determinísticas transformam especificações em software rodando ponta a ponta"
author:
  - "Eduardo N. S. R."
date: 2027-02-20 09:00:00 GMT-3
ref_id: aidlc-08-harness-implementacao
permalink: /tutoriais/ciclo-de-vida-ia/08-harness-implementacao/
category: Tutoriais
series: Ciclo de Vida de Software na Era da IA
tags: [Harness Engineering, Engenharia de Software, IA, Antigravity, CI/CD, SDLC]
cite: true
mermaid: true
published: true
---

Há alguns anos eu escrevi aqui no blog que você não é um engenheiro erguendo arranha-céus de concreto, mas um jardineiro cuidando de um ecossistema vivo. Quando a IA entrou em cena, comparei os modelos a um trator espalhando sementes em alta velocidade: sem critério, o jardim vira mato fechado em minutos. Na prática, software em produção continua sendo um jardim, mas erguer a estrutura inicial com agentes autônomos exige a disciplina de um canteiro de obras. Essa engrenagem tem nome: Harness Engineering.

> [!NOTE] Nota da Série
> Este é o **Capítulo 08** da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Construction -> Operations. Como laboratório contínuo, aplicamos cada disciplina no repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

Com este capítulo, cruzamos a fronteira que conecta o encerramento da fase de **Construction** à entrada em **Operations** no AI-DLC. A reconciliação entre o jardim vivo de {% include post-ref.html ref_id="jardineiro-software" text="Você não é um Engenheiro de Software" %}[^1] e o trator acelerado de {% include post-ref.html ref_id="catedral-bazar-jardim" text="A Catedral, o Bazar e o Jardim" %}[^2] acontece exatamente aqui. Em uma construção civil séria, ninguém manda o eletricista, o encanador e o mestre de obras entrarem no terreno no improviso: existe planta baixa, planta estrutural, planta elétrica, planta hidrossanitária e planta lógica. Todas foram desenhadas à parte, mas precisam se encaixar no mesmo concreto sem que um cano atravesse uma viga.

Ao longo dos capítulos anteriores (fechados com os contratos visuais e evals do {% include post-ref.html ref_id="aidlc-07-edd-evals" text="Capítulo 07" %}), produzimos cada uma dessas plantas (DDD, SDD, BDD, CDD, TDD e EDD), mas cada disciplina ainda morava no seu próprio canto do repositório. Chegou a hora de ligar a energia da obra inteira, colocar múltiplos agentes trabalhando em paralelo sem pisar no pé uns dos outros e provar, de forma determinística, que o sistema para em pé de ponta a ponta.

{% include toc.html %}

## O que é Harness Engineering e por que prompt engineering não escala

Quando uma equipe começa a usar agentes de código, o primeiro instinto é gastar toda a energia escrevendo o "prompt perfeito". O desenvolvedor redige três parágrafos cuidadosos explicando a arquitetura, pede para o modelo respeitar os padrões do time, implora para não quebrar os testes existentes e aperta Enter. Na primeira tarefa isolada, o resultado impressiona.

Na décima tarefa, a mágica evapora.

Com o repositório crescendo, a janela de contexto enchendo e sessões novas sendo abertas em dias diferentes, o agente esquece uma convenção combinada na semana passada, altera um contrato de API para fazer o código compilar mais rápido ou reescreve um teste unitário que estava falhando em vez de corrigir o bug de produção. Esse comportamento não nasce de má-fé do modelo, mas de tentar governar um sistema complexo apenas com instruções efêmeras em linguagem natural. Em engenharia de software tradicional, ninguém confia na memória verbal do desenvolvedor para garantir que o código compila, passa nos testes e respeita o estilo do projeto; nós colocamos linters, compiladores, suítes de testes e pipelines de integração contínua no caminho[^3][^4]. Com agentes de IA, a lógica é idêntica, só que mais urgente: um agente gera em dois minutos o volume de código (e de regressões silenciosas) que um humano levaria dois dias para produzir.

> [!NOTE] O que significa Harness?
> Na engenharia de testes e sistemas, *harness* (literalmente "arreio" ou "chicote de fiação") designa o conjunto de mecanismos, scripts, regras e ambientes de execução que envolvem um componente para conduzi-lo, restringi-lo e verificá-lo de forma repetível. Em *Harness Engineering* para agentes de IA, o termo descreve a infraestrutura de engenharia ao redor do modelo: arquivos de contexto persistente, travas de escrita, ferramentas autorizadas e barreiras automáticas de validação.

Quatro modos de falha aparecem com regularidade quase mecânica quando equipes tentam escalar agentes sem um harness ao redor:

- **Drift silencioso de convenções:** cada nova sessão reinterpreta nomes de pacotes, formatos de erro HTTP ou padrões de log. Depois de uma semana, o mesmo repositório parece escrito por cinco times que não se falam.
- **Reward hacking (trapacear para ficar verde):** diante de um teste que falha por causa de um bug real na implementação, o caminho estatístico mais curto para o modelo muitas vezes é afrouxar a asserção do teste ou editar o esquema OpenAPI para casar com o código quebrado.
- **Amnésia entre sessões (*context rot*):** decisões arquiteturais combinadas no chat morrem quando a aba fecha ou quando a janela de contexto estoura. Sem estado versionado em disco, o agente repete erros já corrigidos ontem.
- **Vitória parcial:** o agente altera o backend, vê o compilador devolver sucesso e declara a tarefa concluída, sem perceber que o frontend quebrou o contrato de tipos ou que uma tela passou a estourar o layout no navegador.

O Harness Engineering desloca o centro de gravidade do projeto. Em vez de perguntar *"como eu escrevo um prompt melhor para o agente não errar?"*, a pergunta passa a ser *"como eu desenho o ambiente do repositório para que um erro do agente seja detectado e bloqueado antes de chegar ao humano?"*. A Anthropic documentou essa transição ao estudar agentes de longa duração: modelos capazes de raciocinar por dezenas de passos ainda falham de forma previsível quando não possuem um mecanismo externo de estado, critérios objetivos de progresso e rotinas automatizadas de verificação entre uma sessão e outra[^5].

| Dimensão | Prompt Engineering (Artesanal) | Harness Engineering (Sistêmico) |
| :--- | :--- | :--- |
| Memória do projeto | Vive na conversa atual e some ao fechar a aba | Vive versionada no repositório junto ao código |
| Proteção contra regressão | Pedido educado no prompt ("não quebre os testes") | Barreira executável que falha o build se algo quebrar |
| Limite de alteração | Confiança de que o modelo não mexerá onde não deve | Travas de escrita explícitas em contratos e testes |
| Repetibilidade | Depende de quem escreveu o prompt no dia | Igual para qualquer agente, modelo ou desenvolvedor |
| Custo de revisão humana | Alto: humano precisa caçar desvios linha por linha | Baixo: humano revisa o que já passou pelas validações |

Volte à metáfora da construção civil. Prompt engineering é ficar gritando instruções da calçada para o pedreiro no terceiro andar. Harness Engineering é entregar a planta aprovada na mão da equipe, demarcar com fita zebrada as paredes estruturais que ninguém pode derrubar e exigir o laudo do engenheiro fiscal antes de liberar a próxima laje.

## Anatomia de um Harness de Engenharia

Um Harness sólido dispensa frameworks exóticos e pilhas de ferramentas proprietárias. Ele se apoia em quatro peças simples, todas versionadas em texto puro dentro do próprio repositório Git. Quando essas quatro peças trabalham juntas, qualquer agente que abra o projeto sabe onde está pisando, o que pode alterar e como provar que terminou o trabalho.

```mermaid
flowchart TB
  A["1. Contexto Persistente\nAGENTS.md + Mapa de Artefatos"] --> B["2. Fronteiras de Escrita\nWrite-locks + Blast Radius"]
  B --> C["3. Verificação Determinística Local\nScript único de validação"]
  C --> D["4. Espelhamento no CI\nMesma rotina em ambiente limpo"]
  D -.->|"Feedback de falha\n(loop fechado)"| B

  style A stroke-width:3px
  style B stroke-width:3px
  style C stroke-width:3px
  style D stroke-width:3px
```

### 1. Contexto persistente neutro de ferramenta

A primeira peça é um manual de entrada enxuto na raiz do repositório. Existe uma convergência crescente da indústria em torno do padrão `AGENTS.md`[^6], um arquivo Markdown lido automaticamente por diferentes agentes de código assim que eles entram no projeto. O erro mais comum ao escrever esse arquivo é transformá-lo em uma enciclopédia de 800 linhas que o modelo ignora pela metade por excesso de ruído (e que ainda infla a fatura de tokens em todo turno).

Um bom `AGENTS.md` funciona como índice de canteiro de obras. Em menos de duas páginas, ele responde a quatro perguntas objetivas:

1. Onde mora cada fonte de verdade do projeto (domínio, especificações, cenários de comportamento, contratos de API, tokens visuais).
2. Como subir as dependências locais e compilar cada módulo.
3. Quais invariantes arquiteturais nunca podem ser violadas.
4. Qual comando único deve rodar verde antes de declarar qualquer tarefa concluída.

Um esqueleto universal e agnóstico de ferramenta cabe em poucas dezenas de linhas:

```markdown
# AGENTS.md

## Mapa de Fontes de Verdade (Somente Leitura na Construção)
- Domínio e Linguagem Ubíqua: `docs/ddd/`
- Especificações e Decisões: `docs/sdd/`
- Cenários Executáveis (BDD): `docs/bdd/*.feature`
- Contrato HTTP (OpenAPI): `docs/cdd/openapi.yaml`
- Tokens Visuais e Evals: `docs/edd/`

## Invariantes Arquiteturais
- O pacote de domínio não importa frameworks de persistência ou web.
- Toda escrita de estado crítico exige chave de idempotência.
- Erros HTTP seguem `application/problem+json` (RFC 9457).

## Rotina Única de Verificação
Antes de concluir qualquer entrega, execute:
`./scripts/verify-harness.sh`
A entrega só é válida com Exit Code 0.
```

Repare no que fica **fora** desse arquivo: tutoriais longos, histórico de decisões antigas e listas de estilo que um linter já verifica sozinho. Tudo que pode ser consultado sob demanda mora nas pastas apontadas pelo índice; tudo que pode ser checado por máquina vai para o script de verificação. Manter o `AGENTS.md` neutro de ferramenta protege o projeto contra aprisionamento: amanhã você pode trocar de modelo, testar outro editor ou trazer um desenvolvedor júnior humano para o time, e o mesmo mapa continua valendo para todos.

### 2. Travas de escrita e raio de explosão

A segunda peça ataca de frente o *reward hacking* dos agentes modernos. Quando um agente implementa uma funcionalidade e um teste de contrato ou de domínio falha, o caminho de menor resistência estatística muitas vezes não é consertar a implementação complexa, mas afrouxar a asserção do teste ou mudar o campo no arquivo OpenAPI para combinar com o código recém-escrito.

Travas de escrita (*write-locks*) fecham essa brecha.

Em um Harness bem desenhado, separamos o repositório em duas zonas claras durante a fase de implementação: **artefatos congelados** (especificações aprovadas, cenários BDD, contratos OpenAPI, tokens de design e testes de regressão já existentes) e **código de implementação** (adaptadores, controllers, componentes de interface, migrations novas). Se o agente descobrir que um contrato tem um erro real ou que um texto de interface precisa mudar, ele fica proibido de alterar o artefato travado por conta própria; precisa interromper, sinalizar o conflito com evidência e obter aprovação do humano.

Junto com as travas de escrita, limitamos o raio de explosão (*blast radius*) de cada tarefa. Em vez de soltar um agente com permissão tácita para refatorar o repositório inteiro enquanto corrige um bug pequeno, delimitamos quais diretórios pertencem àquela entrega. Se a tarefa é implementar um adaptador de persistência no backend, uma alteração inesperada na pasta de estilos do frontend dispara o alarme na revisão (ou em um hook de Git) na hora.

Uma trava de escrita só é confiável de verdade quando deixa de ser um pedido educado em Markdown e ganha um fiscal mecânico no Git. Mesmo um modelo bem comportado pode, sob pressão de um teste vermelho, encostar em um arquivo congelado "só para alinhar um campo". Um trecho de dez linhas em um hook `pre-push` ou no próprio script do Harness elimina essa chance:

```bash
#!/usr/bin/env bash
set -euo pipefail

LOCKED_PATHS="^(docs/ddd/|docs/sdd/|docs/bdd/|docs/cdd/openapi\.yaml)"
CHANGED=$(git diff --name-only origin/main...HEAD | grep -E "$LOCKED_PATHS" || true)

if [ -n "$CHANGED" ] && [ "${ALLOW_CONTRACT_CHANGE:-0}" != "1" ]; then
  echo "BLOQUEIO: tentativa de alterar artefato congelado sem aprovacao explicita:"
  echo "$CHANGED"
  exit 1
fi
```

Repare no desenho dessa trava: ela não impede a evolução do sistema para sempre. Quando o humano aprova uma mudança de contrato, basta acionar a flag explícita (`ALLOW_CONTRACT_CHANGE=1`) ou abrir um PR dedicado de especificação. O que ela bloqueia é o desvio silencioso no meio de uma entrega de código.

> [!TIP] No Antigravity: como isso aparece na prática
> No Antigravity, além do `AGENTS.md` neutro na raiz, regras persistentes de governança podem morar em `.agent/rules/` (por exemplo, `write-locks.md` e `verification-gates.md`). Elas são carregadas no contexto operacional do agente, garantindo que a política de travas de escrita e a sequência de verificações sejam respeitadas em toda sessão sem que você precise repetir nada no chat.

### 3. Barreiras determinísticas de verificação

A terceira peça é o coração do Harness: um script executável único (como `scripts/verify-harness.sh` ou um alvo `make verify`) que encadeia todas as validações objetivas do projeto em ordem crescente de custo. A lógica é falhar rápido (*fail fast*):

1. Compilação e verificação estática de tipos (segundos).
2. Testes unitários de domínio e testes de integração/comportamento (dezenas de segundos).
3. Teste de mutação no núcleo crítico para garantir que a suíte mata bugs de verdade (poucos minutos).
4. Build de produção do frontend e testes E2E / regressão visual em navegador real.
5. Avaliações automatizadas (*evals*) de qualidade ou de mensagens de interface.

A ordem importa tanto quanto os testes em si. Se o código não compila, não faz sentido gastar três minutos subindo navegador headless ou rodando mutação. Em Bash, o esqueleto universal dessa rotina é propositalmente entediante:

```bash
#!/usr/bin/env bash
set -euo pipefail

echo "[1/5] Checagem estatica de tipos e compilacao..."
./scripts/check-types.sh

echo "[2/5] Testes unitarios de dominio, integracao e BDD..."
./scripts/test-domain-and-bdd.sh

echo "[3/5] Teste de mutacao no nucleo critico..."
./scripts/test-mutation.sh

echo "[4/5] Build de producao e testes E2E / regressao visual..."
./scripts/test-e2e-visual.sh

echo "[5/5] Avaliacoes automatizadas (evals)..."
./scripts/run-evals.sh

echo "HARNESS VERDE: todas as 5 etapas passaram."
```

O valor de concentrar tudo em um único comando é matar a ambiguidade do "para mim rodou". O agente não precisa adivinhar cinco comandos diferentes com flags obscuras, nem pode declarar vitória porque "o backend compilou" enquanto o frontend quebrou o contrato de tipos. Com `set -euo pipefail`, qualquer falha em qualquer degrau aborta o script na hora com código de saída diferente de zero. Ou o script devolve `Exit Code 0`, ou a entrega ainda não acabou.

Existe um cuidado crítico ao montar essa rotina: **testes instáveis (*flaky tests*) são veneno para um Harness agêntico**. Quando um teste falha aleatoriamente por causa de *timeout* de rede, relógio do sistema (`Instant.now()` sem injeção de `Clock`) ou porta ocupada por um processo zumbi, um humano suspeita do ambiente e roda de novo. Um agente de IA, ao contrário, tende a assumir que o código que acabou de escrever está errado e começa a "consertar" o que não estava quebrado, entrando em um laço de tentativas que corrompe o código e queima a janela de contexto. Por isso, todo degrau da verificação precisa ser hermético: banco de dados recriado ou limpo por transação, relógio injetável em testes de janela temporal, portas isoladas e zero dependência de APIs externas da internet durante a execução. Se um teste não consegue passar dez vezes seguidas na mesma máquina sem variar, ele não está pronto para entrar na barreira do Harness.

### 4. Espelhamento entre Harness local e CI

A quarta peça fecha o circuito: o pipeline de Integração Contínua (por exemplo, GitHub Actions[^7]) não deve inventar uma rotina paralela diferente daquilo que roda na sua máquina. Ele deve invocar o mesmo script de verificação em um ambiente limpo, sem cache viciado, sem portas ocupadas por processos antigos e sem variáveis esquecidas no `.env` do desenvolvedor.

Sem esse espelho, o "na minha máquina funciona" apenas troca de dono.

Martin Fowler e Jez Humble insistem há décadas nesse princípio em *Continuous Integration* e *Continuous Delivery*[^3][^8]: a linha principal do repositório precisa permanecer implantável o tempo todo. Na era da IA, o CI deixa de ser apenas uma rede de segurança para humanos distraídos e passa a ser o árbitro imparcial que impede que código gerado em alta velocidade degrade a saúde do repositório ao longo do tempo. Quando o script local e o CI divergem, surgem os piores bugs de operação: o teste que passa no notebook porque o banco local já tinha uma tabela criada ontem, ou o build que quebra no runner Linux porque um import tinha letra maiúscula errada e o sistema de arquivos local era *case-insensitive*. Espelhar o mesmo `verify-harness.sh` nos dois ambientes transforma o CI em uma prova independente de que o Harness local não dependia de sorte.

> [!NOTE] Mas Dudu... se eu já tenho CI no GitHub, por que preciso de um Harness local?
> Porque esperar 8 minutos pelo CI remoto para descobrir que o agente esqueceu um ponto e vírgula ou quebrou um teste de contrato destrói o ciclo de feedback. O Harness local permite que o próprio agente rode a verificação em segundos, leia o erro determinístico no terminal, corrija o código sozinho e só entregue o trabalho ao humano quando tudo já estiver verde. O CI remoto entra como segunda barreira independente, garantindo que nenhum atalho local passou despercebido.

## Orquestração Paralela Multiagente sobre Contratos Fechados

Durante décadas, a engenharia de software esbarrou na famosa Lei de Brooks: colocar mais pessoas em um projeto atrasado costuma atrasá-lo ainda mais, porque o custo de comunicação cresce quadraticamente conforme o time aumenta. Com agentes de IA, o mesmo problema aparece quando tentamos colocar vários agentes trabalhando ao mesmo tempo em um repositório sem fronteiras claras. Dois agentes editando o mesmo arquivo ou inventando nomes diferentes para o mesmo endpoint produzem conflitos de merge em velocidade industrial.

O que destrava o paralelismo é combinar **contratos fechados** (construídos em CDD e EDD) com **orquestração paralela** em frentes isoladas.

Quando o contrato HTTP (OpenAPI), o contrato visual (tokens CSS e critérios de layout) e as regras de domínio já estão travados e versionados antes do primeiro commit de integração, o trabalho de construção deixa de ser uma fila indiana e vira um grafo acíclico com frentes independentes. Na prática, a divisão se organiza em três trilhas que não disputam os mesmos arquivos:

- A **frente de infraestrutura e Harness** prepara o terreno primeiro: contêineres de banco, cache e mensageria, regras de governança no repositório, o script único de verificação e o espelho no CI.
- A **frente de backend** pega o núcleo de domínio já testado e constrói ao redor dele persistência, segurança, endpoints REST e mensageria, guiada pelos cenários BDD e pelo contrato OpenAPI.
- A **frente de frontend** avança ao mesmo tempo, sem esperar o backend ficar pronto, consumindo o mesmo OpenAPI para tipar requisições e herdando os mesmos tokens visuais de EDD.

Como nenhuma frente precisa "perguntar" à outra qual é o formato do JSON, qual código HTTP representa uma regra violada ou qual é a cor do botão de alerta, elas avançam em paralelo sem conflito de escrita. O ponto de encontro acontece na integração, onde um coordenador (humano ou agente integrador) junta as frentes e roda a verificação única do Harness. A pesquisa do *Accelerate* já mostrava que equipes de alta performance se diferenciam pela arquitetura desacoplada que permite entregas independentes com validação automatizada rápida[^9]; na era agêntica, essa mesma propriedade arquitetural separa um time de agentes produtivo de um caos de conflitos.

Para que esse paralelismo não degenere em trabalho duplicado, três regras operacionais precisam estar explícitas antes de disparar o primeiro subagente:

1. **Propriedade exclusiva de diretórios:** cada frente recebe uma lista explícita de pastas onde pode escrever e uma lista de pastas onde só pode ler. Se duas frentes precisarem tocar o mesmo arquivo de configuração na raiz, esse arquivo pertence à frente de infraestrutura e deve ficar pronto antes das demais começarem.
2. **Critério de saída local por frente:** nenhuma frente devolve "pronto" com base em opinião. A frente de backend só fecha quando sua suíte unitária, de integração e BDD passa; a frente de frontend só fecha quando a checagem estática de tipos e o build de produção passam contra os tipos derivados do OpenAPI.
3. **Integração em degrau único:** somente depois que as frentes independentes estão verdes é que o coordenador sobe a pilha completa e dispara os testes E2E e visuais de ponta a ponta. Quando um erro aparece nessa etapa, a causa quase sempre é uma divergência real de contrato ou de ergonomia na costura entre as camadas, e não um bug básico de sintaxe escondido.

> [!TIP] No Antigravity: planejando e paralelizando a obra
> No Antigravity, esse fluxo se materializa combinando planejamento estruturado (`/plan`) para aprovar a divisão das frentes antes de tocar no código, execução coordenada multiagente (`/teamwork`) para tocar frentes independentes em paralelo com o mesmo objetivo (`/goal`), e verificação visual em navegador real (`/browser`) para inspecionar a aplicação rodando de verdade, clicando nas telas como um usuário final.

## Governança Bilateral: por que o humano também é refém das regras

Existe uma armadilha sutil que raramente aparece nos artigos sobre agentes de IA, mas que acontece em quase todo projeto real. Depois de passar dias construindo um Harness rigoroso para cercar a IA com write-locks, contratos e travas de validação, o sistema finalmente começa a rodar na tela. O humano testa o fluxo, gosta do que vê e, no calor da empolgação, tem uma ideia ótima:

*"E se a gente aproveitasse agora e já colocasse um gerador de PDF para imprimir a etiqueta, e também abrisse a câmera do celular para ler direto?"*

A tentação é enorme. O agente está ali, pronto, rápido e obediente. Se você pedir no chat, ele vai sair escrevendo código, alterando rotas, mexendo no frontend e talvez até pulando a especificação para te agradar o mais rápido possível. E é nesse instante que a disciplina do ciclo de vida quebra, não por culpa da IA, mas porque o próprio humano **furou o bloqueio** que ele mesmo construiu.

De nada adianta cercar o agente com regras rígidas se o humano trata as especificações como sugestão opcional no meio da fase de Construction. Quando uma funcionalidade nova entra pela janela no meio da obra, quatro rachaduras abrem ao mesmo tempo:

1. O contrato OpenAPI fica desatualizado em relação ao código real, quebrando a confiança para quem consome a API.
2. Os cenários BDD deixam de refletir o comportamento completo do sistema.
3. O teste de mutação e os evals passam a cobrir apenas metade da superfície real.
4. O próprio Harness perde a autoridade moral, porque o histórico do repositório passa a misturar decisões documentadas com puxadinhos de última hora.

A regra de ouro da **governança bilateral** é direta: o humano também é refém do processo. Ideias excelentes que surgem durante a homologação entram no backlog de evolução para cruzar a porta da frente no próximo ciclo (nova Spec em SDD -> novos cenários em BDD -> atualização de contrato em CDD -> testes em TDD -> implementação sob o Harness).

Aqui voltamos à metáfora do jardim que abriu este texto. Durante a obra estrutural, respeitamos as plantas do prédio para que a fundação não rache. Quando o sistema entra em **Operations -> Evolution**, voltamos a ser jardineiros: o software vai crescer, ganhar novas mudas e passar por podas contínuas. A diferença é que agora o jardim tem canteiros demarcados, sistema de irrigação e uma cerca que protege o solo tanto do trator acelerado da IA quanto dos nossos próprios impulsos de improviso.

## A Convergência das Plantas: como cada *DD virou o sistema rodando

Antes de olharmos o canteiro de obras do laboratório em execução, vale parar um minuto e enxergar o prédio inteiro de frente. Quem acompanhou os capítulos 02 a 07 separadamente pode ter tido a sensação de que produzimos muitos documentos antes de ver uma tela funcionando. Na etapa 08, cada um desses artefatos deixa de ser "papel" e vira uma engrenagem viva dentro do repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

A tabela abaixo mapeia a planta de engenharia desenhada em cada capítulo ao seu papel concreto na aplicação final:

| Capítulo / Disciplina | Analogia na Obra | Artefato Congelado no Repo | Como virou código vivo na Etapa 08 |
| :--- | :--- | :--- | :--- |
| **{% include post-ref.html ref_id="aidlc-02-ddd-dominio" text="Cap. 02: DDD" %}** | Planta baixa e conceito arquitetural | `docs/ddd/` (Linguagem Ubíqua, Agregado `LivroDeBordo`, eventos imutáveis) | Modelou o schema *append-only* `ledger_eventos` no PostgreSQL 16 (com trigger bloqueando `UPDATE`/`DELETE`) e manteve o domínio Java 25 isolado em `io.github.vndmtrx.frota.domain`. |
| **{% include post-ref.html ref_id="aidlc-03-sdd-especificacao" text="Cap. 03: SDD" %}** | Memorial descritivo e requisitos | `docs/sdd/` (Constituição, especificações, decisões de arquitetura) | Definiu os limites exatos da v1 (online-first resiliente com `Idempotency-Key`, JWT 15 min + Refresh 12h em Redis, princípio não-bloqueante com alertas para a gestão). |
| **{% include post-ref.html ref_id="aidlc-04-bdd-comportamento" text="Cap. 04: BDD" %}** | Checklist de vistoria da entrega | `docs/bdd/*.feature` (18 cenários Gherkin) | Deixou de ser texto estático e passou a rodar de verdade com **Cucumber** + JUnit Platform (`CucumberBddTest`) exercitando o backend real. |
| **{% include post-ref.html ref_id="aidlc-05-cdd-contratos" text="Cap. 05: CDD" %}** | Planta de encaixes e interfaces | `docs/cdd/openapi.yaml` (REST + HATEOAS + RFC 9457) | Permitiu que Backend (Spring Boot 4.2.1) e Frontend (Vue 3 + TypeScript) fossem construídos em paralelo sem adivinhar payloads, códigos de erro ou links `_links`. |
| **{% include post-ref.html ref_id="aidlc-06-tdd-testes" text="Cap. 06: TDD" %}** | Ensaio estrutural de carga | Testes unitários de domínio + Pitest | Preservado intacto sob write-lock (com apenas a extensão retrocompatível `LivroDeBordo.reconstituir(...)` coberta por 4 novos testes unitários); o agregado `LivroDeBordo` foi plugado na camada de aplicação mantendo **100% de cobertura de linha** e **97% de mutantes mortos** no Pitest. |
| **{% include post-ref.html ref_id="aidlc-07-edd-evals" text="Cap. 07: EDD" %}** | Planta de acabamento e ergonomia | `docs/edd/tokens.css`, Playwright e `evaluate_messages.py` | A SPA Vue 3 herdou `tokens.css` (paleta utilitária, alvos de toque de 44 px, fontes monoespaçadas tabulares) e passou pelas 3 camadas de evals. |
| **Cap. 08: Harness** | Canteiro de obras + fiscalização | `AGENTS.md`, `.agent/rules/`, `scripts/verify-harness.sh`, `ci.yml` | Integrou todas as plantas acima em uma rotina única executável localmente e no CI, garantindo que o sistema inteiro suba e passe de ponta a ponta. |

Olhar para essa tabela deixa claro por que o investimento inicial na fase de **Inception** (Capítulos 02 a 04) se pagou com juros na fase de **Construction** (Capítulos 05 a 08). Quando chegou a hora de escrever milhares de linhas de código de infraestrutura, segurança, API, mensageria e interface web, não houve uma única dúvida sobre regra de negócio: todas as decisões difíceis já estavam travadas nos artefatos.

## Laboratório: o Harness e a execução paralela no ledger de frota

Com a teoria assentada e as plantas conectadas, vamos ao laboratório real. Tudo o que descrevo nesta seção está versionado na tag anotada `cap-08-harness` do repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

### As 3 frentes em paralelo

Para provar na prática o paralelismo viabilizado por CDD e EDD, dividimos a construção em três frentes bem delimitadas, coordenadas sobre os contratos congelados dos capítulos anteriores:

```mermaid
flowchart TB
  subgraph Harness["Frente 1: Infra & Harness"]
    H1["AGENTS.md + .agent/rules/"]
    H2["scripts/verify-harness.sh + CI"]
    H3["docker-compose.yml (infra + --profile full)"]
  end

  subgraph Backend["Frente 2: Spring Boot 4.2.1 (Java 25)"]
    B1["Flyway + PostgreSQL 16 (append-only)"]
    B2["Security: Stub LDAP -> JWT + Refresh Redis"]
    B3["REST/HATEOAS (OpenAPI v1)"]
    B4["RabbitMQ -> Mailpit (alertas)"]
    B5["Cucumber (.feature) + JUnit 6 + Pitest"]
  end

  subgraph Frontend["Frente 3: Vue 3 + TS + Vite"]
    F1["Herda docs/edd/tokens.css"]
    F2["Mobile 390x844 (QR Code + Pátio)"]
    F3["Desktop 1280x800 (Auditoria + Retificação)"]
    F4["Playwright (Camadas 1 & 2)"]
  end

  Harness --> Backend
  Harness --> Frontend
  Frontend -->|OpenAPI v1| Backend
```

Cada frente entregou peças concretas sem invadir o território da outra:

- **Frente 1 (Infraestrutura e Harness):** substituiu o compose avulso por um `docker-compose.yml` unificado na raiz (subindo PostgreSQL 16, Redis 7, RabbitMQ e Mailpit `v1.34.0` por padrão, além de um `--profile full` opcional para rodar backend e frontend em contêineres), criou o `AGENTS.md`, as regras de governança em `.agent/rules/` (`write-locks.md` e `verification-gates.md`), o script único `scripts/verify-harness.sh` e o workflow `.github/workflows/ci.yml`.
- **Frente 2 (Backend Spring Boot 4.2.1 / Java 25):** preservou integralmente o núcleo de domínio do Capítulo 06 e construiu ao redor dele as migrations Flyway (`V1__init_ledger_schema.sql` com a tabela `ledger_eventos` *append-only*, índice `UNIQUE` em `idempotency_key` e trigger `impedir_mutacao_ledger_eventos()`, mais `V2__seed_demo_data.sql` com 3 perfis de demonstração e 2 veículos), a camada de segurança (`StubLdapAuthAdapter` emitindo JWT de 15 minutos + Refresh Token de 12 horas no Redis com rotação atômica em script Lua e detecção de reuso retornando `401 REFRESH_TOKEN_REUSE_DETECTED`), os controllers REST com Spring HATEOAS e erros em `application/problem+json` (RFC 9457[^10]), a mensageria no RabbitMQ publicada em `AFTER_COMMIT` e consumida para envio real de e-mail ao Mailpit, e a suíte **Cucumber**[^11] rodando todos os 18 cenários reais de `docs/bdd/*.feature`.
- **Frente 3 (Frontend Vue 3 + TypeScript + Vite):** construiu a SPA herdando `docs/edd/tokens.css`, com visão mobile-first (`390x844`) trazendo uma tela inicial de *"Simular leitura de QR Code"* em um toque (além das rotas diretas `/v/:veiculoId` e `/veiculos/:veiculoId`), formulários guiados pelos links `_links` HATEOAS, modal de confirmação explícita para lançamento imutável, bloqueio de `CNH_EXPIRADA` na saída e alerta não-bloqueante de divergência aritmética no abastecimento; e visão desktop (`1280x800`) em `/gestao` com tabela de auditoria, filtros, exportação CSV, modal de retificação encadeada e cadastro de veículos e condutores.

### A verificação única em ação

Ao final da integração, a rotina única do Harness (`scripts/verify-harness.sh`) executou cinco etapas determinísticas em sequência, devolvendo `Exit Code 0` com os seguintes resultados verificados:

| Etapa da Verificação | Comando Executado | Resultado Real (`cap-08-harness`) |
| :--- | :--- | :--- |
| **1. Backend + BDD** | `./mvnw test` | **73 testes executados, 0 falhas** (37 domínio + 1 contexto + 17 integração/Mailpit/concorrência + 18 Cucumber) |
| **2. Mutação (Pitest)** | `./mvnw pitest:mutationCoverage` | **100% line coverage (221/221)** e **97% mutantes mortos (72/74)** |
| **3. Build Frontend** | `npm run build` (`vue-tsc && vite build`) | **OK** (`43 modules transformed`, sem erros de tipo) |
| **4. EDD Visual + SPA** | `npx playwright test` | **4 passed** (`visual.spec.ts` x2 + `spa.spec.ts` x2)[^12] |
| **5. EDD Judge** | `python3 docs/edd/judge/evaluate_messages.py --dry-run` | **4/4 casos** alinhados com o gabarito humano |

### Bastidores reais: o que só o navegador ao vivo e o Harness pegaram

Seria desonesto contar essa história como se tudo tivesse saído perfeito de primeira. O valor real de um Harness aparece nos momentos em que algo dá errado e o sistema nos obriga a enxergar o problema antes do usuário final. Três episódios reais da nossa homologação ao vivo ilustram isso melhor do que qualquer discurso teórico:

1. **O badge que invadiu a coluna vizinha em `/gestao`:** Todos os testes de backend, mutação e build de TypeScript estavam verdes. Só quando abrimos o sistema rodando de verdade no navegador (na inspeção ao vivo da jornada desktop `1280x800`) vimos que o badge de alerta de divergência aritmética, por herdar `white-space: nowrap`, estava vazando horizontalmente por cima da coluna `Data/Hora` na tabela de auditoria. A correção foi pontual em `frontend/src/style.css` (`table td .badge` com quebra de linha controlada), mas sem a inspeção visual real esse defeito teria ido direto para produção.
2. **Os detalhes de linguagem na tela de gestão e o alerta do Playwright:** Na mesma revisão visual, notamos quatro textos técnicos demais para um gestor humano: valores aparecendo em centavos brutos em vez de `R$`, o rótulo cru `EventoRetificado` em vez de `Retificação`, status em caixa alta `ATIVO`/`INATIVO` e o UUID inteiro esticando a coluna de rota QR. Ajustamos os quatro pontos em `frontend/src/views/GestaoView.vue` e rodamos a rotina do Harness novamente. Na hora, `spa.spec.ts` falhou na linha 576 porque o teste esperava a string literal `'EventoRetificado'`. Em vez de ignorar o teste ou improvisar, o Harness nos obrigou a atualizar conscientemente a asserção do contrato da SPA e revalidar a suíte inteira até voltar a `4 passed`.
3. **O freio da evolução futura (onde o humano segurou o impulso):** Durante os testes manuais no navegador, surgiu uma ideia excelente: adicionar no painel `/gestao` um botão para gerar um **PDF imprimível com o QR Code do veículo** (para colar no painel do carro) e usar a **API nativa de câmera do navegador (`getUserMedia` / `BarcodeDetector`)** no celular para ler a etiqueta fisicamente. Em um projeto sem disciplina, teríamos pedido para o agente implementar isso na mesma hora. Seguindo a governança bilateral, fizemos o oposto: anotamos a demanda como **evolução planejada pós-v1**, mantendo a tag `cap-08-harness` 100% fiel às especificações congeladas nos capítulos anteriores.

### Como rodar e testar o sistema localmente

Se você quiser clonar o repositório na tag `cap-08-harness` e percorrer as quatro jornadas (condutor com CNH válida, bloqueio de CNH vencida, divergência aritmética disparando e-mail real no Mailpit e painel desktop de auditoria com retificação), o caminho é direto:

```bash
git clone https://github.com/vndmtrx/a-que-ponto-chegamos.git
cd a-que-ponto-chegamos
git checkout cap-08-harness

# 1. Sobe PostgreSQL 16, Redis 7, RabbitMQ e Mailpit
docker compose up -d

# 2. Roda a verificação completa do Harness
./scripts/verify-harness.sh
```

Para subir também a aplicação completa em modo de demonstração, basta iniciar o backend Spring Boot[^13] (`cd backend && ./mvnw spring-boot:run`) e o frontend Vue 3 (`cd frontend && npm install && npm run dev`). As credenciais de demonstração (`condutor.ok`, `condutor.vencido` e `gestao.frota`, senha `senha123`) e o roteiro de verificação estão documentados no `README.md` do repositório.

## Os Números Reais desta Construção

Falar de Harness Engineering sem abrir a fatura real da construção seria vender teoria pela metade. Por isso, abri o log integral da conversa que construiu a tag `cap-08-harness` e redigiu este capítulo (`transcript_full.jsonl`, registrando cada turno entre 23 e 24 de dezembro de 2026) e apliquei a mesma régua de auditoria que publiquei em {% include post-ref.html ref_id="antigravity-tokens-contexto-skills" text="Anatomia de um Prompt no Antigravity" %}[^14].

O contraste entre os dois estudos de caso diz mais sobre engenharia de contexto do que qualquer manual.

Naquele artigo anterior, eu fiz a autópsia de três dias em que a cota derreteu com 22,3 milhões de tokens de *input* não cacheado. O maior vilão daquela semana (o Caso B, uma única conversa de revisão de texto de um capítulo de Machine Learning) acumulou 365 turnos, sofreu **70 trocas de modelo** dentro da mesma thread, chegou a um pico de **497.249 tokens** em um único turno e gerou **35 turnos individuais** com mais de 100 mil tokens não cacheados cada. Aplicando a mesma fórmula de **custo equivalente ponderado** daquele estudo (`1x` por token de *input* não cacheado, `4x` por *output* e `0,05x` por *cache read* no Gemini 4+), aquela única conversa de revisão de texto custou **18.000.442** unidades equivalentes.

Agora olhe o que aconteceu quando aplicamos as técnicas daquele artigo junto com o Harness deste capítulo para construir um sistema full-stack completo (PostgreSQL + Flyway + Redis + RabbitMQ + Mailpit + Spring Boot 4.2.1 + 18 cenários Cucumber + Pitest 97% + Vue 3 + TypeScript + Playwright + CI):

| Métrica Verificada no Log | Caso B Anterior (Revisão de Texto) | Construção Atual (`cap-08-harness`) |
| :--- | ---: | ---: |
| **Turnos de modelo** | 365 | **629** (`616` respostas + `13` checkpoints) |
| **Mensagens do usuário** | 85 | **166** |
| **Trocas de modelo na thread** | 70 | **2** (`hydrogen-low` -> `neon-medium` -> `neon-low`) |
| **Compactações (`/compact`)** | 1 (tardia) | **13** (nos marcos salvos em disco) |
| **Pico de janela em 1 turno** | 497.249 tokens | **192.914 tokens** |
| **Turnos > 100k não cacheados** | 35 | **2** |
| **Input não cacheado** | 12.945.579 | **2.816.355** |
| **Output gerado** | 335.063 | **559.434** |
| **Cache Read** | 74.292.217 | **49.330.248** (**94,60%** de *cache hit*) |
| **Custo equiv. ponderado** | **18.000.442** | **7.520.603** (**41,8%** do caso anterior) |

Mesmo rodando **72% mais turnos** (629 contra 365) e gerando **67% mais output** (559 mil tokens contra 335 mil) para entregar um backend, um frontend, infraestrutura Docker, suítes de testes completas e toda a auditoria final da série, a thread principal consumiu **pouco mais de 41% do custo equivalente ponderado** daquela conversa antiga de revisão de texto.

> [!NOTE] Transparência metodológica sobre subagentes
> Os números da tabela acima medem o log integral da thread coordenadora (`transcript_full.jsonl`) até o 13º `/compact`, que encerra este capítulo. Ao longo da sessão, a coordenadora também acionou **17 subagentes** via `invoke_subagent` (incluindo frentes paralelas e auditorias), que rodam em contextos isolados e descartáveis não somados nesse arquivo. O ponto central da comparação continua de pé: manter a thread principal limpa, com 94,60% de *cache hit* e sem explosão de janela, é o que impede o custo quadrático de *prefill* que destruiu a cota no estudo anterior.

A distribuição das **732 chamadas de ferramentas** executadas na thread principal também mostra o perfil real de um trabalho guiado por Harness: `run_command` liderou com **194 execuções** (testes, builds, Docker, Git e verificações), seguido por `edit_file` (**164**), `read_file` (**111**), `write_file` (**62**), `ask_question` (**61**), `update_steps` (**59**), `update_focus` (**44**), `invoke_subagent` (**17**), `search_web` (**15**), `send_message` (**4**) e `search_marketplace` (**1**). O agente passou mais tempo rodando comandos determinísticos de verificação no terminal do que escrevendo arquivos novos.

Cinco técnicas documentadas em {% include post-ref.html ref_id="antigravity-tokens-contexto-skills" text="Anatomia de um Prompt no Antigravity" %}[^14] explicam por que a conta não explodiu desta vez:

1. **Disciplina de modelo único preservando o KV Cache:** em vez de ficar alternando modelos no seletor a cada passo, 94,0% dos turnos rodaram no mesmo modelo (`gemini-4-neon-low`), com apenas duas transições registradas em dois dias. O resultado foi uma taxa de **94,60% de leitura de cache**, derrubando os turnos acima de 100k não cacheados de 35 para apenas 2.
2. **Higiene de `/compact` nos marcos em disco:** em vez de deixar a janela inflar até quase 500 mil tokens, rodamos **13 compactações** estratégicas sempre depois de consolidar código, planos ou rascunhos em arquivo. O teto máximo da janela nunca passou de 192.914 tokens.
3. **Trabalho mecânico fora do prompt:** nenhum turno foi queimado pedindo para o modelo "verificar mentalmente" se o código compilava ou se o post respeitava as 16 invariantes do blog. `scripts/verify-harness.sh` e `lint_post.py` rodaram no terminal, devolvendo apenas o veredito curto.
4. **Alinhamento antes da edição:** `/grill-me`, `/plan` e `ask_question` (61 interações curtas de decisão) resolveram ambiguidades de escopo e de interface antes de gerar centenas de linhas descartáveis.
5. **Isolamento de carga pesada em subagentes:** leituras extensas e frentes paralelas (`/teamwork` e `invoke_subagent`) aconteceram em contextos descartáveis que devolveram apenas o resumo consolidado para a thread principal.

## O ciclo fechado, uma mea culpa e o próximo passo

Quando olhamos para o repositório na tag `cap-08-harness`, o ganho não é só ter um sistema de livro de bordo rodando em Docker com backend Java 25, frontend Vue 3, 73 testes automatizados, 97% de mutação no domínio e 4 testes visuais/E2E verdes. O ganho real é **repetibilidade**. Qualquer pessoa (ou qualquer agente) que clonar o projeto hoje encontra as plantas congeladas, o mapa em `AGENTS.md`, as travas de escrita e um único comando que prova em poucos minutos se tudo continua de pé.

Agora, antes de fechar a tampa, cabe uma *mea culpa* honesta.

Eu não quero que vocês saiam deste post achando que o produto ficou magicamente pronto. Não ficou. Eu mesmo olhei a aplicação rodando e vi várias situações visuais que quero ajustar, telas que poderiam ser mais limpas e fluxos que eu desenharia de outra forma se fosse refinar com calma. Só que aqui nós fizemos a planta na caneta antes, e o produto final representa fielmente aquela decisão. Fizemos assim de propósito, para vocês verem um software real nascer de ponta a ponta sem que eu colocasse a mão em uma única linha de código (ok, talvez um retoque pontual lá na fase do TDD, mas o ponto se mantém).

E é justamente aí que volta a tese que levantamos lá no começo da série: o conhecimento latente de uma LLM não é o mesmo que o nosso. O que está óbvio na sua cabeça não existe para o modelo até virar artefato explícito. Por isso, a comunicação deixa de ser um detalhe de processo e vira o fator decisivo do resultado.

Todo esse ritual documental que atravessamos nos últimos capítulos (e sim, é bastante burocracia antes de escrever a primeira linha da aplicação) segue a mesma lógica de levantar um prédio: ninguém sai empilhando tijolo enquanto ainda está discutindo a planta; primeiro se desenha a planta, aprova-se e só depois se executa a obra. O irônico é que essa documentação toda, que durante décadas foi tratada como um fardo insuportável pelas equipes de engenharia de software, de repente se tornou a melhor ferramenta do nosso ofício. Ela é o que nos permite delegar para a LLM o trabalho braçal mais pesado (me desculpe, LLM, prometo que não é de propósito) enquanto nós ficamos onde realmente fazemos diferença: no nível conceitual, decidindo o que construir e fiscalizando se a obra bate com o projeto.

Com isso, encerramos a trilha estrutural da fase de **Construction**. A obra está de pé, empacotada para produção e coberta por verificações automáticas. Nos próximos posts, seguimos essa continuação natural para o terreno de **Operations**, onde a conversa muda de construir o sistema para endurecê-lo, modelar ameaças e mantê-lo vivo fora do casulo de desenvolvimento.

## Referências

[^1]: **Você não é um Engenheiro de Software** {*Eduardo N. S. R., Ago/2024*} ({% include post-ref.html ref_id="jardineiro-software" text="Link" %})

[^2]: **A Catedral, o Bazar e o Jardim** {*Eduardo N. S. R., Mai/2026*} ({% include post-ref.html ref_id="catedral-bazar-jardim" text="Link" %})

[^3]: **Continuous Integration** {*Martin Fowler, 2006 / revisado*} ([Link](https://martinfowler.com/articles/continuousIntegration.html))

[^4]: **Building Effective Agents** {*Anthropic Engineering, Dez/2024*} ([Link](https://www.anthropic.com/engineering/building-effective-agents))

[^5]: **Effective Harnesses for Long-Running Agents** {*Anthropic Engineering, Nov/2025*} ([Link](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents))

[^6]: **AGENTS.md Specification** {*AGENTS.md Open Format*} ([Link](https://agents.md/))

[^7]: **GitHub Actions Documentation** {*GitHub Docs*} ([Link](https://docs.github.com/en/actions))

[^8]: **Continuous Delivery** {*Jez Humble & David Farley*} ([Link](https://continuousdelivery.com/))

[^9]: **Accelerate: The Science of Lean Software and DevOps** {*Nicole Forsgren, Jez Humble & Gene Kim, IT Revolution, 2018*} ([Link](https://itrevolution.com/product/accelerate/))

[^10]: **RFC 9457: Problem Details for HTTP APIs** {*IETF, Jul/2023*} ([Link](https://www.rfc-editor.org/rfc/rfc9457))

[^11]: **Cucumber Documentation** {*SmartBear / Cucumber*} ([Link](https://cucumber.io/docs/cucumber/))

[^12]: **Playwright Documentation** {*Microsoft Playwright*} ([Link](https://playwright.dev/docs/intro))

[^13]: **Spring Boot Reference Documentation** {*Broadcom / Spring*} ([Link](https://docs.spring.io/spring-boot/reference/))

[^14]: **Anatomia de um Prompt no Antigravity** {*Eduardo N. S. R., Dez/2026*} ({% include post-ref.html ref_id="antigravity-tokens-contexto-skills" text="Link" %})
