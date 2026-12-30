// Como acertar (ou errar) UMA rodada de cada jogo dentro do quadro (Gamezi do dia e Noite de jogos), pela tela dele.
// Usado por tests/dia.e2e.js e tests/noite.e2e.js.
const assert = require("node:assert/strict");

// Como acertar (ou errar) a rodada de cada jogo, pela tela dele. Devolve os pontos esperados (null: qualquer).
const kit = (v) => async (f, erra) => { await f.evaluate(`responderAgora(${erra ? "null" : `(${v})(rodadaDaVez())`})`); return erra ? 0 : null; };
const JOGAR = {
  maisoumenozi: async (f, erra) => {
    const mais = await f.evaluate(() => { const [a, b] = mmValores(partida.rodadas[0]); return b > a; }); // na mesma unidade
    await f.click(mais !== !!erra ? "#btn-up" : "#btn-down");
    return erra ? 0 : 100;
  },
  emojizi: kit("(r) => r.id"),
  contazi: kit("(r) => r.resposta"),
  memorizi: kit("(r) => r.seq"),
  corzi: kit("(r) => r.resposta"),
  censurazi: kit("(r) => ({ g: csCarta(r.id).txt[LANGS.includes(lang) ? lang : 'pt'][0], n: 0 })"),
  fotozi: kit("(r) => ({ id: r.ids[0], g: fzFoto(r.ids[0]).nome[0], n: 0 })"),
  datazi: async (f, erra) => {
    const ano = await f.evaluate(() => DZ_EVENTOS.find((e) => partida.rodadas[0] === e.id).ano);
    await f.fill("#year-input", String(erra ? 1 : ano - 1));
    await f.click("#year-btn");
    return erra ? 0 : 70;
  },
  patozi: async (f, erra) => {
    const certa = await f.evaluate(() => pzCarta(diarioEstado.ids[0]).resposta);
    await f.fill("#daily-guess", String(erra ? certa * 3 : certa));
    await f.click("#daily-form button[type=submit]");
    return erra ? 0 : 100;
  },
  tamanhozi: async (f, erra) => {
    if (!erra) await f.click("#size-up");
    await f.click("#game-confirm");
    return null;
  },
  cravazi: async (f, erra) => {
    const certa = await f.evaluate(() => solo.perguntas[0].resposta);
    for (let i = 0; i < (erra ? 6 : 2); i++) {
      await f.fill("#solo-guess", String(erra || !i ? certa + 20 - i : certa));
      await f.click("#solo-guess-btn");
    }
    return erra ? 0 : 83;
  },
  topzi: async (f, erra) => {
    assert.equal(await f.isVisible("#turn-timer"), true, "a lista tem um minuto");
    const itens = await f.evaluate(() => game.list.items.map((x) => (Array.isArray(x) ? x[0] : x).split("|")[0]));
    for (const nome of erra ? [] : itens.slice(7)) {
      await f.fill("#guess", nome);
      await f.click("#guess-form button[type=submit]");
    }
    if (erra) await f.fill("#guess", "abacate voador"), await f.click("#guess-form button[type=submit]");
    await f.evaluate(() => { game.timeLeft = 1; }); // o tempo acaba
    return erra ? 0 : 49; // 8º, 9º e 10º: 27 de 55
  },
};

module.exports = JOGAR;
