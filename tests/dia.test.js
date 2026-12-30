// Gamezi do dia (pasta dia/): as regras do circuito e a rodada que cada jogo dá para ele (a <prefixo>Circuito do jogo.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { SITE } = require("./carregar");

const ler = (f) => fs.readFileSync(path.join(SITE, f), "utf8");

function abrirRegras() {
  const ctx = vm.createContext({ console });
  for (const f of ["gamezi-conta.js", "gamezi-sorteio.js", "dia/js/jogo.js", "dia/js/jogos.js", "dia/js/textos.js"]) vm.runInContext(ler(f), ctx);
  return (e) => JSON.parse(vm.runInContext(`JSON.stringify(${e})`, ctx));
}

// De cada jogo: a rodada do dia, os itens dela e os do desafio do próprio jogo no mesmo dia.
const JOGOS = {
  topzi: { rodada: (d) => `circuitoList(${d}).id`, itens: (r) => [r], doDia: (d) => `[dailyList(${d}).id]`, semRepetir: true },
  patozi: { rodada: (d) => `pzCircuito(${d})`, itens: (r) => [r], doDia: (d) => `pzDiarioCartas(${d})`, semRepetir: true },
  datazi: { rodada: (d) => `dzCircuito(${d})`, itens: (r) => [r], doDia: (d) => `dzDiarioEventos(${d})`, semRepetir: true },
  maisoumenozi: { rodada: (d) => `mmCircuito(${d})`, itens: (r) => [r.a, r.b], doDia: (d) => `mmDiarioRodadas(${d}).flatMap((r) => [r.a, r.b])`, folga: 14 },
  cravazi: { rodada: (d) => `czCircuito(${d}).id`, itens: (r) => [r], doDia: (d) => `czDiarioPerguntas(${d}).map((q) => q.id)`, semRepetir: true },
  tamanhozi: { rodada: (d) => `tzCircuito(${d})`, itens: (r) => [r.ref, r.alvo], doDia: (d) => `tzDiarioRodadas(${d}).flatMap((r) => [r.ref, r.alvo])` },
  emojizi: { rodada: (d) => `ejCircuito(${d})`, itens: (r) => [r.id], doDia: (d) => `ejDiario(${d}).map((r) => r.id)`, semRepetir: true },
  contazi: { rodada: (d) => `ctCircuito(${d})`, itens: () => [], doDia: () => "[]" },
  memorizi: { rodada: (d) => `mzCircuito(${d})`, itens: () => [], doDia: () => "[]" },
  fotozi: { rodada: (d) => `fzCircuito(${d})`, itens: (r) => [r.ids[0]], doDia: (d) => `fzDiario(${d}).map((r) => r.ids[0])`, semRepetir: true },
  censurazi: { rodada: (d) => `csCircuito(${d})`, itens: (r) => [r.id], doDia: (d) => `csDiario(${d}).map((r) => r.id)`, semRepetir: true },
  corzi: { rodada: (d) => `czrCircuito(${d})`, itens: () => [], doDia: () => "[]" },
};

function abrirJogo(jogo) {
  const ctx = vm.createContext({ console, store: () => null }); // o diaria.js do Topzi lê a aba escolhida ao carregar
  for (const m of ler(`${jogo}/index.html`).matchAll(/<script src="([^"]+)"/g)) {
    if (/^(js\/(jogo|diaria)\.js|data\/.*|\.\.\/gamezi-(rodadas|sorteio)\.js)$/.test(m[1])) vm.runInContext(fs.readFileSync(path.join(SITE, jogo, m[1]), "utf8"), ctx);
  }
  return (e) => JSON.parse(vm.runInContext(`JSON.stringify(${e})`, ctx));
}

const regras = abrirRegras();
const INICIO = regras("GAMEZI_INICIO");
const diaNoJogo = (jogo, n) => n + (INICIO.gamezi - INICIO[jogo]) / 864e5; // a mesma conta de gamezi-circuito.js

test("as 12 rodadas: todos os jogos do Gamezi, uma vez cada, e nota até 1.200", () => {
  assert.deepEqual(regras("GD_ORDEM").slice().sort(), regras("GAMEZI_JOGOS").slice().sort());
  assert.equal(regras("GD_MAX"), 1200);
  assert.equal(INICIO.gamezi, Date.UTC(2026, 11, 30), "o dia 1 é 30/12/2026");
  assert.equal(regras("GAMEZI_DIA_INICIO"), INICIO.gamezi);
  assert.equal(abrirJogo("maisoumenozi")("MM_CIRCUITO_DESDE"), diaNoJogo("maisoumenozi", 1));
  for (const j of regras("GD_ORDEM")) {
    assert.ok(regras(`GD_NOMES.${j}`) && regras(`GD_PEDIDO.${j}`).length === 3, j);
    assert.ok(Number.isInteger(diaNoJogo(j, 1)));
  }
});

test("textos nos 3 idiomas", () => {
  for (const [k, v] of Object.entries(regras("TEXTOS"))) assert.ok(v.length === 3 && v.every((x) => x), k);
});

test("andamento: soma, não aceita rodada fora de ordem e descarta o que não vale", () => {
  const r = regras(`(() => {
    const a = gdNovo();
    const fora = gdMarcar(a, "topzi", 100, 10), ruim = gdMarcar(a, GD_ORDEM[0], NaN, 10);
    GD_ORDEM.forEach((j, i) => gdMarcar(a, j, i === 0 ? 250 : i === 1 ? -5 : 50.4, 1000));
    return { fora, ruim, a, total: gdTotal(a), fim: gdAcabou(a), mais: gdMarcar(a, "topzi", 100, 1) };
  })()`);
  assert.deepEqual([r.fora, r.ruim, r.fim, r.mais], [false, false, true, false]);
  assert.deepEqual(r.a.pontos, [100, 0, ...Array(10).fill(50)], "cada rodada de 0 a 100, inteiro");
  assert.equal(r.total, 600);
  assert.equal(r.a.ms, 12000);
  for (const ruim of ["null", "{}", "{ pontos: [101], ms: 0 }", "{ pontos: ['9'], ms: 0 }", "{ pontos: [], ms: -1 }", "{ pontos: Array(13).fill(1), ms: 0 }"]) assert.equal(regras(`gdValido(${ruim})`), false, ruim);
  assert.equal(regras("gdValido({ pontos: [100, 0], ms: 5 })"), true);
  assert.equal(regras("gdQuadradinhos([100, 70, 69, 1, 0, 0, 70, 70, 70, 70, 70, 0])"), "🟩🟩🟨🟨⬛⬛\n🟩🟩🟩🟩🟩⬛");
});

// O dia 1 (30/12/2026) já saiu: não pode mudar. O Fotozi fica de fora (muda quando uma foto vai para FZ_FORA).
const DIA_1 = {
  topzi: "crosta",
  patozi: "tecnologia-26",
  datazi: "e118",
  maisoumenozi: {"tema":"g-gente","a":"estados-pop-9","b":"estados-pop-6","p":0,"novo":true},
  cravazi: "idades/13",
  tamanhozi: {"ref":"sofa","alvo":"rinoceronte","certo":0.7136,"inicio":0.074},
  emojizi: {"id":"e21","opcoes":["e51","e91","e21","e123"]},
  contazi: {"texto":"10% × 530","resposta":53},
  memorizi: {"seq":[3,2,3,0,3,1]},
  censurazi: {"id":"c328"},
  corzi: {"tipo":"cor","palavra":4,"tinta":1,"resposta":1,"opcoes":[1,4,3,5],"pinturas":[6,7,1,6],"seg":5},
};

for (const [jogo, j] of Object.entries(JOGOS)) {
  test(`${jogo}: a rodada do dia não é a do desafio do próprio jogo e não repete cedo`, () => {
    const r = abrirJogo(jogo);
    if (jogo !== "fotozi") assert.deepEqual(r(j.rodada(diaNoJogo(jogo, 1))), DIA_1[jogo], "o dia 1 não muda");
    const saiu = new Map();
    for (let n = 1; n <= 200; n++) {
      const d = diaNoJogo(jogo, n), rodada = r(j.rodada(d)), itens = j.itens(rodada), doDia = r(j.doDia(d));
      assert.ok(rodada, `dia ${n}`);
      for (const id of itens) {
        assert.ok(!doDia.includes(id), `dia ${n}: ${id} também está no desafio do dia do jogo`);
        if (j.semRepetir) assert.ok(!saiu.has(id) || n - saiu.get(id) > 60, `dia ${n}: ${id} voltou cedo`);
        if (j.folga) assert.ok(!saiu.has(id) || n - saiu.get(id) > j.folga, `dia ${n}: ${id} voltou cedo`);
        saiu.set(id, n);
      }
    }
    // Quem abre só o dia 150 vê o mesmo que quem jogou todos.
    assert.deepEqual(abrirJogo(jogo)(j.rodada(diaNoJogo(jogo, 150))), r(j.rodada(diaNoJogo(jogo, 150))));
  });
}

test("Topzi: a lista do circuito também não é a de nenhum dos 30 dias seguintes", () => {
  const r = abrirJogo("topzi");
  for (let n = 1; n <= 60; n++) {
    const d = diaNoJogo("topzi", n);
    assert.ok(!r(`Array.from({ length: 31 }, (_, i) => dailyList(${d} + i).id)`).includes(r(`circuitoList(${d}).id`)), `dia ${n}`);
    assert.equal(r(`circuitoList(${d}).items.length`), 10);
  }
});

test("todo jogo entra no circuito: carrega o gamezi-circuito.js antes do brilho, começa e devolve os pontos", () => {
  for (const j of regras("GAMEZI_JOGOS")) {
    const html = ler(`${j}/index.html`);
    assert.ok(html.indexOf("../gamezi-circuito.js") > 0 && html.indexOf("../gamezi-circuito.js") < html.indexOf("../gamezi-brilho.js"), j);
    const kit = html.includes("../gamezi-kit.js");
    const codigo = kit ? ler("gamezi-kit.js") + ler(`${j}/js/app.js`) : [...html.matchAll(/<script src="(js\/[^"]+)"/g)].map((m) => ler(`${j}/${m[1]}`)).join("\n");
    assert.ok(codigo.includes("gameziCircuitoLigar(") && codigo.includes("gameziCircuitoFim("), `${j} não joga a rodada do Gamezi do dia`);
    if (kit) assert.match(ler(`${j}/js/app.js`), /circuito: \w+Circuito,/);
  }
});

test("a página está no modo offline, no portal e no ranking", () => {
  const sw = ler("sw.js"), html = ler("dia/index.html");
  for (const m of html.matchAll(/(?:src|href)="((?:\.\.\/|js\/|style)[^"]+\.(?:js|css|svg))"/g)) {
    const f = path.posix.join("dia", m[1]);
    assert.ok(fs.existsSync(path.join(SITE, f)), f);
    assert.ok(sw.includes(`"${f}"`), `sw.js não guarda ${f}`);
  }
  assert.match(html, /<html [^>]*data-cor="gamezi"/);
  assert.ok(ler("index.html").includes('id="dia-card"'));
  assert.ok(ler("ranking.html").includes('id: "gamezi", pasta: "dia"'));
});

test("Maiorzi: a comparação é sempre apertada, na mesma unidade (prédio em metros × atleta em centímetros não vale)", () => {
  const largas = abrirJogo("maisoumenozi")(`(() => {
    const ruins = [];
    for (let d = MM_CIRCUITO_DESDE; d < MM_CIRCUITO_DESDE + 700; d++) {
      const v = mmValores(mmCircuito(d));
      if (v[0] === v[1] || Math.max(...v) > 1.5 * Math.min(...v)) ruins.push(d);
    }
    return ruins;
  })()`);
  assert.deepEqual(largas, []);
});
