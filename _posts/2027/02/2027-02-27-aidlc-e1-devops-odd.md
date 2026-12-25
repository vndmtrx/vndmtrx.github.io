---
layout: post
title: "Operations, DevOps e ODD: observabilidade e resiliência em produção"
subtitle: "Do código que passa no CI ao sistema que sobrevive a falhas reais com fail-fast, Correlation ID, healthchecks e failover"
author:
  - "Eduardo N. S. R."
date: 2027-02-27 09:00:00 GMT-3
ref_id: aidlc-e1-devops-odd
permalink: /tutoriais/ciclo-de-vida-ia/e1-devops-odd/
category: Tutoriais
series: Ciclo de Vida de Software na Era da IA
tags: [DevOps, Observabilidade, ODD, Engenharia de Software, Docker, Nginx]
cite: true
mermaid: true
published: true
---

Obra entregue sem habite-se não recebe morador. No capítulo anterior, amarramos todas as plantas do prédio, ligamos a energia do canteiro e provamos que a estrutura para em pé de ponta a ponta. Só que prédio pronto no papel e aprovado na vistoria de construção ainda precisa de quadro de disjuntores identificado, gerador redundante para quando a rede da rua cair e painel de telemetria para avisar antes que a bomba d'água queime no domingo de madrugada. Em software, essa fronteira tem nome: Operations.

> [!NOTE] Nota da Série
> Este é o **Extra E1** da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Operations (Operações). Como laboratório contínuo, aplicamos cada disciplina no repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

Se no {% include post-ref.html ref_id="aidlc-08-harness-implementacao" text="Capítulo 08" %} cruzamos a fronteira entre **Construction** e **Operations**, aqui entramos com os dois pés na fase de operações do AI-DLC, fechando a ponte prática com o mapa geral que traçamos lá no {% include post-ref.html ref_id="aidlc-01-dlcs-ao-ai-dlc" text="Capítulo 01" %}. A construção com agentes de IA acelera brutalmente a velocidade com que funcionalidades novas nascem, mas também multiplica o risco de colocar em produção um sistema opaco, frágil e impossível de diagnosticar quando o tráfego real começa a bater na porta.

Antes de abrir o código, vale separar o que é disciplina universal de operações, DevOps e *Observability-Driven Development* (ODD) do que é aplicação concreta. Primeiro, construímos a base teórica independente de stack (cultura operacional, infraestrutura como código, os três pilares da observabilidade, configuração *fail-fast*, *statelessness* e alta disponibilidade). Na reta final, abrimos o laboratório real na tag `cap-09-devops` para ver cada peça rodando em contêineres, com prova de balanceamento *round-robin* e *failover* em *runtime*.

{% include toc.html %}

## Por que software pronto ainda não é software operável

Existe um abismo entre o código que fica verde no pipeline de integração contínua e o sistema que aguenta seis meses de produção sem acordar ninguém às três da manhã. No ambiente de desenvolvimento, o banco de dados está vazio, a rede tem latência próxima de zero, existe um único usuário clicando com paciência e ninguém desliga o servidor no meio de uma transação.

Produção é o oposto exato disso.

Na vida real, o disco enche, uma variável de ambiente some depois de uma atualização de rotina, um nó do cluster reinicia sem aviso, um cliente manda duas requisições idênticas em 40 milissegundos por causa de sinal 4G instável e uma dependência externa começa a responder em 12 segundos em vez de 80 milissegundos. Se o software foi desenhado apenas para passar nos testes unitários e rodar na máquina do desenvolvedor, ele até sobe. Só que quebra em silêncio ou morre sem deixar rastro útil para quem precisa consertar o estrago.

Foi para fechar esse abismo que nasceu o movimento DevOps[^1]. Durante décadas, desenvolvimento e operações funcionaram como dois departamentos separados por um muro: um time era medido por quantas *features* jogava por cima do muro; o outro, por quantos dias o servidor ficava de pé sem cair. Quando o time de desenvolvimento entregava um pacote sem *healthcheck* e sem logs rastreáveis, a equipe de operações travava o deploy por semanas para se proteger.

DevOps não é um cargo, não é o nome novo do time de infraestrutura e muito menos um arquivo YAML solto no repositório.

Na prática, DevOps é a eliminação desse muro por meio de responsabilidade compartilhada e automação determinística: quem escreve o código também projeta como ele será empacotado, configurado, monitorado e recuperado quando falhar. As pesquisas do programa DORA (*DevOps Research and Assessment*) mostram há anos que times de alta performance não escolhem entre velocidade de entrega e estabilidade; eles conquistam ambas ao mesmo tempo porque automatizam o caminho até a produção e reduzem o tempo médio de detecção e recuperação de falhas[^2].

Para que essa automação funcione sem depender de memória humana, entram dois pilares irmãos: Infraestrutura como Código (IaC) e GitOps.

> [!NOTE] O que significam IaC e GitOps?
> **IaC (*Infrastructure as Code*)** é a prática de declarar servidores, redes, filas, bancos, políticas e orquestração de contêineres em arquivos versionáveis e reprodutíveis, em vez de configurá-los clicando em painéis web ou rodando comandos avulsos via SSH. **GitOps** leva essa ideia um passo adiante: o repositório Git passa a ser a única fonte de verdade do estado desejado do ambiente, e qualquer alteração em produção nasce de um *commit* revisado, auditável e reversível.

Quando você evita o chamado "servidor floco de neve" (*snowflake server*, aquela máquina única que alguém ajustou na mão em 2023 e ninguém tem coragem de reiniciar), o ambiente inteiro passa a ser descartável e reproduzível. Com agentes de IA no fluxo, isso pesa ainda mais: se o ambiente de execução está declarado em código junto da aplicação, o próprio agente (e qualquer pessoa nova no time) consegue subir uma réplica fiel da topologia de produção localmente, testar uma hipótese e destruir tudo em segundos sem medo de quebrar o servidor compartilhado.

## Observability-Driven Development e os três pilares

Testes automatizados respondem se o sistema cumpre o que você previu antes do deploy. Observabilidade responde o que está acontecendo lá dentro quando algo que você nunca previu resolve acontecer em produção.

Essa distinção está no coração do *Observability-Driven Development* (ODD), conceito popularizado por Charity Majors, Liz Fong-Jones e George Miranda[^3], e aprofundado por Cindy Sridharan em seus estudos sobre sistemas distribuídos. Em vez de tratar logs e métricas como um remendo colado depois do primeiro incidente grave, o ODD trata a telemetria como requisito de primeira classe durante o próprio desenvolvimento. Você não termina uma funcionalidade quando o código compila; você termina quando ela emite sinais suficientes para que qualquer engenheiro consiga responder perguntas novas sobre o comportamento dela sem precisar fazer um novo deploy só para adicionar `console.log` ou `System.out.println`.

Muita gente confunde monitoramento com observabilidade, como se fossem sinônimos modernos para a mesma tela cheia de gráficos. Não são.

Monitoramento trabalha sobre o território dos **desconhecidos conhecidos** (*known unknowns*): você já sabe de antemão que a CPU pode bater 90%, que o disco pode passar de 85% ou que a fila pode acumular mensagens, então cria alertas fixos para esses limiares[^4]. Observabilidade entra quando o alerta dispara (ou quando um usuário reclama de lentidão sem nenhum alerta disparar) e você precisa investigar **desconhecidos desconhecidos** (*unknown unknowns*): por que apenas requisições de um determinado perfil, passando por uma réplica específica, às terças-feiras de manhã, estão levando 4 segundos para responder?

Para responder a esse tipo de pergunta sem chutar, a engenharia de sistemas apoia-se nos três pilares clássicos da telemetria, frequentemente unificados hoje sob padrões abertos como o OpenTelemetry[^5]:

| Pilar | O que responde | Onde brilha | Onde falha se usado sozinho |
| :--- | :--- | :--- | :--- |
| Logs estruturados | O que aconteceu em um evento específico | Contexto detalhado de erros, auditoria e fluxo de negócio | Caro para agregar em escala e ruim para enxergar tendências globais |
| Métricas | Quanto e com que frequência algo acontece | Alertas de latência (p95/p99), taxa de erro, saturação e tendências | Mostra o sintoma, mas raramente aponta a causa raiz de um pedido específico |
| Traces distribuídos | Por onde uma requisição passou e quanto tempo gastou em cada salto | Gargalos entre serviços, queries lentas e chamadas em cascata | Exige instrumentação e amostragem cuidadosa para não explodir custo |

Um erro clássico de equipes iniciantes é despejar linhas de texto livre no `stdout` achando que isso é observabilidade. Quando duas réplicas estão atendendo cem requisições concorrentes por segundo, uma linha solta dizendo `Erro ao conectar no banco` não serve para nada. De qual requisição veio esse erro? Qual usuário estava tentando fazer o quê? Quanto tempo a chamada levou antes de falhar? Passou pelo proxy ou morreu no meio do caminho?

É aí que entra o **Correlation ID** (ou identificador de correlação).

> [!NOTE] O que são Correlation ID e MDC?
> **Correlation ID** é um identificador único (geralmente um UUID) associado a uma requisição logo na borda de entrada do sistema e propagado por todas as camadas internas, chamadas HTTP, filas e respostas. No ecossistema Java, com a fachada de logs **SLF4J** (*Simple Logging Facade for Java*), o **MDC (*Mapped Diagnostic Context*)** é uma estrutura ligada à *thread* de execução que guarda esse identificador e o injeta automaticamente em cada linha de log emitida durante o processamento daquele pedido, sem precisar passá-lo manualmente como parâmetro para todos os métodos.

Com logs estruturados carregando carimbo de tempo ISO-8601, nível de severidade, nome da *thread*, `correlationId` e logger, você transforma um mar de texto ilegível em uma trilha rastreável. Se o cliente recebe um erro HTTP 500 e envia o cabeçalho `X-Correlation-Id` retornado na resposta, você faz um único filtro nos logs e reconstrói toda a história daquela requisição exata em segundos.

No pilar de métricas, dois métodos práticos evitam que você construa painéis cheios de números inúteis: o método **RED** para serviços orientados a requisições (*Rate*, *Errors*, *Duration*) e o método **USE** para recursos de infraestrutura (*Utilization*, *Saturation*, *Errors*). Medir a média de latência engana; o que importa para quem usa o sistema são os percentis altos (p95 e p99), porque é ali que moram os travamentos reais.

> [!TIP] Mas Dudu, eu preciso subir Prometheus, Grafana, Loki e Jaeger no primeiro dia do projeto?
> Não. Tentar montar uma pilha completa de observabilidade antes mesmo de a aplicação ter usuários reais é a receita mais rápida para gastar duas semanas afinando dashboards enquanto o produto não sai do lugar. Comece pelo que entrega 80% do valor com quase zero atrito: logs limpos em `stdout` com `Correlation ID` obrigatório, *healthcheck* real que testa o estado do processo e métricas básicas expostas de forma segura. Quando o volume e a topologia justificarem, coletar esses sinais com OpenTelemetry, Prometheus ou Loki vira uma evolução natural, não uma reescrita desesperada.

O segredo do ODD não está na quantidade de ferramentas caras no seu cluster, mas no hábito de instrumentar a aplicação desde o primeiro dia para que ela conte a verdade sobre si mesma.

## Configuração fail-fast, segredos e processos stateless

Boa parte dos incidentes de produção não nasce de um algoritmo sofisticado que deu errado. Nasce de configuração errada.

Uma senha de banco que ficou com o valor de desenvolvimento, uma chave de assinatura JWT (*JSON Web Token*) vazia, um endereço de servidor SMTP (*Simple Mail Transfer Protocol*) apontando para lugar nenhum ou um arquivo de sessão salvo no disco local do contêiner que some no primeiro reinício derrubam sistemas inteiros em segundos. Para evitar esse tipo de acidente, a metodologia *The Twelve-Factor App* consolidou há mais de uma década duas regras que continuam sendo lei em contêineres ou nuvem[^6]: separar configuração do código (Fator III) e executar a aplicação como processos sem estado (Fator VI).

No Fator III, tudo o que varia entre ambientes (credenciais de banco, chaves criptográficas, origens CORS (*Cross-Origin Resource Sharing*), endereços de filas e serviços externos) entra por variáveis de ambiente ou cofre de segredos, nunca chumbado no código-fonte nem versionado no Git. O repositório guarda apenas um arquivo de exemplo (como `.env.prod.example`) documentando quais variáveis existem, sem nenhum segredo real dentro.

Só que separar a configuração não basta.

Se a aplicação aceita subir com valores faltando ou com *fallbacks* inseguros, o problema só muda de lugar. Imagine um backend que, ao não encontrar `JWT_SECRET`, assume em silêncio uma string padrão como `"dev-secret-123"`. O deploy parece um sucesso, o contêiner sobe verde e você acaba de colocar produção no ar com uma chave pública conhecida por qualquer pessoa que leia o repositório. Pior ainda é quando o erro só estoura horas depois: o serviço sobe sem a configuração do servidor de e-mail, passa nos testes iniciais e só explode quando o primeiro usuário tenta recuperar a senha na sexta-feira à noite.

A resposta de engenharia para isso chama-se **fail-fast** (falhar rápido).

Se uma variável obrigatória de produção não foi fornecida, a aplicação deve recusar-se a iniciar na hora, imprimir uma mensagem clara indicando qual chave faltou e encerrar o processo com código de saída diferente de zero. Falhar no segundo zero do boot, diante do engenheiro ou do orquestrador que acompanha o deploy, é muito mais barato e seguro do que falhar em silêncio meia hora depois diante do usuário final.

Essa mesma lógica vale para as respostas de erro HTTP em produção. Em desenvolvimento, devolver *stacktrace* completo e detalhes internos de exceção na resposta JSON ajuda a depurar rápido. Em produção, devolver *stacktrace* para o cliente entrega de bandeja versões de bibliotecas, nomes de classes, trechos de SQL e estrutura interna para qualquer atacante curioso. O erro detalhado vai para o log interno (amarrado ao `Correlation ID`); para o cliente, vai apenas uma resposta limpa e padronizada.

O segundo pilar dessa seção é a **execução stateless** (Fator VI).

Um processo *stateless* não guarda memória durável dentro da própria instância. Sessões de usuário, tokens de atualização, chaves de idempotência, caches compartilhados e arquivos enviados não moram na memória RAM nem no disco efêmero da réplica; moram em serviços de apoio compartilhados, como PostgreSQL, Redis, filas de mensagens ou *object storage*.

Por que isso é inegociável para operações? Porque permite tratar réplicas como **gado, não como bichos de estimação** (*cattle, not pets*). Se a instância `api-1` começar a vazar memória ou precisar ser substituída por uma versão nova, você mata a instância e sobe outra. Nenhuma sessão cai, nenhum usuário perde o login, nenhuma requisição de *retry* duplica uma gravação no banco. Enquanto existir estado preso na memória local de um único servidor, você não consegue escalar em múltiplas réplicas sem recorrer a gambiarras frágeis como *sticky sessions* no balanceador de carga.

## Healthchecks reais, balanceamento de carga e failover

Ter duas réplicas *stateless* rodando em paralelo não garante alta disponibilidade se ninguém souber dizer qual delas está viva, qual está pronta para receber tráfego e como tirar uma instância doente de rotação automaticamente.

O primeiro cuidado é entender o que um *healthcheck* realmente precisa testar. Em sistemas modernos, costuma-se distinguir duas perguntas diferentes: o processo está vivo (*liveness*) ou travou em *deadlock*? E o processo está pronto para receber tráfego real (*readiness*), com banco conectado e migrações aplicadas? Um endpoint ingênuo que apenas devolve `200 OK` estático sem verificar nada pode mentir para o orquestrador durante uma queda de conexão com o banco ou enquanto a aplicação ainda está terminando de subir.

Ao mesmo tempo, existe um risco de segurança muito comum ao habilitar ferramentas de diagnóstico (como o Spring Boot Actuator ou endpoints similares em outras stacks): abrir demais a porta. Expor `/actuator/health` para o orquestrador checar se o serviço está `UP` faz todo sentido; deixar `/actuator/env`, `/actuator/beans`, `/actuator/mappings` ou `/actuator/heapdump` acessíveis sem autenticação é um presente para invasores, porque esses endpoints revelam variáveis de ambiente, rotas internas e até segredos em memória[^7]. A regra operacional é simples: superfície mínima exposta, sem detalhes internos abertos a clientes anônimos (`show-details: never`), e tudo o que não for estritamente necessário bloqueado por padrão.

Com as réplicas saudáveis e *stateless*, entra o **balanceador de carga** (ou *reverse proxy*) na frente do pool. O fluxo abaixo resume a topologia clássica de alta disponibilidade em camada de aplicação:

```mermaid
flowchart TB
  C["Cliente HTTP\n(Navegador / App)"] --> LB["Proxy Reverso / Load Balancer\n(Nginx / HAProxy)"]
  LB -->|"Round-robin"| B1["Réplica api-1\n(Stateless + /health)"]
  LB -->|"Round-robin"| B2["Réplica api-2\n(Stateless + /health)"]
  B1 --> DB[("Banco Relacional\n(Estado Durável)")]
  B2 --> DB
  B1 --> RD[("Cache / Sessão\n(Em Memória)")]
  B2 --> RD
  B1 --> MQ["Mensageria\n(Fila Assíncrona)"]
  B2 --> MQ

  style C stroke-width:3px
  style LB stroke-width:3px
  style B1 stroke-width:3px
  style B2 stroke-width:3px
  style DB stroke-width:3px
  style RD stroke-width:3px
  style MQ stroke-width:3px
```

Repare em dois detalhes arquiteturais que fazem diferença enorme na operação diária:

Primeiro, as réplicas de backend não expõem suas portas diretamente para fora da rede interna. Todo o tráfego entra por um único ponto controlado (o proxy reverso), que centraliza cabeçalhos de encaminhamento (`X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`), política de borda e roteamento entre arquivos estáticos do frontend e chamadas `/api/`.

Segundo, o proxy distribui as requisições entre os servidores saudáveis do `upstream` (por padrão, em *round-robin*, alternando uma requisição para cada réplica)[^8]. Se uma réplica cai, trava ou para de responder na rede, o proxy detecta a falha de conexão na tentativa de encaminhamento e redireciona a requisição para o próximo nó saudável do pool sem que o usuário final perceba queda de serviço. Esse mecanismo de **failover passivo** não substitui um orquestrador completo como Kubernetes em ambientes de grande escala, mas já elimina o ponto único de falha na camada de aplicação com uma fração da complexidade.

Para fechar a conta da resiliência no arranque, o orquestrador de contêineres também precisa respeitar a ordem real de prontidão. Não adianta dizer apenas "inicie a API depois do banco", porque o contêiner do banco inicia em meio segundo enquanto o motor ainda está inicializando o disco e recusando conexões TCP. Quando você usa `healthcheck` real combinado com `depends_on` condicionado a `service_healthy`[^9], a aplicação só sobe depois que banco, cache e mensageria provaram que estão aceitando conexões, e o proxy de borda só sobe depois que as réplicas passaram no endpoint de saúde.

## Laboratório: operações, ODD e alta disponibilidade no ledger de frota

Agora saímos da teoria universal e abrimos o capô do repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos) na tag `cap-09-devops` (commit `e788836`). O objetivo aqui não foi transformar o projeto em um cluster Kubernetes gigante, mas aplicar cada fundamento que acabamos de discutir de forma enxuta, verificável em *runtime* e reproduzível com um único comando local.

### Configuração fail-fast e operação via Makefile

O ponto de entrada operacional do repositório ficou concentrado no `Makefile`, que padroniza os comandos de desenvolvimento, build, verificação do harness e subida em modo empacotado (`prod-up`, `prod-down` e `build`). O detalhe mais importante está na trava *fail-fast* do alvo `prod-up`:

```makefile
prod-up: ## Sobe todo o stack empacotado em containers (profile full)
	@test -f .env || (echo "ERRO: arquivo .env não encontrado. Execute: cp .env.prod.example .env e preencha os segredos." && exit 1)
	docker compose --profile full up -d --build

prod-down: ## Encerra todos os containers do stack completo
	docker compose --profile full down

build: ## Empacota o JAR do backend e o bundle estático do frontend
	cd backend && ./mvnw -B clean package -DskipTests
	cd frontend && npm ci && npm run build
```

Se alguém tentar subir o ambiente empacotado sem antes copiar `.env.prod.example` para `.env` e preencher os segredos (`DB_PASSWORD`, `RABBITMQ_PASSWORD`, `JWT_SECRET` com no mínimo 32 bytes, `CORS_ALLOWED_ORIGINS` e credenciais de SMTP), o comando aborta imediatamente antes mesmo de acionar o Docker Compose.

A segunda camada de proteção fica dentro do próprio Spring Boot, no arquivo `backend/src/main/resources/application-prod.yaml`. Diferente do perfil `dev`, onde existem valores padrão convenientes para rodar localmente sem atrito, o perfil `prod` exige que todas as variáveis sensíveis venham do ambiente sem *fallback* silencioso e desliga qualquer vazamento de detalhes internos nas respostas HTTP de erro:

```yaml
spring:
  datasource:
    url: ${DB_URL}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
  rabbitmq:
    host: ${RABBITMQ_HOST}
    port: ${RABBITMQ_PORT:5672}
    username: ${RABBITMQ_USER}
    password: ${RABBITMQ_PASSWORD}
  # ... (bloco spring.mail omitido por concisão)

server:
  error:
    include-stacktrace: never
    include-message: never
    include-binding-errors: never

frota:
  security:
    jwt-secret: ${JWT_SECRET}
    cors-allowed-origins: ${CORS_ALLOWED_ORIGINS}
  mail:
    from: ${MAIL_FROM}
```

Se `JWT_SECRET` ou `DB_PASSWORD` não estiverem definidos quando o perfil `prod` subir diretamente pelo Spring, o contexto falha no boot e encerra a JVM na hora. (No `docker-compose.yml` ainda existem *fallbacks* de conveniência pensados para a infraestrutura de desenvolvimento, e o alvo `make prod-up` exige um arquivo `.env` explícito antes de acionar o Compose, pressupondo que todas as variáveis obrigatórias foram preenchidas a partir de `.env.prod.example`.)

### Superfície mínima no Actuator e Correlation ID

Na frente de ODD, adicionamos o `spring-boot-starter-actuator` com exposição restrita ao mínimo necessário no mesmo `application-prod.yaml`:

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      show-details: never

logging:
  pattern:
    console: "%d{yyyy-MM-dd'T'HH:mm:ss.SSSXXX} %-5level [%thread] [%X{correlationId:--}] %logger{36} - %msg%n"
```

No `SecurityConfig`, apenas `GET /actuator/health` (e seus subcaminhos) foi liberado para que o *healthcheck* dos contêineres funcione sem precisar de token JWT; qualquer outra rota não mapeada cai no bloqueio padrão (`anyRequest().denyAll()`). Além disso, a política de CORS passou a aceitar e expor o cabeçalho `X-Correlation-Id` para que o frontend consiga ler o identificador devolvido pela API. Validamos esse comportamento diretamente em *runtime* contra o ambiente rodando:

- `GET /actuator/health` devolveu `200 OK` com `{"status":"UP"}` (sem expor detalhes internos de banco ou disco).
- `GET /actuator/env` devolveu `401 Unauthorized`.
- `GET /actuator/beans` devolveu `401 Unauthorized`.

Para a rastreabilidade ponta a ponta, entrou um filtro HTTP dedicado (`CorrelationIdFilter`, com `@Order(Ordered.HIGHEST_PRECEDENCE)`) para o cabeçalho `X-Correlation-Id`. Quando a requisição chega com `X-Correlation-Id` preenchido, o filtro valida o formato contra uma expressão regular segura (`^[A-Za-z0-9._-]{1,128}$`) para bloquear injeção de quebras de linha nos logs (*log injection*). Se o valor for válido, ele é preservado; se vier ausente ou malformado, o filtro gera um UUID novo. Esse identificador é colocado no MDC do SLF4J (aparecendo automaticamente entre colchetes no padrão `[%X{correlationId:--}]` de cada linha de log), devolvido no cabeçalho de resposta `X-Correlation-Id` e limpo no bloco `finally` para não contaminar outras requisições que reutilizem a mesma *thread* do pool.

### Duas réplicas, Nginx e prova de failover em runtime

Para provar na prática que a API é *stateless* (com Refresh Tokens e checagem rápida de idempotência no Redis, e eventos persistidos no PostgreSQL), o `docker-compose.yml` usa uma âncora YAML (`x-backend: &backend-common`) para instanciar duas réplicas idênticas: `backend-1` e `backend-2`. Como ambas sobem em paralelo assim que o PostgreSQL fica saudável, o Flyway coordena as migrações usando *advisory locks* do próprio PostgreSQL, evitando condição de corrida na tabela `flyway_schema_history`. Nenhuma das duas réplicas expõe a porta `8080` no host; ambas ficam isoladas na rede interna do Compose e só são marcadas como saudáveis quando o *healthcheck* real confirma `"status":"UP"` em `/actuator/health`:

```yaml
x-backend: &backend-common
  profiles: ["full"]
  build:
    context: ./backend
    dockerfile: Dockerfile
  # ... (bloco environment omitido por concisão)
  depends_on:
    postgres:
      condition: service_healthy
    redis:
      condition: service_healthy
    rabbitmq:
      condition: service_healthy
    mailpit:
      condition: service_healthy
  healthcheck:
    test: ["CMD-SHELL", "curl -fsS http://localhost:8080/actuator/health | grep -q '\"status\":\"UP\"'"]
    interval: 10s
    timeout: 5s
    retries: 12
    start_period: 25s
```

Na ponta de entrada, o serviço `frontend` só sobe quando `backend-1` e `backend-2` atingem o estado `service_healthy`. Dentro dele, o `frontend/nginx.conf` serve o bundle estático do Vue 3 e faz proxy reverso de `/api/` para o pool `backend_pool`, adicionando o cabeçalho `X-Upstream` para tornar visível qual réplica atendeu cada chamada:

```nginx
upstream backend_pool {
    server backend-1:8080;
    server backend-2:8080;
}

server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    location /api/ {
        proxy_pass http://backend_pool;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        add_header X-Upstream $upstream_addr always;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

A validação em *runtime* com o stack no ar via `make prod-up` trouxe dois resultados concretos:

1. **Prova de round-robin e Correlation ID:** disparamos 8 requisições sequenciais autenticadas em `GET http://localhost:5173/api/v1/condutores`. Todas retornaram `200 OK`, alternando entre os dois contêineres no cabeçalho `X-Upstream` (`172.20.0.7:8080` <-> `172.20.0.6:8080`), ecoando o `X-Correlation-Id` quando enviado pelo cliente e gerando um UUID automático quando omitido.
2. **Prova de failover sem queda:** com o sistema atendendo normalmente, simulamos a morte abrupta de uma réplica executando `docker compose --profile full stop backend-1`. Na sequência, disparamos 3 requisições seguidas em `GET http://localhost:5173/api/v1/condutores`. Todas continuaram retornando `200 OK`, roteadas automaticamente pelo Nginx (via checagem passiva padrão de `upstream`) para a réplica `backend-2` sobrevivente.

Sem sessão presa em memória, sem porta de backend exposta na rua e sem intervenção manual para absorver a queda de um nó.

Em um servidor *bare-metal* operando esse Compose, vale completar o desenho com dois cuidados de infraestrutura: configurar rotação de logs no driver `json-file` do Docker (`max-size` e `max-file`) para que um pico de erros no `stdout` não esgote o disco do host, e definir limites explícitos de memória no contêiner e na JVM (`-XX:MaxRAMPercentage`) para que uma réplica pressionada não comprometa o nó inteiro.

### Concessão didática: dados de seed em produção

Transparência operacional também significa documentar atalhos deliberados. No repositório do laboratório, mantivemos a migração `V2__seed_demo_data.sql` ativa no Flyway mesmo quando o perfil `prod` sobe via `make prod-up`. Essa foi uma concessão didática consciente para que qualquer pessoa que clone o projeto consiga subir o ambiente completo, fazer login e testar o balanceamento de carga com condutores e veículos já populados em menos de dois minutos.

Em produção real, você **não** faz isso.

Dados fictícios de demonstração nunca devem entrar no banco de produção junto com o esquema estrutural. O caminho limpo em ambiente corporativo é segregar as migrações em diretórios distintos no Flyway: manter apenas o esquema estrutural em `classpath:db/migration` (rodando em todos os ambientes) e mover os dados de exemplo para `classpath:db/seed`, habilitando esse segundo caminho exclusivamente nos perfis `dev` e `staging` via `spring.flyway.locations`. Assim, o banco de produção nasce limpo, auditável e livre de registros fantasma.

## Fechamento

Voltando à analogia do prédio: erguer as paredes com velocidade é só a primeira metade do trabalho. O que define se a construção vai durar anos ou virar dor de cabeça na primeira tempestade são os disjuntores que desarmam rápido antes de incendiar a fiação (*fail-fast*), o gerador que entra sozinho quando uma fase cai (*statelessness* e *failover*) e o painel que mostra exatamente onde está o curto-circuito (*ODD* e `Correlation ID`).

Na era da IA, escrever código ficou barato; operar software confiável em produção continua sendo o verdadeiro teste de engenharia. Nos próximos posts, vamos olhar para a outra face indispensável de qualquer sistema em produção: a segurança estrutural desde o desenho.

## Referências

[^1]: **The DevOps Handbook: How to Create World-Class Agility, Reliability, & Security in Technology Organizations** {*IT Revolution*} ([Link](https://itrevolution.com/product/the-devops-handbook-second-edition/))
[^2]: **DORA Research: DevOps Capabilities and Metrics** {*DORA / Google Cloud*} ([Link](https://dora.dev/research/))
[^3]: **Observability-Driven Development** {*Honeycomb / Charity Majors*} ([Link](https://www.honeycomb.io/blog/observability-driven-development))
[^4]: **Monitoring Distributed Systems (Site Reliability Engineering)** {*Google SRE Book*} ([Link](https://sre.google/sre-book/monitoring-distributed-systems/))
[^5]: **OpenTelemetry Documentation: Concepts and Observability Primer** {*CNCF / OpenTelemetry*} ([Link](https://opentelemetry.io/docs/concepts/observability-primer/))
[^6]: **The Twelve-Factor App** {*Adam Wiggins*} ([Link](https://12factor.net/))
[^7]: **Spring Boot Reference Documentation: Production-ready Features (Actuator)** {*Spring / Broadcom*} ([Link](https://docs.spring.io/spring-boot/reference/actuator/index.html))
[^8]: **HTTP Load Balancing with NGINX** {*NGINX Documentation*} ([Link](https://docs.nginx.com/nginx/admin-guide/load-balancer/http-load-balancer/))
[^9]: **Compose Specification: Services, Healthcheck and Depends On** {*Docker Documentation*} ([Link](https://docs.docker.com/reference/compose-file/services/))
