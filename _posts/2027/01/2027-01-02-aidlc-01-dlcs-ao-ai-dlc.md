---
layout: post
title: "Do Cascata ao AI-DLC: por que programar com IA exige engenharia de verdade"
subtitle: "A história dos ciclos de vida de software, a armadilha do desenvolvimento vislumbrado e o mapa das disciplinas que vamos aplicar em um projeto real"
author:
  - "Eduardo N. S. R."
date: 2027-01-02 09:00:00 GMT-3
ref_id: aidlc-01-dlcs-ao-ai-dlc
permalink: /tutoriais/ciclo-de-vida-ia/01-dlcs-ao-ai-dlc/
series: Ciclo de Vida de Software na Era da IA
category: Tutoriais
tags: [Engenharia de Software, SDLC, AI-DLC, SDD, Agentes]
cite: true
mermaid: true
published: true
---

Outro dia parei quase duas horas para assistir a uma live de dois colegas que respeito muito, lá no canal Horizonte Tech, falando sobre desenvolvimento agêntico na prática. Saí do vídeo com aquela coceira boa de quem vê gente experiente colocando o dedo na ferida certa: enquanto metade da internet vende a ilusão de que basta abrir um chat, digitar três frases e sair com um sistema em produção, eles mostraram o contrário. Sem especificação clara, sem pontos de revisão e sem método, a inteligência artificial produz um código frágil, bonito na primeira tela e impossível de manter na segunda semana.

> [!NOTE] Nota da Série
> Este é o **Capítulo 01** da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Panorama geral. Como laboratório prático para testar cada etapa, evoluímos o repositório parceiro [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

O vídeo está disponível no YouTube[^1] e girou em torno de uma prática que voltou com força total nos últimos meses, o *Spec-Driven Development* (SDD), situado dentro de um ciclo maior chamado **AI-DLC** (*AI-Driven Development Life Cycle*). Gostei tanto da forma pé no chão como eles conduziram a conversa, inclusive sem esconder os perrengues ao vivo, que decidi transformar essa discussão em uma série completa por aqui. Quem acompanhou o {% include post-ref.html ref_id="ensaio-sobre-dois-cegos" text="Ensaio sobre dois cegos" %} e o {% include post-ref.html ref_id="antigravity-tokens-contexto-skills" text="Anatomia de um Prompt no Antigravity" %} já sabe que eu não acredito em apertar um botão para a IA cuspir código pronto. Eu acredito em método, em contexto bem administrado e em manter o humano no assento do arquiteto.

Antes de sairmos escrevendo arquivos de especificação ou configurando agentes, porém, precisamos arrumar a casa conceitual. Muita gente usa a sigla **SDLC** no dia a dia, às vezes lembrando dela como *System Design Life Cycle*, às vezes como *Systems Development Life Cycle* ou *Software Development Life Cycle*. Na literatura clássica de engenharia de software, o nome consagrado é *Software Development Life Cycle* (e, na tradição mais antiga de sistemas de informação, *Systems Development Life Cycle*), mas a ideia central é a mesma: o ciclo completo que tira um problema real do papel, transforma em sistema funcional, coloca em operação e sustenta sua evolução ao longo do tempo.

{% include toc.html %}

## O desenvolvimento vislumbrado e a síndrome da tela bonita

Existe um termo em inglês que virou febre em 2025 para descrever o hábito de programar no improviso com LLMs (*Large Language Models*): *vibe coding*. Eu prefiro chamar isso em português de **desenvolvimento vislumbrado**. Você abre o editor, joga um pedido genérico no chat, assiste a dezenas de arquivos brotando na tela em trinta segundos, vê um botão azul alinhado no navegador e sente aquele deslumbramento de que a engenharia de software acabou de ficar fácil.

Não ficou.

O deslumbramento dura exatamente até o momento em que o sistema encontra a realidade. Basta um requisito de negócio menos óbvio, uma condição de corrida em rede móvel, uma regra de auditoria que proíbe apagar registros antigos ou uma segunda funcionalidade que precisa conversar com a primeira. Quando você volta ao chat para pedir um ajuste, o modelo altera uma tabela que não deveria tocar, quebra uma validação que funcionava ontem e inventa um comportamento novo para um caso de borda que você nunca especificou. Você corrige uma ponta e duas se soltam do outro lado.

O problema central do desenvolvimento vislumbrado não é a capacidade bruta do modelo de linguagem. Modelos modernos escrevem funções corretas, refatoram módulos inteiros e dominam dezenas de linguagens com fluência impressionante. O problema é que um LLM não compartilha o seu contexto implícito, não conhece as restrições políticas e físicas da sua organização e foi treinado para preencher lacunas com suposições plausíveis. Se você não disser o que o sistema deve fazer e o que ele está proibido de fazer, o modelo vai adivinhar. E quase sempre vai adivinhar errado para o seu domínio.

Existe uma regra prática que deveria estar colada no monitor de quem trabalha com agentes: o óbvio precisa ser dito.

Para um engenheiro experiente, parece ridículo escrever que um valor monetário não pode ser negativo, que uma data de lançamento não pode ficar vazia ou que um registro de auditoria nunca deve ser sobrescrito com `UPDATE`. Para um modelo probabilístico que recebe um prompt vago, nada disso é óbvio. Sem restrições explícitas, ele entrega o caminho estatisticamente mais comum da internet, que raramente coincide com as regras do seu negócio.

Essa mesma lógica responde ao medo recorrente de estudantes e desenvolvedores júnior: se a IA escreve código em segundos, ainda vale a pena estudar fundamentos? Pense no que acontece se você entregar a IA mais avançada do planeta na mão de um leigo e pedir que ele projete um motor de foguete mais eficiente do que o da SpaceX. O resultado vai ser um texto cheio de termos bonitos e um motor que explode na bancada de teste. Sem dominar arquitetura, modelagem de dados, segurança, concorrência e escalabilidade, você não consegue nem formular o pedido certo, muito menos perceber quando a resposta do agente esconde uma falha crítica.

A conclusão desconfortável é simples: a IA não eliminou a necessidade de engenharia de software. Ela expôs, com uma velocidade brutal, quem estava apenas digitando código sem entender o sistema que construía.

## De onde veio o SDLC e por que ele existe

Para entender por que estamos falando de *AI-DLC* hoje, vale olhar pelo retrovisor. Essa não é a primeira vez que a indústria de software entra em pânico porque a complexidade dos sistemas cresceu mais rápido do que a nossa capacidade de controlá-los.

### A crise do software e a Conferência da OTAN em 1968

Nos primeiros vinte anos da computação moderna, programar era uma atividade quase artesanal, restrita a matemáticos, físicos e engenheiros elétricos lidando com máquinas gigantescas. Na década de 1960, o hardware ficou muito mais barato e potente, e governos e grandes corporações passaram a encomendar sistemas de software imensos: controle de tráfego aéreo, sistemas bancários, redes de telecomunicações, sistemas operacionais de propósito geral.

O resultado foi um desastre em série. Projetos estouravam o orçamento, atrasavam anos ou eram cancelados depois de consumir fortunas.

Em outubro de 1968, o Comitê de Ciência da OTAN reuniu cerca de cinquenta pesquisadores e executivos em Garmisch, na Alemanha, para discutir o que eles batizaram sem rodeios de **crise do software**[^2]. Foi ali que o termo *Software Engineering* ganhou tração mundial, com uma provocação deliberada: precisávamos sair do artesanato individual e importar o rigor de disciplinas de engenharia consolidadas.

O relatório da conferência, editado por Peter Naur e Brian Randell, lê-se hoje com um sorriso meio amargo. Em 1968, eles já reclamavam de requisitos ambíguos, de software entregue sem documentação confiável, de testes deixados para a última hora e da ilusão de que jogar mais programadores em um projeto atrasado resolveria o problema. Quase sessenta anos depois, trocamos os cartões perfurados por agentes de IA, mas continuamos tropeçando exatamente nas mesmas falhas humanas.

### Winston Royce e o grande mal-entendido do Cascata

Dois anos depois de Garmisch, em 1970, Winston W. Royce publicou um artigo curto e histórico chamado *Managing the Development of Large Software Systems*[^3]. Esse texto é famoso por ser citado por todo mundo e lido por quase ninguém.

Na segunda página do artigo, Royce desenhou uma sequência linear de etapas: requisitos de sistema, requisitos de software, análise, design de programa, codificação, testes e operações. A indústria olhou para aquele desenho, achou parecido com uma linha de montagem industrial e batizou o modelo de **Cascata** (*Waterfall*). Durante décadas, contratos governamentais e corporativos exigiram que equipes congelassem centenas de páginas de requisitos no mês 1, desenhassem toda a arquitetura no mês 4 e só descobrissem que o usuário precisava de outra coisa no mês 18.

O detalhe irônico é que Royce escreveu literalmente na mesma página que aquela versão linear era arriscada e convidava ao fracasso. O resto do artigo inteiro era dedicado a explicar como corrigir o modelo: inserir laços de feedback entre fases adjacentes, fazer o design preliminar antes da análise final, construir um protótipo piloto ("faça duas vezes", porque a primeira versão quase sempre serve para descobrir o que você não sabia) e envolver o cliente cedo. A indústria ignorou os avisos, abraçou a burocracia da figura 2 e passou trinta anos culpando Royce por um modelo rígido que ele próprio havia criticado.

### Barry Boehm e a virada do Modelo Espiral

Quem atacou de frente a rigidez do Cascata foi Barry W. Boehm, em 1986 e depois no artigo definitivo publicado na revista *IEEE Computer* em 1988, apresentando o **Modelo Espiral**[^4]. Boehm percebeu que o maior inimigo de projetos complexos não era a falta de documentação, mas o risco escondido que só aparecia tarde demais.

Em vez de uma linha reta, o Espiral organizava o ciclo de vida em voltas sucessivas. Cada volta passava por quatro quadrantes: definir objetivos e restrições, avaliar alternativas e identificar riscos (usando protótipos quando houvesse incerteza técnica), desenvolver e verificar o próximo nível do produto e planejar a iteração seguinte. Se o maior risco do projeto era desempenho de banco de dados, você não escrevia 300 páginas de especificação de telas antes de validar o banco; você atacava o risco primeiro com um protótipo descartável. Como Roger Pressman e Bruce Maxim sistematizam ao contrapor modelos prescritivos e evolutivos[^13], o SDLC deixava de ser uma sequência rígida para virar um mecanismo de redução progressiva de incerteza.

### Manifesto Ágil, DevOps e o SWEBOK

Nos anos 1990, a web comercial explodiu e o ritmo de mudança dos negócios acelerou de vez. Esperar um ano para colocar software na mão do usuário virou suicídio comercial. Em fevereiro de 2001, dezessete profissionais de software se reuniram em Utah, nos Estados Unidos, e publicaram o **Manifesto Ágil**[^5].

O Manifesto Ágil não dizia para jogar fora o planejamento nem a documentação, embora muita gente tenha usado o discurso ágil como desculpa para programar sem pensar. Ele invertia a prioridade: indivíduos e interações acima de processos e ferramentas; software funcionando acima de documentação abrangente; colaboração com o cliente acima de negociação de contratos; responder a mudanças acima de seguir um plano. Na sequência, o movimento **DevOps** derrubou o muro entre quem escrevia o código e quem operava o servidor em produção, trazendo integração contínua, entrega contínua, infraestrutura como código e observabilidade para dentro do mesmo ciclo.

Ao mesmo tempo, a IEEE Computer Society consolidou o corpo de conhecimento da profissão no **SWEBOK** (*Software Engineering Body of Knowledge*, hoje em sua versão 4.0)[^6], deixando claro que codificação é apenas uma entre mais de uma dezena de áreas de conhecimento da engenharia de software, ao lado de requisitos, arquitetura, design, testes, manutenção, gestão de configuração, qualidade e segurança. Ian Sommerville resume essa mesma realidade em quatro atividades fundamentais presentes em qualquer processo de software: especificação, desenvolvimento, validação e evolução[^14]. Quando um agente de IA acelera apenas a segunda, as outras três cobram a conta em dobro.

```mermaid
flowchart TD
    N68["<b>1968: OTAN (Garmisch)</b><br/>Crise do software; nasce a disciplina"]
    W70["<b>1970: Cascata (Royce)</b><br/>Fases sequenciais; feedback ignorado"]
    S88["<b>1988: Espiral (Boehm)</b><br/>Iterações guiadas por risco"]
    A01["<b>2001: Manifesto Ágil</b><br/>Entregas curtas e adaptação contínua"]
    D10["<b>2010s: DevOps</b><br/>CI/CD e operacao integradas"]
    AI25["<b>2025+: AI-DLC</b><br/>Execução por agentes com aprovações humanas"]

    N68 --> W70 --> S88 --> A01 --> D10 --> AI25
```

Se você olhar essa linha do tempo com calma, vai notar um padrão constante: cada geração de SDLC nasceu para resolver o gargalo dominante da sua época. Em 1970, o hardware era caríssimo e compilar um programa levava horas, então o gargalo era evitar desperdício de máquina. Em 2001, o gargalo era o tempo entre a ideia de negócio e o feedback do usuário real. Em 2010, o gargalo era a distância entre o código pronto na máquina do dev e o deploy estável em produção.

> [!TIP] Engenharia de Software em um desenho maior
> Aqui no blog também mantemos uma outra série dedicada exclusivamente aos fundamentos clássicos de Engenharia de Software, onde trabalhamos esses temas com calma dentro de um desenho maior e estruturado. O recorte desta série de agora é outro: o momento é propício para olhar direto para o que está em voga no dia a dia com agentes de IA e conectar essa bagagem clássica aos fluxos modernos de AI-DLC.

Agora pergunte a si mesmo: qual é o gargalo hoje, na era dos agentes?

## A virada do AI-DLC quando digitar código deixa de ser o gargalo

Durante cinquenta anos, traduzir uma ideia em código-fonte foi a parte mais cara e lenta do ciclo de desenvolvimento. Você passava duas horas desenhando uma solução no quadro branco e duas semanas digitando classes, controladores, migrações de banco e testes unitários. Toda a nossa cultura de gestão de projetos, sprints de duas semanas, estimativas em *story points* e divisão de times foi calibrada em torno dessa fricção física.

Com agentes de código modernos, essa fricção colapsou. Na live do Horizonte Tech, citaram um exemplo cotidiano que ilustra bem a mudança de escala: escrever uma função completa de validação de CPF na mão, cuidando de máscara, dígitos verificadores e casos inválidos, consome facilmente quarenta minutos de um desenvolvedor atento; um agente entrega a mesma lógica, com testes, em vinte segundos. No projeto completo demonstrado ao vivo (um sistema de controle financeiro familiar com autenticação, recorrência, alertas e gráficos), a estimativa manual de um profissional pleno ou sênior ficava entre 32 e 40 horas de trabalho. Depois de aprovar a especificação e a arquitetura, a geração autônoma levou cerca de uma hora e meia.

> [!WARNING] Cuidado com a matemática do relógio
> Essa hora e meia mede apenas o relógio da geração autônoma, não o custo total de engenharia. Você ainda gasta tempo levantando requisitos, revisando cada marco de arquitetura, preparando o ambiente local e depurando quando uma dependência quebra. O ganho líquido do AI-DLC continua real, mas ele não vem de sorte; vem de deslocar o esforço humano para decisões de maior impacto.

Aliás, medir engenharia de software apenas por "homem-hora" de digitação já era uma armadilha bem antes da IA. Fred Brooks desmontou essa ilusão há décadas em *O Mítico Homem-Mês*[^12], e a **Análise de Pontos de Função (APF)** nasceu exatamente para medir tamanho funcional entregue em vez de horas gastas no teclado. A chegada dos agentes de código só escancarou o que os clássicos já sabiam: horas digitando nunca foram sinônimo de software pronto.

Quando o custo de produzir código cai em uma ordem de grandeza, o gargalo não desaparece; ele se desloca inteiro para a montante e para a jusante. O gargalo passa a ser definir exatamente o que precisa ser construído (antes da geração) e verificar se o que foi gerado obedece às regras do domínio, de arquitetura e de segurança (depois da geração).

É aqui que a analogia da construção civil, também trazida na conversa, deixa de ser clichê de faculdade e vira regra prática de sobrevivência. Ninguém começa a levantar uma casa assentando tijolo no terreno para "ver como fica" e depois decide onde vai passar o encanamento do banheiro. Primeiro vem o levantamento de necessidades, depois a planta baixa, o projeto estrutural, o projeto elétrico e o projeto hidráulico. O primeiro tijolo é a última coisa que entra no canteiro. Durante décadas, a computação inverteu essa ordem no ensino e na prática porque digitar código era tão demorado que a gente misturava o ato de projetar com o ato de digitar. Agora que o "assentamento de tijolos" ficou quase instantâneo, pular a planta baixa significa levantar paredes tortas na velocidade da luz.

### O que o AI-DLC muda na estrutura do ciclo

Para responder a essa inversão, a AWS formalizou o conceito de **AI-DLC** (*AI-Driven Development Life Cycle*)[^7] e publicou um conjunto aberto de fluxos de trabalho e regras no repositório `awslabs/aidlc-workflows`[^8]. O ponto mais interessante dessa proposta é que ela não tenta apenas colar um assistente de autocompletar em cima de um processo Scrum antigo. Ela redesenha o ciclo assumindo que agentes de IA são executores centrais, enquanto humanos atuam como arquitetos, revisores e tomadores de decisão em pontos explícitos de aprovação.

O AI-DLC organiza o trabalho em três macrofases claras:

A primeira é a **Inception** (Concepção), onde o foco é absorver contexto, esclarecer ambiguidades, delimitar escopo e transformar uma intenção em artefatos estruturados de requisitos e design. Em vez de o humano escrever um documento gigante sozinho ou jogar um prompt raso, o agente entrevista o humano, propõe alternativas, levanta riscos e só avança quando o plano é aprovado.

Depois vem a **Construction** (Construção): o plano aprovado é quebrado em unidades de trabalho verificáveis. O agente implementa código, contratos, testes unitários, testes de integração e checagens de segurança, sempre ancorado nos artefatos da fase anterior. O humano não fica microgerenciando cada linha digitada, mas valida entregas intermediárias nas etapas de aprovação (*gates*) definidas para o projeto.

Por fim, **Operations** (Operações) cobre empacotamento, deploy, observabilidade, auditoria e evolução contínua. O ciclo não termina quando o código compila; os incidentes e métricas de produção retroalimentam a próxima rodada de concepção.

Três princípios do `awslabs/aidlc-workflows` merecem destaque especial porque evitam que o AI-DLC vire um Cascata disfarçado de novidade:

1. **Roteamento adaptativo por complexidade:** nem toda tarefa precisa passar por quinze documentos formais. Corrigir um bug isolado de formatação pede um fluxo curto; criar um módulo novo de autenticação ou modelar um ledger financeiro exige especificação completa, revisão arquitetural e análise de ameaças. O processo se adapta ao risco da mudança.
2. **Pontos humanos de aprovação (*gates*) explícitos:** a autonomia do agente é delimitada. Ele pode propor requisitos, desenhar o banco e listar tarefas, mas não sai alterando código de produção sem que o engenheiro aprove o marco anterior.
3. **Trilhas de auditoria (*audit trails*):** toda decisão relevante, restrição assumida e plano aprovado fica registrada em texto versionado no repositório. Seis meses depois, quando alguém (humano ou agente) precisar alterar o sistema, não vai precisar adivinhar por que aquela regra estranha existe.

### O choque de realidade na prática

Antes que alguém ache que AI-DLC resolve tudo sozinho, basta rodar uma esteira agêntica em ambiente real para esbarrar em dois freios muito comuns. Primeiro, o agente frequentemente para em uma etapa intermediária aguardando aprovação manual, e o fluxo trava se não houver alguém acompanhando as decisões. Segundo, basta faltar uma dependência no ambiente local ou dar um erro banal de instalação via `npm` para a geração inteira engasgar e exigir intervenção humana. Isso não invalida o método; pelo contrário, prova a tese central desta série. O AI-DLC aumenta o controle e a velocidade de entrega, mas não dispensa ambiente preparado, supervisão ativa e conhecimento técnico para diagnosticar quando a esteira para.

> [!TIP] Mas Dudu, preciso rodar todo esse ritual até num script pequeno de fim de semana?
> Não. É exatamente para isso que existe o roteamento adaptativo. Um utilitário descartável de cem linhas ou uma correção cosmética de CSS não pede entrevista de domínio nem matriz de ameaças; pede bom senso e teste rápido. O fluxo completo entra em cena quando o sistema tem regras de negócio que não podem quebrar, dados que precisam sobreviver a auditorias e código que outra pessoa (ou outro agente) vai manter daqui a seis meses.

## Macrociclo não é disciplina: separando DLC dos DDs

Uma das confusões mais comuns quando a gente começa a estudar esse tema é colocar tudo no mesmo balaio. Alguém pergunta: *"Então agora eu troco TDD por SDD?"* ou *"AI-DLC substitui DDD e BDD?"*.

Não substitui. Essa pergunta mistura duas camadas diferentes da engenharia de software.

Um **DLC** (Cascata, Espiral, Ágil, DevOps, AI-DLC) é o **macrociclo**: ele responde *como o trabalho flui no tempo*, quais fases existem, onde ficam as etapas de aprovação e como o software sai da ideia e chega à operação. Já os **`*DDs`** (DDD, SDD, BDD, CDD, TDD, EDD) são **disciplinas técnicas orientadas a um artefato central**: cada uma responde *o que dirige as decisões* em uma camada específica do sistema.

O melhor jeito de enxergar isso é organizar as seis disciplinas em ordem decrescente de abstração, do negócio puro até a verificação contínua em produção, e ver como todas elas se encaixam dentro das fases do AI-DLC.

```mermaid
flowchart TD
    HARNESS["<b>Camada Transversal:</b> Harness (Antigravity) + Segurança (STRIDE / OWASP / SSDF)"]

    subgraph INCEPTION["AI-DLC Fase 1: Inception"]
        direction LR
        DDD["<b>1. DDD</b><br/>Domínio e invariantes"] --> SDD["<b>2. SDD</b><br/>Spec viva e plano"] --> BDD["<b>3. BDD</b><br/>Cenários Gherkin"]
    end

    subgraph CONSTRUCTION["AI-DLC Fase 2: Construction"]
        direction LR
        CDD["<b>4. CDD</b><br/>Contratos de API"] --> TDD["<b>5. TDD</b><br/>Testes determinísticos"]
    end

    subgraph OPERATIONS["AI-DLC Fase 3: Operations e Evolução"]
        direction LR
        EDD["<b>6. EDD</b><br/>Evals e regressão visual"] --> AUDIT["<b>Auditoria</b><br/>Feedback para novo ciclo"]
    end

    HARNESS -.-> INCEPTION
    INCEPTION --> CONSTRUCTION --> OPERATIONS
```

Olhando o diagrama, a lógica fica cristalina. Em vez de competirem entre si, essas siglas formam um encadeamento. Cada disciplina entrega um artefato concreto que reduz o espaço de ambiguidade para a disciplina seguinte e, por consequência, reduz o espaço de alucinação do agente de IA.

| Disciplina | Foco principal | Artefato vivo | Pergunta que responde | Papel na era dos agentes |
|---|---|---|---|---|
| **DDD** (*Domain-Driven Design*) | Negócio e fronteiras | Glossário, agregados e invariantes | *O que esse problema realmente é?* | Impede o agente de modelar tabelas genéricas que violam regras físicas do negócio |
| **SDD** (*Spec-Driven Development*) | Intenção e arquitetura | `constitution.md`, `spec.md`, `plan.md`, `tasks.md` | *O que vamos construir, com quais restrições e em qual ordem?* | Substitui o prompt solto por uma fonte de verdade versionada e validada por etapas de aprovação |
| **BDD** (*Behavior-Driven Development*) | Comportamento observável | Cenários Gherkin (`Given/When/Then`) | *Como o sistema reage em cada cenário real e de borda?* | Elimina ambiguidade entre negócio, humano e agente antes da implementação |
| **CDD** (*Contract-Driven Development*) | Fronteiras e integração | OpenAPI, JSON Schema, códigos de erro | *Como módulos, front-end e back-end conversam sem quebrar?* | Permite múltiplos agentes trabalharem em paralelo sem colisão de interfaces |
| **TDD** (*Test-Driven Development*) | Correção determinística | Suíte de testes unitários e de integração | *O código gerado realmente respeita cada invariante?* | Serve de corrimão automático contra regressões silenciosas geradas pela IA |
| **EDD** (*Eval-Driven Development*) | Qualidade probabilística e visual | Datasets de eval, rubricas e diffs de screenshots | *A saída continua boa onde um booleano não basta?* | Mede qualidade de recursos com IA, aderência ao Design System e regressão visual |

Vamos passar rapidamente pelo papel de cada uma dessas seis peças antes de mergulhar fundo em cada uma nos próximos posts.

### Por que começamos pelo Domínio (DDD)

Se você pula o domínio e vai direto para a especificação técnica, acaba escrevendo uma especificação muito bem formatada para o sistema errado. O *Domain-Driven Design* nos obriga a extrair a linguagem real de quem opera o problema, separar fronteiras (*Bounded Contexts*) e identificar quais regras são invioláveis. Sem isso, qualquer agente vai sugerir um CRUD padrão com botão de "editar" e "excluir" para um problema que, na vida real, exige histórico imutável.

### Onde entra o SDD e o alerta contra a spec congelada

Com o domínio claro, entra o **Spec-Driven Development**. Em sua análise publicada no site do Martin Fowler[^9], Birgitta Böckeler classifica as ferramentas atuais de SDD (como Kiro, `github/spec-kit` e Tessl) em três níveis de maturidade: *Spec-first* (você escreve a spec antes de codar, mas depois a abandona), *Spec-anchored* (a spec permanece no repositório e evolui junto com o código como documentação viva) e *Spec-as-source* (o humano edita apenas a spec e o código é totalmente regenerado pela IA).

O `github/spec-kit`[^10][^11], projeto open source do próprio GitHub, popularizou um fluxo limpo de artefatos em Markdown (`constitution.md` -> `spec.md` -> `plan.md` -> `tasks.md` -> implementação) que funciona tanto para projetos novos (*greenfield*) quanto para manutenção de código legado (*brownfield*). O cuidado aqui, que vamos explorar em detalhes nos próximos posts, é não cair na armadilha que o próprio Martin Fowler e o Kent Beck alertam: transformar a spec em um documento congelado e burocrático que ninguém atualiza. Em nossa série, vamos trabalhar no modelo *Spec-anchored*: especificação viva, enxuta e sincronizada com o código.

### Comportamento (BDD) e Contratos (CDD) destravando o paralelismo

Especificações em prosa ainda deixam margem para interpretação. Quando traduzimos os fluxos críticos para cenários **BDD** (`Dado / Quando / Então`), o comportamento esperado vira exemplo verificável. Logo abaixo, os **Contratos (CDD)** fecham as fronteiras técnicas com OpenAPI e JSON Schema.

Como colocar vários desenvolvedores ou vários agentes trabalhando em paralelo sem um atropelar o outro? A resposta vem de uma analogia de chão de fábrica: a furação de uma roda de liga leve. Fabricantes completamente diferentes podem produzir pneus, rodas e cubos de eixo em fábricas separadas porque todos obedecem a um contrato geométrico rígido de furação e diâmetro. No software, esse contrato é o schema da API. Com o contrato fechado, um agente pode construir o front-end mobile enquanto outro constrói o back-end, e as peças encaixam na primeira tentativa.

### Testes determinísticos (TDD) e avaliações contínuas (EDD)

Muita gente declarou a morte do **TDD** quando as LLMs começaram a gerar código rápido. Na prática, aconteceu o oposto: TDD ficou mais importante do que nunca. Quando um agente altera quinze arquivos em um minuto, confiar em revisão visual no olho humano é pedir para deixar passar regressão sutil. Uma suíte de testes determinísticos (`Red -> Green -> Refactor`) dá ao próprio agente um sinal binário imediato: passou ou quebrou.

Mas nem tudo na vida cabe em um `assertEqual`. Como você testa se o agente não deixou a interface mobile com "cara genérica de IA", com botões minúsculos impossíveis de apertar com o polegar ou com contraste ruim sob o sol? Ou como você avalia um recurso que usa classificação inteligente para detectar anomalias? É aí que entra o **EDD** (*Eval-Driven Development*), combinando datasets de avaliação, rubricas automatizadas e uma prática que faz toda a diferença em UI: documentar um Design System antes de gerar telas e rodar regressão visual comparando screenshots a cada alteração de código.

## O nosso laboratório: o Ledger de Frota via QR Code

Teoria de engenharia de software sem projeto real vira palestra motivacional. Para que cada um dos próximos posts tenha carne, código, dilemas reais e decisões difíceis, vamos construir e evoluir um único sistema do começo ao fim da série.

Escolhi de propósito um problema enxuto, físico e baseado em uma dor muito comum em organizações que mantêm veículos próprios para uso compartilhado de servidores e colaboradores em viagens de serviço. Se você já trabalhou em uma instituição com frota compartilhada, já deve conhecer a cena: dentro do porta-luvas de cada carro existe uma prancheta com uma folha de papel. A regra diz que quem pega o carro deve anotar data, hora, origem, destino, quilometragem do hodômetro na saída e na chegada, além de eventuais abastecimentos.

Na prática, o que acontece? A folha amassa, a caneta some, alguém esquece de anotar durante a semana e, na sexta-feira, reimprime uma folha limpa para preencher tudo de memória. Os números nem sempre batem com a realidade, o hodômetro "anda para trás" entre uma viagem e outra, e quando chega a fatura do cartão corporativo de combustível no fim do mês, ninguém consegue cruzar com confiança quem abasteceu quantos litros e em qual veículo.

O nosso projeto piloto, batizado de **Ledger de Frota via QR Code**, existe para substituir essa prancheta de papel por uma aplicação web *mobile-first* (PWA, sem exigir instalação em loja de aplicativos), com um escopo deliberadamente fechado:

- **Acesso físico via QR Code no painel:** cada veículo tem um QR Code fixo colado no interior. O condutor aponta a câmera do celular, cai direto no perfil daquele carro e se autentica com seu próprio usuário **LDAP** corporativo, garantindo autoria real de cada lançamento (no ambiente de desenvolvimento da série, vamos encapsular o LDAP atrás de uma interface testável).
- **Modelo de ledger *append-only* (somente inserção):** ninguém edita nem apaga o passado. O sistema registra eventos imutáveis cobrindo três grandes frentes do veículo: **movimentações de viagem** (saída e chegada, com origem, destino, data/hora e hodômetro), **despesas de estrada** (como abastecimentos com litros, hodômetro e valor pago, guardados estritamente como evidência para auditoria futura contra o cartão corporativo, sem tentar ser um ERP contábil) e **retificações e alertas** (se o condutor digitou um dígito errado no hodômetro, a gestão lança um evento retificador vinculado ao registro original, encerrando de vez a era da "folha reimpressa").
- **GPS do celular como telemetria e evidência antifraude:** no instante de cada registro, o navegador solicita a localização aproximada do aparelho (`latitude`, `longitude` e `accuracy`) via *Geolocation API*. Em vez de rastreamento contínuo, trata-se de uma fotografia geográfica do momento do lançamento, útil para auditoria posterior e para sinalizar anomalias óbvias, como alguém registrando a saída de um veículo direto da sala de casa.
- **Extrato imutável do veículo:** consulta rápida do histórico cronológico do carro, mostrando a cadeia de hodômetros, viagens abertas ou encerradas e abastecimentos.

Tão importante quanto definir o que entra é cravar o que fica fora de escopo. Não vamos construir rastreamento GPS contínuo em tempo real, nem integração com hardware OBD-II, nem roteirização estilo Waze, nem módulo financeiro/fiscal com emissão de notas, multas ou gestão de oficina. Escopo fechado é o que impede um tutorial de virar um monstro inacabado.

### Onde o óbvio precisa ser dito nesse projeto

Mesmo sendo um sistema enxuto, o Ledger de Frota é um terreno de testes honesto para medir o limite do desenvolvimento vislumbrado. A primeira armadilha está no próprio navegador: a *Geolocation API* exige contexto seguro (HTTPS) e permissão explícita. Pior ainda, carros ficam estacionados em garagens cobertas e subsolos onde o sinal de GPS demora a travar ou chega com precisão de 500 metros. Se o sistema travar o lançamento quando o GPS falhar, o motorista abandona o app e volta para o papel.

> [!IMPORTANT] Regra de ouro para sensores em campo
> Em aplicações móveis que dependem de GPS, a falha de sinal em garagens cobertas ou subsolos não é exceção; é rotina. Nunca bloqueie o registro operacional da viagem por falha de GPS: aceite o lançamento e grave explicitamente o estado degradado ou ausente do sinal para a trilha de auditoria.

A ergonomia de campo também impõe restrições que nenhum prompt genérico lembra. Quem usa o app está dentro do carro ou na bomba do posto, muitas vezes segurando a chave ou o cupom fiscal com a outra mão, sob sol forte. Sem alvos de toque generosos (mínimo de 44 por 44 pixels), alto contraste e fluxo curto, a interface falha no primeiro uso. Some a isso o sinal 4G intermitente de postos de estrada: o app precisa preservar o formulário preenchido em quedas de conexão e usar chaves de idempotência no reenvio, para que uma nova tentativa não duplique um abastecimento no ledger.

Por baixo da interface, existem invariantes físicas que o código jamais pode violar: o hodômetro de um carro nunca regride, um mesmo veículo não pode ter duas viagens abertas ao mesmo tempo e um abastecimento nunca pode registrar litros ou valor menores ou iguais a zero.

Cada uma dessas restrições vai ganhar forma concreta nos próximos posts, saindo do papel e virando artefatos verificáveis em cada camada da engenharia.

## Do conceito para a prática

Olhar para quase sessenta anos de engenharia de software deixa uma lição bem menos glamourosa do que as demonstrações de três minutos nas redes sociais: ferramentas novas aceleram a escrita, mas nunca substituem a clareza de intenção. Do relatório da OTAN em 1968 até o AI-DLC, o padrão se repete. Quando o gargalo muda de lugar, quem sobrevive não é quem digita mais rápido, e sim quem sabe definir fronteiras, validar premissas e manter o sistema auditável quando a realidade cobra a fatura.

Com o mapa histórico e conceitual na mesa, encerramos a parte de contexto. Nos próximos posts, saímos da teoria para construir o Ledger de Frota via QR Code passo a passo, começando pelo único lugar onde um sistema sério deveria começar: modelando o domínio do problema antes de tocar em qualquer framework ou linha de código.

## Referências

[^1]: **IA Agêntica na prática: criando um projeto do zero com o Spec Builder do Kiro Crew** {*Canal Horizonte Tech (YouTube)*} ([Link](https://www.youtube.com/watch?v=F4xOc-zCWDo))
[^2]: **Software Engineering: Report on a Conference Sponsored by the NATO Science Committee (Garmisch, 1968)** {*Peter Naur e Brian Randell (eds.)*} ([Link](http://homepages.cs.ncl.ac.uk/brian.randell/NATO/nato1968.PDF))
[^3]: **Managing the Development of Large Software Systems (1970)** {*Winston W. Royce, Proceedings of IEEE WESCON*} ([Link](https://www.praxisframework.org/files/royce1970.pdf))
[^4]: **A Spiral Model of Software Development and Enhancement (1988)** {*Barry W. Boehm, IEEE Computer, vol. 21, no. 5*} ([Link](https://doi.org/10.1109/2.59))
[^5]: **Manifesto for Agile Software Development (2001)** {*Kent Beck et al.*} ([Link](https://agilemanifesto.org/))
[^6]: **Guide to the Software Engineering Body of Knowledge (SWEBOK) v4.0** {*IEEE Computer Society*} ([Link](https://www.computer.org/education/bodies-of-knowledge/software-engineering))
[^7]: **AI-Driven Development Life Cycle: Reimagining Software Engineering** {*AWS DevOps & Developer Productivity Blog*} ([Link](https://aws.amazon.com/blogs/devops/ai-driven-development-life-cycle/))
[^8]: **AI-DLC Workflows: Adaptive AI-Driven Development Life Cycle** {*AWS Labs (GitHub)*} ([Link](https://github.com/awslabs/aidlc-workflows))
[^9]: **Understanding Spec-Driven-Development: Kiro, spec-kit, and Tessl** {*Birgitta Böckeler, martinfowler.com*} ([Link](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html))
[^10]: **GitHub Spec Kit: Toolkit for Spec-Driven Development** {*GitHub (Repositório Oficial)*} ([Link](https://github.com/github/spec-kit))
[^11]: **Spec-driven development with AI: Get started with a new open source toolkit** {*The GitHub Blog*} ([Link](https://github.blog/ai-and-ml/generative-ai/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/))
[^12]: **O Mítico Homem-Mês: Ensaios Sobre Engenharia de Software** {*Frederick P. Brooks Jr. (Alta Books)*} ([Link](https://www.amazon.com.br/m%C3%ADtico-homem-m%C3%AAs-ensaios-engenharia-software/dp/8550802530))
[^13]: **Software Engineering: A Practitioner's Approach** {*Roger S. Pressman e Bruce R. Maxim, McGraw-Hill*} ([Link](https://www.mheducation.com/highered/product/software-engineering-practitioner-s-approach-pressman-maxim/M9781259872976.html))
[^14]: **Software Engineering (10th Edition)** {*Ian Sommerville, Pearson*} ([Link](https://software-engineering-book.com/))
