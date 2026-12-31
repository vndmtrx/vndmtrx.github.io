---
layout: post
title: "ML :: Entendendo os Tensores antes das Redes Neurais"
subtitle: "Um mergulho prático em memória, dimensões, tipos e eixos no PyTorch para ficar à vontade com o básico antes de encarar o primeiro modelo"
author:
  - "Eduardo N. S. R."
date: 2026-12-08 16:11:23 GMT-3
modified_date: 2026-12-31 15:24:17 GMT-3
ref_id: ml-tensores-basico
permalink: /tutoriais/mente-latente/tensores-basico/
category: Tutoriais
tags: [PyTorch, Tensores, NumPy, Machine Learning, Inteligência Artificial]
series: Mente Latente
mermaid: true
labs: true
cite: true
---

No capítulo anterior, montamos a nossa oficina com Docker e `uv`, rodamos nossa primeira onda senoidal e vimos uma operação simples sair de dezenas de milissegundos em Python puro para frações de milissegundo no PyTorch. Agora começa a segunda pergunta, bem mais concreta: onde colocamos dados do mundo real quando eles chegam à bancada? Hoje vamos abrir temperaturas horárias reais de três capitais brasileiras e descobrir, na prática, como o PyTorch organiza números na memória, por que formatos quebram e onde os tipos numéricos mordem quem se distrai.

> [!NOTE] Nota da Série
> Este é o **Capítulo 02** da série **Mente Latente**, em que construímos o Aprendizado de Máquina tijolo por tijolo com PyTorch. Todo o código, notebook exploratório, arquivo de dados e testes automatizados deste post vivem na pasta `cap_02_tensores_basico/` do [repositório oficial da série](https://github.com/vndmtrx/mente_latente).

Se você ainda não passou pelo laboratório inicial, vale deixar aberto em outra aba o {% include post-ref.html ref_id="ml-introducao-pytorch" text="Capítulo 01" %}, porque seguimos aqui o mesmo fluxo de `caderno.ipynb`, módulo Python importável e testes em `pytest`.

{% include toc.html %}

## Antes do código: o contrato honesto deste capítulo

Muita gente trava nos primeiros estudos de Deep Learning porque o material introdutório tenta parecer sofisticado antes da hora. Começa tratando tensores como se fossem entidades geométricas saídas de um seminário de relatividade geral e despeja cinquenta métodos de biblioteca na primeira página.

Antes de abrir o terminal, vale deixar alguns pontos claros.

Começando pelo recado para qualquer físico ou matemático irritado lendo este texto: em Aprendizado de Máquina, a palavra "tensor" funciona como apelido prático para um **array multidimensional de números**. Não existe cálculo tensorial covariante nem transformação de coordenadas aqui. É uma grade numérica organizada em eixos, ponto.

Mas, sendo justos, precisamos dar crédito também a quem merece: empacotar números de forma enxuta na RAM não é exclusividade do PyTorch. O NumPy já faz isso em C há duas décadas, e os dois empatam no consumo puro de memória numérica na CPU. O que muda é que o PyTorch usa esse bloco contíguo como porta de entrada para a GPU e para o motor de gradientes que veremos mais adiante.

Este capítulo fica no degrau mais acessível da escada. Não vamos tentar copiar o manual oficial do PyTorch aqui: para listas extensas de funções ou parâmetros raros, você encontra links diretos para a documentação oficial[^1] espalhados pelo texto.

Para dar chão real à nossa bancada hoje, demos uma de nerd e fomos buscar dados históricos de 2026 no portal do INMET[^8] (porque ninguém merece ficar o tempo todo brincando com números tirados do chapéu) para três cidades onde já morei e que têm climas bem distintos: Curitiba (`A807`), Uberlândia (`A507`) e Palmas (`A009`). E logo na coleta apareceu a primeira lição de mundo real: sensores falham e deixam buracos. Enquanto Curitiba registrou 332 dias completos de 24 horas no período baixado e Uberlândia fechou 330, Palmas teve apenas 182.

Para você não precisar baixar centenas de megabytes de CSV agora, já filtramos um mês fechado de quatro semanas seguidas sem nenhuma hora faltando (de `2026-06-16` a `2026-07-13`, convertida para o horário de Brasília) e deixamos esse arquivo (cerca de 12 KB) salvo direto em `cap_02_tensores_basico/dados_inmet_2026.json`. É com essas medições reais na mesa que vamos investigar memória, dimensões, tipos e eixos ao longo deste capítulo.

> [!NOTE] Mas Dudu, um dataset, já, assim?!
> Calma, jovem aprendiz, ninguém vai montar pipeline de dados hoje não. Também não vai ser um Hello World, ele já foi no capítulo anterior. Trouxemos esse pedaço real de dados pronto para o uso só para não ficarmos somando `[1, 2, 3]` inventado no vácuo. Relaxa que isso aqui não é curso de PyTorch nem aula de limpeza de CSV: estamos pinçando apenas as peças que vão sustentar a nossa série, e o resto fica de fora sem peso na consciência.

## Da lista Python ao bloco contíguo na memória

Então pensa assim: imagine que decidimos expandir nossa bancada meteorológica e carregar cem mil leituras horárias de temperatura em uma lista Python comum. Quem olha `[19.8, 21.3, 18.8, ...]` na tela raramente pensa no preço escondido atrás dos colchetes. Para o interpretador, uma `list` não guarda números um ao lado do outro; ela guarda um vetor de ponteiros de 64 bits, onde cada ponteiro aponta para um objeto completo (`PyFloatObject`) espalhado pelo *heap*, carregando contador de referências, ponteiro de tipo e só então o valor em ponto flutuante.

Em uma amostra de dez medições, esse desperdício passa batido. Com cem mil leituras distintas, a fatura aparece na hora.

Vamos medir esse cenário direto no terminal com cem mil valores diferentes (`[float(i) for i in range(100_000)]`), somando os bytes da lista via `sys.getsizeof()`[^7] e comparando com o tamanho do buffer no NumPy (`.nbytes`) e no PyTorch (`.element_size() * .numel()`). Criar cem mil floats distintos importa: se testássemos `[0.0] * 100_000`, o Python apontaria todas as cem mil posições da lista para o mesmíssimo objeto `0.0` na memória e mascararia o custo verdadeiro de um conjunto de dados real.

```python
import sys
import numpy as np
import torch

n = 100_000
lista = [float(i) for i in range(n)]
bytes_lista = sys.getsizeof(lista) + sum(sys.getsizeof(x) for x in lista)

arr_np = np.arange(n, dtype=np.float32)
t_pt = torch.arange(n, dtype=torch.float32)

bytes_np = arr_np.nbytes
bytes_pt = t_pt.element_size() * t_pt.numel()

print(f"Lista Python  : {bytes_lista:,} bytes")
print(f"NumPy float32 : {bytes_np:,} bytes")
print(f"PyTorch f32   : {bytes_pt:,} bytes")
print(f"Razão Lista/PT: {bytes_lista / bytes_pt:.2f}x")
```

No repositório da série (`cap_02_tensores_basico/codigo.py`), essa medição está encapsulada na função `comparar_memoria_1d()`, já fazendo deduplicação de objetos por `id()` para os testes automatizados.

Rodando no laboratório, a diferença aparece em números redondos:

```text
Lista Python  : 3,200,984 bytes
NumPy float32 : 400,000 bytes
PyTorch f32   : 400,000 bytes
Razão Lista/PT: 8.00x
```

Três milhões e duzentos mil bytes contra quatrocentos mil. Cada `float` solto na lista consome 24 bytes de objeto mais 8 bytes de ponteiro na estrutura da lista (cerca de 32 bytes por leitura), enquanto o `np.ndarray` e o `torch.Tensor` em `float32` empacotam os mesmos cem mil números lado a lado em 4 bytes cada. Note também que `element_size() * numel()` mede o bloco contíguo de dados numéricos; existe ainda um pequeno cabeçalho fixo do objeto Python/PyTorch em volta desse bloco, irrelevante quando falamos de milhares ou milhões de parâmetros.

### A ponte zero-copy quando os dados vêm do NumPy

Na prática de engenharia, quase nenhum dataset chega pronto em PyTorch: ele costuma passar antes por um script de limpeza em NumPy ou Pandas. Como NumPy e PyTorch falam a mesma língua de blocos contínuos na memória principal, eles conseguem olhar para os mesmos bytes sem duplicar nada quando estão na CPU. A função `torch.from_numpy()`[^4] cria um tensor que aponta direto para o endereço de RAM onde o array do NumPy já mora (e `.numpy()` faz o caminho inverso).

Vamos simular esse momento na nossa bancada: pegamos três leituras limpas em um array NumPy, ligamos o PyTorch nessa mesma memória com `torch.from_numpy()`, fazemos uma cópia isolada de segurança com `.clone()` e depois aplicamos um ajuste de escala no array original.

```python
import numpy as np
import torch

arr_np = np.array([10.0, 20.0, 30.0], dtype=np.float32)
t_compartilhado = torch.from_numpy(arr_np)
t_isolado = t_compartilhado.clone()

arr_np *= 2.0

print("NumPy após *= 2 :", arr_np)
print("Tensor ligado   :", t_compartilhado)
print("Tensor clonado  :", t_isolado)
```

O que sai no terminal já entrega o risco escondido:

```text
NumPy após *= 2 : [20. 40. 60.]
Tensor ligado   : tensor([20., 40., 60.])
Tensor clonado  : tensor([10., 20., 30.])
```

Mexemos apenas na variável `arr_np`, e `t_compartilhado` mudou junto. Não foi mágica nem cópia automática: os dois são duas janelas diferentes apontando para a mesma gaveta de memória RAM. Já `t_isolado` ganhou um bloco próprio graças ao `.clone()` e permaneceu intacto. No módulo `cap_02_tensores_basico/codigo.py`, essa criação pareada fica representada pela função `criar_ponte_numpy()`.

> [!CAUTION] Memória compartilhada não avisa antes de sobrescrever
> A ponte via `torch.from_numpy()` e `.numpy()` só evita cópias na **CPU** (enviar dados para GPU sempre aloca memória separada na placa de vídeo). Na CPU, qualquer mutação no lugar, como `arr_np *= 2.0`, altera o tensor sem aviso. Repare também na diferença de atribuição: escrever `arr_np = arr_np * 2.0` cria um array novo em outro endereço e quebra o vínculo, enquanto `arr_np *= 2.0` escreve por cima da mesma gaveta. Na dúvida, chame `.clone()` na hora.

Na mesma linha de alterar dados direto na memória, o PyTorch usa uma convenção simples: métodos cujo nome termina com sublinhado (`add_()`, `mul_()`, `zero_()`) modificam o próprio tensor no lugar, sem alocar espaço novo. Eles economizam RAM, mas exigem cuidado redobrado quando ativarmos o cálculo automático de gradientes[^5] mais à frente. Por hoje, saber que o `_` significa mutação direta já basta.

## Do termômetro solto ao mapa de três cidades: dimensões e formato

Agora que sabemos como os números moram na RAM, hora de abrir a planilha de temperaturas. Muita confusão sobre redes neurais nasce de tentar imaginar um "espaço de 4 dimensões" na cabeça antes de olhar para uma planilha concreta. Ninguém precisa visualizar um hipercubo flutuando na sala para entender um tensor 4D.

> [!NOTE] Embedding Pessoal: O Mapa Térmico e a Planilha
> Pense no termômetro da estação de Curitiba marcando `15.2 °C` às 15h do dia 13 de julho de 2026: você tem um número solto, sem eixo nenhum, um **escalar** (0D). Se você olhar todas as 24 horas daquele dia em Curitiba, ganha uma fila de medições, um **vetor** (1D). Coloque Curitiba, Uberlândia e Palmas empilhadas numa planilha com 24 colunas de horários e você tem uma **matriz** (2D). Empilhe sete planilhas dessas para fechar uma semana e nasce um **tensor 3D**; junte as quatro semanas para fechar um mês inteiro e você está operando um **tensor 4D**.

A progressão inteira cabe no diagrama abaixo: cada nova dimensão apenas empilha cópias da estrutura anterior ao longo de um novo eixo.

```mermaid
flowchart TD
    D0["<b>Escalar 0D</b><br>shape: ()<br>Curitiba, 13/07 às 15h (15.2 °C)"]
    D1["<b>Vetor 1D</b><br>shape: (24,)<br>Curitiba x 24 horas (13/07)"]
    D2["<b>Matriz 2D</b><br>shape: (3, 24)<br>3 cidades x 24 horas (13/07)"]
    D3["<b>Tensor 3D</b><br>shape: (7, 3, 24)<br>1 semana x 3 cidades x 24 horas"]
    D4["<b>Tensor 4D</b><br>shape: (4, 7, 3, 24)<br>4 semanas (1 mês) x 7 dias x 3 cidades x 24 horas"]

    D0 --> D1 --> D2 --> D3 --> D4

    class D0 key;
    class D1 neutral;
    class D2 neutral;
    class D3 neutral;
    class D4 success;
```

Para ver essa escada saindo do papel e indo para a RAM, carregamos os dados reais das três estações com `criar_grade_temperaturas()` e inspecionamos diretamente `.shape`, `.ndim`, `.numel()` e `.element_size()` em cada nível:

```python
from cap_02_tensores_basico import criar_grade_temperaturas

grade = criar_grade_temperaturas()
for nome, t in grade.items():
    bytes_totais = t.element_size() * t.numel()
    print(
        f"{nome:>10} -> shape={str(tuple(t.shape)):<14} "
        f"ndim={t.ndim} numel={t.numel():<4} bytes={bytes_totais}"
    )
```

O que estamos fazendo aqui: `criar_grade_temperaturas()` mora em `cap_02_tensores_basico/codigo.py` (o `caderno.ipynb` já ajusta o caminho de importação na primeira célula, então rodar esse trecho solto fora do repositório clonado daria `ModuleNotFoundError`), lê o arquivo `dados_inmet_2026.json` e devolve os cinco recortes prontos (`escalar_0d` até `mes_4d`). No código do repositório, essa inspeção de atributos também está agrupada na função auxiliar `descrever_tensor()` para reuso nos testes e nos próximos capítulos.

Confira os números que saem do arquivo real:

```text
escalar_0d -> shape=()             ndim=0 numel=1    bytes=4
    dia_1d -> shape=(24,)          ndim=1 numel=24   bytes=96
cidades_2d -> shape=(3, 24)        ndim=2 numel=72   bytes=288
 semana_3d -> shape=(7, 3, 24)     ndim=3 numel=504  bytes=2016
    mes_4d -> shape=(4, 7, 3, 24)  ndim=4 numel=2016 bytes=8064
```

Pare cinco segundos na primeira linha: `escalar_0d` tem `shape=()` (que o PyTorch imprime como `torch.Size([])`), `ndim=0` e, mesmo assim, `numel=1` e `bytes=4`. À primeira vista parece erro, mas faz todo sentido quando você lê o papel de cada atributo. `.ndim` conta **quantos índices você precisa passar** para localizar um valor: em uma matriz `(3, 24)` você precisa de dois índices (cidade e hora); em um escalar solto, não existe eixo para indexar, logo `ndim` vale `0` e a tupla de tamanhos fica vazia. Ainda assim existe **um** número guardado lá dentro (`15.2`), então `.numel()` responde `1` e o buffer ocupa `4` bytes.

Nos níveis acima, o cálculo de `.numel()` é sempre a multiplicação direta dos números dentro do `shape`: `3 x 24 = 72`, `7 x 3 x 24 = 504` e `4 x 7 x 3 x 24 = 2.016`. Multiplicado por 4 bytes de `float32`, fechamos o mês inteiro em apenas 8.064 bytes.

Transformando a matriz `cidades_2d` de formato `(3, 24)` em imagem com `plotar_mapa_temperaturas()`, o contraste térmico daquele dia salta aos olhos:

![Mapa de temperaturas 2D do INMET em 13 de julho de 2026 mostrando Curitiba, Uberlândia e Palmas ao longo de 24 horas]({{ '/assets/images/posts/ml-cap-02-tensores-basico/mapa_temperaturas_2d.png' | relative_url }}){: .plot-invert }

Cada linha na horizontal corresponde ao eixo das cidades: Curitiba fria em azul no topo (oscilando entre `5.5 °C` e `15.3 °C` naquele 13 de julho de inverno), Uberlândia amena no meio (`16.1 °C` a `24.1 °C`) e Palmas vermelha embaixo (`22.0 °C` a `36.2 °C`); cada coluna na vertical registra a hora do dia no relógio de Brasília. Essa grade azul-e-vermelha vai servir de cobaia já já quando esmagarmos suas linhas e colunas por eixo.

## Criando tensores do zero para testar a bancada

Até aqui só carregamos medições prontas vindas do JSON do INMET para enxergar como o PyTorch organiza memória e eixos. Na rotina de experimentos, porém, a gente raramente trabalha apenas com dados lidos do disco: precisamos criar grades zeradas para acumular resultados, preencher constantes de referência ou gerar ruído sintético para testar se o código aguenta variações antes de encostar nos dados reais.

Você não precisa decorar dezenas de construtores para fazer isso.

Cinco funções cobrem quase todo o trabalho inicial, mais um padrão prático para copiar moldes: `torch.tensor(...)` transforma listas Python em tensores; `torch.zeros(...)` e `torch.ones(...)` criam grades constantes; e `torch.rand(...)` / `torch.randn(...)` sorteiam valores aleatórios.

Existe uma diferença sutil entre as duas últimas que vale entender agora, antes de falarmos de iniciar pesos de uma rede neural. `torch.rand` sorteia números espalhados de forma uniforme entre `0` (inclusivo) e `1` (exclusivo): nenhum valor sai negativo e nenhum passa de `1`. Já `torch.randn` (com `n` de *normal*) sorteia de uma curva gaussiana centrada em `0`, com desvio padrão `1`: a maioria dos valores cai perto de zero, metade positiva e metade negativa, com raras pontas indo além de `-3` ou `+3`.

Na bancada, quando queremos criar uma matriz de ajuste do mesmo tamanho de uma fatia de `cidades_2d` ou simular uma pequena perturbação sobre duas linhas e três colunas, o fluxo fica assim:

```python
import torch

gerador = torch.Generator().manual_seed(42)

zeros = torch.zeros((2, 3))
uns = torch.ones((2, 3))
uniforme = torch.rand((2, 3), generator=gerador)
normal = torch.randn((2, 3), generator=gerador)
molde = torch.zeros_like(normal)

print("zeros:\n", zeros)
print("uns:\n", uns)
print("uniforme (rand):\n", uniforme)
print("normal (randn):\n", normal)
print("molde (zeros_like):\n", molde)
```

O `torch.zeros_like(normal)` fecha o núcleo essencial: em vez de redigitar à mão o formato `(2, 3)`, o `dtype` e o dispositivo de `normal`, você pede um tensor de zeros seguindo o mesmo molde. O mesmo vale para `ones_like` e `randn_like`.

```text
zeros:
 tensor([[0., 0., 0.],
        [0., 0., 0.]])
uns:
 tensor([[1., 1., 1.],
        [1., 1., 1.]])
uniforme (rand):
 tensor([[0.8823, 0.9150, 0.3829],
        [0.9593, 0.3904, 0.6009]])
normal (randn):
 tensor([[ 1.1561,  0.3965, -2.4661],
        [ 0.3623,  0.3765, -0.1808]])
molde (zeros_like):
 tensor([[0., 0., 0.],
        [0., 0., 0.]])
```

Olhando dez mil amostras lado a lado em gráfico, a diferença geométrica entre `rand` e `randn` fica nítida:

![Histogramas lado a lado comparando 10 mil amostras de torch.rand uniforme entre 0 e 1 contra torch.randn normal padrão centrada em zero]({{ '/assets/images/posts/ml-cap-02-tensores-basico/distribuicoes_rand_randn.png' | relative_url }}){: .plot-invert }

Em redes neurais, quase sempre iniciamos pesos com variantes da distribuição normal (`randn`) centrada em zero para não enviesar as primeiras ativações sempre para o lado positivo. Já `rand` aparece mais em sorteios de probabilidade entre 0% e 100%. Outras funções de criação (`torch.full`, `torch.arange`, `torch.linspace` e companhia) ficam reunidas na página de *Creation Ops*[^2] para quando bater a necessidade.

> [!TIP] Isole sua semente aleatória com Generator
> Em vez de alterar a semente global com `torch.manual_seed(42)` em todo lugar, crie um objeto `gerador = torch.Generator().manual_seed(42)` e passe `generator=gerador` para `rand` ou `randn`. Assim dois experimentos no mesmo caderno nunca interferem na sequência aleatória um do outro.

## O perigo silencioso dos tipos numéricos

Aqui mora a primeira armadilha prática da nossa bancada meteorológica. Suponha que um sensor antigo envie três temperaturas arredondadas sem casas decimais (`[10, 20, 30]`) e nós passemos essa lista direto para o PyTorch tentar tirar a média:

```python
import torch

inteiros = torch.tensor([10, 20, 30])
print("dtype inferido:", inteiros.dtype)
print(inteiros.mean())
```

O resultado não é `20.0`. É um erro seco:

```text
dtype inferido: torch.int64
NotImplementedError: mean(): could not infer output dtype. Input dtype must be either a floating point or complex dtype. Got: Long
```

Ler esse *traceback* de ponta a ponta evita horas perdidas lá na frente. Primeiro: como escrevemos `[10, 20, 30]` sem ponto decimal, o PyTorch inferiu o tipo inteiro de 64 bits (`torch.int64`, que internamente ele também chama de `Long`). Segundo: médias costumam gerar frações, e o PyTorch se recusa a inventar um tipo flutuante de saída por conta própria quando a entrada é inteira.

O conserto é declarar a intenção logo no nascimento ou converter antes de operar. Aqui vale uma regra de ouro do próprio *Zen of Python*: *"Explicit is better than implicit"*. Criar o hábito de sempre informar o `dtype` na mão, em vez de deixar a biblioteca adivinhar pelo formato do número, evita surpresas silenciosas lá na frente:

```python
medicoes = torch.tensor([10, 20, 30], dtype=torch.float32)
# Ou, partindo de um tensor inteiro já criado:
medicoes_convertidas = inteiros.to(torch.float32)

print(medicoes.mean(), medicoes_convertidas.mean())
# tensor(20.) tensor(20.)
```

Outro erro comum aparece na ponte com o NumPy. Por padrão, `np.array([[1.0, 2.0]])` cria números em `float64` (8 bytes cada, padrão histórico da computação científica), enquanto tensores decimais do PyTorch, como `torch.ones((2, 1))`, nascem em `torch.float32` (4 bytes). Se convertermos esse array direto com `torch.from_numpy(...)`, o tensor mantém o `float64` original e dispara erro ao entrar em uma multiplicação matricial com pesos em `float32` (usando o operador `@`, que abriremos em detalhe na próxima seção):

```python
import numpy as np
import torch

arr64 = np.array([[1.0, 2.0]])          # float64 por padrão no NumPy
t64 = torch.from_numpy(arr64)           # herda torch.float64
pesos32 = torch.ones((2, 1))            # nasce torch.float32

# t64 @ pesos32 -> RuntimeError: expected m1 and m2 to have the same dtype, but got: double != float
print(t64.to(torch.float32) @ pesos32)  # tensor([[3.]])
```

Basta olhar para a mensagem do erro (`expected m1 and m2 to have the same dtype, but got: double != float`): o PyTorch nunca promove `float32` para `float64` escondido numa multiplicação matricial porque isso dobraria o consumo de memória sem você pedir.

Mas por que insistir tanto em `float32` se o seu notebook tem 32 GB de RAM?

Faça a conta na escala de modelos reais. Um modelo de linguagem pequeno para padrões atuais, com 7 bilhões de parâmetros, exige `7.000.000.000 x 4 bytes = 28 GB` apenas para segurar os pesos parados em `float32`. Em `float64` esse mesmo modelo salta para `56 GB`; em meia precisão (`float16` ou `bfloat16`, de 2 bytes), cai para `14 GB`. Na RTX 3070 de 8 GiB que medimos no capítulo anterior, cada byte economizado decide se um lote cabe na placa de vídeo ou explode com falta de memória.

> [!NOTE] Nota rápida sobre VRAM de treino e ponto flutuante
> A conta de 28 GB acima considera apenas os pesos estáticos para inferência; durante o treinamento real, gradientes, ativações intermediárias e estados do otimizador multiplicam várias vezes esse consumo de VRAM (veremos essa arquitetura quando chegarmos ao loop de treino). Além disso, números em `float32` obedecem à aritmética binária IEEE 754 e às vezes exibem pequenas sobras na última casa decimal (como `91.4000015...` no lugar de `91.4`); vamos ignorar essa minúcia por enquanto e tratá-la no momento certo da série.

Além de `float32` e `int64`, dois outros tipos vão aparecer com frequência na sua bancada. O primeiro é `torch.bool` (verdadeiro/falso), que serve para filtrar dados com máscaras lógicas.

O segundo grupo é a família de meia precisão (`float16` e `bfloat16`), usada em GPUs modernas para dobrar a vazão de cálculo e cortar o gasto de VRAM pela metade. Quem quiser ver a tabela inteira de faixas numéricas encontra os detalhes nos guias de tipos do PyTorch[^3] e do NumPy[^6].

> [!IMPORTANT] Regra de ouro de dtype nesta série
> Índices e rótulos discretos nascem em `int64`. Pesos, entradas numéricas, gradientes e medições contínuas nascem em `float32`. Na dúvida ao construir dados à mão, passe `dtype=torch.float32` explicitamente e evite surpresas.

## Operações elementares, produto matricial e reduções por eixo

Com a grade carregada e o tipo certo garantido, chegamos às contas do dia a dia. Os operadores aritméticos básicos (`+`, `-`, `*`, `/`) funcionam **elemento a elemento** (*element-wise*): cada posição do primeiro tensor conversa com a sua posição irmã no segundo. Quando você escreve `t + 1.0`, por exemplo, o PyTorch replica esse escalar para todas as posições (um atalho simples de um conceito mais amplo chamado *broadcasting*, que vamos abrir por completo no próximo capítulo).

Mas basta tentar somar dois tensores cujos formatos não batem para levar um tapa educativo na hora:

```python
a = torch.ones((2, 3))
b = torch.ones((3, 2))
soma = a + b
```

```text
RuntimeError: The size of tensor a (3) must match the size of tensor b (2) at non-singleton dimension 1
```

Leia a mensagem da direita para a esquerda: na dimensão `1` (as colunas), o tensor `a` tem tamanho `3` e o tensor `b` tem tamanho `2`. Embora ambos tenham `6` elementos no total, suas grades geométricas não encaixam posição com posição.

### Multiplicação elemento a elemento contra produto matricial

Existe outra distinção que salva horas de depuração futura quando começarmos a escrever camadas lineares: `*` não é `@`.

Para enxergar a mecânica antes dos números, imagine duas matrizes `2 x 2` genéricas `[[a, b], [c, d]]` e `[[x, y], [z, w]]`. Com `*`, cada posição multiplica direto a sua vizinha na mesma coordenada (`[[a*x, b*y], [c*z, d*w]]`). Com `@`, cada linha da primeira matriz combina com cada coluna da segunda somando os produtos (`[[a*x + b*z, a*y + b*w], [c*x + d*z, c*y + d*w]]`). Agora veja isso rodando em código:

```python
m1 = torch.tensor([[1.0, 2.0], [3.0, 4.0]])
m2 = torch.tensor([[2.0, 0.0], [1.0, 2.0]])

print("m1 * m2 (elemento a elemento):\n", m1 * m2)
print("m1 @ m2 (produto matricial):\n", m1 @ m2)
```

```text
m1 * m2 (elemento a elemento):
 tensor([[2., 0.],
        [3., 8.]])
m1 @ m2 (produto matricial):
 tensor([[ 4.,  4.],
        [10.,  8.]])
```

Repare que os dois operadores devolvem o mesmo formato `2 x 2`, mas produzem resultados bem diferentes.

{% include lab.html
   id="cap02-hadamard-matmul"
   widget="tensor-grid"
   preset="cap02-hadamard-matmul"
   badge="CAP 02 · TENSORES"
   title="Comparador interativo: m1 * m2 contra m1 @ m2 (2x2)"
   caption="Altere os valores de m1 e m2 e selecione qualquer célula de saída para ver quais posições entram na conta em * e em @."
   summary="Comparador 2x2 mostrando a multiplicação elemento a elemento ([[2, 0], [3, 8]]) lado a lado com o produto matricial ([[4, 4], [10, 8]]) para as matrizes do exemplo." %}

### Tirando médias por cidade e por hora com a tesoura no shape

Com os operadores básicos e as armadilhas de formato fora do caminho, podemos voltar para a nossa matriz `cidades_2d` e fechar a investigação. Três perguntas bastam para colocar aquele mapa térmico à prova: qual foi a média geral das três cidades juntas, qual foi a média diária de cada uma e como ficou a curva média hora a hora?

Reduções como `.sum()`, `.mean()`, `.min()` e `.max()` comprimem um tensor inteiro ou apenas um dos seus eixos. Se você não passar argumento nenhum, elas esmagam tudo até sobrar um único escalar 0D. Quando esse escalar carrega apenas 1 número, o método `.item()` extrai um `float` ou `int` nativo do Python para você logar ou comparar fora do PyTorch (se tentar chamar `.item()` em um tensor com dois ou mais números, ele dispara `RuntimeError: a Tensor with 2 elements cannot be converted to Scalar`).

A maior confusão costuma aparecer na hora de escolher entre `dim=0` e `dim=1`. Nossa matriz `cidades_2d` tem `shape (3, 24)`: a posição `0` guarda as 3 cidades e a posição `1` guarda as 24 horas.

Em vez de decorar frases como "reduzir ao longo das linhas", use o **truque da tesoura no `shape`**: o número passado em `dim=` indica qual posição do `shape` a tesoura vai cortar fora.

```python
cidades = grade["cidades_2d"]  # shape (3, 24), vindo de criar_grade_temperaturas()

media_geral = cidades.mean()
media_por_cidade = cidades.mean(dim=1)
media_por_hora = cidades.mean(dim=0)

print("Média geral (0D)       :", round(media_geral.item(), 2))
print("Média por cidade (d=1) :", media_por_cidade.shape, media_por_cidade)
print("Média por hora (d=0)   :", media_por_hora.shape)
```

No módulo `cap_02_tensores_basico`, a função `resumir_temperaturas_por_eixo()` encapsula exatamente essas três chamadas (`.mean()`, `.mean(dim=1)` e `.mean(dim=0)`) para alimentar o gráfico e os testes automatizados.

Veja o resultado real do dia 13 de julho de 2026:

```text
Média geral (0D)       : 19.58
Média por cidade (d=1) : torch.Size([3]) tensor([ 9.7792, 20.0833, 28.8875])
Média por hora (d=0)   : torch.Size([24])
```

Confira a tesoura em ação nos dois casos:

- Em `mean(dim=1)`, a tesoura corta a posição `1` (`24` horas) de `(3, 24)`. Sobra `(3,)`: a média diária real de cada uma das três cidades (`9.78 °C` em Curitiba, `20.08 °C` em Uberlândia e `28.89 °C` em Palmas).
- Em `mean(dim=0)`, a tesoura corta a posição `0` (`3` cidades) de `(3, 24)`. Sobra `(24,)`: a temperatura média entre as três estações em cada uma das 24 horas daquele dia.

Colocando os dois cortes lado a lado com `plotar_resumo_eixos()`, fica fácil enxergar o que sobra de cada eixo:

![Comparação visual das reduções por eixo em 13 de julho de 2026: três barras para mean(dim=1) por cidade e curva de 24 horas para mean(dim=0)]({{ '/assets/images/posts/ml-cap-02-tensores-basico/resumo_eixos_temperaturas.png' | relative_url }}){: .plot-invert }

{% include lab.html
   id="cap02-reducao-eixos"
   widget="tensor-grid"
   preset="cap02-reducao-eixos"
   badge="CAP 02 · TENSORES"
   title="Tesoura no shape: reduções por eixo no INMET"
   caption="Alterne entre mean(), mean(dim=1) e mean(dim=0) sobre a grade real cidades_2d (3 x 24) para ver qual eixo desaparece."
   summary="Laboratório interativo sobre o recorte cidades_2d (Curitiba, Uberlândia e Palmas em 24h) demonstrando mean() -> 19.58 °C, mean(dim=1) -> [9.78, 20.08, 28.89] °C e mean(dim=0) -> curva de 24 horas." %}

Esse único truque mental acompanha você até o final da série, seja calculando média de erro por amostra em um lote 2D ou normalizando probabilidades na última dimensão de um Transformer.

## Consolidando o código no módulo e no pytest

Tudo o que experimentamos neste capítulo está organizado em `cap_02_tensores_basico/` dentro do repositório da série: `dados_inmet_2026.json` com as medições das três cidades, `caderno.ipynb` para você brincar no JupyterLab, `codigo.py` e `__init__.py` exportando as funções reutilizáveis (`descrever_tensor`, `comparar_memoria_1d`, `criar_ponte_numpy`, `criar_grade_temperaturas`, `resumir_temperaturas_por_eixo` e os três gráficos) e `test_cap_02.py` travando todos os contratos (incluindo os seis exercícios abaixo).

Rodando a suíte inteira a partir da raiz do `mente_latente`, confirmamos que o capítulo anterior e este passam juntos:

```text
$ uv run pytest -v
============================= test session starts ==============================
collected 20 items

cap_01_introducao/test_cap_01.py::test_detectar_dispositivo_valido PASSED [  5%]
... (demais testes do Capítulo 01 omitidos) ...
cap_02_tensores_basico/test_cap_02.py::test_descrever_tensor_escalar_e_matriz PASSED [ 45%]
cap_02_tensores_basico/test_cap_02.py::test_comparar_memoria_1d_honesta PASSED [ 50%]
... (demais testes do Capítulo 02 e dos 6 exercícios omitidos) ...
cap_02_tensores_basico/test_cap_02.py::test_exercicio_06_orcamento_memoria_4d PASSED [100%]

============================== 20 passed in 2.74s ==============================
```

## Exercícios

Ler código pronto dá uma sensação boa de entendimento, mas é só quando tentamos escrever sem olhar que os nós aparecem. Por isso, daqui em diante todo capítulo fecha com uma bateria de exercícios em cenários diferentes dos exemplos do texto, pensada exatamente para você exercitar os conceitos na prática.

Abra a última célula do `caderno.ipynb` e tente resolver os seis desafios abaixo antes de expandir cada gabarito. Se quiser conferir ou rodar todas as respostas prontas de uma vez, deixamos também o caderno `gabarito.ipynb` na pasta do capítulo (e já fizemos o mesmo no Capítulo 01). Todos os códigos abaixo estão validados em `test_cap_02.py`.

**1. Leituras de bateria: saindo do int64**

Um sensor registrou quatro porcentagens de carga de bateria: `[98, 95, 91, 86]`. Crie o tensor diretamente com `torch.tensor(...)`, confirme que o `dtype` nasceu inteiro e provoque a falha ao chamar `.mean()`. Depois converta para `float32`, calcule a média e extraia um `float` nativo do Python com `.item()`.

<details markdown="1">
<summary>Ver resposta</summary>

```python
import torch

leituras_int = torch.tensor([98, 95, 91, 86])
print(leituras_int.dtype)  # torch.int64

# leituras_int.mean() -> NotImplementedError!

leituras = leituras_int.to(torch.float32)
media = leituras.mean()

print(media.ndim)           # 0
print(media.item())         # 92.5
print(type(media.item()))   # <class 'float'>
```

*Sem `.to(torch.float32)` (ou `dtype=torch.float32` na criação), qualquer redução de média em dados inteiros trava na hora. O `.item()` devolve um `float` puro do Python pronto para ir para logs ou JSON.*

</details>

**2. Moldes instantâneos, Generator e herança de dtype no like**

Crie uma matriz `pesos` de formato `(3, 4)` preenchida com distribuição normal padrão usando um `torch.Generator` isolado na semente `7`, e gere `zeros` com `torch.zeros_like(pesos)`. Em seguida, crie um vetor inteiro `ids = torch.tensor([10, 20, 30])` e teste `torch.ones_like(ids)` contra `torch.ones_like(ids, dtype=torch.float32)` para observar o que muda no tipo do molde.

<details markdown="1">
<summary>Ver resposta</summary>

```python
import torch

gerador = torch.Generator().manual_seed(7)
pesos = torch.randn((3, 4), generator=gerador)
zeros = torch.zeros_like(pesos)

print(zeros.shape, zeros.dtype)  # torch.Size([3, 4]) torch.float32

ids = torch.tensor([10, 20, 30])
uns_int = torch.ones_like(ids)
uns_float = torch.ones_like(ids, dtype=torch.float32)

print(uns_int, uns_int.dtype)      # tensor([1, 1, 1]) torch.int64
print(uns_float, uns_float.dtype)  # tensor([1., 1., 1.]) torch.float32
```

*As funções `*_like` copiam tanto o `shape` quanto o `dtype` do tensor original. Se o original for `int64` e você precisar de um molde decimal, passe `dtype=torch.float32` explicitamente.*

</details>

**3. Multiplicação elemento a elemento contra produto matricial em formatos assimétricos**

Crie duas matrizes retangulares inéditas: `X = torch.tensor([[1.0, 0.0, 2.0], [-1.0, 3.0, 1.0]])` de formato `(2, 3)` e `Y = torch.tensor([[2.0, 1.0], [0.0, 4.0], [-1.0, 2.0]])` de formato `(3, 2)`. Teste por que `X * Y` quebra enquanto `X @ Y` funciona e confira o `shape` do resultado.

<details markdown="1">
<summary>Ver resposta</summary>

```python
import torch

X = torch.tensor([[1.0, 0.0, 2.0], [-1.0, 3.0, 1.0]])
Y = torch.tensor([[2.0, 1.0], [0.0, 4.0], [-1.0, 2.0]])

# X * Y -> RuntimeError: The size of tensor a (3) must match the size of tensor b (2) at non-singleton dimension 1

produto = X @ Y
print("X @ Y:\n", produto)
# tensor([[ 0.,  5.],
#         [-3., 13.]])
print("shape:", produto.shape)  # torch.Size([2, 2])
```

*A multiplicação elemento a elemento (`*`) exige grades idênticas para parear célula por célula, então `(2, 3) * (3, 2)` falha. Já o produto matricial (`@`) combina as 3 colunas de `X` com as 3 linhas de `Y` e produz uma matriz `(2, 2)`.*

</details>

**4. Boletim escolar em 2D usando a tesoura no shape**

Monte uma matriz `notas` de formato `(4, 3)` representando 4 alunos (linhas) e 3 provas (colunas): `[[8.0, 7.0, 9.0], [6.0, 8.0, 7.0], [9.0, 9.0, 9.0], [5.0, 6.0, 7.0]]`. Calcule a média geral da turma em `float` Python, a média de cada aluno e a média de cada prova usando apenas `.mean()` e o parâmetro `dim`.

<details markdown="1">
<summary>Ver resposta</summary>

```python
import torch

notas = torch.tensor([
    [8.0, 7.0, 9.0],
    [6.0, 8.0, 7.0],
    [9.0, 9.0, 9.0],
    [5.0, 6.0, 7.0],
])

media_geral = notas.mean().item()
media_por_aluno = notas.mean(dim=1)  # tesoura corta a dim 1 (3 provas) -> sobra (4,)
media_por_prova = notas.mean(dim=0)  # tesoura corta a dim 0 (4 alunos) -> sobra (3,)

print("Média geral:", media_geral)          # 7.5
print("Por aluno  :", media_por_aluno)      # tensor([8., 7., 9., 6.])
print("Por prova  :", media_por_prova)      # tensor([7.0000, 7.5000, 8.0000])
```

*Aplicando o truque da tesoura no `shape` `(4, 3)`: cortar a posição `1` reduz as três notas de cada pessoa em um valor por aluno; cortar a posição `0` reduz os quatro alunos em uma média por prova.*

</details>

**5. Protegendo um sinal de áudio vindo do NumPy**

Crie um array NumPy `amostras_np` com os valores `[0.2, -0.4, 0.8, -0.6, 1.0]` em `np.float32`. Crie `t_compartilhado` com `torch.from_numpy(amostras_np)` e `t_protegido` com `.clone()`. Em seguida, reduza o volume pela metade mutando o array no lugar com `amostras_np *= 0.5` e confira quem mudou e quem ficou intacto. Como bônus, teste o que acontece com o `dtype` se você esquecer `dtype=np.float32` na criação do array NumPy.

<details markdown="1">
<summary>Ver resposta</summary>

```python
import numpy as np
import torch

amostras_np = np.array([0.2, -0.4, 0.8, -0.6, 1.0], dtype=np.float32)
t_compartilhado = torch.from_numpy(amostras_np)
t_protegido = t_compartilhado.clone()

amostras_np *= 0.5

print("Compartilhado:", t_compartilhado)
# tensor([ 0.1000, -0.2000,  0.4000, -0.3000,  0.5000])

print("Protegido    :", t_protegido)
# tensor([ 0.2000, -0.4000,  0.8000, -0.6000,  1.0000])

amostras_padrao = np.array([0.2, -0.4, 0.8, -0.6, 1.0])
print("Sem dtype explícito:", torch.from_numpy(amostras_padrao).dtype)  # torch.float64
```

*Lembre-se do detalhe sintático: `amostras_np *= 0.5` sobrescreve os mesmos bytes na RAM e altera `t_compartilhado`; se você escrevesse `amostras_np = amostras_np * 0.5`, criaria um array novo e deixaria os dois tensores antigos para trás. E sem `dtype=np.float32`, o NumPy empurra `float64` para dentro do PyTorch.*

</details>

**6. Orçamento de memória de um lote 4D de imagens RGB**

Um lote de visão computacional costuma ter formato `(batch, canais, altura, largura)`. Crie três tensores zerados de formato `(32, 3, 64, 64)` (32 imagens RGB de 64 por 64 pixels) nos tipos `torch.float16`, `torch.float32` e `torch.float64`. Imprima `ndim`, `numel()` e os bytes totais do buffer (`element_size() * numel()`) para cada um e confira a proporção entre os três.

<details markdown="1">
<summary>Ver resposta</summary>

```python
import torch

lote_f16 = torch.zeros((32, 3, 64, 64), dtype=torch.float16)
lote_f32 = torch.zeros((32, 3, 64, 64), dtype=torch.float32)
lote_f64 = torch.zeros((32, 3, 64, 64), dtype=torch.float64)

for nome, lote in [("float16", lote_f16), ("float32", lote_f32), ("float64", lote_f64)]:
    bytes_totais = lote.element_size() * lote.numel()
    print(f"{nome} -> ndim={lote.ndim}, numel={lote.numel():,}, bytes={bytes_totais:,}")
```

Saída esperada:

```text
float16 -> ndim=4, numel=393,216, bytes=786,432
float32 -> ndim=4, numel=393,216, bytes=1,572,864
float64 -> ndim=4, numel=393,216, bytes=3,145,728
```

*Todos têm 393.216 números (`32 * 3 * 64 * 64`), mas `float16` usa metade da memória do `float32` (~768 KiB contra 1,5 MiB), enquanto `float64` dobra para 3 MiB carregando os mesmos dados.*

</details>

## Próximo passo

Deixamos uma ponta solta de propósito hoje: por que `t + 1.0` funcionou em qualquer formato, mas `(2, 3) + (3, 2)` disparou `RuntimeError`? No próximo capítulo vamos abrir essa mecânica na bancada aprendendo fatiamento (como extrair apenas a semana de uma cidade ou filtrar dias acima de `30 °C` direto nos dados de hoje), máscaras booleanas e as regras reais de *broadcasting* para operar tensores de tamanhos diferentes sem escrever um único laço `for`.

## Referências

[^1]: **PyTorch Tensors Documentation** {*PyTorch Foundation*} ([pytorch.org](https://pytorch.org/docs/stable/tensors.html))
[^2]: **PyTorch Creation Ops** {*PyTorch Foundation*} ([pytorch.org](https://pytorch.org/docs/stable/torch.html))
[^3]: **PyTorch Tensor Attributes (`dtype`, `device`, `layout`)** {*PyTorch Foundation*} ([pytorch.org](https://pytorch.org/docs/stable/tensor_attributes.html))
[^4]: **`torch.from_numpy` Reference** {*PyTorch Foundation*} ([pytorch.org](https://pytorch.org/docs/stable/generated/torch.from_numpy.html))
[^5]: **Autograd Mechanics: In-place Operations** {*PyTorch Foundation*} ([pytorch.org](https://pytorch.org/docs/stable/notes/autograd.html))
[^6]: **NumPy Data Types** {*NumPy Developers*} ([numpy.org](https://numpy.org/doc/stable/user/basics.types.html))
[^7]: **Python `sys.getsizeof` Documentation** {*Python Software Foundation*} ([docs.python.org](https://docs.python.org/3/library/sys.html#sys.getsizeof))
[^8]: **Portal de Dados Históricos do INMET** {*Instituto Nacional de Meteorologia*} ([portal.inmet.gov.br](https://portal.inmet.gov.br/dadoshistoricos))
