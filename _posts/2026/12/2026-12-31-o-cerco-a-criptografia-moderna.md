---
layout: post
title: "O Cerco à Criptografia Moderna"
subtitle: "ETH, Riemann em Lean 4, NSA e o trimestre de 2026 que tirou o sono do pessoal da criptografia: o que realmente quebrou, o que é só pânico e o que fazer agora?"
author:
  - "Eduardo N. S. R."
date: 2026-12-31 23:59:59 GMT-3
ref_id: o-cerco-a-criptografia-moderna
permalink: /posts/o-cerco-a-criptografia-moderna/
category: Artigos
tags: [Criptografia, Segurança, OpenSSL, Complexidade, Pós-Quântica]
math: true
mermaid: true
cite: true
---

Este é o último post do blog em 2026, e eu confesso que não era bem assim que queria fechar o ano. Gosto de terminar dezembro com algum projeto divertido de homelab ou uma daquelas curiosidades de infraestrutura que dão vontade de abrir o terminal no feriado. Só que o calendário não deu trégua nem na antevéspera do Réveillon.

Não podia deixar de abrir esse post com o pacote que o governo dos Estados Unidos soltou ontem, em 30 de dezembro de 2026 (naquele horário conveniente entre o Natal e a virada, quando metade dos times de infra está em recesso): uma nova declaração conjunta da NSA, CISA, NIST, ONCD e ODNI sobre criptografia pós-quântica[^60], acompanhada das páginas atualizadas de transições criptográficas[^61] e dos cronogramas oficiais do NIST[^62]. Se até a semana passada ainda havia quem tratasse o alerta do início do mês como susto passageiro, agora a lista de alvos tem nome e prazo de corte, mirando em curvas como P-256 e Ed25519. Antes de fechar o texto lá embaixo, eu volto nesses três documentos para destrinchar o que mudou no calendário.

Em novembro de 2026 o clima já tinha azedado de vez entre matemáticos e físicos teóricos. Gente que dedicou a carreira inteira a uma conjectura de 167 anos gravava vídeos abatida ou saía das discussões públicas, digerindo o baque de ver um problema histórico resolvido por uma máquina em questão de semanas. Mais do que espanto técnico, pesou a constatação seca de que o ritmo humano de pesquisa deixou de ser o gargalo da matemática.

E Riemann foi só um dos cinco baques daquele trimestre.

> [!NOTE] Nota do autor: o filtro de um engenheiro curioso
> Antes de continuar, um aviso honesto de escopo: eu não sou criptógrafo nem especialista em teoria da complexidade. Este texto nasce de uma análise documental extensa dos últimos meses, somada aos meus estudos próprios em ElGamal, RSA, curvas elípticas e algoritmo de Shor, além de uma paixão recente por reticulados em corpos finitos e o problema LWE (*Learning With Errors*). Coloco essa carta na mesa logo cedo para ninguém esperar um paper de teoria dos números: é um engenheiro de infraestrutura separando o que quebra servidor do que só rende thread histérica (e se algum criptógrafo quiser corrigir uma constante, o espaço está aberto).

Se você trabalha com segurança, infraestrutura ou criptografia aplicada e terminou 2026 com a sensação de que as premissas do seu trabalho caducaram de uma vez, há motivo concreto para isso.

Entre setembro e dezembro, anúncios de criptoanálise, teoria da complexidade e matemática pura se empilharam sem dar respiro, até a NSA disparar um alerta de emergência contra curvas de 256 bits e os navegadores marcarem data no calendário para aposentar CAs públicas.

Tudo isso aconteceu no mesmo trimestre.

Não dava tempo de ler um artigo inteiro antes de o próximo aparecer na linha do tempo do X já acompanhado de threads anunciando o fim do TLS na véspera do Natal (escritas, via de regra, por gente que não passou do resumo e já estava vendendo consultoria pós-quântica no último tuíte).

O problema de acompanhar uma sequência dessas em tempo real é a tentação de juntar eventos independentes numa única narrativa. Quando a *Quanta Magazine* publicou em 21 de dezembro a reportagem sobre a queda da *Exponential Time Hypothesis* (ETH)[^1] uma semana depois da nota ácida de Daniel J. Bernstein e Tanja Lange no Project Bullrun[^2] contra o pânico dos ataques de raiz cúbica em curvas elípticas, muita gente misturou tudo no mesmo balaio.

Ficou parecendo que a matemática inteira tinha cedido de uma vez e que qualquer servidor na nuvem já estava aberto para quem tivesse meia dúzia de placas de vídeo sobrando.

Não está.

Mas também não dá para dar de ombros e dizer que nada aconteceu. O último trimestre de 2026 encerrou a era da complacência assintótica. Durante décadas, operamos sistemas inteiros presumindo que certos problemas matemáticos permaneceriam intactos por tempo indefinido e que, se algum dia aparecesse uma rachadura, teríamos dez ou quinze anos de aviso prévio tranquilo para migrar chaves, trocar certificados e atualizar bibliotecas.

Essa margem de conforto encolheu. Hoje, modelos de inteligência artificial aceleram tanto a pesquisa em matemática pura quanto a engenharia pesada de criptoanálise, enquanto agências de inteligência continuam soltando alertas crípticos que dizem muito menos do que sugerem.

O que segue não é só conversa de quadro-negro: separa o que quebrou em silício do que só existe no papel, passa a limpo o histórico da NSA, traz um notebook em PyTorch para você conferir cada curva matemática por conta própria e fecha no terminal com **OpenSSL, OpenSSH e GnuPG**, para você conseguir dormir em paz mesmo quando alguém jogar mais uma manchete apocalíptica no grupo de TI às onze da noite.

> [!NOTE] Sobre os personagens e cenários deste artigo
> Nos exemplos práticos e cenários de modelo de ameaça, você vai encontrar o elenco clássico de **João, Maria, Antônio e Carlos** operando infraestruturas de empresas fictícias com cara de cyberpunk (*Kurogane Dynamics*, *Vespera Orbital*, *Helios-9* e *NeuraForge*). E quando o assunto pedir atores estatais com orçamento bilionário, eu uso entidades históricas que já saíram de cena (*República de Veneza*, *Prússia*, *Império Austro-Húngaro*, *Grão-Ducado da Moscóvia*, *Bizâncio* e *Capitania de São Vicente*). Você realmente achou que eu ia sair apontando dedo para os países de hoje num blog técnico? Tenho algum senso de autopreservação, mas não exige nenhum esforço de criptoanálise adivinhar quem é quem na vida real.

Se você acompanha o blog, já deve ter visto parte da base operacional de certificados em {% include post-ref.html ref_id="pki-fundamentos" text="PKI e X.509 na prática" %} e a discussão sobre confiança em {% include post-ref.html ref_id="certificados-ssh" text="certificados SSH" %}. Este texto é autônomo, mas conversa diretamente com esses dois mundos: lá embaixo, vamos amarrar como o cerco de 2026 bate de formas diferentes em TLS, SSH e OpenPGP.

{% include toc.html %}

## A criptografia moderna como uma pilha de apostas

A primeira coisa que você precisa aceitar para não perder o sono toda vez que sai um artigo novo no arXiv é um fato que os livros didáticos costumam empurrar para o rodapé: a criptografia de chave pública nunca teve uma prova matemática de que é inquebrável. Nem RSA, nem Diffie-Hellman, nem curvas elípticas, nem os algoritmos pós-quânticos baseados em reticulados. Nenhum deles possui uma demonstração formal de que não existe um algoritmo rápido capaz de quebrá-los em um computador clássico comum.

O que nós temos são apostas. Apostas muito bem estudadas, testadas por décadas por gerações de matemáticos e cientistas da computação, mas ainda assim apostas.

Para entender por que 2026 mexeu tanto com a área, vale olhar para trás cinquenta anos. Até meados da década de 1970, criptografia era sinônimo de chave simétrica. Se João quisesse mandar uma mensagem secreta para Maria através de um canal vigiado pela *República de Veneza*, os dois precisavam combinar um segredo antes, de preferência trancados na mesma sala ou usando um mensageiro armado com uma maleta algemada ao pulso. A matemática da cifra simétrica funciona muito bem, mas o problema de distribuição de chaves não escala para uma rede global de computadores.

Em 1976, Whitfield Diffie e Martin Hellman abriram outra trilha ao publicar *New Directions in Cryptography*[^43]. A proposta era direta e contraintuitiva: e se João e Maria pudessem combinar um segredo em voz alta, no meio de uma praça lotada, usando funções fáceis de calcular em uma direção e difíceis de inverter?

O protocolo Diffie-Hellman original se apoiou no problema do logaritmo discreto em grupos multiplicativos módulo um primo grande $p$. Dado um gerador $g$ e um número $g^a \bmod p$, encontrar o expoente secreto $a$ exige uma quantidade impraticável de operações quando $p$ tem milhares de bits.

Um ano depois, em 1977, Ron Rivest, Adi Shamir e Leonard Adleman apresentaram o RSA[^44]. A aposta deles era prima-irmã da anterior: multiplicar dois números primos gigantes $p$ e $q$ para obter $N = p \cdot q$ leva microssegundos em qualquer celular barato, mas pegar $N$ e descobrir quem são $p$ e $q$ é o problema da fatoração de inteiros. Ninguém provou que fatorar inteiros exige tempo exponencial. Na verdade, o melhor algoritmo clássico conhecido, o *General Number Field Sieve* (GNFS)[^45], já é subexponencial há décadas.

Sua complexidade aproximada segue esta curva:

$$L_N\left[\frac{1}{3}, \sqrt[3]{\frac{64}{9}}\right] = \exp\left( \left(\sqrt[3]{\frac{64}{9}} + o(1)\right) (\ln N)^{1/3} (\ln \ln N)^{2/3} \right)$$

Para visualizar o efeito prático desse expoente $$1/3$$, vale colocar a curva subexponencial do GNFS lado a lado com uma curva exponencial de referência ($$2^{b/2}$$, o patamar do algoritmo rho de Pollard em curvas elípticas). O gráfico abaixo foi gerado com PyTorch e mostra o custo assintótico aproximado em $$\log_2$$ de operações (bits de segurança efetivos) conforme o tamanho da chave cresce de 256 até 4096 bits:

##### Gráfico: GNFS (subexponencial) versus Pollard rho

![Curva subexponencial do GNFS comparada à referência exponencial]({{ '/assets/images/posts/o-cerco-a-criptografia-moderna/gnfs-complexidade.png' | relative_url }}){: .plot-invert }

Perceba o detalhe que muita gente esquece: o RSA nunca dependeu de um algoritmo exponencial puro para sobreviver. Ele sobreviveu porque o expoente $1/3$ no GNFS, combinado com constantes concretas e módulos de 2048 ou 3072 bits, manteve o custo computacional acima do que qualquer orçamento razoável conseguia pagar. Quando o tamanho da chave fica curto demais (como 512, 768 ou 896 bits), a curva subexponencial cobra a fatura.

Na metade dos anos 1980, Neal Koblitz[^46] e Victor Miller[^47] propuseram transportar o logaritmo discreto para o grupo de pontos de uma curva elíptica sobre um corpo finito. Assim nasceu a criptografia de curvas elípticas (ECC).

A grande vantagem prática era o tamanho das chaves, fugindo dos inteiros gigantes de 2048 ou 3072 bits. Como os ataques subexponenciais de cálculo de índice (*index calculus*) que enfraquecem o RSA e o Diffie-Hellman clássico não se traduziam direto para curvas elípticas bem escolhidas, o melhor ataque genérico conhecido contra o ECDLP (*Elliptic Curve Discrete Logarithm Problem*) continuou sendo o algoritmo rho de Pollard[^48], que tem complexidade exponencial na metade do tamanho do grupo: cerca de $O(\sqrt{n})$, ou $2^{128}$ operações para uma curva de 256 bits como a NIST P-256 ou a Curve25519.

Chaves menores significavam handshakes TLS mais rápidos, certificados menores e menos gasto de bateria em dispositivos móveis. A internet inteira adotou curvas de 256 bits como referência prática de eficiência.

> [!NOTE] Confissão de bastidor: de Calabi-Yau a Andrew Wiles
> Antes de me apaixonar por reticulados, meu fascínio na criptografia sempre foram as curvas elípticas, e por um motivo que nem começa em segurança. Sobre os números complexos, uma curva elíptica se dobra direitinho na forma de um toro (uma rosquinha), que é exatamente o caso especial em 2D das **variedades de Calabi-Yau**, aqueles objetos geométricos famosos de capa de livro de física usados na teoria das cordas para explicar dimensões compactadas. E a ponte fica ainda mais bonita na teoria dos números: foi ligando curvas elípticas a formas modulares por meio da **Conjectura de Taniyama-Shimura-Weil**, hoje Teorema da Modularidade, que Andrew Wiles (um dos meus heróis improváveis da matemática) resolveu o Último Teorema de Fermat depois de 358 anos de tentativas frustradas de gigantes como Euler, Sophie Germain, Legendre, Dirichlet e Kummer.

Só que havia um problema conhecido desde 1994: o algoritmo de Peter Shor[^49]. Shor demonstrou que um computador quântico tolerante a falhas, com qubits lógicos suficientes, consegue resolver tanto a fatoração de inteiros quanto o logaritmo discreto (clássico e em curvas elípticas) em tempo polinomial. Isso não derrubou a internet nos anos 1990 porque computadores quânticos dessa escala não existiam (e continuam não existindo em dezembro de 2026), mas colocou uma data de validade invisível em cima de RSA, DH e ECC.

Para substituir esses sistemas antes que o hardware quântico amadurecesse, a comunidade criptográfica apostou em uma quarta família matemática: os reticulados (*lattices*), puxados pelos artigos originais de Miklós Ajtai, de 1996[^39], e Oded Regev, em 2005[^40], que formulou o problema *Learning With Errors* (LWE). A intuição geométrica é simples de imaginar em duas dimensões e assustadora em centenas de dimensões: imagine uma grade infinita de pontos no espaço, descrita por uma base de vetores "feia" (vetores longos e quase paralelos), e tente encontrar o ponto da grade mais próximo de um alvo qualquer, ou distinguir equações lineares corrompidas por um pequeno ruído aleatório de ruído puro. É sobre variantes estruturadas desse problema (Module-LWE) que o NIST padronizou o ML-KEM (antigo Kyber, FIPS 203)[^41] e o ML-DSA (antigo Dilithium, FIPS 204)[^42].

> [!NOTE] Confissão de bastidor: por que eu acabei me apaixonando por LWE
> Quando comecei a estudar criptografia pós-quântica por curiosidade própria, achei que reticulados seriam um monstro árido impossível de visualizar. Aconteceu o contrário: depois de passar anos olhando para exponenciação modular no RSA e curvas elípticas, descobrir que dá para construir criptografia inteira jogando um pouquinho de ruído em um sistema linear de álgebra de primeiro semestre me pareceu genial. É por isso que, quando jogaram um paper de 283 páginas sobre reticulados no colo da área em novembro, eu quase levei pro lado pessoal (mal comecei a gostar do negócio e já querem estragar a festa).

Agora dê um passo para trás e olhe para o alicerce teórico onde todas essas apostas se apoiam: a teoria da complexidade computacional.

Na ciência da computação, a classe $P$ agrupa os problemas que um computador determinístico resolve em tempo polinomial, como ordenar uma lista ou encontrar o caminho mais curto em um grafo. A classe $NP$ agrupa os problemas cujas respostas podem ser *verificadas* em tempo polinomial, mesmo que encontrar a resposta do zero exija força bruta. Todo problema em $P$ está em $NP$, mas a pergunta de um milhão de dólares (um dos Problemas do Milênio) é se $P = NP$ ou $P \neq NP$.

Se amanhã alguém provasse que $P = NP$ com um algoritmo de constantes razoáveis, a criptografia de chave pública inteira evaporaria na hora (ok, não na hora na hora). Mesmo que a quebra prática não fosse imediata, a diferença entre suspeitar que um atalho existe e saber que ele existe muda completamente a prioridade: quando se prova que a agulha está mesmo dentro do palheiro, a corrida para achá-la deixa de ser esperança e vira orçamento.

O motivo é direto: verificar se uma chave privada descriptografa um bloco ou gera uma assinatura válida é trivial (está em $P$); logo, encontrar a chave privada está em $NP$.

Dentro de $NP$, existe um clube exclusivo de problemas chamados **NP-completos**, mapeados por Stephen Cook[^50], Leonid Levin e Richard Karp, em 1972[^3]. O mais famoso deles é o **3SAT**: dada uma fórmula lógica booleana com $n$ variáveis, escrita como um conjunto de cláusulas de três literais cada (tipo $(x_1 \lor \neg x_2 \lor x_3) \land (\neg x_1 \lor x_4 \lor \neg x_5) \dots$), existe alguma atribuição de verdadeiro ou falso que satisfaça todas as cláusulas ao mesmo tempo? Se você achar um algoritmo rápido para o 3SAT, ele resolve todos os outros problemas em $NP$.

Acontece que acreditar em $P \neq NP$ diz muito pouco sobre o *quão* difícil o 3SAT realmente é. Um algoritmo que roda em tempo $$2^{\sqrt{n}}$$ ou $$2^{n^{0.99}}$$ não é polinomial, então ele continua compatível com $P \neq NP$, mas é muito mais rápido do que a força bruta $$2^n$$. Para formalizar essa intuição e construir limites inferiores precisos para centenas de outros algoritmos, Russell Impagliazzo e Ramamohan Paturi formularam em 1999 a **Exponential Time Hypothesis (ETH)**[^4]. A ETH afirma algo direto: não existe nenhum algoritmo que resolva o 3SAT em tempo subexponencial $$2^{o(n)}$$. Em outras palavras, no pior caso, você está condenado a pagar um preço exponencial de verdade, algo da forma $$2^{\delta n}$$ para alguma constante $\delta > 0$.

##### Gráfico: Exponencial (ETH) versus subexponencial e polinomial

![Comparação entre curvas exponencial (ETH), subexponenciais e polinomial (P = NP)]({{ '/assets/images/posts/o-cerco-a-criptografia-moderna/eth-curvas-complexidade.png' | relative_url }}){: .plot-invert }

Durante vinte e sete anos, a ETH foi a viga mestra da complexidade refinada (*fine-grained complexity*). Centenas de artigos provaram resultados do tipo "se a ETH for verdadeira, então o problema X não pode ser resolvido mais rápido que $O(n^2)$". A ETH também servia como uma espécie de termômetro psicológico para a criptografia: enquanto nem o 3SAT cedia a ataques subexponenciais, a distância entre o que sabemos fazer e um colapso de $P \neq NP$ parecia confortável.

```mermaid
flowchart TD
    PNP["<b>P != NP</b><br/>Conjectura Fundamental"] --> ETH["<b>ETH</b><br/>3SAT exige tempo 2^(delta * n)"]
    PNP --> OWF["<b>Funções Unidirecionais</b><br/>(OWF)"]
    ETH -. "Suporte psicológico<br/>e reduções" .-> OWF
    OWF --> FACT["<b>Fatoração de Inteiros</b><br/>RSA"]
    OWF --> DLP["<b>Logaritmo Discreto / ECDLP</b><br/>DH, P-256, X25519"]
    OWF --> LWE["<b>Reticulados e LWE</b><br/>ML-KEM, ML-DSA"]
    SHOR["<b>Algoritmo de Shor</b><br/>Quântico"] -. "Quebra assintótica" .-> FACT
    SHOR -. "Quebra assintótica" .-> DLP
    ETH2026["<b>Queda da ETH (Out/2026)</b><br/>Novas técnicas subexponenciais"] -. "Não prova P=NP,<br/>mas abre o cerco" .-> ETH

    class PNP,OWF key;
    class ETH warning;
    class FACT,DLP,LWE info;
    class SHOR,ETH2026 failure;

    linkStyle 6,7,8 stroke:#ef4444,stroke-width:2px;
```

Antes de entrar nos eventos do final de 2026, vale fixar uma distinção que separa análise técnica séria de pânico em rede social: **segurança assintótica** versus **segurança concreta**.

Na matemática teórica, um algoritmo é celebrado como "mais rápido" quando sua curva de crescimento vence a do concorrente para um tamanho de entrada $n$ tendendo ao infinito. Só que nós não rodamos TLS para $n \to \infty$. Nós rodamos TLS para chaves de 256 bits, 384 bits ou 2048 bits. Existe uma classe inteira de resultados na ciência da computação que Richard Lipton e Ken Regan apelidaram de **algoritmos galácticos**[^55]: eles são assintoticamente mais rápidos que qualquer coisa conhecida, mas suas constantes ocultas são tão astronômicas que eles só superam o algoritmo comum quando o tamanho da entrada é maior do que o número de átomos no universo observável.

Pense em um exemplo cotidiano. Se João escreve um script na *Kurogane Dynamics* que processa um arquivo em $10^{50} \cdot n$ operações e Maria escreve outro que roda em $n^2$ operações, o algoritmo de João é assintoticamente superior ($O(n)$ contra $O(n^2)$). Na prática, para qualquer arquivo que caiba nos data centers da Terra inteira, o código de Maria termina antes de o código de João sair da primeira linha.

##### Gráfico: Algoritmos galácticos (assintótico versus concreto)

![Segurança assintótica versus concreta: algoritmo galáctico de João contra algoritmo quadrático de Maria]({{ '/assets/images/posts/o-cerco-a-criptografia-moderna/algoritmos-galacticos.png' | relative_url }}){: .plot-invert }

### Por que a criptografia simétrica saiu ilesa

Antes de pularmos para a cronologia de 2026, vale responder a uma dúvida que sempre aparece quando o assunto esquenta: e o AES-256? E o ChaCha20? E o SHA-256? Eles também estão na mira dessas descobertas?

A resposta curta é não.

Criptografia de chave pública precisa de **estrutura algébrica rica** para funcionar. Para que João publique uma chave aberta que qualquer pessoa usa para cifrar mensagens, mas só ele consiga decifrar com a chave privada, é preciso construir uma porta secreta matemática (*trapdoor*) usando grupos multiplicativos, curvas elípticas ou reticulados. O problema é que toda estrutura algébrica rica também oferece alavancas para matemáticos inteligentes explorarem. Foi essa estrutura que permitiu o GNFS no RSA, o algoritmo de Shor em computadores quânticos e os novos ataques teóricos contra reticulados estruturados.

Cifras simétricas modernas (como AES-256 e ChaCha20) e funções de hash (como SHA-256 e SHA-3) não precisam de *trapdoor*. Elas são desenhadas para fazer o exato oposto: destruir qualquer estrutura algébrica através de dezenas de rodadas de substituição, permutação e mistura não linear. Mesmo em um computador quântico tolerante a falhas, o melhor ataque genérico conhecido contra busca em espaço não estruturado é o algoritmo de Grover[^51], que entrega apenas um ganho quadrático: reduz a força bruta de $$2^k$$ para $$2^{k/2}$$. Para o AES-256, isso ainda deixa $$2^{128}$$ operações quânticas seriais, um muro que continua fora de cogitação no mundo físico.

##### Gráfico: Algoritmo de Grover na criptografia simétrica

![Impacto do algoritmo de Grover na segurança efetiva de AES-128, AES-192 e AES-256]({{ '/assets/images/posts/o-cerco-a-criptografia-moderna/grover-simetrica.png' | relative_url }}){: .plot-invert }

É por isso que o pânico de 2026 se concentra na camada de **troca de chaves** e **assinaturas digitais**, e não na cifra que protege os dados depois que a chave de sessão foi combinada. Se você cifra um disco rígido local com LUKS usando AES-256-XTS e uma senha forte passada por Argon2id, a queda da ETH e o alerta da NSA não tiram um minuto do seu sono.

> [!IMPORTANT] Choque de Realidade: Subexponencial não significa "quebrado hoje"
> Quando você ler que um problema caiu de "exponencial" para "subexponencial" ou "quase-polinomial", respire fundo e faça três perguntas antes de abrir um chamado de emergência: (1) qual é o expoente exato e quais são as constantes ocultas? (2) o algoritmo exige um computador quântico tolerante a falhas ou roda em hardware clássico? (3) para o tamanho real da chave que eu uso em produção (256 bits, 2048 bits, ML-KEM-768), o número de operações caiu abaixo de $2^{80}$ ou continua na casa de $2^{100}$ ou mais? Se o algoritmo só ganha do atual para chaves de um milhão de bits, ele é um resultado teórico importante, mas não vai abrir o seu banco de dados na terça-feira.

## Os cinco atos do fim de 2026

O final de 2026 desconcertou a área por causa do acúmulo: cinco eventos em menos de noventa dias, misturando engenharia bruta em GPUs, modelos de IA resolvendo problemas abertos de matemática pura e alertas de agências de inteligência.

```mermaid
flowchart TD
    subgraph S1["Setembro e Outubro de 2026"]
        direction LR
        A["<b>Set/2026</b><br/>RSA-260 e RSA-896<br/>em GPUs"] --> B["<b>Out/2026</b><br/>Seeds NIST<br/>lrand48()"]
        B --> C["<b>Out/2026</b><br/>Queda da ETH<br/>#3SAT sub-exp"]
    end

    subgraph S2["Novembro e Dezembro de 2026"]
        direction LR
        D["<b>Nov/2026</b><br/>Prova de Riemann<br/>em Lean 4"] --> E["<b>Nov/2026</b><br/>Reticulados<br/>Galactic Quantum"]
        E --> F["<b>Dez/2026</b><br/>NSA PP-26-4956,<br/>Chrome 2027 e Bullrun"]
    end

    S1 --> S2

    class A,B,D warning;
    class E info;
    class C,F failure;

    linkStyle 1,3 stroke:#ef4444,stroke-width:2px;
```

Vamos desmontar cada um desses cinco atos separadamente, sem misturar o que é fato verificado com o que é ruído de corredor.

### Ato 1: Fatoração em escala de GPU e o fim da folga do RSA-1024

Em setembro de 2026, o primeiro sinal de alerta não veio de um teorema novo, mas de força bruta assistida por IA. Primeiro, o agente Devin (da Cognition) quebrou o recorde público anterior de fatoração ao fatorar o desafio **RSA-260** (260 dígitos decimais, cerca de 863 bits). Pouco depois, Stephen A. Weis, na Anthropic, foi além: usando o Claude para auxiliar no porte e na otimização do **CADO-NFS**[^56] (a implementação aberta do *General Number Field Sieve*), ele rodou a fatoração do **RSA-896** em até 2.048 GPUs ociosas.

O número que assustou quem opera legado foi o tempo de relógio: cerca de **10 dias** corridos, somando aproximadamente **30 GPU-anos** de computação para quebrar um módulo de 896 bits em dois primos de 135 dígitos (448 bits cada).

Vale colocar isso em perspectiva. O RSA-896 não quebra o RSA-2048. A distância entre 896 bits e 2048 bits na curva do GNFS ainda é abismal; você não chega lá apenas dobrando o número de placas. Mas o RSA-896 fez algo muito concreto: enterrou de vez qualquer desculpa para manter **RSA-1024** em produção.

> [!CAUTION] RSA-1024 saiu da teoria e entrou na zona de perigo
> Durante anos, muita empresa empurrou com a barriga a aposentadoria de certificados antigos, chaves DKIM de 1024 bits e equipamentos embarcados legados porque "fatorar 1024 bits ainda exige um consórcio acadêmico ou uma agência estatal". Quando um engenheiro com acesso a um cluster ocioso de GPUs de treinamento de IA e um assistente de código quebra 896 bits em dez dias, o RSA-1024 deixa de ser fraco só no papel e entra na zona de alcance prático de qualquer ator corporativo bem financiado. Se ainda existe RSA-1024 na sua infraestrutura, mate agora.

### Ato 2: O mistério das sementes NIST resolvido em meia hora

Em outubro de 2026, veio um episódio que pareceu quase cômico perto do resto do trimestre, mas que mexeu direto com a mitologia da criptografia. Desde os anos 1990, pairava uma nuvem de suspeita sobre a origem das sementes (*seeds*) usadas pelo NIST para gerar os parâmetros das curvas elípticas padronizadas (como P-256 e P-384). Como a NSA tinha participado da escolha e as sementes eram hashes SHA-1 de valores cuja origem exata nunca tinha sido documentada publicamente, a teoria de que poderia haver um *backdoor* escondido na escolha daquelas sementes circulou por décadas.

Em outubro de 2023, o criptógrafo Filippo Valsorda lançou um *bounty* público que ultrapassou 36 mil dólares para quem descobrisse de onde tinham vindo aquelas sementes. Em outubro de 2026, o prêmio foi resolvido em menos de trinta minutos com ajuda do Claude. A resposta? Nada de conspiração alienígena: as sementes vieram da função `lrand48()` do padrão POSIX, semeada com *timestamps* UNIX comuns de 1997 e 1998. (Trinta anos de paranoia acadêmica para descobrir que o grande segredo era um gerador padrão de 1997 e um relógio de parede.) O vencedor doou o prêmio inteiro para a Let's Encrypt.

O resultado encerrou uma suspeita antiga, mas trouxe um alerta colateral. Tirou peso da hipótese de que as sementes das curvas NIST escondiam uma armadilha matemática secreta, ao mesmo tempo em que mostrou o quão rápido modelos de IA conseguem hoje vasculhar espaços de busca forense que ficaram trinta anos sem resposta humana.

### Ato 3: A queda da ETH e a cascata de artigos subexponenciais

Entre 5 e 26 de outubro veio a ruptura mais forte na teoria da complexidade, culminando na reportagem de Erica Klarreich na *Quanta Magazine* em 21 de dezembro[^1].

O primeiro golpe veio em 5 de outubro, quando Virginia Vassilevska Williams (MIT) e um colega publicaram um artigo[^5] apresentando um algoritmo descoberto por um sistema da Anthropic que derrubou dois dos quatro pilares clássicos de dificuldade da complexidade de grão fino. O abalo maior, porém, chegou entre 21 e 26 de outubro: **OpenAI**[^6] e **Anthropic**[^7] anunciaram de forma independente algoritmos **subexponenciais** não apenas para o 3SAT, mas para o `#3SAT` (o problema ainda mais difícil de *contar* quantas soluções satisfazem uma fórmula 3SAT).

Antes de outubro, o melhor algoritmo conhecido para o 3SAT rodava em torno de $$1{,}307^n$$[^8], um ganho respeitável sobre a força bruta $$2^n$$, mas ainda estritamente exponencial. O que os novos algoritmos fizeram foi quebrar a barreira do $$2^{\delta n}$$ e empurrar a complexidade para baixo de qualquer exponencial pura, refutando a *Exponential Time Hypothesis* de Impagliazzo e Paturi.

Como eles conseguiram isso? A abordagem da OpenAI, analisada em detalhe por Ryan O'Donnell (CMU), segue uma ideia bonita de acompanhar mesmo sem abrir todas as equações: em vez de tentar resolver a fórmula booleana por busca em árvore, o algoritmo traduz a instância de `#3SAT` para o cálculo do **permanente** de uma matriz especial. Em geral, calcular o permanente de uma matriz é um problema difícil (na classe `#P-completo`). O truque foi construir uma família parametrizada de matrizes que contém "ilhas de facilidade", pontos específicos onde o permanente pode ser calculado sem explosão combinatória, e usar **interpolação polinomial** para reconstruir o valor no ponto difícil que interessa.

Para sentir por que isso surpreendeu tanta gente, vale lembrar a diferença entre o **determinante** e o **permanente** de uma matriz quadrada. No ensino médio ou no primeiro semestre da faculdade, você aprendeu a calcular determinantes usando eliminação gaussiana em tempo polinomial: os sinais alternados ($+$ e $-$) na fórmula do determinante permitem cancelamentos algébricos que colapsam o cálculo. O permanente tem a mesma fórmula, mas com todos os sinais positivos.

Tirar os sinais negativos destrói os cancelamentos fáceis e joga o problema para `#P-completo`. Durante décadas, a intuição dominante era de que qualquer tentativa de interpolar o permanente a partir de pontos fáceis exigiria avaliar pontos demais, mantendo o custo em escala exponencial. O que os novos algoritmos mostraram é que dá para estruturar a deformação polinomial de modo que o número de avaliações cresça mais devagar do que qualquer função da forma $2^{\delta n}$.

Na prática, porém, a distância entre refutar a ETH no quadro-negro e substituir um *SAT solver* industrial como o Kissat ou o CaDiCaL em produção continua enorme. Algoritmos baseados em interpolação polinomial e redução ao permanente carregam fatores polinomiais pesados, uso agressivo de memória e constantes escondidas que só começam a compensar para valores de $n$ muito altos. Em instâncias reais de verificação de hardware ou criptoanálise algébrica com algumas centenas de variáveis, um *solver* CDCL bem afinado em C++ ainda dá uma surra no algoritmo subexponencial. O peso de outubro de 2026 está em descobrir que uma barreira teórica considerada sólida tinha passagem lateral, ainda que longe de acelerar instâncias reais amanhã.

A reação na comunidade de ciência da computação foi imediata: um algoritmo subexponencial continua longe de provar $P = NP$, mas a ETH era tratada há décadas como quase tão sólida quanto $P \neq NP$.

Entre outubro e dezembro de 2026, uma enxurrada de artigos seguintes tentou adaptar técnicas parecidas para os problemas centrais da criptografia aplicada: apareceram propostas de aceleração para **fatoração de inteiros**[^9] [^10], **logaritmo discreto e curvas elípticas (ECDLP)**[^11] [^12] [^13] e **reticulados / LWE subexponencial**[^14].

> [!WARNING] Cuidado com a febre de preprints sem revisão por pares
> Em qualquer onda de artigos recém-saídos do forno em *preprints* no arXiv, IACR ePrint, GitHub e servidores de matemática, misturam-se resultados sólidos com provas ainda em revisão por pares e constantes assintóticas impraticáveis. Artigos propondo melhorias subexponenciais para ECDLP ou LWE ainda estão longe de quebrar servidores em produção, mas indicam que uma fronteira matemática parada há vinte anos voltou a se mover depressa.

### As 10 reduções condicionais mais importantes sob a ETH (e o que desaba com ela)

Quando Russell Impagliazzo disse à *Quanta Magazine* que "voltamos à estaca zero", ele não estava fazendo drama retórico. Nos últimos vinte e cinco anos, a teoria da complexidade refinada (*fine-grained complexity*) e a complexidade parametrizada construíram uma pilha extensa de **reduções condicionais** apoiadas na ETH (e em sua irmã mais forte, a **SETH**, *Strong Exponential Time Hypothesis*). Uma redução condicional funciona como um seguro invertido: você prova que, se existir um algoritmo rápido para o problema $B$, então existe um algoritmo subexponencial para o 3SAT. Logo, enquanto a ETH ficasse de pé, $B$ estava "protegido" por um piso de complexidade rigoroso.

```mermaid
flowchart TD
    ETH["<b>Queda da ETH (Out/2026)</b><br/>#3SAT em tempo subexponencial"]
    SETH["<b>SETH derrubada</b><br/>Estritamente mais forte que a ETH"]
    GRAFOS["<b>Grafos e Parametrizados</b><br/>k-Clique, Vertex Cover,<br/>3-Coloring, TSP"]
    DOM["<b>k-Dominating Set</b><br/>Cota n^(k-o(1)) sem garantia"]
    LATT["<b>CVP e SVP (Reticulados)</b><br/>Base fina de ML-KEM e ML-DSA<br/>sem prova contra subexponencial"]
    OV["<b>Orthogonal Vectors (OV)</b><br/>Último dos 4 pilares<br/>ainda de pé"]
    STR["<b>Edit Distance e LCS</b><br/>Barreira O(n^2) agora<br/>depende só de OV"]

    ETH --> SETH
    ETH --> GRAFOS
    SETH --> DOM
    SETH --> LATT
    SETH -. "Antes implicava OV" .-> OV
    OV --> STR

    class ETH,SETH,LATT failure;
    class GRAFOS,DOM,STR warning;
    class OV success;

    linkStyle 0,3 stroke:#ef4444,stroke-width:2px;
    linkStyle 5 stroke:#22c55e,stroke-width:2px;
```

Quando a ETH cai, o piso de centenas de teoremas some ao mesmo tempo. Isso não entrega automaticamente algoritmos rápidos para todos esses problemas (a seta lógica vai no sentido inverso), mas remove a prova matemática de que tais algoritmos *não podem existir*.

Entre as dez reduções condicionais mais influentes desse ecossistema, três concentram o impacto real fora dos livros de teoria. A conexão mais direta com a nossa mesa de segurança está nos **problemas de reticulados (CVP e SVP)**, o alicerce teórico dos padrões pós-quânticos **ML-KEM** (Kyber) e **ML-DSA** (Dilithium): a queda da ETH e da SETH não quebra esses esquemas amanhã (eles usam variantes *aproximadas* e LWE com constantes concretas), mas derruba a justificativa de complexidade de grão fino que garantia que o expoente $2^{c \cdot n}$ não podia cair para subexponencial, razão pela qual os *preprints* de LWE subexponencial[^14] acenderam tantos alertas. Logo abaixo, **Vetores Ortogonais (*Orthogonal Vectors*, OV)** virou o *último dos quatro grandes pilares* da complexidade de grão fino ainda de pé em dezembro de 2026 (com Russell Impagliazzo já apostando que dificilmente sobrevive até a primavera). E pendurados direto na resistência da Hipótese OV ficaram **Distância de Edição (*Edit Distance*)** e **Subsequência Comum Mais Longa (*LCS*)**: se OV cair nos próximos meses, o muro de quarenta anos do tempo quadrático $O(n^2)$ para comparação de strings desaba junto, batendo direto em ferramentas como `git diff` e no alinhamento de sequências em bioinformática.

A tabela abaixo resume as 10 reduções afetadas, onde aparecem hoje e o que muda com a queda da ETH:

| # | Redução / Problema | Cota condicional original | Onde aparece hoje | Efeito da queda da ETH |
|---|---|---|---|---|
| 1 | **Sparsification Lemma**[^23] | Ponte $k$-SAT $\to$ $3$-SAT esparso | Base de provas em grafos e SAT | Segue válido, mas perde a âncora ETH |
| 2 | **$k$-Clique**[^24] | Sem $n^{o(k)}$ (ETH) | Bioinformática, fraude, redes | Barreira $n^{o(k)}$ perde garantia |
| 3 | **Vertex Cover**[^25] | Sem $2^{o(n)}$ / $2^{o(k)}$ (ETH) | Monitoramento de rede, conflitos | Limite ótimo FPT volta a ficar aberto |
| 4 | **3-Coloring**[^23] | Sem $2^{o(n)}$ (ETH) | Compiladores, rádio, escalonamento | Porta aberta para `#3-Coloring` subexponencial |
| 5 | **Hamiltonian / TSP**[^23] | Sem $2^{o(n)}$ (ETH) | Logística, PCBs, genomas | Barreira teórica do Held-Karp sem garantia |
| 6 | **$k$-Dominating Set**[^26] | Sem $n^{k-o(1)}$ (SETH) | Backbones sem fio, redes | Cota justa cai junto com a SETH |
| 7 | **Orthogonal Vectors (OV)**[^27] | Sem $n^{2-\varepsilon}$ (SETH $\to$ OV) | Busca vetorial, strings | Último dos 4 pilares ainda de pé |
| 8 | **Edit Distance**[^28] | Sem $O(n^{2-\varepsilon})$ (SETH via OV) | DNA, `git diff`, ortografia | Agora depende só da Hipótese OV |
| 9 | **LCS**[^29] | Sem $O(n^{2-\varepsilon})$ (SETH via OV) | Diffs, bioinformática | Mesmo destino da Distância de Edição |
| 10 | **CVP / SVP (Reticulados)**[^30] [^31] | Sem $2^{(1-\varepsilon)n}$ (SETH/ETH) | **ML-KEM / ML-DSA (PQC)** | Perde a prova fina contra subexponencial |

### Ato 4: A prova formal da Hipótese de Riemann em Lean 4

Como se derrubar a ETH não bastasse para um único outono no hemisfério norte, em 20 de novembro de 2026, Levent Alpöge (Anthropic) publicou uma prova formal da **Hipótese de Riemann** em **Lean 4**[^15]. A versão inicial gerada com auxílio de IA tinha cerca de 17 milhões de linhas de código formal, depois enxugada para perto de 300 mil linhas por Luke Sernau e verificada por equipes ligadas ao Lean FRO, Mathlib e MIT. A estratégia central transportou ideias das conjecturas de Weil (provadas para corpos de funções décadas atrás) para o universo dos inteiros.

A primeira pergunta que todo mundo fez na internet foi: "Pronto, provaram Riemann, o RSA morreu?"

Não. É exatamente o contrário do que o boato sugeriu.

A Hipótese de Riemann afirma que todos os zeros não triviais da função zeta de Riemann $\zeta(s)$ têm parte real igual a $1/2$. Na teoria dos números, isso implica que a distribuição dos números primos é tão regular quanto matematicamente possível, limitando o erro na contagem de primos $\pi(x)$ em torno da integral logarítmica $\text{Li}(x)$. Durante décadas, centenas de algoritmos da teoria dos números e da criptografia já *presumiam* a Hipótese de Riemann Generalizada (GRH) como verdadeira para justificar suas análises de tempo de execução, incluindo versões determinísticas do teste de primalidade de Miller-Rabin[^57] [^58].

Confirmar Riemann não entrega um algoritmo mágico para fatorar $N = p \cdot q$. O que a prova formal em Lean 4 fez foi transformar heurísticas antigas em teoremas sólidos. Para o RSA, o efeito prático foi zero. O que mudou de verdade foi a régua de quanto tempo um problema de 167 anos ainda consegue resistir quando a IA entra na sala com um verificador formal.

> [!NOTE] O lado humano da prova em Lean 4
> Como engenheiro, ver o Lean 4 mastigar 300 mil linhas de prova sem erro humano é bonito demais. Mas ver alguém que passou trinta anos cavando o mesmo túnel descobrir que uma máquina saiu do outro lado em semanas dá um frio seco no estômago de qualquer ofício técnico (o nosso incluso).

### Ato 5: Reticulados estruturados e o mal-entendido dos algoritmos galácticos

Para fechar novembro, no dia 30, depois de um briefing privado ao *Cryptographic Incident Response Group* (CIRG) em 16 de novembro, a Anthropic publicou um artigo de 283 páginas com um título que deveria ter acalmado os ânimos, mas que metade da internet leu pela metade: *Galactic quasi-polynomial quantum algorithms for integral and module lattices*.

O título já entrega duas palavras-chave decisivas: **galactic** e **quantum**.

Primeiro, o algoritmo é **quântico**, não clássico. Ele não roda em CPUs, GPUs ou ASICs convencionais; exige um computador quântico tolerante a falhas que ainda não existe. Segundo, ele é **galáctico** por definição: as constantes e os polinômios envolvidos são tão gigantescos que o algoritmo é impraticável para qualquer parâmetro real usado em ML-KEM ou ML-DSA. Terceiro, e esse ponto sumiu das manchetes sensacionalistas: **não houve nenhuma melhoria clássica** para reticulados nesse trabalho, e os resultados complementares na verdade **fortaleceram** a base teórica do LWE não estruturado.

Para deixar claro o que mudou e o que continuou de pé depois desses cinco atos, vale olhar a fotografia inteira lado a lado:

| Evento (Set-Dez/2026) | Clássico ou Quântico? | Concreto ou Assintótico? | O que mudou na prática | O que segue intacto |
|---|---|---|---|---|
| **RSA-260 e RSA-896 em GPUs** | Clássico (GNFS / CADO-NFS) | **Concreto** (2.048 GPUs, ~10 dias) | RSA-1024 entrou na zona de alcance prático de frotas de GPU | RSA-2048 e RSA-3072 seguem fora de alcance clássico hoje |
| **Seeds NIST (`lrand48()`)** | Clássico (busca forense) | **Concreto** (< 30 min com IA) | Encerrou a hipótese de *backdoor* nas sementes históricas das curvas NIST | A desconfiança estrutural sobre processos opacos de padronização |
| **Queda da ETH (`#3SAT`) + cascata** | Clássico | **Assintótico** (subexponencial, revisão em andamento) | Derrubou a ETH e abriu novas técnicas para fatoração, DLP e LWE | Não provou $P = NP$; não há quebra prática imediata de TLS 1.3 |
| **Prova de Riemann (Lean 4)** | Matemática pura (formal) | **Teórico** (~300k linhas verificadas) | Validou formalmente heurísticas como Miller-Rabin determinístico | Não quebra RSA, ECC nem reticulados |
| **Reticulados estruturados (283 págs.)** | **Quântico** | **Galáctico** (impraticável hoje) | Mostrou limite teórico novo para reticulados com estrutura algébrica | Zero melhoria clássica; LWE não estruturado saiu fortalecido |

> [!WARNING] O perigo da "sopa de manchetes"
> Juntar a prova de Riemann, a queda da ETH e o artigo quântico galáctico sobre reticulados na mesma frase cria a impressão falsa de que "a criptografia acabou". Na engenharia, misturar ameaças reais com marcos teóricos gera o pior resultado possível: paralisia. Se tudo parece quebrado ao mesmo tempo, o time de infraestrutura não sabe o que priorizar e acaba não fazendo nada. Olhe para a tabela acima: o único golpe clássico *concreto* em produção até novembro foi o RSA-896 em GPUs, que acelerou o enterro do RSA-1024. O resto são sinais de mudança no horizonte teórico, ainda sem impacto direto em sistemas bem configurados.

Em 2 de dezembro de 2026, a NSA entrou na conversa e tirou o assunto do quadro-negro na marra.


## A paranoia que tem lastro

Na segurança da informação, existe uma regra não escrita que evita muita ingenuidade: não é teoria da conspiração quando existe documento vazado, número de processo e histórico público de sabotagem.

A relação da comunidade de criptografia com a NSA (National Security Agency, dos Estados Unidos) sempre foi marcada por uma dupla missão que não fecha a conta. De um lado, a agência tem o mandato de proteger os sistemas de comunicação do governo estadunidense (missão defensiva). Do outro, ela tem o mandato de interceptar e decifrar comunicações de alvos estrangeiros (missão ofensiva, ou SIGINT). Quando os dois interesses colidem, não precisa fazer bolão: a missão ofensiva nunca perdeu uma reunião de orçamento.

O caso mais famoso é o **Dual_EC_DRBG**, um gerador de números pseudoaleatórios baseado em curvas elípticas empurrado pela NSA para dentro do padrão NIST SP 800-90A[^52] em 2006. Já em 2007, Dan Shumow e Niels Ferguson[^53] mostraram na conferência Crypto que, se quem escolheu os pontos $P$ e $Q$ da curva conhecesse a relação discreta entre eles ($P = e \cdot Q$), seria possível prever toda a saída futura do gerador a partir de um único bloco observado.

Os documentos vazados por Edward Snowden em 2013 confirmaram a suspeita: o programa **Bullrun** (*SIGINT Enabling*)[^16] torrava centenas de milhões de dólares por ano inserindo fraquezas em padrões criptográficos.

Em agosto de 2021, a mesma NSA publicou suas *Quantum Computing and Post-Quantum Cryptography FAQs*[^17], um documento que desencorajava o uso de esquemas híbridos (misturar criptografia clássica com pós-quântica) em sistemas de segurança nacional, recomendando esperar pelos padrões puros finais. Críticos como Daniel J. Bernstein e Tanja Lange passaram anos apontando[^18] [^19] [^20] que essa postura atrasou a proteção contra ataques de coleta antecipada (*Harvest Now, Decrypt Later*), deixando anos de tráfego criptografado expostos apenas a curvas clássicas de 256 bits.

### SafeCurves: o contraponto técnico contra a ingenuidade nas curvas NIST

Antes de entrarmos no alerta de dezembro de 2026, vale fazer um ajuste fino importante sobre o Ato 2. Quando o *bounty* de Filippo Valsorda revelou em outubro que as sementes das curvas NIST vieram de `lrand48()` com *timestamps* de 1997 e 1998, muita gente comemorou cedo demais: "Viu? Não tinha *backdoor*, as curvas do NIST são ótimas!".

É aqui que o projeto **SafeCurves** (`safecurves.cr.yp.to`)[^32], mantido por Daniel J. Bernstein e Tanja Lange há mais de uma década, oferece o contraponto adversarial mais sólido da literatura e mostra por que a desconfiança em relação às curvas NIST/NSA nunca foi *apenas* sobre a origem de uma semente SHA-1.

O SafeCurves divide a avaliação de uma curva elíptica em duas metades: **segurança contra ECDLP** (ataque matemático puro ao logaritmo discreto, como o método rho de Pollard[^33], transferências para corpos finitos e discriminantes complexos) e **segurança de implementação** (o quão fácil é escrever código em tempo constante sem vazar a chave por canais laterais ou casos de borda). A curva NIST P-256 passa nos critérios clássicos de ECDLP, mas **reprova** em quase toda a metade de segurança de implementação e transparência do SafeCurves:

- **Rigidez (*Rigidity*)**[^34]: O SafeCurves mostra que o processo "verificavelmente aleatório" via SHA-1 usado pelo NIST é **manipulável**. No trabalho **BADA55**[^35], Bernstein, Chou, Chuengsatiansup, Hülsing, Lambooij, Lange, Niederhagen e van Vredendaal demonstraram que, se um ator estatal conhecer uma classe secreta de curvas fracas (digamos, 1 em cada milhão de curvas), ele pode testar milhões de sementes plausíveis (inclusive frases aparentemente inocentes ou *timestamps*) até achar uma que gere uma curva vulnerável. Uma curva verdadeiramente **rígida**, como a Curve25519[^59], não usa sementes opacas: seus parâmetros são os menores números inteiros possíveis que satisfazem requisitos públicos de desempenho e segurança, sem espaço para "escolher a dedo".
- **Segurança do *Twist* (*Twist Security*)**[^36]: Toda curva elíptica possui uma "curva gêmea" chamada *twist* quadrático. Se uma implementação esquecer de validar se um ponto recebido pertence mesmo à curva original, um atacante pode enviar pontos do *twist*. Se o *twist* tiver ordem composta com fatores pequenos, o atacante extrai pedaços da chave privada via ataques de subgrupo pequeno. Curvas projetadas sob o SafeCurves exigem que *tanto a curva quanto o twist* tenham ordem segura.
- **Escadas de Montgomery (*Ladders*) e Completude (*Completeness*)**[^37]: Curvas na forma de Weierstrass curta (como P-256 e P-384) historicamente exigiam fórmulas de adição com casos excepcionais (somar um ponto a si mesmo, somar o ponto no infinito). Cada `if` no código é um convite a vazamento de tempo (*timing side-channel*) ou erro de implementação. Curvas de Montgomery e Edwards torcidas permitem fórmulas **completas** (sem exceções) e multiplicação escalar em uma única coordenada (*Montgomery ladder*) em tempo constante por construção.
- **Indistinguibilidade (*Indistinguishability*)**[^38]: Pontos de curvas padrão são facilmente distinguíveis de sequências aleatórias de bytes, o que facilita *fingerprinting* de tráfego por censores estatais. O SafeCurves avalia compatibilidade com mapeamentos como o **Elligator**, que disfarçam chaves públicas como ruído uniforme.

Agora, o contraponto adversarial também precisa valer **no sentido inverso** para não cairmos em dogma. A crítica do SafeCurves à P-256 foi formulada principalmente entre 2013 e 2015. Desde então, em 2015, Renes, Costello e Batina[^54] publicaram fórmulas de adição **completas** para curvas de ordem prima em forma de Weierstrass curta, e bibliotecas modernas de produção (OpenSSL 3.x, BoringSSL, Go `crypto/elliptic`, `aws-lc`) implementam P-256 em *assembly* de tempo constante com validação estrita de pontos. Em outras palavras: hoje, na prática, a P-256 em uma pilha TLS moderna não está caindo por falta de *Montgomery ladder*.

> [!IMPORTANT] Choque de Realidade: O paradoxo do SafeCurves diante do alerta de 2026
> E é exatamente isso que torna o alerta da NSA em dezembro de 2026 ainda mais intrigante. Se o problema da P-256 fosse apenas *rigidez de sementes* (derrubada em parte pelo `lrand48()`) ou *segurança de implementação* (mitigada nas bibliotecas modernas), a NSA teria recomendado migrar de P-256 para **Curve25519 / X25519**. Ela fez o oposto: colocou **P-256 e X25519/Ed25519 no mesmo balaio de 256 bits** e apontou **P-384** (outra curva NIST Weierstrass!) como ponte temporária. Isso reforça que o foco do PP-26-4956 não é o design de implementação do SafeCurves, mas o tamanho do grupo de 256 bits diante da nova fronteira de criptoanálise.

É com essa bagagem de desconfiança acumulada que a comunidade recebeu o documento **PP-26-4956** (*Immediate Actions to Push Toward Post-Quantum*), publicado pela NSA em **2 de dezembro de 2026**.

O alerta não veio no tom burocrático usual de "planeje sua migração para a próxima década". Ele trouxe **seis ações imediatas**, reforçou o marco da diretiva **CNSSP 15** para **1º de janeiro de 2027** e acelerou o ritmo rumo aos prazos da Ordem Executiva **EO 14412** (2030 e 2031). Até aí, nada de outro mundo: a migração pós-quântica já estava no calendário. O que fez o alarme tocar em todos os canais de criptografia foi a *assimetria* das recomendações.

A NSA sinalizou urgência para abandonar curvas elípticas de **256 bits** (como P-256, X25519 e Ed25519) e esquemas baseados em pareamentos (*pairings*). Ao mesmo tempo, manteve **P-384** e **RSA-3072** como pontes temporárias aceitáveis e, numa guinada de 180 graus em relação às FAQs de 2021, relaxou a restrição contra esquemas híbridos como `X25519MLKEM768`.

Filippo Valsorda fez a leitura forense desse quebra-cabeça em uma análise muito repercutida (`words.filippo.io/nsa-advisory`)[^21]. A lógica dele é direta e difícil de refutar: pense no que um computador quântico faz. Para o algoritmo de Shor, a diferença entre quebrar uma curva de 256 bits (P-256) e uma curva de 384 bits (P-384) ou um módulo RSA-3072 não é um abismo que justifique declarar emergência contra uma enquanto se usa a outra como ponte segura por mais quatro anos. Se a NSA tivesse descoberto em sigilo que um adversário (ou ela própria) construiu um computador quântico tolerante a falhas, o alerta teria condenado RSA-3072 e P-384 no mesmo parágrafo.

O fato de a agência mirar especificamente em curvas de 256 bits e *pairings*, preservando P-384 e RSA-3072 como abrigo provisório, aponta para outra direção: um **avanço matemático clássico** (ou o medo concreto de um avanço clássico iminente após a onda de artigos de outubro e novembro) que reduz a margem de segurança de grupos de 256 bits para abaixo do limiar de conforto de uma agência de inteligência, sem ainda derrubar grupos de 384 bits.

> [!WARNING] O que a NSA sabe (e o que ela provavelmente não sabe)
> Quando uma agência de inteligência emite um alerta ambíguo como o PP-26-4956, a primeira reação costuma ser imaginar o cenário extremo: "a NSA já tem uma máquina no porão de Fort Meade quebrando P-256 em tempo real". Pode até ter avanços internos que o público não viu, mas há uma hipótese muito mais pé no chão e igualmente grave: depois da queda da ETH em outubro e da enxurrada de artigos sobre ECDLP subexponencial, os analistas da NSA podem ter concluído que a margem de segurança de 128 bits das curvas de 256 bits deixou de ser garantida para segredos que precisam durar vinte anos. Agir por precaução institucional não exige que o ataque já rode em um laptop.

Logo depois do alerta da NSA, veio o segundo prazo concreto, desta vez dos navegadores. As equipes do **Chrome (versão 164)**, **Microsoft Edge** e **WebView2** anunciaram um prazo curto e concreto: a partir de **15 de março de 2027**, os navegadores passarão a exibir tela de bloqueio (*interstitial*) para certificados TLS públicos que encadeiem a qualquer autoridade certificadora raiz, intermediária ou *cross-certificate* cuja chave seja **ECDSA P-256** no Chrome Root Store.

Isso afeta a **WebPKI pública** (as CAs que estão no Chrome Root Store) e, por padrão, **não** quebra PKIs privadas corporativas instaladas via política interna de sistema operacional. Se Antônio opera uma CA interna na *Helios-9* usando P-256 para assinar certificados de serviços internos, o Chrome não vai derrubar a intranet dele em 15 de março de 2027.

Mesmo assim, o recado dos navegadores é claro: a era da P-256 como âncora de confiança de longa duração na web pública entrou em contagem regressiva.

Nesse ambiente carregado (ETH caindo, NSA disparando o PP-26-4956, Chrome marcando 15 de março de 2027), ganhou tração o boato viral da "máquina de IA que quebra P-256 em $$2^{86}$$ operações". A história se espalhou rápido: alguém pegou um ataque de raiz cúbica ($n^{1/3}$, que para $n \approx 2^{256}$ dá cerca de $$2^{85{,}3}$$, arredondado para $$2^{86}$$) e começou a dizer que curvas de 256 bits tinham caído de $$2^{128}$$ para $$2^{86}$$, entrando no alcance de data centers modernos.

Em **14 de dezembro de 2026**, Daniel J. Bernstein e Tanja Lange publicaram uma declaração oficial no **Project Bullrun** intitulada *Cube-root attacks*[^2] para desmontar o boato e, ao mesmo tempo, cobrar a NSA pela ambiguidade.

O argumento matemático de Bernstein e Lange é direto ao ponto. Eles lembraram que uma "máquina de raiz cúbica" que resolve logaritmos discretos em curvas de 256 bits em tempo $2^{86}$ já existia no papel há **quatorze anos**, no artigo deles de 2012 *Non-uniform cracks in the concrete*[^22]. Não precisou de IA de 2026 para inventar esse número.

O pulo do gato, que todo boato viral omitiu, é o **custo de pré-computação e armazenamento**. No modelo não-uniforme analisado em 2012, para reduzir o tempo online de cada quebra para cerca de $$2^{86}$$ operações, o atacante precisa primeiro construir uma tabela gigantesca através de uma fase de pré-computação que custa algo em torno de **$$2^{170}$$ operações**, armazenar essa tabela em uma memória de tamanho **$$2^{86}$$** e ainda pagar uma latência de **$$2^{86}$$** passos por chave.

Para ter noção da escala de $$2^{170}$$: a rede inteira do Bitcoin, somando todos os ASICs especializados do planeta rodando sem parar, faz algo na ordem de $$2^{93}$$ hashes por ano. Para chegar a $$2^{170}$$ operações, você precisaria de $$2^{77}$$ anos da rede inteira do Bitcoin. Isso é bilhões de bilhões de vezes mais tempo do que a idade do universo. Mesmo que você ignorasse a pré-computação, uma tabela de $$2^{86}$$ entradas de 32 bytes exigiria cerca de $$2{,}4 \times 10^{27}$$ bytes de armazenamento, um número tão absurdo que não cabe em toda a matéria sólida do sistema solar transformada em chips de memória.

##### Gráfico: A escala real da máquina de raiz cúbica

![Comparação em escala logarítmica entre o custo online de 2^86, a rede do Bitcoin, Pollard rho e a pré-computação de 2^170]({{ '/assets/images/posts/o-cerco-a-criptografia-moderna/raiz-cubica-escala.png' | relative_url }}){: .plot-invert }

> [!CAUTION] O truque de esconder o custo de pré-computação
> Sempre que alguém anunciar na internet que "quebrou uma curva de 256 bits em $2^{86}$ operações", procure imediatamente duas palavras no artigo: **pré-computação** e **memória**. Em criptoanálise não-uniforme, é trivial trocar tempo online por uma tabela pré-calculada impossível de construir. Dizer que um ataque leva $2^{86}$ passos depois de $2^{170}$ passos de preparação é como dizer que você consegue atravessar o oceano Atlântico em dez minutos, desde que primeiro construa uma ponte de titânio de cinco mil quilômetros e um trem a vácuo. O número da manchete é tecnicamente verdadeiro no modelo assintótico e inútil no mundo físico.

Bernstein e Lange não pararam na matemática e criticaram diretamente a comunicação da NSA. Classificaram o estilo do PP-26-4956 como **"gotas ambíguas de informação"** (*severely ambiguous drips of information*), um padrão perigoso que alimenta tanto o pânico infundado quanto a *panic fatigue* (fadiga de pânico), o ponto em que administradores cansados de alertas crípticos desligam o radar e param de ouvir avisos reais. E cobraram sem rodeios um pedido de desculpas da agência pela orientação de 2021 que bloqueou a adoção precoce de esquemas híbridos pós-quânticos (spoiler: não prenda a respiração esperando uma carta de desculpas de Fort Meade).

> [!TIP] Postura prática: paranoia útil versus histeria paralisante
> A postura saudável de engenharia diante de dezembro de 2026 é tratar alertas de agências como sinais de pressão política e risco estratégico, evitando tanto a confiança cega quanto o descarte automático. Se o Chrome marcou 15 de março de 2027 para bloquear CAs públicas P-256, você tem um prazo operacional real que independe de acreditar ou não nos bastidores de Fort Meade. Separe o que é especulação sobre armas matemáticas secretas do que é data de vencimento no seu navegador.

## Atores estatais contra mortais no modelo de ameaça

Depois de passar por algoritmos subexponenciais, provas em Lean 4, clusters de 2.048 GPUs e alertas da NSA, chega a hora da pergunta que realmente importa para quem mantém servidores de pé: **quem consegue atacar quem, e com quanto dinheiro?**

A pior armadilha em segurança da informação é desenhar a sua defesa como se todo atacante tivesse o mesmo orçamento, ou, no extremo oposto, desistir de se defender porque "se um Estado-nação quiser, ele entra". A realidade de 2026 é muito mais granulada do que isso, e a melhor forma de enxergá-la é colocar nossos personagens em cena.

Imagine quatro equipes operando infraestruturas bem diferentes:

1. **João**, engenheiro de confiabilidade na *Kurogane Dynamics*, uma fintech de pagamentos instantâneos que processa milhões de transações por dia usando TLS 1.3 na borda e certificados internos gerenciados via PKI própria.
2. **Maria**, arquiteta de segurança na *Vespera Orbital*, uma empresa de satélites de observação e telemetria cujos projetos de propulsão e chaves de comando precisam permanecer confidenciais por pelo menos quinze anos.
3. **Antônio**, administrador de sistemas na *Helios-9*, uma operadora de nuvem regional cheia de clientes legados que ainda rodam servidores Linux antigos, chaves SSH esquecidas em *bastions* e registros DKIM criados em 2016.
4. **Carlos**, pesquisador independente que colabora com projetos open source na *NeuraForge*, assina commits e pacotes com OpenPGP e mantém uma infraestrutura enxuta com orçamento contado.

Agora coloque do outro lado da mesa quatro perfis de adversários, dos mais comuns aos mais pesados:

- **Atacante oportunista comum:** um invasor sozinho ou em grupo pequeno, operando com servidores alugados, scripts automatizados e orçamento de alguns milhares de reais.
- **Crime organizado com infraestrutura:** grupos de *ransomware* e fraude financeira capazes de alugar algumas centenas de GPUs na nuvem por semanas, se o retorno financeiro compensar.
- **Corporação rival agressiva:** uma megacorporação com acesso a clusters de treinamento de IA (milhares de GPUs ociosas na madrugada), disposta a gastar centenas de milhares de dólares em espionagem industrial.
- **Estado-nação com orçamento de inteligência:** pense na *República de Veneza*, na *Prússia*, no *Império Austro-Húngaro*, no *Grão-Ducado da Moscóvia* ou em *Bizâncio*, cada um com capacidade de construir fazendas de ASICs sob medida, interceptar cabos submarinos e estocar petabytes de tráfego criptografado por décadas.

Olhe o que muda (e o que não muda) para cada um desses perfis após o último trimestre de 2026:

| Perfil do Atacante | Capacidade Real Pós-2026 | O que está em risco direto | O que continua fora de alcance |
|---|---|---|---|
| **Atacante oportunista** | Exploração de falhas de software, *phishing*, credenciais vazadas | Chaves fracas legadas (RSA-512, chaves vazadas em repositórios) | RSA-2048, P-256, P-384, X25519, ML-KEM |
| **Crime organizado** | Aluguel pontual de GPUs; engenharia social e *malware* | RSA-768, RSA-896 (se o alvo valer dezenas de milhares de dólares) | RSA-2048, curvas de 256 bits, PQC |
| **Corporação rival** | Clusters de 1.000 a 4.000 GPUs ociosas; agentes de IA para portar CADO-NFS | **RSA-1024** (em alvos de altíssimo valor com tempo de espera) | RSA-2048, P-256 (clássico hoje), P-384, híbridos PQC |
| **Estado-nação (*Prússia*, *Bizâncio*, *Veneza*)** | Interceptação em massa (HNDL), ASICs dedicados, pesquisa criptoanalítica sigilosa | **Tráfego HNDL sem PQC** (RSA-2048 e ECC clássica gravados hoje para decifrar no futuro); RSA-1024 em dias | Híbridos bem implementados (`X25519MLKEM768`), cifras simétricas de 256 bits (AES-256, ChaCha20) |

Perceba como o cenário fica imediatamente mais nítido quando você cruza o atacante com o prazo de validade do segredo.

Na *Helios-9*, o risco imediato de Antônio está naqueles três clientes antigos que ainda assinam e-mails com chaves DKIM **RSA-1024** e naquele balanceador de carga velho que negocia RSA-1024 em uma API esquecida. Depois que Stephen A. Weis quebrou RSA-896 em 10 dias com 2.048 GPUs ociosas, qualquer corporação rival bem financiada está a um passo de engenharia de transformar RSA-1024 em alvo viável. Antes de se preocupar com pós-quântica ou ETH, Antônio precisa de um inventário completo para matar tudo que tem menos de 2048 bits esta semana.

O cenário de João, na *Kurogane Dynamics*, gira em torno de prazo operacional. Os dados de transação financeira que passam pelo TLS da fintech têm valor crítico por horas ou meses, mas a empresa responde a navegadores e conformidade bancária.

Se a cadeia pública ainda depender de uma CA intermediária ECDSA P-256 no Chrome Root Store, a data está marcada na parede: **15 de março de 2027**. Habilitar troca de chaves híbrida (`X25519MLKEM768`) no TLS 1.3 da borda custa quase nada em latência e já protege contra coleta passiva feita pela *Capitania de São Vicente* ou pelo *Grão-Ducado da Moscóvia* em pontos de troca de tráfego.

Com Maria, na *Vespera Orbital*, o relógio corre diferente: é o problema clássico de **Harvest Now, Decrypt Later** (HNDL). Se o *Império Austro-Húngaro* gravar hoje o tráfego de telemetria e os projetos de engenharia usando apenas ECDHE P-256 puro, o adversário não precisa quebrar P-256 em dezembro de 2026. Ele só precisa guardar os pacotes em fita magnética ou disco frio e esperar cinco, oito ou dez anos, seja por um computador quântico maduro ou por uma otimização concreta dos algoritmos subexponenciais que apareceram em outubro.

```mermaid
sequenceDiagram
    participant M as Maria (Vespera Orbital)
    participant I as Império Austro-Húngaro (SIGINT)
    participant S as Servidor de Telemetria

    Note over M,S: Cenário 1: TLS 1.3 apenas com ECDHE P-256 (2026)
    M->>S: Handshake P-256 + projetos de propulsão
    I-->>I: Grava tráfego cifrado em disco frio (Harvest Now)
    Note over I: 2032-2035: Hardware quântico ou ataque clássico maduro
    I-->>I: Quebra chave P-256 gravada e lê os dados (Decrypt Later)

    Note over M,S: Cenário 2: TLS 1.3 híbrido X25519MLKEM768 (2026)
    M->>S: Handshake X25519 + ML-KEM-768
    I-->>I: Grava tráfego cifrado em disco frio
    Note over I: 2032-2035: Mesmo se X25519 cair, ML-KEM-768 segura a sessão
```

Para Maria, migrar para troca de chaves híbrida pós-quântica e elevar chaves de longa duração para P-384 (enquanto prepara ML-DSA) é requisito de sobrevivência do negócio.

E Carlos, na *NeuraForge*? Para um desenvolvedor individual, a chance de a *República de Veneza* gastar milhões de dólares em GPU para quebrar a chave OpenPGP dele é próxima de zero, a menos que ele mantenha um pacote crítico usado por metade da internet (caso em que um atacante estatal prefere invadir o notebook dele via *malware* do que fatorar uma chave de 4096 bits). Mesmo assim, chaves OpenPGP costumam viver cinco, dez ou quinze anos: se ele cifra arquivos pessoais sensíveis hoje com RSA-2048 ou Curve25519 pura e guarda esse backup na nuvem pública, está criando um alvo HNDL gratuito.

O gargalo comum entre João, Maria, Antônio e Carlos é a **inércia operacional**.

Mesmo que um algoritmo subexponencial leve mais cinco ou dez anos para sair do papel e virar ameaça concreta contra P-256 ou RSA-2048, o histórico da indústria mostra que nós levamos *uma década* para aposentar SHA-1 e TLS 1.0. A matemática nos comprou décadas de folga no passado; agora o prazo de transição encolheu. Quem não tem **cripto-agilidade** (a capacidade de inventariar, rotacionar e substituir algoritmos e cadeias de certificados sem derrubar a produção) corre mais risco de cair por um prazo de navegador ou por um certificado vencido esquecido em produção do que por um ataque matemático inédito.

E aqui vale o balde de água fria mais ácido do fim de ano. Em 19 de dezembro, Peter Gutmann publicou na lista `cryptography@metzdowd.com` o texto *Cryptography's Main-Character-Syndrome Problem*[^63] (o mesmo que já tinha chamado a criptoanálise quântica de "teoria das cordas da segurança" em *Why Quantum Cryptanalysis is Bollocks*[^64]) criticando a "síndrome de protagonista" da criptografia. Enquanto a Autoridade Holandesa de Proteção de Dados registrava mais de 500 vazamentos por ciberataque em uma única semana (contra 2.500 no ano inteiro anterior), atribuindo a disparada a agentes de IA explorando falhas comuns em escala[^65], as listas de criptografia empurravam a indústria a "estocar papel higiênico criptográfico" por causa de ameaças que invasores reais contornam sem esforço.

Até os próprios *preprints* citados no pânico entregavam o exagero. Gutmann apontou o artigo *Elliptic Curve Discrete Logarithms in L[1/2, 2] Time*, subido no HexagonMath em 16 de dezembro por Eike Kiltz[^66] com auxílio do OpenAI Codex 6.3: a página traz o aviso explícito de texto gerado por IA sem nenhuma parte verificada ou compreendida por humanos, e o próprio resumo admite que as constantes ocultas tornam o ataque impraticável para NIST P-256 e secp256k1. No mundo real, lembrou Gutmann, milhares de domínios passaram mais de uma década com chaves DKIM abaixo de 1024 bits (incluindo 18 organizações que publicaram a chave privada direto no DNS) sem que ninguém se desse ao trabalho de quebrá-las. Ele resumiu o quadro com uma frase ouvida numa conferência da OWASP: "ninguém nunca foi invadido por rodar TLS 1.0".

O diagnóstico do Gutmann acerta o alvo, mesmo quando ele exagera na dose.

Atacantes reais (agora com agentes de IA escalando o ataque) continuam entrando por falha de controle de acesso, injeção, má configuração e credencial vazada, sem dar a mínima se o seu handshake usa P-256 ou ML-KEM. Só não compro a provocação dele de estacionar em algoritmo de meio século atrás: o invasor comum pode não se importar com a sua curva elíptica, mas o Chrome 164 e o NIST se importam, e ignorar esse calendário derruba o seu serviço em produção.

> [!NOTE] Minha régua pessoal para não enlouquecer com modelo de ameaça
> Quando eu olho para um sistema meu ou de cliente, tento resistir à tentação de desenhar a arquitetura como se a *República de Veneza* estivesse estacionada na frente do data center com uma van de antenas. Na prática, 90% dos incidentes reais ainda entram por credencial vazada, chave esquecida e certificado vencido. Eu levo HNDL a sério onde o custo de mitigar é quase zero (como ligar `X25519MLKEM768` no proxy reverso) e guardo a energia pesada para matar legado fraco e automatizar rotação.

## Mão na massa com OpenSSL, cripto-agilidade e o fio da série

Teoria da complexidade e geopolítica de agências de inteligência são fascinantes, mas nenhuma delas renova um certificado vencido às três da manhã. Se você leu até aqui e está se perguntando o que fazer na segunda-feira quando abrir o terminal, vamos traduzir as seis frentes de ação do alerta PP-26-4956 e o prazo do Chrome em tarefas concretas de engenharia.

> [!TIP] Quer conferir a matemática dos gráficos no seu próprio ambiente?
> Todos os cinco gráficos deste artigo (GNFS, queda da ETH, algoritmos galácticos, impacto de Grover e a escala da raiz cúbica) foram gerados em PyTorch e estão reunidos no notebook [`o-cerco-a-criptografia-labs.ipynb`](/assets/notebooks/o-cerco-a-criptografia-moderna/o-cerco-a-criptografia-labs.ipynb){:download="o-cerco-a-criptografia-labs.ipynb"}. Baixe e rode no JupyterLab ou Google Colab se quiser mexer nos expoentes e testar outros cenários por conta própria.

O primeiro passo é inventário, antes de sair trocando algoritmo às cegas. Antes de discutir pós-quântica com a diretoria, descubra onde ainda existe RSA-1024 (em chaves DKIM, equipamentos de rede antigos, VPNs legadas ou certificados internos esquecidos), onde há cadeias TLS públicas ancoradas em CAs intermediárias ECDSA P-256 e quais sistemas de borda já rodam bibliotecas capazes de negociar grupos híbridos pós-quânticos.

```mermaid
flowchart TD
    INV["<b>1. Inventário (OpenSSL / SSH / DKIM)</b><br>Mapear chaves, CAs e bibliotecas em uso"]
    RSA{"Há chaves RSA-1024<br>ou menores?"}
    KILL["<b>Ação imediata</b><br>Substituir por RSA-2048+ ou ECDSA"]
    PKI{"Tipo de PKI?"}
    WEB["<b>WebPKI Pública</b><br>Auditar cadeia CA P-256 antes de 15/03/2027"]
    PRIV["<b>PKI Privada</b><br>Elevar novas CAs raiz/intermediárias para P-384"]
    HYB["<b>Borda TLS 1.3 e SSH</b><br>Priorizar X25519MLKEM768 e KEX híbrido"]

    INV --> RSA
    RSA -->|Sim| KILL
    RSA -->|Não| PKI
    KILL --> PKI
    PKI -->|Pública| WEB
    PKI -->|Interna| PRIV
    WEB --> HYB
    PRIV --> HYB

    class INV key;
    class RSA,PKI neutral;
    class KILL failure;
    class WEB warning;
    class PRIV info;
    class HYB success;

    linkStyle 1 stroke:#ef4444,stroke-width:2px;
    linkStyle 6,7 stroke:#22c55e,stroke-width:2px;
```

O segundo passo é **verificar o que a sua pilha local realmente suporta hoje**. Em ambientes Linux atualizados no final de 2026, o OpenSSL 3.6 já traz suporte nativo a algoritmos pós-quânticos padronizados pelo NIST (ML-KEM) e aos grupos híbridos que combinam curvas elípticas clássicas com reticulados. Veja a saída real no meu ambiente de testes:

```bash
$ openssl version
OpenSSL 3.6.5 29 Sep 2026 (Library: OpenSSL 3.6.5 29 Sep 2026)
```

Com o OpenSSL 3.6.5 instalado, você pode listar imediatamente os algoritmos de encapsulamento de chave (KEM) disponíveis no provedor padrão:

```bash
$ openssl list -kem-algorithms
  { 1.2.840.113549.1.1.1, 2.5.8.1.1, RSA, rsaEncryption } @ default
  { 1.2.840.10045.2.1, EC, id-ecPublicKey } @ default
  { 1.3.101.110, X25519 } @ default
  { 1.3.101.111, X448 } @ default
  { 2.16.840.1.101.3.4.4.1, id-alg-ml-kem-512, ML-KEM-512, MLKEM512 } @ default
  { 2.16.840.1.101.3.4.4.2, id-alg-ml-kem-768, ML-KEM-768, MLKEM768 } @ default
  { 2.16.840.1.101.3.4.4.3, id-alg-ml-kem-1024, ML-KEM-1024, MLKEM1024 } @ default
  X25519MLKEM768 @ default
  X448MLKEM1024 @ default
  SecP256r1MLKEM768 @ default
  SecP384r1MLKEM1024 @ default
```

Repare nas quatro últimas linhas dessa saída. `X25519MLKEM768` e `SecP384r1MLKEM1024` não são experimentos de laboratório que exigem compilar bibliotecas paralelas à mão: já estão no `@ default` do OpenSSL. Quando você habilita um grupo híbrido como `X25519MLKEM768` no seu proxy reverso (Nginx, HAProxy, Envoy ou Caddy compilado contra essa base), a troca de chaves TLS 1.3 combina o segredo compartilhado da curva clássica X25519 com o segredo encapsulado pelo ML-KEM-768. Para decifrar a sessão gravada, um adversário precisaria quebrar *ambos* os problemas matemáticos simultaneamente. Se amanhã sair um ataque clássico contra X25519, o ML-KEM-768 segura a porta; se daqui a cinco anos encontrarem uma falha estrutural no ML-KEM, o X25519 continua segurando contra atacantes clássicos.

O terceiro passo é **auditar e elevar chaves de longa duração**. Lembre do que vimos no alerta PP-26-4956 e no anúncio do Chrome 164: o foco imediato de risco está em curvas de 256 bits usadas em âncoras de confiança (CAs raiz e intermediárias) e em chaves que precisam sobreviver por muitos anos.

Na *Kurogane Dynamics*, se João precisa criar uma nova autoridade certificadora interna para substituir uma CA antiga em P-256, ele pode gerar e inspecionar a diferença entre uma chave P-256 e uma chave P-384 diretamente com `openssl genpkey` e `openssl pkey`. Primeiro, veja como aparece uma chave P-256 clássica quando inspecionada:

```bash
$ openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out /tmp/kurogane-p256.key
$ openssl pkey -in /tmp/kurogane-p256.key -noout -text_pub
Public-Key: (256 bit)
pub:
    04:3d:e0:19:e9:d0:73:87:a1:f0:d7:7d:06:50:0e:
    70:2b:5c:a0:7b:c3:08:64:f4:8e:ed:c6:a3:fa:f5:
    43:04:fd:41:4c:da:45:19:92:51:d0:b8:b4:f3:a8:
    7d:b9:5b:ec:c2:12:48:7c:7c:69:b7:38:dc:60:01:
    4c:d2:f2:d2:82
ASN1 OID: prime256v1
NIST CURVE: P-256
```

Agora compare com a geração da nova chave em **P-384** (`secp384r1`), que oferece 192 bits de segurança clássica contra o algoritmo rho de Pollard e serve como ponte recomendada enquanto os padrões de assinatura pós-quântica (como ML-DSA) amadurecem nos clientes e navegadores:

```bash
$ openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-384 -out /tmp/kurogane-p384.key
$ openssl pkey -in /tmp/kurogane-p384.key -noout -text_pub
Public-Key: (384 bit)
pub:
    04:4b:29:c8:91:56:d6:81:d6:0d:ae:1a:54:f2:f6:
    c6:62:53:3e:61:4a:36:e7:12:1f:4e:89:6c:d2:f4:
    c9:5c:e2:e2:8c:49:cc:ad:d7:b8:a9:f5:2e:76:c4:
    b7:7c:4b:d3:ce:06:47:d8:e3:12:6a:2a:d3:17:56:
    1d:07:df:40:72:f6:7f:66:ac:29:98:c5:1a:0e:49:
    2e:45:24:e2:3e:1f:c2:5f:8b:3a:89:91:25:5b:72:
    bf:7b:f2:50:66:34:ab
ASN1 OID: secp384r1
NIST CURVE: P-384
```

Com a chave P-384 em mãos, João pode emitir o certificado autoassinado da nova raiz interna da *Kurogane Dynamics* usando SHA-384 e conferir os metadados básicos e a extensão `Basic Constraints`:

```bash
$ openssl req -x509 -new -key /tmp/kurogane-p384.key -sha384 -days 3650 \
  -subj "/CN=Kurogane Dynamics Root CA G2/O=Kurogane Dynamics/C=BR" \
  -out /tmp/kurogane-ca.crt

$ openssl x509 -in /tmp/kurogane-ca.crt -noout -subject -issuer -dates -ext basicConstraints
subject=CN=Kurogane Dynamics Root CA G2, O=Kurogane Dynamics, C=BR
issuer=CN=Kurogane Dynamics Root CA G2, O=Kurogane Dynamics, C=BR
notBefore=Dec 25 15:20:09 2026 GMT
notAfter=Dec 22 15:20:09 2036 GMT
X509v3 Basic Constraints: critical
    CA:TRUE
```

Se você quiser auditar a cadeia TLS pública que o seu site serve hoje antes do prazo de 15 de março de 2027 do Chrome 164, o diagnóstico padrão é conectar com `openssl s_client -connect seu-dominio.com:443 -servername seu-dominio.com -showcerts`. Passe cada bloco `BEGIN CERTIFICATE` retornado por `openssl x509 -noout -subject -issuer -text` e confira o campo `ASN1 OID` para garantir que nenhuma CA intermediária ou raiz do seu provedor depende de ECDSA P-256.

Para quem usa automação ACME (como Let's Encrypt ou ZeroSSL), cheque também a configuração do cliente (Certbot, lego, acme.sh) e confirme que ele está solicitando cadeias compatíveis com as novas hierarquias em P-384 ou RSA-3072/4096 conforme as CAs públicas atualizam seus intermediários.

### O que acontece na prática quando o navegador bloqueia uma CA

Vale visualizar o que vai acontecer no dia 15 de março de 2027 para não subestimar o impacto operacional. Quando o Chrome 164 (ou o Edge e o WebView2 em aplicativos corporativos Windows) abrir uma conexão TLS com um servidor público, ele vai construir o caminho de validação do certificado folha até uma raiz confiável no Chrome Root Store. Se qualquer elo intermediário ou raiz dessa cadeia (incluindo *cross-certificates* usados para compatibilidade com sistemas antigos) tiver uma chave ECDSA P-256, o navegador não vai apenas exibir um ícone cinza discreto: ele vai travar o carregamento da página com uma tela inteira de bloqueio (*interstitial*).

Na *Kurogane Dynamics*, João não pode esperar o dia 14 de março para testar a troca. O fluxo seguro envolve três etapas simples: primeiro, verificar no painel da CA pública (ou no perfil do cliente ACME) se existe uma cadeia alternativa ancorada em RSA-4096 ou ECDSA P-384; segundo, publicar essa nova cadeia em um ambiente de homologação e validar com o `openssl s_client` e com builds Beta/Canary do Chrome; terceiro, monitorar clientes móveis antigos e integrações B2B que façam *certificate pinning* (uma prática que, aliás, deveria ter sido aposentada anos atrás justamente porque destrói a cripto-agilidade).

> [!CAUTION] Certificate pinning hardcoded quebra a migração
> Quem faz *pinning* hardcoded de chave de CA intermediária em aplicativo Android ou iOS sem mecanismo de atualização remota está prestes a descobrir da pior maneira por que a agilidade operacional importa mais do que qualquer debate sobre $P \neq NP$. Quando a CA pública rotacionar de ECDSA P-256 para P-384 ou RSA-4096 antes de março de 2027, o seu app vai simplesmente parar de conectar na própria API.

Na prática de operação diária, preparar a borda da *Kurogane Dynamics* para 2027 sem derrubar clientes legados exige separar duas camadas que muita equipe mistura na mesma reunião: **negociação de grupo na troca de chaves** e **assinatura da cadeia de certificados**. No proxy reverso (Nginx, HAProxy ou Envoy compilado contra OpenSSL 3.5+), João publica uma lista ordenada de grupos no TLS 1.3 colocando `X25519MLKEM768` na frente de `X25519` e `secp384r1`.

Navegadores modernos negociam o grupo híbrido pós-quântico sem qualquer mudança no certificado do servidor; clientes antigos ignoram o grupo que não conhecem e caem para `X25519` clássico sem erro de handshake. Já a troca da cadeia de certificados (sair de intermediárias ECDSA P-256 para P-384 ou RSA-4096) mexe na validação de confiança do cliente, exigindo teste prévio em homologação com inventário real de *User-Agents*, SDKs internos e webhooks de parceiros.

O mesmo raciocínio vale para o parque SSH da *Vespera Orbital*. Em vez de sair editando `sshd_config` às cegas em produção, Maria roda `ssh -G servidor.vespera.internal | grep kexalgorithms` a partir de uma estação padrão da equipe para ver exatamente qual ordem de troca de chaves o cliente OpenSSH está oferecendo, e cruza essa lista com os logs de conexão do servidor antes de desativar algoritmos antigos. Essa disciplina de inventário (medir primeiro, ativar híbrido em paralelo, só depois cortar o legado) custa uma tarde de engenharia e evita o tipo de incidente noturno que faz a diretoria perder a confiança em qualquer projeto de migração criptográfica.

### Três mundos de confiança: PKI/X.509, OpenSSH e OpenPGP

Mas criptografia aplicada não é só TLS de navegador. Três mundos de confiança reagem de formas bem diferentes ao cerco de 2026: **PKI/X.509 (TLS)**, **Certificados SSH** e **OpenPGP**.

Em **PKI e X.509**, que detalhei em {% include post-ref.html ref_id="pki-fundamentos" text="PKI e X.509 na prática" %}, o maior risco de curto prazo é a **rigidez da cadeia de confiança**. Certificados folha (os do seu servidor web) hoje costumam durar 90 dias ou menos e podem ser trocados em minutos se você tiver automação ACME.

O gargalo está no topo da pirâmide: CAs raiz e intermediárias embutidas em sistemas operacionais, contêineres antigos e dispositivos IoT que ninguém atualiza há quatro anos. É por isso que o Chrome 164 mirou nas CAs P-256.

Quem automatizou emissão e rotação de certificados dorme tranquilo; quem ainda copia arquivo `.pem` na mão via `scp` uma vez por ano vai passar sufoco.

O cenário do **OpenSSH** é muito mais amigável. No artigo sobre {% include post-ref.html ref_id="certificados-ssh" text="certificados SSH" %}, defendi certificados efêmeros de curta duração assinados por uma CA interna em vez de chaves estáticas eternas em `authorized_keys`.

Em 2026, essa arquitetura compensa em dobro. Primeiro, porque o OpenSSH moderno já negocia troca de chaves híbrida pós-quântica por padrão (`sntrup761x25519-sha512` e, nas versões mais recentes, `mlkem768x25519-sha256`), neutralizando ataques HNDL contra sessões SSH gravadas na rede. Segundo, porque certificados SSH de usuário com validade de 8 horas tornam quase irrelevante qualquer debate sobre chaves de identidade expostas por uma década.

O perigo real no SSH hoje continua sendo a chave RSA-1024 ou RSA-2048 esquecida em um servidor legado que ninguém rotaciona desde 2018.

Já no **OpenPGP / GnuPG**, o problema é estruturalmente mais delicado. Diferente do TLS e do SSH, que protegem sessões em trânsito com chaves efêmeras descartadas segundos depois, o OpenPGP é muito usado para criptografar **dados em repouso** (e-mails arquivados, backups, segredos de equipe) usando subchaves de criptografia de longa duração. Se Carlos criptografou um backup confidencial em 2024 usando uma subchave Curve25519 ou RSA-2048 pura e subiu esse arquivo para um bucket público, nenhuma atualização futura de biblioteca vai proteger aquele arquivo já gravado.

Para assinaturas de código e commits (onde o que importa é a autenticidade no momento da assinatura, e não a confidencialidade eterna), o risco HNDL não se aplica da mesma forma. Mas para confidencialidade de longo prazo em repouso, a migração para esquemas híbridos pós-quânticos ou cifras simétricas puras com chaves fortes (AES-256 / ChaCha20 com derivação de senha pesada) faz muito mais sentido do que confiar apenas em chaves assimétricas clássicas de 256 bits.

No terminal de Carlos na *NeuraForge* (com GnuPG 2.4.9), o primeiro passo é listar o chaveiro para caçar subchaves RSA-1024 ou antigas demais e, para backups frios que vão dormir anos na nuvem, cifrar diretamente com cifra simétrica AES-256 e derivação de chave com SHA-512:

```bash
$ gpg --version | head -n 2
gpg (GnuPG) 2.4.9
libgcrypt 1.12.5

# Audita chaves públicas e subchaves (verifique se ainda há rsa1024/rsa2048 antigas)
$ gpg --list-keys --keyid-format long

# Backup frio em repouso: cifra simétrica pura (AES-256 + S2K SHA-512)
$ gpg --symmetric --cipher-algo AES256 --s2k-digest-algo SHA512 \
  -o backup-neuraforge.tar.zst.gpg backup-neuraforge.tar.zst
```

Se quiser confirmar o algoritmo e a contagem de iterações S2K gravados no cabeçalho do arquivo cifrado, `gpg --list-packets backup-neuraforge.tar.zst.gpg` mostra na hora `cipher 9` (AES-256) e `hash 10` (SHA-512), sem depender de nenhuma chave assimétrica exposta a HNDL.

> [!TIP] Checklist enxuto de cripto-agilidade para começar esta semana
> 1. **Mate RSA-1024 imediatamente:** procure chaves DKIM, VPNs, certificados internos e chaves SSH abaixo de 2048 bits e agende a substituição.
> 2. **Audite sua cadeia TLS pública:** confira se o seu provedor de certificados ainda encadeia em CAs intermediárias ECDSA P-256 antes de 15 de março de 2027.
> 3. **Ative troca de chaves híbrida no TLS 1.3 e SSH:** priorize `X25519MLKEM768` na borda web e confirme que seus clientes e servidores OpenSSH negociam KEX híbrido pós-quântico.
> 4. **Eleve novas CAs privadas para P-384:** se for criar ou renovar uma PKI interna em 2027, não nasça preso em P-256.
> 5. **Automatize a rotação:** em vez de tentar adivinhar qual algoritmo vai cair em 2029, garanta que você consegue trocar todos os seus certificados em menos de 24 horas sem intervenção manual.

## O ultimato de 30 de dezembro: NSA, NIST e o novo relógio

Enquanto este artigo já estava fechado para subir na virada do ano, o dia 30 de dezembro de 2026 trouxe o desdobramento que tirou o alarme do começo do mês do terreno das indiretas. No mesmo dia, saíram um comunicado conjunto assinado por NSA, CISA, NIST, ONCD e ODNI[^60] e uma atualização nas páginas *Cryptographic Algorithm Transitions*[^61] e *Transition Timelines*[^62] no portal CSRC do NIST.

Quem achou que Washington recuaria depois da cobrança pública de Bernstein e Lange perdeu a aposta.

A nota das agências retoma a declaração de 2 de dezembro e a vincula à Ordem Executiva EO 14412 (*Securing the Nation Against Advanced Cryptographic Attacks*, assinada em junho de 2026). O recado ao setor privado é seco: o diagnóstico sobre os avanços matemáticos vindos de laboratórios de IA de fronteira continua de pé, a urgência subiu e, desta vez, a lista de algoritmos prioritários veio aberta.

Na primeira fila de remoção imediata entraram três peças que já faziam hora extra em ambientes legados: o velho DSA (*Digital Signature Algorithm*), os grupos Diffie-Hellman descontinuados (citando os grupos IKE 22, 23 e 24, figurinhas carimbadas de túneis IPsec/VPN com histórico ruim de geração de parâmetros) e a criptografia baseada em pareamentos de curvas elípticas (*pairing-based cryptography*). Na fila seguinte, de migração acelerada, veio o corte que atinge a infraestrutura atual: toda criptografia apoiada em curvas elípticas sobre corpos primos fora de P-384 e P-521, citando ECDH P-256, ECDSA P-256 e Ed25519 (sim, até o queridinho Ed25519 entrou no mesmo corte, para tristeza de quem passou a última década trocando chave RSA por ele no SSH).

Esse recorte fecha o diagnóstico forense que vimos lá em cima sobre o PP-26-4956 e o SafeCurves: a régua não mudou. P-384 e P-521 ficaram de fora da corrida de emergência; P-256 e Ed25519 caíram no mesmo cesto porque a linha de corte está no tamanho do grupo abaixo de 384 bits.

Do lado normativo, o portal *Cryptographic Algorithm Transitions*[^61] reúne a trilha técnica de migração do NIST para ML-KEM (FIPS 203), ML-DSA (FIPS 204) e SLH-DSA (FIPS 205), recomendando `ML-KEM-768` e `ML-DSA-65` como conjuntos de parâmetros padrão (e entregando o catálogo completo em JSON e CSV para quem quiser plugar as datas direto na automação de inventário). Mas o aviso mais duro está logo no topo da página *Transition Timelines*[^62]: o NIST declara que as datas publicadas ali **substituem as diretrizes anteriores da SP 800-131A e do NIST IR 8547**. Aquela janela antiga que falava em 2030 para descontinuação e 2035 para proibição geral caducou na canetada de 30 de dezembro.

Mesmo afirmando que avaliou as pesquisas recentes dos laboratórios de IA de fronteira e continua confiante nos seus padrões pós-quânticos, o NIST puxou o calendário inteiro para frente em quatro degraus. A partir de 30 de dezembro de 2026, curvas elípticas menores que 384 bits (incluindo P-256, Ed25519 e P-224) estão em desuso (*deprecated*), enquanto DSA e Diffie-Hellman/MQV de corpo finito com parâmetros do tipo FIPS 186 já estão proibidos (*disallowed*). Após 31 de dezembro de 2027, essas curvas menores que 384 bits passam a proibidas, restando apenas uso legado (verificar assinaturas antigas e recomputar chaves de dados já protegidos).

O aperto continua para os sobreviventes.

Após 31 de dezembro de 2028, os demais algoritmos de chave pública vulneráveis a quânticos (RSA de 2048 bits ou mais, P-384, P-521, Ed448 e Diffie-Hellman *safe-prime* de 2048+ bits) entram em desuso. E após 31 de dezembro de 2032, a proibição passa a ser geral para toda a criptografia de chave pública vulnerável a Shor. (Um alívio escondido nas notas da tabela oficial: mesmo depois de proibidos isoladamente, esses esquemas clássicos continuam aceitos como *um dos componentes* de trocas híbridas ou assinaturas duplas aprovadas, desde que combinados com um algoritmo PQC como `ML-KEM`, o que valida a aposta em híbridos como `SecP256r1MLKEM768` e `X25519MLKEM768`.)

Cruzando o prazo dos navegadores com os três documentos de 30 de dezembro, o calendário que abre 2027 fica assim:

| Data limite | Origem | O que entra no corte | Efeito prático na infraestrutura |
|---|---|---|---|
| **Imediato (30/12/2026)** | NIST Timelines / USG Joint Statement | DSA e DH/MQV de corpo finito (parâmetros FIPS 186) proibidos; curvas `< 384` bits (P-256, Ed25519) em desuso | Remoção imediata de DSA, IKE 22-24 e *pairings*; migração recomendada desde já para curvas `< 384` bits |
| **15/03/2027** | Chrome 164 / Edge / WebView2 | CAs raiz, intermediárias e *cross-certificates* ECDSA P-256 no Chrome Root Store | Tela de bloqueio (*interstitial*) em sites públicos com cadeia P-256 |
| **31/12/2027** | NIST Timelines | Curvas elípticas menores que 384 bits (P-256, Ed25519, P-224 etc.) | Proibidas para uso isolado (exceção apenas para uso legado ou como componente de híbrido com PQC aprovado) |
| **31/12/2028** | NIST Timelines (substitui IR 8547) | RSA `>= 2048`, P-384, P-521, Ed448 e DH *safe-prime* `>= 2048` | Entram em desuso (*deprecated*), antecipando em dois anos o antigo marco de 2030 |
| **31/12/2032** | NIST Timelines (substitui IR 8547) | Todos os algoritmos de chave pública vulneráveis a quânticos | Proibição geral a partir de 2033 (três anos antes do antigo horizonte de 2035), mantendo exceção para uso legado e híbridos |

Se antes alguém na sua empresa ainda olhava para o aviso do Chrome 164 achando que era problema restrito a certificado web público, o pacote de 30 de dezembro acabou com essa folga. O prazo de 31 de dezembro de 2027 no NIST bate em conformidade FIPS, bibliotecas criptográficas e infraestrutura interna. Na prática, isso acrescenta um adendo obrigatório ao checklist acima: além de matar RSA-1024 e auditar TLS, inclua no inventário da próxima semana os túneis IPsec/VPN (para varrer grupos IKE 22, 23 e 24), qualquer resquício de DSA ou *pairings*, e o mapeamento de onde Ed25519 ainda sustenta chaves de identidade de longa duração.

## Tempo se compra com engenharia

Os últimos noventa dias de 2026 deixaram um recado curto: a matemática não vai mais carregar sua infraestrutura nas costas por vinte anos.

Durante quarenta anos, nós nos acostumamos mal. Construímos uma internet inteira em cima de conjecturas não provadas ($P \neq NP$, ETH, dificuldade da fatoração, dificuldade do logaritmo discreto) e tratamos essas apostas como se fossem leis da termodinâmica. Quando a IA começou a acelerar a matemática formal, derrubar a ETH, portar o CADO-NFS para milhares de GPUs e resolver mistérios de trinta anos em meia hora, o susto foi proporcional ao tamanho da nossa complacência.

Na prática, a pilha criptográfica moderna segue de pé. A prova da Hipótese de Riemann em Lean 4 não quebrou o RSA. Os algoritmos quânticos para reticulados estruturados são galácticos e não melhoraram nenhum ataque clássico. A "máquina de $$2^{86}$$ operações" que viralizou em dezembro exige $$2^{170}$$ operações de pré-computação e mais memória do que existe matéria no sistema solar. E, mesmo com a queda da ETH abrindo portas teóricas novas para ataques subexponenciais, a distância entre um *preprint* assintótico e uma ferramenta capaz de abrir conexões TLS 1.3 em massa continua gigantesca.

O que acabou foi a margem de folga para deixar infraestrutura envelhecer sem manutenção.

O RSA-1024 morreu na prática em setembro. O Chrome marcou 15 de março de 2027 para aposentar CAs públicas P-256, e o NIST fechou o ano cravando 31 de dezembro de 2027 como linha de corte para curvas abaixo de 384 bits. A combinação de coleta antecipada (HNDL) com progresso matemático acelerado por IA significa que segredos de longa duração protegidos apenas por criptografia clássica de 256 bits não têm mais a garantia de vinte anos que tinham ontem.

Ignore o apocalipse de linha do tempo e desconfie de alerta críptico de agência. Inventarie suas chaves, mate o legado fraco, ligue híbridos pós-quânticos onde já estão prontos e automatize a rotação antes que a próxima quebra apareça. Porque ela vai aparecer, e a diferença entre um incidente contido e um fim de semana inteiro no Slack é conseguir trocar sua cadeia de certificados em horas, sem depender de heroísmo às três da manhã.

Se eu tiver que ser sincero neste último post do ano, fico dividido. Como alguém que se importa com privacidade e segurança, olho para o que vem pela frente e vejo tempos sombrios para a criptografia. A sensação de abrigo tranquilo que a matemática nos deu por décadas acabou, e defender sistemas vai ficar cada vez mais ingrato.

Ao mesmo tempo, o meu lado nerd de computação não consegue fingir tristeza por tudo. Cada barreira que cai na teoria da complexidade e cada demonstração que sai do papel é um salto absurdo para a ciência. A gente celebra a descoberta com uma mão e corre para trocar as chaves do servidor com a outra.

Pois, como diz o lema deste blog, se a criptografia fosse proibida, ~~fbzragr bf sbenf qn yrv grevnz cevinpvqnqr~~ somente os foras da lei teriam privacidade. Nós passamos décadas temendo o dia em que algum Estado tentaria proibir a matemática por decreto; o problema é que agora nem a própria criptografia está mais a salvo. Sem ela, o que sobra é um mundo de paredes de vidro. Bem-vindo a 2027.

## Referências

[^1]: **Disproof of a Flagship Hypothesis Leaves Computer Scientists Reeling** {*Quanta Magazine*, Erica Klarreich, 21/12/2026} ([Link](https://www.quantamagazine.org/disproof-of-a-flagship-hypothesis-leaves-computer-scientists-reeling-20261221/))
[^2]: **Cube-root attacks** {*Project Bullrun*, Daniel J. Bernstein & Tanja Lange, 14/12/2026} ([Link](https://projectbullrun.org/statements/20261214-cuberoot.html))
[^3]: **Reducibility among Combinatorial Problems** {*Complexity of Computer Computations*, Richard M. Karp, 1972} ([Link](https://link.springer.com/chapter/10.1007/978-1-4684-2001-2_9))
[^4]: **On the Complexity of k-SAT** {*Journal of Computer and System Sciences*, Russell Impagliazzo & Ramamohan Paturi, 2001} ([DOI](https://doi.org/10.1006/jcss.2000.1727))
[^5]: **Sub-exponential / Fine-grained Complexity Breakthrough (Oct 5, 2026)** {*arXiv*, Virginia Vassilevska Williams et al., 2026} ([Link](https://arxiv.org/abs/2610.06783v1))
[^6]: **Building Scientific Understanding with Academic Communities** {*OpenAI*, 2026} ([Link](https://openai.com/index/building-scientific-understanding-with-academic-communities/))
[^7]: **Sub-exponential Algorithms for #3SAT (Anthropic ETH Paper)** {*HexagonMath*, 2026} ([Link](https://hexagonmath.org/pdf/2610.00577v1))
[^8]: **Improved Exponential Algorithms for 3-SAT (1.307^n)** {*arXiv*, 2026} ([Link](https://arxiv.org/abs/2607.10697))
[^9]: **Follow-up Paper on Integer Factorization (2610.00600v1)** {*HexagonMath*, 2026} ([Link](https://hexagonmath.org/2610.00600v1))
[^10]: **Follow-up Paper on Number-Theoretic Algorithms (2610.00711v1)** {*HexagonMath*, 2026} ([Link](https://hexagonmath.org/2610.00711v1))
[^11]: **IACR ePrint 2026/3187: Discrete Logarithms and Sub-exponential Techniques** {*IACR ePrint Archive*, 2026} ([Link](https://eprint.iacr.org/2026/3187))
[^12]: **IACR ePrint 2026/3020: Cryptanalytic Implications of ETH Techniques** {*IACR ePrint Archive*, 2026} ([Link](https://eprint.iacr.org/2026/3020))
[^13]: **Fast ECDLP Preprint** {*GitHub*, Kaarel Kaarelson, 2026} ([Link](https://github.com/kaarelkaarelson/fast-ecdlp/blob/main/paper.pdf))
[^14]: **Sub-Exponential LWE Analysis** {*GitHub Pages*, Nigel Smart, 2026} ([Link](https://nigelsmart.github.io/Sub-Exp-LWE/main.pdf))
[^15]: **Riemann Hypothesis Formal Proof Update** {*Quanta Magazine*, 2026} ([Link](https://www.quantamagazine.org/update/169564/))
[^16]: **SIGINT Enabling Project / Bullrun Documents** {*Electronic Frontier Foundation (EFF)*, 2013/2014} ([Link](https://www.eff.org/files/2014/04/09/20130905-guard-sigint_enabling.pdf))
[^17]: **Quantum Computing and Post-Quantum Cryptography FAQs (Aug 2021)** {*NSA via Wayback Machine*, 2021} ([Link](https://web.archive.org/web/20210830074805/https://media.defense.gov/2021/Aug/04/2002821837/-1/-1/1/Quantum_FAQs_20210804.PDF))
[^18]: **Post-Quantum Cryptography: 32C3 Slides** {*PQCrypto*, Daniel J. Bernstein & Tanja Lange} ([Link](https://pqcrypto.eu.org/slides/32c3.pdf))
[^19]: **Post-Quantum Cryptography Talk (Feb 2016)** {*cr.yp.to*, Daniel J. Bernstein, 2016} ([Link](https://cr.yp.to/talks/2016.02.24/slides-djb-20160224-a4.pdf))
[^20]: **AWACS / Post-Quantum Transition Slides** {*PQCrypto*, Daniel J. Bernstein & Tanja Lange} ([Link](https://pqcrypto.eu.org/slides/awacs.pdf))
[^21]: **What to Make of the NSA Advisory** {*Filippo Valsorda*, Dez/2026} ([Link](https://words.filippo.io/nsa-advisory/))
[^22]: **Non-uniform cracks in the concrete: the power of free precomputation** {*IACR ePrint Archive*, Daniel J. Bernstein & Tanja Lange, 2012} ([Link](https://eprint.iacr.org/2012/318))
[^23]: **Which Problems Have Strongly Exponential Complexity? (Sparsification Lemma)** {*Journal of Computer and System Sciences*, Russell Impagliazzo, Ramamohan Paturi & Francis Zane, 2001} ([Link](https://www.sciencedirect.com/science/article/pii/S002200000191774X))
[^24]: **Strong computational lower bounds via parameterized complexity (k-Clique)** {*Journal of Computer and System Sciences*, Jianer Chen, Xiuzhen Huang, Iyad A. Kanj & Ge Xia, 2006} ([Link](https://www.sciencedirect.com/science/article/pii/S0022000006000468))
[^25]: **On the existence of subexponential parameterized algorithms (Vertex Cover)** {*Journal of Computer and System Sciences*, Liming Cai & David Juedes, 2003} ([Link](https://www.sciencedirect.com/science/article/pii/S0022000003000746))
[^26]: **On the Possibility of Faster SAT Algorithms (k-Dominating Set & SETH)** {*SODA 2010*, Mihai Pătrașcu & Ryan Williams, 2010} ([Link](https://dl.acm.org/doi/10.5555/1873601.1873687))
[^27]: **A new algorithm for optimal 2-constraint satisfaction and its implications (Orthogonal Vectors)** {*Theoretical Computer Science*, Ryan Williams, 2005} ([Link](https://www.sciencedirect.com/science/article/pii/S0304397505005438))
[^28]: **Edit Distance Cannot Be Computed in Strongly Subquadratic Time (unless SETH is false)** {*STOC 2015 / arXiv*, Arturs Backurs & Piotr Indyk, 2015} ([Link](https://arxiv.org/abs/1412.0348))
[^29]: **Tight Hardness Results for LCS and Other Sequence Similarity Measures** {*FOCS 2015 / arXiv*, Amir Abboud, Arturs Backurs & Virginia Vassilevska Williams, 2015} ([Link](https://arxiv.org/abs/1501.07053))
[^30]: **On the Quantitative Hardness of CVP** {*FOCS 2017 / arXiv*, Huck Bennett, Alexander Golovnev & Noah Stephens-Davidowitz, 2017} ([Link](https://arxiv.org/abs/1704.03928))
[^31]: **Fine-Grained Hardness of CVP(P): Everything that We Can Prove (and Nothing Else)** {*SODA 2018 / arXiv*, Divesh Aggarwal & Noah Stephens-Davidowitz, 2018} ([Link](https://arxiv.org/abs/1711.00544))
[^32]: **SafeCurves: choosing safe curves for elliptic-curve cryptography** {*cr.yp.to*, Daniel J. Bernstein & Tanja Lange} ([Link](https://safecurves.cr.yp.to/))
[^33]: **SafeCurves: ECDLP Security (Pollard's rho, Transfers, Discriminants)** {*cr.yp.to*, Daniel J. Bernstein & Tanja Lange} ([Link](https://safecurves.cr.yp.to/rho.html))
[^34]: **SafeCurves: Rigidity** {*cr.yp.to*, Daniel J. Bernstein & Tanja Lange} ([Link](https://safecurves.cr.yp.to/rigid.html))
[^35]: **How to Manipulate Curve Standards: A White Paper for the Black Hat (BADA55)** {*cr.yp.to*, Daniel J. Bernstein et al., 2015} ([Link](https://bada55.cr.yp.to/))
[^36]: **SafeCurves: Twist Security** {*cr.yp.to*, Daniel J. Bernstein & Tanja Lange} ([Link](https://safecurves.cr.yp.to/twist.html))
[^37]: **SafeCurves: Ladders & Completeness** {*cr.yp.to*, Daniel J. Bernstein & Tanja Lange} ([Link](https://safecurves.cr.yp.to/complete.html))
[^38]: **SafeCurves: Indistinguishability (Elligator)** {*cr.yp.to*, Daniel J. Bernstein & Tanja Lange} ([Link](https://safecurves.cr.yp.to/ind.html))
[^39]: **Generating Hard Instances of Lattice Problems** {*STOC 1996*, Miklós Ajtai, 1996} ([DOI](https://doi.org/10.1145/237814.237838))
[^40]: **On Lattices, Learning with Errors, Random Linear Codes, and Cryptography** {*STOC 2005 / JACM 2009*, Oded Regev, 2005/2009} ([DOI](https://doi.org/10.1145/1568318.1568324))
[^41]: **FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism Standard (ML-KEM)** {*NIST*, Ago/2024} ([DOI](https://doi.org/10.6028/NIST.FIPS.203))
[^42]: **FIPS 204: Module-Lattice-Based Digital Signature Standard (ML-DSA)** {*NIST*, Ago/2024} ([DOI](https://doi.org/10.6028/NIST.FIPS.204))
[^43]: **New Directions in Cryptography** {*IEEE Transactions on Information Theory*, Whitfield Diffie & Martin E. Hellman, 1976} ([DOI](https://doi.org/10.1109/TIT.1976.1055638))
[^44]: **A Method for Obtaining Digital Signatures and Public-Key Cryptosystems** {*Communications of the ACM*, Ronald L. Rivest, Adi Shamir & Leonard M. Adleman, 1978} ([DOI](https://doi.org/10.1145/359340.359342))
[^45]: **The Development of the Number Field Sieve** {*Lecture Notes in Mathematics*, Arjen K. Lenstra & Hendrik W. Lenstra Jr. (eds.), 1993} ([DOI](https://doi.org/10.1007/BFb0091534))
[^46]: **Elliptic Curve Cryptosystems** {*Mathematics of Computation*, Neal Koblitz, 1987} ([DOI](https://doi.org/10.1090/S0025-5718-1987-0866109-5))
[^47]: **Use of Elliptic Curves in Cryptography** {*CRYPTO '85*, Victor S. Miller, 1986} ([DOI](https://doi.org/10.1007/3-540-39799-X_31))
[^48]: **Monte Carlo Methods for Index Computation (mod p)** {*Mathematics of Computation*, John M. Pollard, 1978} ([DOI](https://doi.org/10.1090/S0025-5718-1978-0491431-9))
[^49]: **Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer** {*SIAM Journal on Computing*, Peter W. Shor, 1997} ([DOI](https://doi.org/10.1137/S0097539795293172))
[^50]: **The Complexity of Theorem-Proving Procedures** {*STOC 1971*, Stephen A. Cook, 1971} ([DOI](https://doi.org/10.1145/800157.805047))
[^51]: **A Fast Quantum Mechanical Algorithm for Database Search** {*STOC 1996*, Lov K. Grover, 1996} ([DOI](https://doi.org/10.1145/237814.237866))
[^52]: **NIST SP 800-90A Rev. 1: Recommendation for Random Number Generation Using Deterministic Random Bit Generators** {*NIST*, Jun/2015} ([DOI](https://doi.org/10.6028/NIST.SP.800-90Ar1))
[^53]: **On the Possibility of a Back Door in the NIST SP800-90 Dual Ec Prng** {*CRYPTO 2007 Rump Session*, Dan Shumow & Niels Ferguson, 2007} ([Link](https://rump2007.cr.yp.to/15-shumow.pdf))
[^54]: **Complete addition formulas for prime order elliptic curves** {*IACR ePrint Archive / EUROCRYPT 2016*, Joost Renes, Craig Costello & Lejla Batina, 2015/2016} ([Link](https://eprint.iacr.org/2015/1060))
[^55]: **People, Problems, and Proofs: Essays from Gödel's Lost Letter: 2010** {*Springer*, Richard J. Lipton & Kenneth W. Regan, 2013} ([DOI](https://doi.org/10.1007/978-3-642-41422-0))
[^56]: **CADO-NFS: An Implementation of the Number Field Sieve Algorithm** {*Inria*, Equipe CADO-NFS} ([Link](https://cado-nfs.gitlabpages.inria.fr/))
[^57]: **Riemann's Hypothesis and Tests for Primality** {*Journal of Computer and System Sciences*, Gary L. Miller, 1976} ([DOI](https://doi.org/10.1016/S0022-0000%2876%2980043-8))
[^58]: **Probabilistic Algorithm for Testing Primality** {*Journal of Number Theory*, Michael O. Rabin, 1980} ([DOI](https://doi.org/10.1016/0022-314X%2880%2990084-0))
[^59]: **Curve25519: New Diffie-Hellman Speed Records** {*PKC 2006*, Daniel J. Bernstein, 2006} ([DOI](https://doi.org/10.1007/11745853_14))
[^60]: **USG Follow-Up Joint Statement on Post-Quantum Cryptography** {*NSA / CISA / NIST / ONCD / ODNI*, 30/12/2026} ([Link](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4687735/usg-follow-up-joint-statement-on-post-quantum-cryptography/))
[^61]: **Cryptographic Algorithm Transitions** {*NIST CSRC*, atualizado em 30/12/2026} ([Link](https://csrc.nist.gov/projects/crypto-transitions))
[^62]: **Cryptographic Algorithm Transitions: Transition Timelines** {*NIST CSRC*, atualizado em 30/12/2026} ([Link](https://csrc.nist.gov/projects/crypto-transitions/timelines))
[^63]: **Cryptography's Main-Character-Syndrome Problem** {*Lista cryptography@metzdowd.com*, Peter Gutmann, 19/12/2026} ([Link](https://www.metzdowd.com/pipermail/cryptography/2026-December/039869.html))
[^64]: **Why Quantum Cryptanalysis is Bollocks** {*University of Auckland*, Peter Gutmann, 2025/2026} ([Link](https://www.cs.auckland.ac.nz/~pgut001/pubs/bollocks.pdf))
[^65]: **Aantal datalekken schiet omhoog door AI: ruim 500 in één week** {*NOS Nieuws*, 17/12/2026} ([Link](https://nos.nl/artikel/2644306-aantal-datalekken-schiet-omhoog-door-ai-ruim-500-in-een-week))
[^66]: **Elliptic Curve Discrete Logarithms in L[1/2, 2] Time** {*HexagonMath*, Eike Kiltz, 16/12/2026} ([Link](https://hexagonmath.org/2612.03048v1))
