---
layout: post
title: "ML :: Indexação, Slicing e Broadcasting sem Laços For"
subtitle: "Como fatiar grades reais, filtrar com máscaras booleanas e operar tensores de tamanhos diferentes sem desperdiçar RAM nem cair em bugs silenciosos"
author:
  - "Eduardo N. S. R."
date: 2026-12-27 13:21:47 GMT-3
ref_id: ml-broadcasting
permalink: /tutoriais/mente-latente/indexacao-slicing-broadcasting/
category: Tutoriais
tags: [PyTorch, Broadcasting, Tensores, Machine Learning, Inteligência Artificial]
series: Mente Latente
mermaid: true
labs: true
cite: true
published: false
---

No capítulo anterior, trouxemos medições horárias reais de três capitais brasileiras para a bancada e vimos como o PyTorch empacota esses números em blocos contíguos na memória. Agora surge a primeira dor prática de quem sai da criação de tensores e começa a manipulá-los de verdade: como recortar janelas específicas, filtrar anomalias e operar tensores de formatos diferentes sem cair na armadilha de escrever laços `for` em Python? Hoje vamos abrir o fatiamento multidimensional, as máscaras booleanas e as regras de *broadcasting* passo a passo, incluindo o tipo de bug silencioso que não dispara erro nenhum e destrói um treino inteiro.

> [!NOTE] Nota da Série
> Este é o **Capítulo 03** da série **Mente Latente**, em que construímos o Aprendizado de Máquina tijolo por tijolo com PyTorch. Todo o código, notebook exploratório (`caderno.ipynb`), resoluções comentadas (`gabarito.ipynb`) e testes automatizados deste post vivem na pasta `cap_03_broadcasting/` do [repositório oficial da série](https://github.com/vndmtrx/mente_latente).

Continuamos usando exatamente o mesmo recorte real do INMET 2026 (Curitiba, Uberlândia e Palmas) que montamos no {% include post-ref.html ref_id="ml-tensores-basico" text="Capítulo 02" %}, importando direto de `cap_02_tensores_basico`. Nenhum dado inventado no vácuo: cada recorte e cada conta abaixo roda em cima daquela mesma grade de temperaturas.

{% include toc.html %}

## Recortando a grade com indexação e slicing

Quem já usou fatiamento em listas Python conhece a sintaxe `inicio:fim:passo`. Em tensores multidimensionais do PyTorch, a única novidade real é que você aplica essa mesma tesoura em **cada eixo separado por vírgula**[^1].

Na nossa matriz `cidades_2d`, o eixo `0` representa as 3 cidades (Curitiba, Uberlândia e Palmas) e o eixo `1` representa as 24 horas do dia `2026-07-13`. Se quisermos olhar apenas a madrugada (das 0h às 5h) ou amostrar o dia inteiro de 3 em 3 horas, não existe motivo nenhum para escrever um laço percorrendo cidade por cidade:

```python
from cap_02_tensores_basico import criar_grade_temperaturas

grade = criar_grade_temperaturas()
cidades_2d = grade["cidades_2d"]  # shape (3, 24)

madrugada = cidades_2d[:, 0:6]    # todas as cidades, horas 0..5
a_cada_3h = cidades_2d[:, ::3]    # todas as cidades, de 3 em 3 horas

print("Madrugada:", madrugada.shape)
print("Curitiba 0h-5h:", madrugada[0].tolist())
print("A cada 3h:", a_cada_3h.shape)
```

Rodando na bancada, o terminal devolve:

```text
Madrugada: torch.Size([3, 6])
Curitiba 0h-5h: [8.6, 8.3, 7.5, 6.7, 7.2, 7.1]
A cada 3h: torch.Size([3, 8])
```

Repare no `:` solto no primeiro eixo. Ele diz ao PyTorch: "mantenha todas as linhas intactas e recorte só as colunas". No módulo `cap_03_broadcasting/codigo.py`, essa operação está encapsulada em `fatiar_janela_horaria()`.

Detalhe técnico importante: fatiar com `:` ou `::3` **não copia dados na RAM**. O PyTorch devolve uma janela (*view*) apontando para o mesmo bloco de memória do tensor original. Alterar `madrugada[0, 0] = 99.0` muda `cidades_2d[0, 0]` junto. Quando você quiser mexer na fatia sem tocar no original, chame `.clone()` na hora.

## Filtrando dados reais com máscaras booleanas

Fatiar por índice resolve quando você sabe exatamente a posição que procura (como "horas 0 a 5"). Mas e quando a pergunta depende do **valor** guardado dentro do tensor, como descobrir quantas horas passaram dos 30 °C?

No PyTorch, comparações como `cidades_2d > 30.0` não devolvem um único `True` ou `False`. Elas devolvem um **tensor booleano** (`dtype=torch.bool`) com o mesmo *shape* `(3, 24)` do original, marcando `True` onde a condição bateu e `False` no restante.

```python
import torch

mascara_calor = cidades_2d > 30.0
valores_quentes = cidades_2d[mascara_calor]

print("Shape da máscara :", mascara_calor.shape, mascara_calor.dtype)
print("Total de horas   :", int(mascara_calor.sum().item()))
print("Valores > 30 °C  :", [round(v, 1) for v in valores_quentes.tolist()])
```

A saída mostra as 10 horas escaldantes registradas em Palmas naquele dia de inverno:

```text
Shape da máscara : torch.Size([3, 24]) torch.bool
Total de horas   : 10
Valores > 30 °C  : [30.2, 32.2, 33.6, 34.1, 34.8, 35.9, 36.2, 35.4, 35.0, 32.2]
```

Ao indexar `cidades_2d[mascara_calor]`, o resultado **sempre achata para 1D** (`shape (10,)`), porque o PyTorch não tem como preservar uma grade retangular se cada linha tiver um número diferente de elementos verdadeiros. E, ao contrário do *slicing* simples, indexação por máscara booleana **sempre cria uma cópia** na memória.

Quando você precisa filtrar **sem perder o formato 2D original** (por exemplo, para destacar anomalias mantendo o alinhamento de cidades e horas), use `torch.where()`[^2]:

```python
destaque = torch.where(
    mascara_calor,
    cidades_2d,
    torch.full_like(cidades_2d, float("nan")),
)
print("Shape preservado:", destaque.shape)
```

Onde a máscara é `True`, entra a temperatura original; onde é `False`, entra `NaN`, preservando o formato `(3, 24)`. No repositório, `filtrar_temperaturas_por_limiar()` reúne a máscara, a contagem, os valores 1D e o tensor de destaque em um único dicionário.

{% include lab.html
   id="cap03-slicing-mascaras"
   widget="tensor-grid"
   preset="cap03-slicing-mascaras"
   badge="CAP 03 · INDEXAÇÃO"
   title="Fatiamento (view) vs Máscara Booleana (cópia 1D) vs torch.where"
   caption="Explore os três mecanismos sobre a grade cidades_2d (3 x 24) e compare shape de saída e compartilhamento de memória."
   summary="Laboratório interativo comparando fatiamento [:, ini:fim:passo] (view 2D), máscara booleana > 30 °C ou [18, 25] °C (cópia achatada 1D) e torch.where (preserva a grade 3 x 24)." %}

> [!TIP] Operadores lógicos em máscaras
> Em tensores PyTorch, nunca use `and`, `or` ou `not` do Python puro (eles disparam `RuntimeError` porque o Python tenta converter o tensor inteiro em um único booleano). Use sempre `&` (E), `|` (OU) e `~` (NÃO) com parênteses em volta de cada comparação: `(cidades_2d >= 18.0) & (cidades_2d <= 25.0)`.

## Broadcasting sem mágica: operando shapes diferentes

Suponha que queremos **centralizar** as temperaturas de cada cidade, subtraindo a média diária de Curitiba das 24 horas de Curitiba, a média de Uberlândia das 24 horas de Uberlândia e a de Palmas das 24 horas de Palmas.

No {% include post-ref.html ref_id="ml-tensores-basico" text="Capítulo 02" %}, calculamos a média por cidade com `cidades_2d.mean(dim=1)`. Tente subtrair esse vetor direto de `cidades_2d` e veja o PyTorch reclamar na hora:

```python
medias_1d = cidades_2d.mean(dim=1)  # shape (3,)
# cidades_2d - medias_1d            # RuntimeError! (3, 24) vs (3,)
```

Por que quebrou? Porque o PyTorch aplica a regra oficial de *broadcasting*[^3] **sempre alinhando os shapes da direita para a esquerda**:

```mermaid
flowchart LR
    A["cidades_2d: (3, 24)"] --> C["Alinhamento pela direita"]
    B["medias_1d: (   3)"] --> C
    C --> D["24 vs 3 -> Incompatível (Erro)"]
    E["medias_col: (3, 1)"] --> F["Alinhamento pela direita"]
    A --> F
    F --> G["24 vs 1 -> Compatível -> (3, 24)"]
```

A regra tem apenas dois critérios. Olhando da direita para a esquerda, cada par de dimensões é compatível se:
- os dois números forem **iguais**; ou
- um dos dois for **igual a `1`** (ou o tensor menor já tiver acabado de listar seus eixos, o que equivale a preencher com `1` à esquerda).

No primeiro caso, `24` bateu de frente com `3`. Nenhum dos dois é `1`, nem são iguais. Fim de papo: `RuntimeError`.

Para resolver, basta manter o eixo reduzido com `keepdim=True` (ou inserir um eixo novo com `.unsqueeze(1)`). O vetor de médias ganha *shape* `(3, 1)` e agora `24` encontra `1`:

```python
medias_col = cidades_2d.mean(dim=1, keepdim=True)  # shape (3, 1)
desvios = cidades_2d - medias_col                  # (3, 24) - (3, 1) -> (3, 24)

print("Médias (°C)           :", [round(v, 2) for v in medias_col.squeeze(1).tolist()])
print("Desvios Curitiba 0h-5h:", [round(v, 2) for v in desvios[0, :6].tolist()])
```

A saída confirma que Curitiba (média de 9,78 °C naquele dia) ficou entre 1,18 °C e 3,08 °C abaixo da própria média durante a madrugada:

```text
Médias (°C)           : [9.78, 20.08, 28.89]
Desvios Curitiba 0h-5h: [-1.18, -1.48, -2.28, -3.08, -2.58, -2.68]
```

> [!NOTE] Embedding Pessoal: Uma régua reutilizada em vez de 28 cópias
> Quando subtraímos um tensor `(3, 1)` de um `(3, 24)` (ou aplicamos uma calibração em 28 dias inteiros), o PyTorch **não copia** aqueles 3 números 24 ou 672 vezes na memória RAM. Pense numa oficina: em vez de fabricar 28 réguas físicas idênticas para medir 28 bancadas, você mantém **uma única régua** e simplesmente desliza ela sobre cada etapa.
>
> Nos bastidores, o PyTorch faz exatamente isso ajustando o passo de leitura (*stride*) daquele eixo para zero: ele lê o mesmo endereço de memória repetidas vezes sem alocar um único byte extra. É limpo, rápido e econômico, desde que você apoie a régua no eixo certo.

### Levando o mesmo raciocínio para 4D

O mesmo princípio funciona direto no mês inteiro (`mes_4d`, com *shape* `(4 semanas, 7 dias, 3 cidades, 24 horas)`). Imagine que os sensores das três estações precisassem de um ajuste de calibração fixo: +0,5 °C em Curitiba, -0,3 °C em Uberlândia e +0,2 °C em Palmas.

O vetor `offsets` nasce com *shape* `(3,)`. Como o eixo das cidades em `mes_4d` é o eixo `2`, alinhamos explicitamente para `(1, 1, 3, 1)` antes de somar:

```python
mes_4d = grade["mes_4d"]  # (4, 7, 3, 24)
offsets = torch.tensor([0.5, -0.3, 0.2], dtype=torch.float32)

mes_calibrado = mes_4d + offsets.view(1, 1, 3, 1)
print("Shape calibrado:", mes_calibrado.shape)
```

Sem nenhum laço `for` aninhado em semanas, dias ou horas. No módulo do capítulo, essa função está pronta em `aplicar_calibracao_broadcast()`.

## A armadilha silenciosa do broadcasting

Se o *broadcasting* só desse `RuntimeError` quando erramos o *shape*, a vida seria tranquila. O problema real em projetos de Machine Learning é quando o alinhamento errado **passa pelas regras sem reclamar** e gera um tensor com dimensões que você nunca pediu.

Veja o clássico `(3, 1) + (3,)`:

```python
coluna = torch.tensor([[10.0], [20.0], [30.0]])  # shape (3, 1)
linha = torch.tensor([1.0, 2.0, 3.0])            # shape (3,)

resultado = coluna + linha
print("Shape inesperado:", resultado.shape)
print(resultado)
```

O que sai na tela pega qualquer pessoa distraída de surpresa:

```text
Shape inesperado: torch.Size([3, 3])
tensor([[11., 12., 13.],
        [21., 22., 23.],
        [31., 32., 33.]])
```

Você queria somar dois vetores de 3 elementos e receber 3 números (`[11, 22, 33]`). O PyTorch alinhou `(3, 1)` com `(1, 3)` pela direita, viu `1` encontrando `3` nos dois eixos e expandiu os dois para uma **matriz 3x3**! Em uma função de perda de rede neural, esse bug não trava o script: ele só destrói silenciosamente os gradientes e faz o modelo nunca convergir.

{% include lab.html
   id="cap03-broadcasting"
   widget="tensor-grid"
   preset="cap03-broadcasting"
   badge="CAP 03 · BROADCASTING"
   title="Alinhamento à direita, stride=0 e armadilhas de broadcasting"
   caption="Compare o alinhamento válido (3, 24) - (3, 1), o erro (3, 24) - (3,) e a armadilha silenciosa (3, 1) + (3,) -> (3, 3)."
   summary="Simulador da regra de broadcasting do PyTorch exibindo o alinhamento à direita, o stride virtual 0 sem cópia de RAM, o RuntimeError de (3, 24) - (3,) e a expansão silenciosa de (3, 1) + (3,) para (3, 3)." %}

> [!WARNING] Proteja suas operações com asserts de shape
> Sempre que somar ou subtrair tensores vindos de etapas diferentes do código (como saída de um modelo e rótulos `y`), verifique se os dois têm o mesmo `ndim` e `shape`, ou coloque um `assert resultado.shape == esperado` logo depois da operação. É uma linha barata que economiza horas de depuração.

## Exercícios

Tente resolver os quatro exercícios abaixo no `caderno.ipynb` (sem olhar o `gabarito.ipynb` antes). Todas as soluções abaixo são validadas automaticamente em `cap_03_broadcasting/test_cap_03.py`.

1. **Janela da tarde (`slicing`):** Usando `cidades_2d` (shape `(3, 24)`), fatie apenas o período da tarde (das 12h às 17h, ou seja, índices `12` até `17`) e calcule a temperatura média da tarde de cada cidade.
   <details>
   <summary>Ver resolução</summary>

   ```python
   tarde = cidades_2d[:, 12:18]      # shape (3, 6)
   medias_tarde = tarde.mean(dim=1)  # Curitiba: 14.40, Uberlândia: 23.12, Palmas: 35.23
   ```

   </details>

2. **Faixa de conforto térmico (máscara composta):** Crie uma máscara booleana para encontrar todas as horas em que a temperatura ficou entre `18.0 °C` e `25.0 °C` (inclusive) e conte quantas horas de conforto cada cidade teve nesse dia.
   <details>
   <summary>Ver resolução</summary>

   ```python
   conforto = (cidades_2d >= 18.0) & (cidades_2d <= 25.0)
   horas_por_cidade = conforto.sum(dim=1)  # tensor([0, 20, 8])
   ```

   </details>

3. **Normalização Min-Max por cidade (*broadcasting*):** Reescale cada cidade de `cidades_2d` para o intervalo `[0, 1]` usando `(x - min) / (max - min)` com `keepdim=True`. Verifique que o mínimo de cada linha virou `0.0` e o máximo virou `1.0`.
   <details>
   <summary>Ver resolução</summary>

   ```python
   minimos = cidades_2d.min(dim=1, keepdim=True).values
   maximos = cidades_2d.max(dim=1, keepdim=True).values
   normalizado = (cidades_2d - minimos) / (maximos - minimos)
   ```

   </details>

4. **Desarmando a bomba `(3, 1) + (3,)`:** Dados `metas = torch.tensor([[100.0], [200.0], [300.0]])` e `bonus = torch.tensor([10.0, 20.0, 30.0])`, reproduza o bug que gera shape `(3, 3)` e corrija a soma usando `.unsqueeze(1)` para obter o resultado esperado de shape `(3, 1)`.
   <details>
   <summary>Ver resolução</summary>

   ```python
   bug = metas + bonus                     # shape (3, 3) -> errado
   corrigido = metas + bonus.unsqueeze(1)  # shape (3, 1) -> [[110.], [220.], [330.]]
   ```

   </details>

## Extra

Para fechar com números reais na mesa, reaproveitamos `medir_tempo()` do {% include post-ref.html ref_id="ml-introducao-pytorch" text="Capítulo 01" %} em `comparar_loop_vs_broadcast()` para medir a diferença entre subtrair a média linha a linha em um laço Python puro e fazer a mesma conta via *broadcasting* no PyTorch em uma matriz `(2000, 24)` (20 repetições, mediana):

```python
from cap_03_broadcasting import comparar_loop_vs_broadcast

bench = comparar_loop_vs_broadcast(n_linhas=2_000, n_colunas=24, repeticoes=20)
print(f"Loop Python  : {bench['tempo_loop_ms']:.3f} ms")
print(f"Broadcasting : {bench['tempo_broadcast_ms']:.3f} ms")
print(f"Speedup      : {bench['speedup']:.1f}x")
```

No nosso ambiente CPU-only:

```text
Loop Python  : 3.969 ms
Broadcasting : 0.027 ms
Speedup      : 147.1x
```

Quase **150 vezes mais rápido** na mesma CPU, sem escrever um único laço manual e sem duplicar o vetor de médias na memória. Nos próximos passos, vamos abrir o capô dessa mesma mecânica de leitura na RAM para entender `stride`, `view`, `reshape`, `contiguous` e movimentação para GPU.

## Referências

[^1]: **Tensor Indexing and Slicing** {*PyTorch Documentation*} ([PyTorch Docs](https://pytorch.org/docs/stable/tensors.html))
[^2]: **torch.where** {*PyTorch Documentation*} ([PyTorch Docs](https://pytorch.org/docs/stable/generated/torch.where.html))
[^3]: **Broadcasting semantics** {*PyTorch Documentation*} ([PyTorch Docs](https://pytorch.org/docs/stable/notes/broadcasting.html))
