// Teste de ponta a ponta da Noite de jogos (pasta noite/) em duas abas, com o Supabase falso de tests/supabase-falso.js: a sala
// e a escolha dos jogos, as 12 rodadas (uma de cada jogo, na tela dele), quem recarrega no meio, o tempo que acaba, o placar
// somado com o último em dobro, o campeão, voltar para a sala e o anfitrião que sai no meio. Rode com: npm run test:online
// FOTOS=pasta guarda as telas (TEMA=dark, LARGURA=360, IDIOMA=en mudam o passeio).
const http = require("http");
const fs = require("fs");
const path = require("path");
const assert = require("node:assert/strict");
const JOGAR = require("./jogar-rodada.js");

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
const { FOTOS, TEMA, IDIOMA } = process.env;
const LARGURA = Number(process.env.LARGURA) || 390;

(async () => {
  await new Promise((r) => server.listen(0, r));
  const site = `http://localhost:${server.address().port}`;
  const browser = await playwright.chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {});
  const errors = [];
  const step = (name) => console.log("ok -", name);
  const ctx = await browser.newContext({ viewport: { width: LARGURA, height: LARGURA < 700 ? 740 : 800 }, serviceWorkers: "block", locale: "pt-BR" });
  await ctx.addInitScript(fs.readFileSync(path.join(__dirname, "supabase-falso.js"), "utf8"));
  await ctx.addInitScript(({ TEMA, IDIOMA }) => {
    if (TEMA) localStorage.setItem("tt:theme", JSON.stringify(TEMA));
    if (IDIOMA) localStorage.setItem("tt:lang", JSON.stringify(IDIOMA));
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (x) => { window.__copiado = x; return Promise.resolve(); } } });
  }, { TEMA, IDIOMA });
  await ctx.route("**/js/config.js", (r) => r.fulfill({ contentType: "application/javascript", body: 'const SUPABASE_URL = "https://falso.supabase.co"; const SUPABASE_ANON_KEY = "x";' }));
  // A abertura de cada jogo dura 4,5 s; aqui, meio segundo.
  const regras = fs.readFileSync(path.join(ROOT, "noite/js/jogo.js"), "utf8");
  assert.ok(regras.includes("NT_ABERTURA_MS = 4500"));
  await ctx.route("**/noite/js/jogo.js", (r) => r.fulfill({ contentType: "application/javascript", body: regras.replace("NT_ABERTURA_MS = 4500", "NT_ABERTURA_MS = 500") }));
  await ctx.route(/fonts\.|_vercel|jsdelivr|wikimedia/, (r) => r.abort());
  await ctx.route("https://pt.wikipedia.org/**", (r) => {
    const titulos = new URL(r.request().url()).searchParams.get("titles").split("|");
    const pages = Object.fromEntries(titulos.map((t, i) => [i + 1, { title: t, thumbnail: { source: `${site}/brand/patozi-og.png` }, pageimage: `Foto_${i}.jpg` }]));
    r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ query: { pages } }) });
  });
  const aba = async () => {
    const p = await ctx.newPage();
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    return p;
  };
  const foto = async (p, nome) => { if (FOTOS) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(FOTOS, nome + ".png") }); } };
  const guardado = (p) => p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^(pz|dz|mm|cz|tm|ej|ct|mz|fz|cs|cr|gd):|^tt:(stats|diaria|history)/.test(k)).sort()));
  const cabe = async (p, onde) => assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, onde + ": cabe na largura");

  // ── A sala: criar, entrar pelo link, escolher os jogos ──
  const A = await aba();
  await A.goto(`${site}/index.html`);
  await A.click("#noite-card");
  await A.waitForSelector("#screen-online:not([hidden])");
  assert.equal(await A.isVisible(".gamezi-back"), true, "dá para voltar ao portal");
  assert.equal(await A.isVisible("#online-back"), false);
  await foto(A, "01-entrar");
  await A.fill("#online-nick", "Ana <b>");
  await A.click("#create-room-btn");
  await A.waitForSelector("#screen-lobby:not([hidden])");
  assert.equal(await A.locator('.nt-jogo[aria-pressed="true"]').count(), 5, "a sala nasce com 5 jogos sorteados");
  assert.equal(await A.isDisabled("#lobby-start"), true, "sozinho não começa");
  await A.click("#share-room");
  const convite = (await A.evaluate(() => window.__copiado)).match(/http\S+/)[0];
  assert.match(convite, /\/noite\/(index\.html)?\?sala=[A-Z0-9]{5}$/);
  const B = await aba();
  await B.goto(convite);
  // As duas abas dividem o aparelho: com o nome da Ana já guardado, entra direto.
  await B.waitForSelector("#screen-lobby:not([hidden])");
  await A.waitForFunction(() => salaJogadores.length === 2);
  assert.equal(await B.locator(".nt-jogo:not([disabled])").count(), 0, "só o anfitrião escolhe");
  assert.equal(await B.isVisible("#nt-sortear"), false);
  await A.click("#nt-sortear");
  await A.waitForFunction(() => document.querySelectorAll('.nt-jogo[aria-pressed="true"]').length === 5);
  for (const j of await A.$$eval('.nt-jogo[aria-pressed="false"]', (l) => l.map((b) => b.dataset.jogo))) await A.click(`[data-jogo="${j}"]`);
  await A.click('[data-qtd="1"]');
  await B.waitForFunction(() => document.querySelectorAll('.nt-jogo[aria-pressed="true"]').length === 12 && salaQtd() === 1);
  assert.equal(await A.evaluate(() => { const r = document.getElementById("lobby-start").getBoundingClientRect(); return r.bottom <= innerHeight && r.top > 0; }), true, "o Começar fica à vista");
  await cabe(A, "sala");
  await foto(A, "02-sala");
  await foto(B, "02-sala-b");
  step("sala: 5 sorteados, convite por link e a escolha do anfitrião aparece para todo mundo");

  // ── As 12 rodadas ──
  const antes = await guardado(A);
  await A.click("#lobby-start");
  await B.waitForSelector("#nt-capa .gd-icone");
  await foto(B, "03-abertura");
  const estado = (p) => p.evaluate(() => ({ n: partida.n, fase: partida.fase, r: partida.rodadas[partida.n], pts: Object.fromEntries(partida.jogadores.map((j) => [j.id, j.pontos])), eu: me.id }));
  const quadro = async (p) => {
    await p.waitForSelector(".nt-palco iframe.na-vez");
    const f = await (await p.$(".nt-palco iframe.na-vez")).contentFrame();
    await f.waitForSelector(".screen:not([hidden]):not(#screen-home)");
    return f;
  };
  const total = { a: 0, b: 0 };
  for (let i = 0; i < 12; i++) {
    const e = await estado(A), jogo = e.r.jogo, vezes = i === 11 ? 2 : 1, nn = String(i + 4).padStart(2, "0");
    assert.equal(e.n, i);
    assert.equal(e.r.vezes, vezes, "só o último vale o dobro");
    let fa = await quadro(A);
    const fb = await quadro(B);
    assert.equal(fa.url(), fb.url(), "a mesma rodada para os dois");
    assert.equal(await A.isVisible("#players"), false, "jogando, a tela é do jogo");
    await cabe(fa, jogo);
    await foto(B, `${nn}-${jogo}`);
    if (i === 3) {
      // Recarregou no meio: volta para a mesma rodada, sem a abertura.
      await A.reload();
      fa = await quadro(A);
      assert.equal(await A.evaluate(() => partida.n), 3);
      assert.equal(await A.evaluate(() => isHost()), true);
    }
    // A Ana acerta e só vê quanto fez quando o Beto responde (ele erra).
    const esperado = await JOGAR[jogo](fa, false);
    await A.waitForFunction(() => document.body.dataset.fase === "enviado");
    assert.equal(await A.isVisible("#nt-capa"), true, "o resultado fica tampado até todos responderem");
    assert.equal(await A.isVisible("#game-next"), false);
    assert.equal(await A.isVisible("#players"), true);
    if (i === 0) await foto(A, "04-enviado");
    if (i === 6) await B.evaluate((n) => ntResponder(n, 0), i); // acabou o tempo dele (o relógio chama isto)
    else await JOGAR[jogo](fb, true);
    for (const p of [A, B]) await p.waitForFunction(() => partida.fase === "revelado" && document.body.dataset.fase === "revelado");
    const d = await estado(A), ids = Object.keys(d.pts), outro = ids.find((id) => id !== d.eu);
    const fez = d.pts[d.eu] - total.a, fezB = d.pts[outro] - total.b;
    if (esperado !== null) assert.equal(fez, esperado * vezes, `${jogo} #${e.r.n}: pontos (${fez} × ${fezB})`);
    else assert.ok(fez >= 0 && fez <= 100 * vezes, jogo + ": pontos possíveis");
    if (jogo !== "tamanhozi") assert.ok(fez > 0 && fezB === 0, `${jogo}: ${fez} × ${fezB}`);
    total.a = d.pts[d.eu];
    total.b = d.pts[outro];
    assert.equal(await A.isVisible("#nt-capa"), false, "destampou");
    assert.equal(await A.isVisible("#nt-fim"), true, "fim do jogo: quem ganhou ele");
    if (jogo !== "tamanhozi") assert.match(await B.textContent("#nt-fim"), /Ana <b>/);
    assert.equal(await B.isVisible("#game-next"), false, "quem segue é o anfitrião");
    await cabe(A, jogo + " revelado");
    await foto(A, `${nn}-${jogo}-fim`);
    await A.click("#game-next");
  }
  step("12 rodadas, uma de cada jogo: a mesma para os dois, tampada até todos responderem, com o último em dobro");

  for (const p of [A, B]) await p.waitForSelector("#screen-results:not([hidden])");
  assert.match(await B.textContent("#res-score"), /Ana <b>/);
  assert.equal(await B.locator("#res-list li").count(), 12);
  assert.equal(await A.locator("iframe").count(), 0, "não fica jogo rodando");
  await A.click("#res-share");
  assert.match(await A.evaluate(() => window.__copiado), new RegExp(`🥇 Ana <b>: [\\d.,\\s]+\\n🥈`));
  assert.equal(await guardado(A), antes, "a noite não mexe no recorde nem no desafio de nenhum jogo");
  const partidas = await A.evaluate(() => JSON.parse(localStorage.getItem("__fakedb")).noite_partidas);
  assert.equal(partidas.length, 1);
  assert.equal(Math.max(...partidas[0].players.map((x) => x.pontos)), Math.max(total.a, total.b));
  await cabe(A, "resultado");
  await foto(B, "20-fim");
  step("campeão, quem ganhou cada jogo, compartilhar e histórico");

  // ── Outra noite: o tempo acaba de verdade, e o anfitrião sai no meio ──
  await A.click("#res-again");
  for (const p of [A, B]) await p.waitForSelector("#screen-lobby:not([hidden])");
  await A.evaluate(() => mudarSala({ jogos: ["maisoumenozi", "datazi"], qtd: 2 }));
  for (const p of [A, B]) await p.evaluate(() => { NT_JOGOS.maisoumenozi.limite = NT_JOGOS.datazi.limite = 2; });
  await A.click("#lobby-start");
  await quadro(A);
  assert.equal(await A.isVisible(".nt-tempo.andando"), true, "jogo sem relógio próprio mostra o da noite");
  await A.waitForFunction(() => partida.fase === "revelado", null, { timeout: 8000 });
  assert.equal(await A.evaluate(() => Object.values(partida.ganhos).every((g) => g === 0)), true);
  assert.equal(await A.isVisible("#nt-fim"), false, "ainda falta uma rodada deste jogo");
  step("acabou o tempo: vale 0 e a noite segue sem travar");
  await A.click("#game-next");
  await quadro(B);
  await A.click("#home-btn"); // sair (com confirmação)
  await A.waitForSelector("#screen-online:not([hidden])");
  assert.equal(await A.locator("iframe").count(), 0);
  await B.waitForFunction(() => isHost(), null, { timeout: 20000 });
  await B.waitForFunction(() => partida && partida.fase === "revelado", null, { timeout: 25000 });
  await B.waitForSelector("#game-next:not([hidden])");
  await B.click("#game-next");
  await B.waitForFunction(() => partida.n === 2);
  step("o anfitrião saiu no meio: quem ficou assume e a noite continua");

  assert.deepEqual(errors, []);
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
