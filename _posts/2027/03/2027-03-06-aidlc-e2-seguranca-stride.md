---
layout: post
title: "Engenharia de Software Seguro: Threat Modeling e STRIDE no Ledger de Frota"
subtitle: "Do DFD com fronteiras de confiança à matriz STRIDE, Casos de Abuso, OWASP ASVS, NIST SSDF e auditoria real com OWASP ZAP"
author:
  - "Eduardo N. S. R."
date: 2027-03-06 09:00:00 GMT-3
ref_id: aidlc-e2-seguranca-stride
permalink: /tutoriais/ciclo-de-vida-ia/e2-seguranca-stride/
category: Tutoriais
series: Ciclo de Vida de Software na Era da IA
tags: [Segurança, Threat Modeling, STRIDE, OWASP ASVS, NIST SSDF, Engenharia de Software]
cite: true
mermaid: true
published: true
---

Modelar ameaças é o exercício metódico de descobrir como o seu próprio sistema pode ser enganado, contornado ou quebrado antes que alguém de fora faça o favor de demonstrar isso em produção. Não começa com um firewall caro, nem com um scanner rodando no CI na véspera do deploy. Começa olhando para o desenho da arquitetura, marcando onde os dados mudam de mãos e perguntando, sem otimismo ingênuo, o que acontece quando um ator hostil decide não seguir o caminho feliz.

> [!NOTE] Nota da Série
> Este é o **Extra E2** (10º e último capítulo) da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Operations / Transversal. Como laboratório contínuo, aplicamos cada disciplina no repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

No {% include post-ref.html ref_id="aidlc-e1-devops-odd" text="Extra E1" %}, colocamos o sistema de pé em **Operations**, com configuração *fail-fast*, observabilidade por *Correlation ID*, *healthchecks* e duas réplicas atrás de um balanceador. Aqui, fechamos o arco transversal iniciado lá no {% include post-ref.html ref_id="aidlc-01-dlcs-ao-ai-dlc" text="Capítulo 01" %}: segurança não é um verniz que se passa depois que a tinta secou, mas uma lente que atravessa **Inception**, **Construction** e **Operations**.

Para manter o pacto editorial da série, dividimos este capítulo em duas partes bem marcadas. Nos primeiros setenta por cento, construímos o repertório universal de Engenharia de Software Seguro (DFD com fronteiras de confiança, STRIDE, Casos de Abuso, priorização de risco, OWASP ASVS e NIST SSDF), sempre com exemplos independentes de domínio. Nos trinta por cento finais, voltamos ao laboratório na tag `cap-10-seguranca` para auditar o que construímos de verdade, sem mexer em uma única linha de código de produção, e ver o que os testes diretos e o OWASP ZAP encontraram.

{% include toc.html %}

## O que é Threat Modeling e por que desenhar antes de trancar

Muita equipe trata segurança como uma lista de compras de ferramentas: instala um WAF na borda, liga um linter de vulnerabilidades no repositório, ativa HTTPS no balanceador e declara o sistema protegido. Funciona para barrar ruído automático da internet. Falha miseravelmente quando o problema mora no desenho do fluxo de dados ou em uma premissa errada de confiança entre dois serviços internos.

Segurança sem contexto arquitetural é chute caro.

É exatamente esse vazio que o *Threat Modeling* (Modelagem de Ameaças) preenche. Adam Shostack, um dos principais autores modernos sobre o tema, resumiu a prática inteira em quatro perguntas diretas que qualquer time consegue responder em uma sala com quadro branco[^1]:

1. O que estamos construindo?
2. O que pode dar errado?
3. O que vamos fazer a respeito?
4. Fizemos um bom trabalho nas três perguntas anteriores?

A primeira pergunta parece óbvia até você pedir para três pessoas do mesmo time desenharem a arquitetura atual do sistema. Cada uma desenha um sistema diferente. Uma esquece o cache compartilhado; outra ignora o *webhook* de terceiros; a terceira nem sabia que o serviço de relatórios ainda lê direto da réplica do banco. Sem um mapa comum, cada pessoa defende uma fronteira diferente enquanto a porta dos fundos fica aberta.

Para responder "o que estamos construindo" sem ambiguidade, a ferramenta clássica da modelagem de ameaças é o **DFD** (*Data Flow Diagram*, ou Diagrama de Fluxo de Dados) anotado com **Fronteiras de Confiança** (*Trust Boundaries*).

> [!NOTE] O que são DFD e Trust Boundaries?
> Um **DFD** (*Data Flow Diagram*) representa como os dados circulam por um sistema usando quatro elementos simples: **entidades externas** (usuários, APIs de terceiros), **processos** (serviços, proxies, workers), **armazenamentos de dados** (bancos, caches, filas, discos) e **fluxos de dados** (setas indicando protocolo e direção). Uma **Trust Boundary** (Fronteira de Confiança) é a linha imaginária onde o nível de privilégio ou a confiabilidade dos dados muda, por exemplo, entre o navegador do cliente e o servidor de borda, ou entre uma rede pública e uma rede interna privada.

O valor real do DFD não está em fazer um desenho bonito para pendurar na wiki. Está em enxergar cada seta que cruza uma linha tracejada de confiança. Toda vez que um dado atravessa uma fronteira, ele precisa ser autenticado, autorizado, validado ou cifrado. Se um dado entra sem controle na fronteira errada, qualquer camada posterior que confie cegamente nele herda o problema.

Considere um sistema genérico de comércio eletrônico com navegador, proxy reverso, API de pedidos, banco relacional e fila de faturamento. Mesmo sem conhecer uma única linha de código, o DFD já denuncia onde moram as superfícies de ataque:

```mermaid
flowchart TB
    Cliente["TB0 (Fronteira 0): Cliente Externo\n(Navegador / App Mobile)"]
    Proxy["TB1 (Fronteira 1): Borda Pública\n(Proxy Reverso / Gateway HTTP)"]

    API["TB2 (Fronteira 2): Rede Interna de Aplicação\n(API de Pedidos)"]

    DB[("TB3 (Fronteira 3): Camada de Dados\nBanco Relacional")]
    Fila[("TB3 (Fronteira 3): Camada de Dados\nBroker de Mensagens")]

    Cliente -->|"HTTPS: JSON + Token"| Proxy
    Proxy -->|"HTTP interno"| API
    API -->|"SQL"| DB
    API -->|"Evento de Pedido"| Fila

    style Cliente stroke-width:3px
    style Proxy stroke-width:3px
    style API stroke-width:3px
    style DB stroke-width:3px
    style Fila stroke-width:3px
```

Repare no que esse desenho simples já força você a enxergar. A fronteira entre `TB0` e `TB1` recebe entrada hostil da internet inteira: cabeçalhos manipulados, tokens forjados, tentativas de injeção e rajadas de requisições. Já a fronteira entre `TB1` e `TB2` costuma ser onde times relaxam a guarda achando que "já está na rede interna", esquecendo que um proxy mal configurado pode vazar endereços internos de volta para o cliente ou repassar cabeçalhos forjados como `X-Forwarded-For`. E na fronteira `TB2 -> TB3`, uma porta de banco ou de fila exposta por descuido fora da rede interna transforma um isolamento teórico em porta escancarada.

Desenhar o DFD leva meia hora. Descobrir em pós-mortem que o cache interno estava acessível sem senha leva a reputação do time junto.

## STRIDE e a anatomia de um ataque sistemático

Responder "o que pode dar errado?" no improviso costuma gerar dois extremos ruins: ou o time só pensa em *SQL Injection* e esquece todo o resto, ou a reunião vira um *brainstorming* caótico sobre ataques improváveis de cinema. Para dar método à segunda pergunta de Shostack, a Microsoft popularizou no fim dos anos 1990 o mnemônico **STRIDE**[^2].

> [!NOTE] O que significa STRIDE?
> **STRIDE** é uma taxonomia de seis categorias de ameaças de segurança de software: **S**poofing (Falsificação de Identidade), **T**ampering (Adulteração), **R**epudiation (Repúdio), **I**nformation Disclosure (Vazamento de Informação), **D**enial of Service (Negação de Serviço) e **E**levation of Privilege (Elevação de Privilégio). Cada letra corresponde à violação direta de uma propriedade clássica de segurança.

A força do STRIDE está justamente nessa simetria entre ameaça e propriedade violada. Em vez de adivinhar ataques aleatórios, você percorre cada elemento e cada fronteira do DFD fazendo seis perguntas objetivas:

| Vetor STRIDE | Propriedade Violada | Pergunta Central na Fronteira | Exemplo Universal |
| :--- | :--- | :--- | :--- |
| **S**poofing | Autenticidade | Alguém consegue se passar por outro usuário ou serviço? | Reutilizar token roubado, credencial padrão ativa em produção ou serviço interno sem autenticação mútua. |
| **T**ampering | Integridade | Alguém consegue alterar dados em trânsito ou em repouso sem detecção? | Modificar o preço de um item no payload, adulterar registro de sessão no cache ou injetar fórmula em arquivo CSV exportado. |
| **R**epudiation | Não-repúdio | Alguém consegue executar uma ação crítica e negar depois que foi ele? | Aprovação financeira sem log imutável, ausência de identificador de autor ou token que continua válido após logout. |
| **I**nformation Disclosure | Confidencialidade | Alguém consegue ler dados ou metadados que não deveria ver? | Stack trace detalhado em erro 500, credenciais de teste compiladas no bundle JS, versão exata do servidor ou IP interno em cabeçalho HTTP. |
| **D**enial of Service | Disponibilidade | Alguém consegue derrubar ou degradar o serviço para usuários legítimos? | Login sem limite de taxa (*rate limiting*), upload sem teto de tamanho ou consulta sem paginação travando o banco. |
| **E**levation of Privilege | Autorização | Alguém consegue executar ações acima do seu papel ou sobre recursos alheios? | Usuário comum acessando rota administrativa ou alterando o `id` na URL para ler pedidos de outro cliente (BOLA/IDOR). |

Vale olhar com calma para dois pontos que costumam derrubar até engenheiros experientes.

O primeiro é a diferença entre **autenticação** (*Spoofing*) e **autorização** (*Elevation of Privilege*). Autenticação responde quem você é. Autorização responde o que você pode fazer. Muitas APIs validam o token JWT na entrada, conferem o papel do usuário na rota administrativa e comemoram. Só que, em uma rota operacional aberta a qualquer usuário logado, esquecem de checar se o recurso pedido pertence àquele usuário. Na taxonomia da OWASP API Security, isso atende pelo nome de **BOLA** (*Broken Object Level Authorization*, conhecido antes como IDOR): o sistema sabe quem você é, mas deixa você operar no registro do vizinho porque você mandou o identificador dele no corpo da requisição.

O segundo ponto é o **papel dos agentes de IA na amplificação de riscos STRIDE**. Quem acompanhou os capítulos anteriores desta série já sabe que modelos de linguagem são excelentes para acelerar o caminho feliz. O problema é que, quando você não especifica restrições negativas de segurança, o modelo otimiza para "funcionar rápido e passar nos testes funcionais".

Na prática, isso produz padrões de vulnerabilidade previsíveis em escala industrial:
- adaptadores de autenticação *stub* criados para facilitar o desenvolvimento local que acabam registrados sem restrição de perfil e sobem vivos para produção;
- atalhos de login com senhas fixas deixados no frontend para agilizar demonstrações que acabam compilados no pacote final de JavaScript;
- cabeçalhos de diagnóstico úteis durante o *debugging* de balanceamento de carga que vazam endereços IP privados da rede interna;
- tokens guardados em `localStorage` pela simplicidade de implementação, ficando expostos a qualquer script malicioso em caso de XSS (*Cross-Site Scripting*);
- endpoints de exportação de relatórios que montam linhas CSV por concatenação simples, sem neutralizar células que começam com `=`, `+`, `-` ou `@` (*CSV Formula Injection*).

Nada disso nasce de má-fé do agente nem do desenvolvedor. Nasce do fato de que o caminho feliz nunca testa o que acontece quando alguém abusa da interface.

## Casos de Abuso como BDD negativo e priorização de risco

Identificar ameaças na matriz STRIDE é metade do caminho. Se a lista ficar parada em uma planilha, ela vira documentação decorativa em duas semanas. O passo que transforma modelagem de ameaças em engenharia verificável é converter cada ameaça concreta em um **Caso de Abuso** (*Abuse Case*).

Lembra do {% include post-ref.html ref_id="aidlc-04-bdd-comportamento" text="Capítulo 04 (BDD)" %} e do {% include post-ref.html ref_id="aidlc-06-tdd-testes" text="Capítulo 06 (TDD)" %}? No BDD clássico, escrevemos cenários comportamentais que provam que o sistema faz o que deveria fazer diante de entradas válidas e regras de negócio. Um **Caso de Abuso** é exatamente o espelho disso: um **BDD negativo** que especifica o que o sistema **não pode permitir** quando um ator mal-intencionado tenta quebrar uma invariante de segurança.

Compare a diferença de clareza entre uma frase vaga e um Caso de Abuso bem escrito:

- **Vago:** "O sistema deve ter autorização segura nas rotas de pedidos."
- **Caso de Abuso verificável:** "Dado um cliente autenticado com o papel `ROLE_CLIENTE` (ID `A`), quando ele envia `GET /api/v1/pedidos/999` em que o pedido `999` pertence ao cliente `B`, então a API deve rejeitar a requisição com `403 Forbidden` (ou `404 Not Found` para evitar enumeração) e não retornar nenhum campo do pedido `999`."

Percebeu a mágica? Esse texto não é poesia corporativa. Ele pode virar um teste automatizado determinístico na suíte do backend no mesmo dia. Se um refatoramento futuro ou uma alteração gerada por IA remover a checagem de posse do pedido, o teste do Caso de Abuso quebra o build na hora. Segurança deixa de depender de boa memória na revisão de *pull request* e passa a ser cobrada pelo mesmo mecanismo que protege as regras de domínio.

Só que nem toda ameaça merece a mesma urgência. Tentar mitigar trinta ameaças ao mesmo tempo com a mesma prioridade é a receita certa para paralisar o time e não entregar nada. É aqui que entra a **análise e priorização de riscos**.

Na forma mais pragmática e adotada em engenharia de software, cada ameaça recebe duas notas simples, por exemplo de 1 a 4:
- **Probabilidade (`P`):** quão fácil, barato e provável é alguém explorar aquela falha no ambiente real? Uma porta aberta sem senha ou uma credencial fixa em produção tem probabilidade alta (`4`); um ataque que exige acesso físico ao rack do datacenter tem probabilidade baixa (`1`).
- **Impacto (`I`):** qual o tamanho do estrago se a falha for explorada? Adulterar registros financeiros ou assumir perfil administrativo tem impacto máximo (`4`); expor apenas o nome do servidor web sem vulnerabilidade explorável tem impacto menor (`1` ou `2`).

Multiplicando `P × I`, você obtém uma pontuação objetiva (de 1 a 16) que ordena o backlog sem briga de ego. A partir desse score, cada risco segue uma de quatro estratégias clássicas de tratamento:

1. **Mitigar:** implementar um controle técnico ou de processo para reduzir a probabilidade ou o impacto (o caminho padrão para riscos altos e críticos).
2. **Evitar:** eliminar a funcionalidade ou o fluxo arriscado por completo (por exemplo, não armazenar dados de cartão de crédito no próprio banco e delegar a um gateway).
3. **Transferir:** deslocar parte da responsabilidade ou do impacto financeiro para terceiros (provedores gerenciados de identidade, seguro cibernético, gateways certificados).
4. **Aceitar:** reconhecer formalmente um risco baixo cujo custo de mitigação supera o benefício, registrando a decisão por escrito e com prazo de revisão.

Mesmo depois de mitigar um risco, raramente ele cai para zero. O que sobra é o **risco residual**. Reconhecer que risco zero não existe tira o time da paralisia perfeccionista e coloca a conversa onde ela deve estar: quanto risco residual esse sistema pode suportar de forma consciente?

> [!TIP] Mas Dudu, se eu já rodo um scanner de segurança no CI, para que perder tempo desenhando DFD e matriz STRIDE?
> Essa é a armadilha mais comum de quem começa com segurança de aplicações. Scanners automatizados (tanto SAST, análise estática no código, quanto DAST, análise dinâmica na aplicação rodando) são ótimos para encontrar padrões conhecidos de superfície: cabeçalhos HTTP ausentes, versões antigas de servidor, dependências com CVE pública ou injeções sintáticas óbvias. Só que nenhum scanner entende a regra de negócio do seu sistema. Ele não sabe que um motorista não deveria abrir viagem em nome de outro, não sabe que aquele adaptador de login era um stub temporário de desenvolvimento e não percebe que o seu Compose herdou uma senha de exemplo que anulou o *fail-fast*. O scanner mede higiene de superfície; o Threat Modeling mede falha de desenho. Você precisa dos dois, mas um nunca substitui o outro.

## OWASP ASVS e NIST SSDF no ciclo de vida

Depois de mapear ameaças (STRIDE) e ordenar riscos (`P × I`), surge uma dúvida prática: qual é a régua técnica que diz se os meus controles de autenticação, sessão, autorização e configuração estão bons o bastante para o nível de criticidade do meu sistema?

Sem uma referência consolidada, cada engenheiro inventa seu próprio critério. Para resolver isso no nível da aplicação, a comunidade usa o **OWASP ASVS** (*Application Security Verification Standard*, versão 5.0, que mantém os níveis L1, L2 e L3)[^3].

> [!NOTE] O que é o OWASP ASVS?
> O **OWASP ASVS** (*Application Security Verification Standard*) é um padrão aberto que fornece uma lista estruturada e verificável de requisitos de segurança para aplicações web e APIs, organizados por domínio técnico (autenticação, gestão de sessão, tokens autocontidos, controle de acesso, segurança de frontend web, validação e sanitização, criptografia, logs, comunicação e configuração) e divididos em três níveis crescentes de rigor: **L1**, **L2** e **L3**. Neste capítulo usamos a versão 5.0 (publicada em maio de 2025), a mais recente no momento da escrita.

A beleza do ASVS está nos seus três níveis, porque eles evitam tanto a negligência quanto o excesso de engenharia. O **Nível 1 (L1)** é o piso mínimo de higiene que toda aplicação exposta deveria cumprir: protege contra falhas óbvias exploráveis por scripts automatizados ou atacantes sem grande esforço, como senhas padrão, cabeçalhos básicos ausentes e falhas triviais de validação. Se o seu sistema não passa no L1, ele está vulnerável até a varreduras genéricas da internet.

Já o **Nível 2 (L2)** é o alvo recomendado para a maioria das aplicações corporativas, sistemas que lidam com dados pessoais, operações financeiras cotidianas, trilhas de auditoria ou ativos internos relevantes. Exige defesa em profundidade, gestão rigorosa de sessão e revogação, autorização granular verificada no servidor, logs correlacionados sem vazamento de segredos e comunicação cifrada.

Acima disso entra o território de missão crítica.

O **Nível 3 (L3)** fica reservado para sistemas de altíssima criticidade, como bancos centrais, infraestrutura crítica ou saúde de missão crítica, onde o comprometimento gera dano catastrófico. Exige controles criptográficos rigorosos, isolamento extremo e auditoria profunda de cada componente.

O OWASP ASVS responde **o que** precisa estar seguro no produto. Já o **NIST SSDF** (*Secure Software Development Framework*, publicado como **NIST SP 800-218**, versão 1.1) responde **como** o processo de desenvolvimento inteiro garante que esses controles nasçam e sobrevivam ao longo do tempo[^4].

> [!NOTE] O que é o NIST SSDF (SP 800-218)?
> O **NIST SSDF** (*Secure Software Development Framework*) é um conjunto de práticas fundamentais de desenvolvimento seguro publicado pelo *National Institute of Standards and Technology* (NIST). Em vez de prescrever uma metodologia única (Scrum, Kanban ou AI-DLC), ele organiza os resultados esperados em quatro grandes grupos que se encaixam em qualquer ciclo de vida moderno.

Olhando em visão macro, os quatro grupos do NIST SSDF conversam diretamente com as fases do AI-DLC que estudamos ao longo desta série:

1. **PO (*Prepare the Organization*):** preparar pessoas, processos e ferramentas antes de escrever código. No AI-DLC, é aqui que você define os requisitos de segurança na **Inception**, trava regras no *Harness* e garante que o ambiente de desenvolvimento e o CI tenham ferramentas de verificação configuradas.
2. **PS (*Protect the Software*):** proteger todos os componentes do software contra adulteração e acesso não autorizado. Entra aqui controle de acesso ao repositório, revisão de alterações, proteção de segredos (nunca em código ou logs), integridade de artefatos e *tags* de entrega bem governadas.
3. **PW (*Produce Well-Secured Software*):** produzir software com o mínimo de vulnerabilidades já na origem. É o coração técnico da **Inception** e da **Construction**: realizar *Threat Modeling* (`PW.1`), reutilizar componentes bem mantidos e auditar dependências (`PW.4`), revisar código humano e gerado por IA (`PW.7`) e executar testes de segurança executáveis, incluindo Casos de Abuso e varreduras automatizadas (`PW.8`).
4. **RV (*Respond to Vulnerabilities*):** identificar vulnerabilidades residuais após o lançamento e responder de forma sistemática. Conecta-se diretamente à fase de **Operations**: monitorar alertas, confirmar achados em ambiente real, priorizar por risco (`P × I`) e retroalimentar o ciclo para que a mesma falha não volte no próximo deploy.

Repare como tudo fecha sem costura. O DFD e o STRIDE alimentam `PW.1`. Os Casos de Abuso alimentam `PW.8`. O ASVS calibra o rigor de cada requisito. E a auditoria contínua em produção alimenta `RV`.

## Do prédio pronto à vistoria de fechaduras no laboratório

Agora cabe uma *mea culpa* honesta.

Ao longo desta série, deixamos a segurança para este último capítulo, o Extra E2. Foi uma escolha estritamente didática: misturar DDD, SDD, BDD, CDD, TDD, EDD, Harness e DevOps com modelagem de ameaças desde o segundo capítulo teria transformado cada post em um tratado impublicável. Só que, na vida real de engenharia, segurança não deveria esperar o prédio ficar pronto. Os primeiros Casos de Abuso deveriam nascer lá na **Inception**, sentados na mesma mesa em que escrevemos os cenários de BDD e as invariantes de domínio.

Ao separar as disciplinas para ensinar, acabamos criando o experimento perfeito para testar uma pergunta incômoda.

Nós construímos o prédio inteiro no repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos). Ele tem fundação limpa em DDD, especificação viva, contratos OpenAPI, testes de mutação, regressão visual, *Harness* determinístico e alta disponibilidade com duas réplicas atrás do Nginx.

Só faltou uma pergunta: **escolhemos os sistemas de segurança certos para esse prédio?**

Pense no mundo físico. Um banco guardado por uma chave Papaiz simples na porta da frente não é particularmente seguro; qualquer pessoa com um grampo e cinco minutos de paciência entra no cofre. Por outro lado, uma casa comum equipada com trava biométrica de titânio, leitor de íris e porta blindada de duas toneladas também não é prática; o custo é absurdo e você fica trancado do lado de fora se acabar a energia. A fechadura certa depende do que existe dentro do prédio e de quem tenta entrar.

No nosso laboratório, o prédio é um ledger de frota compartilhada: registra saídas, chegadas, abastecimentos e retificações imutáveis, identifica condutores e separa perfis operacionais (`ROLE_SERVIDOR`) de gestão (`ROLE_GESTAO_FROTA`). Ele não é um banco central (ASVS L3 seria exagero), mas também não é um site estático de receitas (ASVS L1 sozinho não basta). O alvo natural dele é **OWASP ASVS Nível 2**, usando o L1 como piso inegociável.

E para essa vistoria, impusemos uma regra simples: **zero alteração no código de produção**.

Na tag `cap-10-seguranca`, em vez de maquiar o repositório antes de mostrar o resultado, auditamos o estado exato entregue em `cap-09-devops`, documentamos toda a modelagem e as evidências reais em `docs/security/` e olhamos para o espelho sem filtro.

## DFD, fronteiras de confiança e matriz STRIDE no ledger de frota

O primeiro artefato criado em `docs/security/dfd-trust-boundaries.md` foi o DFD da topologia real que colocamos de pé no {% include post-ref.html ref_id="aidlc-e1-devops-odd" text="Extra E1" %}. Nada de arquitetura idealizada no papel: desenhamos exatamente o que o `docker-compose.yml --profile full` sobe hoje.

```mermaid
flowchart TB
    Browser["TB0: Cliente Não Confiável\nSPA Vue 3 com JWT no localStorage"]
    Nginx["TB1: Borda HTTP (Nginx :5173)\nNginx 1.27.5 (Proxy Reverso + SPA)"]

    BE["TB2: Rede Interna Docker\nbackend-1 e backend-2 (:8080)"]

    PG[("TB3: PostgreSQL 16\n(ledger_eventos)")]
    Redis[("TB3: Redis 7\n(refresh:token:*)")]
    RMQ[("TB3: RabbitMQ 3.13\n(notificações)")]
    SMTP["TB3: SMTP / Mailpit\n(auditoria)"]

    Browser -->|"HTTP :5173"| Nginx
    Nginx -->|"HTTP :8080"| BE
    BE -->|"JDBC"| PG
    BE -->|"RESP sem senha"| Redis
    BE -->|"AMQP"| RMQ
    BE -->|"SMTP"| SMTP

    style Browser stroke-width:3px
    style Nginx stroke-width:3px
    style BE stroke-width:3px
    style PG stroke-width:3px
    style Redis stroke-width:3px
    style RMQ stroke-width:3px
    style SMTP stroke-width:3px
```

Só de olhar para as quatro fronteiras (`TB0` a `TB3`), as ameaças saltam aos olhos. Aplicando o STRIDE sistematicamente sobre esse desenho, consolidamos dez ameaças prioritárias (`T01` a `T10`) em `docs/security/matriz-stride.md`, das quais as cinco mais críticas já bastam para ilustrar o tamanho do aprendizado:

| ID | Vetor STRIDE | Onde mora o problema | Score (`P×I`) |
| :--- | :--- | :--- | :---: |
| **T01** | **S**poofing | `StubLdapAuthAdapter` permanece ativo mesmo com `SPRING_PROFILES_ACTIVE=prod`, aceitando credenciais fixas de demonstração. | **16 (Crítico)** |
| **T02** | **T**ampering / **E**levation | Redis publicado na porta `6379` sem autenticação permite ler sessões (`refresh:token:*`) e papéis em memória; a adulteração é inferida, não testada. | **12 (Crítico)** |
| **T08** | **I**nformation Disclosure / Config | Fallbacks de segredos no `docker-compose.yml` (`:-frota_secret`, `JWT_SECRET` de dev) anulam o *fail-fast* do `application-prod.yaml`. | **12 (Crítico)** |
| **T03** | **S**poofing / **R**epudiation | Após `POST /api/v1/auth/logout`, o `accessToken` JWT continua aceito pela API por até 15 minutos por falta de revogação (`jti`). | **9 (Alto)** |
| **T04** | **E**levation (BOLA) | Usuário `ROLE_SERVIDOR` é barrado em `/api/v1/gestao/**`, mas consegue enumerar todos os condutores em `GET /api/v1/condutores`; operar em nome de terceiros não foi testado. | **9 (Alto)** |

Somam-se a isso a ausência de cabeçalhos de proteção no Nginx (`T07`, score 9), a exposição de credenciais de demonstração no bundle de produção do frontend (`T05`, score 8), o vazamento de versão do Nginx e de IP interno em `X-Upstream` (`T06`, score 8), a falta de *rate limiting* no login (`T09`, score 6) e a exportação CSV sem neutralização de fórmulas (`T10`, score 6).

Para cada ameaça prioritária, escrevemos o respectivo Caso de Abuso (`CA01` a `CA05`) e cruzamos o estado atual contra o checklist **OWASP ASVS** e os quatro grupos do **NIST SSDF** em `docs/security/asvs-ssdf-checklist.md`. A conclusão foi imediata: o prédio ganhou *healthcheck*, *failover* e observabilidade no Extra E1, mas ainda está abaixo do piso ASVS L2 em autenticação, gestão de sessão e borda HTTP.

## Auditoria direta e a surpresa do OWASP ZAP

Modelagem no papel é hipótese; evidência em terminal é fato. Para validar cada linha da matriz STRIDE sem achismo, rodamos uma bateria em três camadas diretamente sobre o snapshot `cap-09-devops` (todos os comandos e saídas reais estão registrados em `docs/security/relatorio-auditoria-direta.md`).

### Camada 1: verificações estáticas (offline)

A primeira surpresa veio sem nem subir um contêiner. Rodando `docker compose --profile full config` sem `.env`, o Compose renderizou a configuração efetiva com `SPRING_PROFILES_ACTIVE: prod`, mas preencheu silenciosamente:

```yaml
DB_PASSWORD: frota_secret
RABBITMQ_PASSWORD: frota_secret
JWT_SECRET: a-que-ponto-chegamos-dev-secret-key-min-32-bytes-long-2026
```

Lembra do *fail-fast* que configuramos com orgulho no `application-prod.yaml` no Extra E1? Ele funciona perfeitamente quando você roda o JAR direto. Mas, no `docker-compose.yml`, os operadores de fallback `${VAR:-valor_padrao}` entregam valores padrão para o Spring Boot, anulando a trava de segurança se alguém esquecer de preencher uma variável. Além disso, o Compose publica `5432` (PostgreSQL), `6379` (Redis) e `5672`/`15672` (RabbitMQ) sem restringir ao endereço `127.0.0.1`, deixando essas portas escutando em `0.0.0.0` (e acessíveis fora das regras comuns de firewall de host caso não exista filtro explícito na cadeia `DOCKER-USER`).

Na sequência, inspecionamos o bundle compilado de produção do frontend (`frontend/dist/assets/index-B7LH0OaU.js`). O código minificado carregava em texto claro os atalhos de demonstração (`"Atalhos de Demonstração (1 toque)"`, `usuario:"condutor.ok"`, `usuario:"gestao.frota"`) e a própria senha de teste (`s.value="senha123"`). Atenção: `senha123`, `frota_secret` e o `JWT_SECRET` de desenvolvimento são literais públicos de demonstração do nosso laboratório, nunca segredos reais; o problema não é o valor em si, e sim ele estar ativo ou compilado onde não deveria. Para fechar a etapa estática com uma boa notícia, rodamos `npm audit --omit=dev` no frontend: **`found 0 vulnerabilities`**.

### Camada 2: testes dinâmicos contra o stack de produção

Subimos o ambiente completo com `make prod-up` usando um `.env` temporário (removido ao final da bateria) e fomos testar cada fronteira ao vivo:

1. **Prova do stub ativo em `prod`:** um `POST http://localhost:5173/api/v1/auth/login` com `condutor.ok` e `senha123` retornou **`200 OK`** com `accessToken`, `refreshToken` e `papeis: ["ROLE_SERVIDOR"]`. A resposta também devolveu `Server: nginx/1.27.5` e `X-Upstream: 172.20.0.6:8080`, revelando a versão exata do servidor web e o endereço IP interno do contêiner na rede Docker.
2. **Cabeçalhos HTTP ausentes na borda:** um `GET http://localhost:5173/` confirmou a ausência completa de `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` e `Strict-Transport-Security`.
3. **RBAC (*Role-Based Access Control*) funcionando vs. superfície de BOLA:** usando o token de `ROLE_SERVIDOR`, a chamada `GET /api/v1/gestao/auditoria/eventos` foi corretamente bloqueada com **`403 Forbidden`**. Em contrapartida, `GET /api/v1/condutores` retornou **`200 OK`** com a lista de condutores cadastrados, abrindo superfície para enumeração de dados cadastrais.
4. **JWT válido após logout:** chamamos `GET /api/v1/condutores` (`200 OK`), executamos `POST /api/v1/auth/logout` (`204 No Content`) e repetimos imediatamente `GET /api/v1/condutores` com o **mesmo `accessToken`**. Resposta: **`200 OK`**. O logout respondeu `204`, mas o token de acesso continuou aceito pela janela inteira de 15 minutos.
5. **Redis aberto sem senha:** uma conexão TCP direta em `127.0.0.1:6379` sem nenhum comando `AUTH` aceitou `KEYS refresh:token:*` e `GET refresh:token:...`, devolvendo em texto claro o JSON completo da sessão ativa com dados pessoais e papéis (`familyId`, `usuario`, `nome`, `email`, `papeis: ["ROLE_SERVIDOR"]`). Escrever nessa chave seria o passo seguinte do atacante, mas isso não chegamos a testar.

### Camada 3: DAST com OWASP ZAP Baseline e a lição literária do scanner

Por fim, apontamos o **OWASP ZAP** (*Zed Attack Proxy*)[^5] em modo passivo (`zap-baseline.py`) contra `http://localhost:5173`:

```bash
docker run --rm --network host -t ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://localhost:5173
```

O resultado saiu em poucos segundos: **`FAIL-NEW: 0 | WARN-NEW: 9 | PASS: 59`**.

À primeira vista, alguém apressado olharia para `FAIL-NEW: 0` e respiraria aliviado. Só que a leitura atenta dos nove avisos (o nono, `[10049]`, só reclama de conteúdo cacheável) conta uma história bem mais interessante. O ZAP flagrou na hora a ausência de `X-Frame-Options` (`[10020]`), `X-Content-Type-Options` (`[10021]`), `Content-Security-Policy` (`[10038]`), `Permissions-Policy` (`[10063]`) e `Cross-Origin-Embedder-Policy` (`[90004]`), apontou o vazamento de versão no cabeçalho `Server` (`[10036]`), percebeu que o fallback da SPA devolve `200 OK` até para `/robots.txt` e `/sitemap.xml` (`[10109]`) e disparou um alerta específico: **`nginx Version with Known Vulnerabilities [20020]`** na imagem `nginx/1.27.5` que tínhamos acabado de empacotar.

Agora repare na ironia que transforma esse teste em uma aula inesquecível.

O ZAP é como um revisor meticuloso que lê a primeira página do seu romance, circula nove vírgulas fora do lugar, aponta uma edição desatualizada do dicionário na estante e entrega o parecer com zero erros graves. Enquanto isso, ele nunca abriu o segundo capítulo onde o personagem principal entra no cofre do banco com uma senha de demonstração (`StubLdapAuthAdapter`), lê o diário de todas as sessões no Redis sem bater na porta e continua circulando pelo prédio depois de devolver o crachá no `/logout`.

É essa lacuna entre o que uma ferramenta automática enxerga em poucos segundos e o que só uma mente treinada em modelagem de ameaças descobre que torna a Engenharia de Software Seguro uma disciplina fascinante. O scanner nunca vai substituir o engenheiro que desenha fronteiras de confiança; ele apenas libera o engenheiro do trabalho braçal para caçar as falhas que realmente derrubam um sistema.

## Fechando a jornada

Chegamos ao décimo e último capítulo da série **Ciclo de Vida de Software na Era da IA**.

Saímos lá do {% include post-ref.html ref_id="aidlc-01-dlcs-ao-ai-dlc" text="Capítulo 01" %}, discutindo por que jogar prompts soltos em uma janela de chat não é engenharia, e atravessamos todas as disciplinas que transformam agentes de IA em multiplicadores confiáveis: DDD, SDD, BDD, CDD, TDD, EDD, Harness, Operations com ODD e, agora, a lente transversal de segurança com Threat Modeling, STRIDE, OWASP ASVS e NIST SSDF. Tudo documentado, versionado e reproduzível no repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos), com a tag `cap-10-seguranca` fechando o ciclo.

Se os achados desta auditoria deixaram aquela coceira saudável de engenheiro querendo fechar cada uma dessas brechas na prática, blindar sessões, endurecer contêineres, automatizar Casos de Abuso e montar um pipeline completo de defesa, essa curiosidade não é acidente. Segurança de software merece fôlego próprio, sem pressa e sem atalhos, tema que certamente vai render uma futura série dedicada por aqui.

Até lá, o prédio está de pé, a planta está limpa e você sabe exatamente qual fechadura precisa trocar antes de abrir as portas.

## Referências

[^1]: **Threat Modeling: Designing for Security** {*Adam Shostack*} ([Link](https://shostack.org/books/threat-modeling-book-2nd-edition))
[^2]: **Microsoft Security Development Lifecycle: Threat Modeling (STRIDE)** {*Microsoft Learn*} ([Link](https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats))
[^3]: **OWASP Application Security Verification Standard (ASVS)** {*OWASP Foundation*} ([Link](https://asvs.owasp.org/))
[^4]: **Secure Software Development Framework (SSDF) Version 1.1 (NIST SP 800-218)** {*NIST CSRC*} ([Link](https://csrc.nist.gov/pubs/sp/800/218/final))
[^5]: **OWASP ZAP Baseline Scan** {*Zed Attack Proxy*} ([Link](https://www.zaproxy.org/docs/docker/baseline-scan/))
