// Gamezi: nível e conquistas (gamezi-conta.js), que contam o que se joga em todos os jogos.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "gamezi-conta.js"), "utf8"), ctx);
const r = (e) => vm.runInContext(e, ctx);

test("nível: começa no 1 e sobe com partidas e desafios do dia", () => {
  assert.equal(r("gameziProgresso({}).nivel"), 1);
  assert.equal(r("gameziProgresso({ topzi: { stats: { games: 10 }, diaria: {} } }).nivel"), 2, "100 XP = nível 2");
  assert.equal(r("gameziProgresso({ topzi: { stats: { games: 30 }, diaria: {} } }).nivel"), 3, "300 XP = nível 3");
  const p = r("gameziProgresso({ topzi: { stats: { games: 3, hits: 7 }, diaria: { 1: { score: 40, total: 55 } } }, patozi: { stats: { partidas: 2, escapou: 1 }, diario: {} } })");
  assert.equal(p.partidas, 5);
  assert.equal(p.xp, 5 * 10 + 15 + 7 + 5);
  assert.equal(p.jogos, 2);
});

test("conquistas: sequência de dias, lista vencida e itens do guarda-roupa", () => {
  assert.equal(r("gameziSequencia(['1', '2', '3', '5', '6'])"), 3);
  const p = r("gameziProgresso({ topzi: { stats: { games: 1 }, diaria: { 4: { score: 40, total: 55 }, 5: { score: 1, total: 55 }, 6: { score: 3, total: 55 } } } })");
  const feitas = p.conquistas.filter((c) => c.feita).map((c) => c.id);
  assert.ok(feitas.includes("primeira") && feitas.includes("dias3") && feitas.includes("venceu"));
  assert.equal(r(`gameziItemLiberado(${JSON.stringify(p)}, "chapeu", "aureola")`), true, "3 dias seguidos libera a auréola");
  assert.equal(r(`gameziItemLiberado(${JSON.stringify(p)}, "chapeu", "mago")`), false, "o chapéu de mago é do nível 5");
  assert.equal(r(`gameziItemLiberado(${JSON.stringify(p)}, "chapeu", "coroa")`), true, "itens sem conquista são livres");
});

test("conquistas: nome e como liberar nos três idiomas", () => {
  for (const c of r("GAMEZI_CONQUISTAS")) {
    assert.equal(c.nome.length, 3, c.id);
    assert.equal(c.como.length, 3, c.id);
  }
});

test("sequência do Gamezi: dias seguidos com algum desafio do dia, de qualquer jogo", () => {
  const dados = (topzi, corzi, patozi) => JSON.stringify({ topzi: { stats: {}, diaria: topzi }, corzi: { stats: {}, diario: corzi }, patozi: { stats: {}, diario: patozi } });
  const hoje = "new Date(2026, 9, 26)"; // Topzi #26, Corzi #1, Patozi #19
  assert.equal(r(`gameziDiaDe("topzi", ${hoje})`), 26);
  assert.equal(r(`gameziDiaDe("corzi", ${hoje})`), 1);
  // Topzi nos dias 24 e 25, Corzi hoje: 3 dias seguidos, 1 jogo feito hoje.
  assert.equal(JSON.stringify(r(`gameziSequenciaAtual(${dados({ 24: {}, 25: {} }, { 1: {} }, {})}, ${hoje})`)), JSON.stringify({ dias: 3, jogouHoje: true, hoje: 1 }));
  // Ainda não jogou hoje: conta até ontem. Pato do dia pela metade não conta.
  assert.equal(JSON.stringify(r(`gameziSequenciaAtual(${dados({ 23: {}, 25: {} }, {}, { 19: { pontos: [1, 2] } })}, ${hoje})`)), JSON.stringify({ dias: 1, jogouHoje: false, hoje: 0 }));
  assert.equal(r(`gameziSequenciaAtual(${dados({}, {}, {})}, ${hoje}).dias`), 0);
});

test("compartilhar o resultado do dia leva a sequência do Gamezi antes do link", () => {
  const guardado = {};
  const c = vm.createContext({ localStorage: { getItem: (k) => (k in guardado ? guardado[k] : null), setItem: (k, v) => (guardado[k] = String(v)) }, lang: "pt" });
  for (const f of ["gamezi-conta.js", "gamezi-ranking.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), c);
  const texto = "Corzi · dia #1: 870 pts\n🟩🟩🟥\nhttps://gamezi.app/corzi/";
  assert.equal(vm.runInContext(`gameziTextoDoDia(${JSON.stringify(texto)})`, c), texto, "sem sequência, o texto fica igual");
  const d = new Date(), hoje = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const n = Math.floor((hoje - Date.UTC(2026, 9, 1)) / 864e5) + 1;
  guardado["tt:diaria"] = JSON.stringify({ [n]: {}, [n - 1]: {}, [n - 2]: {} });
  assert.equal(vm.runInContext(`gameziTextoDoDia(${JSON.stringify(texto)})`, c), "Corzi · dia #1: 870 pts\n🟩🟩🟥\n🔥 3 dias seguidos no Gamezi\nhttps://gamezi.app/corzi/");
  assert.equal(vm.runInContext(`gameziTextoDoDia("Topzi #26", "en")`, c), "Topzi #26\n🔥 3-day streak on Gamezi");
});

// ───────────── sequência com dia recuperado ─────────────
// hoje = quarta, 16/12/2026. n(k) = número do dia de k dias atrás no Topzi; em(k) = jogado k dias atrás.
const QUARTA = "new Date(2026, 11, 16)";
const HOJE = Date.UTC(2026, 11, 16) / 864e5;
const n = (k) => HOJE - Date.UTC(2026, 9, 1) / 864e5 + 1 - k;
const noDia = (...ks) => Object.fromEntries(ks.map((k) => [n(k), { em: HOJE - k }]));
const atrasado = (k, jogadoHa) => ({ [n(k)]: { em: HOJE - jogadoHa } });
const seq = (reg, outro) => r(`gameziSequenciaAtual(${JSON.stringify({ topzi: { diaria: reg }, ...outro })}, ${QUARTA}).dias`);

test("sequência: recupera 1 dia por semana, pela data em que foi jogado", () => {
  assert.equal(r("gameziSemana(" + Date.UTC(2026, 11, 14) / 864e5 + ")") - r("gameziSemana(" + Date.UTC(2026, 11, 13) / 864e5 + ")"), 1, "a semana vira na segunda");
  assert.equal(seq(noDia(0, 2, 3)), 1, "faltou ontem");
  assert.equal(seq({ ...noDia(0, 2, 3), ...atrasado(1, 0) }), 4, "recuperou ontem");
  assert.equal(seq({ ...noDia(0, 3, 4), ...atrasado(1, 0), ...atrasado(2, 0) }), 2, "o segundo da mesma semana não conta");
  assert.equal(seq({ ...noDia(0, 2, 3, 5, 6), ...atrasado(1, 0), ...atrasado(4, 3) }), 7, "domingo e quarta são semanas diferentes");
  assert.equal(seq({ [n(0)]: {}, [n(1)]: {}, [n(2)]: {} }), 3, "resultado antigo, sem a data, conta como no dia");
  // Atrasado no Topzi, mas no dia certo no Datazi: conta e não gasta a recuperação.
  const dz = (k) => HOJE - Date.UTC(2026, 9, 8) / 864e5 + 1 - k;
  assert.equal(seq({ ...noDia(0, 2, 4), ...atrasado(1, 0), ...atrasado(3, 0) }, { datazi: { diario: { [dz(1)]: { em: HOJE - 1 } } } }), 5);
});

test("sequência: a maior (conquistas) segue a mesma regra e nunca diminui", () => {
  const maior = (reg) => r(`gameziSequencia(${JSON.stringify(Object.keys(reg))}, ${JSON.stringify(reg)}, GAMEZI_INICIO.topzi / 864e5)`);
  assert.equal(maior({ ...noDia(0, 1, 3, 4, 5), ...atrasado(2, 0) }), 6);
  assert.equal(maior({ ...noDia(0, 2, 4, 5), ...atrasado(1, 0), ...atrasado(3, 0) }), 4, "dois na mesma semana: vale o melhor pedaço");
  assert.equal(maior({ ...noDia(2, 3, 4, 5, 6), ...atrasado(1, 0), ...atrasado(0, -1) }), 6);
});

test("sequência: o dia vale pelo começo da partida (virada da meia-noite)", () => {
  const em = (h, m, ms) => r(`gameziMarcarDia({ ms: ${ms} }, new Date(2026, 11, 17, ${h}, ${m})).em`);
  assert.equal(em(0, 5, 0), HOJE, "terminou meia-noite e cinco");
  assert.equal(em(0, 20, 15 * 60000), HOJE, "jogou 15 minutos");
  assert.equal(em(0, 30, 60000), HOJE + 1);
  assert.equal(r("gameziMarcarDia({ em: 5 }).em"), 5, "não troca a data já guardada");
});

test("sequência: o portal oferece recuperar só quando dá", () => {
  const rec = (reg) => JSON.parse(r(`JSON.stringify(gameziRecuperavel(${JSON.stringify({ topzi: { diaria: reg } })}, ${QUARTA}))`));
  assert.deepEqual(rec(noDia(2, 3, 4)), { dia: n(1), data: "2026-12-15T00:00:00.000Z", dias: 4 }, "faltou ontem, ainda não jogou hoje");
  assert.equal(rec(noDia(0, 2, 3)).dias, 4);
  assert.equal(rec(noDia(0, 1, 2)), null, "a sequência nem começou antes: nada a salvar");
  assert.equal(rec(noDia(0, 3, 4, 5)), null, "faltaram dois: um só não resolve");
  assert.equal(rec({ ...noDia(0, 3, 4, 5), ...atrasado(1, 0) }), null, "a recuperação da semana já foi usada");
});
