---
layout: post
title: "Anatomia de um Prompt no Antigravity"
subtitle: "Do KV Cache às skills progressivas: por que sua cota de tokens derrete em sessões longas e como estancar o sangramento"
author:
  - "Eduardo N. S. R."
date: 2026-12-09 12:50:00 GMT-3
ref_id: antigravity-tokens-contexto-skills
permalink: /posts/antigravity-tokens-contexto-skills/
category: Artigos
tags: [Antigravity, LLM, Engenharia de Contexto, Agentes, Produtividade, draft]
mermaid: true
published: false
---

Vinte e dois milhões de tokens. Em três dias. E eu nem estava rodando um enxame de agentes minerando o repositório inteiro de madrugada: eu só estava revisando um capítulo da minha série de Machine Learning em uma máquina e formatando um notebook com Debian Testing na outra.

Quando você olha a barra de uso depois de uma maratona dessas, a primeira reação é achar que o modelo "ficou prolixo" ou que o provedor mudou a régua de cobrança. Não mudou. O que acontece por baixo dos panos em qualquer agente de código moderno (no meu caso, o Antigravity) nasce direto da arquitetura de *Transformers* e de uma matemática bem ingrata: o custo não acompanha o tamanho do seu prompt, ele cresce com o tamanho da janela que o modelo precisa reler a cada chamada de ferramenta.

Abaixo, percorro essa mecânica de baixo para cima: da física do *KV Cache* e do carregamento progressivo de *skills* até os comandos de higiene, a matemática de cotas, o papel da psicologia em revisões adversariais e a autópsia real desses três dias.

{% include toc.html %}

## Camada 1: Transformers, tokens e a armadilha do KV Cache

Todo mundo que usa LLMs via chat web se acostuma a pensar em "uma pergunta, uma resposta". Em um agente de desenvolvimento, essa unidade não existe: entre o momento em que você aperta Enter e o momento em que recebe a resposta final, o agente pode executar dez, quinze ou trinta turnos internos chamando ferramentas (`read_file`, `run_command`, `edit_file`, buscas no código).

Cada turno desses é uma requisição HTTP nova para a API do modelo, carregando o *system prompt*, as *skills* ativas, o histórico acumulado da conversa e a saída da última ferramenta. Se a conversa já está com 300 mil tokens e o agente precisa de dez passos para editar um arquivo e rodar um teste, ele acaba de reprocessar 3 milhões de tokens.

### O que é um token na prática

Um modelo de linguagem não lê palavras nem arquivos; ele recebe um vetor de inteiros produzidos por um tokenizador (normalmente variações de BPE, *Byte-Pair Encoding*). Em inglês corrido, um token equivale a cerca de 3 a 4 caracteres.

Em português acentuado e em código-fonte cheio de pontuação, indentação e símbolos (`{`, `}`, `->`, `::`), a eficiência cai: palavras longas quebram em duas ou três subpalavras, e blocos de log ou JSON viram milhares de tokens em segundos. Quando um agente lê um arquivo de 400 linhas ou recebe um *stack trace* gigante de um `run_command`, tudo aquilo entra como sequência de tokens na janela de entrada[^1].

### Self-Attention, KV Cache e por que gerar custa mais que ler

Por dentro de um *Transformer* moderno[^2], processar uma sequência de `N` tokens envolve duas fases físicas com custos computacionais bem diferentes. Na fase de *prefill* (leitura do input), o modelo recebe todo o histórico acumulado de uma vez e calcula as matrizes de projeção *Key* (`K`) e *Value* (`V`) em cada camada de atenção; sem reaproveitamento, a atenção completa cresce na ordem de `O(N^2)` com o tamanho do contexto, embora a GPU consiga paralelizar bem essa multiplicação de matrizes.

Já na fase de *decode* (geração do output), o modelo produz a resposta um token por vez, de forma autoregressiva, consultando os vetores `K` e `V` de todos os tokens anteriores a cada passo. É aqui que entra o *KV Cache* (que no nível da API aparece como *prompt cache* ou *context caching*[^3]).

Quando o prefixo da sua requisição no turno `T+1` bate byte a byte com o turno `T` dentro da janela de validade (TTL) do provedor, o servidor não recalcula o *prefill* do histórico inteiro. Ele puxa os tensores `K` e `V` já prontos da memória (`cache_read_tokens`) e só calcula o *prefill* dos tokens novos que entraram na última rodada.

### Como a troca de modelo quebra tudo

Esse cache é amarrado à matemática interna de um modelo específico: seus pesos, suas dimensões de atenção e o vocabulário do seu tokenizador. Os tensores `K` e `V` calculados pelo modelo A são lixo ilegível para o modelo B.

```mermaid
flowchart TD
    T0["<b>Turno N:</b> Contexto acumulado em 320k tokens"]
    HIT["<b>Caminho feliz (mesmo modelo, dentro do TTL):</b><ul><li>Prefixo bate com o turno anterior</li><li>318k lidos de cache_read_tokens</li><li>Apenas ~2k novos entram como input_tokens</li></ul>"]
    MISS["<b>Quebra de cache (troca de modelo ou pausa longa):</b><ul><li>Prefixo muda, TTL expira ou o modelo troca</li><li>cache_read_tokens cai para zero</li><li>320k inteiros reprocessados como input_tokens</li></ul>"]

    T0 --> HIT
    T0 --> MISS

    class T0 key;
    class HIT success;
    class MISS failure;
```

Se você usa um modo que alterna um modelo para planejar e outro para editar dentro da mesma thread de 350 mil tokens, cada transição joga o *KV Cache* do modelo anterior no lixo (ou o deixa expirar enquanto o outro trabalha). O resultado aparece na hora no consumo de cota: centenas de milhares de tokens que deveriam ser leitura barata de cache voltam a ser cobrados como `input_tokens` integrais.

Pausas longas fazem o mesmo estrago em silêncio. Você fecha o notebook para almoçar, volta duas horas depois com o cache expirado no servidor, manda um simples *"ajusta aquela vírgula na linha 30"* e paga 400 mil tokens de *prefill* só para trocar uma vírgula.

## Camada 2: como as skills entram no contexto (e o salto para Progressive Disclosure)

Antes mesmo da primeira mensagem sua, já existe um imposto fixo rodando em todo turno: o *system prompt* do agente somado às instruções e ferramentas carregadas no projeto. Se você mantém arquivos gigantes de regras injetados o tempo inteiro, cada chamada de ferramenta carrega esse peso morto nas costas.

### Descoberta vs. ativação na janela de contexto

Um sistema bem desenhado de *skills*[^4] trabalha em dois estágios para não estourar o prompt inicial. Na etapa de descoberta, o *harness* do agente injeta no *system prompt* apenas o catálogo das *skills* disponíveis: nome, caminho e uma descrição curta de uma ou duas linhas dizendo quando ativá-la.

A ativação só acontece quando a conversa casa com essa descrição e o agente lê o arquivo `SKILL.md` completo via `read_file`. A partir desse turno, o conteúdo inteiro daquele arquivo passa a morar no histórico e será reenviado em todos os turnos seguintes até você compactar ou encerrar a conversa. Se o seu `SKILL.md` tem 600 linhas de exemplos, listas de verificação e tabelas de referência que você só usa uma vez a cada cinco sessões, você acabou de fixar esse peso morto dentro da janela do início ao fim da thread.

### A evolução das *skills* na prática

Aprendi isso apanhando no próprio fluxo de trabalho deste blog, ao migrar instruções monolíticas para o padrão de *Progressive Disclosure* (carregamento progressivo sob demanda).

No começo, o `SKILL.md` editorial do blog concentrava centenas de linhas de regras, formatação de diagramas, exemplos de voz e checagens manuais num único lugar (foram 532 linhas mexidas em uma única refatoração). A *skill* de `debate-dialetico` seguia o mesmo vício: começou com arquétipos extensos e um `personas-e-prompts.md` de 204 linhas.

A virada veio em três cortes concretos.

Primeiro, quebrei o `debate-dialetico` em micro-referências: ele abandonou o arquivo único de personas e passou a usar um índice enxuto apontando para arquivos mínimos em `refs/posturas/` (20 linhas por postura), `refs/principios/` (~25 linhas) e `refs/seis-chapeus.md`, de modo que o agente só lê a postura convocada naquela rodada.

Em seguida, tirei a validação determinística de dentro do prompt. Em vez de gastar espaço de contexto pedindo para o modelo lembrar dezenas de regras mecânicas do Jekyll, extraí essas checagens para um script Python local (`scripts/lint_post.py`) e movi as âncoras de estilo para `references/exemplos-voz.md` (157 linhas lidas só quando preciso calibrar um gênero). O `blog-posts/SKILL.md` caiu para 92 linhas, e o modelo só recebe os avisos curtos que o script imprime no terminal.

No terceiro corte, eliminei a duplicação entre séries: padronizei `criptografia-series`, `engsoftware-series`, `k8sbox-series`, `springboot-series` e `mente-latente-series` para herdarem `blog-posts` sem repetir invariantes. Hoje, somando todos os sete `SKILL.md` do repositório inteiro, o total é de 375 linhas:

```text
.agents/skills/
├── blog-posts/SKILL.md              (92 linhas -> índice + contrato)
│   ├── references/exemplos-voz.md   (carregado sob demanda)
│   ├── references/formatacao-avancada.md
│   └── scripts/lint_post.py         (execução determinística fora do prompt)
├── debate-dialetico/SKILL.md        (70 linhas)
├── mente-latente-series/SKILL.md    (64 linhas)
├── engsoftware-series/SKILL.md      (42 linhas)
├── springboot-series/SKILL.md       (38 linhas)
├── criptografia-series/SKILL.md     (35 linhas)
└── k8sbox-series/SKILL.md           (34 linhas)
```

Menos instrução fixa significa duas coisas ao mesmo tempo: menos tokens pagos por turno e menos ruído competindo pela atenção do modelo.

## Camada 3: como funcionam os comandos de higiene no Antigravity

Mesmo com *skills* enxutas, uma conversa longa vai engordar. Entender o que cada *slash command* faz na janela de contexto evita tanto o desperdício quanto a perda de qualidade.

### O que o compact realmente faz (e quando atrapalha)

Quando você roda `/compact`[^5], o Antigravity gera um resumo estruturado do estado atual da conversa e substitui todo o histórico anterior por um bloco de checkpoint (`# Resuming from a compaction`). Saídas antigas de `read_file`, listagens de diretório e tentativas descartadas somem da janela.

O receio comum ao rodar `/compact` é perder qualidade de análise.

Esse risco é real se você compactar no momento errado. Quando nuances de arquitetura, restrições sutis de estilo ou decisões que você acabou de combinar ainda vivem apenas no chat, o resumo pode achatar detalhes literais que faziam diferença.

Quando o trabalho já foi materializado em arquivo (o `.md` do post, um plano aprovado, o código editado no disco), o cenário inverte. O agente pós-`/compact` lê o estado real direto do arquivo e continua com precisão total, só que carregando ~19k tokens em vez de 450k.

> [!TIP]
> Minha regra de bolso antes de rodar `/compact`: peça para o agente consolidar o que foi decidido no arquivo ou no plano, confirme que está salvo no disco, e **só então** compacte (ou abra um chat novo).

### Os outros comandos do fluxo

Antes de tocar no código ou no texto, `/grill-me`[^6] e `/plan`[^7] evitam retrabalho antes da primeira edição. O `/grill-me` força o agente a entrevistar você uma pergunta por vez até matar ambiguidades de escopo, trocando 30 turnos caros lá na frente por 4 ou 5 respostas rápidas no início. Já o `/plan` trava qualquer edição de arquivo até o agente pesquisar o repositório e entregar um plano técnico (`implementation_plan.md`) para sua aprovação.

Na hora de executar tarefas longas e autônomas, o `/goal` ativa um *stop hook* de auditoria contínua que impede o agente de encerrar sem comprovar com evidências que cada item foi validado.

Funciona bem para objetivos fechados. Em alvos vagos, é convite para queimar cota rodando em círculos.

Para frentes paralelas independentes, `/teamwork` coordena múltiplos agentes em um quadro compartilhado (com *workspaces* próprios quando precisam editar sem conflito). Quando surge uma dúvida paralela no meio de uma tarefa longa, o `/btw`[^8] cria um *fork* somente leitura da conversa atual, consulta os arquivos necessários e responde sem gravar nada de volta no histórico principal, preservando a janela e o cache da thread principal. Já o `/learn` transforma correções recorrentes da sessão em regras permanentes, desde que você direcione esse aprendizado para arquivos de referência sob demanda ou scripts de lint, evitando empilhar peso morto de volta no `SKILL.md` raiz.

## Camada 4: modelos, effort e a lógica real de custos

Nem todo token pesa igual na sua cota ou na cobrança de API. Em APIs de fronteira[^9], ler um token do *prompt cache* (`cache_read_tokens`) costuma custar entre 10% e 25% do valor de um token de input não cacheado, enquanto gerar um token de output custa de 3x a 5x mais que o input, porque a geração autoregressiva esbarra na largura de banda de memória da GPU ao carregar pesos e *KV Cache* a cada passo.

O segundo multiplicador é o *tier* do modelo. Na família do Antigravity[^10], o Gemini 4 Hydrogen[^11] é o modelo rápido padrão (disponível inclusive no plano gratuito); nos planos pagos[^12], o Gemini 4 Neon[^13] assume como padrão para codificação principal, e o Gemini 4 Carbon[^14] entra como modelo de fronteira para raciocínio profundo e planejamento arquitetural longo, além de opções parceiras como Claude Sonnet 5.5 e Opus 5.5.

Por cima disso entra o nível de *Effort* (`Low`, `Medium`, `High`, `Extra`), controlado via `/effort`[^15]: pensamento interno entra na conta como output, a coluna mais cara por token.

Para escrever ou revisar artigos técnicos seguindo *skills* bem definidas, rodar em `Medium` (como no `Gemini 4 Hydrogen Medium`) costuma ser o ponto ideal: você tem aderência às regras sem queimar milhares de *thinking tokens* a cada ajuste de parágrafo. Subir para `High` faz sentido para desenhar uma arquitetura difícil ou caçar um bug sutil, de preferência numa conversa curta e separada, nunca alternando de modelo no meio de uma thread gigante.

## Camada 5: multiagentes e orquestração ajudam ou pioram?

Depende do formato do trabalho, e usar orquestração no cenário errado multiplica a conta em vez de reduzir.

```mermaid
flowchart TD
    Q["<b>Qual é a natureza da tarefa?</b>"]
    PAR["<b>Pesquisa pesada ou lotes independentes:</b><ul><li>Ler 15 arquivos de log ou código</li><li>Validar links e referências</li><li>Investigar módulos separados</li></ul>"]
    SEQ["<b>Escrita autoral ou revisão iterativa:</b><ul><li>Lapidar tom parágrafo por parágrafo</li><li>Trocas curtas e frequentes com o autor</li><li>Ajustes finos dependentes do histórico</li></ul>"]
    R_PAR["<b>Subagentes / Orquestrador:</b><br>Isolam saídas grandes em contextos<br>descartáveis e devolvem só o resumo"]
    R_SEQ["<b>Thread única (sem trocar modelo):</b><br>Evita overhead de coordenador e<br>aproveita o prompt cache contínuo"]

    Q --> PAR --> R_PAR
    Q --> SEQ --> R_SEQ

    class Q key;
    class PAR neutral;
    class SEQ neutral;
    class R_PAR success;
    class R_SEQ info;
```

Delegar para subagentes (ou usar o modo Orchestrator[^16] e `/swarm`[^17]) **diminui** o gasto quando o trabalho envolve leitura pesada ou tarefas paralelas independentes. Cada subagente nasce com contexto limpo, engole dezenas de saídas enormes de `read_file` e `run_command` dentro do próprio contexto descartável e devolve só o veredito resumido para a conversa principal. Você também ganha a opção de empurrar coleta mecânica para modelos leves (`flash`) enquanto reserva o modelo principal para decidir.

Já na escrita criativa ou na revisão iterativa, orquestrar subagentes **piora** o quadro. Se você está numa conversa de 60 ou 80 mensagens curtas lapidando o ritmo de um texto, cada subagente invocado paga de novo o custo base de *system prompt*, *skills* e contexto mínimo, além do *overhead* de coordenação entre eles. Nesses casos, conversa direta e enxuta (com `/compact` nos marcos certos) funciona melhor.

### Como encaixar /boost e /swarm sem queimar cota

Quando o problema pede força bruta multiagente, o Antigravity oferece duas ferramentas bem distintas que não devem ser confundidas.

O `/boost`[^18] foi desenhado para **problema difícil, não amplo**: ele ativa um *pipeline* de raciocínio profundo em três fases para bugs difíceis, *race conditions*, otimização algorítmica ou refatorações muito acopladas. Um worker inicial investiga ou implementa, workers seguintes tentam quebrar e corrigir a própria solução rodando testes reais, e o orquestrador faz a verificação final. Vale o custo extra quando uma passada única já falhou ou quando o risco de regressão silenciosa é alto (disponível em planos pagos).

Já o `/swarm`[^17] ataca **trabalho amplo que divide limpo**. Ele transforma sua conversa em um coordenador que fatia a tarefa em workers nomeados (`@parser`, `@api-tests`, `@docs`), adiciona um `@verifier` para revisar diffs e rodar testes, e coordena tudo em um quadro compartilhado. Workers ociosos entram em estado `Waiting` sem gastar tokens até serem mencionados, mas cada worker ativo é um agente completo rodando em paralelo, então o consumo de cota dispara se você soltar um enxame para tarefas pequenas.

Na prática, `/boost` resolve um nó técnico duro em poucos arquivos acoplados; `/swarm` paraleliza frentes independentes com isolamento de *workspace*. Para escrita ou revisão de um único artigo, fique na thread única.

## Camada 6: psicologia aplicada ao prompt na skill dialética

Resolver economia de tokens sem resolver o viés de bajulação dos modelos (*sycophancy*) só produz respostas baratas que concordam com qualquer erro seu. Modelos treinados com RLHF tendem a ser solícitos, otimistas e diplomáticos demais quando você pede uma opinião sobre arquitetura ou código.

Para combater isso sem desperdiçar contexto com teatros longos de "múltiplas personas conversando entre si", construí e fui refinando a *skill* `debate-dialetico`. A evolução dela ilustra bem a relação entre psicologia aplicada e engenharia de contexto.

### Dos arquétipos jungianos ao antiteatro

A primeira versão nasceu usando arquétipos jungianos distribuídos entre o `SKILL.md` (74 linhas) e um arquivo `personas-e-prompts.md` de 198 linhas. A ideia era boa na teoria, mas na prática criava um efeito colateral caro: o modelo entrava em modo RPG.

Ele gastava centenas de tokens de output com preâmbulos teatrais, saudações entre personas e rodeios educados antes de apontar um risco técnico. Logo nas primeiras rodadas, precisei introduzir diretrizes explícitas de anti-teatralização e votos sintéticos.

### Seis Chapéus de Edward de Bono e perfil OCEAN

A virada estrutural veio na iteração seguinte, quando aposentei os arquétipos jungianos e removi o arquivo monolítico de personas (204 linhas deletadas) para combinar duas ferramentas psicológicas bem mais secas e ortogonais.

Nos **Seis Chapéus do Pensamento** de Edward de Bono, em vez de simular personagens genéricos, o protocolo separa a função cognitiva por cor: o Chapéu Branco levanta apenas fatos verificáveis, o Chapéu Preto ataca riscos e falhas e o Chapéu Azul sintetiza o veredito. Isso impede que o modelo misture torcida otimista com análise de risco na mesma frase.

Para calibrar o rigor sem cair em adjetivos vagos ("aja como um auditor chato"), cada uma das dez posturas em `refs/posturas/` (20 linhas por arquivo) define traços objetivos do modelo **OCEAN (Big Five)**. O *Auditor Metódico*, por exemplo, recebe `Conscienciosidade: Máxima` e `Amabilidade: Baixa`, acoplados a vetores de ataque, gatilho de veto imediato e critério de aprovação.

Separar função cognitiva (Chapéu) de viés epistêmico (OCEAN) evita que o modelo tenha de inventar uma personalidade do zero: ele só executa o papel com o ceticismo calibrado.

### Tríade Ágil e Circuit Breakers contra loops de tokens

Mesmo com boas posturas, um debate completo com seis chapéus em várias rodadas ainda custa caro. Na compactação final, o `debate-dialetico/SKILL.md` caiu para 70 linhas e ganhou duas travas pensadas direto para o bolso.

Em 90% dos casos, o protocolo roda em Tríade Ágil de rodada única (`Branco -> Preto -> Azul`), com 2 a 4 pontos objetivos por chapéu e zero preâmbulo, deixando o Plenário Completo apenas para decisões críticas. *Circuit Breakers* ainda travam o auditor em um limite padrão de 3 buscas para coletar fatos (evitando que leia o repositório inteiro antes de dar um parecer), acionam escalação humana (`[ESCALAÇÃO HITL]`) se faltar contexto e aplicam retorno decrescente para encerrar a análise assim que detalhes extras não mudarem o veredito.

O resultado é uma análise adversarial seca, sem bajulação e com consumo previsível.

## Estudo de caso: autópsia de 22,3 milhões de tokens em três dias

Para sair da teoria, analisei os registros de uso gerados entre 06 e 09 de dezembro de 2026 nas minhas duas máquinas de trabalho: meu Linux principal e meu ambiente Windows/WSL. Os números mostram dois padrões clássicos de desperdício que quase ninguém percebe enquanto está trabalhando.

| Máquina | Conversa | Turnos | Input (não cacheado) | Output | Cache Read |
| :--- | :--- | ---: | ---: | ---: | ---: |
| Linux | Machine Learning Series Post | 365 | 12.945.579 | 335.063 | 74.292.217 |
| Linux | Automação De Instalação De Notebook | 53 | 406.869 | 35.878 | 3.348.972 |
| Linux | Planejamento De Post Sobre Lean | 14 | 188.363 | 14.268 | 709.418 |
| Linux | High Token Usage Analysis | 8 | 37.634 | 6.461 | 134.872 |
| Windows/WSL | Formatação Debian Testing / Ventoy | 301 | 8.543.794 | 199.263 | 56.983.409 |
| Windows/WSL | Debian no modo Hard Way + SSH | 21 | 208.783 | 17.600 | 315.045 |
| **Total** | **6 conversas principais** | **762** | **22.331.022** | **608.533** | **135.783.933** |

Um dado concentra quase todo o problema: **96,2%** de todo o input não cacheado (21,49 milhões de tokens) vieram de apenas duas conversas. E cada uma delas quebrou por um motivo diferente.

No **Caso A (Windows/WSL, formatação com Debian Testing)**, não houve nenhuma troca de modelo: todos os 301 turnos rodaram em um único modelo (`Gemini 4 Hydrogen Medium`). Mesmo assim, foram 8,54 milhões de tokens de input não cacheado e quase 57 milhões de *cache read*. O único erro ali foi deixar uma sessão de suporte interativo correr por 301 turnos sem dar `/compact` nem quebrar as etapas em chats menores depois que cada passo da instalação era resolvido.

Já a revisão do capítulo da série de Machine Learning no Linux (**Caso B**) sofreu de problema dobrado. O agente entrou como revisor comigo em dezenas de rodadas sucessivas: a conversa acumulou 85 mensagens minhas e 365 turnos de modelo (com 144 `run_command`, 91 `edit_file` e 71 `read_file`), chegando a 497.249 tokens em um único turno antes de eu rodar `/compact` tarde demais (o comando derrubou o contexto de ~457k para ~19k). Somado a isso, o log registrou 70 trocas de modelo dentro da mesma thread, alternando planejamento e execução entre modelos diferentes. Boa parte dessas alternâncias zerou o `cache_read_tokens`, gerando 35 turnos individuais com mais de 100k tokens não cacheados cada.

Para piorar, quando fechei a revisão do post de ML, aproveitei a mesma conversa para perguntar sobre `referencias.bib` e BibTeX no blog em vez de abrir uma janela nova.

Os dois casos mostram o mesmo padrão por lados opostos: sem higiene de janela e disciplina de cache, até tarefas comuns escalam para dezenas de milhões de tokens em poucos dias.

## Colinha de roteiro: o que usar em cada momento

Para não precisar pensar na teoria inteira no meio do expediente, vale deixar este mapa de decisão à mão:

| Situação no fluxo | O que fazer | Por que economiza cota e preserva qualidade |
| :--- | :--- | :--- |
| Vai ficar um bom tempo longe do PC | Salvar estado em disco e rodar `/compact` | O TTL do *KV Cache* vai expirar na pausa; compactar antes evita pagar *prefill* cheio na volta |
| Dúvida rápida no meio de uma tarefa | Usar `/btw` em vez de perguntar no chat | Faz um *fork* somente leitura e não polui o histórico nem o cache da thread principal |
| Escopo aberto ou cheio de ambiguidades | `/grill-me` seguido de `/plan` | Troca 30 turnos de retrabalho com contexto inchado por 4 ou 5 perguntas secas no início |
| Escrita autoral ou revisão iterativa | Thread única em modelo rápido + `Medium` | Aproveita o *KV Cache* contínuo sem pagar *thinking tokens* exagerados a cada parágrafo |
| Nó técnico duro (bug, concorrência, algoritmo) | Manter base leve e disparar `/boost` | Dá um tiro focado de raciocínio profundo com testes, sem ficar alternando modelo no prompt |
| Várias frentes independentes em paralelo | Usar `/swarm` (ou subagentes) | Isola leituras pesadas em contextos descartáveis e coordena workers com verificação |
| Terminou a entrega e mudou de assunto | Abrir conversa nova | Zera o histórico acumulado e impede carregar centenas de milhares de tokens inúteis |

## O que muda no fluxo a partir daqui

Olhar para um consumo de 22,3 milhões de tokens em três dias tira qualquer romantismo sobre trabalhar com agentes de código. O gargalo raramente está na inteligência do modelo ou na dificuldade do problema: quase sempre está em tratar a janela de contexto como se fosse memória RAM infinita e gratuita, quando na prática ela funciona como um log *append-only* reenviado inteiro a cada turno.

A virada acontece quando você desenha o fluxo em torno dessa restrição: código determinístico fora do prompt, instruções sob demanda e estado em disco.

Quando essa higiene se junta a prompts enxutos e sem teatro, o ganho aparece nos dois lados da balança: o consumo de cota despenca porque o *KV Cache* trabalha a seu favor, enquanto a qualidade técnica sobe porque o mecanismo de atenção não precisa disputar espaço com centenas de turnos de ruído acumulado.

Trabalhar bem com o Antigravity (ou com qualquer *harness* agêntico moderno) exige a mesma disciplina que sempre tivemos com código e infraestrutura: saber o que precisa ficar em memória quente, o que deve ser persistido em disco e a hora exata de encerrar um processo antes que ele fique caro demais para continuar rodando.

## Referências

[^1]: **Context windows and tokens** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/learn/context-and-tokens/))
[^2]: **Attention Is All You Need** {*Vaswani et al., NeurIPS 2017*} ([arXiv:1706.03762](https://arxiv.org/abs/1706.03762))
[^3]: **Context Caching** {*Google Gemini API Docs*} ([Link](https://ai.google.dev/gemini-api/docs/caching))
[^4]: **Agent skills** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/skills/))
[^5]: **Compact command (/compact)** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/commands/compact/))
[^6]: **Grill me command (/grill-me)** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/commands/grill-me/))
[^7]: **Plan (/plan)** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/plan/))
[^8]: **Side question command (/btw)** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/commands/btw/))
[^9]: **Gemini API Pricing** {*Google AI for Developers*} ([Link](https://ai.google.dev/gemini-api/docs/pricing))
[^10]: **Choose a model** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/models/))
[^11]: **Gemini 4 Hydrogen in Google Antigravity** {*Google Antigravity Blog*} ([Link](https://antigravity.google/blog/gemini-4-hydrogen-in-google-antigravity))
[^12]: **Pricing & Plans** {*Google Antigravity*} ([Link](https://antigravity.google/pricing/))
[^13]: **Gemini 4 Neon in Google Antigravity** {*Google Antigravity Blog*} ([Link](https://antigravity.google/blog/gemini-4-neon-in-google-antigravity))
[^14]: **Gemini 4 Carbon in Google Antigravity** {*Google Antigravity Blog*} ([Link](https://antigravity.google/blog/gemini-4-carbon-in-google-antigravity))
[^15]: **Effort command (/effort)** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/cli/commands/effort/))
[^16]: **Orchestrator** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/models/#orchestrator))
[^17]: **Swarm (/swarm)** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/swarm/))
[^18]: **Boost deep reasoning (/boost)** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/boost/))
