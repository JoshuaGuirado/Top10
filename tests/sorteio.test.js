// Desafio do dia sem repetir (gamezi-sorteio.js): um item só volta depois que todos saíram, os dias que já passaram
// não mudam e a ordem em que a pessoa abre os dias não muda nada.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");
const { SITE } = require("./carregar");

// ultimo: o último dia do sorteio antigo (30/12/2026); antigo: o resumo dos dias 1 até ele, de antes da mudança.
const JOGOS = {
  datazi: { ids: (d) => `dzDiarioEventos(${d})`, pools: "DZ_DIARIO_POOLS", ultimo: 84, total: 544, antigo: "a6f147e9e712" },
  cravazi: { ids: (d) => `czDiarioPerguntas(${d}).map((q) => q.id)`, pools: "CZ_DIARIO_POOLS", ultimo: 83, total: 239, antigo: "ecd54a2a4d43" },
  patozi: { ids: (d) => `pzDiarioCartas(${d})`, pools: "PZ_DIARIO_POOLS", ultimo: 84, total: null, antigo: "06abc43e4c58" },
  emojizi: { ids: (d) => `ejDiario(${d}).map((r) => r.id)`, pools: "EJ_DIARIO_POOLS", ultimo: 69, total: 391, antigo: "f2c2fa21a244" },
  censurazi: { ids: (d) => `csDiario(${d}).map((r) => r.id)`, pools: "CS_DIARIO_POOLS", ultimo: 66, total: 520, antigo: "a3fdb28955c5" },
  fotozi: { ids: (d) => `fzDiario(${d}).map((r) => r.ids[0])`, pools: "FZ_DIARIO_POOLS", ultimo: 66, total: null, antigo: null }, // o Fotozi muda quando uma foto vai para FZ_FORA
};

function abrir(jogo) {
  const html = fs.readFileSync(path.join(SITE, jogo, "index.html"), "utf8");
  const ctx = vm.createContext({ console });
  for (const m of html.matchAll(/<script src="([^"]+)"/g)) {
    if (/^(js\/jogo\.js|data\/.*|\.\.\/gamezi-(rodadas|sorteio)\.js)$/.test(m[1])) vm.runInContext(fs.readFileSync(path.join(SITE, jogo, m[1]), "utf8"), ctx);
  }
  return (e) => JSON.parse(vm.runInContext(`JSON.stringify(${e})`, ctx));
}

for (const [jogo, j] of Object.entries(JOGOS)) {
  test(`${jogo}: o desafio do dia só repete depois de sair todo mundo`, () => {
    const r = abrir(jogo);
    const dia = (d) => r(j.ids(d));
    if (j.antigo) {
      const antigos = Array.from({ length: j.ultimo }, (_, i) => dia(i + 1));
      assert.equal(crypto.createHash("sha1").update(JSON.stringify(antigos)).digest("hex").slice(0, 12), j.antigo, "os dias que já passaram não podem mudar");
    }
    assert.equal(r(j.pools).find((p) => p.semRepetir).desde, j.ultimo + 1, "a fila começa em 31/12/2026");

    const saiu = new Map();
    let menor = Infinity;
    const qtd = dia(j.ultimo + 1).length;
    for (let d = j.ultimo + 1; d <= j.ultimo + 400; d++) {
      const ids = dia(d);
      assert.equal(new Set(ids).size, qtd, `dia ${d}: ${qtd} diferentes`);
      for (const id of ids) {
        if (saiu.has(id)) menor = Math.min(menor, d - saiu.get(id));
        saiu.set(id, d);
      }
    }
    const total = saiu.size;
    if (j.total) assert.equal(total, j.total, "todos saem");
    const volta = total / qtd; // dias para sair todo mundo
    assert.ok(menor >= Math.floor(volta / 3), `voltou em ${menor} dias; a volta inteira leva ${volta.toFixed(0)}`);

    // Quem abre só o dia 300 vê o mesmo que quem jogou todos.
    const outro = abrir(jogo);
    assert.deepEqual(outro(j.ids(j.ultimo + 300)), dia(j.ultimo + 300));
  });
}

test("os que nunca saíram no sorteio antigo saem primeiro", () => {
  const r = abrir("emojizi");
  const antes = new Set(Array.from({ length: 69 }, (_, i) => r(`ejDiario(${i + 1}).map((x) => x.id)`)).flat());
  const novos = 391 - antes.size;
  const primeiros = Array.from({ length: Math.floor(novos / 10) }, (_, i) => r(`ejDiario(${70 + i}).map((x) => x.id)`)).flat();
  assert.ok(primeiros.length > 0 && primeiros.every((id) => !antes.has(id)));
});
