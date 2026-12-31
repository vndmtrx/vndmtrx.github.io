'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const dados = require('../../assets/js/labs/core/dados-inmet-dia.js');
const motor = require('../../assets/js/labs/core/tensor-grid-motor.js');

test('Cap 02: dataset INMET cidades_2d tem shape (3, 24) e médias exatas do PyTorch', () => {
  assert.deepEqual(dados.shape, [3, 24]);
  assert.equal(dados.cidades_2d.length, 3);
  assert.equal(dados.cidades_2d[0].length, 24);

  const geral = motor.calcularReducaoEixo(dados.cidades_2d, 'all');
  assert.deepEqual(geral.shapeSaida, []);
  assert.equal(geral.arredondado, 19.58);

  const porCidade = motor.calcularReducaoEixo(dados.cidades_2d, 'dim1');
  assert.deepEqual(porCidade.shapeSaida, [3]);
  assert.deepEqual(porCidade.arredondado, [9.78, 20.08, 28.89]);

  const porHora = motor.calcularReducaoEixo(dados.cidades_2d, 'dim0');
  assert.deepEqual(porHora.shapeSaida, [24]);
  assert.equal(porHora.valores.length, 24);
});

test('Cap 02: comparador * (Hadamard) vs @ (matmul) 2x2 bate com exemplo do post', () => {
  const m1 = [[1, 2], [3, 4]];
  const m2 = [[2, 0], [1, 2]];
  const res = motor.calcularHadamardVsMatmul(m1, m2);

  assert.deepEqual(res.hadamard, [[2, 0], [3, 8]]);
  assert.deepEqual(res.matmul, [[4, 4], [10, 8]]);
  assert.equal(res.passosMatmul.length, 4);
});

test('Cap 03: fatiamento retorna view 2D, máscara booleana retorna cópia 1D e torch.where preserva 2D', () => {
  const fatia = motor.fatiarMatriz2D(dados.cidades_2d, { inicioHora: 8, fimHora: 18, passoHora: 2 });
  assert.deepEqual(fatia.shape, [3, 5]);
  assert.equal(fatia.ehView, true);
  assert.equal(fatia.compartilhaMemoria, true);

  const maskMaior = motor.aplicarMascaraBooleana(dados.cidades_2d, { modo: 'maior', limiarMin: 30 });
  assert.equal(maskMaior.ehView, false);
  assert.equal(maskMaior.compartilhaMemoria, false);
  assert.equal(maskMaior.shape.length, 1);
  assert.equal(maskMaior.numel, maskMaior.valores1D.length);
  assert.ok(maskMaior.valores1D.every((v) => v > 30));

  const maskWhere = motor.aplicarTorchWhere(dados.cidades_2d, { limiar: 30, valorFalso: 0.0 });
  assert.deepEqual(maskWhere.shape, [3, 24]);
  assert.equal(maskWhere.preservaGrade2D, true);
  assert.equal(maskWhere.verdadeiros, maskMaior.numel);
});

test('Cap 03: broadcasting valida (3,24)-(3,1), rejeita (3,24)-(3,) e detecta armadilha (3,1)+(3,)', () => {
  const ok = motor.analisarBroadcasting([3, 24], [3, 1]);
  assert.equal(ok.valido, true);
  assert.deepEqual(ok.shapeSaida, [3, 24]);
  assert.deepEqual(ok.stridesVirtuaisB, [1, 0]);
  assert.equal(ok.armadilhaSilenciosa, false);

  const erro = motor.analisarBroadcasting([3, 24], [3]);
  assert.equal(erro.valido, false);
  assert.match(erro.erro, /RuntimeError/);

  const armadilha = motor.analisarBroadcasting([3, 1], [3]);
  assert.equal(armadilha.valido, true);
  assert.deepEqual(armadilha.shapeSaida, [3, 3]);
  assert.equal(armadilha.armadilhaSilenciosa, true);

  const escalar = motor.analisarBroadcasting([3, 24], []);
  assert.equal(escalar.valido, true);
  assert.deepEqual(escalar.shapeSaida, [3, 24]);
  assert.deepEqual(escalar.stridesVirtuaisB, [0, 0]);
});

test('Cap 04: stride, contiguity, mutação compartilhada em view, clone isolado e RuntimeError em transpose().view(-1)', () => {
  const orig = motor.criarTensorMemoria(3, 4);
  assert.deepEqual(orig.shape, [3, 4]);
  assert.deepEqual(orig.stride, [4, 1]);
  assert.equal(orig.contiguous, true);
  assert.equal(motor.indiceLinear(orig, 2, 1).idx, 9);

  const tr = motor.aplicarOperacaoMemoria(orig, 'transpose');
  assert.deepEqual(tr.shape, [4, 3]);
  assert.deepEqual(tr.stride, [1, 4]);
  assert.equal(tr.contiguous, false);
  assert.equal(tr.compartilhaComOriginal, true);
  assert.equal(motor.indiceLinear(tr, 2, 1).idx, 6);

  const falhaView = motor.aplicarOperacaoMemoria(tr, 'tentar_view_1d');
  assert.match(falhaView.erro, /RuntimeError: view size is not compatible/);

  const contig = motor.aplicarOperacaoMemoria(tr, 'contiguous');
  assert.equal(contig.contiguous, true);
  assert.equal(contig.compartilhaComOriginal, false);
  assert.deepEqual(contig.stride, [3, 1]);

  // Mutação em view altera o buffer original; clone permanece isolado
  const clonado = motor.aplicarOperacaoMemoria(orig, 'clone');
  motor.aplicarOperacaoMemoria(tr, 'mutar_0_0');
  assert.equal(orig.buffer[0], 100);
  assert.equal(clonado.buffer[0], 0);

  // Verificação do micro-modo Preveja e Confira
  const checkOk = motor.verificarPrevisaoRam(tr, 2, 1, 6);
  assert.equal(checkOk.correto, true);
  const checkErr = motor.verificarPrevisaoRam(tr, 2, 1, 9);
  assert.equal(checkErr.correto, false);
  assert.equal(checkErr.esperado, 6);
});
