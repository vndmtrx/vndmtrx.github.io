---
layout: post
title: "ML :: Introdução ao PyTorch, Laboratório e Hello World"
subtitle: "Montando a oficina da série Mente Latente com Docker e uv, rodando o primeiro tensor com gráfico, testes em pytest e baseline real em CPU e RTX 3070"
author:
  - "Eduardo N. S. R."
date: 2026-11-29 09:48:00 GMT-3
ref_id: ml-introducao-pytorch
permalink: /tutoriais/mente-latente/introducao-pytorch/
category: Tutoriais
tags: [PyTorch, Python, Docker, Machine Learning, Inteligência Artificial]
series: Mente Latente
mermaid: true
cite: true
---

No capítulo anterior, percorremos oitenta anos de história do Aprendizado de Máquina, do neurônio lógico de 1943 aos modelos fundacionais contemporâneos. História dá mapa e vocabulário, mas ninguém aprende a construir redes neurais lendo linha do tempo. A partir de agora a teoria desce para a bancada: vamos montar o laboratório oficial da série, entender por que o PyTorch existe, rodar nosso primeiro código tensorial com gráfico e medir quanto tempo o nosso hardware realmente leva para fazer conta.

> [!NOTE] Nota da Série
> Este é o **Capítulo 01** da série **Mente Latente**, em que construímos o Aprendizado de Máquina tijolo por tijolo com PyTorch. Todo o código, notebook exploratório e testes automatizados deste post vivem na pasta `cap_01_introducao/` do [repositório oficial da série](https://github.com/vndmtrx/mente_latente).

Se você ainda não leu o {% include post-ref.html ref_id="ml-historia-aprendizado-de-maquina" text="panorama histórico do Post 0" %}, vale deixar aberto em outra aba como mapa. Antes de instalar qualquer pacote, vale alinhar uma decisão prática que vai economizar horas de dor de cabeça nos próximos capítulos: como organizar código de experimento sem cair nos dois extremos clássicos de quem estuda ML. De um lado, existe o notebook gigante de oitocentas células que só funciona se você rodar a célula 14 antes da 9 e nunca mais reiniciar o kernel. Do outro, existe a tentação de escrever um mini-framework cheio de abstrações antes mesmo de entender um produto escalar. Não vamos fazer nenhum dos dois.

{% include toc.html %}

## O que o PyTorch realmente resolve

Python é uma linguagem fantástica para expressar ideias científicas rapidamente, mas tem um defeito estrutural quando o assunto é cálculo numérico intensivo: cada número em uma lista Python comum é um objeto completo na memória, com ponteiro, contador de referências e checagem dinâmica de tipo a cada volta de um laço `for`. Somar duzentos mil números em uma lista Python obriga o interpretador a fazer duzentos mil despachos dinâmicos, um por um.

É exatamente esse gargalo que o **PyTorch**[^1] resolve, apoiado por um núcleo escrito em C++, CUDA e bibliotecas otimizadas de álgebra linear (como MKL/oneDNN na CPU e cuBLAS na GPU). Quando você cria um tensor no PyTorch, os números ficam empacotados lado a lado em um bloco contíguo de memória com um tipo fixo (em geral `float32`). Uma única instrução em Python dispara um laço compilado que usa instruções vetoriais da CPU (SIMD) ou milhares de núcleos em paralelo na GPU.

Além do motor numérico, nosso laboratório se apoia em apenas quatro outras peças enxutas:

- **NumPy**[^2]: base numérica universal do ecossistema Python e ponte natural quando precisamos conversar com ferramentas de visualização ou dados tabulares.
- **Matplotlib**[^3]: biblioteca de gráficos para enxergar curvas de erro, sinais, fronteiras de decisão e distribuições. Em Aprendizado de Máquina, olhar para o gráfico quase sempre revela um bug mais rápido do que olhar para mil linhas de log.
- **JupyterLab**[^4]: nossa bancada interativa para testar hipóteses célula por célula, quebrar parâmetros e observar o resultado imediatamente.
- **pytest**[^5]: nossa rede de segurança automatizada. Como os capítulos futuros vão importar funções escritas nos capítulos anteriores, cada módulo publicado ganha testes para garantir que um tijolo antigo nunca quebre silenciosamente.

### Por que PyTorch e não NumPy puro, TensorFlow ou JAX

Quem chega agora a uma série de Aprendizado de Máquina quase sempre traz duas perguntas legítimas: se o NumPy já resolve a lentidão dos laços Python usando C por baixo dos panos, por que precisamos do PyTorch? E, entre as bibliotecas de Deep Learning disponíveis hoje, por que escolher PyTorch em vez de TensorFlow/Keras ou JAX?

A primeira resposta é direta. O NumPy é excelente para álgebra linear na CPU, mas para por aí: ele não roda em GPUs NVIDIA nem Apple Silicon e não possui motor de diferenciação automática embutido. No PyTorch, você ganha essas duas peças mantendo uma API bem parecida com a do NumPy. Muda o dispositivo para `cuda` quando o problema cresce e deixa o motor interno rastrear as derivadas necessárias para treinar redes neurais.

E a escolha do framework?

O TensorFlow (com o Keras por cima) dominou a primeira onda industrial de Deep Learning, mas nasceu preso à ideia de montar grafos estáticos antes de executar qualquer conta, o que tornava a depuração árdua. Mesmo depois de adotar execução imediata na versão 2, o PyTorch já havia conquistado pesquisadores e engenheiros por um motivo simples: ele se comporta como Python de verdade. Você coloca um `print()` no meio do modelo, inspeciona o formato de um tensor em qualquer linha, usa `if` e `for` normais e depura com ferramentas comuns.

Já o JAX é uma ferramenta fantástica, inspirada em programação funcional pura, com compilação XLA agressiva e excelente desempenho em larga escala. O preço dessa pureza funcional, porém, é uma curva inicial mais áspera: não há estado mutável implícito, o controle de sementes aleatórias exige passar chaves manualmente a cada passo e o estilo é menos intuitivo para quem está montando seus primeiros modelos do zero. Para aprender construindo tijolo por tijolo e ainda sair dominando a ferramenta padrão da indústria e da academia em 2026, o PyTorch é a escolha mais honesta.

## A arquitetura do nosso laboratório

Cada capítulo da série no repositório `mente_latente` nasce como um pacote Python importável independente (`cap_01_introducao/`, `cap_02_tensores_basico/`, e assim por diante). Isso nos permite seguir o ciclo *Construir -> Quebrar -> Consertar -> Construir* sem acumular código descartável.

```mermaid
flowchart LR
    EXP["<b>1. Bancada</b><br>caderno.ipynb<br>Explorar e quebrar"]
    MOD["<b>2. Tijolo</b><br>codigo.py<br>Funções reutilizáveis"]
    TST["<b>3. Validação</b><br>test_cap_XX.py<br>pytest verde"]

    EXP --> MOD --> TST

    class EXP key;
    class MOD neutral;
    class TST success;
```

Repare no fluxo acima: o Jupyter serve para sujar as mãos, testar variações e visualizar gráficos. Quando entendemos o que funciona, consolidamos a lógica em `codigo.py`, travamos o comportamento esperado em `test_cap_01.py` e seguimos em frente sabendo que o próximo capítulo pode importar esse tijolo diretamente.

## Montando a bancada em minutos

Você tem dois caminhos oficiais para acompanhar toda a série. O primeiro não exige instalar Python, PyTorch nem Jupyter na sua máquina; o segundo é ideal se você prefere rodar nativamente ou precisa acelerar os experimentos em uma GPU NVIDIA.

### Caminho 1: Contêiner Docker pronto para CPU

Se o objetivo é começar agora sem brigar com versões de Python ou dependências locais, o caminho mais limpo é subir a imagem oficial **Jupyter PyTorch Notebook** (`quay.io/jupyter/pytorch-notebook:latest`)[^6]. Ela já vem com PyTorch configurado para CPU, JupyterLab, NumPy e Matplotlib prontos.

Não precisamos construir imagem customizada nem inventar Dockerfile complexo. Na raiz do repositório `mente_latente`, o arquivo `docker-compose.yml` tem apenas dez linhas:

```yaml
services:
  torch:
    image: quay.io/jupyter/pytorch-notebook:latest
    container_name: torch
    ports:
      - "8888:8888"
    volumes:
      - .:/home/jovyan/work
    stdin_open: true
    tty: true
```

Clone o repositório e suba o ambiente com um único comando:

```bash
git clone https://github.com/vndmtrx/mente_latente.git
cd mente_latente
docker compose up
```

Na primeira execução, o Docker vai baixar a imagem e iniciar o servidor JupyterLab. Observe a saída do terminal: você verá uma URL parecida com `http://127.0.0.1:8888/lab?token=...`. Basta abrir esse endereço no navegador, entrar na pasta `work/cap_01_introducao/` e abrir o `caderno.ipynb` para começar a rodar os experimentos na hora (além do PyTorch, essa imagem herda do `scipy-notebook` e já traz NumPy, Pandas, SciPy, Matplotlib e Scikit-learn prontos).

Vale entender dois detalhes dessa configuração antes de seguir. O primeiro é o mapeamento `.:/home/jovyan/work` na seção `volumes`: ele cria um espelho direto (*bind-mount*) da pasta do seu computador dentro do contêiner. Isso significa que o contêiner é totalmente descartável: se você derrubá-lo com `docker compose down`, nenhum notebook editado nem arquivo `.py` se perde, porque tudo continua salvo no seu disco local. O segundo é o `token` na URL do JupyterLab. Como um notebook consegue executar qualquer comando shell dentro do ambiente, o Jupyter exige essa chave aleatória por padrão para impedir que outra página aberta no seu navegador tente enviar código para a porta `8888`. Mantenha o token ativo em vez de desabilitar a autenticação por preguiça.

Como o contêiner fica com o nome `torch`, você também pode abrir um terminal interativo dentro dele quando precisar (e, caso queira rodar a suíte `pytest` lá dentro, basta instalar o `pytest` uma vez):

```bash
# Abrir um terminal interativo dentro do contêiner
docker exec -it torch bash

# Opcional: instalar o pytest (não vem na imagem padrão) e rodar os testes
docker exec -it torch pip install -q pytest
docker exec -it -w /home/jovyan/work torch pytest -v
```

Se preferir não usar Docker Compose, o comando `docker run` equivalente faz exatamente a mesma coisa:

```bash
docker run -it --rm \
  -p 8888:8888 \
  -v "$(pwd):/home/jovyan/work" \
  quay.io/jupyter/pytorch-notebook:latest
```

Para boa parte dos capítulos iniciais da série (tensores, Perceptron, Regressão Linear, Gradiente Descendente e redes rasas), esse contêiner em CPU dá e sobra com muita folga.

> [!TIP] Usando Windows? Vá de WSL com Debian
> Se você está no Windows, minha recomendação sincera (confesso: sou fã declarado de Debian) é rodar todo o fluxo dentro do **WSL2 com uma imagem Debian** (`wsl --install -d Debian`). Além de evitar problemas chatos de caminhos com barra invertida, permissões de volume e ferramentas Unix ausentes, o WSL2 expõe placas NVIDIA direto para o Linux sem gambiarra: no meu desktop com RTX 3070, o Debian no WSL2 enxerga a GPU nativamente assim que o driver da NVIDIA está atualizado no Windows.

### Caminho 2: Ambiente nativo com uv

Se você prefere rodar fora de contêineres ou quer usar sua GPU NVIDIA localmente, adotamos o **`uv`**[^7] como gerenciador de ambiente e dependências do projeto. Ele substitui o combo lento de `python -m venv` + `pip install` por um único binário escrito em Rust que resolve e instala pacotes em poucos segundos, gerando um arquivo de trava (`uv.lock`) reproduzível.

Quem já tentou configurar bibliotecas de Ciência de Dados no Linux conhece bem o motivo de não usar mais `pip install` solto. Em distribuições modernas como o Debian 13 e o Ubuntu atual, tentar instalar pacotes direto no Python do sistema bate de frente na proteção do PEP 668 (`error: externally-managed-environment`), criada para impedir que o `pip` quebre bibliotecas críticas gerenciadas pelo `apt`. Mesmo criando um `venv` manual com `requirements.txt`, surge outro problema clássico: o `requirements.txt` costuma listar apenas os pacotes principais sem travar toda a árvore de subdependências, abrindo espaço para incompatibilidades silenciosas entre versões de `numpy`, `matplotlib` e `torch` meses depois. O `conda` tentou resolver isso no passado, mas cobra o preço em instalações pesadas e resolução lenta. O par `pyproject.toml` + `uv.lock` entrega isolamento limpo, instalação rápida e a garantia real de que a sua máquina vai rodar as mesmas versões testadas aqui.

Para instalar o `uv` no Linux ou macOS:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

No Windows (caso opte por PowerShell nativo em vez do WSL), a documentação oficial oferece o instalador equivalente via `irm https://astral.sh/uv/install.ps1 | iex`.

> [!TIP] Evite baixar 2,5 GB de CUDA sem necessidade
> No Linux, instalar `torch` direto do PyPI padrão baixa todas as bibliotecas CUDA da NVIDIA (mais de 2,5 GB), mesmo em notebooks que só têm CPU. No nosso `pyproject.toml`, configuramos dois extras mutuamente exclusivos: `--extra cpu` (wheel leve de ~200 MB) e `--extra cu126` (CUDA 12.6 para placas NVIDIA).

Seguindo o guia oficial de integração do `uv` com PyTorch[^8], basta escolher o comando correspondente ao seu hardware dentro da pasta `mente_latente`:

```bash
# Máquinas sem GPU NVIDIA (download leve, ~200 MB)
uv sync --extra cpu

# Máquinas com GPU NVIDIA (CUDA 12.6)
uv sync --extra cu126
```

Com o ambiente sincronizado, você não precisa sequer ativar o `.venv` manualmente; o prefixo `uv run` executa qualquer ferramenta direto dentro do ambiente isolado:

```bash
# Executar a suíte de testes
uv run pytest -v

# Abrir o JupyterLab local
uv run jupyter lab
```

> [!TIP] Subi o JupyterLab, e agora?
> Se é a sua primeira vez no Jupyter, o fluxo é mais simples do que parece: você não precisa copiar nem fazer upload de nenhum arquivo pela interface web. Como a pasta `mente_latente` já está montada no contêiner (ou aberta direto pelo `uv`), basta abrir a URL exibida no terminal, navegar pelo painel esquerdo até `work/cap_01_introducao/` (no Docker) ou `cap_01_introducao/` (no `uv`) e dar duplo clique em `caderno.ipynb`. Para rodar uma célula de código, clique dentro dela e aperte **`Shift + Enter`** (o resultado aparece logo abaixo e o cursor já pula para a próxima). Quando quiser testar os exercícios, clique no botão **`+`** na barra superior para abrir uma célula em branco, e tudo o que você salvar (`Ctrl + S`) fica gravado direto no seu disco local.

> [!WARNING] Armadilhas clássicas de ambiente e notebooks
> Dois tropeços costumam roubar tempo de iniciantes no primeiro dia. O primeiro é rodar `jupyter lab` ou `pytest` instalados globalmente no sistema em vez da versão de dentro do `.venv` (se der `ModuleNotFoundError: No module named 'torch'`, confira se usou `uv run` ou o contêiner). O segundo é editar células fora de ordem no Jupyter e esquecer variáveis antigas vivas na memória: sempre que terminar um experimento no notebook, rode **Restart Kernel and Run All Cells** para ter certeza de que ele executa limpo do topo ao fim.

## Nosso Hello World no PyTorch

Com a oficina de pé, vamos ao primeiro contato real com o código em `cap_01_introducao/codigo.py`. Antes de gerar qualquer gráfico, começamos pelo básico: identificar em qual hardware o PyTorch vai rodar (`cuda`, `mps` no Apple Silicon ou `cpu`) e executar nossa primeira operação com dois tensores.

```python
import torch


def detectar_dispositivo() -> torch.device:
    """Retorna o melhor acelerador disponível: CUDA, MPS ou CPU."""
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


dispositivo = detectar_dispositivo()

a = torch.tensor([1.0, 2.0, 3.0, 4.0], device=dispositivo)
b = torch.tensor([10.0, 20.0, 30.0, 40.0], device=dispositivo)
c = a * b + 1.0

print("c:", c)
print("shape:", c.shape, "| dtype:", c.dtype, "| device:", c.device)
```

Rodando esse trecho no notebook (em uma máquina CPU-only), a saída aparece na hora:

```text
c: tensor([11., 21., 31., 41.])
shape: torch.Size([4]) | dtype: torch.float32 | device: cpu
```

> [!IMPORTANT] O que é um tensor e por que ele é a peça central do PyTorch
> Um **tensor** é uma grade multidimensional de números do mesmo tipo (como `float32` ou `int64`) armazenados lado a lado em um bloco contíguo de memória. Ele é a generalização natural daquilo que você já conhece: um número solto é um tensor 0D (escalar), uma lista de números é um tensor 1D (vetor), uma tabela é um tensor 2D (matriz) e uma imagem colorida com largura, altura e 3 canais RGB é um tensor 3D.
>
> No PyTorch, tudo vira tensor por dois motivos decisivos. Primeiro, por desempenho e portabilidade: o mesmo código roda em instruções vetoriais da CPU ou em milhares de núcleos de uma GPU mudando apenas o `device`. Segundo, porque o tensor do PyTorch sabe rastrear as operações feitas sobre ele para calcular derivadas automaticamente, o motor que permite a qualquer rede neural aprender ajustando seus pesos.

## Nosso primeiro gráfico com Matplotlib

Com o Hello World funcionando, vamos dar o segundo passo do laboratório: gerar um sinal senoidal com ruído gaussiano usando tensores e desenhá-lo com o Matplotlib. Essa peça vive em `gerar_sinal_ruidoso()` e `plotar_sinal()` dentro de `cap_01_introducao/codigo.py`:

```python
def gerar_sinal_ruidoso(
    n_pontos: int = 200,
    frequencia: float = 2.0,
    nivel_ruido: float = 0.25,
    seed: int = 42,
) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
    """Gera uma onda senoidal limpa e sua versão com ruído gaussiano."""
    gerador = torch.Generator().manual_seed(seed)
    x = torch.linspace(0.0, 2.0 * torch.pi, steps=n_pontos, dtype=torch.float32)
    y_limpo = torch.sin(frequencia * x)
    ruido = torch.randn(n_pontos, generator=gerador, dtype=torch.float32) * nivel_ruido
    y_ruidoso = y_limpo + ruido
    return x, y_limpo, y_ruidoso
```

Um detalhe sutil que vale notar já no Capítulo 01 é a escolha do `torch.Generator().manual_seed(seed)`. Quem vem do desenvolvimento de software tradicional está acostumado a funções determinísticas: entra `2 + 2`, sai `4` toda vez. Em Aprendizado de Máquina, a aleatoriedade entra em quase tudo. Nós sorteamos pesos iniciais para quebrar simetrias, embaralhamos lotes de dados a cada época de treino, desligamos neurônios para evitar decoreba e, como fizemos aqui, adicionamos ruído sintético para simular sensores do mundo real.

Sem controle sobre isso, depurar vira um pesadelo.

Você altera um parâmetro, o resultado piora um pouco e nunca sabe se a mudança foi ruim ou se deu apenas azar no sorteio daquela rodada. É para isso que serve a semente (*seed*). Computadores comuns não geram aleatoriedade verdadeira, e sim sequências pseudoaleatórias calculadas por fórmula a partir de um número inicial. Fixando `seed=42`, qualquer pessoa que rodar `gerar_sinal_ruidoso()` na própria máquina vai obter os mesmos duzentos pontos azuis da imagem abaixo.

A diferença prática entre chamar o global `torch.manual_seed(42)` e criar um objeto `torch.Generator().manual_seed(42)` local é o isolamento. Alterar a semente global muda o estado aleatório do programa inteiro, criando acoplamento invisível entre funções que nem deveriam saber que a outra existe. Com um `Generator` local, nossa função se torna reproduzível e autossuficiente, o que também permite escrever testes automatizados rigorosos em `pytest` verificando igualdade exata de tensores. Vale apenas guardar uma ressalva realista para os posts futuros: mesmo com a mesma semente, cálculos pesados em CPU e em GPU podem divergir na última casa decimal por causa da ordem diferente com que somas de ponto flutuante são acumuladas em paralelo.

Ao passar `(x, y_limpo, y_ruidoso)` para `plotar_sinal(...)`, obtemos nosso primeiro gráfico gerado diretamente por tensores PyTorch convertidos para NumPy na hora de desenhar:

![Gráfico de uma curva senoidal vermelha contínua sobreposta por 200 pontos azuis dispersos com ruído gaussiano, gerado pelo módulo cap_01_introducao]({{ '/assets/images/posts/ml-cap-01-introducao/sinal_ruidoso.png' | relative_url }}){: .plot-invert }

Note que no `plotar_sinal` fazemos `x.detach().cpu().numpy()` antes de entregar os dados ao Matplotlib. Mesmo que hoje o tensor esteja na CPU, esse hábito defensivo garante que o código de plotagem nunca quebre quando um tensor estiver morando na memória da GPU ou carregando histórico de gradientes nos posts futuros.

## Nosso primeiro pytest verde

Para fechar o ciclo da oficina, cada capítulo precisa provar que seu contrato básico funciona. No arquivo `cap_01_introducao/test_cap_01.py`, validamos o comportamento esperado das nossas funções: detecção de dispositivo, campos obrigatórios do resumo de ambiente, reprodutibilidade e `shape` do `gerar_sinal_ruidoso`, caso limite com `nivel_ruido=0.0`, salvamento do gráfico em disco e a estrutura do utilitário de medição de tempo.

Rodando a suíte com `uv` (ou via `docker exec -it -w /home/jovyan/work torch pytest -v`):

```text
$ uv run pytest -v
============================= test session starts ==============================
collected 8 items

cap_01_introducao/test_cap_01.py::test_detectar_dispositivo_valido PASSED [ 12%]
cap_01_introducao/test_cap_01.py::test_resumo_ambiente_campos_obrigatorios PASSED [ 25%]
cap_01_introducao/test_cap_01.py::test_medir_tempo_estatisticas_consistentes PASSED [ 37%]
cap_01_introducao/test_cap_01.py::test_medir_tempo_valida_parametros PASSED [ 50%]
cap_01_introducao/test_cap_01.py::test_gerar_sinal_ruidoso_reprodutibilidade_e_shapes PASSED [ 62%]
cap_01_introducao/test_cap_01.py::test_gerar_sinal_ruidoso_sem_ruido PASSED [ 75%]
cap_01_introducao/test_cap_01.py::test_executar_baseline_hardware_estrutura PASSED [ 87%]
cap_01_introducao/test_cap_01.py::test_plotar_sinal_salva_png PASSED     [100%]

============================== 8 passed in 5.56s ===============================
```

Oito testes verdes. Com isso, o essencial do Capítulo 01 está completo: temos ambiente reproduzível, primeiro gráfico no ar e um módulo testado pronto para ser importado nos posts futuros.

## Extra: coletando o baseline de hardware do laboratório

Esta seção é opcional e não precisa ser destrinchada agora. Como vamos comparar tempos de execução em CPU e GPU ao longo dos posts futuros, deixei pronta em `cap_01_introducao/codigo.py` a função `executar_baseline_hardware()`, que já cuida de aquecimento (*warmup*) e sincronização de GPU nos bastidores (os detalhes de como GPU e memória funcionam ficam para posts futuros).

Para medir a sua própria máquina, basta chamar duas linhas no notebook `caderno.ipynb`:

```python
from cap_01_introducao import executar_baseline_hardware

baseline = executar_baseline_hardware()
```

> [!NOTE] Os dois ambientes reais medidos nesta série
> Para termos uma régua honesta desde o primeiro capítulo, rodei `executar_baseline_hardware()` em duas máquinas reais do meu laboratório:
> 1. **Notebook (CPU-only):** Debian GNU/Linux 13 (trixie) nativo, Intel Core i7-11390H (4 threads PyTorch), PyTorch `2.15.0+cpu`.
> 2. **Desktop com GPU:** Windows rodando **WSL2 com Debian 13 (trixie)**, AMD Ryzen 5 5500 (6 threads PyTorch) e **NVIDIA GeForce RTX 3070 (8 GiB VRAM)**, PyTorch `2.14.1+cu126`.

A tabela abaixo resume a **mediana em milissegundos** (10 repetições após 2 rodadas de aquecimento) em três cargas representativas: uma operação vetorial simples (`a * b + c` em 200.000 números) e duas multiplicações de matrizes quadradas (`matmul`, a operação central de qualquer rede neural moderna):

| Operação | Notebook CPU (i7-11390H) | Desktop CPU (Ryzen 5 5500, WSL2) | Desktop GPU (RTX 3070, WSL2 CUDA) | GPU vs Notebook CPU |
| :--- | ---: | ---: | ---: | ---: |
| Element-wise 200k (Python puro) | 17,04 ms | 8,67 ms | N/A (roda na CPU) | N/A |
| Element-wise 200k (PyTorch) | 0,106 ms | 0,060 ms | 0,041 ms | 2,6x |
| `matmul` 512 x 512 (`float32`) | 2,47 ms | 0,589 ms | 0,082 ms | 30,2x |
| `matmul` 2048 x 2048 (`float32`) | 186,06 ms | 55,13 ms | 1,57 ms | 118,8x |

Três conclusões práticas saltam aos olhos nesses números:

1. **Só sair do laço Python para o PyTorch em CPU já muda o jogo:** nos duzentos mil números, o PyTorch em CPU foi **160x mais rápido** que a lista Python pura no notebook (17,04 ms contra 0,106 ms) e **145x mais rápido** no Ryzen 5 5500.
2. **GPU não faz milagre em carga minúscula:** na operação element-wise de 200k elementos, a RTX 3070 baixou de 0,060 ms para 0,041 ms (apenas ~1,5x frente à CPU da mesma máquina). Quando a conta é muito pequena, o custo fixo de disparar um kernel na placa compete com o cálculo em si.
3. **Quando a matriz cresce, o paralelismo da GPU muda a ordem de grandeza:** numa multiplicação `2048 x 2048` (cerca de 17 bilhões de operações de ponto flutuante por chamada), o notebook leva quase um quinto de segundo (186 ms), o Ryzen 5 5500 leva 55 ms e a RTX 3070 liquida o serviço em **1,57 ms** (quase **119x mais rápida** que o notebook).

Por trás desses três comportamentos existe uma diferença física simples entre como uma CPU e uma GPU são desenhadas. Uma CPU moderna lembra um pequeno time de especialistas muito rápidos: poucos núcleos (quatro, seis, oito ou dezesseis), caches enormes e circuitos sofisticados de previsão de desvio feitos para minimizar a latência de tarefas sequenciais cheias de `if` e `else`, como rodar um sistema operacional ou um navegador. Já uma GPU lembra um estádio lotado com milhares de trabalhadores mais simples (a RTX 3070 reúne 5.888 núcleos CUDA). Cada núcleo individual é menos versátil do que um núcleo de CPU, mas todos eles executam a mesma operação aritmética ao mesmo tempo sobre pedaços diferentes de uma matriz gigante. A CPU otimiza **latência** (terminar uma tarefa complexa rápido); a GPU otimiza **vazão** (esmagar bilhões de contas simples em paralelo).

Existe ainda um segundo fator que explica por que a GPU não ganha em tudo: memória separada. A CPU conversa direto com a RAM do computador; a GPU só consegue processar dados que já estejam na própria VRAM. Mover um tensor pequeno da RAM para a VRAM pelo barramento PCIe, disparar o kernel na placa e trazer o resultado de volta cobra um pedágio fixo de dezenas de microssegundos. Em um vetor minúsculo, você gasta mais tempo no pedágio do que na conta. Em uma multiplicação de matrizes grande (onde o volume de contas cresce com o cubo do tamanho, enquanto a memória cresce apenas com o quadrado), o pedágio vira troco de bala perto da avalanche de cálculos paralelos.

Guardar essa tabela aqui serve como régua de referência para os posts futuros: você já sabe que pode acompanhar confortavelmente os primeiros capítulos em CPU no Docker, e também já enxerga na prática por que a GPU vai se tornar preciosa quando os modelos crescerem.

## Exercícios

Para aquecer os dedos no JupyterLab sem nenhuma complicação, teste os quatro desafios rápidos abaixo em uma célula nova.

**1. Some e multiplique dois números usando tensores**

Crie dois tensores simples com apenas um número cada (`a = torch.tensor(7)` e `b = torch.tensor(3)`) e calcule `a + b` e `a * b`.

<details markdown="1">
<summary>Ver resposta</summary>

```python
import torch

a = torch.tensor(7)
b = torch.tensor(3)

print(a + b)  # tensor(10)
print(a * b)  # tensor(21)
```

*Um tensor com um único número é chamado de escalar: ele se comporta como um número comum, mas já vive dentro do motor do PyTorch.*

</details>

**2. Crie um vetor e uma matriz**

Usando `torch.tensor(...)`, crie um vetor (uma lista simples de 3 números, como `[1, 2, 3]`) e uma matriz 2 por 2 (uma lista de duas listas, como `[[1, 2], [3, 4]]`). Imprima os dois e veja o que `.shape` mostra em cada caso.

<details markdown="1">
<summary>Ver resposta</summary>

```python
vetor = torch.tensor([1, 2, 3])
matriz = torch.tensor([
    [1, 2],
    [3, 4],
])

print(vetor, vetor.shape)    # tensor([1, 2, 3]) torch.Size([3])
print(matriz, matriz.shape)  # tensor([[1, 2], [3, 4]]) torch.Size([2, 2])
```

*O vetor tem um único eixo (tamanho 3); a matriz tem dois eixos (2 linhas e 2 colunas).*

</details>

**3. Opere um vetor inteiro de uma vez sem laço for**

Pegue o vetor `v = torch.tensor([10, 20, 30])` e teste `v + 5` e `v * 2`. O que o PyTorch devolve?

<details markdown="1">
<summary>Ver resposta</summary>

```python
v = torch.tensor([10, 20, 30])

print(v + 5)  # tensor([15, 25, 35])
print(v * 2)  # tensor([20, 40, 60])
```

*Sem escrever nenhum laço `for`, o PyTorch aplica a conta em todos os elementos do vetor de uma só vez. É essa ideia simples que vai escalar para milhões de números ao longo da série.*

</details>

**4. Multiplique uma matriz por um vetor e calcule a transposta**

Crie a matriz `M = torch.tensor([[1, 2], [3, 4]])` e o vetor `v = torch.tensor([10, 20])`. Teste o operador `@` fazendo `M @ v` e depois veja o que `M.T` faz com as linhas e colunas da matriz.

<details markdown="1">
<summary>Ver resposta</summary>

```python
M = torch.tensor([
    [1, 2],
    [3, 4],
])
v = torch.tensor([10, 20])

print(M @ v)  # tensor([ 50, 110])
print(M.T)    # tensor([[1, 3], [2, 4]])
```

- `M @ v` faz a multiplicação matricial: linha 1 (`1*10 + 2*20 = 50`) e linha 2 (`3*10 + 4*20 = 110`).
- `M.T` calcula a **transposta**, trocando linhas por colunas.

*O operador `@` e a transposta `.T` vão aparecer o tempo todo nos posts futuros quando começarmos a passar dados pelas camadas de uma rede neural.*

</details>

## Próximo passo

Antes de fechar, um pequeno *mea culpa*: talvez este nosso Hello World não tenha sido tão simples quanto prometemos lá no início. Entre Docker, `uv`, detecção de dispositivo, gráfico com ruído gaussiano, testes em `pytest` e um extra com benchmark de GPU, acabamos montando uma oficina completa logo no primeiro dia. No fim das contas, essa quebra de expectativa joga a nosso favor: quase tudo o que apareceu aqui vai voltar o tempo todo nos posts futuros.

Com a bancada pronta, no próximo capítulo abrimos o capô do objeto central de toda a biblioteca: **tensores no PyTorch**, seus tipos numéricos (`float32`, `int64`), dimensões (`ndim`, `shape`) e por que a forma como você organiza números na memória dita tudo o que uma rede neural consegue fazer.

## Referências

[^1]: **PyTorch Documentation** {*PyTorch Foundation*} ([pytorch.org](https://pytorch.org/docs/stable/index.html))
[^2]: **NumPy Documentation** {*NumPy Developers*} ([numpy.org](https://numpy.org/doc/stable/))
[^3]: **Matplotlib Documentation** {*Matplotlib Development Team*} ([matplotlib.org](https://matplotlib.org/stable/))
[^4]: **JupyterLab Documentation** {*Project Jupyter*} ([jupyterlab.readthedocs.io](https://jupyterlab.readthedocs.io/en/stable/))
[^5]: **pytest Documentation** {*pytest Development Team*} ([docs.pytest.org](https://docs.pytest.org/en/stable/))
[^6]: **Jupyter Docker Stacks: Selecting an Image (`pytorch-notebook`)** {*Project Jupyter*} ([jupyter-docker-stacks.readthedocs.io](https://jupyter-docker-stacks.readthedocs.io/en/latest/using/selecting.html))
[^7]: **uv Documentation** {*Astral*} ([docs.astral.sh](https://docs.astral.sh/uv/))
[^8]: **Using uv with PyTorch** {*Astral*} ([docs.astral.sh](https://docs.astral.sh/uv/guides/integration/pytorch/))
