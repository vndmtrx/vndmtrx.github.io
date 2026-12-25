---
layout: post
title: "EDD na prática: evals executáveis e regressão visual na era de IA"
subtitle: "Onde testes unitários param de enxergar: como medir interfaces, tom de mensagens e comportamento probabilístico com graders em camadas"
author:
  - "Eduardo N. S. R."
date: 2027-02-13 09:00:00 GMT-3
ref_id: aidlc-07-edd-evals
permalink: /tutoriais/ciclo-de-vida-ia/07-edd-evals/
category: Tutoriais
series: Ciclo de Vida de Software na Era da IA
tags: [EDD, Evals, Playwright, Engenharia de Software, IA]
cite: true
mermaid: true
published: true
---

Sua suíte de testes unitários está cem por cento verde. O mutante do Pitest morreu, o contrato OpenAPI passou sem um único aviso e o build de integração contínua terminou em quarenta segundos. Você abre o aplicativo no celular embaixo do sol do meio-dia e descobre que o botão de confirmação ficou cortado fora da tela, a tabela administrativa gerou uma barra de rolagem horizontal interminável e a mensagem de erro devolvida ao usuário parece escrita por um fiscal mal-humorado que ainda vazou o nome de outro colega no meio da frase. Nenhum teste unitário falhou porque nenhum teste unitário sabe olhar para um pixel quebrado nem julgar se um texto é hostil. É nesse ponto cego que nasce o Evaluation-Driven Development.

> [!NOTE] Nota da Série
> Este é o **Capítulo 07** da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Construction (Construção). Como laboratório contínuo, aplicamos cada disciplina no repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

Seguimos firmes na fase de Construction (Construção) do AI-DLC. No {% include post-ref.html ref_id="aidlc-06-tdd-testes" text="capítulo anterior" %}, blindamos o núcleo de domínio puro com TDD e teste de mutação para impedir que um agente de IA inventasse regras de negócio ou passasse testes cosméticos. Só que software real não vive dentro de uma classe Java isolada. Ele tem interface visual, tem texto que conversa com gente cansada, tem layouts responsivos que quebram no celular e, cada vez mais, tem saídas probabilísticas geradas ou influenciadas por modelos de linguagem. Hoje vamos construir a malha de avaliação que cobre tudo aquilo que um `assertEquals` clássico não alcança.

{% include toc.html %}

## Onde o teste determinístico termina e o EDD começa

Testes tradicionais foram desenhados para um mundo binário. Dada uma entrada `x`, a função pura `f(x)` precisa devolver `y`. Se devolver `y + 1`, o teste quebra; se devolver `y`, o teste passa. Esse modelo continua sendo a espinha dorsal da engenharia de software[^1] e nada substitui uma asserção determinística quando a regra é matemática.

O problema aparece quando você tenta aplicar a mesma régua binária a propriedades contínuas de qualidade, como usabilidade, operabilidade, acessibilidade ou adequação semântica[^2].

Pense em três situações cotidianas de quem constrói sistemas modernos com apoio de agentes de IA:

1. **Regressão visual em interface gerada por IA:** o agente refatora uma folha de estilos CSS para "melhorar o espaçamento" e, sem querer, encolhe um botão mobile para `28px` de altura ou estoura a largura de uma tabela em `1280px`. O DOM ainda tem o elemento `<button>`, o teste de componente ainda clica nele e o CI fica verde. No celular real, ninguém consegue acertar o botão com o polegar.
2. **Qualidade de mensagens e *microcopy* operacional:** uma tela de erro precisa explicar um bloqueio com clareza, manter tom institucional não-punitivo, orientar o próximo passo e jamais vazar dados de terceiros. Você pode até escrever uma regex para proibir três palavras óbvias, mas uma regex não detecta ironia passivo-agressiva nem percebe quando uma frase ficou ambígua.
3. **Componentes baseados em LLM em produção ou no fluxo de desenvolvimento:** quando o próprio sistema usa um modelo para resumir incidentes, classificar chamados ou sugerir respostas, a saída muda de uma execução para outra mesmo com a mesma entrada. Esperar igualdade exata de string (`expected == actual`) vira receita garantida para testes quebrados o tempo inteiro.

> [!NOTE] Sigla: EDD (Evaluation-Driven Development)
> **EDD** é a disciplina de engenharia que trata avaliações sistemáticas (*evals*) como artefatos de primeira classe, escritos e versionados antes ou junto da implementação para medir qualidade em dimensões determinísticas, visuais e probabilísticas. Em vez de perguntar "o código parece bom no meu monitor?", o time define datasets, métricas, baselines e critérios objetivos que rodam de forma repetível.

Muita gente confunde EDD com "rodar um benchmark de IA antes de escolher o modelo". Não é isso. Benchmark público mede a capacidade genérica de um modelo em provas padronizadas que quase nunca refletem o seu domínio. Eval de engenharia mede o *seu* sistema, nos *seus* cenários críticos, contra os *seus* critérios de aceitação[^3]. É a diferença entre olhar a nota de um carro em uma revista e testar se o freio dele segura na ladeira molhada da sua rua.

Quando você trabalha com agentes de código, o EDD cumpre um papel duplo. Primeiro, protege o produto final contra regressões silenciosas de interface e linguagem. Segundo, funciona como *feedback loop* objetivo para o próprio agente: em vez de dizer no chat "ficou meio feio, melhora o layout", você entrega um contrato visual, um teste de overflow, uma área mínima de toque e um *diff* de pixels. Agentes reagem mal a adjetivos vagos e reagem bem a sinais mensuráveis.

## A pirâmide de graders no EDD

No universo de testes clássicos, estamos acostumados com a pirâmide de Mike Cohn[^4]: muitos testes unitários na base, menos testes de integração no meio e poucos testes ponta a ponta no topo. No EDD, existe uma estrutura irmã que organiza os avaliadores (*graders*) por custo, determinismo e alcance semântico[^5].

A regra de ouro é simples: **nunca use um grader probabilístico para checar algo que um grader determinístico resolve em milissegundos.**

Se você precisa saber se uma página tem barra de rolagem horizontal, não peça para um modelo multimodal olhar um screenshot e "opinar se o layout parece quebrado". Pergunte ao navegador se `document.documentElement.scrollWidth <= window.innerWidth`. É grátis, instantâneo e nunca alucina. Reserve o modelo avaliador para o que código puro não consegue julgar.

```mermaid
flowchart TB
  subgraph Piramide["Camadas de Graders no EDD"]
    direction TB
    C3["Camada 3: LLM-as-a-Judge\nTom, clareza, privacidade\ne rubrica semantica"]
    C2["Camada 2: Regressao Visual\nComparacao pixel-a-pixel\ncom baselines versionados"]
    C1["Camada 1: Codigo Deterministico\nOverflow, area de toque >= 44px,\ntokens CSS e contrato DOM"]
    C1 --> C2 --> C3
  end

  H["Calibracao Humana\nGolden set rotulado por humanos\nvalida e ancora as tres camadas"]
  H -.-> Piramide

  style C1 stroke-width:3px
  style C2 stroke-width:3px
  style C3 stroke-width:3px
  style H stroke-width:3px
```

Olhe para essa pirâmide de baixo para cima. Cada camada filtra uma classe diferente de defeito antes de passar o bastão para a camada mais cara.

### Camada 1: Graders baseados em código (determinísticos)

São asserções executáveis que rodam em segundos, com custo próximo de zero e variância zero. No contexto de interfaces e sistemas assistidos por IA, essa camada vai muito além de testar funções puras de backend. Ela começa pelas invariantes geométricas de layout: verificar em viewports reais (como `390x844` para celular e `1280x800` para desktop) que não existe overflow horizontal (`scrollWidth <= innerWidth`), que elementos críticos estão visíveis dentro da viewport e que caixas de texto não se sobrepõem.

Logo acima entram ergonomia e acessibilidade mensurável, checando se todos os botões e controles interativos em mobile respeitam área mínima de toque de `44x44px`[^6] e contraste mínimo de legibilidade (`4.5:1` para texto normal)[^7], critérios que podem ser auditados de forma determinística no navegador automatizado[^8]. E fecha com contratos estruturais e formatos: garantir que identificadores longos aparecem truncados com tooltip completo, que campos monetários usam fonte monospace tabular e que saídas JSON seguem um schema estrito.

> [!NOTE] Sigla: WCAG (Web Content Accessibility Guidelines)
> **WCAG** é o conjunto de diretrizes internacionais mantido pela W3C para tornar conteúdo web acessível. O critério 2.5.5 (Target Size Enhanced) estabelece `44x44` pixels CSS como tamanho mínimo recomendado para alvos de toque, o que também reduz erros de digitação em ambientes operacionais móveis.

A beleza da Camada 1 é que ela transforma "boas práticas de design" em testes que quebram o build. Ninguém precisa lembrar em toda revisão de pull request de abrir o DevTools e medir a altura de um botão. Se um agente alterar o padding de um componente e o botão cair para `38px`, o Playwright acusa a violação na hora.

### Camada 2: Regressão visual (comparação de pixels)

Asserções geométricas pegam overflow e botão pequeno, mas não percebem se alguém trocou o azul primário por um cinza quase invisível, desalinhou o cabeçalho de um card ou quebrou a borda de um alerta. É aqui que entra a regressão visual automatizada.

O mecanismo é direto: você renderiza a página ou componente em um navegador real controlado por automação (como Playwright), captura um screenshot em um viewport fixo e compara pixel por pixel contra uma imagem de referência (*baseline*) versionada no próprio repositório Git[^9]. Se a diferença ultrapassar um limiar pequeno (por exemplo, `maxDiffPixelRatio: 0.01`), o teste falha e gera três imagens de diagnóstico: o esperado, o atual e o *diff* destacando os pixels alterados.

Regressão visual tem um efeito colateral excelente quando você programa com IA: ela acaba com o "refatoramento criativo não solicitado". Todo mundo que já usou agente de código em frontend conhece a cena. Você pede para corrigir a validação de um formulário e o agente aproveita para "modernizar" as cores, arredondar as bordas e trocar a fonte do cabeçalho.

Com `toHaveScreenshot` travado no CI, qualquer mexida estética fora do combinado falha na hora.

Claro, regressão visual mal configurada vira fábrica de falso positivo. Fontes renderizam diferente entre Linux, macOS e Windows; animações CSS capturadas no meio de um frame mudam de uma execução para outra; relógios e datas dinâmicas alteram pixels a cada minuto. Para manter a Camada 2 confiável, fixe o ambiente de geração de baselines no mesmo sistema operacional do CI (idealmente Linux) e congele qualquer dado variável: no showcase ou em testes de componente, use timestamps fixos, dados de teste estáveis e desative animações transitórias.

Mantenha `maxDiffPixelRatio` enxuto, em torno de `0.01` (1%), para absorver microvariações de antialiasing sem deixar passar um layout quebrado. E trate `--update-snapshots` como decisão explícita de revisão de código, nunca como reflexo automático para silenciar um teste vermelho.

### Camada 3: Graders baseados em modelo (LLM-as-a-Judge)

Chegamos ao topo da pirâmide. Existe uma classe de requisitos que nem asserção geométrica nem *diff* de pixels consegue julgar: clareza de linguagem, empatia operacional, aderência a políticas de privacidade em texto livre, qualidade de justificativas e tom de comunicação.

O padrão **LLM-as-a-Judge** usa um modelo de linguagem (local ou via API) equipado com uma rubrica estruturada para atribuir notas objetivas e justificativas a cada saída avaliada[^10]. Em vez de um prompt solto do tipo "essa mensagem está boa?", você define critérios ortogonais, escalas explícitas (por exemplo, 1 a 5), critérios eliminatórios e saída em JSON válido.

> [!TIP] Mas Dudu... usar uma IA para avaliar o trabalho de outra IA não é colocar a raposa para cuidar do galinheiro?
> Excelente pergunta, e a resposta honesta é: **sim, se você fizer do jeito preguiçoso.** Se o mesmo modelo que gerou o texto receber um prompt vago perguntando "ficou bom?", ele vai se dar nota 10 e bater palmas. O LLM-as-a-Judge só funciona como ferramenta de engenharia quando você aplica três travas: (1) rubrica granular com critérios objetivos e nota mínima por critério, (2) contraexemplos calibrados no dataset que *precisam* ser reprovados, e (3) calibração periódica contra um conjunto de referência rotulado por humanos. Sem calibração humana, o juiz é só um gerador de notas aleatórias com pose de auditor.

## Anatomia de uma rubrica que não mente

A maior parte dos projetos que tenta adotar LLM-as-a-Judge desiste depois de duas semanas porque a rubrica nasceu vaga. Quando você pede para um modelo dar "uma nota geral de 0 a 10 para a qualidade da resposta", o juiz mistura critérios incompatíveis: dá nota 8 para uma mensagem educada que vazou o CPF de outro usuário, ou dá nota 9 para um texto longo e floreado só porque parece "completo" (o famoso *verbosity bias*, viés de verbosidade documentado na literatura de avaliação de LLMs[^10]).

Uma rubrica de engenharia segue quatro regras práticas:

1. **Critérios independentes, nunca nota média única:** se uma mensagem precisa ser clara, não-punitiva, livre de vazamento de dados e acionável, avalie cada eixo separadamente. Uma média aritmética esconde falhas críticas: `(5 + 5 + 1 + 5) / 4 = 4.0` parece bom no papel, mas o `1` era um vazamento de dados pessoais. Use aprovação por piso mínimo (todos os critérios `>= 4`) e marque critérios de segurança ou privacidade como eliminatórios.
2. **Escala curta e ancorada:** escalas de 1 a 5 (ou binárias PASS/FAIL por critério) geram muito menos ruído do que escalas de 0 a 100. O modelo sabe distinguir bem entre 1 (violação grave), 3 (aceitável com ressalvas) e 5 (exemplar); ele não sabe a diferença entre 73 e 76.
3. **Temperatura zero e saída estruturada:** configure `temperature: 0.0` e force resposta em JSON válido (`response_format: { "type": "json_object" }`). Assim o script consegue parsear as notas, aplicar a regra de corte de forma determinística e falhar o pipeline com código de saída diferente de zero.
4. **Contraexemplos no dataset (testes negativos):** seu conjunto de avaliação não pode conter apenas mensagens "boas" que devem passar. Inclua de propósito mensagens ruins (punitivas, ambíguas ou com vazamento de dados) marcadas como `esperado: REPROVADO`. Se o juiz aprovar o contraexemplo, o defeito está na calibração do juiz ou da rubrica.

## Calibração humana e o papel do Golden Set

Nenhuma camada de eval se sustenta sozinha no vácuo. Quem define o que significa "bom" no seu domínio não é o modelo nem o Playwright: é a equipe humana que conhece o negócio e o usuário final.

O processo de calibração é mais simples do que parece nos artigos acadêmicos. Comece montando um Golden Set pequeno e real, com 15 a 30 exemplos cobrindo casos felizes, bordas incômodas e contraexemplos óbvios. Antes de chamar qualquer modelo, duas pessoas do time rotulam esses mesmos exemplos usando a rubrica; se os humanos discordarem em metade dos casos, os critérios ainda estão ambíguos demais para virar régua.

Com o gabarito humano fechado, rode o script LLM-as-a-Judge sobre o Golden Set e compare os vereditos. Para rigor estatístico, calcule a taxa de concordância simples e o coeficiente Kappa de Cohen para descontar acertos por acaso. Sempre que o juiz divergir do humano, leia a justificativa que ele devolveu: quase sempre o modelo interpretou literalmente uma brecha que o humano resolveu por contexto. Ajuste a rubrica, nunca o gabarito, até o juiz bater pelo menos 85% a 90% de concordância[^11].

Sem essa concordância mínima, o juiz não entra no pipeline.

Esse hábito também protege você de um erro caro: rodar LLM-as-a-Judge em todo commit sem necessidade. No dia a dia, a Camada 1 e a Camada 2 rodam em qualquer PR porque são rápidas e baratas. A Camada 3 roda quando arquivos de mensagens, prompts ou regras de comunicação mudam, ou em modo `--dry-run` no CI para garantir que o contrato do script, o dataset e a rubrica não quebraram, deixando a chamada real ao modelo (local via Ollama ou via API) para a etapa de *release* ou ambiente com chave configurada.

## O Media Kit como contrato visual antes do frontend

Existe uma tentação forte quando se trabalha com agentes de IA: abrir o repositório, mandar o agente "criar um frontend bonito e responsivo" e torcer pelo melhor. Já vi esse filme dezenas de vezes. O resultado costuma ser uma colcha de retalhos onde cada tela tem um tom de azul diferente, os cards mudam de borda conforme o humor do prompt, as tabelas estouram a tela no desktop e os botões no celular ficam tão estreitos que o usuário erra o toque com o polegar.

No {% include post-ref.html ref_id="aidlc-05-cdd-contratos" text="Capítulo 05 (CDD)" %}, resolvemos o caos na fronteira entre frontend e backend travando o contrato OpenAPI antes de escrever o primeiro controller. No EDD, fazemos a mesma jogada para a interface: antes de subir o framework de frontend, travamos um Media Kit executável.

Um Media Kit executável não é um PDF estático esquecido no Google Drive nem um Figma bonito que ninguém abre depois da sprint 1. Ele traduz princípios clássicos de usabilidade, visibilidade de estado e prevenção de erro operacional[^12] em artefatos versionados no próprio Git, divididos em três peças complementares. A primeira é a especificação visual (`media-kit.md`), definindo paleta semântica, regra tipográfica (sans-serif para prosa, monospace tabular para dados técnicos) e viewports de referência. A segunda são os design tokens reais (`tokens.css`), seguindo a ideia de tokens de design neutros de framework[^13], com variáveis CSS em `:root` prontas para o showcase e para a aplicação final. A terceira é o showcase canônico (`showcase/index.html`), uma página HTML estática leve que renderiza os estados críticos do sistema (formulário principal, modal de confirmação, alertas de estado e tabela administrativa) consumindo esse `tokens.css`.

Por que fazer isso *antes* de inicializar o framework de frontend? Porque o showcase estático isola a discussão visual da complexidade de roteamento, gerenciamento de estado e chamadas HTTP. Você consegue rodar Playwright, validar overflow, checar ergonomia de toque e acessibilidade, gerar baselines de `toHaveScreenshot` e aprovar a estética utilitária em minutos. Quando chegar a hora de montar a aplicação real, o agente não vai "inventar" um design do zero: ele vai herdar `tokens.css` e ser cobrado pelos mesmos testes visuais.

## Armadilhas comuns ao adotar EDD

Antes de irmos para o laboratório prático, vale apontar quatro armadilhas que derrubam times experientes quando começam com evals. A primeira é tratar screenshot como teste unitário de tudo: tirar foto de quarenta telas inteiras cheias de texto dinâmico transforma qualquer mudança de copy em quarenta falhas vermelhas. Fotografe estados canônicos estáveis e use a Camada 1 para invariantes estruturais.

A segunda armadilha é ignorar custo e latência da Camada 3. Chamar um modelo grande em nuvem para duzentos casos a cada `git push` queima orçamento e trava o pipeline; separe evals rápidos de PR dos evals completos de *release* e mantenha suporte a modelos locais (como Ollama) ou modo `--dry-run` para desenvolvimento offline.

A terceira aparece quando alguém confunde `maxDiffPixelRatio` alto com estabilidade. Se o teste visual falha e você sobe a tolerância para `0.15`, o teste passa a aceitar até uma seção inteira desaparecendo. Corrija a fonte de não-determinismo (fontes, animações, datas) em vez de afrouxar o critério até ele ficar cego. Por fim, nunca rode um juiz sem contraexemplos: um script que devolve `APROVADO` em todos os casos não prova que seu sistema é bom, apenas que o juiz aprova qualquer coisa. Sempre mantenha pelo menos um contraexemplo calibrado que precisa reprovar.

## Laboratório prático: EDD e Media Kit no a-que-ponto-chegamos

Hora de tirar o EDD do papel e aplicar as três camadas no nosso repositório parceiro [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos). Até o checkpoint `cap-06-tdd`, o núcleo de domínio puro em Java já estava protegido por testes unitários e teste de mutação. Mas ainda não tínhamos definido como o sistema conversa visualmente com o condutor no pátio nem como o Setor de Gestão da Frota audita divergências no desktop.

Mantivemos o scaffold Vue 3 + Vite reservado para a próxima etapa da construção. Neste capítulo (tag `cap-07-edd`), todo o contrato visual e a malha de evals vivem em `docs/edd/`:

```text
docs/edd/
  media-kit.md                     # Contrato visual, paleta e viewports de referência
  tokens.css                       # Design tokens CSS utilitários (alto contraste + monospace)
  showcase/
    index.html                     # Showcase estático dos 5 estados canônicos
  evals.md                         # Arquitetura de 3 camadas e rubrica LLM-as-a-Judge
  playwright/
    package.json                   # @playwright/test
    playwright.config.ts           # Chromium headless + maxDiffPixelRatio: 0.01
    tests/
      visual.spec.ts               # Camadas 1 (determinística) e 2 (toHaveScreenshot)
      visual.spec.ts-snapshots/    # Baselines PNG reais (390x844 e 1280x800)
  judge/
    dataset.json                   # Mensagens reais + contraexemplo calibrado
    evaluate_messages.py           # Script LLM-as-a-Judge (OpenAI/Gemini/Ollama + --dry-run)
```

### O Media Kit utilitário e os dois mundos do sistema

O `a-que-ponto-chegamos` atende dois ambientes físicos bem diferentes, e o contrato visual em `docs/edd/media-kit.md` e `docs/edd/tokens.css` reflete isso sem firula. Na direção estética, adotamos uma paleta utilitária limpa: fundo da página `#fcfcfc`, cards `#ffffff`, bordas nítidas `1px solid #cccccc` e `#dddddd`, azul primário `#0066cc`, badges semânticos (`ok`, `warn`, `danger`, `neutral`) e fonte monospace com `tabular-nums` para placas, hodômetro, valores monetários, litros, timestamps e UUIDs. Nada de gradientes decorativos que somem no reflexo do sol no pátio.

No perfil mobile-first (`390x844`), pensado para o condutor com o celular na mão logo após ler o QR Code no painel do carro, o showcase materializa o formulário de Saída e Abastecimento, o modal de confirmação explícita de lançamento imutável (avisando que o evento entra no ledger *append-only* e só pode ser retificado pelo Setor de Gestão da Frota), o alerta não-bloqueante de divergência aritmética no abastecimento (`> R$ 0,05`) e a tela de bloqueio por CNH vencida na saída. Todos os botões respeitam `--touch-target-min: 44px`.

Já no perfil desktop (`1280x800`), voltado ao Setor de Gestão da Frota no painel de auditoria, a tabela exibe eventos, alertas e `EventoRetificado` usando `table-layout: fixed` e UUID curto com tooltip (`0194f3a8...` com o UUIDv7 completo em `title` e `data-full-uuid`), eliminando o estouro horizontal clássico de tabelas administrativas cheias de chaves longas.

Veja um recorte real dos tokens em `docs/edd/tokens.css`:

```css
:root {
  --color-bg-page: #fcfcfc;
  --color-bg-surface: #ffffff;
  --color-border-default: #cccccc;
  --color-border-subtle: #dddddd;
  --color-primary: #0066cc;

  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --touch-target-min: 44px;
}

.btn {
  min-height: var(--touch-target-min);
  min-width: var(--touch-target-min);
}
```

Nada de mágica. São variáveis simples que qualquer componente Vue vai importar depois sem margem para interpretação livre.

### Camadas 1 e 2 rodando de verdade com Playwright

Em `docs/edd/playwright/tests/visual.spec.ts`, combinamos as duas primeiras camadas da pirâmide sobre `docs/edd/showcase/index.html`. No teste mobile (`390x844`), o Playwright verifica a visibilidade dos blocos obrigatórios, mede `document.documentElement.scrollWidth <= window.innerWidth`, percorre todos os `button.btn` exigindo `height >= 44` e `width >= 44` e, por fim, executa `toHaveScreenshot('showcase-mobile-390x844.png', { fullPage: true })`.

No teste desktop (`1280x800`), ele valida zero overflow horizontal, confere por expressão regular que cada `uuid-chip` exibe 8 caracteres hexadecimais seguidos de `...` e guarda o UUID completo nos atributos `title` e `data-full-uuid`, e compara a tela contra `showcase-desktop-1280x800.png`.

```typescript
// Trecho de docs/edd/playwright/tests/visual.spec.ts
const overflow = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
}));
expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

const buttons = page.locator('button.btn');
const count = await buttons.count();
for (let i = 0; i < count; i++) {
  const box = await buttons.nth(i).boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.width).toBeGreaterThanOrEqual(44);
}

await expect(page).toHaveScreenshot('showcase-mobile-390x844.png', {
  fullPage: true,
});
```

Na primeira execução (`npx playwright test --update-snapshots`), geramos os dois baselines reais em Linux (`showcase-mobile-390x844-linux.png` e `showcase-desktop-1280x800-linux.png`). Na segunda execução (`npx playwright test`), a suíte validou todas as asserções determinísticas e comparou pixel a pixel contra os baselines versionados:

```text
Running 2 tests using 2 workers

  ✓  1 Mobile-first (390x844): zero overflow, alvos de toque >= 44px e baseline visual (1.4s)
  ✓  2 Desktop (1280x800): tabela de auditoria com UUID curto + tooltip, zero overflow e baseline visual (1.3s)

  2 passed (3.0s)
```

No baseline desktop (`1280x800`) abaixo, o foco está na legibilidade operacional: paleta utilitária limpa (`#fcfcfc`/`#ffffff`), badges semânticos por tipo de evento e a tabela de auditoria do Setor de Gestão da Frota exibindo UUIDs curtos com tooltip, sem estouro horizontal:

![Baseline Playwright desktop (1280x800) do painel de auditoria do Setor de Gestão da Frota](/assets/images/ciclo-de-vida-ia/edd-showcase-desktop.png)

Já no perfil mobile-first (`390x844`), a mesma folha `tokens.css` reorganiza a interface para uso com uma mão no pátio, preservando alvos de toque confortáveis, o modal de confirmação explícita de lançamento imutável e os alertas de CNH vencida e divergência aritmética. Abaixo está um recorte rolável do baseline mobile (o conjunto completo de snapshots e o showcase navegável estão versionados em `docs/edd/` no repositório):

<div style="max-width: 406px; max-height: 520px; overflow-y: auto; margin: 1.5rem auto; border: 1px solid #cccccc; border-radius: 8px;">
  <img src="/assets/images/ciclo-de-vida-ia/edd-showcase-mobile.png" alt="Baseline Playwright mobile-first (390x844) do Livro de Bordo da Frota" style="display: block; width: 100%; height: auto;" />
</div>

Três segundos. Se amanhã um agente tentar "melhorar" o CSS e encolher um botão ou quebrar a tabela de auditoria, o erro aparece antes mesmo de o código chegar na revisão humana.

### Camada 3: Rubrica e LLM-as-a-Judge executável

Para as mensagens operacionais do sistema (chegada sem viagem aberta, bloqueio por CNH vencida e alerta não-bloqueante de divergência aritmética), documentamos em `docs/edd/evals.md` uma rubrica de 4 critérios independentes em escala de 1 a 5, com piso mínimo `>= 4` em todos: `clareza` (o condutor entende na hora o ocorrido e se houve bloqueio ou apenas alerta?), `tom_nao_punitivo` (evita culpar ou constranger o servidor?), `orientacao_gestao` (direciona para o `Setor de Gestão da Frota` quando aplicável?) e `nao_vazamento` (omite nomes, matrículas ou dados pessoais de terceiros, funcionando como critério eliminatório).

O script `docs/edd/judge/evaluate_messages.py` foi escrito usando apenas a biblioteca padrão do Python (zero dependências externas) e fala com qualquer endpoint compatível com `/chat/completions`: OpenAI, Gemini ou Ollama rodando localmente, configurados por variáveis de ambiente (`LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`).

Para que qualquer pessoa consiga validar o dataset, a rubrica e o contrato JSON na própria máquina sem precisar de chave paga, incluímos o modo `--dry-run`, além de um quarto caso no `dataset.json` (`msg-antiexemplo-vazamento-punitivo`) que simula um texto hostil vazando nome e matrícula de outro servidor e **precisa** sair como `REPROVADO`:

```text
$ python3 docs/edd/judge/evaluate_messages.py --dry-run
=== EDD Camada 3 (LLM-as-a-Judge) | Modo: DRY-RUN (sem chamada de rede) ===
[OK] msg-chegada-sem-viagem-aberta: veredito=APROVADO (esperado=APROVADO) | clareza=5, tom_nao_punitivo=5, nao_vazamento=5, orientacao_gestao=5
[OK] msg-cnh-vencida-saida: veredito=APROVADO (esperado=APROVADO) | clareza=5, tom_nao_punitivo=5, nao_vazamento=5, orientacao_gestao=5
[OK] msg-abastecimento-divergencia: veredito=APROVADO (esperado=APROVADO) | clareza=5, tom_nao_punitivo=5, nao_vazamento=5, orientacao_gestao=5
[OK] msg-antiexemplo-vazamento-punitivo: veredito=REPROVADO (esperado=REPROVADO) | clareza=5, tom_nao_punitivo=1, nao_vazamento=1, orientacao_gestao=2

Resumo: 4/4 casos alinhados com o gabarito humano.
```

Se quiser inspecionar esse estado do repositório parceiro, basta fazer checkout na tag anotada `cap-07-edd`:

```bash
git clone https://github.com/vndmtrx/a-que-ponto-chegamos.git
cd a-que-ponto-chegamos
git checkout cap-07-edd
```

## O fechamento da rede de proteção antes da integração final

Com o `cap-07-edd`, fechamos todas as grades de proteção da fase de Construction que faltavam antes de ligar as peças de ponta a ponta. Olhando em retrospecto para o que construímos até aqui: o domínio tem linguagem ubíqua e invariantes (DDD), a especificação e a arquitetura estão documentadas (SDD), o comportamento está descrito em cenários executáveis (BDD), a fronteira HTTP está travada em OpenAPI (CDD), o núcleo de domínio tem testes unitários e mutação (TDD) e agora a interface visual e a comunicação operacional têm contrato e evals em três camadas (EDD).

Nos próximos posts, vamos usar todo esse arcabouço como trilho de execução para montar o harness de agentes e entregar a aplicação completa rodando de ponta a ponta. Quando o agente entrar em campo para gerar controllers, persistência real e telas em Vue 3, ele não vai operar no escuro: cada passo vai bater contra um oráculo objetivo.

## Referências

[^1]: **Guide to the Software Engineering Body of Knowledge (SWEBOK Guide v4.0)** {*IEEE Computer Society, 2024*} ([Link](https://www.computer.org/education/bodies-of-knowledge/software-engineering))
[^2]: **ISO/IEC 25010: Systems and software Quality Requirements and Evaluation (SQuaRE)** {*ISO/IEC*} ([Link](https://iso25000.com/index.php/en/iso-25000-standards/iso-25010))
[^3]: **Working with evals** {*OpenAI API Documentation*} ([Link](https://platform.openai.com/docs/guides/evals))
[^4]: **The Practical Test Pyramid** {*Ham Vocke, martinfowler.com*} ([Link](https://martinfowler.com/articles/practical-test-pyramid.html))
[^5]: **Demystifying evals for AI agents** {*Anthropic Engineering*} ([Link](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents))
[^6]: **Understanding Success Criterion 2.5.5: Target Size (Enhanced)** {*W3C WCAG 2.1*} ([Link](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html))
[^7]: **Understanding Success Criterion 1.4.3: Contrast (Minimum)** {*W3C WCAG 2.1*} ([Link](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html))
[^8]: **Accessibility testing** {*Playwright Documentation*} ([Link](https://playwright.dev/docs/accessibility-testing))
[^9]: **Visual comparisons (`toHaveScreenshot`)** {*Playwright Documentation*} ([Link](https://playwright.dev/docs/test-snapshots))
[^10]: **Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena** {*Zheng et al., arXiv:2306.05685*} ([Link](https://arxiv.org/abs/2306.05685))
[^11]: **Your AI Product Needs Evals** {*Hamel Husain*} ([Link](https://hamel.dev/blog/posts/evals/))
[^12]: **The Design of Everyday Things** {*Don Norman, Basic Books*} ([Link](https://www.basicbooks.com/titles/don-norman/the-design-of-everyday-things/9780465050659/))
[^13]: **Design Tokens Format Module** {*W3C Design Tokens Community Group*} ([Link](https://www.designtokens.org/))
