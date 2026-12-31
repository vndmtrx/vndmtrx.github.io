/* Família de widgets tensor-grid (Caps 02, 03 e 04 — Mente Latente).
 * Renderiza CSS Grid puro dentro do Shadow DOM de <ml-lab>, consumindo
 * dados-inmet-dia.js e tensor-grid-motor.js sem dependências externas.
 */
(function (root) {
  'use strict';

  var NS = (root.MenteLatenteLabs = root.MenteLatenteLabs || {});

  var WIDGET_CSS = [
    '.tg-grid-24 { display: grid; grid-template-columns: 88px repeat(24, minmax(34px, 1fr)); gap: 2px; align-items: stretch; }',
    '.tg-head { font-family: var(--lab-font-mono, monospace); font-size: 0.68rem; color: var(--lab-muted); text-align: center; padding: 0.2rem 0.1rem; }',
    '.tg-row-label { font-size: 0.76rem; font-weight: 600; color: var(--lab-fg); display: flex; align-items: center; padding-right: 0.4rem; white-space: nowrap; }',
    '.tg-cell { font-family: var(--lab-font-mono, monospace); font-variant-numeric: tabular-nums; font-size: 0.72rem; text-align: center; padding: 0.28rem 0.12rem; border-radius: 3px; border: 1px solid var(--lab-border); background: var(--lab-surface-alt); color: var(--lab-fg); transition: transform 100ms ease, border-color 100ms ease, opacity 120ms ease; }',
    '.tg-cell-dim { opacity: 0.3; }',
    '.tg-cell-hi { border-color: var(--lab-accent); background: var(--lab-accent-soft); font-weight: 700; }',
    '.tg-cell-ok { border-color: var(--lab-ok); background: var(--lab-ok-soft); font-weight: 700; }',
    '.tg-cell-warn { border-color: var(--lab-warn); background: var(--lab-warn-soft); font-weight: 700; }',
    '.tg-cell-btn { cursor: pointer; }',
    '.tg-cell-btn:hover { border-color: var(--lab-accent); transform: translateY(-1px); }',
    '.tg-result-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0.5rem; margin-top: 0.75rem; }',
    '.tg-metric { background: var(--lab-surface); border: 1px solid var(--lab-border); border-radius: var(--lab-radius-sm, 4px); padding: 0.55rem 0.7rem; }',
    '.tg-metric-label { font-size: 0.74rem; color: var(--lab-muted); }',
    '.tg-metric-val { font-family: var(--lab-font-mono, monospace); font-variant-numeric: tabular-nums; font-size: 1.05rem; font-weight: 700; color: var(--lab-accent); margin-top: 0.15rem; }',
    '.tg-2x2-layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 0.75rem; align-items: start; }',
    '.tg-mat2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.35rem; margin-top: 0.4rem; }',
    '.tg-mat2 input { width: 100%; text-align: center; padding: 0.45rem 0.25rem; border: 1px solid var(--lab-border); border-radius: 4px; background: var(--lab-bg); color: var(--lab-fg); font-family: var(--lab-font-mono, monospace); font-size: 0.9rem; font-variant-numeric: tabular-nums; }',
    '.tg-mat2 input.hi-src { border-color: var(--lab-accent); background: var(--lab-accent-soft); font-weight: 700; }',
    '.tg-mat2 button { width: 100%; padding: 0.5rem 0.25rem; border: 1px solid var(--lab-border); border-radius: 4px; background: var(--lab-surface-alt); color: var(--lab-fg); font-family: var(--lab-font-mono, monospace); font-size: 0.92rem; font-weight: 700; font-variant-numeric: tabular-nums; cursor: pointer; }',
    '.tg-mat2 button.hi-out { border-color: var(--lab-ok); background: var(--lab-ok-soft); color: var(--lab-ok); }',
    '.tg-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0.65rem; margin-bottom: 0.75rem; }',
    '.tg-slider-item { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.78rem; }',
    '.tg-slider-item input[type="range"] { width: 100%; accent-color: var(--lab-accent); }',
    '.tg-bc-table { display: grid; grid-template-columns: 110px repeat(auto-fit, minmax(68px, 1fr)); gap: 0.35rem; align-items: center; }',
    '.tg-mem-split { display: grid; grid-template-columns: minmax(210px, 280px) 1fr; gap: 0.85rem; align-items: start; }',
    '@media (max-width: 680px) { .tg-mem-split { grid-template-columns: 1fr; } }',
    '.tg-mem-2d { display: grid; gap: 0.35rem; margin-top: 0.45rem; }',
    '.tg-ram-strip { display: grid; grid-template-columns: repeat(auto-fill, minmax(56px, 1fr)); gap: 0.35rem; margin-top: 0.45rem; }',
    '.tg-ram-slot { display: flex; flex-direction: column; align-items: center; padding: 0.35rem 0.2rem; border: 1px solid var(--lab-border); border-radius: 4px; background: var(--lab-surface-alt); font-family: var(--lab-font-mono, monospace); font-variant-numeric: tabular-nums; }',
    '.tg-ram-idx { font-size: 0.64rem; color: var(--lab-muted); }',
    '.tg-ram-val { font-size: 0.88rem; font-weight: 700; }',
    '.tg-ram-slot.hi-ram { border-color: var(--lab-accent); background: var(--lab-accent-soft); }',
    '.tg-ram-slot.hi-ram .tg-ram-val { color: var(--lab-accent); }'
  ].join('\n');

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k.indexOf('on') === 0 && typeof attrs[k] === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        } else {
          node.setAttribute(k, attrs[k]);
        }
      });
    }
    if (children) {
      children.forEach(function (ch) {
        if (ch == null) return;
        if (typeof ch === 'string') node.appendChild(document.createTextNode(ch));
        else node.appendChild(ch);
      });
    }
    return node;
  }

  function tempBg(temp) {
    if (temp <= 11) return 'var(--lab-accent-soft)';
    if (temp >= 30) return 'var(--lab-err-soft)';
    if (temp >= 23) return 'var(--lab-warn-soft)';
    return 'var(--lab-surface-alt)';
  }

  /* ------------------------------------------------------------------------
   * Preset 1: Cap 02 — Reduções por eixo ("Tesoura no shape")
   * ------------------------------------------------------------------------ */
  function renderCap02Reducao(container) {
    var dados = NS.DADOS_INMET_DIA;
    var motor = NS.TensorGridMotor;
    var modo = 'dim1';

    function draw() {
      container.innerHTML = '';
      var res = motor.calcularReducaoEixo(dados.cidades_2d, modo);

      var controls = el('div', { class: 'controls' }, [
        ['all', 'mean() -> ()'],
        ['dim1', 'mean(dim=1) -> (3,)'],
        ['dim0', 'mean(dim=0) -> (24,)']
      ].map(function (item) {
        return el('button', {
          type: 'button',
          class: 'btn mono',
          'aria-pressed': modo === item[0] ? 'true' : 'false',
          onClick: function () { modo = item[0]; draw(); }
        }, [item[1]]);
      }));

      var status = el('div', { class: 'status-row', 'aria-live': 'polite' }, [
        el('span', { class: 'pill pill-accent', text: res.chamada }),
        el('span', { class: 'pill', text: 'entrada: (3, 24)' }),
        el('span', { class: 'pill pill-warn', text: 'tesoura corta: ' + res.eixoCortado }),
        el('span', { class: 'pill pill-ok', text: 'saída: (' + res.shapeSaida.join(', ') + ')' })
      ]);

      var grid = el('div', { class: 'tg-grid-24' });
      grid.appendChild(el('div', { class: 'tg-head', text: 'Cidade \\ Hora' }));
      dados.horas.forEach(function (h) {
        grid.appendChild(el('div', { class: 'tg-head', text: h }));
      });
      dados.cidades_2d.forEach(function (linha, r) {
        grid.appendChild(el('div', { class: 'tg-row-label', text: dados.cidades[r] }));
        linha.forEach(function (val) {
          var cell = el('div', { class: 'tg-cell', text: val.toFixed(1) });
          cell.style.background = tempBg(val);
          grid.appendChild(cell);
        });
      });

      var scrollWrap = el('div', { class: 'scroll-x' }, [grid]);

      var outBox = el('div', { class: 'panel', style: 'margin-top:0.75rem;' });
      if (modo === 'all') {
        outBox.appendChild(el('div', { class: 'tg-metric-label', text: 'Escalar 0D — média geral das 72 leituras (3 cidades x 24 horas):' }));
        outBox.appendChild(el('div', { class: 'tg-metric-val', text: res.arredondado.toFixed(2) + ' °C' }));
      } else if (modo === 'dim1') {
        outBox.appendChild(el('div', { class: 'tg-metric-label', text: 'Vetor 1D de shape (3,) — média diária de cada cidade (as 24 horas foram colapsadas):' }));
        var cards = el('div', { class: 'tg-result-row' }, res.arredondado.map(function (v, idx) {
          return el('div', { class: 'tg-metric' }, [
            el('div', { class: 'tg-metric-label', text: dados.cidades[idx] + ' (linha ' + idx + ')' }),
            el('div', { class: 'tg-metric-val', text: v.toFixed(2) + ' °C' })
          ]);
        }));
        outBox.appendChild(cards);
      } else {
        outBox.appendChild(el('div', { class: 'tg-metric-label', text: 'Vetor 1D de shape (24,) — média das 3 estações em cada hora do dia:' }));
        var hGrid = el('div', { class: 'tg-grid-24', style: 'margin-top:0.45rem;' });
        hGrid.appendChild(el('div', { class: 'tg-row-label', text: 'Média 3 cid.' }));
        res.arredondado.forEach(function (v) {
          hGrid.appendChild(el('div', { class: 'tg-cell tg-cell-ok', text: v.toFixed(1) }));
        });
        outBox.appendChild(el('div', { class: 'scroll-x' }, [hGrid]));
      }

      container.appendChild(controls);
      container.appendChild(status);
      container.appendChild(scrollWrap);
      container.appendChild(outBox);
    }

    draw();
  }

  /* ------------------------------------------------------------------------
   * Preset 2: Cap 02 — Multiplicação * vs Produto Matricial @ (2x2)
   * ------------------------------------------------------------------------ */
  function renderCap02HadamardMatmul(container) {
    var motor = NS.TensorGridMotor;
    var m1 = [[1, 2], [3, 4]];
    var m2 = [[2, 0], [1, 2]];
    var foco = { op: 'matmul', i: 0, j: 0 };

    function draw() {
      container.innerHTML = '';
      var res = motor.calcularHadamardVsMatmul(m1, m2);
      var lista = foco.op === 'hadamard' ? res.passosHadamard : res.passosMatmul;
      var passoAtual = lista.find(function (p) { return p.i === foco.i && p.j === foco.j; }) || lista[0];

      function ehOrigem(origens, r, c) {
        return origens.some(function (pair) { return pair[0] === r && pair[1] === c; });
      }

      var topControls = el('div', { class: 'controls' }, [
        el('span', { class: 'muted', text: 'Edite os números de m1 e m2 e clique em qualquer célula de saída para inspecionar a conta:' }),
        el('button', {
          type: 'button',
          class: 'btn',
          onClick: function () { m1 = [[1, 2], [3, 4]]; m2 = [[2, 0], [1, 2]]; foco = { op: 'matmul', i: 0, j: 0 }; draw(); }
        }, ['Restaurar exemplo do post'])
      ]);

      function boxEntrada(titulo, mat, origens) {
        var grid = el('div', { class: 'tg-mat2' });
        for (var r = 0; r < 2; r++) {
          for (var c = 0; c < 2; c++) {
            (function (ri, ci) {
              var inp = el('input', {
                type: 'number',
                step: '1',
                value: String(mat[ri][ci]),
                'aria-label': titulo + '[' + ri + ',' + ci + ']',
                class: ehOrigem(origens, ri, ci) ? 'hi-src' : '',
                onChange: function (ev) {
                  var num = Number(ev.target.value);
                  mat[ri][ci] = Number.isFinite(num) ? num : 0;
                  draw();
                }
              });
              grid.appendChild(inp);
            })(r, c);
          }
        }
        return el('div', { class: 'panel' }, [
          el('div', { class: 'mono', style: 'font-size:0.8rem;font-weight:700;', text: titulo }),
          grid
        ]);
      }

      function boxSaida(titulo, opKey, mat) {
        var grid = el('div', { class: 'tg-mat2' });
        for (var r = 0; r < 2; r++) {
          for (var c = 0; c < 2; c++) {
            (function (ri, ci) {
              var ativo = foco.op === opKey && foco.i === ri && foco.j === ci;
              var btn = el('button', {
                type: 'button',
                class: ativo ? 'hi-out' : '',
                'aria-pressed': ativo ? 'true' : 'false',
                onClick: function () { foco = { op: opKey, i: ri, j: ci }; draw(); }
              }, [String(mat[ri][ci])]);
              grid.appendChild(btn);
            })(r, c);
          }
        }
        return el('div', { class: 'panel' }, [
          el('div', { class: 'mono', style: 'font-size:0.8rem;font-weight:700;', text: titulo }),
          grid
        ]);
      }

      var layout = el('div', { class: 'tg-2x2-layout' }, [
        boxEntrada('m1 (2x2)', m1, passoAtual.origensM1),
        boxEntrada('m2 (2x2)', m2, passoAtual.origensM2),
        boxSaida('m1 * m2 (elemento)', 'hadamard', res.hadamard),
        boxSaida('m1 @ m2 (matricial)', 'matmul', res.matmul)
      ]);

      var detalhe = el('div', { class: 'panel-alt mono', style: 'margin-top:0.75rem;font-size:0.84rem;', 'aria-live': 'polite' }, [
        el('span', { class: 'pill pill-ok', style: 'margin-right:0.5rem;', text: (foco.op === 'hadamard' ? 'm1 * m2' : 'm1 @ m2') + '[' + foco.i + ', ' + foco.j + ']' }),
        passoAtual.formula
      ]);

      container.appendChild(topControls);
      container.appendChild(layout);
      container.appendChild(detalhe);
    }

    draw();
  }

  /* ------------------------------------------------------------------------
   * Preset 3: Cap 03 — Slicing (view) vs Máscara Booleana vs torch.where
   * ------------------------------------------------------------------------ */
  function renderCap03Slicing(container) {
    var dados = NS.DADOS_INMET_DIA;
    var motor = NS.TensorGridMotor;
    var aba = 'slice';
    var inicioHora = 8;
    var fimHora = 18;
    var passoHora = 2;
    var modoMask = 'maior';
    var limiar = 30;

    function draw() {
      container.innerHTML = '';

      var tabs = el('div', { class: 'controls' }, [
        ['slice', '1. Fatiamento (view)'],
        ['mask', '2. Máscara Booleana (cópia 1D)'],
        ['where', '3. torch.where (preserva 2D)']
      ].map(function (t) {
        return el('button', {
          type: 'button',
          class: 'btn',
          'aria-pressed': aba === t[0] ? 'true' : 'false',
          onClick: function () { aba = t[0]; draw(); }
        }, [t[1]]);
      }));
      container.appendChild(tabs);

      var status;
      var grid = el('div', { class: 'tg-grid-24' });
      grid.appendChild(el('div', { class: 'tg-head', text: 'Cidade \\ Hora' }));
      dados.horas.forEach(function (h) { grid.appendChild(el('div', { class: 'tg-head', text: h })); });

      var footerBox = el('div', { class: 'panel', style: 'margin-top:0.75rem;' });

      if (aba === 'slice') {
        var sliders = el('div', { class: 'tg-sliders' }, [
          el('label', { class: 'tg-slider-item' }, [
            el('span', { class: 'mono', text: 'Início: ' + inicioHora + 'h' }),
            el('input', {
              type: 'range', min: '0', max: '23', value: String(inicioHora),
              onInput: function (ev) {
                inicioHora = Number(ev.target.value);
                if (fimHora <= inicioHora) fimHora = Math.min(24, inicioHora + 1);
                draw();
              }
            })
          ]),
          el('label', { class: 'tg-slider-item' }, [
            el('span', { class: 'mono', text: 'Fim (exclusivo): ' + fimHora + 'h' }),
            el('input', {
              type: 'range', min: '1', max: '24', value: String(fimHora),
              onInput: function (ev) {
                fimHora = Number(ev.target.value);
                if (inicioHora >= fimHora) inicioHora = Math.max(0, fimHora - 1);
                draw();
              }
            })
          ]),
          el('label', { class: 'tg-slider-item' }, [
            el('span', { class: 'mono', text: 'Passo (step): ' + passoHora }),
            el('input', {
              type: 'range', min: '1', max: '6', value: String(passoHora),
              onInput: function (ev) { passoHora = Number(ev.target.value); draw(); }
            })
          ])
        ]);
        container.appendChild(sliders);

        var resSlice = motor.fatiarMatriz2D(dados.cidades_2d, { inicioHora: inicioHora, fimHora: fimHora, passoHora: passoHora });
        status = el('div', { class: 'status-row', 'aria-live': 'polite' }, [
          el('span', { class: 'pill pill-accent', text: resSlice.expressao }),
          el('span', { class: 'pill', text: 'shape: (' + resSlice.shape.join(', ') + ')' }),
          el('span', { class: 'pill pill-ok', text: 'VIEW (compartilha memória)' })
        ]);
        container.appendChild(status);

        dados.cidades_2d.forEach(function (linha, r) {
          grid.appendChild(el('div', { class: 'tg-row-label', text: dados.cidades[r] }));
          linha.forEach(function (val, c) {
            var hit = !!resSlice.selecionadas[r + ',' + c];
            grid.appendChild(el('div', { class: 'tg-cell ' + (hit ? 'tg-cell-hi' : 'tg-cell-dim'), text: val.toFixed(1) }));
          });
        });
        footerBox.appendChild(el('div', { class: 'muted', text: 'Fatiamento com [:, ini:fim:passo] nunca duplica a matriz na RAM: apenas cria um novo cabeçalho com offset e stride ajustados (' + resSlice.numel + ' células visíveis).' }));
      } else if (aba === 'mask') {
        var maskCtrls = el('div', { class: 'controls' }, [
          el('button', {
            type: 'button', class: 'btn mono', 'aria-pressed': modoMask === 'maior' ? 'true' : 'false',
            onClick: function () { modoMask = 'maior'; limiar = 30; draw(); }
          }, ['cidades_2d > 30']),
          el('button', {
            type: 'button', class: 'btn mono', 'aria-pressed': modoMask === 'faixa' ? 'true' : 'false',
            onClick: function () { modoMask = 'faixa'; draw(); }
          }, ['(>= 18) & (<= 25)'])
        ]);
        container.appendChild(maskCtrls);

        var resMask = motor.aplicarMascaraBooleana(dados.cidades_2d, modoMask === 'maior'
          ? { modo: 'maior', limiarMin: limiar }
          : { modo: 'faixa', limiarMin: 18, limiarMax: 25 });

        status = el('div', { class: 'status-row', 'aria-live': 'polite' }, [
          el('span', { class: 'pill pill-accent', text: resMask.expressao }),
          el('span', { class: 'pill', text: 'shape saída: (' + resMask.shape[0] + ',)' }),
          el('span', { class: 'pill pill-warn', text: 'CÓPIA 1D (grade 2D achatada)' })
        ]);
        container.appendChild(status);

        dados.cidades_2d.forEach(function (linha, r) {
          grid.appendChild(el('div', { class: 'tg-row-label', text: dados.cidades[r] }));
          linha.forEach(function (val, c) {
            var ok = resMask.mascara[r][c];
            grid.appendChild(el('div', { class: 'tg-cell ' + (ok ? 'tg-cell-warn' : 'tg-cell-dim'), text: val.toFixed(1) }));
          });
        });

        footerBox.appendChild(el('div', { class: 'muted', text: 'Saída achatada 1D (' + resMask.numel + ' valores copiados para novo buffer):' }));
        footerBox.appendChild(el('div', { class: 'mono', style: 'margin-top:0.35rem;font-size:0.78rem;word-break:break-word;', text: '[' + resMask.valores1D.map(function (v) { return v.toFixed(1); }).join(', ') + ']' }));
      } else {
        var resWhere = motor.aplicarTorchWhere(dados.cidades_2d, { limiar: 30, valorFalso: 0.0 });
        status = el('div', { class: 'status-row', 'aria-live': 'polite' }, [
          el('span', { class: 'pill pill-accent', text: resWhere.expressao }),
          el('span', { class: 'pill pill-ok', text: 'shape preservado: (3, 24)' }),
          el('span', { class: 'pill', text: resWhere.verdadeiros + ' leituras mantidas' })
        ]);
        container.appendChild(status);

        resWhere.valores.forEach(function (linha, r) {
          grid.appendChild(el('div', { class: 'tg-row-label', text: dados.cidades[r] }));
          linha.forEach(function (val, c) {
            var ok = resWhere.mascara[r][c];
            grid.appendChild(el('div', { class: 'tg-cell ' + (ok ? 'tg-cell-ok' : 'tg-cell-dim'), text: ok ? val.toFixed(1) : '0.0' }));
          });
        });
        footerBox.appendChild(el('div', { class: 'muted', text: 'Diferente da máscara booleana direta, torch.where preserva a geometria 2D (3, 24) substituindo os falsos pelo valor sentinela (0.0).' }));
      }

      container.appendChild(el('div', { class: 'scroll-x' }, [grid]));
      container.appendChild(footerBox);
    }

    draw();
  }

  /* ------------------------------------------------------------------------
   * Preset 4: Cap 03 — Broadcasting (alinhamento à direita e stride=0)
   * ------------------------------------------------------------------------ */
  function renderCap03Broadcasting(container) {
    var motor = NS.TensorGridMotor;
    var casos = [
      { id: 'ok', label: '(3, 24) - (3, 1) [Correto]', a: [3, 24], b: [3, 1], desc: 'Alinha (3, 24) com (3, 1). O eixo 1 do tensor B vale 1 -> stride virtual 0 (estica sem copiar memória).' },
      { id: 'erro', label: '(3, 24) - (3,) [RuntimeError]', a: [3, 24], b: [3], desc: 'Alinhado à direita, (3,) vira (1, 3). Na dimensão 1, 24 != 3 e nenhum é 1 -> falha imediata.' },
      { id: 'armadilha', label: '(3, 1) + (3,) [Armadilha -> (3, 3)]', a: [3, 1], b: [3], desc: 'Armadilha clássica: em vez de somar dois vetores de 3 posições, o PyTorch expande ambos e gera uma matriz (3, 3) silenciosamente!' },
      { id: 'escalar', label: '(3, 24) + () [Escalar]', a: [3, 24], b: [], desc: 'Escalar () recebe dimensões 1 à esquerda -> (1, 1) com stride (0, 0), somando em todas as células.' }
    ];
    var ativoId = 'ok';

    function draw() {
      container.innerHTML = '';
      var caso = casos.find(function (c) { return c.id === ativoId; }) || casos[0];
      var res = motor.analisarBroadcasting(caso.a, caso.b);

      var controls = el('div', { class: 'controls' }, casos.map(function (c) {
        return el('button', {
          type: 'button',
          class: 'btn mono',
          'aria-pressed': c.id === ativoId ? 'true' : 'false',
          onClick: function () { ativoId = c.id; draw(); }
        }, [c.label]);
      }));
      container.appendChild(controls);

      var status = el('div', { class: 'status-row', 'aria-live': 'polite' }, [
        el('span', { class: 'pill', text: 'A: (' + caso.a.join(', ') + ')' }),
        el('span', { class: 'pill', text: 'B: (' + caso.b.join(', ') + ')' }),
        res.valido
          ? el('span', { class: 'pill ' + (res.armadilhaSilenciosa ? 'pill-warn' : 'pill-ok'), text: 'Saída: (' + res.shapeSaida.join(', ') + ')' })
          : el('span', { class: 'pill pill-err', text: 'INCOMPATÍVEL' })
      ]);
      container.appendChild(status);

      var table = el('div', { class: 'panel' });
      var cols = res.eixos.length;
      var headerRow = el('div', { class: 'tg-bc-table', style: 'grid-template-columns: 140px repeat(' + cols + ', 1fr); margin-bottom:0.35rem;' });
      headerRow.appendChild(el('div', { class: 'tg-head', style: 'text-align:left;', text: 'Alinhamento ->' }));
      res.eixos.forEach(function (e) {
        headerRow.appendChild(el('div', { class: 'tg-head', text: 'dim ' + e.dim }));
      });
      table.appendChild(headerRow);

      function makeRow(rotulo, vals, expandFlags) {
        var r = el('div', { class: 'tg-bc-table', style: 'grid-template-columns: 140px repeat(' + cols + ', 1fr); margin-bottom:0.3rem;' });
        r.appendChild(el('div', { class: 'tg-row-label mono', text: rotulo }));
        vals.forEach(function (v, idx) {
          var cls = 'tg-cell';
          if (expandFlags && expandFlags[idx] === 'erro') cls += ' pill-err';
          else if (expandFlags && expandFlags[idx]) cls += ' tg-cell-warn';
          r.appendChild(el('div', { class: cls, text: String(v) }));
        });
        return r;
      }

      table.appendChild(makeRow('A alinhado', res.alinhadoA, res.eixos.map(function (e) { return e.status === 'erro' ? 'erro' : e.expandiuA; })));
      table.appendChild(makeRow('B alinhado', res.alinhadoB, res.eixos.map(function (e) { return e.status === 'erro' ? 'erro' : e.expandiuB; })));
      if (res.valido) {
        table.appendChild(makeRow('Stride virtual B', res.stridesVirtuaisB, res.stridesVirtuaisB.map(function (s) { return s === 0; })));
        table.appendChild(makeRow('Shape final', res.shapeSaida, res.eixos.map(function () { return false; })));
      }
      container.appendChild(table);

      var msgClass = !res.valido ? 'callout-err' : (res.armadilhaSilenciosa ? 'callout-warn' : 'callout-ok');
      var msgBox = el('div', { class: msgClass, style: 'margin-top:0.75rem;' }, [
        el('div', { text: caso.desc }),
        res.erro ? el('div', { class: 'mono', style: 'margin-top:0.4rem;font-size:0.76rem;', text: res.erro }) : null
      ]);
      container.appendChild(msgBox);
    }

    draw();
  }

  /* ------------------------------------------------------------------------
   * Preset 5: Cap 04 — Memória linear, stride, contiguous e Preveja a RAM
   * ------------------------------------------------------------------------ */
  function renderCap04Memoria(container) {
    var motor = NS.TensorGridMotor;
    var estado = motor.criarTensorMemoria(3, 4);
    var celulaSel = [1, 2];
    var simboloAtivo = 's0';
    var desafio = { i: 2, j: 1 };
    var feedbackDesafio = null;

    var descSimbolos = {
      offset: 'offset: índice inicial no buffer 1D onde esta visão começa (0 na matriz original).',
      i: 'i: índice da linha lógica selecionada na grade 2D.',
      s0: 's0 (stride[0]): quantas posições pular na RAM ao descer 1 linha.',
      j: 'j: índice da coluna lógica selecionada na grade 2D.',
      s1: 's1 (stride[1]): quantas posições pular na RAM ao avançar 1 coluna.'
    };

    function ajustarSelecao() {
      if (celulaSel[0] >= estado.shape[0]) celulaSel[0] = 0;
      if (celulaSel[1] >= estado.shape[1]) celulaSel[1] = 0;
      desafio = {
        i: Math.min(estado.shape[0] - 1, 2),
        j: Math.min(estado.shape[1] - 1, 1)
      };
      feedbackDesafio = null;
    }

    function draw() {
      container.innerHTML = '';
      var mat = motor.matrizLogica(estado);
      var info = motor.indiceLinear(estado, celulaSel[0], celulaSel[1]);

      var controls = el('div', { class: 'controls' }, [
        ['original', 'Original (3x4)'],
        ['view_4x3', 'view(4, 3)'],
        ['transpose', 'transpose(0, 1)'],
        ['slice_col2', '[:, ::2]'],
        ['contiguous', '.contiguous()'],
        ['clone', '.clone()']
      ].map(function (btn) {
        return el('button', {
          type: 'button',
          class: 'btn mono',
          onClick: function () {
            estado = motor.aplicarOperacaoMemoria(estado, btn[0]);
            ajustarSelecao();
            draw();
          }
        }, [btn[1]]);
      }).concat([
        el('button', {
          type: 'button',
          class: 'btn btn-warn mono',
          onClick: function () {
            estado = motor.aplicarOperacaoMemoria(estado, 'mutar_0_0');
            draw();
          }
        }, ['Mutar [0,0] (+100)']),
        el('button', {
          type: 'button',
          class: 'btn btn-err mono',
          onClick: function () {
            estado = motor.aplicarOperacaoMemoria(estado, 'tentar_view_1d');
            ajustarSelecao();
            draw();
          }
        }, ['Tentar .view(-1)'])
      ]));
      container.appendChild(controls);

      var status = el('div', { class: 'status-row', 'aria-live': 'polite' }, [
        el('span', { class: 'pill pill-accent', text: estado.codigo }),
        el('span', { class: 'pill', text: 'shape: (' + estado.shape.join(', ') + ')' }),
        el('span', { class: 'pill pill-purple', text: 'stride: (' + estado.stride.join(', ') + ')' }),
        el('span', { class: 'pill ' + (estado.contiguous ? 'pill-ok' : 'pill-warn'), text: 'is_contiguous: ' + (estado.contiguous ? 'True' : 'False') }),
        el('span', { class: 'pill ' + (estado.compartilhaComOriginal ? 'pill-warn' : 'pill-ok'), text: 'storage: ' + estado.storageId + (estado.compartilhaComOriginal ? ' (view)' : ' (cópia)') })
      ]);
      container.appendChild(status);

      if (estado.erro) {
        container.appendChild(el('div', { class: 'callout-err mono', style: 'margin-bottom:0.75rem;font-size:0.78rem;', text: estado.erro }));
      }

      /* Painel esquerdo: Grade 2D lógica */
      var left = el('div', { class: 'panel' });
      left.appendChild(el('div', { class: 'mono', style: 'font-size:0.8rem;font-weight:700;', text: 'Visão lógica 2D (clique numa célula)' }));
      var g2d = el('div', { class: 'tg-mem-2d', style: 'grid-template-columns: repeat(' + estado.shape[1] + ', 1fr);' });
      mat.forEach(function (row, ri) {
        row.forEach(function (cellInfo, ci) {
          var sel = ri === celulaSel[0] && ci === celulaSel[1];
          g2d.appendChild(el('button', {
            type: 'button',
            class: 'tg-cell tg-cell-btn ' + (sel ? 'tg-cell-hi' : ''),
            'aria-pressed': sel ? 'true' : 'false',
            onClick: function () { celulaSel = [ri, ci]; draw(); }
          }, [
            el('div', { style: 'font-size:0.62rem;color:var(--lab-muted);', text: '[' + ri + ',' + ci + ']' }),
            el('div', { style: 'font-size:0.9rem;font-weight:700;', text: String(cellInfo.valor) })
          ]));
        });
      });
      left.appendChild(g2d);

      /* Painel direito: Buffer linear 1D na RAM + pílulas de fórmula */
      var right = el('div', { class: 'panel' });
      right.appendChild(el('div', { class: 'mono', style: 'font-size:0.8rem;font-weight:700;', text: 'Buffer linear 1D na RAM (' + estado.storageId + ')' }));
      var strip = el('div', { class: 'tg-ram-strip' }, estado.buffer.map(function (v, idx) {
        var ativo = idx === info.idx;
        return el('div', { class: 'tg-ram-slot ' + (ativo ? 'hi-ram' : '') }, [
          el('span', { class: 'tg-ram-idx', text: 'ram[' + idx + ']' }),
          el('span', { class: 'tg-ram-val', text: String(v) })
        ]);
      }));
      right.appendChild(strip);

      var formulaRow = el('div', { class: 'panel-alt', style: 'margin-top:0.7rem;font-size:0.82rem;' }, [
        el('div', { class: 'mono' }, [
          'idx = ',
          el('button', { type: 'button', class: 'sym-pill', 'aria-pressed': simboloAtivo === 'offset' ? 'true' : 'false', onClick: function () { simboloAtivo = 'offset'; draw(); } }, ['offset(' + info.offset + ')']),
          ' + ',
          el('button', { type: 'button', class: 'sym-pill', 'aria-pressed': simboloAtivo === 'i' ? 'true' : 'false', onClick: function () { simboloAtivo = 'i'; draw(); } }, ['i(' + info.i + ')']),
          ' · ',
          el('button', { type: 'button', class: 'sym-pill', 'aria-pressed': simboloAtivo === 's0' ? 'true' : 'false', onClick: function () { simboloAtivo = 's0'; draw(); } }, ['s₀(' + info.s0 + ')']),
          ' + ',
          el('button', { type: 'button', class: 'sym-pill', 'aria-pressed': simboloAtivo === 'j' ? 'true' : 'false', onClick: function () { simboloAtivo = 'j'; draw(); } }, ['j(' + info.j + ')']),
          ' · ',
          el('button', { type: 'button', class: 'sym-pill', 'aria-pressed': simboloAtivo === 's1' ? 'true' : 'false', onClick: function () { simboloAtivo = 's1'; draw(); } }, ['s₁(' + info.s1 + ')']),
          ' = ',
          el('strong', { style: 'color:var(--lab-accent);', text: String(info.idx) })
        ]),
        el('div', { class: 'muted', style: 'margin-top:0.4rem;', text: descSimbolos[simboloAtivo] })
      ]);
      right.appendChild(formulaRow);

      container.appendChild(el('div', { class: 'tg-mem-split' }, [left, right]));

      /* Micro-modo "Preveja e Confira" (Calculation Check) */
      var checkBox = el('div', { class: 'check-box' });
      checkBox.appendChild(el('div', { style: 'font-size:0.84rem;font-weight:700;', text: 'Preveja e Confira: qual índice no buffer 1D corresponde à célula [' + desafio.i + ', ' + desafio.j + '] no estado atual?' }));
      var inputPalpite = el('input', {
        type: 'number',
        class: 'num-input',
        placeholder: 'índice',
        'aria-label': 'Seu palpite para o índice na RAM'
      });
      var checkRow = el('div', { class: 'check-row' }, [
        inputPalpite,
        el('button', {
          type: 'button',
          class: 'btn',
          onClick: function () {
            feedbackDesafio = motor.verificarPrevisaoRam(estado, desafio.i, desafio.j, inputPalpite.value);
            draw();
          }
        }, ['Conferir'])
      ]);
      checkBox.appendChild(checkRow);

      if (feedbackDesafio) {
        checkBox.appendChild(el('div', {
          class: feedbackDesafio.correto ? 'callout-ok' : 'callout-err',
          style: 'margin-top:0.5rem;',
          'aria-live': 'polite',
          text: feedbackDesafio.correto
            ? 'Exato! O índice na RAM é ' + feedbackDesafio.esperado + ' (valor ' + feedbackDesafio.valorNaRam + ').'
            : 'Ainda não: com stride (' + estado.stride.join(', ') + '), o índice correto é ' + feedbackDesafio.esperado + '.'
        }));
      }

      var esperadoAgora = motor.indiceLinear(estado, desafio.i, desafio.j);
      var det = el('details', { class: 'lab-details' }, [
        el('summary', { text: 'Ver conta passo a passo' }),
        el('div', { class: 'mono', style: 'margin-top:0.35rem;', text: 'idx = ' + esperadoAgora.formula + ' -> ram[' + esperadoAgora.idx + '] = ' + esperadoAgora.valor })
      ]);
      checkBox.appendChild(det);
      container.appendChild(checkBox);
    }

    draw();
  }

  NS.registerWidget('tensor-grid', function (ctx) {
    var style = document.createElement('style');
    style.textContent = WIDGET_CSS;
    ctx.shadowRoot.appendChild(style);

    switch (ctx.preset) {
      case 'cap02-reducao-eixos':
        renderCap02Reducao(ctx.container);
        break;
      case 'cap02-hadamard-matmul':
        renderCap02HadamardMatmul(ctx.container);
        break;
      case 'cap03-slicing-mascaras':
        renderCap03Slicing(ctx.container);
        break;
      case 'cap03-broadcasting':
        renderCap03Broadcasting(ctx.container);
        break;
      case 'cap04-memoria-stride':
        renderCap04Memoria(ctx.container);
        break;
      default:
        ctx.container.textContent = 'Preset desconhecido: ' + ctx.preset;
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
