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
