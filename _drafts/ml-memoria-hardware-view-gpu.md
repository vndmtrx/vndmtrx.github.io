---
layout: post
title: "ML :: Memória e Hardware no PyTorch: view, reshape, contiguous e GPU"
subtitle: "O que acontece debaixo do capô quando um tensor muda de formato sem copiar bytes, quando o transpose quebra o view e como mover contas para a GPU"
author:
  - "Eduardo N. S. R."
date: 2026-12-27 14:37:19 GMT-3
ref_id: ml-memoria-hardware
permalink: /tutoriais/mente-latente/memoria-hardware-view-gpu/
category: Tutoriais
tags: [PyTorch, Memória, GPU, Tensores, Machine Learning, Inteligência Artificial]
series: Mente Latente
mermaid: true
labs: true
cite: true
published: false
---

Nos dois últimos capítulos, empacotamos temperaturas reais do INMET em grades multidimensionais, fatiando e operando tensores sem escrever um único laço `for`. Só que ficou uma ponta aberta de propósito: como o PyTorch consegue mudar o formato de um tensor, transpor eixos ou fazer *slicing* quase de graça, sem estourar a RAM? Hoje fechamos a base numérica abrindo o layout físico de memória (`stride`, `view`, `reshape` e `contiguous`) e vendo como mover tensores para a GPU com `.to(device)` sem cair nos erros clássicos de dispositivo.

> [!NOTE] Nota da Série
> Este é o **Capítulo 04** da série **Mente Latente**, em que construímos o Aprendizado de Máquina tijolo por tijolo com PyTorch. Todo o código, notebook exploratório (`caderno.ipynb`), resoluções comentadas (`gabarito.ipynb`) e testes automatizados deste post vivem na pasta `cap_04_memoria_hardware/` do [repositório oficial da série](https://github.com/vndmtrx/mente_latente).

Seguimos com o mesmo recorte do INMET 2026 importado de `cap_02_tensores_basico` ({% include post-ref.html ref_id="ml-tensores-basico" text="Capítulo 02" %}) e em continuidade direta com o *slicing* e o *broadcasting* do {% include post-ref.html ref_id="ml-broadcasting" text="Capítulo 03" %}.

{% include toc.html %}

## O segredo na RAM: tudo é uma fila reta com stride

Na cabeça de quem programa, `cidades_2d` é uma tabela com 3 linhas e 24 colunas. Na memória RAM física, não existem tabelas, cubos nem grades 4D. Existe apenas uma **única fila linear de 72 números `float32`** enfileirados um atrás do outro.

O que faz o PyTorch enxergar 3 cidades e 24 horas por cima dessa fila reta são apenas dois metadados minúsculos: o `shape` e o **`stride`**[^1]. O `stride` diz quantas posições pular na fila linear para avançar 1 passo em cada eixo.

```python
from cap_02_tensores_basico import criar_grade_temperaturas
from cap_04_memoria_hardware import inspecionar_layout_memoria

grade = criar_grade_temperaturas()
cidades_2d = grade["cidades_2d"]  # shape (3, 24)

layout = inspecionar_layout_memoria(cidades_2d)
for chave in ("shape", "stride", "storage_offset", "is_contiguous", "device", "numel"):
    print(f"{chave:15s}: {layout[chave]}")
```

No terminal, o layout aparece sem mistério:

```text
shape          : (3, 24)
stride         : (24, 1)
storage_offset : 0
is_contiguous  : True
device         : cpu
numel          : 72
```

Leia `stride = (24, 1)` ao pé da letra: para andar 1 hora na mesma cidade (eixo `1`), pule **1** número na RAM; para descer para a próxima cidade na mesma hora (eixo `0`), pule **24** números na RAM. É só isso.

> [!NOTE] Embedding Pessoal: A estante linear de livros e as regras de pulo
> Imagine todos os 72 valores como livros enfileirados numa única estante reta. Quando você chama `view(6, 12)` ou `transpose(0, 1)`, nenhum livro sai da prateleira. Em vez de carregar caixas de um lado para o outro, você só troca a regra de pulo anotada no seu caderno: "agora pule de 12 em 12 para trocar de bloco" ou "pule de 1 em 1 na linha e de 24 em 24 na coluna".
>
> O problema aparece quando a sua nova regra de pulo deixa de acompanhar a ordem física da estante (o tensor perde a contiguidade). Na hora em que você precisa reagrupar tudo em um formato incompatível com esses pulos tortos, não tem jeito: `.contiguous()` é o momento em que você finalmente tira os livros da prateleira e enfileira uma cópia física na nova ordem.

## Quando view funciona e quando ele quebra

Como `cidades_2d` está contíguo na memória, reorganizá-lo para `6` blocos de `12` horas com `.view(6, 12)` custa praticamente zero: o PyTorch cria um cabeçalho novo com `shape (6, 12)` e `stride (12, 1)` apontando para o **mesmo bloco de RAM**.

```python
from cap_04_memoria_hardware import compartilham_memoria

visao = cidades_2d.view(6, 12)
copia = cidades_2d.clone()

print("visao stride      :", visao.stride())
print("compartilha view? :", compartilham_memoria(cidades_2d, visao))
print("compartilha clone?:", compartilham_memoria(cidades_2d, copia))
```

Saída:

```text
visao stride      : (12, 1)
compartilha view? : True
compartilha clone?: False
```

Agora vamos quebrar isso de propósito. Se transpusermos `cidades_2d` com `.transpose(0, 1)`, o formato vira `(24, 3)` e o `stride` vira `(1, 24)`. Repare que a transposição também não copiou nada (`compartilham_memoria` continua `True`), mas `is_contiguous()` caiu para `False`.

Tente chamar `.view(-1)` nesse tensor transposto e o PyTorch trava na hora com `RuntimeError: view size is not compatible with input tensor's size and stride`.

```mermaid
flowchart LR
    A["cidades_2d (3, 24) stride (24, 1)"] -->|"transpose(0, 1) zero-copy"| B["transposta (24, 3) stride (1, 24)"]
    B -->|"view(-1)"| C["RuntimeError (não contíguo)"]
    B -->|"contiguous().view(-1)"| D["Cópia física -> (72,)"]
    B -->|"reshape(-1)"| E["Copia quando precisa -> (72,)"]
```

No módulo do capítulo, `demonstrar_view_vs_reshape_apos_transpose()` executa esse exato ciclo e compara os ponteiros de memória:

```python
from cap_04_memoria_hardware import demonstrar_view_vs_reshape_apos_transpose

res = demonstrar_view_vs_reshape_apos_transpose(cidades_2d)
print("stride_transposta          :", res["stride_transposta"])
print("transposta_compartilha_base:", res["transposta_compartilha_base"])
print("view_quebrou               :", res["view_quebrou"])
print("contigua_compartilha_base  :", res["contigua_compartilha_base"])
print("reshape_compartilha_base   :", res["reshape_compartilha_base"])
```

```text
stride_transposta          : (1, 24)
transposta_compartilha_base: True
view_quebrou               : True
contigua_compartilha_base  : False
reshape_compartilha_base   : False
```

Qual a diferença prática entre `view()` e `reshape()`[^2]?
- **`view()`** exige memória contígua e **garante** que nunca haverá cópia escondida; se não der para fazer *zero-copy*, ele falha alto e te avisa.
- **`reshape()`** tenta devolver uma *view* sem copiar quando o tensor está contíguo, mas **aloca uma cópia silenciosamente** quando não está (como depois de um `transpose()` ou `permute()`).

{% include lab.html
   id="cap04-memoria-stride"
   widget="tensor-grid"
   preset="cap04-memoria-stride"
   badge="CAP 04 · MEMÓRIA"
   title="Buffer 1D na RAM, stride, view vs clone e Preveja o índice"
   caption="Aplique view, transpose, fatiamento, contiguous e clone sobre arange(12), mutando [0, 0] e testando o RuntimeError de .view(-1)."
   summary="Visualizador do mapeamento (i, j) -> offset + i*s0 + j*s1 entre grade 2D e buffer linear 1D, com mutação compartilhada em views, isolamento de clone/contiguous, erro de transpose().view(-1) e desafio de cálculo do índice na RAM." %}

> [!IMPORTANT] Regra de bancada entre view e reshape
> Em código de treino sensível a memória (ou quando você quer ter certeza absoluta de que não está duplicando um tensor gigante no meio de um laço), prefira `.view()` (ou `.contiguous().view()` explícito). Quando a prioridade for ergonomia e o custo de uma eventual cópia for irrelevante, `.reshape()` resolve sem burocracia.

## Movendo tensores para a GPU com segurança

Tudo o que fizemos até aqui viveu na RAM da CPU. Quando você tem uma GPU NVIDIA (`cuda`) ou Apple Silicon (`mps`), mover um tensor para o acelerador é uma chamada direta a `.to(device)`[^3], usando o detector agnóstico de hardware que construímos no {% include post-ref.html ref_id="ml-introducao-pytorch" text="Capítulo 01" %}:

```python
from cap_04_memoria_hardware import mover_para_dispositivo

cidades_dev = mover_para_dispositivo(cidades_2d)
print("Dispositivo atual:", cidades_dev.device)
```

Dois cuidados evitam a maioria dos tombos com GPU em PyTorch:

1. **Nunca misture dispositivos na mesma operação:** tentar somar um tensor na `cpu` com outro na `cuda:0` dispara `RuntimeError: Expected all tensors to be on the same device`. Modelo e dados precisam estar no mesmo lugar.
2. **Transferir entre CPU e GPU tem pedágio:** atravessar o barramento PCIe copia todos os bytes para a VRAM da placa de vídeo. Mova o lote (*batch*) para a GPU uma vez, faça todas as contas lá dentro e só traga de volta para a CPU (`.cpu()`) o resultado pequeno que você precisa logar ou salvar.

> [!CAUTION] Mutação em view vs cópia entre dispositivos
> Diferente de `view()` na CPU, `.to("cuda")` sempre cria uma cópia independente na memória da GPU. Alterar o tensor na GPU nunca modifica o original na CPU (e vice-versa).

## Exercícios

Tente resolver os quatro exercícios no `caderno.ipynb` antes de abrir o `gabarito.ipynb`. Todas as resoluções abaixo estão testadas em `cap_04_memoria_hardware/test_cap_04.py`.

1. **Inspecionando `stride` após `view` e *slicing*:** A partir de `cidades_2d` `(3, 24)`, crie `blocos = cidades_2d.view(6, 12)` e `horas_pares = cidades_2d[:, ::2]`. Inspecione `shape`, `stride()` e `is_contiguous()` de ambos e explique por que apenas um deles perdeu a contiguidade.
   <details>
   <summary>Ver resolução</summary>

   ```python
   blocos = cidades_2d.view(6, 12)     # stride (12, 1), is_contiguous=True
   horas_pares = cidades_2d[:, ::2]    # stride (24, 2), is_contiguous=False (pulo de 2 no último eixo)
   ```

   </details>

2. **Mutação compartilhada vs `.clone()`:** Crie `base = torch.arange(12, dtype=torch.float32)`, faça `visao = base.view(3, 4)` e `protegida = base.clone().view(3, 4)`. Altere `visao[1, 2] = -99.0` e verifique `base[6]` e `protegida[1, 2]`.
   <details>
   <summary>Ver resolução</summary>

   ```python
   base = torch.arange(12, dtype=torch.float32)
   visao = base.view(3, 4)
   protegida = base.clone().view(3, 4)

   visao[1, 2] = -99.0
   assert base[6].item() == -99.0        # mudou junto
   assert protegida[1, 2].item() == 6.0  # intacto
   ```

   </details>

3. **Permutando um tensor 4D e achatando por cidade:** Pegue `mes_4d` `(4, 7, 3, 24)`, traga o eixo das cidades para a frente com `.permute(2, 0, 1, 3)` -> `(3, 4, 7, 24)` e achate cada cidade em um único vetor de `672` horas `(3, 672)` usando `.contiguous().view(3, -1)`.
   <details>
   <summary>Ver resolução</summary>

   ```python
   por_cidade = mes_4d.permute(2, 0, 1, 3)  # is_contiguous() == False
   achatado = por_cidade.contiguous().view(3, -1)  # shape (3, 672)
   ```

   </details>

4. **Movimentação agnóstica de hardware:** Use `mover_para_dispositivo()` em um tensor `t = torch.tensor([1.0, 2.0, 3.0])` e valide que `torch.equal(t_dev.cpu(), t)` retorna `True` independentemente de a máquina ter GPU ou não.
   <details>
   <summary>Ver resolução</summary>

   ```python
   t = torch.tensor([1.0, 2.0, 3.0])
   t_dev = mover_para_dispositivo(t)
   assert torch.equal(t_dev.cpu(), t)
   ```

   </details>

## Extra

Para medir o custo real de uma multiplicação matricial `A @ B` na CPU contra uma GPU dedicada, deixamos `benchmark_matmul_cpu_vs_gpu()` pronto usando `medir_tempo()` com sincronização explícita (`torch.cuda.synchronize()` / `torch.mps.synchronize()`):

```python
from cap_04_memoria_hardware import benchmark_matmul_cpu_vs_gpu

for n in (512, 2048):
    bench = benchmark_matmul_cpu_vs_gpu(n=n, repeticoes=10)
    print(f"n={n}: CPU={bench['tempo_cpu_ms']:.3f} ms | GPU={bench['tempo_acelerador_ms']:.3f} ms | speedup={bench['speedup']:.1f}x")
```

Rodando na nossa bancada com GPU (`AMD Ryzen 5 5500`, 6 threads PyTorch, contra uma `NVIDIA GeForce RTX 3070` de 8,0 GiB VRAM em WSL2, `PyTorch 2.14.1+cu126`), a mediana de 10 repetições entrega o retrato exato de por que tamanho de lote importa:

```text
n=512 : CPU=0.575 ms  | GPU=0.081 ms | speedup=7.1x
n=2048: CPU=54.261 ms | GPU=1.565 ms | speedup=34.7x
```

Com matrizes `512x512`, a GPU já é **7,1 vezes** mais rápida. Quando subimos para `2048x2048`, o custo fixo de disparar o *kernel* CUDA se dilui no volume de contas paralelas e o ganho salta para **34,7 vezes** (caindo de 54 ms para 1,5 ms). Em máquinas sem acelerador, a mesma função detecta o ambiente CPU-only e registra o fallback sem quebrar.

Com isso, fechamos a nossa base numérica. Nos próximos passos, deixamos de apenas manipular tensores e construímos o primeiro modelo capaz de aprender a partir de erros: o Perceptron de Rosenblatt.

## Referências

[^1]: **Tensor Views** {*PyTorch Documentation*} ([PyTorch Docs](https://pytorch.org/docs/stable/tensor_view.html))
[^2]: **torch.Tensor.reshape** {*PyTorch Documentation*} ([PyTorch Docs](https://pytorch.org/docs/stable/generated/torch.Tensor.reshape.html))
[^3]: **CUDA Semantics** {*PyTorch Documentation*} ([PyTorch Docs](https://pytorch.org/docs/stable/notes/cuda.html))
