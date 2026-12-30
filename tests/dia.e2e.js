// Teste de ponta a ponta do Gamezi do dia (pasta dia/): as 12 rodadas, cada uma na tela do próprio jogo num quadro, a nota,
// parar e continuar, o ranking do dia, o compartilhar e o portal. Confere também que o circuito não mexe no que é de cada
// jogo (recorde, partidas, desafio do dia). Rode com: npm run test:online
// FOTOS=pasta guarda uma captura de cada rodada (TEMA=dark, LARGURA=360, IDIOMA=en, SEMPRE_ERRA=1 mudam o passeio).
const http = require("http");
const fs = require("fs");
const path = require("path");
const assert = require("node:assert/strict");

const ROOT = path.join(__dirname, "..");
const playwright = (() => {
  try { return require("playwright"); } catch (e) { return require(path.join(require("child_process").execSync("npm root -g").toString().trim(), "playwright")); }
})();
const TYPES = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
const { FOTOS, TEMA, IDIOMA, SEMPRE_ERRA } = process.env;
const LARGURA = Number(process.env.LARGURA) || 390;

// Como acertar (ou errar) a rodada de cada jogo, pela tela dele. Devolve os pontos esperados (null: qualquer).
const kit = (v) => async (f, erra) => { await f.evaluate(`responderAgora(${erra ? "null" : `(${v})(rodadaDaVez())`})`); return erra ? 0 : null; };
const JOGAR = {
  maisoumenozi: async (f, erra) => {
    const mais = await f.evaluate(() => { const r = partida.rodadas[0]; return mmItem(r.b).valor > mmItem(r.a).valor; });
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

(async () => {
  await new Promise((r) => server.listen(0, r));
  const site = `http://localhost:${server.address().port}`;
  const browser = await playwright.chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {});
  const errors = [];
  const step = (name) => console.log("ok -", name);
  const ctx = await browser.newContext({ viewport: { width: LARGURA, height: LARGURA < 700 ? 660 : 800 }, serviceWorkers: "block", locale: "pt-BR", deviceScaleFactor: 1 });
  await ctx.addInitScript(fs.readFileSync(path.join(__dirname, "supabase-falso.js"), "utf8"));
  await ctx.addInitScript(({ TEMA, IDIOMA }) => {
    if (TEMA) localStorage.setItem("tt:theme", JSON.stringify(TEMA));
    if (IDIOMA) localStorage.setItem("tt:lang", JSON.stringify(IDIOMA));
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (x) => { window.__copiado = x; return Promise.resolve(); } } });
  }, { TEMA, IDIOMA });
  await ctx.route("**/js/config.js", (r) => r.fulfill({ contentType: "application/javascript", body: 'const SUPABASE_URL = "https://falso.supabase.co"; const SUPABASE_ANON_KEY = "x";' }));
  await ctx.route(/fonts\.|_vercel|jsdelivr|wikimedia/, (r) => r.abort());
  await ctx.route("https://pt.wikipedia.org/**", (r) => {
    const titulos = new URL(r.request().url()).searchParams.get("titles").split("|");
    const pages = Object.fromEntries(titulos.map((t, i) => [i + 1, { title: t, thumbnail: { source: `${site}/brand/patozi-og.png` }, pageimage: `Foto_${i}.jpg` }]));
    r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ query: { pages } }) });
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message));
  const foto = async (nome) => { if (FOTOS) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(FOTOS, nome + ".png") }); } };
  const guardado = () => p.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /^(tt|pz|dz|mm|cz|tm|ej|ct|mz|fz|cs|cr):/.test(k))));

  // ── Sem nome, o nome é pedido antes; o jogo da vez abre num quadro e o próximo carrega escondido ──
  await p.goto(`${site}/dia/index.html`);
  await foto("00-inicio");
  const ordem = await p.evaluate(() => GD_ORDEM);
  assert.equal(await p.locator(".gd-jogo").count(), 12);
  const antes = await guardado();
  await p.click("#daily-btn");
  await p.fill("dialog.gamezi-nome input", "Ana <b>");
  await p.click(".gamezi-nome-sim");
  step("o nome é pedido antes de começar");

  const rodada = async (i, erra) => {
    const jogo = ordem[i];
    await p.waitForSelector(".gd-palco iframe.na-vez");
    assert.match(await p.getAttribute(".gd-palco iframe.na-vez", "src"), new RegExp(`\\.\\./${jogo}/index\\.html#circuito=\\d+$`), "a ordem das rodadas");
    const f = await (await p.$(".gd-palco iframe.na-vez")).contentFrame();
    await f.waitForSelector(".screen:not([hidden]):not(#screen-home)");
    assert.equal(await f.isVisible(".topbar"), false, jogo + ": o topo do jogo some");
    assert.equal(await p.isVisible("#barra"), false, "o botão do próximo só depois de responder");
    assert.equal(await f.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, jogo + ": cabe na largura");
    await foto(String(i + 1).padStart(2, "0") + "-" + jogo);
    const esperado = await JOGAR[jogo](f, erra);
    await p.waitForSelector("#barra:not([hidden])");
    const pontos = await p.evaluate(() => andamento.pontos[andamento.pontos.length - 1]);
    if (esperado !== null) assert.equal(pontos, esperado, jogo + ": pontos");
    else if (!erra && jogo !== "tamanhozi") assert.ok(pontos >= 50, `${jogo}: acertou e fez ${pontos}`);
    for (const id of ["#game-next", "#daily-next", "#solo-next", "#game-quit"]) assert.equal(await f.locator(id + ":visible").count(), 0, `${jogo}: ${id} é da página do circuito`);
    await foto(String(i + 1).padStart(2, "0") + "-" + jogo + "-depois");
    assert.equal(await f.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, jogo + ": a resposta cabe na largura");
    return pontos;
  };

  const feitos = [];
  for (let i = 0; i < 5; i++) {
    feitos.push(await rodada(i, SEMPRE_ERRA));
    await p.click("#seguir");
  }
  step("cinco rodadas, cada uma na tela do jogo");

  // ── Sair no meio e voltar: continua da 6ª rodada, com os pontos feitos ──
  await p.click("#voltar");
  await p.waitForSelector("#screen-home:not([hidden])");
  assert.equal(await p.locator("#palco iframe").count(), 0, "sai sem deixar jogo rodando");
  assert.equal(await p.locator(".gd-jogo.feito").count(), 5);
  await foto("05b-parou");
  await p.reload();
  await p.click("#daily-btn");
  for (let i = 5; i < 12; i++) {
    feitos.push(await rodada(i, SEMPRE_ERRA));
    if (i < 11) await p.click("#seguir");
  }
  const total = feitos.reduce((a, b) => a + b, 0);
  const reg = await p.evaluate(() => JSON.parse(localStorage.getItem("gd:diario"))[diaAtual]);
  assert.equal(reg.acertos, total, "a última rodada já guarda o dia");
  assert.deepEqual(reg.pontos, feitos);
  assert.ok(reg.ms > 0 && Number.isInteger(reg.em));
  await p.click("#seguir");
  await p.waitForSelector("#screen-results:not([hidden])");
  await p.waitForFunction((n) => document.getElementById("res-score").textContent.replace(/\D/g, "") === String(n), total);
  step("para no meio, continua depois e soma as 12 rodadas");

  // ── Ranking do dia e compartilhar ──
  if (total > 0) {
    await p.waitForSelector("#leaderboard .lb-row.me");
    assert.match(await p.textContent("#leaderboard .lb-row.me"), /Ana <b>/);
    const db = await p.evaluate(() => JSON.parse(localStorage.getItem("__fakedb")).gamezi_diario);
    assert.equal(db.length, 1);
    assert.equal(db[0].pontos, total);
  }
  await foto("13-resultado");
  if (FOTOS) await p.screenshot({ path: path.join(FOTOS, "13-resultado-inteiro.png"), fullPage: true });
  await p.click("#res-share");
  const texto = await p.evaluate(() => window.__copiado);
  assert.match(texto, /#\d+: [\d.,]+ .+ 1[.,]200/);
  assert.equal([...texto.split("\n")[1]].length, 6);
  assert.match(texto, /\/dia\/$/m);
  step("ranking do dia e compartilhar");

  // ── O que é de cada jogo não mudou ──
  const depois = await guardado();
  for (const k of ["tt:lang", "tt:theme"]) { delete antes[k]; delete depois[k]; }
  assert.deepEqual(depois, antes, "o circuito não grava nada nos jogos");
  step("o circuito não mexe no recorde, nas partidas nem no desafio do dia de cada jogo");

  // ── De volta: o dia está feito; abrir mostra o resultado, sem jogar de novo ──
  await p.click("#res-home");
  await foto("14-inicio-feito");
  await p.click("#daily-btn");
  await p.waitForSelector("#screen-results:not([hidden])");

  // ── Portal: o cartão mostra a nota e o ranking tem a aba ──
  await p.goto(`${site}/index.html`);
  await p.waitForSelector("#dia-card.feito");
  assert.match(await p.textContent("#dia-card"), new RegExp(total.toLocaleString(IDIOMA === "en" ? "en-US" : "pt-BR").replace(".", "\\.")));
  await foto("15-portal-feito");
  await p.goto(`${site}/ranking.html#gamezi`);
  if (total > 0) await p.waitForSelector(".lb-row.me");
  await foto("16-ranking");
  assert.deepEqual(errors, []);
  step("portal e ranking");
  await browser.close();
  server.close();
  console.log("\nTudo certo com o Gamezi do dia.");
})().catch((e) => {
  console.error("\nFALHOU:", e);
  process.exit(1);
});
