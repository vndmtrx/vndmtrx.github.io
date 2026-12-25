---
layout: post
title: "DDD na prática: modelando o domínio antes de escrever código com IA"
subtitle: "Como Linguagem Ubíqua, Contextos Delimitados e Invariantes impedem que um agente transforme uma prancheta de papel em um CRUD caótico"
author:
  - "Eduardo N. S. R."
date: 2027-01-09 09:00:00 GMT-3
ref_id: aidlc-02-ddd-dominio
permalink: /tutoriais/ciclo-de-vida-ia/02-ddd-dominio/
category: Tutoriais
series: Ciclo de Vida de Software na Era da IA
tags: [DDD, Engenharia de Software, Arquitetura, IA]
cite: true
mermaid: true
published: true
---

Quando alguém decide substituir uma prancheta de papel por um aplicativo web, o primeiro impulso de quase todo desenvolvedor moderno é abrir o terminal, escolher um framework e pedir para um agente de IA gerar as tabelas `users`, `cars` e `trips`. Em cinco minutos a tela sobe, os botões funcionam e o banco aceita `INSERT`, `UPDATE` e `DELETE` sem reclamar de nada.

> [!NOTE] Nota da Série
> Este é o **Capítulo 02** da série [Ciclo de Vida de Software na Era da IA](/tutoriais/ciclo-de-vida-ia/), onde estudamos o Ciclo de Vida de Desenvolvimento de Software (SDLC) e suas disciplinas orientadas a artefatos na prática com agentes de IA. **Fase no AI-DLC:** Inception (Concepção). Os artefatos de domínio usados como laboratório neste post (glossário da Linguagem Ubíqua, Mapa de Contextos e invariantes) vivem na pasta `docs/ddd/` (tag `cap-02-ddd`) do repositório parceiro [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos).

Só que uma semana depois do primeiro carro sair da garagem, os problemas começam a estourar. Alguém registra uma viagem com quilometragem menor que a da semana passada, outro condutor abre duas viagens simultâneas no mesmo veículo porque o 4G falhou e ele clicou duas vezes no botão, e um terceiro apaga um abastecimento errado em vez de corrigir o histórico. No post anterior desta série, {% include post-ref.html ref_id="aidlc-01-dlcs-ao-ai-dlc" text="vimos como os ciclos de vida de software evoluíram até o AI-DLC" %} e por que acelerar a geração de código sem rigor de engenharia só produz bugs em alta velocidade. Hoje nós descemos do plano histórico para a bancada e abrimos a fase de **Inception** (Concepção) modelando o nosso projeto parceiro, o repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos)[^1], usando Domain-Driven Design (DDD).

{% include toc.html %}

## Por que começar pelo domínio e não pelo VS Codium

Peça a um modelo de linguagem para construir qualquer aplicação de negócio sem explicar as regras do problema e observe o resultado. Ele entrega o que existe na média estatística do GitHub: um CRUD relacional clássico com autenticação local, meia dúzia de tabelas cheias de colunas anuláveis e endpoints REST aceitando `PUT` e `DELETE` em cima de tudo.

O modelo não errou por maldade. Ele acertou em cheio a mediana da internet.

O problema é que a mediana da internet não conhece a realidade operacional de quem vai usar o sistema. Quando você começa pelo esquema do banco de dados ou pela lista de telas, você está fazendo *Data-Driven Design*: molda o software em torno de linhas editáveis em tabelas, tratando regras de negócio como meras validações de formulário espalhadas entre o frontend e o controlador HTTP.

Em 2003, Eric Evans publicou *Domain-Driven Design: Tackling Complexity in the Heart of Software*[^2] com uma tese que envelheceu ainda melhor na era dos agentes autônomos. A complexidade real de um sistema raramente mora na sintaxe da linguagem ou na escolha do ORM; ela mora no **domínio**, ou seja, no conjunto de regras, restrições físicas, vocabulário e exceções do problema que o software precisa resolver.

Na prática, o DDD funciona como um freio de mão antes do código. Antes de discutir se o backend será em Python, Go ou TypeScript, você precisa responder a três perguntas secas:

- Quais palavras descrevem o problema sem ambiguidade?
- Onde termina a responsabilidade do núcleo do sistema e onde começam os sistemas externos?
- Quais regras são invioláveis, não importa quem aperte o botão ou qual tela esteja aberta?

Para um desenvolvedor humano trabalhando sozinho, pular essas três perguntas já custa caro. Para um agente de IA que escreve 400 linhas de código em vinte segundos, pular essas perguntas é fatal: o agente preenche cada lacuna de ambiguidade com suposições genéricas, e você passa o resto do mês caçando desvios silenciosos.

## A prancheta de papel como fonte de verdade

Antes de desenhar qualquer caixinha de arquitetura, precisamos olhar para o objeto físico que o `a-que-ponto-chegamos` vai substituir.

Em muitas frotas compartilhadas de uso interno, cada veículo carrega uma prancheta com folhas impressas. Quem retira o carro anota nome, data, hora, destino e a quilometragem do hodômetro no painel. Quando abastece, anota litros, valor e hodômetro do momento. Quando devolve o carro, registra a quilometragem final.

Parece trivial no papel, até você ver o que acontece na vida real. A folha molha na chuva, rasga, some no porta-luvas ou acumula rasuras ilegíveis. Pior: quando a folha some ou alguém esquece de preencher por três dias, a pessoa imprime uma folha nova e preenche tudo de memória na sexta-feira à tarde. Os números deixam de bater com a fatura do cartão de abastecimento, ninguém sabe exatamente quem estava com o carro na quarta-feira de manhã e a auditoria vira um exercício de adivinhação.

Nosso objetivo com o `a-que-ponto-chegamos` é contido de propósito. Nada de inflar escopo para virar ERP.

Um QR Code colado no painel do carro leva o condutor direto para o perfil daquele veículo em um aplicativo web *mobile-first*, onde ele entra com a credencial corporativa que já possui no diretório LDAP da organização e faz os lançamentos no instante em que os fatos acontecem. O celular também entra com um papel específico de auditoria: no momento do registro, o navegador tenta capturar a posição aproximada via Geolocation API[^3] (latitude, longitude e margem de erro em metros), não para rastrear o carro segundo a segundo no mapa, mas para gerar uma evidência de telemetria que desestimule lançamentos forjados de casa horas depois da viagem.

Olhar para esse cenário revela restrições físicas que nenhum CRUD genérico prevê:

1. **Sol forte e uso com uma mão:** o condutor está parado no estacionamento ou no posto de combustível, muitas vezes segurando a chave ou o comprovante. A interface não pode exigir digitação longa nem botões minúsculos.
2. **Garagem subterrânea sem GPS:** se o carro estiver no subsolo, o GPS do celular vai falhar ou devolver uma precisão horrível. O sistema **não pode** travar a saída do carro por falta de sinal; ele precisa registrar o fato e marcar a leitura de GPS como degradada ou indisponível para a auditoria ver depois.
3. **4G intermitente:** o condutor pode clicar em "Registrar Saída" no momento em que o sinal oscila. Se o aplicativo tentar reenviar o pedido quando a conexão voltar, o backend não pode criar duas saídas duplicadas.
4. **Abastecimento para conferência, não para contabilidade:** o valor pago no posto entra no registro apenas para cruzar depois com o extrato do cartão de abastecimento. Não existe plano de contas, centro de custo, emissão de nota fiscal nem depreciação de ativo.

Delimitar o que está **fora** do escopo é tão importante quanto listar o que está dentro. No `a-que-ponto-chegamos`, deixamos explicitamente de fora rastreamento contínuo, integração com porta OBD-II, roteirização curva a curva, controle de multas e manutenção preventiva. Sem essa cerca elétrica, qualquer conversa com um agente de IA tende a escorregar para "vamos adicionar um dashboard de manutenção preditiva e cálculo de depreciação".

Não vamos. Nosso domínio é um livro de bordo confiável. Ponto final.

## A entrevista de domínio: o que muda quando você pergunta ao cliente

Existe um motivo prático para insistir na colaboração direta com o especialista de domínio em vez de deixar o desenvolvedor adivinhar regras no silêncio do escritório. Um controle de frota não é só um conjunto de registros; na definição clássica de Ian Sommerville, é um **sistema sociotécnico**[^13], em que pessoas reais operam sob pressa, chuva, esquecimento e regras organizacionais. Antes de congelar qualquer diagrama, vale colocar na mesa o que qualquer engenheiro assumiria por reflexo ao ouvir "vamos substituir a prancheta de papel do carro": que todo carro sai sem reserva, que quem faz login no app é sempre quem está dirigindo, que uma viagem esquecida aberta deve bloquear a próxima saída, que um hodômetro menor que o anterior precisa travar o lançamento, que só combustível entra na conta e que o próprio usuário pode corrigir um erro de digitação depois.

Quando sentamos em uma rodada de perguntas diretas (no papel de analista interrogando o cliente) para estressar cada caso de borda do domínio, o resultado derrubou quase todas essas suposições de uma vez.

A primeira suposição que caiu foi achar que todo carro sairia do pátio sem vínculo prévio. Na conversa, apareceu um modelo **híbrido**: existem carros de viagem que saem ligados a uma reserva feita por fora, e existem carros alocados em setores que o pessoal pega de forma avulsa quando precisa. Não vamos construir um módulo de reservas agora para não inflar o escopo, mas o domínio precisa carregar uma `ReferenciaReserva` opcional e vincular o uso avulso ao **Setor** do veículo.

A segunda virada veio da cena mais banal de qualquer estrada: duas pessoas viajando juntas. Para evitar que quem dirige se distraia com o celular, o passageiro pode abrir o aplicativo com a própria conta LDAP e fazer o lançamento. Isso nos obrigou a separar dois papéis que antes pareciam um só: o **Autor do Lançamento** (quem autenticou no LDAP e apertou o botão) e o **Condutor Habilitado** (quem está de fato ao volante, validado contra o cadastro de condutores habilitados).

O terceiro choque foi o do esquecimento humano.

A intuição clássica de desenvolvedor é travar a tela com uma mensagem de erro bloqueante quando o condutor anterior esqueceu de registrar a chegada. A resposta do domínio foi mais inteligente: não trave o próximo condutor no pátio. Ao registrar uma nova saída com viagem ainda aberta, o próprio agregado encerra a viagem anterior com uma `ChegadaRegistrada` marcada como automática (usando o hodômetro da nova saída) e dispara uma orientação **educativa**, nunca punitiva, para lembrar o condutor anterior de fechar suas viagens.

Na mesma rodada, descobrimos que o posto de combustível não é o único evento financeiro de estrada: além do **Abastecimento** (que pode ocorrer a qualquer momento e exige hodômetro, litros, valor pago e preço por litro, enquanto o cupom físico segue para a prestação de contas), o **Pedágio** também entra como evento oficial do livro de bordo.

O ponto mais revelador, porém, surgiu quando testamos a regra do hodômetro. E se o condutor anterior digitou `58000` por engano quando o painel marcava `48000`, e agora você pega o carro lendo `48120`? Bloquear o lançamento travaria a frota; avisar o novo condutor exporia o erro do colega sem necessidade. A solução real do domínio separa operação de auditoria: o condutor atual registra `48120` normalmente, sem ver o erro anterior, enquanto o sistema emite um alerta de invariante notificando o condutor anterior para justificar o lançamento junto ao **Setor de Gestão da Frota**, que faz a correção.

Essa governança amarrou também a regra de retificação: condutores nunca editam nem retificam lançamentos depois de confirmados, para não abrir margem para aquela maquiada criativa no histórico depois que o leite já derramou. Para evitar erro de digitação antes de gravar, o aplicativo usa duas telas: preenchimento e confirmação explícita, avisando que dali pra frente qualquer correção exige acionar o Setor de Gestão da Frota, o único com permissão para emitir uma `Retificacao` no ledger. Vai gerar um certo estresse inicial no setor de transportes? Quase certo que sim, e validamos depois se eles vão querer aliviar a trava (assumindo o risco). Por fim, ficou cravado que tanto o GPS quanto o horário oficial do servidor (nunca o relógio do celular, porque ninguém confia em relógio de cliente) entram apenas como telemetria passiva de auditoria na primeira versão, sem geofence nem bloqueio funcional.

Nenhuma IA do mundo teria adivinhado essas sete nuances sozinha a partir de um prompt de duas linhas.

## Linguagem Ubíqua: matando a tradução simultânea

Uma das fontes mais comuns de defeito em software não é erro de algoritmo, mas tradução simultânea mal feita. A equipe de operações fala em *condutor*, *saída*, *chegada*, *abastecimento* e *retificação*. O desenvolvedor abre o editor e cria `User`, `Booking`, `CheckIn`, `Expense` e `EditRecord`.

Toda vez que um requisito chega, alguém precisa traduzir mentalmente do vocabulário do pátio para o vocabulário do código. Quando você coloca um agente de IA no meio dessa ponte, a distorção dobra: o agente lê `Expense` e começa a sugerir categorias contábeis, impostos e reembolso; lê `Booking` e inventa um calendário de reservas antecipadas com conflito de horários que ninguém pediu.

A vacina contra isso no DDD chama-se **Linguagem Ubíqua** (*Ubiquitous Language*)[^4].

A regra é direta e sem rodeios: o mesmo conceito precisa carregar o mesmo nome na conversa com quem opera a frota, na documentação, nos testes automatizados e nas classes do código-fonte. Se o negócio chama o histórico imutável do carro de **Livro de Bordo**, o código não chama de `TripHistoryTable`; se o negócio não permite apagar um erro e exige um novo lançamento corretivo chamado **Retificação**, não existe método `updateTrip()` nem `deleteFueling()` em lugar nenhum do repositório.

No repositório `a-que-ponto-chegamos`, já versionamos esse glossário em `docs/ddd/ubiquitous-language.md`. Vale olhar com calma para os termos centrais que escolhemos e, principalmente, para os falsos cognatos que banimos:

| Termo oficial | Papel no domínio | Termos banidos |
| :--- | :--- | :--- |
| **Veículo** | Automóvel da frota compartilhada, vinculado a um **Setor** (ou pool de viagens) e identificado pela placa e pelo QR Code físico no painel. | `Asset`, `Equipamento` |
| **Condutor Habilitado** | Pessoa cadastrada e habilitada a dirigir veículos da frota; responde pelo deslocamento. | `User` genérico, `Motorista` |
| **Autor do Lançamento** | Pessoa autenticada via LDAP que submeteu o evento no app; pode ser o próprio condutor ou um passageiro/carona. | `Condutor` (nem sempre coincidem) |
| **Setor de Gestão da Frota** | Equipe responsável por auditar divergências, orientar condutores e emitir eventos de **Retificação**. | `Admin` genérico |
| **Livro de Bordo** | Sequência cronológica e *append-only* de eventos de um único Veículo; a versão digital da prancheta. | `TripTable`, `Log` |
| **Viagem** | Deslocamento sob responsabilidade de um Condutor Habilitado, ligado a uma **Referência de Reserva** externa ou a um **Uso Setorial** avulso. | `Booking`, `Route` |
| **Saída** | Evento que abre uma Viagem com origem, destino previsto, **Hodômetro** inicial, **Referência de Reserva** opcional e **Telemetria de Auditoria**. | `CheckOut`, `Reserva` |
| **Chegada** | Evento que encerra a Viagem aberta (`MANUAL` ou `AUTOMATICA_POR_NOVA_SAIDA`) com **Hodômetro** final e **Telemetria de Auditoria**. | `CheckIn`, `Close` |
| **Abastecimento** | Evento registrável a qualquer momento com **Hodômetro**, litros, valor pago e preço por litro (cupom físico segue para prestação de contas). | `Expense`, `NotaFiscal` |
| **Pedágio** | Evento registrável a qualquer momento para compor a trilha de prestação de contas na estrada. | `Despesa` genérica |
| **Retificação** | Novo evento *append-only* emitido **exclusivamente pelo Setor de Gestão da Frota** para corrigir um evento anterior sem apagar o histórico. | `Update`, `Delete` |
| **Hodômetro** | Quilometragem inteira acumulada no painel do Veículo. | `Distance`, `KmRodado` |
| **Telemetria de Auditoria** | Horário oficial **do servidor** (nunca do celular) e **Leitura GPS** passiva (`CAPTURADA`, `INDISPONIVEL`, `NEGADA`). | `Tracking`, `Location` |

Repare na diferença sutil entre **Condutor** e *Motorista*. Em muitas organizações, quem dirige o carro compartilhado não tem o cargo formal de motorista; é um técnico, analista ou gestor em deslocamento de serviço. Chamar a entidade de `Motorista` induz restrições erradas (como exigir categoria especial ou escala de plantão). Chamar de `User` é vago demais e mistura o ator de negócio com o registro técnico de autenticação. **Condutor** acerta o papel exato no contexto do Livro de Bordo.

A mesma precisão aparece em **Hodômetro** versus *Distância*. O que o condutor lê no painel do carro é o valor absoluto acumulado (por exemplo, `48320 km`), não quantos quilômetros ele acha que rodou. A distância percorrida de uma viagem é um dado **derivado** (`hodometro_chegada - hodometro_saida`), nunca um campo digitado na mão. Se o modelo aceitar distância digitada, você abre a porta para divergência matemática entre o painel e o sistema.

> [!TIP] Glossário vivo como guarda-corpo do agente
> Versione o glossário da Linguagem Ubíqua dentro do próprio repositório (como fizemos em `docs/ddd/ubiquitous-language.md`). Quando um agente de IA lê esse arquivo antes de gerar código, a taxa de nomes inventados e abstrações fora de contexto despenca.

## Contextos Delimitados e o Mapa de Contextos

Um erro clássico de quem começa a estudar DDD é tentar desenhar um modelo único e gigante que unifique a organização inteira. Se você tentar fazer uma única classe `Veiculo` servir ao mesmo tempo para o cadastro patrimonial, para a manutenção mecânica, para a auditoria financeira e para o livro de bordo do pátio, essa classe vai virar um monstro com oitenta atributos e zero coesão.

O DDD resolve isso com **Contextos Delimitados** (*Bounded Contexts*)[^5]. Cada contexto define uma fronteira explícita dentro da qual um modelo específico e uma Linguagem Ubíqua específica fazem sentido.

Mesmo em um sistema enxuto como o `a-que-ponto-chegamos`, misturar tudo num bloco monolítico sem fronteiras gera acoplamento doloroso. O exemplo mais gritante é a autenticação via LDAP. O diretório corporativo usa conceitos próprios: *Distinguished Name* (`dn`), `ou`, `uid`, `cn`, grupos POSIX, políticas de senha e timeouts de conexão TCP. Nada disso tem relação com a regra de que o hodômetro de um carro não pode andar para trás.

Se o seu código de domínio importar uma biblioteca de cliente LDAP diretamente para descobrir quem é o condutor, você acabou de contaminar o núcleo do sistema. A partir desse instante, fica difícil rodar testes rápidos de regra de negócio sem subir um servidor LDAP de mentira ou encher o código de *mocks* frágeis de rede.

Separamos o `a-que-ponto-chegamos` em quatro Contextos Delimitados claros, classificados segundo a taxonomia estratégica do DDD (Core, Supporting e Generic):

```mermaid
flowchart TD
    subgraph CORE["Core Domain"]
        LB["Livro de Bordo<br/>(Saída, Chegada, Abastecimento, Pedágio, Retificação)"]
        INV["Regras do Ledger<br/>(Append-Only, Fechamento Automático, Divergência)"]
        LB --> INV
    end

    subgraph IDENT["Generic Subdomain"]
        LDAP["Diretório Corporativo<br/>(LDAP externo)"]
        ACL["Camada Anticorrupção (ACL)<br/>traduz para IdentidadeAutor + Perfil Gestão"]
        LDAP --> ACL
    end

    subgraph FROTA["Supporting Subdomain"]
        CAD["Cadastro de Frota e Condutores<br/>(Veículos, Setores, Condutores Habilitados)"]
        QR["Mapeamento QR Code<br/>(token físico -> veiculo_id)"]
        CAD --> QR
    end

    subgraph AUDIT["Supporting Subdomain"]
        EXT["Extrato e Prestação de Contas<br/>(Abastecimento, Pedágio, Telemetria)"]
        NOTIF["Notificações e Governança<br/>(Educativo + Divergência para Gestão)"]
        EXT --> NOTIF
    end

    ACL -->|"IdentidadeAutor"| LB
    QR -->|"veiculo_id + condutor habilitado"| LB
    LB -->|"Eventos do Ledger (somente leitura)"| EXT
```

Olhe para as setas desse Mapa de Contextos. Cada fronteira cumpre um papel prático na engenharia do projeto:

1. **Livro de Bordo (*Core Domain*):** é onde mora o valor real do sistema. Se o Livro de Bordo falhar em manter a integridade cronológica, o projeto inteiro perde a razão de existir. É aqui que investimos o maior rigor de modelagem e testes.
2. **Identidade e Acesso (*Generic Subdomain*):** autenticar pessoas contra um diretório corporativo é um problema resolvido e genérico. Colocamos uma **Camada Anticorrupção** (*Anti-Corruption Layer*, ou ACL)[^9] na fronteira. A ACL fala o protocolo feio do LDAP de um lado e devolve para o Livro de Bordo um Objeto de Valor limpo, `IdentidadeAutor`, contendo apenas `autor_id`, `nome_exibicao` e se o usuário pertence ao Setor de Gestão da Frota.
3. **Cadastro de Frota (*Supporting Subdomain*):** mantém a lista de veículos ativos e traduz o identificador impresso no adesivo de QR Code do painel para um `veiculo_id`. O Livro de Bordo só precisa saber se o veículo existe e está ativo.
4. **Auditoria e Conferência (*Supporting Subdomain*):** consome os eventos gravados pelo Livro de Bordo em modo **estritamente somente leitura**. É nesse contexto que um auditor cruza os eventos de `Abastecimento` com a fatura mensal do cartão corporativo ou filtra lançamentos cuja `LeituraGps` veio marcada como `INDISPONIVEL`. A Auditoria nunca escreve diretamente nas tabelas do Livro de Bordo.

Separar esses quatro contextos não significa que vamos subir quatro microsserviços num cluster Kubernetes com Kafka no meio só para registrar quilometragem de carro (por favor, não faça isso). Um **monólito modular**[^10] com pastas e interfaces bem delimitadas entrega 100% dos benefícios arquiteturais do DDD sem transformar uma prancheta digital num pesadelo operacional.

Contexto Delimitado é fronteira lógica de modelo, não desculpa para multiplicar containers.

> [!TIP] Mas Dudu, separar quatro contextos e seis objetos de valor não é exagero para substituir uma prancheta?
> Seria, se você transformasse cada caixinha do diagrama em um repositório separado, um microsserviço com fila própria e vinte interfaces de abstração sem consumidor real. Em um monólito modular, essas fronteiras custam quase zero: são pastas, pacotes e contratos claros dentro do mesmo projeto. O preço de não desenhar essas cercas aparece na segunda semana, quando o agente de IA mistura regra de LDAP com cálculo de hodômetro e você não consegue testar uma coisa sem subir a outra.

## Modelagem tática: Agregados, Entidades e Objetos de Valor

Com o mapa estratégico de pé, descemos para o que o DDD chama de **modelagem tática**[^6]: os blocos de construção dentro do nosso *Core Domain* (`Livro de Bordo`).

O erro mais comum de quem modela objetos em código gerado por IA é a **obsessão por tipos primitivos** (*Primitive Obsession*). A quilometragem vira um `number`, a coordenada GPS vira dois `float` soltos que aceitam `null`, o valor do abastecimento vira um `float` sujeito a erro de ponto flutuante (`149.99999999999997`) e o identificador do condutor vira uma `string` qualquer. Quando tudo é primitivo, qualquer função em qualquer camada pode passar um hodômetro negativo ou uma latitude `999.0` lá na órbita de Júpiter e o compilador aplaude de pé.

O DDD separa os conceitos em três peças fundamentais: **Objetos de Valor**, **Entidades** e **Agregados**.

### Objetos de Valor: blindando conceitos sem identidade própria

Um **Objeto de Valor** (*Value Object*)[^11] é definido exclusivamente pelos seus atributos e é sempre **imutável**. Dois objetos `Hodometro(48320)` são indistinguíveis; você não se importa com "qual instância" do número 48.320 está na mão, apenas com o valor que ele carrega e com as regras que ele impõe ao nascer.

No `a-que-ponto-chegamos`, seis Objetos de Valor eliminam classes inteiras de bugs logo na porta de entrada:

- **`Hodometro`:** encapsula um inteiro não negativo (`km >= 0`). Rejeita frações decimais (o painel de registro da frota trabalha em km inteiros) e valores negativos na construção. Expõe comparação explícita (`ehMaiorOuIgualA(outro: Hodometro)`).
- **`LeituraGps`:** em vez de três campos anuláveis soltos (`lat?`, `lng?`, `accuracy?`), modelamos uma união discriminada com estado explícito (que compõe a `TelemetriaAuditoria` junto ao horário do servidor). Ou a leitura está `CAPTURADA` (e obrigatoriamente traz latitude entre -90 e 90, longitude entre -180 e 180 e `accuracy_metros > 0`), ou está `INDISPONIVEL` ou `NEGADA` (com motivo registrado). Torna impossível existir uma leitura com latitude preenchida e longitude nula.
- **`IdentidadeAutor`:** representa quem autenticou no LDAP (`autor_id`, `nome_exibicao` e papel de gestão), produzido exclusivamente na fronteira pela Camada Anticorrupção.
- **`CondutorHabilitadoRef`:** identifica quem está de fato ao volante (`condutor_id`), validado contra o cadastro de condutores habilitados, permitindo que um passageiro faça o lançamento sem distrair o motorista.
- **`ReferenciaReserva`:** código opcional de viagem/reserva externa; quando ausente, o deslocamento é classificado automaticamente como uso setorial.
- **`ValorMonetarioAuditoria`:** armazena centavos como inteiro não negativo (`centavos >= 0`) e moeda fixa (`BRL`). Evita aritmética de ponto flutuante binário mesmo quando o dado serve apenas para conferência de fatura.

### Entidades e o Agregado Raiz LivroDeBordo

Diferente de um Objeto de Valor, uma **Entidade** possui identidade contínua ao longo do tempo. Duas viagens com a mesma origem, o mesmo destino e a mesma distância ainda são duas viagens diferentes porque aconteceram em momentos distintos e carregam identidades próprias.

Só que entidades soltas não garantem consistência sozinhas.

Imagine que dois comandos de `Saida` para o mesmo carro cheguem no mesmo instante: se `Saida` for apenas um registro solto e independente, os dois passam e o veículo amanhece com duas viagens abertas simultaneamente. É aqui que entra o **Agregado** (*Aggregate*)[^7], um conjunto de entidades e objetos de valor tratado como uma única unidade de consistência, protegido por uma **Raiz de Agregado** (*Aggregate Root*). Nenhuma regra externa pode alterar o estado interno do agregado pulando a raiz.

No `a-que-ponto-chegamos`, a Raiz do Agregado é o **`LivroDeBordo`**, identificado pelo `veiculo_id`.

Por que `LivroDeBordo` (um por veículo) e não um agregado gigante chamado `Frota` contendo todos os carros? Porque a consistência que precisamos garantir é **por veículo**. O condutor do carro A registrar uma saída não conflita com o condutor do carro B registrar um abastecimento no mesmo segundo. Se colocássemos todos os carros num único agregado, criaríamos contenção artificial de escrita. Ao isolar o agregado no nível do `LivroDeBordo` de cada veículo, mantemos o limite de consistência no tamanho exato das nossas invariantes.

## O modelo append-only e a máquina de estados da viagem

Se você perguntar a um auditor qual é o maior defeito de um sistema de frota tradicional, a resposta quase sempre é a mesma: "quem errou ou quis esconder algo entrou lá e editou o registro".

Bancos relacionais comuns nos acostumaram a tratar o estado atual como a única verdade. Você cria uma linha na tabela `viagens`, atualiza a coluna `km_final` quando o carro volta e, se alguém digitou `48900` em vez de `48090`, abre um botão "Editar" e sobrescreve o número. A história do que foi digitado originalmente desaparece sem deixar rastro.

Na contabilidade séria e na engenharia de sistemas auditáveis, livros-razão (*ledgers*) não funcionam com borracha. Eles funcionam com **caneta**. Em DDD, essa abordagem se alinha diretamente ao padrão de **Event Sourcing**[^8] (ou, numa versão pragmática mais leve, um **Ledger *Append-Only***): cada fato ocorrido no mundo físico vira um evento imutável anexado ao final do `LivroDeBordo`.

Temos seis tipos de eventos no nosso Livro de Bordo (cinco acionados por comandos de campo ou de gestão e um sexto emitido pelo próprio agregado diante de inconsistência numérica):

1. **`SaidaRegistrada`**: abre uma viagem, registra `AutorLancamento`, `CondutorHabilitado`, `ReferenciaReserva` (opcional; na ausência, classifica como uso setorial), origem, destino previsto, `Hodometro` inicial e `TelemetriaAuditoria` (horário do servidor + `LeituraGps`).
2. **`ChegadaRegistrada`**: encerra a viagem aberta com `Hodometro` final e `TelemetriaAuditoria`, carregando a origem do fechamento (`MANUAL` ou `AUTOMATICA_POR_NOVA_SAIDA`).
3. **`AbastecimentoRegistrado`**: registrável a qualquer momento, com `Hodometro`, litros, `ValorMonetarioAuditoria`, preço por litro e `TelemetriaAuditoria`.
4. **`PedagioRegistrado`**: registrável a qualquer momento, com `ValorMonetarioAuditoria`, praça/local e `TelemetriaAuditoria`, compondo a prestação de contas da viagem.
5. **`EventoRetificado`**: emitido **exclusivamente pelo Setor de Gestão da Frota**, apontando para `evento_referenciado_id`, carregando o valor corrigido e a justificativa registrada. O evento original continua intacto na linha do tempo.
6. **`DivergenciaHodometroDetectada`**: emitido automaticamente pelo agregado sempre que um novo lançamento informa um `Hodometro` menor que o último válido, preservando o fato na linha do tempo e notificando o condutor anterior e a gestão para justificativa e eventual retificação.

O estado operacional do veículo em qualquer instante é uma consequência direta da sequência desses eventos. Podemos visualizar o ciclo de vida do `LivroDeBordo` em uma máquina de estados limpa:

```mermaid
stateDiagram-v2
    [*] --> Disponivel : Veículo cadastrado e ativo

    Disponivel --> EmAndamento : SaidaRegistrada
    EmAndamento --> Disponivel : ChegadaRegistrada (MANUAL)
    EmAndamento --> EmAndamento : Nova Saída\n(emite Chegada AUTOMATICA + nova Saida)

    Disponivel --> Disponivel : Abastecimento, Pedágio\nou Retificação (Gestão)
    EmAndamento --> EmAndamento : Abastecimento, Pedágio\nou Retificação (Gestão)
```

Observe como essa máquina de estados reflete fielmente o pátio real. Não existe estado "Viagem Excluída" nem edição sem rastro. Quando o condutor anterior esquece de registrar a chegada, a nova saída fecha a pendência automaticamente (disparando orientação educativa para o condutor anterior) e abre o novo deslocamento sem travar quem precisa sair com o carro.

## As seis invariantes que o agente nunca pode violar

No DDD, **invariantes** são as regras de negócio que precisam permanecer verdadeiras ao final de toda e qualquer operação no Agregado. Elas não são "boas práticas" nem "validações opcionais de UI"; são leis físicas e de governança do domínio.

Documentamos as seis invariantes revisadas do `a-que-ponto-chegamos` em `docs/ddd/aggregates-and-invariants.md`:

1. **Imutabilidade (*Append-Only*) e Governança de Retificação:** eventos gravados no `LivroDeBordo` são imutáveis, nunca alterados nem excluídos. Apenas o **Setor de Gestão da Frota** pode emitir `EventoRetificado` referenciando o evento original (e o fluxo de campo exige tela de preenchimento + tela de confirmação explícita).
2. **Viagem única com fechamento automático educativo:** um veículo tem no máximo uma viagem `EmAndamento` por vez. Se uma nova `Saida` chegar com viagem aberta, o agregado emite primeiro `ChegadaRegistrada` (`AUTOMATICA_POR_NOVA_SAIDA`) usando o hodômetro atual e sinaliza orientação educativa ao condutor anterior, abrindo em seguida a nova `SaidaRegistrada`.
3. **Separação entre Autor e Condutor Habilitado:** toda `Saida` exige um `CondutorHabilitado` válido, mas permite que o `AutorLancamento` autenticado no LDAP seja um passageiro/carona.
4. **Divergência de hodômetro sem travar o pátio:** se o `Hodometro` de um novo lançamento for menor que o último registrado, o sistema não bloqueia nem expõe o erro ao condutor atual; grava o lançamento normalmente e emite o evento de domínio `DivergenciaHodometroDetectada`, notificando o condutor anterior para justificar junto ao **Setor de Gestão da Frota**.
5. **Degradação graciosa de telemetria:** falha de sinal ou recusa de permissão de GPS no navegador nunca bloqueia um lançamento; o evento é aceito com `LeituraGps` marcada como `INDISPONIVEL` ou `NEGADA`, sempre com o horário oficial **do servidor**.
6. **Idempotência de sincronização:** em conexões 4G instáveis, o reenvio do mesmo comando com o mesmo `id_evento_cliente` é reconhecido pelo agregado e não duplica o lançamento no `LivroDeBordo`.

Repare que, na etapa de DDD, ainda não escolhemos linguagem de programação, framework nem banco de dados. Como Craig Larman reforça ao separar o **Modelo de Domínio Conceitual** das futuras classes de software[^14], estamos descrevendo conceitos e regras do mundo real, não sintaxe de compilador. Em vez de sair escrevendo classes em TypeScript ou Python antes da hora, expressamos o comportamento da Raiz do Agregado `LivroDeBordo` como um **contrato declarativo de domínio** (qual comando entra, quais invariantes são avaliadas e quais eventos ou alertas saem):

| Comando recebido | Invariantes avaliadas pelo `LivroDeBordo` | Eventos e alertas emitidos |
| :--- | :--- | :--- |
| **`RegistrarSaida`** | Verifica idempotência (`id_evento_cliente`); checa se já há viagem aberta; compara `Hodometro` com o último válido; valida `CondutorHabilitado`. | Se houver viagem aberta: emite `ChegadaRegistrada` (`AUTOMATICA_POR_NOVA_SAIDA`) + alerta educativo. Se hodômetro regrediu: emite `DivergenciaHodometroDetectada` para o condutor anterior e Gestão. Sempre emite `SaidaRegistrada` com horário do servidor. |
| **`RegistrarChegada`** | Verifica idempotência; checa existência de viagem aberta; compara `Hodometro` com o último válido. | Se hodômetro regrediu: emite `DivergenciaHodometroDetectada`. Emite `ChegadaRegistrada` (`MANUAL`) com horário do servidor e `LeituraGps` (mesmo se `INDISPONIVEL`/`NEGADA`). |
| **`RegistrarAbastecimento`** | Verifica idempotência; valida `Hodometro`, litros (`> 0`), valor pago (`> 0`) e preço por litro (`> 0`); compara `Hodometro`. | Se hodômetro regrediu: emite `DivergenciaHodometroDetectada`. Emite `AbastecimentoRegistrado` com horário do servidor (permitido com ou sem viagem aberta). |
| **`RegistrarPedagio`** | Verifica idempotência; valida valor pago (`> 0`) e praça/local. | Emite `PedagioRegistrado` com horário do servidor (permitido com ou sem viagem aberta). |
| **`RetificarEvento`** | Verifica se o `AutorLancamento` pertence ao **Setor de Gestão da Frota**; confirma que `evento_referenciado_id` existe no livro. | Emite `EventoRetificado` apontando para o evento original, preservando integralmente o histórico anterior. |

Olhe com atenção para o que essa tabela de domínio resolve antes mesmo de existir um único arquivo `.ts`, `.py` ou `.go` no repositório.

Primeiro, ela prova que as regras de negócio não dependem de banco de dados, framework web nem biblioteca de autenticação. Qualquer tecnologia que escolhermos depois será apenas um detalhe de infraestrutura acoplado por fora desse contrato.

Segundo, a idempotência, o fechamento automático educativo, a detecção de divergência de hodômetro e a trava de governança da retificação moram **dentro** da definição do agregado, e não soltas em validações de tela ou em gatilhos escondidos no banco. Quando chegar a hora de escrever especificações executáveis e código com agentes de IA, o contrato já está fechado e sem margem para escorregar para um modelo anêmico[^12] em vez de um modelo de domínio rico[^15].

> [!WARNING] A armadilha do Modelo Anêmico
> Se você pular esse contrato de comandos e invariantes e entregar apenas uma lista de campos de tabela para um LLM implementar depois, veja a mágica acontecer: ele vai cuspir um *Anemic Domain Model* (classes que não passam de sacos de *getters* e *setters* sem comportamento) e empurrar toda a regra de negócio pra dentro de uma `TripService` de 800 linhas. Martin Fowler já xingava esse antipadrão há mais de vinte anos, e os agentes de IA adoram reproduzi-lo porque é o estilo dominante em tutorial raso de CRUD na internet.

## O que vai para o repositório parceiro hoje

Nada do que discutimos aqui ficou apenas no papel do post. O repositório [vndmtrx/a-que-ponto-chegamos](https://github.com/vndmtrx/a-que-ponto-chegamos) já está no ar com a fundação de domínio da aplicação:

- `README.md`: delimitação clara do problema da prancheta, escopo funcional e lista explícita do que fica de fora.
- `docs/ddd/ubiquitous-language.md`: glossário canônico da Linguagem Ubíqua e termos banidos.
- `docs/ddd/bounded-contexts.md`: separação dos quatro Contextos Delimitados e papel da Camada Anticorrupção sobre o LDAP.
- `docs/ddd/aggregates-and-invariants.md`: definição da Raiz do Agregado `LivroDeBordo`, Objetos de Valor e as seis invariantes invioláveis.

Repare que ainda não escrevemos uma única linha de código de produção, não escolhemos banco de dados e não instalamos um único pacote `npm` ou `pip`. Isso é intencional.

Na engenharia de software assistida por IA, os vinte minutos gastos definindo Linguagem Ubíqua, Contextos Delimitados e Invariantes economizam dias inteiros de refatoração em cima de código gerado às pressas. Agora que sabemos exatamente o que o `a-que-ponto-chegamos` é (e o que ele não é), temos matéria-prima sólida para transformar esse domínio em especificações vivas e executáveis nos próximos passos da série.

## Referências

[^1]: **a-que-ponto-chegamos: Repositório Parceiro da Série** {*GitHub / vndmtrx*} ([Link](https://github.com/vndmtrx/a-que-ponto-chegamos))

[^2]: **Domain-Driven Design: Tackling Complexity in the Heart of Software** {*Eric Evans, Addison-Wesley, 2003*} ([Link](https://www.domainlanguage.com/ddd/blue-book/))

[^3]: **Geolocation API** {*W3C Recommendation*} ([Link](https://www.w3.org/TR/geolocation/))

[^4]: **UbiquitousLanguage** {*Martin Fowler, bliki*} ([Link](https://martinfowler.com/bliki/UbiquitousLanguage.html))

[^5]: **BoundedContext** {*Martin Fowler, bliki*} ([Link](https://martinfowler.com/bliki/BoundedContext.html))

[^6]: **Domain-Driven Design Distilled** {*Vaughn Vernon, Addison-Wesley, 2016*} ([Link](https://www.informit.com/store/domain-driven-design-distilled-9780134434421))

[^7]: **DDD_Aggregate** {*Martin Fowler, bliki*} ([Link](https://martinfowler.com/bliki/DDD_Aggregate.html))

[^8]: **Event Sourcing** {*Martin Fowler, bliki*} ([Link](https://martinfowler.com/eaaDev/EventSourcing.html))

[^9]: **Domain-Driven Design Reference: Definitions and Pattern Summaries** {*Eric Evans, Domain Language*} ([Link](https://www.domainlanguage.com/ddd/reference/))

[^10]: **MonolithFirst** {*Martin Fowler, bliki*} ([Link](https://martinfowler.com/bliki/MonolithFirst.html))

[^11]: **ValueObject** {*Martin Fowler, bliki*} ([Link](https://martinfowler.com/bliki/ValueObject.html))

[^12]: **AnemicDomainModel** {*Martin Fowler, bliki*} ([Link](https://martinfowler.com/bliki/AnemicDomainModel.html))

[^13]: **Software Engineering (10th Edition)** {*Ian Sommerville, Pearson*} ([Link](https://software-engineering-book.com/))

[^14]: **Applying UML and Patterns: An Introduction to Object-Oriented Analysis and Design** {*Craig Larman, Prentice Hall*} ([Link](https://www.informit.com/store/applying-uml-and-patterns-an-introduction-to-object-9780131489066))

[^15]: **Patterns of Enterprise Application Architecture** {*Martin Fowler, Addison-Wesley*} ([Link](https://martinfowler.com/books/eaa.html))
