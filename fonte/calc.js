/* BEEF UFF+ — motor de cálculo (puro, sem interface).
   Reproduz a aba "Planejamento da Operação" da planilha app_suplementacao_bov_corte.xlsx
   (Prof. D. Sc. Wagner Pessanha Tamy, UFF). Arredondar só na exibição. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SupleCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var ARROBA = 30;
  var NOMES_FASES = ['Recria 1 (Seca)', 'Recria 2 (Águas)', 'Recria 3 (Pré-terminação)', 'Terminação'];
  var QUALIDADES = ['Ruim', 'Médio', 'Médio alto', 'Excelente'];
  var ESTRATEGIAS = ['Mineral aditivado', 'Mineral proteinado', 'Proteico-energético 0,3% P.V.', 'Proteico-energético 0,5% P.V.'];
  var CONSUMO_ESTRATEGIA = [null, null, 0.3, 0.5];
  var TABELA_PASTO = [
    [0.400, 0.483, 0.539, 0.712],
    [0.600, 0.686, 0.744, 0.836],
    [0.800, 0.890, 0.949, 0.960],
    [1.000, 1.093, 1.155, 1.084]
  ];

  function loteExemplo() {
    return {
      nome: 'Lote exemplo – Garrotes 160 cab',
      sexo: 'M', categoria: 'garrote', nAnimais: 160, pesoInicialKg: 210,
      dataInicial: '2024-05-01', dataFinal: '2025-12-02', areaHa: 10,
      precoArrobaEntrada: 320, precoArrobaSaida: 300, custoTerraHaMes: 31.3,
      sanitarioCab: 10, maoObraDia: 20,
      fases: [
        { dias: 153, consumoPctPV: 0.1, gmd: 0.2, custoSupKg: 1.8 },
        { dias: 152, consumoPctPV: 0.1, gmd: 0.6, custoSupKg: 1.8 },
        { dias: 122, consumoPctPV: 0.3, gmd: 0.8, custoSupKg: 1.8 },
        { dias: 153, consumoPctPV: 0.5, gmd: 0.9, custoSupKg: 2.0 }
      ],
      pesagens: { datas: [], animais: [] }
    };
  }

  function parseData(s) { // 'aaaa-mm-dd' -> dias desde a época (UTC, sem fuso)
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return NaN;
    var p = s.split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000;
  }
  function diasEntre(a, b) { return parseData(b) - parseData(a); }
  function div(a, b) { return (b === 0 || !isFinite(b) || !isFinite(a)) ? NaN : a / b; }
  function num(x) { var n = +x; return isFinite(n) ? n : 0; }

  function calcular(L) {
    var r = {};
    var nA = num(L.nAnimais), pI = num(L.pesoInicialKg), area = num(L.areaHa);
    r.pesoInicialArroba = pI / ARROBA;                                   // B9
    r.precoCompraCab = num(L.precoArrobaEntrada) * r.pesoInicialArroba;  // H4
    r.precoCompraLote = r.precoCompraCab * nA;                           // H6
    r.lotacaoCabHa = div(nA, area);                                      // K6
    r.periodoDias = diasEntre(L.dataInicial, L.dataFinal);               // H8
    r.periodoMeses = r.periodoDias / 30;                                 // H9

    var fases = L.fases.map(function (f) {
      return { dias: Math.max(0, Math.round(num(f.dias))), cpv: num(f.consumoPctPV), gmd: num(f.gmd), custo: num(f.custoSupKg) };
    });
    var N = fases.reduce(function (s, f) { return s + f.dias; }, 0);
    r.diasFases = N;

    // Tabela diária (linhas 39..618)
    var dias = [], peso = pI, d = 0, totCab = 0, totLote = 0;
    var porFase = fases.map(function () { return { consCab: 0, consLote: 0, ultimoPeso: null, inicio: 0, fim: 0 }; });
    for (var k = 0; k < fases.length; k++) {
      porFase[k].inicio = d + 1;
      for (var j = 0; j < fases[k].dias; j++) {
        d++;
        if (d > 1) peso = peso + fases[k].gmd;
        var cpv = fases[k].cpv / 100;
        var cc = peso * cpv, cl = cc * nA;
        dias.push({ dia: d, fase: k, peso: peso, consumoPV: cpv, consCab: cc, consLote: cl });
        porFase[k].consCab += cc; porFase[k].consLote += cl; porFase[k].ultimoPeso = peso;
        totCab += cc; totLote += cl;
      }
      porFase[k].fim = d;
    }
    r.diario = dias;
    r.totalCab = totCab; r.totalLote = totLote;                          // G619, J619
    r.mediaCab = div(totCab, N); r.mediaLote = div(totLote, N);          // G620, J620

    var acumGanho = 0, pesoRef = pI;
    r.fases = fases.map(function (f, k) {
      var pf = porFase[k];
      var ultimo = pf.ultimoPeso === null ? pesoRef : pf.ultimoPeso;
      var ganho = ultimo - (pI + acumGanho);                             // H13...
      acumGanho += ganho; pesoRef = ultimo;
      return {
        nome: NOMES_FASES[k], dias: f.dias, inicio: pf.inicio, fim: pf.fim,
        consSupCab: pf.consCab, consSupLote: pf.consLote,                // E12.., H12..
        ganho: ganho, pesoFinal: ultimo, gmd: f.gmd,
        custoSup: f.custo * pf.consLote                                  // K13..
      };
    });

    r.pesoFinalKg = dias.length ? dias[dias.length - 1].peso : pI;      // E8
    r.pesoFinalArroba = r.pesoFinalKg / ARROBA;                          // E9
    r.gmdMedio = div(fases.reduce(function (s, f) { return s + f.gmd * f.dias; }, 0), N); // B27
    r.producaoArrobaCab = r.pesoFinalArroba - r.pesoInicialArroba;       // E27
    r.producaoArrobaLote = r.producaoArrobaCab * nA;                     // H27
    r.produtividadeArrobaHa = div(r.producaoArrobaLote, area);           // H30

    r.custoTotalSuplemento = r.fases.reduce(function (s, f) { return s + f.custoSup; }, 0); // K27
    r.custoTerra = num(L.custoTerraHaMes) * area * r.periodoMeses;
    r.custoSanitario = num(L.sanitarioCab) * nA;
    r.custoMaoObra = num(L.maoObraDia) * r.periodoDias;
    r.despesasTotaisLote = r.custoTerra + r.custoSanitario + r.custoMaoObra + r.custoTotalSuplemento; // K28
    r.custoTotalOperacao = r.despesasTotaisLote + r.precoCompraLote;     // K29
    r.precoVendaCab = num(L.precoArrobaSaida) * r.pesoFinalArroba;       // B30
    r.precoVendaLote = r.precoVendaCab * nA;                             // E30
    r.resultadoLiquido = r.precoVendaLote - r.custoTotalOperacao;        // K30
    r.resultadoHa = div(r.resultadoLiquido, area);                       // K31
    r.resultadoCab = div(r.resultadoLiquido, nA);                        // K32
    r.rendPeriodo = div(r.resultadoLiquido, r.custoTotalOperacao) * 100; // D34
    r.rendMensal = div(r.rendPeriodo, r.periodoMeses);                   // J34
    return r;
  }

  function faseDoDia(L, dia) {
    var acc = 0;
    for (var k = 0; k < L.fases.length; k++) { acc += Math.round(num(L.fases[k].dias)); if (dia <= acc) return k; }
    return L.fases.length - 1;
  }

  function validar(L, r) {
    var av = [], err = [];
    if (!(r.periodoDias > 0)) err.push('A data final deve ser depois da data inicial.');
    if (r.periodoDias > 0 && r.diasFases !== r.periodoDias)
      av.push('A soma dos dias das fases (' + r.diasFases + ') é diferente do período entre as datas (' + r.periodoDias + ' dias).');
    ['nAnimais', 'pesoInicialKg', 'areaHa', 'precoArrobaEntrada', 'precoArrobaSaida', 'custoTerraHaMes', 'sanitarioCab', 'maoObraDia'].forEach(function (c) {
      if (num(L[c]) < 0) err.push('Valores negativos não são permitidos.');
    });
    L.fases.forEach(function (f, k) {
      if (num(f.consumoPctPV) < 0 || num(f.gmd) < 0 || num(f.custoSupKg) < 0 || num(f.dias) < 0) err.push('Valores negativos não são permitidos.');
      if (num(f.consumoPctPV) > 3) av.push('Período ' + (k + 1) + ': consumo acima de 3% do peso vivo.');
      if (num(f.gmd) > 2) av.push('Período ' + (k + 1) + ': GMD acima de 2 kg/dia.');
    });
    return { avisos: av, erros: err.filter(function (e, i, a) { return a.indexOf(e) === i; }) };
  }

  /* Pesagens: datas = [{id, data}], animais = [{id, brinco, pesos: {dataId: kg}}] */
  function calcularPesagens(L) {
    var datas = (L.pesagens && L.pesagens.datas || []).slice().sort(function (a, b) { return parseData(a.data) - parseData(b.data); });
    var animais = (L.pesagens && L.pesagens.animais) || [];
    var col = datas.map(function (dt) {
      var dia = diasEntre(L.dataInicial, dt.data);
      var ps = animais.map(function (a) { return a.pesos && a.pesos[dt.id]; }).filter(function (p) { return p !== undefined && p !== null && p !== '' && isFinite(+p); }).map(Number);
      var media = ps.length ? ps.reduce(function (s, p) { return s + p; }, 0) / ps.length : NaN;
      return { id: dt.id, data: dt.data, dia: dia, n: ps.length, media: media, mediaArroba: media / ARROBA };
    });
    col.forEach(function (c, i) {
      var f = faseDoDia(L, Math.max(1, c.dia));
      c.fase = f; c.gmdPlanejado = num(L.fases[f].gmd);
      if (i > 0) {
        var p = col[i - 1];
        c.gmdLote = div(c.media - p.media, c.dia - p.dia);
      }
      c.gmdAcumLote = i > 0 ? div(c.media - col[0].media, c.dia - col[0].dia) : NaN;
    });
    var linhas = animais.map(function (a) {
      var last = null, first = null;
      var cel = col.map(function (c) {
        var v = a.pesos ? a.pesos[c.id] : undefined;
        if (v === undefined || v === null || v === '' || !isFinite(+v)) return null;
        v = +v;
        var o = { kg: v, arroba: v / ARROBA, ganho: NaN, gmd: NaN, gmdAcum: NaN, abaixoMedia: isFinite(c.media) && v < c.media };
        if (last) { o.ganho = v - last.kg; o.gmd = div(o.ganho, c.dia - last.dia); }
        if (first) o.gmdAcum = div(v - first.kg, c.dia - first.dia);
        o.status = isFinite(o.gmd) ? statusGmd(o.gmd, c.gmdPlanejado) : null;
        last = { kg: v, dia: c.dia }; if (!first) first = last;
        return o;
      });
      return { id: a.id, brinco: a.brinco, cel: cel };
    });
    return { colunas: col, linhas: linhas };
  }
  function statusGmd(real, plan) {
    if (!isFinite(real) || !isFinite(plan)) return null;
    if (real >= plan) return 'bom';
    if (real >= plan * 0.9) return 'atencao';
    return 'ruim';
  }

  return {
    ARROBA: ARROBA, NOMES_FASES: NOMES_FASES, QUALIDADES: QUALIDADES, ESTRATEGIAS: ESTRATEGIAS,
    CONSUMO_ESTRATEGIA: CONSUMO_ESTRATEGIA, TABELA_PASTO: TABELA_PASTO,
    loteExemplo: loteExemplo, calcular: calcular, validar: validar, faseDoDia: faseDoDia,
    calcularPesagens: calcularPesagens, statusGmd: statusGmd, parseData: parseData, diasEntre: diasEntre
  };
});
