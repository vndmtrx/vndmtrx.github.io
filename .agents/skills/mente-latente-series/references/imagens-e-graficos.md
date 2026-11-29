# Padrão de Imagens e Gráficos (Matplotlib + Dark Mode)

Referência sob demanda da série **Mente Latente** para gerar, salvar e incorporar gráficos e imagens nos posts do blog `vndmtrx.github.io`, garantindo leitura impecável tanto no tema claro (`#ffffff`) quanto no tema escuro Monokai (`#272822`).

---

## 1. Onde Salvar as Imagens

Todas as imagens geradas para um capítulo ficam na pasta dedicada do post dentro do repositório do blog:

```text
assets/images/posts/ml-cap-XX-<slug>/
└── nome_descritivo.png
```

Exemplo (Capítulo 01):
`assets/images/posts/ml-cap-01-introducao/sinal_ruidoso.png`

---

## 2. Integração com Dark Mode (`{: .plot-invert }`)

O tema do blog define a classe opt-in `.plot-invert` em `_sass/layout/_post.scss`:

```scss
img.plot-invert {
  border-radius: 6px;
}
html[data-theme="dark"] img.plot-invert {
  filter: invert(0.88) hue-rotate(180deg);
}
```

### Por que PNG Transparente + `.plot-invert`?

O filtro CSS `invert()` atua apenas sobre pixels opacos e **preserva o canal alpha (transparência)**:

- **No tema claro:** o fundo transparente mostra diretamente o `#ffffff` da página, e eixos/títulos/bordas aparecem em preto nítido.
- **No tema escuro:** o fundo transparente continua transparente (absorvendo exatamente o `#272822` do tema Monokai, sem retângulo cinza em volta), os textos/eixos pretos viram claros automaticamente e o `hue-rotate(180deg)` traz o matiz das curvas coloridas de volta (vermelho continua vermelho, azul continua azul).

### Uso no Markdown do Post

Sempre use `relative_url`, texto alternativo descritivo e a classe `{: .plot-invert }` ao final da imagem:

```markdown
![Descrição clara do que o gráfico mostra]({{ '/assets/images/posts/ml-cap-XX-slug/nome_grafico.png' | relative_url }}){: .plot-invert }
```

---

## 3. Padrão de Geração no Matplotlib

Ao gerar gráficos em `cap_XX_<nome>/codigo.py` destinados ao blog:

1. **Transparência total no `savefig`:** passe `transparent=True`, `dpi=150` e `bbox_inches="tight"`.
2. **Legenda sem caixa branca opaca:** use `ax.legend(frameon=False)` (preferencial) ou `ax.legend(facecolor="none", edgecolor="0.6")`. Se deixar o padrão `frameon=True` com fundo branco, a legenda vira um retângulo cinza flutuante no tema escuro.
3. **Eixos e textos escuros padrão:** mantenha texto, ticks e spines no preto/cinza-escuro padrão do Matplotlib para inverterem limpos no dark mode.
4. **Grade (`grid`) sutil:** `ax.grid(True, linestyle="--", alpha=0.3)` aparece discreta nos dois temas sem poluir.
5. **Paleta de cores amigável à inversão:** prefira cores saturadas de luminosidade média, que mantêm alto contraste tanto no claro quanto após `invert(0.88) hue-rotate(180deg)`:
   - Azul: `#2563eb`
   - Vermelho: `#dc2626`
   - Verde: `#16a34a`
   - Roxo: `#9333ea`
   - Laranja: `#d97706`
   - **Evitar:** amarelo muito claro (some no tema claro) e cinza médio `#808080` (vira praticamente a mesma cor ao inverter).
6. **Conversão defensiva de tensores PyTorch:** sempre faça `.detach().cpu().numpy()` antes de entregar tensores ao Matplotlib, garantindo compatibilidade com GPU e `autograd`.

### Template Canônico

```python
from pathlib import Path
import matplotlib.pyplot as plt
import torch
from matplotlib.figure import Figure


def plotar_exemplo(
    x: torch.Tensor,
    y: torch.Tensor,
    caminho_saida: str | Path | None = None,
) -> Figure:
    fig, ax = plt.subplots(figsize=(9, 4.5))

    x_np = x.detach().cpu().numpy()
    y_np = y.detach().cpu().numpy()

    ax.plot(x_np, y_np, linewidth=2.2, color="#dc2626", label="Curva principal")
    ax.set_title("Título Claro em Português")
    ax.set_xlabel("Eixo X")
    ax.set_ylabel("Eixo Y")
    ax.grid(True, linestyle="--", alpha=0.3)
    ax.legend(frameon=False)
    fig.tight_layout()

    if caminho_saida is not None:
        destino = Path(caminho_saida)
        destino.parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(destino, dpi=150, bbox_inches="tight", transparent=True)

    return fig
```

---

## 4. Quando NÃO Usar `{: .plot-invert }`

A classe `.plot-invert` é estritamente **opt-in**. **Não** aplique em:

- Fotografias reais ou prints de tela (UI/IDE/terminal);
- Imagens RGB de datasets (CIFAR, amostras de Visão Computacional, gerações de CNN/VAE/Difusão);
- Mapas de calor (*heatmaps*) ou visualizações cuja escala de cores literal (ex.: temperatura, canais RGB, espectrogramas) perderia o sentido semântico se invertida.
