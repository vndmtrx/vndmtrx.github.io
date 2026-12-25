---
layout: post
title: "CDD na prática: contratos rígidos e paralelismo com agentes"
subtitle: "Como OpenAPI 3.1, RFC 9457, HATEOAS pragmático e governança de breaking changes travam a fronteira entre backend, frontend e agentes de IA"
author:
  - "Eduardo N. S. R."
date: 2027-01-30 09:00:00 GMT-3
ref_id: aidlc-05-cdd-contratos
permalink: /tutoriais/ciclo-de-vida-ia/05-cdd-contratos/
category: Tutoriais
series: Ciclo de Vida de Software na Era da IA
tags: [CDD, OpenAPI, Engenharia de Software, IA, SDLC]
cite: true
mermaid: true
published: true
---

Imagine duas frentes de obra levantando uma ponte a partir das margens opostas de um rio para se encontrarem no meio. De cada lado, o serviço é bem feito: concreto bem curado, pilares no prumo, muretas alinhadas e engenharia de primeira. No dia de fechar o vão central, os engenheiros sobem nas duas pontas, olham para a frente e descobrem que as pistas não se encontram, desalinhadas por meio metro de altura ou deslocadas para o lado porque cada equipe trabalhou olhando para uma referência diferente. É exatamente isso que acontece no desenvolvimento de software.

> [!NOTE] Nota da Série
> Este é o **Capítulo 05** da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Construction (Construção). Como laboratório contínuo, aplicamos cada disciplina na construção incremental do projeto [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

Na segunda-feira de manhã, um desenvolvedor sobe a API em Java e outro monta a tela em TypeScript. Na quinta-feira à tarde, eles ligam os dois lados pela primeira vez e nada encaixa: o backend devolveu `status_code` em snake_case, o frontend esperava `statusCode` em camelCase, um devolveu HTTP 400 com texto solto e o outro tentou fazer parse de um array de erros que nunca existiu. Em cenários piores, o desencontro nem fica restrito a uma API e uma tela: são dezenas de microsserviços trocando contratos entre si, bancos diferentes, filas, *circuit breakers*, gateways de API, *service discovery* e toda a miríade de peças que só costumam revelar o desalinhamento quando já estão em produção. Quando você troca esses humanos por dois agentes de IA rodando em paralelo, as duas metades da ponte se desencontram exatamente igual, só que em quatro minutos em vez de quatro dias.

Aqui acontece uma virada importante na nossa trilha. Nos quatro capítulos anteriores, percorremos o caminho até o AI-DLC em {% include post-ref.html ref_id="aidlc-01-dlcs-ao-ai-dlc" text="Do Cascata ao AI-DLC" %}, modelamos a linguagem e as fronteiras de negócio em {% include post-ref.html ref_id="aidlc-02-ddd-dominio" text="DDD na prática" %}, escrevemos a especificação viva e o plano técnico em {% include post-ref.html ref_id="aidlc-03-sdd-especificacao" text="SDD na prática" %} e fechamos os cenários comportamentais em Gherkin em {% include post-ref.html ref_id="aidlc-04-bdd-comportamento" text="BDD na prática" %}. Com esses artefatos revisados, atravessamos o gate que fecha oficialmente a fase de Inception (Concepção) e abrimos a fase de Construction (Construção) do AI-DLC. Sabemos o que o sistema precisa fazer, por que faz e como provar seu comportamento. Agora precisamos travar a fronteira técnica que separa produtor e consumidor antes de escrever a primeira linha de código executável.

Essa fronteira tem nome: **CDD (*Contract-Driven Development*)**. Sem um contrato rígido, versionado e validável por máquina, trabalhar em paralelo com humanos ou agentes vira um jogo de telefone sem fio em alta velocidade. Vamos desmontar essa disciplina com exemplos universais de engenharia e, na reta final, aplicar cada decisão no contrato v1 do nosso laboratório.

{% include toc.html %}

## O abismo da integração e por que agentes amplificam o problema

Quem já trabalhou em equipe com backend e frontend separados conhece o ritual do "dia da integração". Durante dias, cada lado avança olhando para um resumo solto no Jira, um print de tela ou uma conversa de corredor. O time de API cria um endpoint `POST /pedidos` esperando `cliente_id` como inteiro. O time de interface lê o mesmo card e envia `customerId` como string. Ninguém errou por má fé. O problema é que prosa humana aceita interpretações múltiplas sem reclamar, uma dor tão antiga quanto a própria indústria de software[^11].

> [!NOTE] Curiosidade histórica: a Notação Húngara
> Essa dor de tentar adivinhar o formato e o tipo do que vem do outro lado não nasceu com APIs REST. Nos anos 1980 e 1990, a Microsoft popularizou na API do Windows a chamada **Notação Húngara** (criada por Charles Simonyi e analisada em detalhes por Joel Spolsky no ensaio [Making Wrong Code Look Wrong](https://www.joelonsoftware.com/2005/05/11/making-wrong-code-look-wrong/)), que embutia prefixos crípticos direto no nome das variáveis e parâmetros, como `lpszNome` (*long pointer to a zero-terminated string*), `dwFlags` (*double word*) ou `cbSize` (*count of bytes*). A ideia original era carregar o contrato semântico no próprio identificador para evitar desencontros entre equipes quando as linguagens e ferramentas ainda não validavam fronteiras automaticamente. O nome ficou feio, virou meme entre programadores, mas o problema de fundo continuou vivo: sem contrato explícito e verificável, cada lado interpreta o dado do seu jeito.

Com agentes de IA, esse comportamento fica ainda mais agudo. Modelos de linguagem completam lacunas por probabilidade estatística. Se você pedir para um agente criar o endpoint de cancelamento de um pedido sem entregar um schema formal, ele vai escolher o formato que mais apareceu no conjunto de treino dele: talvez HTTP 200 com `{ "ok": true }`, talvez HTTP 204 vazio, talvez HTTP 202 com um objeto de status. Em outra janela, o agente do frontend vai adivinhar outra convenção perfeitamente plausível, só que incompatível com a primeira.

A consequência prática de pular o CDD é transformar cada mudança pequena em retrabalho dobrado. Você gasta tokens e tempo revisando código que compila, passa nos testes unitários isolados e quebra no segundo em que dois serviços trocam uma requisição real. Travar o contrato primeiro inverte essa lógica: a interface deixa de ser um subproduto do código e passa a ser a especificação executável que governa o código.

## Design-First contra Code-First na era dos agentes

Na indústria, existem duas escolas clássicas para lidar com contratos de API: **Code-First** e **Design-First**. No modelo *Code-First*, você escreve os controllers, DTOs e anotações no código (por exemplo, usando SpringDoc no Java ou FastAPI no Python) e gera a documentação OpenAPI no final como um reflexo do que já foi implementado.

Funciona bem em scripts internos descartáveis ou protótipos de uma tarde. Para sistemas com múltiplos consumidores, equipes paralelas ou agentes autônomos, *Code-First* carrega três armadilhas pesadas:

1. **Acoplamento acidental à linguagem:** um tipo interno do Java ou uma entidade JPA vaza direto para o JSON externo. Quando alguém refatora um campo na classe de domínio, quebra o cliente móvel em produção sem perceber.
2. **Bloqueio em cascata:** o frontend ou o integrador externo precisa esperar o backend terminar, subir um ambiente e publicar o Swagger para finalmente descobrir o formato exato da resposta.
3. **Alucinação de contrato por agentes:** se não existe um arquivo de contrato antes do código, cada agente inventa nomes de rotas, cabeçalhos e códigos de erro diferentes a cada sessão.

No modelo **Design-First**, você escreve o contrato antes da primeira linha de controller. A especificação **OpenAPI 3.1.0**[^1] é hoje o padrão maduro para APIs HTTP/REST, porque alinhou totalmente seus schemas ao JSON Schema moderno (permitindo, por exemplo, tipos anuláveis nativos como `type: [string, 'null']` sem gambiarra de `nullable: true`).

```mermaid
flowchart TB
    C["Contrato OpenAPI 3.1.0\n(Fonte única de verdade)"] --> B["Backend\nControllers + DTOs +\nTestes de contrato"]
    C --> F["Frontend\nTipos TypeScript +\nMock server local"]
    C --> A["Agentes de IA\nContorno rígido\nverificável em CI"]
    B --> CI["Pipeline CI\nDiff de breaking changes +\nValidação de schema"]
    F --> CI
    A --> CI
```

Repare no ganho de arquitetura ilustrado acima. Assim que o arquivo `openapi.yaml` passa pela revisão e entra no repositório, três frentes destravam ao mesmo tempo. O backend implementa contra o schema. O frontend sobe um mock server determinístico lendo o mesmo YAML e constrói as telas reais sem esperar o servidor Java ficar de pé. E qualquer agente de IA recebe o arquivo como limite inegociável: se inventar um campo que não está no contrato, o validador no CI rejeita o build na hora.

> [!IMPORTANT] Mas Dudu, escrever YAML na mão não é burocracia pura quando o framework gera o Swagger sozinho?
> Essa é a objeção mais justa que aparece em toda equipe experiente. Se você estiver mantendo um CRUD interno de três telas com um único desenvolvedor tocando banco e tela na mesma semana, gerar OpenAPI pelo código resolve sua vida com menos atrito. O jogo vira quando o contrato é consumido por clientes independentes, aplicativos móveis que demoram para atualizar ou agentes de IA rodando em paralelo. Nesse cenário, escrever 300 linhas de YAML antes do código não é burocracia: é o jeito mais barato de discutir nomes, erros e fronteiras de segurança antes de espalhar decisões ruins por vinte arquivos de código. Pior do que manter um arquivo YAML é manter três versões quebradas de um endpoint em produção porque o Swagger refletiu um refactor acidental.

## Anatomia de um contrato HTTP rígido

Um bom arquivo OpenAPI não é apenas uma lista de URLs com `200 OK`. Ele precisa fechar as brechas onde bugs de produção adoram se esconder. Na prática, quatro decisões técnicas separam um contrato decorativo de um contrato de engenharia.

### Identificadores opacos na fronteira pública

Muita API nasce expondo a chave primária sequencial do banco de dados direto na URL: `GET /api/v1/faturas/42`. Parece inofensivo até alguém escrever um loop de 1 a 10.000 para varrer registros de outros clientes (a clássica falha de *Broken Object Level Authorization*) ou até o negócio precisar migrar registros entre bases e descobrir que o ID 42 já existe no destino.

Expor um **UUID opaco** na fronteira da API resolve dois problemas de uma vez. Elimina a enumeração trivial por sequência numérica e desacopla o identificador externo de atributos mutáveis do negócio (como placa, matrícula, código de patrimônio ou número de contrato). Se o atributo de negócio mudar amanhã, a URL continua intacta.

### Semântica HTTP e idempotência explícita

A **RFC 9110**[^3] define a semântica oficial do protocolo HTTP, e ignorá-la custa caro. `GET` precisa ser seguro e livre de efeitos colaterais. `POST` cria recursos ou dispara comandos não idempotentes por natureza. Em redes móveis instáveis, isso cria um risco óbvio: o usuário aperta o botão de confirmar pagamento no elevador, a requisição chega ao servidor, o banco grava, mas a resposta se perde na queda de sinal. O aplicativo tenta de novo e cobra duas vezes.

A resposta de contrato para esse problema é exigir o cabeçalho `Idempotency-Key` (geralmente um UUID v4 gerado pelo cliente ao abrir a tela de confirmação) em todo comando crítico de escrita. O contrato precisa deixar explícitos os dois desfechos possíveis para uma chave repetida:

- **Mesma chave + mesmo payload:** o servidor devolve o resultado original sem duplicar o efeito colateral.
- **Mesma chave + payload diferente:** o servidor rejeita com `409 Conflict` e um código de erro explícito, sinalizando bug no cliente ou tentativa de reuso indevido.

Sem isso documentado no contrato, o desenvolvedor do frontend não sabe quando gerar a chave (se por clique ou por tela) e o backend não sabe se devolve 200, 201 ou 409.

### Versionamento pragmático

Existem debates intermináveis sobre versionar API na URL (`/api/v1/`), em cabeçalho customizado ou via *content negotiation* no `Accept`. Para a esmagadora maioria das APIs corporativas e web, o prefixo na URL (`/api/v1/`) vence por simplicidade operacional. Qualquer log de proxy reverso, regra de roteamento no Nginx ou desenvolvedor inspecionando a aba *Network* do navegador enxerga imediatamente qual versão está rodando, sem precisar abrir cabeçalhos ocultos.

### Contratos assíncronos também existem

Nem toda comunicação acontece via HTTP síncrono. Quando um sistema publica eventos em RabbitMQ, Kafka ou SQS, o formato da mensagem também é um contrato. Se o produtor renomeia `valor_total` para `totalAmount` na fila de notificações sem avisar o consumidor, o worker começa a falhar sem aviso e a *dead-letter queue* enche de madrugada. Para essa camada, a indústria usa a especificação **AsyncAPI**[^9], que traz para filas e tópicos a mesma disciplina de schemas versionados que o OpenAPI traz para REST.

## Tratando erros como parte do contrato com RFC 9457

Se você quiser medir a maturidade de uma API em trinta segundos, olhe para as respostas de erro. APIs amadoras devolvem HTTP 500 para tudo, ou inventam um formato de JSON diferente em cada controller: num lugar `{ "msg": "erro" }`, noutro `{ "errors": ["invalido"] }`, noutro uma string pura em HTML vinda do servidor de aplicação.

O resultado no frontend é uma pilha de `if (err.response?.data?.msg || err.response?.data?.error)` frágil e impossível de manter. E o resultado com agentes de IA é pior: o agente precisa adivinhar como tratar cada falha de domínio.

A **RFC 9457 (*Problem Details for HTTP APIs*)**[^2], que atualizou e substituiu a antiga RFC 7807, resolve isso padronizando o *media type* `application/problem+json` e cinco campos base: `type` (URI que identifica o tipo do problema), `title` (resumo legível), `status` (código HTTP numérico), `detail` (explicação específica daquela ocorrência) e `instance` (caminho da requisição que falhou).

Mais importante ainda: a RFC 9457 permite membros de extensão estáveis. Em sistemas de negócio sérios, adicionar um campo `errorCode` tipado como enum no contrato (por exemplo, `SALDO_INSUFICIENTE`, `CUPOM_EXPIRADO`, `IDEMPOTENCY_CONFLICT`) dá ao cliente um gancho determinístico para reagir à falha, exibir mensagens localizadas ou redirecionar o fluxo, sem jamais depender de fazer `includes("expirado")` numa frase em português que pode mudar na semana que vem.

```json
{
  "type": "https://api.exemplo.com/errors/cupom-expirado",
  "title": "Cupom promocional expirado",
  "status": 422,
  "detail": "O cupom INVERNO20 venceu em 2026-08-31 e não pode ser aplicado.",
  "instance": "/api/v1/carrinhos/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d/cupons",
  "errorCode": "CUPOM_EXPIRADO"
}
```

Olhe para esse payload. Ele serve simultaneamente para o humano lendo o log, para o cliente TypeScript fazendo `switch (problem.errorCode)` e para o teste automatizado verificando se a invariante de domínio disparou pelo motivo certo.

## HATEOAS com moderação: navegabilidade sem dogma

Poucos termos em arquitetura REST geram tanto cansaço quanto **HATEOAS** (*Hypermedia as the Engine of Application State*). No clássico *Richardson Maturity Model* documentado por Martin Fowler[^6], HATEOAS aparece como o nível 3 de maturidade REST: a API não devolve apenas dados crus, mas também os links das ações válidas a partir daquele estado.

Muita equipe tentou aplicar HATEOAS em 100% dos endpoints de um CRUD simples e desistiu em dois meses, afogada em payloads gigantes que ninguém no frontend usava. O erro aí não é o conceito, é o dogma.

Existe um lugar exato onde HATEOAS justifica o esforço com folga: telas guiadas por máquina de estados. Pense em um fluxo de aprovação de pedidos. Um pedido `RASCUNHO` pode ser editado ou enviado; um pedido `AGUARDANDO_APROVACAO` só pode ser aprovado ou rejeitado por um gestor; um pedido `CANCELADO` não aceita ação nenhuma. Se o backend devolve apenas `{ "status": "AGUARDANDO_APROVACAO" }`, o frontend precisa replicar toda a regra de negócio e de permissões em JavaScript para decidir quais botões renderizar. Quando a regra muda no servidor, o aplicativo antigo continua mostrando botões que vão dar erro 422 quando o usuário clicar.

Com HATEOAS pragmático (usando, por exemplo, o formato HAL suportado nativamente pelo **Spring HATEOAS**[^8]), o servidor devolve no objeto `_links` apenas as transições válidas para aquele recurso naquele instante. O frontend para de adivinhar a máquina de estados: se o link `aprovar` veio em `_links`, o botão aparece; se não veio, não aparece. Menos lógica duplicada, menos divergência entre backend e cliente.

## Sessão, segurança de borda e governança de evolução

Um contrato de API não cobre apenas o caminho feliz de resposta `200 OK`. Ele também define como a autenticação sobrevive a turnos longos sem abrir brechas óbvias de segurança, e como o contrato evolui depois que o primeiro cliente vai para produção.

### Refresh Token Rotation na borda de autenticação

Em aplicações móveis ou SPAs *stateless*, usar um JWT de longa duração (digamos, 12 horas) é um risco sério de segurança: se o token vazar, você não consegue revogá-lo facilmente sem destruir o caráter *stateless* do acesso. A abordagem padrão recomendada pelas melhores práticas atuais de OAuth 2.0 na RFC 9700[^4] combina um Access Token JWT curto (por exemplo, 15 minutos) com um Refresh Token opaco armazenado em estado revogável (como Redis) usando **Refresh Token Rotation**.

Na rotação, cada chamada ao endpoint de refresh invalida na hora o token anterior e emite um novo par. O pulo do gato de segurança acontece se alguém reapresentar um refresh token que já foi usado: isso é sinal forte de roubo de credencial (ou o atacante usou antes do usuário legítimo, ou o usuário tentou usar depois do atacante). A resposta correta é revogar toda a família daquela sessão no Redis e responder `401 Unauthorized` com um `errorCode` dedicado, forçando novo login. Documentar esse comportamento no OpenAPI garante que o cliente saiba quando limpar a sessão local e redirecionar para a tela de login.

### Breaking changes, Consumer-Driven Contracts e validação em CI

Depois que a v1 vai para o ar, a regra de ouro do CDD é simples: quebrar um contrato sem aviso é proibido. Toda alteração proposta no `openapi.yaml` precisa ser classificada automaticamente no pipeline de CI:

- **Mudanças compatíveis (*non-breaking*):** adicionar um campo opcional numa resposta, criar um endpoint novo, aceitar um filtro de query opcional novo ou incluir um link HATEOAS adicional. Clientes antigos ignoram o que não conhecem e continuam rodando.
- **Mudanças incompatíveis (*breaking*):** remover ou renomear um campo existente, transformar um campo opcional em obrigatório numa requisição, mudar o tipo de um campo de string para inteiro, alterar o nome de um `errorCode` já publicado ou mudar o código HTTP esperado. Isso exige nova versão (`/api/v2/`) ou janela formal de deprecação.

Em arquiteturas com muitos microsserviços e times independentes, o CDD evolui naturalmente para **Consumer-Driven Contracts (CDC)**, padrão popularizado por Ian Robinson no blog do Martin Fowler[^5] e implementado na prática por ferramentas como o **Pact**[^7]. No CDC, cada consumidor publica um arquivo de expectativas mínimas ("eu só uso os campos `id` e `status` dessa resposta"), e o pipeline do provedor roda essas expectativas antes de fazer deploy. Se o provedor tentar remover um campo que ninguém usa, o build passa; se tentar remover um campo que o app móvel consome, o build quebra antes de chegar em produção.

Para projetos enxutos com um único backend e um único frontend sob o mesmo teto, o OpenAPI Design-First + diff automático de breaking changes no CI já entrega a maior parte do ganho prático com uma fração da complexidade operacional do Pact.

### Como impedir que o contrato vire documentação morta no CI

Existe uma crítica legítima ao *Design-First*: se o arquivo `openapi.yaml` ficar jogado numa pasta `docs/` sem nenhuma trava automática no CI ligada a ele, em três semanas o código real vai divergir do YAML e o contrato deixa de valer o espaço que ocupa no repositório. Para evitar isso, o CDD de verdade fecha o ciclo com quatro checagens automáticas rodando a cada pull request:

1. **Lint de contrato:** ferramentas de análise estática de OpenAPI (como Spectral ou Redocly CLI) verificam se todo endpoint tem `operationId`, se respostas de erro usam `application/problem+json`, se nenhum campo mistura snake_case com camelCase e se todas as referências `$ref` resolvem sem ponteiro quebrado.
2. **Detecção automática de breaking changes:** um passo de diff (como `oasdiff`) compara o `openapi.yaml` da branch atual contra o da branch `main`. Se alguém removeu um campo obrigatório ou trocou um tipo de dado sem subir a versão da API, o pipeline falha antes mesmo da revisão humana.
3. **Geração de cliente tipado e mock server determinístico:** o frontend gera interfaces TypeScript direto do YAML (por exemplo, com `openapi-typescript`) e sobe um servidor mock local (como Prism) que responde com payloads válidos segundo o schema. Se o backend mudar um campo opcional no contrato, o compilador TypeScript aponta todos os pontos impactados na tela em segundos.
4. **Validação de contrato nos testes de integração do backend:** a suíte de testes do servidor valida cada resposta HTTP real contra o `openapi.yaml`. Se um controller devolver um campo extra não documentado ou um status HTTP fora da tabela, o teste quebra.

É essa amarração mecânica que transforma paralelismo com agentes de IA em algo previsível. Quando você entrega o `openapi.yaml` como entrada para dois agentes trabalhando ao mesmo tempo (um no backend, outro no frontend), nenhum dos dois precisa "conversar" com o outro nem adivinhar convenções. O contrato atua como um gabarito compartilhado: qualquer desvio de nome, tipo ou status HTTP bate no validador determinístico do CI e volta corrigido antes de tocar a branch principal.

### Quando não usar CDD

Como toda disciplina de engenharia, CDD tem custo de manutenção e não serve para qualquer cenário. Se o código é um protótipo descartável que vai para o lixo na sexta-feira depois de validar uma hipótese de negócio, escrever e versionar OpenAPI 3.1 antes de testar a ideia só atrasa o aprendizado. O mesmo vale para monólitos clássicos renderizados no servidor (com Django Templates, Rails ou Thymeleaf) que entregam HTML direto para um único navegador sem expor API JSON para clientes independentes. Já em scripts internos e automações tocadas por uma única pessoa na mesma tarde, sem consumidores externos nem agentes rodando em paralelo, gerar o schema pelo código ou compartilhar tipos no mesmo repositório resolve o problema com menos atrito.

## Aplicando CDD no laboratório a-que-ponto-chegamos

Hora de sair da teoria e aplicar essas decisões no nosso projeto parceiro [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos). Até o capítulo anterior, tínhamos a Linguagem Ubíqua e os agregados em `docs/ddd/`, a especificação e a stack travada em `docs/sdd/` e os cenários Gherkin em `docs/bdd/`. Ainda não existe uma única linha de Java ou Vue no repositório, e isso é proposital.

Para abrir a fase de **Construction**, travamos o contrato formal v1 na tag `cap-05-cdd` do repositório, dentro de [`docs/cdd/openapi.yaml`](https://github.com/vndmtrx/a-que-ponto-chegamos/blob/main/docs/cdd/openapi.yaml)[^10] e da política de governança em `docs/cdd/README.md`. Cinco decisões concretas moldaram esse contrato, todas conectadas diretamente às regras de domínio que descobrimos na fase de *Inception*:

1. **UUID opaco no QR Code físico:** o adesivo colado no painel do veículo aponta para `/v/{veiculoId}`, que consulta `GET /api/v1/veiculos/{veiculoId}`. Se um carro mudar de placa, trocar de setor (por exemplo, da `Sede Administrativa` para a `Unidade Leste`) ou tiver o patrimônio renumerado, ninguém precisa sair imprimindo e colando adesivo novo no painel.
2. **RFC 9457 com códigos de domínio estáveis:** toda falha `4xx`/`5xx` devolve `application/problem+json` com o enum `DomainErrorCode` (11 códigos ao todo no contrato, incluindo falhas de autenticação e validação de entrada), destacando nas invariantes do ledger e na rotação de sessão códigos como `CNH_EXPIRADA`, `CHEGADA_SEM_VIAGEM_ABERTA`, `VEICULO_INATIVO`, `IDEMPOTENCY_CONFLICT`, `RETIFICACAO_NAO_AUTORIZADA` e `REFRESH_TOKEN_REUSE_DETECTED`.
3. **HATEOAS na tela do QR Code:** ao ler o adesivo, o servidor devolve o estado resumido do veículo (placa, modelo, setor, status, `viagemAberta` e `ultimoHodometroEfetivo`, sem vazar o nome de quem pegou o carro antes) acompanhado de `_links`. Se não há viagem aberta, vem `registrar-saida`; se há viagem aberta, vem `registrar-chegada`. `registrar-abastecimento` e `registrar-pedagio` vêm sempre que o veículo estiver ativo.
4. **Refresh Token Rotation no Redis:** `POST /api/v1/auth/login` faz bind LDAP (via adaptador isolado) e devolve JWT de 15 minutos mais Refresh Token de 12 horas. `POST /api/v1/auth/refresh` rotaciona o token e revoga a família inteira se detectar reuso suspeito.
5. **Auditoria paginada + exportação CSV na v1:** para o papel `ROLE_GESTAO_FROTA`, o contrato expõe `GET /api/v1/gestao/auditoria/eventos` (JSON paginado com filtros por `veiculoId`, período `inicio`/`fim`, `tipoEvento` e `apenasDivergenciasPendentes`) e `GET /api/v1/gestao/auditoria/eventos/export` devolvendo `text/csv` pronto para cruzar com a fatura mensal do cartão corporativo.

Veja um recorte real do contrato de consulta do veículo e do comando de saída em `docs/cdd/openapi.yaml`:

```yaml
paths:
  /api/v1/veiculos/{veiculoId}:
    get:
      tags: [Veículos (QR Code)]
      operationId: consultarEstadoVeiculo
      parameters:
        - $ref: '#/components/parameters/VeiculoIdPath'
      responses:
        '200':
          description: Estado operacional do veículo com links HATEOAS.
          content:
            application/hal+json:
              schema:
                $ref: '#/components/schemas/VeiculoEstadoResponse'
        '422':
          $ref: '#/components/responses/DomainRuleProblem'

  /api/v1/veiculos/{veiculoId}/saidas:
    post:
      tags: [Ledger de Eventos]
      operationId: registrarSaida
      parameters:
        - $ref: '#/components/parameters/VeiculoIdPath'
        - $ref: '#/components/parameters/IdempotencyKeyHeader'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/RegistrarSaidaRequest'
      responses:
        '201':
          description: Evento de Saída registrado (ou devolvido por idempotência).
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/SaidaRegistradaResponse'
        '409':
          $ref: '#/components/responses/IdempotencyConflictProblem'
        '422':
          $ref: '#/components/responses/DomainRuleProblem'
```

Repare como as regras comportamentais do BDD aparecem refletidas nos schemas de resposta, sem ambiguidade. Em `SaidaRegistradaResponse`, o backend informa `autoFechamentoAplicado` e `divergenciaHodometroDetectada`. Em `ChegadaRegistradaResponse`, informa `alertaCnhVencidaEmTransito` (porque CNH vencida durante o trajeto não bloqueia a devolução do carro, mas gera alerta e desabilita o condutor para próximas saídas). Em `AbastecimentoRegistradoResponse`, informa `divergenciaAritmeticaDetectada` quando a conta `litros * precoPorLitro` difere do `valorTotal` em mais de cinco centavos.

O mesmo rigor vale para os erros de borda. Se um condutor com a habilitação vencida tentar registrar uma saída no pátio, o contrato trava o formato exato da resposta `422 Unprocessable Entity` em `application/problem+json`:

```json
{
  "type": "https://api.a-que-ponto-chegamos.local/errors/cnh-expirada",
  "title": "CNH do condutor expirada",
  "status": 422,
  "detail": "A CNH do condutor informado está vencida. Regularize o cadastro junto ao Setor de Gestão da Frota.",
  "instance": "/api/v1/veiculos/550e8400-e29b-41d4-a716-446655440000/saidas",
  "errorCode": "CNH_EXPIRADA"
}
```

No lado da gestão (`ROLE_GESTAO_FROTA`), o contrato também fecha duas pontas que costumam virar puxadinho de última hora: a retificação encadeada (`POST /api/v1/gestao/eventos/{eventoId}/retificacoes`, exigindo `Idempotency-Key` para nunca duplicar correções no ledger) e a exportação em `text/csv` (`GET /api/v1/gestao/auditoria/eventos/export`) compartilhando os mesmos filtros de período, veículo e divergências pendentes da listagem paginada. Assim, quem confere a fatura mensal do cartão corporativo baixa o CSV pronto sem precisar pedir script avulso no banco para a equipe de TI.

```mermaid
flowchart TB
    QR["Celular lê QR Code\n/v/{veiculoId}"] --> GET["GET /api/v1/veiculos/{id}\nRetorna estado + _links"]
    GET --> |"viagemAberta = false"| S["POST .../saidas\nHeader: Idempotency-Key"]
    GET --> |"viagemAberta = true"| C["POST .../chegadas\nHeader: Idempotency-Key"]
    GET --> A["POST .../abastecimentos\nou .../pedagios"]
    S --> |"422 CNH_EXPIRADA\nou 409 IDEMPOTENCY_CONFLICT"| ERR["RFC 9457\napplication/problem+json"]
    C --> |"422 CHEGADA_SEM_VIAGEM_ABERTA"| ERR
```

Com esse arquivo validado e versionado no repositório, qualquer pessoa ou agente que for implementar o backend em Spring Boot 4.2.1 (Java 25) sabe exatamente quais endpoints criar, quais cabeçalhos exigir, quais status HTTP devolver e qual estrutura de erro serializar. Vale uma nota de transparência sobre a linha do tempo do Git: na tag `cap-05-cdd`, o contrato nasceu com 15 paths e referências iniciais a Java 21 e Spring Boot 3; na abertura da implementação (`cap-06-tdd`), alinhamos os documentos para Java 25 e Spring Boot 4.2.1, e mais adiante na construção (commit `5393f07`) adicionamos um 16º endpoint compatível (`GET /api/v1/condutores`) para o seletor rápido da interface. Ao mesmo tempo, quem for construir a SPA em Vue 3 + TypeScript já consegue gerar os tipos da API e montar todas as telas mobile-first contra um mock determinístico, sem depender de um único controller Java pronto.

## O que o contrato travou para a construção

Fechamos o primeiro passo concreto dentro da fase de **Construction** sem escrever código de produção prematuro. O repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos) agora tem quatro camadas de artefatos alinhadas entre si: domínio (`docs/ddd/`), especificação e arquitetura (`docs/sdd/`), comportamento verificável (`docs/bdd/`) e contrato formal da API (`docs/cdd/`).

Um detalhe que costuma passar batido: o contrato não substitui testes de unidade nem testes de integração. Ele trava a **forma** e a **semântica de borda** da comunicação. Garantir que a lógica interna do ledger realmente respeita cada invariante sob concorrência, falhas de banco e casos de borda é o papel das disciplinas de verificação que entram em cena nos próximos posts.

## Referências

[^1]: **OpenAPI Specification v3.1.0** {*OpenAPI Initiative*} ([Link](https://spec.openapis.org/oas/v3.1.0.html))
[^2]: **RFC 9457: Problem Details for HTTP APIs** {*IETF*} ([Link](https://www.rfc-editor.org/rfc/rfc9457.html))
[^3]: **RFC 9110: HTTP Semantics** {*IETF*} ([Link](https://www.rfc-editor.org/rfc/rfc9110.html))
[^4]: **RFC 9700: Best Current Practice for OAuth 2.0 Security** {*IETF*} ([Link](https://www.rfc-editor.org/rfc/rfc9700.html))
[^5]: **Consumer-Driven Contracts: A Service Evolution Pattern** {*Martin Fowler / Ian Robinson*} ([Link](https://martinfowler.com/articles/consumerDrivenContracts.html))
[^6]: **Richardson Maturity Model** {*Martin Fowler*} ([Link](https://martinfowler.com/articles/richardsonMaturityModel.html))
[^7]: **Pact Documentation: Contract Testing** {*PactFlow / Pact Foundation*} ([Link](https://docs.pact.io/))
[^8]: **Spring HATEOAS Reference Documentation** {*Spring*} ([Link](https://docs.spring.io/spring-hateoas/docs/current/reference/html/))
[^9]: **AsyncAPI Specification** {*AsyncAPI Initiative*} ([Link](https://www.asyncapi.com/docs/reference/specification/latest))
[^10]: **Contrato OpenAPI 3.1.0 v1 do a-que-ponto-chegamos** {*GitHub / vndmtrx*} ([Link](https://github.com/vndmtrx/a-que-ponto-chegamos/blob/main/docs/cdd/openapi.yaml))
[^11]: **Making Wrong Code Look Wrong** {*Joel on Software / Joel Spolsky*} ([Link](https://www.joelonsoftware.com/2005/05/11/making-wrong-code-look-wrong/))
