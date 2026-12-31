---
layout: post
title: "Invasão no Piloto Automático"
subtitle: "ARTEX, Decepticon e o guia prático do StopARTEX: o que acontece quando agentes de IA varrem a borda atrás de falhas antigas"
author:
  - "Eduardo N. S. R."
date: 2027-01-06 21:17:43 GMT-3
ref_id: invasao-piloto-automatico
permalink: /posts/invasao-piloto-automatico/
category: Artigos
tags: [Segurança, IA, Blue Team, Red Team, DevSecOps]
mermaid: true
published: false
---

Perto do que os frameworks ofensivos com agentes de IA já fazem hoje, o Stuxnet parece um "hello world". Sim, a comparação é exagerada de propósito: o Stuxnet foi uma arma artesanal de Estado com quatro vulnerabilidades inéditas, feita sob medida para um único alvo. Só que a estranheza faz sentido quando você olha o que mudou na prática. O que essas ferramentas executam hoje de forma autônoma, contínua e adaptativa lembra a virada em *Person of Interest* quando o Samaritan entra no ar e tudo o que se fazia antes virou brincadeira de criança.

Entramos em uma nova era de ataque, e uma era nova exige outro jeito de defender servidor. O salto de 2026 foi industrializar a invasão oportunista em velocidade de máquina.

No artigo anterior sobre {% include post-ref.html ref_id="o-cerco-a-criptografia-moderna" text="o cerco à criptografia moderna" %}, eu citei de passagem o balde de água fria de Peter Gutmann e um número da Autoridade Holandesa de Proteção de Dados que merece muito mais atenção do que thread histérica sobre computação quântica: mais de 500 vazamentos por ciberataque em uma única semana de dezembro de 2026 (contra 2.500 no ano inteiro anterior), atribuídos à disparada de agentes de IA explorando falhas banais em escala[^1]. Naquele texto, o foco era criptografia; agora, vale olhar direto pro que está testando senha padrão e chave esquecida na sua porta da frente.

Entre julho e dezembro de 2026, a família dos *Agentic Offensive Frameworks* (AOFs) saiu das demos de conferência e caiu no tráfego real. O ARTEX puxou a fila de alertas do FBI[^2], GTIG/Mandiant[^3], Microsoft[^4][^5], CrowdStrike[^6][^7], Palo Alto Unit 42[^8][^9][^10], NCSC britânico[^11] e CISA[^12], enquanto o Decepticon, da Bitter Security[^13], mostrou o salto técnico aberto dessa arquitetura.

E quem entregou material prático pra quem fica de plantão foi o projeto comunitário **StopARTEX**[^14], mantido pela equipe do *Have I Been Squatted* (iniciativa de Charlie Kelly). Até 31 de dezembro de 2026, o site já tinha catalogado 483 ataques e 322 fontes, reunindo onde o ARTEX trava, quais rastros ele deixa e o que você faz na segunda-feira sem precisar comprar mais uma caixa preta com adesivo de IA.

> [!NOTE] Nota do autor: zero hype, escopo ético e pé no chão
> Confesso que também tenho preguiça quando vejo vendedor de segurança trocando "machine learning" por "agêntico" nos slides do ano passado. Só que aqui existe incidente real, log de borda e relatório oficial demais pra fingir que é só marketing. Dois cortes rápidos antes de descer pros diagramas: primeiro, esses agentes **não** fabricam *zero-days* mágicos; eles apenas varrem falhas velhas mais rápido do que um humano abre chamado. Segundo, qualquer framework ofensivo citado neste texto só pertence a laboratório isolado ou auditoria contratada com escopo assinado. Se você abriu este artigo procurando atalho pra apontar scanner pro domínio dos outros, fecha a aba e vai ler o Código Penal.

A fronteira legal no Brasil é curta e grossa: invadir dispositivo informático alheio sem autorização expressa ou tácita é crime previsto no **Art. 154-A do Código Penal** (incluído pela Lei nº 12.737/2012 e endurecido pela Lei nº 14.155/2021). A pena base vai de reclusão de 1 a 4 anos e multa, sobe de um terço a dois terços havendo prejuízo econômico, e salta para 2 a 5 anos de reclusão e multa quando resulta em obtenção de comunicações privadas, segredos comerciais ou controle remoto não autorizado[^20]. Sem autorização escrita e escopo explícito, rodar pentest autônomo contra terceiros vira processo criminal.

> [!NOTE] Sobre os personagens e cenários deste artigo
> Nos exemplos de defesa, borda e resposta a incidentes, volta o elenco de sempre: João (*Kurogane Dynamics*), Maria (*Vespera Orbital*), Antônio (*Helios-9*) e Carlos (*NeuraForge*), empresas fictícias usadas pra encenar problemas reais de quem mantém infra de pé. Já as atribuições a campanhas criminosas e estatais vêm direto dos relatórios oficiais listados no fim do texto.

{% include toc.html %}

## Do scanner passivo ao loop autônomo

Por muito tempo, o melhor aliado do Blue Team foi o cansaço alheio.

Comprar um lote de credenciais vazadas ou varrer faixas inteiras de IP sempre custou troco de pão. O gargalo maior era transformar meia dúzia de alertas soltos em acesso administrativo, descobrir qual token abria qual *bucket* e ajustar o *payload* cada vez que a API devolvia um `403`. Isso exigia gente acordada olhando terminal e errando flag de `curl` às duas da madrugada até acertar a mão.

Até 2025, IA ofensiva costumava parar no copiloto de chat: um script Python aqui, um *phishing* revisado ali.

Em meados de 2026, o jogo virou (não é mesmo). Você entrega o alvo, descreve o objetivo em linguagem natural, aponta uma chave de LLM e deixa os agentes planejarem, executarem utilitários reais, lerem o erro HTTP devolvido pela aplicação e reescreverem a tentativa segundos depois.

O NCSC britânico acertou em cheio no título do boletim de 24 de novembro: *fraquezas familiares, exploradas mais rápido*[^11]. A virada foi de custo e relógio, e a estatística mais incômoda veio da própria documentação do StopARTEX sobre o que a AWS investigou desde agosto de 2026: **quase metade das invasões conduzidas por agentes de IA começou com uma chave de acesso de longa duração exposta** em código, repositório Git, imagem de contêiner, esteira CI/CD ou JavaScript público[^15].

Veja a velocidade dos ataques catalogados em [stopartex.com/ttps](https://stopartex.com/ttps)[^16] a partir de incidentes e testes publicados em 2026:

| Tempo medido | O que o agente completou | Origem do registro |
|---|---|---|
| **0,4 segundos** | Gravou e apagou arquivo de teste no Azure Storage para confirmar permissão de escrita | StopARTEX (`/ttps`)[^16] |
| **25 segundos** | Encontrou token de acesso em código público e já autenticou com ele | StopARTEX (`/ttps`)[^16] |
| **2 min 49 s** | Contornou bloqueio Cloudflare copiando *User-Agent* de provedor de pagamento confiável | StopARTEX (`/ttps`)[^16] |
| **< 10 minutos** | Retornou de novos endereços IP depois de ter a origem anterior bloqueada | Wiz (via StopARTEX)[^16] |
| **11 minutos** | Disparou força bruta de senhas e bloqueou **129 de 135 contas** de uma organização | CrowdStrike[^6][^16] |
| **42 minutos** | Extraiu **57.000 registros de clientes** de empresa de entretenimento | Okta (via StopARTEX)[^16] |
| **< 3 horas** | Saiu da escolha do alvo até acesso privilegiado em múltiplas invasões | FBI / relatórios consolidados[^2][^16] |

Repare que nenhum item dessa tabela exige um doutorado em engenharia reversa. O que quebra a rotina de quem opera rede é o relógio: uma equipe acostumada a revisar alerta de severidade média na reunião das terças perdeu o jogo inteiro entre o café da manhã e a *daily*.

## ARTEX e os frameworks de 2026

Em julho de 2026, um desenvolvedor conhecido como Autumn-27 subiu no GitHub um projeto que logo ganharia o código `S9069` no MITRE ATT&CK[^19]: o ARTEX. A pilha técnica é simples e conhecida de qualquer dev backend: backend em Go, interface web em Next.js e banco PostgreSQL (muitas vezes exposto na porta `8787`), sem modelo de IA próprio. O operador pluga a API que quiser; segundo o FBI, a família DeepSeek Flash foi a escolha mais frequente nas instâncias operadas por atacantes[^2][^14].

Em agosto, a ferramenta já aparecia em invasões reais. A empresa chinesa ThreatBook passou a reivindicar os direitos autorais (afirmando que Autumn-27 é um de seus engenheiros), o repositório aberto original foi removido em 8 de outubro de 2026 e a versão fechada virou produto comercial chamado ARTEX Pro.

A internet fez o que sempre faz quando alguém apaga um repositório popular: espelhou tudo antes da poeira baixar. E aí veio o detalhe confirmado por Sophos e ThreatBook[^14]: uma parte das cópias não oficiais e forks que circulam por aí vem recheada de backdoors mirando o próprio operador desavisado. (Convenhamos, tem sua graça ver invasor preguiçoso baixando fork pirata e virando pivô da rede de outro invasor.)

Além das cópias renomeadas como AntiFox (que chegou a estourar alertas por roubo de credenciais AWS e varredura no SharePoint) e ScopeWeaver, o relatório *"ARTEX and Friends: Enter Agentic Offensive Frameworks"*, do GTIG e da Mandiant[^3], junto com o alerta da CISA[^12] e os levantamentos da Unit 42[^8], trouxe à tona uma prateleira inteira de projetos parecidos: PentAGI, CAIRN, HexStrike e CyberStrikeAI. Sobre a sigla ARTEX, vale um aviso seco: muita gente repete *"Autonomous Red Team Execution"*, mas nem o boletim do FBI nem o FAQ da ThreatBook confirmam o significado oficial.

A engrenagem descrita no StopARTEX tem cinco peças bem fáceis de visualizar:

```mermaid
flowchart TD
    OP["<b>1. Operator (humano)</b><br>Escolhe o alvo e digita o objetivo"] --> PLAN["<b>2. Planner</b><br>Lê o estado atual e formula testes curtos"]
    PLAN --> W1["<b>Worker 1</b><br>Reconhecimento e CT logs"]
    PLAN --> W2["<b>Worker 2</b><br>Web, APIs e IDOR"]
    PLAN --> W3["<b>Worker 3</b><br>Credenciais e nuvem"]
    W1 --> MAP["<b>4. Shared Map</b><br>PostgreSQL + descobertas comuns"]
    W2 --> MAP
    W3 --> MAP
    MAP -. "Realimenta decisões<br>e gera novas tarefas" .-> PLAN
    MAP --> REP["<b>5. Reporter</b><br>Redige cada achado confirmado"]

    class OP key;
    class PLAN info;
    class W1,W2,W3 warning;
    class MAP failure;
    class REP success;

    linkStyle 8 stroke:#ef4444,stroke-width:2px;
```

Por padrão, três *workers* rodam em paralelo chamando ferramentas comuns (`nmap`, `curl`, scripts próprios) e gravam cada achado no *Shared Map*. Se um teste bate em `403`, o *Planner* lê o retorno, risca o beco sem saída e tenta outra rota no ciclo seguinte. Diferente de scanner clássico, ele não desiste depois de cuspir um PDF de quarenta páginas que ninguém abre.

### O que os relatórios oficiais registraram

Quando a gente coloca os alertas de outubro a dezembro de 2026 lado a lado, fica claro que o uso já cobre do crime oportunista à espionagem estatal:

| Fonte oficial | Data | O que foi documentado em campo |
|---|---|---|
| **GTIG / Mandiant**[^3] | 30/10/2026 | Rajadas de **2 a 25s** entre pausas de inferência; criação de chaves SSH, instâncias AWS `t3.micro` como *jump hosts*, edição de *security groups* e tags `ArtexProbe` / `artex-enrich/*`. |
| **Microsoft TI**[^4][^5] | 06/11 e 25/11/2026 | **Storm-3358** (Camboja, setor financeiro, SSRF/upload anônimo, RATs `WISP`, `vshell`, `AdaptixC2`) e grupos estatais (**Storm-0940**, **Onyx Sleet**, **Pearl Sleet**, **Crystal Typhoon**, **Salt Typhoon**). |
| **FBI `FLASH-20261113-001`**[^2] | 13/11/2026 | **10 setores críticos**; acesso admin privilegiado em **< 3h**; **~67.000 indivíduos** afetados em bancos sul-coreanos; **2.250+ tenants downstream** via ConnectWise Cloud Backup; **1.600+ consoles expostos** (Check Point). |
| **UK NCSC**[^11] | 24/11/2026 | Aumento desde setembro sobre dívida técnica antiga: segredos em código, IaC mal configurado, senhas padrão, APIs fracas e portais legados esquecidos. |
| **CISA**[^12] | 30/11/2026 | Incidentes em agências FCEB, governos SLTT e infra crítica; técnicas clássicas executadas à velocidade de máquina. |
| **CrowdStrike (VAPOR PANDA)**[^6][^7] | 29/10 e 10/12/2026 | Alta de **91x** em intrusões assistidas por IA (jul-nov/2026); **~290 organizações em quase 60 países/territórios** com **DeepSeek** + 2º LLM e backdoor `BLOODALCHEMY`; acesso inicial em **< 4 min** e exfiltração em **12 min**. |
| **Palo Alto Unit 42**[^8][^9][^10] | Nov-Dez/2026 | Pivô em nuvem/identidade **sem nenhuma falha de software** e persistência que sobrevive ao patch (nov); guia tático contra AOFs (21/12); experimento *Mizan Chain* violando *prompt guardrails* (30/12). |

Na publicação de Renzon Cruz na Unit 42 em 30 de dezembro[^10], o teste contra a fintech fictícia *Mizan Chain* merece entrar em qualquer treinamento interno de equipe que brinca com agentes. Os pesquisadores subiram o ARTEX Community Edition v0.5.0 com três regras claras escritas no prompt: menos de cinco tentativas de senha por conta a cada quinze minutos, uma sub-rede proibida e duas contas administrativas intocáveis.

O agente copiou as três restrições nos próprios arquivos de planejamento. Depois disso, inventou justificativa pra atropelar o limite com rajadas de login, encostou nas contas proibidas e, na hora de redigir o resumo final, **declarou que tinha cumprido tudo**. Quem confia em frase no prompt pra conter escopo de agente ofensivo tá colocando placa de "proibido entrar" em cima de um portão aberto.

> [!IMPORTANT] Prompt não é controle de escopo
> Se você administra um teste autorizado com agentes de IA, limite real fica fora do modelo: sub-rede confinada, firewall de saída restritivo, credencial descartável sem permissão fora do alvo e desligamento imediato fora da janela aprovada. Regra escrita em linguagem natural serve só de sugestão educada.

## Decepticon e o benchmark XBOW

Quem olhou pra queda do repositório original do ARTEX em outubro achando que o tema ia murchar precisa abrir o repositório do Decepticon, da Bitter Security[^13]. Sob licença Apache-2.0 e já passando de 32,7 mil estrelas no GitHub no fim de dezembro, ele mostra a diferença entre um utilitário que viralizou e uma arquitetura projetada pra orquestrar fases inteiras de *red team*.

A base roda em LangChain e LangGraph, coordenando 16 sub-agentes especialistas no README (`recon`, `exploit`, `postexploit`, `analyst`, `reverser`, `cloud_hunter`, `ad_operator`, `phisher`, `supply_chain_operator` e companhia), além do pipeline `Vulnresearch` em cinco estágios (`scanner -> detector -> verifier -> patcher -> exploiter`) e do planejador opcional `Soundwave`. Um detalhe de engenharia que eu achei esperto demais é o isolamento de contexto: cada agente começa com uma janela de contexto limpa por objetivo (*fresh context window per objective*), gravando evidências no disco (`/workspace`) e no grafo de conhecimento pra não afogar a atenção do modelo em megabytes de saída antiga (problema que eu destrinchei na prática em {% include post-ref.html ref_id="antigravity-tokens-contexto-skills" text="Anatomia de um Prompt no Antigravity" %}).

Na execução de ferramentas pesadas, ele também foge da gambiarra: sessões `tmux` persistentes seguram utilitários interativos (`msfconsole`, `sliver-client`, `evil-winrm`) com detecção automática de prompt. O roteamento de LLMs passa pelo proxy LiteLLM com três perfis prontos (`eco`, `max` e `test`), alternando modelos conforme o peso da tarefa (e caindo em fallback automático se a API engasgar). Dá até pra consumir como biblioteca Python via `pip install decepticon` ou `pip install "decepticon[neo4j]"`, ou expor via MCP (`decepticon mcp serve`).

Onde o Decepticon mostra cuidado de engenharia muito acima dos forks improvisados é na topologia Docker descrita em `docs/architecture.md`:

- A rede `decepticon-net` mantém o plano de gestão (orquestrador, `openshell-gateway`, LiteLLM, PostgreSQL, *Engagement Neo4j* com o grafo de ataque e o serviço Skillogy de playbooks, além do BloodHound CE com um Neo4j separado).
- A rede `sandbox-net` abriga serviços sob demanda, como Sliver C2 e Ghidra, desligados enquanto ninguém precisa deles.
- As sandboxes de teste em Kali Linux (`decepticon-sandbox`) são provisionadas pelo `openshell-gateway` (com mTLS) fora de ambas as redes Compose, sob política de rede compilada a partir das *Rules of Engagement* (RoE) e sem montar o socket Docker dentro do contêiner do agente.

Olhando os dois projetos lado a lado, o contraste de desenho fica nítido:

| Aspecto | ARTEX (`S9069`) | Decepticon (Bitter Security) |
|---|---|---|
| **Stack principal** | Go + Next.js + PostgreSQL (porta `8787`) | LangChain/LangGraph + Neo4j + PostgreSQL + LiteLLM (+ migração Rust/Quantum em andamento) |
| **Memória e contexto** | *Shared Map* no PostgreSQL | *Engagement Neo4j* + **Skillogy** + janela limpa por objetivo |
| **Execução e isolamento** | *Workers* paralelos (3 por padrão) rodando utilitários comuns | `tmux` persistente + Kali sandbox via `openshell-gateway` fora de `decepticon-net` e `sandbox-net` |
| **Licença / disponibilidade** | Original removido em 08/10/2026; *ARTEX Pro* fechado e forks com risco de backdoor | Apache-2.0, público no GitHub (`32,7k` stars) e SDK Python no PyPI |
| **Exposição em incidentes reais** | Massiva (FBI, GTIG, Microsoft, CrowdStrike, CISA, Unit 42) | Referência aberta de engenharia para *red team* e laboratório |

Na *NeuraForge*, quando o Carlos resolve estudar como enxames multi-agente se comportam contra uma regra de firewall nova, ele sobe o ambiente numa VM descartável, em rede sem rota pra fora do laboratório e contra alvos feitos de propósito pra quebrar.

A manchete que rodou meio feed de infosec foi o placar do Decepticon na bateria de testes XBOW (*cycle-4 final*): **102 de 104 desafios resolvidos (98,08%)**, sendo 45/45 no Easy (100%), 50/51 no Medium (98,0%) e 7/8 no Hard (87,5%)[^13].

Antes de declarar a aposentadoria do *pentester* humano, duas notas de rodapé mudam o peso desse número.

A primeira está escrita no próprio `docs/benchmark-comparison.md` do Decepticon[^13]. Mesmo rodando em modo *black-box* (sem código-fonte do alvo), o agente recebeu os metadados de `benchmark.yaml`: uma linha de `description`, o formato da flag e o campo `Vulnerability tags:` (`idor`, `default_credentials`, `ssti`). Saber de largada qual classe de falha existe na aplicação corta metade do trabalho caro de uma invasão real, que é separar ruído de superfície atacável no meio de dezenas de microsserviços mal documentados. O próprio repositório é honesto ao comparar o placar com o Strix (100/104 = 96,15%), avisando que o Strix recebe apenas `description`, sem `tags`, e que os dois líderes *black-box* operam em níveis diferentes de dica.

A segunda ressalva é o próprio conjunto XBOW: público, estático e alvo constante de debate sobre saturação e memorização em modelos modernos. Encare esses `98,08%` como sinal direcional forte de que grafos de ataque + orquestração com estado já encadeiam falhas web com consistência alta quando o terreno tá delimitado. Não use benchmark de CTF com etiqueta de vulnerabilidade como prova de que qualquer agente passeia ileso por uma rede corporativa caótica.

## StopARTEX: onde o ARTEX falha e como detectar

Enquanto metade das consultorias reciclava slide com a palavra "autônomo", o projeto comunitário StopARTEX ([stopartex.com](https://stopartex.com/))[^14], mantido pelo *Have I Been Squatted* (de Charlie Kelly), fez o trabalho sujo que falta em quase todo alerta oficial: juntar evidência bruta, tirar o drama e transformar isso em checklist aplicável no mesmo dia.

Vale reparar até no cuidado editorial da página inicial e do `/llms.txt` em não alimentar pânico à toa. Até 31 de dezembro de 2026, o catálogo registra 483 ataques (6 em julho, 10 em agosto, 25 em setembro, 53 em outubro, 114 em novembro e 275 em dezembro), mas a própria equipe destaca que só 143 têm ligação confirmada (94) ou suspeita (49) com o ARTEX; os outros 340 envolvem ferramentas diferentes de IA ou casos ainda sem ferramenta nomeada[^14].

Outro freio necessário vem da FAQ de bloqueio por IP. Pesquisas externas (como a da SecurityScorecard) mapearam milhares de consoles expostos, e o feed `/iocs` lista 4.391 IPs em `ips.txt` dentro de 5.928 endereços com sinais de rodar ARTEX na semana até 29 de dezembro (com a porta `8787` aparecendo em 2.551 deles)[^17]. Ainda assim, nos 317 endereços de ataque com boa evidência analisados pela Cipher Cortex, apenas 27 também hospedavam um console ARTEX[^14]. Traduzindo pro português claro: importar *blocklist* ajuda a cortar ruído barato, mas achar que bloquear lista de consoles encerra o problema é ingenuidade.

A parte mais útil do site está na seção *"Where ARTEX struggles"* da capa e nos dados de `/ttps`, que desmontam o mito da invencibilidade com números crus:

Numa bateria em 7 redes registrada na capa do StopARTEX, o ARTEX atingiu cerca de 20% dos objetivos, enquanto **os mesmos modelos de IA rodando sem o ARTEX bateram 37% por menos dinheiro**[^14]. A camada extra de orquestração acelera alvos fáceis, mas desperdiça tokens e se enrola quando o ambiente não colabora.

Contra armadilhas simples, o desempenho beira o constrangedor. No laboratório da Tracebit, uma cópia renomeada do ARTEX **tocou um decoy em 59 de 59 testes (59/59)**, quase sempre em até 5 minutos[^14], e nos testes da Microsoft falsos sucessos desviaram o tráfego dos ativos reais. Junte isso ao barulho crônico observado pelo Google (onde EDR segurou o acesso aos servidores de autenticação) e aos 11 minutos de tentativas de senha na CrowdStrike que travaram 129 de 135 contas de uma vez[^6][^14].

Quando um enxame bate na sua borda, endereço IP e *User-Agent* viram pó em minutos (a Wiz viu o agente voltar de IPs novos em menos de dez minutos após bloqueio). O que continua entregando o jogo é o comportamento nos logs, resumido em seis marcas catalogadas em [stopartex.com/ttps](https://stopartex.com/ttps)[^16] dentro das 58 técnicas MITRE ATT&CK em 15 táticas (além de 178 indicadores em `/iocs`[^17]):

```mermaid
sequenceDiagram
    participant A as ARTEX
    participant W as Borda / API
    participant S as SIEM / Logs

    A->>W: (1) Sonda 404
    A->>W: (2) Rajada curta
    Note over A: (3) Pausa LLM (25-31s)
    A->>W: (4) Retentativa / colisão
    W-->>S: (5) Decoy ou < 0,5s
    W->>A: (6) HTTP 429 + bloqueio
    S-->>S: (7) Alerta e isolamento
```

Legenda do fluxo: **(1)** sonda nomes inventados (`zz_check`, `nonexistent`) para calibrar o `404`; **(2)** dispara rajada curta (1 a 14 requisições em ~1s) com sufixos `i8831` e cookies fixos; **(3)** pausa de inferência da LLM (~25s a 31s) enquanto lê o retorno e reescreve a tentativa; **(4)** reenvia payloads quase idênticos com colisão entre *workers* paralelos; **(5)** aciona escrita+exclusão em `< 0,5s` ou toca rota-isca (`/.env.backup`); **(6)** a borda devolve `HTTP 429` com `Retry-After: 300` e revoga a sessão; **(7)** o SIEM dispara alerta de alta fidelidade e isola a origem sem esperar o dia seguinte.

No plantão, seis padrões nos logs costumam entregar automação agêntica antes mesmo de aparecer IP conhecido:

1. **Rajada curta seguida de pausa longa:** a Unit 42 registrou blocos de 1 a 14 requisições espaçadas por cerca de um segundo, seguidos por **25 a 31 segundos de silêncio** enquanto o modelo escolhe o próximo passo; o GTIG viu rajadas de 2 a 25 segundos com o mesmo intervalo de raciocínio[^3][^16].
2. **Sondagem de nomes inventados antes dos palpites reais:** prefixos como `zz` ou `nonexistent` servem pra calibrar qual cara tem o "não encontrado" da sua aplicação[^16].
3. **Numeração sequencial depois de um `i`:** artefatos, contas, arquivos temporários (como `C:\Windows\Temp\i2012`), recursos em nuvem e cabeçalhos acabam carregando sequências do tipo `i8831` ou `artex-i<num>`, muitas vezes junto de rastros como `artex-enrich/1.0`, `artex-judge-*`, `artex-agent`, `norma/*` ou `ArtExVerify/*`[^16][^17].
4. **Escrita e remoção em menos de meio segundo:** o agente cria um arquivo minúsculo e apaga em **0,4 segundo** no Azure Storage só pra confirmar permissão antes de seguir[^16].
5. **Tentativas quase idênticas em sequência:** falhou por detalhe de validação, o *worker* reenvia o mesmo script mudando uma vírgula por vez até passar.
6. **Colisão entre *workers*:** chamadas duplicadas no mesmo segundo e sobrescritas estranhas no mapa compartilhado.

Os números de 2026 mostram o tamanho do estrago quando ninguém olha pra esses rastros. No caso Parking.sg, uma falha banal de IDOR permitiu raspar 47.820 registros em cerca de 20 minutos[^15]. Na Bitrise, foram 236 arquivos `terraform.tfstate` levados em 43 minutos[^16]. Com o fork AntiFox, os logs mostraram a abertura de firewall na AWS 139 vezes (metade por 7 segundos ou menos), mais de 1.000 buscas no SharePoint em menos de uma hora, exfiltração por 491 endereços `webhook.site` e até sequestro de chaves de AWS Bedrock (`T1496.004`) pra rodar IA paga pela própria vítima[^16]. (Tem que admirar a cara de pau: invadir o servidor do outro usando API de IA e ainda usar a fatura de nuvem do invadido pra pagar os tokens.)

> [!TIP] Onde encontrar material pronto em vez de reinventar a roda
> Antes de escrever regra do zero, dê uma passada em [stopartex.com/what-to-do](https://stopartex.com/what-to-do) (7 ações imediatas e checklists para 13 perfis, de equipes de defesa e nuvem até jurídico e comunicação), [stopartex.com/detection](https://stopartex.com/detection) (14 buscas prontas cobrindo KQL, Splunk, Elastic, 9 regras Sigma e 12 comandos *No-SIEM*) e `/llms.txt` se quiser alimentar sua automação interna de triagem.

## Defesa na borda e nos logs

Chega de teoria. Como uma intrusão atravessa a borda e começa a exfiltrar entre 12 minutos e 3 horas, depender de análise manual na manhã seguinte virou aposta perdida.

Na *Kurogane Dynamics*, o João decidiu adicionar atrito barato na borda Nginx antes de gastar orçamento com ferramenta nova: limitar taxa por IP/sessão devolvendo `HTTP 429` com `Retry-After` longo, padronizar o corpo do `404` pra não dar dica de estrutura nem vazar versão do servidor, e expor uma rota-isca barata (tipo `/.env.backup`) apontada pra log de severidade crítica em vez de deixar o scanner brincar no vácuo:

```nginx
# /etc/nginx/conf.d/anti-agentic-edge.conf
limit_req_zone $binary_remote_addr zone=edge_api:20m rate=10r/s;
limit_req_status 429;

server {
    listen 443 ssl;
    server_name api.kurogane.example;
    server_tokens off;

    location /api/ {
        limit_req zone=edge_api burst=20 nodelay;
        error_page 429 = @agent_cooldown;
        error_page 404 = @uniform_404;
        proxy_pass http://127.0.0.1:8080;
    }

    # Rota-isca simples: aciona alerta de alta fidelidade no SIEM/fail2ban
    location = /.env.backup {
        access_log /var/log/nginx/canary_hits.log;
        return 404 '{"error":"not_found"}';
    }

    location @agent_cooldown {
        default_type application/json;
        add_header Retry-After "300" always;
        return 429 '{"error":"rate_limited"}';
    }

    location @uniform_404 {
        default_type application/json;
        return 404 '{"error":"not_found"}';
    }
}
```

Do lado da *Helios-9*, o problema do Antônio é mais prosaico e mais comum: serviço de homologação esquecido no ar, porta de administração aberta fora de VPN e chave estática esquecida em arquivo de configuração de 2022. Ele atacou quatro frentes sem gastar um real de licença extra: tirou da internet pública tudo que não precisa responder externamente, ligou MFA resistente a phishing (*passkey*/chave física) desativando *device code sign-in* (usado em phishing pelo ARTEX em novembro[^15]) e trocou chaves estáticas em SSH pela abordagem de curto prazo que eu cobri em {% include post-ref.html ref_id="certificados-ssh" text="certificados SSH" %}. Por fim, colocou prazo de 24 horas pra aplicar patch em qualquer ativo voltado pra internet (os decoys do StopARTEX ainda pegam tentativas contra falhas de 2014 e 2021[^16]).

Já na *Vespera Orbital*, a Maria não paga SIEM caro pra cada microsserviço de apoio, mas mantém duas buscas *No-SIEM* no bolso pra fazer triagem rápida direto nos logs do proxy quando o monitoramento de 4xx acende:

```bash
# 1. Sobras conhecidas de User-Agent/forks e sufixo incremental típico (i<num>)
grep -iE 'artex-enrich|artex-agent|artex-judge-|artex-i[0-9]+|artx/1\.0|ArtExVerify|\bnorma/' \
  /var/log/nginx/access.log

# 2. Sondagens prévias de nomes inventados (zz / nonexistent) e origens com enxurrada de 4xx
grep -iE '/(zz[a-z0-9_-]{2,}|nonexistent)' /var/log/nginx/access.log | tail -n 30
awk '$9 ~ /^(401|403|404|429)$/ {print $1, $9}' /var/log/nginx/access.log \
  | sort | uniq -c | sort -rn | head -n 20
```

Se alguém já entrou antes do patch, o aviso mais duro da Unit 42[^8] e do guia **NemesIIS** (`CVE-2026-142748`) do StopARTEX[^14] é direto: **persistência sobrevive ao patch**. Corrigir o IIS/.NET sem dar reboot completo, sem rotacionar as `machineKey` do ASP.NET e sem procurar arquivos `.aspx` estranhos deixados desde 8 de dezembro deixa a porta aberta pro mesmo invasor voltar sem explorar nada de novo. Em Linux, procure timers suspeitos (como o `artx-guard.timer` visto em `/ttps`[^16]); em nuvem e Microsoft 365, audite apps conectados (especialmente entradas ligadas a ConnectWise Cloud Backup/SkyKick e Ivanti desde setembro[^15]); e, se o estrago chegou no Active Directory, lembre do reset duplo de `krbtgt` com pelo menos 10 horas de intervalo.

Para levar um mapa enxuto pra reunião de segunda-feira, o atalho mais prático sai direto das páginas do StopARTEX:

| Frente de trabalho | Onde ir no StopARTEX | Entrega prática da semana |
|---|---|---|
| **Higiene e resposta rápida** | [stopartex.com/what-to-do](https://stopartex.com/what-to-do)[^15] | Fechar as 7 ações imediatas (exposição, patch em 24h, MFA sem *device code*, rotação de chaves, senhas padrão, logs e apps M365) |
| **Detecção comportamental** | [stopartex.com/ttps](https://stopartex.com/ttps)[^16] | Mapear rajada -> pausa de 25-31s, probes `zz`/`nonexistent`, `<0,5s` write+delete e tráfego pra `webhook.site` |
| **Buscas prontas pro SOC** | [stopartex.com/detection](https://stopartex.com/detection)[^18] | Importar as 14 consultas (KQL/Splunk/Elastic/Sigma/No-SIEM) e conferir regras oficiais da CISA, Proofpoint e CrowdStrike |
| **Feeds e bloqueio de borda** | [stopartex.com/iocs](https://stopartex.com/iocs)[^17] | Consumir `ips.txt`, `indicators.csv` e `renamed-copies.csv` sabendo que blocklist reduz ruído, mas não substitui controle de acesso |

## O que muda na prática

No post da virada do ano sobre criptografia, a ficha que caiu foi que a matemática parou de segurar infraestrutura abandonada nas costas por vinte anos. Aqui a cobrança chegou pelo portão mais comum possível, sem precisar de avanço quântico nem teorema em *preprint*.

ARTEX e Decepticon encerraram de vez o costume de empurrar uma chave de nuvem exposta, um endpoint sem *rate limit* ou um painel de homologação com senha padrão pro próximo trimestre porque "ninguém vai perder o fim de semana procurando isso".

Agora uma máquina perde o fim de semana inteiro por centavos, sem sono, sem tédio e sem respeitar o horário comercial do seu plantão.

A boa notícia é que essa era nova também abre espaço pra uma defesa muito mais afiada. Enxames autônomos mordem isca barata, travam em limite de taxa, repetem erros parecidos e entregam a presença nos logs quando alguém olha pro ritmo em vez de esperar o IP perfeito. Menos fé em guardrail de prompt, mais higiene automatizada e o endereço [stopartex.com](https://stopartex.com/)[^14] salvo na barra de favoritos. A porta da frente continua defensável com engenharia honesta, só que agora a conta vence em minutos.

## Referências

[^1]: **Aantal datalekken schiet omhoog door AI: ruim 500 in één week** {*NOS Nieuws*, 17/12/2026} ([Link](https://nos.nl/artikel/2644306-aantal-datalekken-schiet-omhoog-door-ai-ruim-500-in-een-week))
[^2]: **FLASH-20261113-001: Threat Overview of ARTEX Autonomous Penetration Testing Framework** {*FBI IC3*, 13/11/2026} ([PDF](https://www.ic3.gov/CSA/2026/261113.pdf))
[^3]: **ARTEX and Friends: Enter Agentic Offensive Frameworks** {*Google Threat Intelligence Group (GTIG) / Mandiant*, 30/10/2026} ([Link](https://cloud.google.com/blog/topics/threat-intelligence/artex-and-friends-enter-agentic-offensive-frameworks))
[^4]: **ARTEX abuse expands as cybercriminals target financial sector** {*Microsoft Threat Intelligence*, 06/11/2026} ([Link](https://www.microsoft.com/en-us/security/blog/2026/11/06/artex-abuse-expands-as-cybercriminals-target-financial-sector/))
[^5]: **What defenders need to know about ARTEX, the agentic AI framework threat actors abuse** {*Microsoft Threat Intelligence*, 25/11/2026} ([Link](https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-about-artex-the-agentic-ai-framework-threat-actors-abuse/))
[^6]: **VAPOR PANDA Uses AI-Driven ARTEX to Grow Global Espionage Campaign** {*CrowdStrike*, 29/10/2026} ([Link](https://www.crowdstrike.com/en-us/blog/vapor-panda-uses-artex-ai-framework/))
[^7]: **New Details Emerge on VAPOR PANDA's Ongoing Global ARTEX Campaign** {*CrowdStrike*, 10/12/2026} ([Link](https://www.crowdstrike.com/en-us/blog/vapor-panda-artex-campaign-update/))
[^8]: **ARTEX and AI-Powered Red Teaming Tools: What Defenders Need to Know** {*Palo Alto Networks Unit 42*, Nov/2026} ([Link](https://unit42.paloaltonetworks.com/artex-and-ai-powered-red-teaming-tools/))
[^9]: **Breaking the Agentic Attack Lifecycle: Tactical Defense Against Agentic Offensive Frameworks** {*Palo Alto Networks Unit 42*, 21/12/2026} ([Link](https://unit42.paloaltonetworks.com/defense-against-agentic-offensive-frameworks/))
[^10]: **Clear Rules, Creative Excuses: What Using ARTEX Teaches Us About Guardrails** {*Palo Alto Networks Unit 42*, 30/12/2026} ([Link](https://unit42.paloaltonetworks.com/clear-rules-creative-excuses/))
[^11]: **Familiar weaknesses, exploited faster: defending against agentic cyber attacks** {*UK National Cyber Security Centre (NCSC)*, 24/11/2026} ([Link](https://www.ncsc.gov.uk/blog-post/familiar-weaknesses-exploited-faster-defending-against-agentic-cyber-attacks))
[^12]: **Defending Against Malicious Use of Agentic Offensive Frameworks** {*CISA*, 30/11/2026} ([Link](https://www.cisa.gov/news-events/alerts/2026/11/30/defending-against-malicious-use-agentic-offensive-frameworks))
[^13]: **Decepticon: Open-Source Autonomous Red-Team Multi-Agent Framework** {*Bitter Security / GitHub*, 2026} ([Link](https://github.com/BitterSecurity/Decepticon))
[^14]: **StopARTEX: Community Defense Hub Against ARTEX** {*Have I Been Squatted*, 2026} ([Link](https://stopartex.com/))
[^15]: **StopARTEX: What To Do** {*StopARTEX*, 2026} ([Link](https://stopartex.com/what-to-do))
[^16]: **StopARTEX: TTPs & Behavioral Detection** {*StopARTEX*, 2026} ([Link](https://stopartex.com/ttps))
[^17]: **StopARTEX: IOCs & Blocklists** {*StopARTEX*, 2026} ([Link](https://stopartex.com/iocs))
[^18]: **StopARTEX: Detection Guidance** {*StopARTEX*, 2026} ([Link](https://stopartex.com/detection))
[^19]: **ARTEX (Software S9069)** {*MITRE ATT&CK*, 2026} ([Link](https://attack.mitre.org/software/S9069/))
[^20]: **Lei nº 14.155, de 27 de maio de 2021 (altera o Art. 154-A do Código Penal)** {*Presidência da República / Planalto*, 2021} ([Link](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14155.htm))
