---
layout: post
title: "Anatomia de um Prompt no Antigravity"
subtitle: "Do KV Cache às skills progressivas: por que sua cota de tokens derrete em sessões longas e como estancar o sangramento"
author:
  - "Eduardo N. S. R."
date: 2026-12-16 16:30:00 GMT-3
modified_date: 2026-12-23 21:28:01 GMT-3
ref_id: antigravity-tokens-contexto-skills
permalink: /posts/anatomia-prompt-antigravity/
category: Artigos
tags: [Antigravity, LLM, Engenharia de Contexto, Agentes, Produtividade]
mermaid: true
---

Vinte e dois milhões de tokens. Em três dias. E eu nem estava rodando um enxame de agentes minerando o repositório inteiro de madrugada: eu só estava revisando um capítulo da minha série de Machine Learning em uma máquina e formatando um notebook com Debian Testing na outra.

Quando você olha a barra de uso depois de uma maratona dessas, a primeira reação é achar que o modelo "ficou prolixo" ou que o provedor mudou a régua de cobrança. Não mudou. O que acontece por baixo dos panos em qualquer agente de código moderno (no meu caso, o Antigravity) nasce direto da arquitetura de *Transformers* e de uma matemática bem ingrata: o custo não acompanha o tamanho do seu prompt, ele cresce com o tamanho da janela que o modelo precisa reler a cada chamada de ferramenta.

> [!NOTE] Continuação de uma conversa anterior
> Quem acompanhou o {% include post-ref.html ref_id="ensaio-sobre-dois-cegos" text="Ensaio sobre dois cegos" %} já sabe como essa conversa funciona por aqui: eu não uso agente para apertar um botão e cuspir texto pronto, mas para trabalhar a quatro mãos em sessões de *sparring* onde a decisão editorial continua comigo. O que aquele ensaio não mostrava era a fatura técnica desse método quando você sai da teoria e passa três dias seguidos batendo bola com o modelo dentro do terminal.

Abaixo, percorro essa mecânica de baixo para cima: da física do *KV Cache* e do carregamento progressivo de *skills* até os comandos de higiene, a matemática de cotas, o papel da psicologia em revisões adversariais, a autópsia real desses três dias e o que mudou na prática com o Antigravity 2.0.

{% include toc.html %}

## Transformers, tokens e a armadilha do KV Cache

Quem só usa LLM via chat web se acostuma a pensar em "uma pergunta, uma resposta". Em um agente de desenvolvimento, essa unidade não existe.

Entre o seu Enter e a resposta final, o agente pode executar dez, quinze ou trinta turnos internos chamando ferramentas (`read_file`, `run_command`, `edit_file`, buscas no código). Cada turno desses é uma requisição HTTP nova para a API do modelo, carregando o *system prompt*, as *skills* ativas, o histórico acumulado da conversa e a saída da última ferramenta. Se a conversa já está com 300 mil tokens e o agente precisa de dez passos para editar um arquivo e rodar um teste, ele acaba de reprocessar 3 milhões de tokens.

### O que é um token na prática

Modelos de linguagem não leem palavras nem arquivos; eles recebem um vetor de inteiros produzido por um tokenizador (variações de BPE, *Byte-Pair Encoding*). Em inglês corrido, um token equivale a cerca de 3 a 4 caracteres.

Em português acentuado e em código-fonte cheio de pontuação, indentação e símbolos (`{`, `}`, `->`, `::`), a eficiência despenca. Palavras longas quebram em duas ou três subpalavras, e blocos de log ou JSON viram milhares de tokens em segundos (um *stack trace* feio de compilação ou um `read_file` de 400 linhas entra inteiro na janela de entrada[^1]).

### Self-Attention, KV Cache e por que gerar custa mais que ler

Por dentro de um *Transformer* moderno[^2], processar uma sequência de `N` tokens se divide em duas fases físicas com custos bem diferentes. Na primeira, o *Prefill* (leitura do input), o modelo recebe todo o histórico acumulado de uma vez e calcula as matrizes *Key* (`K`) e *Value* (`V`) em cada camada de atenção. Sem reaproveitamento, essa conta cresce na ordem de `O(N^2)` com o tamanho do contexto, embora a GPU paralelize bem a multiplicação de matrizes.

Na segunda fase, o *Decode* (geração do output), o jogo vira: o modelo produz a resposta um token por vez, de forma autoregressiva, consultando os vetores `K` e `V` de todos os tokens anteriores a cada passo.

É aqui que entra o *KV Cache* (no nível da API, *prompt cache* ou *context caching*[^3]). Quando o prefixo da sua requisição no turno `T+1` bate byte a byte com o turno `T` dentro da janela de validade (TTL) do provedor, o servidor não recalcula o *prefill* do histórico inteiro: ele puxa os tensores `K` e `V` já prontos da memória (`cache_read_tokens`) e calcula apenas os tokens novos da última rodada.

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

Alternar um modelo para planejar e outro para editar dentro da mesma thread de 350 mil tokens joga o *KV Cache* do modelo anterior no lixo (ou o deixa expirar enquanto o outro trabalha). O resultado aparece na hora no consumo de cota: centenas de milhares de tokens que deveriam ser leitura barata de cache voltam a ser cobrados como `input_tokens` integrais.

Pausas longas fazem o mesmo estrago em silêncio. Você fecha o notebook para almoçar, volta duas horas depois com o cache expirado no servidor, manda um simples *"ajusta aquela vírgula na linha 30"* e paga 400 mil tokens de *prefill* só para trocar uma vírgula (o clássico almoço que custa metade da cota da tarde).

## Como as skills entram no contexto (e o salto para Progressive Disclosure)

Antes mesmo da primeira mensagem sua, já existe um imposto fixo rodando em todo turno: o *system prompt* do agente somado às instruções e ferramentas carregadas no projeto. Manter arquivos gigantes de regras injetados o tempo inteiro obriga cada chamada de ferramenta a carregar esse peso morto nas costas.

### Descoberta vs. ativação na janela de contexto

Um sistema bem desenhado de *skills*[^4] evita estourar o prompt inicial dividindo esse carregamento em dois momentos. No primeiro, a descoberta, o *harness* do agente injeta no *system prompt* apenas o catálogo das *skills* disponíveis: nome, caminho e uma descrição curta de uma ou duas linhas dizendo quando aquilo faz sentido. A ativação só vem depois, quando a conversa casa com essa descrição e o agente abre o arquivo `SKILL.md` completo via `read_file`.

A partir desse turno, o conteúdo inteiro daquele arquivo passa a morar no histórico e será reenviado em todos os turnos seguintes até você compactar ou encerrar a conversa. Se o seu `SKILL.md` tem 600 linhas de exemplos, listas de verificação e tabelas de referência que você só usa uma vez a cada cinco sessões, você acabou de fixar esse peso morto dentro da janela do início ao fim da thread.

### A evolução das skills na prática

Aprendi isso apanhando no próprio fluxo deste blog, usando o agente como revisor e parceiro de *sparring*, ao migrar instruções monolíticas para o padrão de *Progressive Disclosure* (carregamento progressivo sob demanda).

No começo, o `SKILL.md` do blog concentrava centenas de linhas de regras, sintaxe de diagramas, referências de tom e checagens manuais num único lugar (foram 532 linhas mexidas em uma única refatoração). A *skill* de `debate-dialetico` seguia o mesmo vício: começou com arquétipos extensos e um `personas-e-prompts.md` de quase duzentas linhas.

Quando ficou claro que eu estava pagando caro para o modelo carregar manuais que nem entravam em jogo naquela rodada, comecei a fatiar tudo. Quebrei primeiro o `debate-dialetico` em micro-referências: ele abandonou o arquivo único de personas e passou a usar um índice enxuto apontando para arquivos mínimos em `refs/posturas/` (20 linhas por postura), `refs/principios/` (~25 linhas) e `refs/seis-chapeus.md`, de modo que o agente só lê a postura convocada naquela rodada.

O passo seguinte foi parar de pedir para a LLM fazer trabalho de linter. Em vez de queimar contexto cobrando dezenas de regras mecânicas do Jekyll (e o modelo sempre deixava passar alguma em revisões longas), extraí essas checagens para um script Python local (`scripts/lint_post.py`) e movi as âncoras de estilo para `references/exemplos-voz.md` (157 linhas lidas só em revisões pontuais). O `blog-posts/SKILL.md` caiu para 92 linhas, e o modelo só recebe os avisos curtos que o script imprime no terminal.

Com a casa arrumada, faltava cortar a repetição entre as séries do blog. Padronizei `criptografia-series`, `engsoftware-series`, `k8sbox-series`, `springboot-series` e `mente-latente-series` para herdarem `blog-posts` sem repetir invariantes. Hoje, somando todos os sete `SKILL.md` do repositório inteiro, o total é de 375 linhas:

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

Menos instrução fixa significa menos tokens pagos por turno e menos ruído competindo pela atenção do modelo.

A mesma lógica vale para servidores **MCP** (*Model Context Protocol*). No meu fluxo, por exemplo, uso um MCP conectado ao Overleaf para ler, editar e compilar projetos LaTeX direto da conversa, sem ficar copiando arquivo de um lado para o outro. O ganho de produtividade é real, mas existe um detalhe que pouca gente olha: cada servidor MCP habilitado injeta definições de ferramentas no contexto (ou exige carregamento sob demanda). Conectar quinze MCPs "só para ter" cobra o mesmo imposto fixo por turno que uma *skill* monolítica.

## Como funcionam os comandos de higiene no Antigravity

Mesmo com *skills* enxutas, uma conversa longa vai engordar. Entender o que cada *slash command* faz na janela de contexto evita tanto o desperdício quanto a perda de qualidade.

### O que o /compact realmente faz (e quando atrapalha)

Quando você roda `/compact`[^5], o Antigravity gera um resumo estruturado do estado atual da conversa e substitui todo o histórico anterior por um bloco de checkpoint (`# Resuming from a compaction`). Saídas antigas de `read_file`, listagens de diretório e tentativas descartadas somem da janela.

O receio comum ao rodar `/compact` é perder qualidade de análise.

Esse risco é real se você compactar no momento errado. Quando nuances de arquitetura, restrições sutis de estilo ou decisões que você acabou de combinar ainda vivem apenas no chat, o resumo pode achatar detalhes literais que faziam diferença.

Quando o trabalho já foi materializado em arquivo (o `.md` do post, um plano aprovado, o código editado no disco), o cenário inverte. O agente pós-`/compact` lê o estado real direto do arquivo e continua com precisão total, só que carregando ~19k tokens em vez de 450k.

> [!TIP]
> Minha regra de bolso antes de rodar `/compact`: peça para o agente consolidar o que foi decidido no arquivo ou no plano, confirme que está salvo no disco, e **só então** compacte (ou abra um chat novo).

### Os outros comandos do fluxo

Fora a compactação, o resto dos comandos acompanha o ritmo natural de uma sessão: alinhar o problema antes de mexer em arquivo, controlar a execução quando o trabalho anda sozinho e evitar que desvios no meio do caminho sujem a janela principal.

Antes de tocar no código ou no texto, `/grill-me`[^6] e `/plan`[^7] evitam retrabalho antes da primeira edição. O `/grill-me` força o agente a entrevistar você uma pergunta por vez até matar ambiguidades de escopo, trocando 30 turnos caros lá na frente por 4 ou 5 respostas rápidas no início. Em paralelo, o `/plan` trava qualquer edição de arquivo até o agente pesquisar o *workspace* e entregar um plano técnico (`implementation_plan.md`) para sua aprovação.

Depois do plano fechado, entram os comandos de execução e verificação.

Na hora de executar tarefas longas e autônomas, o `/goal` ativa um *stop hook* de auditoria contínua que impede o agente de encerrar sem comprovar com evidências que cada item foi validado. Funciona bem para objetivos fechados; em alvos vagos, é convite para queimar cota rodando em círculos. Quando o projeto tem interface web, o `/browser`[^19] fecha esse ciclo rodando o navegador embutido para testar fluxos como usuário real, capturar telas e corrigir erros sem você precisar ficar colando *stack trace* do Chrome no chat (só lembre que capturas e logs de navegador também engordam a janela).

Com a sessão já andando, dois atalhos impedem que ela descarrile. Se o trabalho pede frentes paralelas independentes, o `/teamwork` coordena múltiplos agentes em um quadro compartilhado (com *workspaces* próprios quando precisam editar sem conflito). Já se você só quer tirar uma dúvida lateral sem estragar o fio da meada, o `/btw`[^8] cria um *fork* somente leitura da conversa atual, consulta os arquivos necessários e responde sem gravar nada de volta no histórico principal, preservando a janela e o cache da thread original.

E nem tudo se resolve com comando de barra.

Fora dos comandos, três hábitos simples fora do chat economizam mais cota do que qualquer truque de prompt. O primeiro é consolidar requisitos e definição de "pronto" em um único pedido em vez de mandar mensagens picadas (ou deixar prompts enfileirados), porque cada mensagem extra força o reprocessamento da janela inteira. O segundo é subir servidores locais manualmente no terminal (`npm run dev`, servidor Jekyll, o que for) em vez de gastar turnos pedindo isso ao agente. O terceiro é partir de um *scaffolding* ou template base salvo em disco em projetos novos, evitando o gasto imprevisível de deixar a IA montar estrutura inicial de pastas do zero.

E quando a sessão termina, o `/learn` evita que você repita as mesmas correções no dia seguinte: ele transforma aprendizados recorrentes em regras permanentes, desde que você direcione esse material para arquivos de referência sob demanda ou scripts de lint em vez de empilhar peso morto de volta no `SKILL.md` raiz.

## Modelos, effort e a lógica real de custos

Nem todo token pesa igual na sua cota ou na cobrança de API. Em modelos **Gemini 4+**[^9], ler um token do *prompt cache* (`cache_read_tokens`) custa **5%** do valor de um token de input não cacheado (um desconto de **95%**), enquanto gerações anteriores e outros provedores costumam cobrar entre **10% e 25%**. Na outra ponta, gerar um token de output custa de 3x a 5x mais que o input, porque a geração autoregressiva esbarra na largura de banda de memória da GPU ao carregar pesos e *KV Cache* a cada passo.

O segundo peso nessa conta é a escolha do modelo. Na família do Antigravity[^10], o Gemini 4 Hydrogen[^11] é o modelo rápido padrão (disponível inclusive no plano gratuito); nos planos pagos[^12], o Gemini 4 Neon[^13] assume como padrão para codificação principal, e o Gemini 4 Carbon[^14] entra como modelo de fronteira para raciocínio profundo e planejamento arquitetural longo, além de opções parceiras como Claude Sonnet 5.5 e Opus 5.5.

Por cima do modelo entra o comando `/effort`[^15], que regula quanto tempo o agente pensa antes de responder em cinco degraus oficiais: `low`, `medium`, `high`, `xhigh` (Extra-high) e `max`. Todo esse raciocínio interno entra na fatura como output, a coluna mais cara por token.

Para sessões iterativas de revisão técnica ou documentação seguindo *skills* bem definidas, rodar em `medium` (como no `Gemini 4 Hydrogen Medium`) costuma ser o ponto ideal: você tem aderência às regras sem queimar milhares de *thinking tokens* a cada ajuste fino. Subir para `high` ou `xhigh` faz sentido para desenhar uma arquitetura difícil ou caçar um bug sutil, de preferência numa conversa curta e separada, nunca alternando de modelo no meio de uma thread gigante.

Se a ideia for combinar um modelo forte para planejar com um modelo leve para executar sem destruir o *KV Cache* da conversa principal, o caminho limpo não é ficar trocando o seletor de modelo na mão: é usar o modo **Orchestrator**[^16]. Nele, você define um modelo planejador (como o `Gemini 4 Neon`) e um executor leve (como o `Gemini 4 Hydrogen`) em contextos isolados, agora também com `/effort` ajustável em `medium`. O planejador decide e revisa; o executor faz o trabalho braçal e só devolve o controle se travar.

> [!NOTE] Sobre estas contas
> Esses multiplicadores (e o peso equivalente da autópsia mais abaixo) são contas minhas a partir da documentação pública de preços e *caching*, não uma régua oficial do Antigravity. Valores, *tiers* e limites de cota mudam sem aviso.

## Multiagentes e orquestração ajudam ou pioram?

Depende do formato do trabalho, e usar orquestração no cenário errado multiplica a conta em vez de reduzir.

```mermaid
flowchart TD
    Q["<b>Qual é a natureza da tarefa?</b>"]
    PAR["<b>Pesquisa pesada ou lotes independentes:</b><ul><li>Ler 15 arquivos de log ou código</li><li>Validar links e referências</li><li>Investigar módulos separados</li></ul>"]
    SEQ["<b>Revisão iterativa ou trabalho em rascunho:</b><ul><li>Debater estrutura e clareza passo a passo</li><li>Trocas curtas e frequentes em thread única</li><li>Ajustes finos dependentes do histórico</li></ul>"]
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

Já em sessões de revisão iterativa ou construção conjunta, orquestrar subagentes costuma sair pela culatra. Se você está numa conversa de 60 ou 80 mensagens curtas discutindo arquitetura, testando argumentos ou ajustando um texto, cada subagente invocado paga de novo o custo base de *system prompt*, *skills* e contexto mínimo, além do *overhead* de coordenação entre eles. Nesses casos, conversa direta e enxuta (com `/compact` nos marcos certos) funciona melhor.

### Como encaixar /boost, /swarm e /run-workflow sem queimar cota

Quando o problema pede força bruta multiagente, o Antigravity oferece três ferramentas bem distintas que não devem ser confundidas.

O `/boost`[^18] foi desenhado para **problema difícil, não amplo**: ele ativa um *pipeline* de raciocínio profundo em três fases para bugs difíceis, *race conditions*, otimização algorítmica ou refatorações muito acopladas. Um worker inicial investiga ou implementa, workers seguintes tentam quebrar e corrigir a própria solução rodando testes reais, e o orquestrador faz a verificação final. Vale o custo extra quando uma passada única já falhou ou quando o risco de regressão silenciosa é alto (disponível em planos pagos).

No outro extremo, o `/swarm`[^17] ataca **trabalho amplo que divide limpo**. Ele transforma sua conversa em um coordenador que fatia a tarefa em workers nomeados (`@parser`, `@api-tests`, `@docs`), cada um isolado no próprio `git worktree`, adiciona um `@verifier` adversarial para revisar diffs e rodar testes, e coordena tudo em um quadro compartilhado. Workers ociosos entram em estado `Waiting` sem gastar tokens até serem mencionados, mas cada worker ativo é um agente completo rodando em paralelo, então o consumo de cota dispara se você soltar um enxame para tarefas pequenas.

Entre os dois extremos existe um meio-termo bem mais previsível.

Com o **`/run-workflow`** (e os *Dynamic Workflows*[^20]), em vez de coordenar agentes por conversa em um quadro compartilhado, o plano de orquestração vira um script Python rodando em um *runtime* embutido. Serve como luva para rotinas paralelas repetíveis (como rodar em paralelo um auditor de segurança, um revisor de acessibilidade e um gerador de testes) sem pagar o *overhead* de coordenação livre de um enxame completo.

No dia a dia, `/boost` resolve um nó técnico duro em poucos arquivos acoplados; `/swarm` paraleliza frentes independentes com isolamento de *workspace*; `/run-workflow` automatiza pipelines paralelos repetíveis em código. Para iteração contínua em um único documento ou módulo, fique na thread única.

## Psicologia aplicada ao prompt na skill dialética

Economizar tokens sem resolver o viés de bajulação dos modelos (*sycophancy*) só produz respostas baratas que concordam com qualquer erro seu. Modelos treinados com RLHF tendem a ser solícitos, otimistas e diplomáticos demais quando você pede uma opinião sobre arquitetura ou código.

Para combater isso sem desperdiçar contexto com teatros longos de "múltiplas personas conversando entre si", construí e fui refinando a *skill* `debate-dialetico`. A evolução dela mostra como psicologia aplicada e engenharia de contexto andam juntas.

### Dos arquétipos jungianos ao antiteatro

A primeira versão nasceu usando arquétipos jungianos distribuídos entre o `SKILL.md` (74 linhas) e um arquivo `personas-e-prompts.md` de 198 linhas. A ideia parecia elegante na teoria.

Na prática, o modelo entrava em modo RPG.

Ele gastava centenas de tokens de output com preâmbulos teatrais, saudações entre personas e rodeios educados antes de apontar um risco técnico (ninguém abre um terminal para ler peça de teatro). Logo nas primeiras rodadas, precisei introduzir diretrizes explícitas de anti-teatralização e votos sintéticos. Esse remendo empurrou o `personas-e-prompts.md` de 198 para 204 linhas antes de eu perceber que o problema estava no formato inteiro.

### Seis Chapéus de Edward de Bono e perfil OCEAN

A virada estrutural veio na iteração seguinte, quando aposentei os arquétipos jungianos e removi o arquivo monolítico de personas (204 linhas deletadas) para combinar duas ferramentas psicológicas bem mais secas e ortogonais.

Nos **Seis Chapéus do Pensamento** de Edward de Bono, em vez de simular personagens genéricos, o protocolo separa a função cognitiva por cor: o Chapéu Branco levanta apenas fatos verificáveis, o Chapéu Preto ataca riscos e falhas e o Chapéu Azul sintetiza o veredito. Isso impede que o modelo misture torcida otimista com análise de risco na mesma frase.

Para calibrar o rigor sem cair em adjetivos vagos ("aja como um auditor chato"), cada uma das dez posturas em `refs/posturas/` (20 linhas por arquivo) define traços objetivos do modelo **OCEAN (Big Five)**. O *Auditor Metódico*, por exemplo, recebe `Conscienciosidade: Máxima` e `Amabilidade: Baixa`, acoplados a vetores de ataque, gatilho de veto imediato e critério de aprovação.

Separar função cognitiva (Chapéu) de viés epistêmico (OCEAN) evita que o modelo tenha de inventar uma personalidade do zero: ele só executa o papel com o ceticismo calibrado.

### Tríade Ágil e Circuit Breakers contra loops de tokens

Mesmo com boas posturas, um debate completo com seis chapéus em várias rodadas ainda custa caro. Na compactação final, o `debate-dialetico/SKILL.md` caiu para 70 linhas e ganhou duas travas pensadas direto para o bolso.

Em 90% dos casos, o protocolo roda em Tríade Ágil de rodada única (`Branco -> Preto -> Azul`), com 2 a 4 pontos objetivos por chapéu e zero preâmbulo, deixando o Plenário Completo apenas para decisões críticas.

*Circuit Breakers* completam o freio: travam o auditor em um limite padrão de 3 buscas para coletar fatos (evitando que leia o repositório inteiro antes de dar um parecer), acionam escalação humana (`[ESCALAÇÃO HITL]`) se faltar contexto e aplicam retorno decrescente para encerrar a análise assim que detalhes extras não mudarem o veredito.

O resultado é uma análise adversarial seca, sem bajulação e com consumo previsível.

## Estudo de caso: autópsia de 22,3 milhões de tokens em três dias

Chega de teoria: abri os registros de uso gerados entre 06 e 09 de dezembro de 2026 nas minhas duas máquinas de trabalho (meu Linux principal e meu ambiente Windows/WSL) para ver onde a cota sangrou. Os números expõem dois padrões clássicos de desperdício que passam batido no meio da correria.

Para comparar o peso real de cada sessão na cota, adicionei uma coluna de **custo equivalente ponderado** em unidades de *input* não cacheado, adotando a seguinte premissa de cálculo: `1x` por token de *input* não cacheado, `4x` por token de *output* (ponto médio da faixa de 3x a 5x em APIs de fronteira) e `0,05x` (5%) por token de *cache read* no Gemini 4+.

| Máquina | Conversa | Turnos | Input (não cacheado) | Output | Cache Read | Custo equiv. ponderado |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| Linux | Machine Learning Series Post | 365 | 12.945.579 | 335.063 | 74.292.217 | 18.000.442 |
| Linux | Automação De Instalação De Notebook | 53 | 406.869 | 35.878 | 3.348.972 | 717.830 |
| Linux | Planejamento De Post Sobre Lean | 14 | 188.363 | 14.268 | 709.418 | 280.906 |
| Linux | High Token Usage Analysis | 8 | 37.634 | 6.461 | 134.872 | 70.222 |
| Windows/WSL | Formatação Debian Testing / Ventoy | 301 | 8.543.794 | 199.263 | 56.983.409 | 12.190.016 |
| Windows/WSL | Debian no modo Hard Way + SSH | 21 | 208.783 | 17.600 | 315.045 | 294.935 |
| **Total** | **6 conversas principais** | **762** | **22.331.022** | **608.533** | **135.783.933** | **31.554.351** |

Um dado concentra quase todo o problema: **96,2%** de todo o input não cacheado (21,49 milhões de tokens) e **95,7%** do custo equivalente ponderado vieram de apenas duas conversas. E cada uma delas quebrou por um motivo diferente.

No **Caso A (Windows/WSL, formatação com Debian Testing)**, não houve nenhuma troca de modelo: todos os 301 turnos rodaram em um único modelo (`Gemini 4 Hydrogen Medium`). Mesmo assim, foram 8,54 milhões de tokens de input não cacheado e quase 57 milhões de *cache read* (12,19 milhões em custo equivalente ponderado). O único erro ali foi deixar uma sessão de suporte interativo correr por 301 turnos sem dar `/compact` nem quebrar as etapas em chats menores depois que cada passo da instalação era resolvido.

No Linux, a revisão do capítulo da série de Machine Learning (**Caso B**) sofreu de problema dobrado. Foram dezenas de rodadas de *sparring* juntos, com o agente checando consistência técnica e furos de explicação enquanto eu ia fechando os cortes do texto: a conversa acumulou 85 mensagens minhas e 365 turnos de modelo (com 144 `run_command`, 91 `edit_file` e 71 `read_file`), chegando a 497.249 tokens em um único turno antes de eu rodar `/compact` tarde demais (o comando derrubou o contexto de ~457k para ~19k).

Como se não bastasse o tamanho da janela, o log ainda registrou 70 trocas de modelo dentro da mesma thread, alternando planejamento e execução entre modelos diferentes. Boa parte dessas alternâncias zerou o `cache_read_tokens`, gerando 35 turnos individuais com mais de 100k tokens não cacheados cada.

Para piorar, quando fechei a revisão do post de ML, aproveitei a mesma conversa para perguntar sobre `referencias.bib` e BibTeX no blog em vez de abrir uma janela nova (sim, eu caí nessa logo depois de reclamar do tamanho do histórico).

Os dois casos mostram o mesmo padrão por lados opostos: sem higiene de janela e disciplina de cache, até tarefas comuns escalam para dezenas de milhões de tokens em poucos dias.

## Colinha de roteiro: o que usar em cada momento

Para não precisar pensar na teoria inteira no meio do expediente, vale deixar este mapa de decisão à mão:

| Situação no fluxo | O que fazer | Por que economiza cota e preserva qualidade |
| :--- | :--- | :--- |
| Vai ficar um bom tempo longe do PC | Salvar estado em disco e rodar `/compact` | O TTL do *KV Cache* vai expirar na pausa; compactar antes evita pagar *prefill* cheio na volta |
| Dúvida rápida no meio de uma tarefa | Usar `/btw` em vez de perguntar no chat | Faz um *fork* somente leitura e não polui o histórico nem o cache da thread principal |
| Escopo aberto ou cheio de ambiguidades | `/grill-me` seguido de `/plan` | Troca 30 turnos de retrabalho com contexto inchado por 4 ou 5 perguntas secas no início |
| Vários ajustes ligados à mesma entrega | Consolidar tudo em um único prompt | Evita mensagens picadas ou enfileiradas que forçam reprocessamento da janela inteira |
| Subir servidor local ou iniciar projeto novo | Rodar no terminal e partir de *scaffolding* | Poupa tokens em tarefa puramente mecânica e elimina variação no setup inicial |
| Revisão iterativa ou trabalho conjunto | Thread única em modelo rápido + `medium` (ou `Orchestrator`) | Aproveita o *KV Cache* contínuo sem pagar *thinking tokens* exagerados nem quebrar cache trocando modelo |
| Nó técnico duro (bug, concorrência, algoritmo) | Manter base leve e disparar `/boost` | Dá um tiro focado de raciocínio profundo com testes, sem ficar alternando modelo no prompt |
| Rotinas paralelas repetíveis (auditoria, testes) | Usar `/run-workflow` (*Dynamic Workflows*) | Orquestra subagentes em código Python com menos *overhead* que um enxame conversacional |
| Várias frentes independentes em paralelo | Usar `/swarm` (ou subagentes) | Isola leituras pesadas em contextos descartáveis e coordena workers com verificação |
| Terminou a entrega e mudou de assunto | Abrir conversa nova | Zera o histórico acumulado e impede carregar centenas de milhares de tokens inúteis |

## O que o Antigravity 2.0 muda na prática (e o que continua igual)

Desde que comecei a usar a safra mais recente do Antigravity (o redesenho que a comunidade apelidou de Antigravity 2.0), quatro recursos entraram de verdade no meu dia a dia e tiraram atrito concreto do fluxo: o **controle remoto no celular**[^21] (usando o novo app de Android integrado às sessões do PC para acompanhar tarefas e mandar comandos longe da mesa), o **`/browser`** embutido, os **servidores MCP** (como o do Overleaf) e o **modo de voz** com Gemini Live[^22] para bater bola falando e injetar o contexto direto na conversa.

Outras mudanças seguem a mesma direção de reduzir fricção de entrada: o layout **Knowledge Work**[^23] esconde terminal, *diffs* e *worktrees* para quem está pesquisando ou escrevendo (mas roda exatamente o mesmo agente, *skills* e MCPs por baixo, muda só a casca), e a importação de plugins[^24] facilita trazer setups prontos de ferramentas como Claude Code, Codex ou Cursor sem começar do zero.

Só que vale manter o pé no chão.

Nenhum desses recursos revoga a física do *KV Cache*. Pelo contrário: cada nova superfície que facilita jogar informação para dentro da sessão (transcrições de voz, capturas de tela do `/browser`, respostas longas de MCPs, comandos disparados do celular no meio de uma thread antiga) é também um novo vetor para inchar a janela se você baixar a guarda. A ferramenta ficou bem mais confortável de operar; a disciplina de escopo, `/compact` e código determinístico fora do prompt continua valendo do mesmo jeito.

## O que muda no fluxo a partir daqui

Olhar para um consumo de 22,3 milhões de tokens em três dias tira qualquer romantismo sobre trabalhar com agentes de código. O gargalo quase nunca está na inteligência do modelo ou na dificuldade do problema: está em tratar a janela de contexto como se fosse memória RAM infinita e gratuita, quando na prática ela funciona como um log *append-only* reenviado inteiro a cada turno.

A virada acontece quando você para de brigar com a arquitetura e passa a desenhar o fluxo em torno dessa restrição.

Código determinístico fora do prompt, instruções sob demanda e estado salvo em disco colocam o *KV Cache* para trabalhar a seu favor. Sem centenas de turnos de ruído disputando a atenção do modelo, o ganho aparece nos dois lados: a cota para de derreter e a qualidade técnica das respostas sobe junto.

No fim, trabalhar bem com o Antigravity (ou com qualquer *harness* agêntico moderno) pede o mesmo instinto de sempre em código e infraestrutura: saber o que precisa ficar em memória quente, o que vai para o disco e a hora exata de encerrar um processo antes que ele fique caro demais para continuar rodando.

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
[^19]: **Browser command (/browser)** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/commands/browser/))
[^20]: **Dynamic workflows** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/dynamic-workflows/))
[^21]: **Remote control** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/remote-control/))
[^22]: **Voice mode in Antigravity** {*Google Antigravity Blog*} ([Link](https://antigravity.google/blog/antigravity-voice-mode))
[^23]: **Antigravity for Knowledge Work** {*Google Antigravity Blog*} ([Link](https://antigravity.google/blog/antigravity-for-knowledge-work))
[^24]: **Plugins** {*Google Antigravity Docs*} ([Link](https://antigravity.google/docs/plugins/))
