/* Recorte de 1 dia (2026-07-13) do dataset real INMET usado nos Caps 02, 03 e 04.
 * Fonte: vndmtrx/mente_latente/cap_02_tensores_basico/dados_inmet_2026.json
 * Dual-export: Node.js (module.exports) + Browser (window.MenteLatenteLabs).
 */
(function (root) {
  'use strict';

  var DADOS_INMET_DIA = Object.freeze({
    fonte: 'INMET - Portal de Dados Históricos (2026)',
    dia: '2026-07-13',
    fuso: 'BRT (UTC-3)',
    cidades: Object.freeze(['Curitiba', 'Uberlândia', 'Palmas']),
    estacoes: Object.freeze({ Curitiba: 'A807', 'Uberlândia': 'A507', Palmas: 'A009' }),
    horas: Object.freeze([
      '00h', '01h', '02h', '03h', '04h', '05h',
      '06h', '07h', '08h', '09h', '10h', '11h',
      '12h', '13h', '14h', '15h', '16h', '17h',
      '18h', '19h', '20h', '21h', '22h', '23h'
    ]),
    shape: Object.freeze([3, 24]),
    cidades_2d: Object.freeze([
      Object.freeze([8.6, 8.3, 7.5, 6.7, 7.2, 7.1, 6.7, 5.5, 6.8, 8.8, 10.5, 11.7, 12.9, 14.0, 15.2, 15.2, 15.3, 13.8, 10.6, 9.4, 8.9, 8.3, 7.6, 8.1]),
      Object.freeze([21.2, 20.9, 20.5, 19.9, 19.2, 19.0, 17.9, 18.2, 18.2, 18.8, 19.5, 20.2, 21.4, 22.4, 23.4, 23.7, 24.1, 23.7, 21.5, 20.3, 18.4, 17.3, 16.2, 16.1]),
      Object.freeze([24.1, 24.3, 24.1, 23.9, 23.8, 23.2, 22.4, 22.0, 27.6, 30.2, 32.2, 33.6, 34.1, 34.8, 35.9, 36.2, 35.4, 35.0, 32.2, 29.7, 28.6, 28.0, 25.9, 26.1])
    ])
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DADOS_INMET_DIA;
  } else {
    root.MenteLatenteLabs = root.MenteLatenteLabs || {};
    root.MenteLatenteLabs.DADOS_INMET_DIA = DADOS_INMET_DIA;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
