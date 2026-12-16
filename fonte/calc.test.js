// Testes de aceitação (seção 9 do prompt). Rodar: node --test calc.test.js
const test = require('node:test'); const assert = require('node:assert');
const C = require('./calc.js');
const r = C.calcular(C.loteExemplo());
const T = 0.01;
const casos = [
  ['Preço compra/cab', r.precoCompraCab, 2240], ['Preço compra/lote', r.precoCompraLote, 358400],
  ['Cabeças/ha', r.lotacaoCabHa, 16], ['Período dias', r.periodoDias, 580], ['Período meses', r.periodoMeses, 19.33],
  ['P1 cons cab', r.fases[0].consSupCab, 34.4556], ['P1 cons lote', r.fases[0].consSupLote, 5512.896], ['P1 ganho', r.fases[0].ganho, 30.4], ['P1 custo', r.fases[0].custoSup, 9923.21],
  ['P2 cons cab', r.fases[1].consSupCab, 43.5176], ['P2 cons lote', r.fases[1].consSupLote, 6962.816], ['P2 ganho', r.fases[1].ganho, 91.2], ['P2 custo', r.fases[1].custoSup, 12533.07],
  ['P3 cons cab', r.fases[2].consSupCab, 139.3728], ['P3 cons lote', r.fases[2].consSupLote, 22299.648], ['P3 ganho', r.fases[2].ganho, 97.6], ['P3 custo', r.fases[2].custoSup, 40139.37],
  ['P4 cons cab', r.fases[3].consSupCab, 381.3525], ['P4 cons lote', r.fases[3].consSupLote, 61016.40], ['P4 ganho', r.fases[3].ganho, 137.7], ['P4 custo', r.fases[3].custoSup, 122032.80],
  ['Peso final kg', r.pesoFinalKg, 566.9], ['Peso final @', r.pesoFinalArroba, 18.897], ['GMD médio', r.gmdMedio, 0.6157],
  ['Produção @/cab', r.producaoArrobaCab, 11.897], ['Produção @/lote', r.producaoArrobaLote, 1903.47], ['Produção @/ha', r.produtividadeArrobaHa, 190.35],
  ['Custo suplemento', r.custoTotalSuplemento, 184628.45], ['Despesas lote', r.despesasTotaisLote, 203879.78], ['Custo operação', r.custoTotalOperacao, 562279.78],
  ['Venda/cab', r.precoVendaCab, 5669.00], ['Venda/lote', r.precoVendaLote, 907040.00], ['Resultado líquido', r.resultadoLiquido, 344760.22],
  ['Resultado/ha', r.resultadoHa, 34476.02], ['Resultado/cab', r.resultadoCab, 2154.75], ['Rend. período %', r.rendPeriodo, 61.31], ['Rend. mensal %', r.rendMensal, 3.17],
  ['Total cab', r.totalCab, 598.6985], ['Total lote', r.totalLote, 95791.76], ['Média cab', r.mediaCab, 1.0322], ['Média lote', r.mediaLote, 165.1582]
];
for (const [nome, obtido, esperado] of casos)
  test(nome, () => assert.ok(Math.abs(obtido - esperado) <= T, `${nome}: obtido ${obtido}, esperado ${esperado}`));

test('divisão por zero vira NaN (exibido como —)', () => {
  const L = C.loteExemplo(); L.areaHa = 0; L.nAnimais = 0;
  const x = C.calcular(L); assert.ok(Number.isNaN(x.lotacaoCabHa)); assert.ok(Number.isNaN(x.resultadoCab));
});
test('pesagens: GMD real e status', () => {
  const L = C.loteExemplo();
  L.pesagens = { datas: [{ id: 'a', data: '2024-05-01' }, { id: 'b', data: '2024-06-30' }],
    animais: [{ id: 1, brinco: '101', pesos: { a: 210, b: 225 } }, { id: 2, brinco: '102', pesos: { a: 200, b: 206 } }] };
  const p = C.calcularPesagens(L);
  assert.equal(p.colunas[1].dia, 60);
  assert.ok(Math.abs(p.linhas[0].cel[1].gmd - 0.25) < 1e-9);
  assert.equal(p.linhas[0].cel[1].status, 'bom');
  assert.equal(p.linhas[1].cel[1].status, 'ruim');
  assert.ok(Math.abs(p.colunas[1].media - 215.5) < 1e-9);
});
