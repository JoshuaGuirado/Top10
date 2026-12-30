// Noite de jogos (pasta noite/): as rodadas, os pontos (o último jogo vale o dobro) e quem ganhou cada jogo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { SITE } = require("./carregar");

const ctx = vm.createContext({ console });
for (const f of ["gamezi-conta.js", "gamezi-rodadas.js", "dia/js/jogos.js", "noite/js/jogo.js"]) vm.runInContext(fs.readFileSync(path.join(SITE, f), "utf8"), ctx);
const js = (e) => JSON.parse(vm.runInContext(`JSON.stringify(${e})`, ctx));

test("todos os jogos do Gamezi podem entrar na noite, com tempo, nome e pedido", () => {
  assert.deepEqual(js("NT_IDS").sort(), js("GAMEZI_JOGOS").sort());
  for (const j of js("NT_IDS")) {
    assert.ok(js(`NT_JOGOS.${j}.limite`) >= 5 && js(`NT_JOGOS.${j}.media`) <= js(`NT_JOGOS.${j}.limite`), j);
    assert.ok(js(`GD_NOMES.${j}`) && js(`GD_PEDIDO.${j}`).length === 3, j);
  }
});

test("sorteio: 5 jogos diferentes; a sala só aceita jogo que existe e pelo menos 2", () => {
  for (let i = 0; i < 30; i++) assert.equal(new Set(js("ntSortear()")).size, 5);
  assert.deepEqual(js('ntJogosValidos(["corzi", "topzi", "corzi", "../x"])'), ["topzi", "corzi"]);
  assert.equal(js('ntJogosValidos(["corzi", "inventado"])'), null);
  assert.equal(js("ntJogosValidos(null)"), null);
});

test("rodadas: seguidas de cada jogo, sem repetir número, longe do dia de hoje e o último em dobro", () => {
  const ordens = new Set();
  for (let i = 0; i < 40; i++) {
    const rs = js('ntRodadas(["topzi", "corzi", "datazi"], 3, 50)');
    assert.equal(rs.length, 9);
    ordens.add([0, 3, 6].map((k) => rs[k].jogo).join());
    rs.forEach((r, k) => {
      assert.equal(r.i, Math.floor(k / 3));
      assert.equal(r.k, k % 3);
      assert.equal(r.jogo, rs[r.i * 3].jogo);
      assert.equal(r.n, rs[r.i * 3].n + r.k);
      assert.ok(r.n >= 80 && r.n < 50 + 30 + 300 + 3);
      assert.equal(r.vezes, r.i === 2 ? 2 : 1);
    });
  }
  assert.ok(ordens.size > 2, "a ordem é sorteada");
});

test("só abre rodada de jogo do Gamezi (o estado vem do aparelho do anfitrião)", () => {
  assert.equal(js('ntRodadaValida({ jogo: "topzi", n: 90 })'), true);
  for (const r of ['{ jogo: "../../x", n: 90 }', '{ jogo: "topzi", n: "1#" }', '{ jogo: "topzi", n: -1 }', "null", '{ jogo: "toString", n: 3 }']) assert.equal(js(`ntRodadaValida(${r})`), false, r);
});

test("pontos: de 0 a 100, em dobro no último jogo, e quem ganhou cada um (com empate e ninguém)", () => {
  for (const [v, ok] of [[0, true], [100, true], [101, false], [-1, false], [50.5, false], ['"9"', false], ["null", false]]) assert.equal(js(`ntValida({}, ${v})`), ok, String(v));
  assert.deepEqual(js("ntAvaliar({ vezes: 1 }, 80)"), { certo: true, pontos: 80 });
  assert.deepEqual(js("ntAvaliar({ vezes: 2 }, 80)"), { certo: true, pontos: 160 });
  assert.deepEqual(js("ntAvaliar({ vezes: 2 }, 0)"), { certo: false, pontos: 0 });
  vm.runInContext(`
    var s = gzNovaOnline({ jogadores: [{ id: "a", nome: "Ana" }, { id: "b", nome: "Beto" }], rodadas: ntRodadas(["topzi", "corzi", "datazi"], 2, 1) });
    [[80, 10], [0, 60], [0, 0], [0, null], [50, 50], [30, 30]].forEach(([a, b]) => {
      gzOnlineResponder(s, "a", a, 1, ntValida);
      if (b !== null) gzOnlineResponder(s, "b", b, 1, ntValida);
      gzOnlineRevelar(s, ntAvaliar);
      gzOnlineProxima(s);
    });`, ctx);
  const x = js("ntPorJogo(s)");
  assert.deepEqual(x.map((j) => j.venceu), [["a"], [], ["a", "b"]]);
  assert.deepEqual(x[2].pontos, { a: 160, b: 160 });
  assert.deepEqual(js("gzPlacar(s).map((j) => j.pontos)"), [240, 230]);
});

test("tempo: o anfitrião espera mais que o jogo; a noite de 5 jogos fica entre 4 e 20 minutos", () => {
  for (const j of js("NT_IDS")) assert.ok(js(`ntSegundos({ jogo: "${j}", k: 0 })`) > js(`NT_JOGOS.${j}.limite + NT_ABERTURA_MS / 1000 + 5`), j);
  for (let i = 0; i < 20; i++) { const m = js("ntMinutos(ntSortear(), 3)"); assert.ok(m >= 4 && m <= 20, String(m)); }
});

test("times: quem escolheu fica, quem chega vai para o menor, e o sorteio divide por igual", () => {
  assert.deepEqual(js('ntDividir(["a", "b", "c", "d"], { a: 1, b: 1 })'), { a: 1, b: 1, c: 0, d: 0 });
  assert.deepEqual(js('ntDividir(["a", "b", "c"], null)'), { a: 0, b: 1, c: 0 });
  assert.deepEqual(js('ntDividir(["a", "b"], { a: 7, x: 0, b: "1" })'), { a: 0, b: 1 }, "valor estranho não conta");
  const grandes = new Set(), daAna = new Set();
  for (let i = 0; i < 60; i++) {
    const t = js('ntSortearTimes(["ana", "b", "c", "d", "e"])'), n = Object.values(t).filter((x) => x === 1).length;
    assert.ok(n === 2 || n === 3);
    grandes.add(n);
    daAna.add(t.ana);
  }
  assert.equal(grandes.size, 2, "o time maior também é sorteado");
  assert.equal(daAna.size, 2);
});

test("pontos dos times: soma pura com times iguais; o menor, ou com alguém que caiu, é compensado", () => {
  const s = (n) => `{ jogadores: "abcde".slice(0, ${n}).split("").map((id) => ({ id })), times: { a: 0, b: 1, c: 0, d: 1, e: 0 } }`;
  assert.deepEqual(js(`ntPontosDosTimes(${s(4)}, { ganhos: { a: 90, b: 50, c: 30, d: 0 } })`), [120, 50], "2 × 2: soma");
  assert.deepEqual(js(`ntPontosDosTimes(${s(5)}, { ganhos: { a: 60, c: 60, e: 60, b: 60, d: 60 } })`), [180, 180], "3 × 2 jogando igual: empata");
  assert.deepEqual(js(`ntPontosDosTimes(${s(4)}, { ganhos: { a: 80, b: 80, d: 80 }, fora: ["c"] })`), [160, 160], "c caiu: não pesa contra o time");
  assert.deepEqual(js(`ntPontosDosTimes(${s(4)}, { ganhos: { a: 80, b: 80, d: 80 } })`), [80, 160], "c estava lá e não respondeu: vale 0");
  assert.deepEqual(js(`ntPontosDosTimes(${s(2)}, { ganhos: { b: 40 }, fora: ["a"] })`), [0, 40], "time sem ninguém: 0");
  assert.deepEqual([[3, 1], [1, 3], [2, 2]].map((p) => js(`ntTimeQueGanhou(${JSON.stringify(p)})`)), [0, 1, null]);
});
