// Visual comum (gamezi-visual.css) e efeitos (gamezi-efeitos.js) em todos os jogos.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { SITE } = require("./carregar");

const ler = (f) => fs.readFileSync(path.join(SITE, f), "utf8");
const JOGOS = ["topzi", "patozi", "datazi", "maisoumenozi", "cravazi", "tamanhozi", "emojizi", "contazi", "memorizi", "fotozi", "censurazi", "corzi"];
const COM_SOM_PROPRIO = ["topzi", "patozi", "maisoumenozi"];

test("todo jogo tem a sua cor, no início e no portal", () => {
  const css = ler("gamezi-visual.css"), portal = ler("index.html");
  const cores = JOGOS.map((j) => (css.match(new RegExp(`\\[data-cor="${j}"\\] \\{ --cor: (#[0-9A-F]{6}); \\}`)) || [])[1]);
  assert.ok(cores.every(Boolean), "falta a cor de algum jogo em gamezi-visual.css");
  assert.equal(new Set(cores).size, JOGOS.length, "cor repetida");
  assert.ok(portal.includes('href="gamezi-visual.css"'));
  for (const j of JOGOS) {
    const html = ler(`${j}/index.html`);
    assert.match(html, new RegExp(`<html [^>]*data-cor="${j}"`));
    assert.ok(html.indexOf("../gamezi-visual.css") > html.indexOf('href="style.css"'), `${j}: gamezi-visual.css vem depois do style.css`);
    assert.ok(portal.includes(`data-cor="${j}" href="${j}/"`), `${j}: cor no portal`);
  }
});

test("todo jogo tem som: o próprio ou o de gamezi-efeitos.js", () => {
  for (const j of JOGOS) {
    const html = ler(`${j}/index.html`);
    if (COM_SOM_PROPRIO.includes(j)) assert.ok(html.includes('id="sound-btn"'), j);
    else assert.ok(html.includes("../gamezi-efeitos.js"), j);
  }
  const sw = ler("sw.js");
  for (const f of ["gamezi-efeitos.js", "gamezi-visual.css"]) assert.ok(sw.includes(`"${f}"`), `sw.js não guarda ${f}`);
});

test("medalha pela parte dos pontos", () => {
  const ctx = vm.createContext({});
  vm.runInContext(ler("gamezi-efeitos.js"), ctx);
  const nivel = (p) => ctx.gameziNivelMedalha(p);
  assert.deepEqual([1, 0.85, 0.84, 0.65, 0.64, 0.45, 0.44, 0].map(nivel), [1, 1, 2, 2, 3, 3, 0, 0]);
});

test("ranking do dia: 'Melhor que X%' só com 5 ou mais e da metade para cima", () => {
  const ctx = vm.createContext({});
  vm.runInContext(ler("gamezi-ranking.js"), ctx);
  const f = (posicao, total) => ctx.gameziMelhorQue({ posicao, total });
  assert.deepEqual([f(1, 5), f(2, 5), f(3, 5), f(1, 4), f(3, 40), f(1, 200), ctx.gameziMelhorQue(null)], [80, 60, null, null, 92, 99, null]);
});

test("reações do online: todos os jogos carregam, ligam no canal antes do subscribe e desligam ao sair", () => {
  const JOGOS = JSON.parse(ler("gamezi-conta.js").match(/GAMEZI_JOGOS = (\[[^\]]*\])/)[1]);
  assert.ok(ler("sw.js").includes('"gamezi-reacoes.js"'));
  for (const jogo of JOGOS) {
    const html = ler(jogo + "/index.html");
    assert.ok(html.includes("../gamezi-reacoes.js"), jogo);
    const online = ler(html.includes("gamezi-kit.js") ? "gamezi-kit.js" : jogo + "/js/online.js");
    const liga = online.indexOf("gameziReacoesLigar("), assina = online.search(/(canal|channel)\.subscribe\(/);
    assert.ok(liga > 0 && assina > liga, jogo + ": liga antes do subscribe");
    assert.ok(online.includes("gameziReacoesSair()"), jogo);
  }
});
