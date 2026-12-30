// Sorteio do desafio do dia sem repetir (Datazi, Cravazi, Patozi, Emojizi, Censurazi e Fotozi), sem tela (testado em
// tests/sorteio.test.js). Antes cada dia era um sorteio solto, e o mesmo item voltava em poucos dias. Agora existe uma
// fila: um item só volta depois que todos saíram, e os que saíram por último ficam para o fim da volta seguinte.
//
// Vale a partir da primeira linha com semRepetir em <JOGO>_DIARIO_POOLS; os dias de antes continuam como eram. Item
// novo: linha nova no POOLS (com semRepetir: true) valendo a partir de amanhã; ele entra na fila daquele dia em diante.
// A fila de um dia depende de todos os anteriores: nunca mude nem apague uma linha que já valeu.

var gameziFilas = {}; // semente → fila já calculada (cada jogo tem a sua semente)

function gameziSorteioRng(semente) {
  var a = semente >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gameziMisturar(lista, rnd) {
  var a = lista.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rnd() * (i + 1)), x = a[i];
    a[i] = a[j];
    a[j] = x;
  }
  return a;
}

// A linha do POOLS que vale num dia.
function gameziPoolDoDia(pools, dia) {
  return pools.filter(function (p) { return p.desde <= Math.max(dia, 1); }).pop();
}

// Os ids do desafio de um dia, ou null se nesse dia ainda valia o sorteio antigo.
// o: { dia, qtd, semente, pools, ids(pool): os que podem sair, antes(dia): ids do sorteio antigo de um dia,
//      serve(id, escolhidos, dia): opcional, se o id combina com os que já saíram no mesmo dia }
function gameziSemRepetir(o) {
  if (!gameziPoolDoDia(o.pools, o.dia).semRepetir) return null;
  var f = gameziFilas[o.semente];
  if (!f) {
    f = gameziFilas[o.semente] = { fila: [], usados: [], conhecidos: {}, dias: {}, rnd: gameziSorteioRng(o.semente), pool: null };
    f.dia = o.pools.filter(function (p) { return p.semRepetir; })[0].desde;
    // Os que saíram no sorteio antigo contam como já usados (o mais recente por último).
    for (var d = 1; d < f.dia; d++) o.antes(d).forEach(function (id) { gameziUsou(f, id); });
  }
  for (; f.dia <= o.dia; f.dia++) f.dias[f.dia] = gameziTirarDoDia(f, o, f.dia);
  return f.dias[o.dia].slice();
}

function gameziUsou(f, id) {
  var i = f.usados.indexOf(id);
  if (i >= 0) f.usados.splice(i, 1);
  f.usados.push(id);
}

function gameziTirarDoDia(f, o, dia) {
  var pool = gameziPoolDoDia(o.pools, dia);
  if (pool !== f.pool) {
    f.pool = pool;
    var ids = o.ids(pool), podem = {};
    ids.forEach(function (id) { podem[id] = true; });
    f.usados = f.usados.filter(function (id) { return podem[id]; });
    var jaUsados = {};
    f.usados.forEach(function (id) { jaUsados[id] = true; });
    f.fila = gameziMisturar(ids.filter(function (id) { return !jaUsados[id]; }), f.rnd); // os que nunca saíram, primeiro
  }
  var escolhidos = [];
  while (escolhidos.length < o.qtd) {
    var i = -1;
    for (var k = 0; k < f.fila.length && i < 0; k++) if (!o.serve || o.serve(f.fila[k], escolhidos, dia)) i = k;
    if (i < 0) {
      if (!f.usados.length) break; // não há itens que combinem
      // Nova volta: os usados voltam misturados, com o terço mais recente no fim.
      var velhos = f.usados.slice(0, Math.ceil((f.usados.length * 2) / 3)), novos = f.usados.slice(velhos.length);
      f.fila = f.fila.concat(gameziMisturar(velhos, f.rnd), gameziMisturar(novos, f.rnd));
      f.usados = [];
      continue;
    }
    escolhidos.push(f.fila.splice(i, 1)[0]);
  }
  escolhidos.forEach(function (id) { gameziUsou(f, id); });
  return escolhidos;
}

// Gamezi do dia (pasta dia/): uma rodada de cada jogo. O dia 1 é 30/12/2026. O item é outro sorteio, também sem repetir,
// e nunca é um dos que caem no desafio do próprio jogo no mesmo dia (quem joga os dois não vê a mesma pergunta).
// o: { dia: o dia no jogo, inicio: Date.UTC do dia 1 do jogo, semente (só dele), pools (os do desafio do dia do jogo),
//      ids(pool), doDia(dia): ids do desafio do jogo naquele dia }
var GAMEZI_DIA_INICIO = Date.UTC(2026, 11, 30);
var gameziPoolsDia = {}; // semente → as linhas do POOLS que valem para o Gamezi do dia (sempre os mesmos objetos)

function gameziUmPorDia(o) {
  var desde = (GAMEZI_DIA_INICIO - o.inicio) / 864e5 + 1;
  if (!gameziPoolsDia[o.semente]) {
    var valendo = gameziPoolDoDia(o.pools, desde);
    gameziPoolsDia[o.semente] = [Object.assign({}, valendo, { desde: desde, semRepetir: true })]
      .concat(o.pools.filter(function (p) { return p.desde > desde; }).map(function (p) { return Object.assign({}, p, { semRepetir: true }); }));
  }
  return gameziSemRepetir({
    dia: Math.max(o.dia, desde), qtd: 1, semente: o.semente, pools: gameziPoolsDia[o.semente], ids: o.ids, antes: function () { return []; },
    serve: function (id, ja, dia) { return o.doDia(dia).indexOf(id) < 0; },
  })[0];
}
