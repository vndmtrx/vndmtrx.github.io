/* Motor numérico puro da família tensor-grid (Caps 02, 03 e 04 — Mente Latente).
 * Zero dependências externas, zero acesso ao DOM.
 * Dual-export: Node.js (module.exports) + Browser (window.MenteLatenteLabs).
 */
(function (root) {
  'use strict';

  function arredondar(valor, casas) {
    var fator = Math.pow(10, casas == null ? 4 : casas);
    return Math.round(valor * fator) / fator;
  }

  /* ------------------------------------------------------------------------
   * Cap 02 — Reduções por eixo ("Tesoura no shape")
   * ------------------------------------------------------------------------ */
  function calcularReducaoEixo(matriz, modo) {
    if (!Array.isArray(matriz) || matriz.length === 0 || !Array.isArray(matriz[0])) {
      throw new Error('Matriz 2D inválida.');
    }
    var nLinhas = matriz.length;
    var nCols = matriz[0].length;

    if (modo === 'all') {
      var somaTotal = 0;
      for (var r = 0; r < nLinhas; r++) {
        for (var c = 0; c < nCols; c++) {
          somaTotal += matriz[r][c];
        }
      }
      var mediaTotal = somaTotal / (nLinhas * nCols);
      return {
        modo: 'all',
        chamada: 'cidades_2d.mean()',
        shapeEntrada: [nLinhas, nCols],
        shapeSaida: [],
        eixoCortado: 'todos (0 e 1)',
        valores: [mediaTotal],
        escalar: mediaTotal,
        arredondado: arredondar(mediaTotal, 2)
      };
    }

    if (modo === 'dim1') {
      var mediasLinha = [];
      for (var r1 = 0; r1 < nLinhas; r1++) {
        var somaL = 0;
        for (var c1 = 0; c1 < nCols; c1++) {
          somaL += matriz[r1][c1];
        }
        mediasLinha.push(somaL / nCols);
      }
      return {
        modo: 'dim1',
        chamada: 'cidades_2d.mean(dim=1)',
        shapeEntrada: [nLinhas, nCols],
        shapeSaida: [nLinhas],
        eixoCortado: 'dim=1 (24 horas)',
        valores: mediasLinha,
        arredondado: mediasLinha.map(function (v) { return arredondar(v, 2); })
      };
    }

    if (modo === 'dim0') {
      var mediasCol = [];
      for (var c0 = 0; c0 < nCols; c0++) {
        var somaC = 0;
        for (var r0 = 0; r0 < nLinhas; r0++) {
          somaC += matriz[r0][c0];
        }
        mediasCol.push(somaC / nLinhas);
      }
      return {
        modo: 'dim0',
        chamada: 'cidades_2d.mean(dim=0)',
        shapeEntrada: [nLinhas, nCols],
        shapeSaida: [nCols],
        eixoCortado: 'dim=0 (3 cidades)',
        valores: mediasCol,
        arredondado: mediasCol.map(function (v) { return arredondar(v, 2); })
      };
    }

    throw new Error('Modo de redução desconhecido: ' + modo);
  }

  /* ------------------------------------------------------------------------
   * Cap 02 — Multiplicação elemento a elemento (*) vs Produto matricial (@)
   * ------------------------------------------------------------------------ */
  function calcularHadamardVsMatmul(m1, m2) {
    if (!Array.isArray(m1) || !Array.isArray(m2) || m1.length !== 2 || m2.length !== 2) {
      throw new Error('Esperadas duas matrizes 2x2.');
    }
    var hadamard = [[0, 0], [0, 0]];
    var matmul = [[0, 0], [0, 0]];
    var passosHadamard = [];
    var passosMatmul = [];

    for (var i = 0; i < 2; i++) {
      for (var j = 0; j < 2; j++) {
        var hVal = m1[i][j] * m2[i][j];
        hadamard[i][j] = hVal;
        passosHadamard.push({
          i: i,
          j: j,
          valor: hVal,
          origensM1: [[i, j]],
          origensM2: [[i, j]],
          formula: m1[i][j] + ' * ' + m2[i][j] + ' = ' + hVal
        });

        var p0 = m1[i][0] * m2[0][j];
        var p1 = m1[i][1] * m2[1][j];
        var mVal = p0 + p1;
        matmul[i][j] = mVal;
        passosMatmul.push({
          i: i,
          j: j,
          valor: mVal,
          origensM1: [[i, 0], [i, 1]],
          origensM2: [[0, j], [1, j]],
          formula: '(' + m1[i][0] + ' * ' + m2[0][j] + ') + (' + m1[i][1] + ' * ' + m2[1][j] + ') = ' + p0 + ' + ' + p1 + ' = ' + mVal
        });
      }
    }

    return {
      shape: [2, 2],
      hadamard: hadamard,
      matmul: matmul,
      passosHadamard: passosHadamard,
      passosMatmul: passosMatmul
    };
  }

  /* ------------------------------------------------------------------------
   * Cap 03 — Slicing (view), Máscaras Booleanas (cópia 1D) e torch.where
   * ------------------------------------------------------------------------ */
  function fatiarMatriz2D(matriz, opcoes) {
    var cfg = opcoes || {};
    var nLinhas = matriz.length;
    var nCols = matriz[0].length;
    var linhaUnica = cfg.linha != null ? cfg.linha : null;
    var inicio = cfg.inicioHora != null ? Math.max(0, Math.min(nCols, cfg.inicioHora)) : 0;
    var fim = cfg.fimHora != null ? Math.max(inicio, Math.min(nCols, cfg.fimHora)) : nCols;
    var passo = cfg.passoHora != null ? Math.max(1, Math.floor(cfg.passoHora)) : 1;

    var linhasSel = linhaUnica !== null ? [linhaUnica] : [];
    if (linhaUnica === null) {
      for (var r = 0; r < nLinhas; r++) linhasSel.push(r);
    }

    var colsSel = [];
    for (var c = inicio; c < fim; c += passo) {
      colsSel.push(c);
    }

    var valores = [];
    var selecionadas = {};
    for (var ri = 0; ri < linhasSel.length; ri++) {
      var rIdx = linhasSel[ri];
      var linhaOut = [];
      for (var ci = 0; ci < colsSel.length; ci++) {
        var cIdx = colsSel[ci];
        linhaOut.push(matriz[rIdx][cIdx]);
        selecionadas[rIdx + ',' + cIdx] = true;
      }
      valores.push(linhaOut);
    }

    var shape = linhaUnica !== null ? [colsSel.length] : [linhasSel.length, colsSel.length];
    var exprLinha = linhaUnica !== null ? String(linhaUnica) : ':';
    var exprCol = (inicio === 0 && fim === nCols && passo === 1)
      ? ':'
      : (passo === 1 ? inicio + ':' + fim : inicio + ':' + fim + ':' + passo);

    return {
      expressao: 'cidades_2d[' + exprLinha + ', ' + exprCol + ']',
      shape: shape,
      linhasSel: linhasSel,
      colsSel: colsSel,
      valores: linhaUnica !== null ? valores[0] : valores,
      selecionadas: selecionadas,
      ehView: true,
      compartilhaMemoria: true,
      numel: linhasSel.length * colsSel.length
    };
  }

  function aplicarMascaraBooleana(matriz, opcoes) {
    var cfg = opcoes || {};
    var modo = cfg.modo || 'maior';
    var limiarMin = cfg.limiarMin != null ? cfg.limiarMin : 30;
    var limiarMax = cfg.limiarMax != null ? cfg.limiarMax : 25;

    var mascara = [];
    var valores1D = [];
    var coordenadas = [];
    var expressao = '';

    if (modo === 'maior') {
      expressao = 'cidades_2d[cidades_2d > ' + limiarMin + ']';
    } else if (modo === 'menor') {
      expressao = 'cidades_2d[cidades_2d < ' + limiarMin + ']';
    } else {
      expressao = 'cidades_2d[(cidades_2d >= ' + limiarMin + ') & (cidades_2d <= ' + limiarMax + ')]';
    }

    for (var r = 0; r < matriz.length; r++) {
      var linhaMask = [];
      for (var c = 0; c < matriz[r].length; c++) {
        var v = matriz[r][c];
        var ok = false;
        if (modo === 'maior') ok = v > limiarMin;
        else if (modo === 'menor') ok = v < limiarMin;
        else ok = v >= limiarMin && v <= limiarMax;
        linhaMask.push(ok);
        if (ok) {
          valores1D.push(v);
          coordenadas.push([r, c]);
        }
      }
      mascara.push(linhaMask);
    }

    return {
      expressao: expressao,
      shape: [valores1D.length],
      mascara: mascara,
      valores1D: valores1D,
      coordenadas: coordenadas,
      ehView: false,
      compartilhaMemoria: false,
      numel: valores1D.length
    };
  }

  function aplicarTorchWhere(matriz, opcoes) {
    var cfg = opcoes || {};
    var limiar = cfg.limiar != null ? cfg.limiar : 30;
    var valorFalso = cfg.valorFalso !== undefined ? cfg.valorFalso : 0.0;

    var mascara = [];
    var valores = [];
    var verdadeiros = 0;

    for (var r = 0; r < matriz.length; r++) {
      var linhaMask = [];
      var linhaVal = [];
      for (var c = 0; c < matriz[r].length; c++) {
        var ok = matriz[r][c] > limiar;
        linhaMask.push(ok);
        linhaVal.push(ok ? matriz[r][c] : valorFalso);
        if (ok) verdadeiros++;
      }
      mascara.push(linhaMask);
      valores.push(linhaVal);
    }

    return {
      expressao: 'torch.where(cidades_2d > ' + limiar + ', cidades_2d, ' + valorFalso + ')',
      shape: [matriz.length, matriz[0].length],
      mascara: mascara,
      valores: valores,
      verdadeiros: verdadeiros,
      ehView: false,
      preservaGrade2D: true
    };
  }

  /* ------------------------------------------------------------------------
   * Cap 03 — Broadcasting (alinhamento à direita, stride=0 e armadilhas)
   * ------------------------------------------------------------------------ */
  function stridesPadrao(shape) {
    var strides = new Array(shape.length);
    var acc = 1;
    for (var i = shape.length - 1; i >= 0; i--) {
      strides[i] = acc;
      acc *= shape[i];
    }
    return strides;
  }

  function analisarBroadcasting(shapeA, shapeB) {
    var maxLen = Math.max(shapeA.length, shapeB.length);
    var padA = new Array(maxLen - shapeA.length).fill(1).concat(shapeA.slice());
    var padB = new Array(maxLen - shapeB.length).fill(1).concat(shapeB.slice());
    var baseStrideA = new Array(maxLen - shapeA.length).fill(0).concat(stridesPadrao(shapeA));
    var baseStrideB = new Array(maxLen - shapeB.length).fill(0).concat(stridesPadrao(shapeB));

    var shapeSaida = [];
    var stridesVirtuaisA = [];
    var stridesVirtuaisB = [];
    var eixos = [];
    var erro = null;

    for (var d = 0; d < maxLen; d++) {
      var a = padA[d];
      var b = padB[d];
      var expandiuA = false;
      var expandiuB = false;

      if (a === b) {
        shapeSaida.push(a);
        stridesVirtuaisA.push(baseStrideA[d]);
        stridesVirtuaisB.push(baseStrideB[d]);
        eixos.push({ dim: d, a: a, b: b, saida: a, status: 'igual', expandiuA: false, expandiuB: false });
      } else if (a === 1) {
        shapeSaida.push(b);
        expandiuA = true;
        stridesVirtuaisA.push(0);
        stridesVirtuaisB.push(baseStrideB[d]);
        eixos.push({ dim: d, a: a, b: b, saida: b, status: 'expand_a', expandiuA: true, expandiuB: false });
      } else if (b === 1) {
        shapeSaida.push(a);
        expandiuB = true;
        stridesVirtuaisA.push(baseStrideA[d]);
        stridesVirtuaisB.push(0);
        eixos.push({ dim: d, a: a, b: b, saida: a, status: 'expand_b', expandiuA: false, expandiuB: true });
      } else {
        erro = 'RuntimeError: The size of tensor a (' + a + ') must match the size of tensor b (' + b + ') at non-singleton dimension ' + d;
        eixos.push({ dim: d, a: a, b: b, saida: null, status: 'erro', expandiuA: false, expandiuB: false });
      }
    }

    var ambosExpandiram = eixos.some(function (e) { return e.expandiuA; }) && eixos.some(function (e) { return e.expandiuB; });

    return {
      valido: erro === null,
      erro: erro,
      shapeA: shapeA.slice(),
      shapeB: shapeB.slice(),
      alinhadoA: padA,
      alinhadoB: padB,
      shapeSaida: erro === null ? shapeSaida : null,
      stridesVirtuaisA: erro === null ? stridesVirtuaisA : null,
      stridesVirtuaisB: erro === null ? stridesVirtuaisB : null,
      eixos: eixos,
      armadilhaSilenciosa: erro === null && ambosExpandiram
    };
  }

  /* ------------------------------------------------------------------------
   * Cap 04 — Memória linear, stride, view, transpose, contiguous e clone
   * ------------------------------------------------------------------------ */
  function isContiguous(shape, stride) {
    if (shape.length !== stride.length) return false;
    var esperado = 1;
    for (var i = shape.length - 1; i >= 0; i--) {
      if (shape[i] > 1 && stride[i] !== esperado) {
        return false;
      }
      esperado *= shape[i];
    }
    return true;
  }

  function criarTensorMemoria(linhas, cols) {
    var nLinhas = linhas || 3;
    var nCols = cols || 4;
    var buffer = [];
    for (var k = 0; k < nLinhas * nCols; k++) {
      buffer.push(k);
    }
    return {
      nome: 'original (arange(12).view(3, 4))',
      codigo: 't = torch.arange(12).view(3, 4)',
      buffer: buffer,
      storageId: 'S0',
      compartilhaComOriginal: true,
      offset: 0,
      shape: [nLinhas, nCols],
      stride: [nCols, 1],
      contiguous: true,
      erro: null
    };
  }

  function indiceLinear(estado, i, j) {
    var s0 = estado.stride[0];
    var s1 = estado.stride[1];
    var idx = estado.offset + i * s0 + j * s1;
    return {
      i: i,
      j: j,
      offset: estado.offset,
      s0: s0,
      s1: s1,
      idx: idx,
      valor: estado.buffer[idx],
      formula: estado.offset + ' + (' + i + ' * ' + s0 + ') + (' + j + ' * ' + s1 + ') = ' + idx
    };
  }

  function matrizLogica(estado) {
    var linhas = estado.shape[0];
    var cols = estado.shape[1];
    var out = [];
    for (var i = 0; i < linhas; i++) {
      var row = [];
      for (var j = 0; j < cols; j++) {
        row.push(indiceLinear(estado, i, j));
      }
      out.push(row);
    }
    return out;
  }

  function aplicarOperacaoMemoria(estadoBase, op) {
    var base = estadoBase || criarTensorMemoria(3, 4);

    if (op === 'original') {
      return criarTensorMemoria(3, 4);
    }

    if (op === 'view_4x3') {
      var novoStride = [3, 1];
      return {
        nome: 'view(4, 3)',
        codigo: 'v = t.view(4, 3)',
        buffer: base.buffer,
        storageId: base.storageId,
        compartilhaComOriginal: base.storageId === 'S0',
        offset: 0,
        shape: [4, 3],
        stride: novoStride,
        contiguous: isContiguous([4, 3], novoStride),
        erro: null
      };
    }

    if (op === 'transpose') {
      var shapeT = [base.shape[1], base.shape[0]];
      var strideT = [base.stride[1], base.stride[0]];
      return {
        nome: 'transpose(0, 1)',
        codigo: 'tr = t.transpose(0, 1)',
        buffer: base.buffer,
        storageId: base.storageId,
        compartilhaComOriginal: base.storageId === 'S0',
        offset: base.offset,
        shape: shapeT,
        stride: strideT,
        contiguous: isContiguous(shapeT, strideT),
        erro: null
      };
    }

    if (op === 'slice_col2') {
      var colsSlice = Math.ceil(base.shape[1] / 2);
      var shapeS = [base.shape[0], colsSlice];
      var strideS = [base.stride[0], base.stride[1] * 2];
      return {
        nome: 'fatiamento [:, ::2]',
        codigo: 'f = t[:, ::2]',
        buffer: base.buffer,
        storageId: base.storageId,
        compartilhaComOriginal: base.storageId === 'S0',
        offset: base.offset,
        shape: shapeS,
        stride: strideS,
        contiguous: isContiguous(shapeS, strideS),
        erro: null
      };
    }

    if (op === 'contiguous' || op === 'clone') {
      var novoBuffer = [];
      for (var i = 0; i < base.shape[0]; i++) {
        for (var j = 0; j < base.shape[1]; j++) {
          novoBuffer.push(indiceLinear(base, i, j).valor);
        }
      }
      var st = [base.shape[1], 1];
      var ehClone = op === 'clone';
      return {
        nome: ehClone ? 'clone() — cópia isolada' : 'contiguous() — novo buffer compactado',
        codigo: ehClone ? 'c = t.clone()' : 'c = tr.contiguous()',
        buffer: novoBuffer,
        storageId: ehClone ? 'S_clone' : 'S_contig',
        compartilhaComOriginal: false,
        offset: 0,
        shape: base.shape.slice(),
        stride: st,
        contiguous: true,
        erro: null
      };
    }

    if (op === 'tentar_view_1d') {
      if (!base.contiguous) {
        return {
          nome: base.nome,
          codigo: 'tr.view(-1)',
          buffer: base.buffer,
          storageId: base.storageId,
          compartilhaComOriginal: base.compartilhaComOriginal,
          offset: base.offset,
          shape: base.shape.slice(),
          stride: base.stride.slice(),
          contiguous: false,
          erro: "RuntimeError: view size is not compatible with input tensor's size and stride (at least one dimension spans across two contiguous subspaces). Use .reshape(...) instead."
        };
      }
      return {
        nome: 'view(-1) — bem-sucedido (contíguo)',
        codigo: 't.view(-1)',
        buffer: base.buffer,
        storageId: base.storageId,
        compartilhaComOriginal: base.compartilhaComOriginal,
        offset: base.offset,
        shape: [1, base.shape[0] * base.shape[1]],
        stride: [base.shape[0] * base.shape[1], 1],
        contiguous: true,
        erro: null
      };
    }

    if (op === 'mutar_0_0') {
      var idx0 = indiceLinear(base, 0, 0).idx;
      base.buffer[idx0] = base.buffer[idx0] + 100;
      return Object.assign({}, base, { erro: null });
    }

    throw new Error('Operação de memória desconhecida: ' + op);
  }

  function verificarPrevisaoRam(estado, i, j, palpite) {
    var esperado = indiceLinear(estado, i, j);
    var num = Number(palpite);
    var correto = Number.isFinite(num) && num === esperado.idx;
    return {
      correto: correto,
      palpite: num,
      esperado: esperado.idx,
      valorNaRam: esperado.valor,
      explicacao: 'idx = offset + i * s0 + j * s1 = ' + esperado.formula + ' (valor na RAM: ' + esperado.valor + ')'
    };
  }

  var TensorGridMotor = {
    arredondar: arredondar,
    calcularReducaoEixo: calcularReducaoEixo,
    calcularHadamardVsMatmul: calcularHadamardVsMatmul,
    fatiarMatriz2D: fatiarMatriz2D,
    aplicarMascaraBooleana: aplicarMascaraBooleana,
    aplicarTorchWhere: aplicarTorchWhere,
    analisarBroadcasting: analisarBroadcasting,
    isContiguous: isContiguous,
    criarTensorMemoria: criarTensorMemoria,
    indiceLinear: indiceLinear,
    matrizLogica: matrizLogica,
    aplicarOperacaoMemoria: aplicarOperacaoMemoria,
    verificarPrevisaoRam: verificarPrevisaoRam
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TensorGridMotor;
  } else {
    root.MenteLatenteLabs = root.MenteLatenteLabs || {};
    root.MenteLatenteLabs.TensorGridMotor = TensorGridMotor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
