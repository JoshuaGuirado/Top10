// Teste de ponta a ponta da Noite de jogos em times, com três abas (Ana, Beto e Caio) e o Supabase falso: ligar os times, cada
// um troca o próprio, o anfitrião move e sorteia, time vazio não começa, o placar dos times na partida, quem cai no meio e o
// resultado. Rode com: npm run test:online (FOTOS=pasta guarda as telas; TEMA=dark, LARGURA=320, IDIOMA=en mudam o passeio).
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
const { FOTOS, TEMA, IDIOMA } = process.env;
const LARGURA = Number(process.env.LARGURA) || 390;

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/noite/index.html`;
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
  await ctx.route("**/noite/js/jogo.js", (r) => r.fulfill({ contentType: "application/javascript", body: fs.readFileSync(path.join(ROOT, "noite/js/jogo.js"), "utf8").replace("NT_ABERTURA_MS = 4500", "NT_ABERTURA_MS = 700") }));
  await ctx.route(/fonts\.|_vercel|jsdelivr|wikimedia|wikipedia/, (r) => r.abort());
  const foto = async (p, nome) => { if (FOTOS) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(FOTOS, nome + ".png") }); } };
  const cabe = async (p, onde) => assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, onde + ": cabe na largura");
  let codigo = "", ultima = null;
  const entrar = async (nome) => {
    if (ultima) await ultima.evaluate(() => store("sala", null)); // as abas dividem o aparelho: sem isto, entraria sozinha com o nome da outra
    const p = (ultima = await ctx.newPage());
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    await p.goto(base);
    await p.fill("#online-nick", nome);
    if (codigo) {
      await p.fill("#join-code", codigo);
      await p.click("#join-room-btn");
    } else await p.click("#create-room-btn");
    await p.waitForSelector("#screen-lobby:not([hidden])");
    codigo = await p.textContent("#room-code");
    return p;
  };
  const times = (p) => p.evaluate(() => { const t = ntDividir(ntIds(), sala.settings.times); return Object.fromEntries(salaJogadores.map((j) => [j.nick, t[j.user_id]])); });
  const esperarTimes = (p, quais) => p.waitForFunction((q) => { const t = ntDividir(ntIds(), sala.settings.times); return salaJogadores.length === Object.keys(q).length && salaJogadores.every((j) => t[j.user_id] === q[j.nick]); }, quais);

  // ── A sala ──
  const A = await entrar("Ana");
  const B = await entrar("Beto");
  await A.waitForFunction(() => salaJogadores.length === 2);
  assert.equal(await A.isVisible("#nt-colunas"), false, "começa cada um por si");
  assert.equal(await B.locator("#nt-modo button:not([disabled])").count(), 0, "só o anfitrião liga os times");
  await A.click('#nt-modo [data-em="1"]');
  await B.waitForSelector("#nt-colunas .nt-coluna");
  await esperarTimes(B, { Ana: 0, Beto: 1 });
  const C = await entrar("Caio");
  for (const p of [A, B, C]) await esperarTimes(p, { Ana: 0, Beto: 1, Caio: 0 });
  assert.equal(await B.locator("#nt-colunas button:not([disabled])").count(), 1, "o convidado só troca o próprio time");
  await C.click("#nt-colunas button:not([disabled])"); // o Caio vai para o azul
  for (const p of [A, B, C]) await esperarTimes(p, { Ana: 0, Beto: 1, Caio: 1 });
  await A.click('#nt-colunas .t0 button'); // a anfitriã se tira do vermelho: ele fica vazio
  await esperarTimes(A, { Ana: 1, Beto: 1, Caio: 1 });
  assert.equal(await A.isDisabled("#lobby-start"), true, "time vazio não começa");
  await A.click("#nt-sortear-times");
  await A.waitForFunction(() => !document.getElementById("lobby-start").disabled);
  await A.evaluate(() => mudarSala({ times: Object.fromEntries(salaJogadores.map((j) => [j.user_id, j.nick === "Ana" ? 0 : 1])), jogos: ["contazi", "corzi"], qtd: 1 }));
  for (const p of [A, B, C]) await esperarTimes(p, { Ana: 0, Beto: 1, Caio: 1 });
  assert.deepEqual(await times(C), { Ana: 0, Beto: 1, Caio: 1 });
  await cabe(A, "sala em times");
  await foto(A, "1-sala");
  await A.evaluate(() => scrollTo(0, 330));
  await foto(A, "1-sala-times");
  step("sala: liga os times, quem chega vai para o menor, cada um troca o seu, o anfitrião move e sorteia");

  // ── A partida: Ana (sozinha) × Beto e Caio ──
  await A.click("#lobby-start");
  await C.waitForSelector(".nt-voce.t1");
  await foto(C, "2-abertura");
  const responder = async (p, pontos) => {
    await p.waitForSelector(".nt-palco iframe.na-vez");
    await p.evaluate((v) => ntResponder(partida.n, v), pontos);
  };
  const placar = (p) => p.evaluate(() => ntSomarTimes(partida));
  await responder(A, 80);
  await A.waitForFunction(() => document.body.dataset.fase === "enviado");
  assert.equal(await A.isVisible("#nt-times"), true);
  await responder(B, 100);
  await responder(C, 40);
  for (const p of [A, B, C]) await p.waitForFunction(() => document.body.dataset.fase === "revelado");
  for (const p of [A, B, C]) assert.deepEqual(await placar(p), [160, 140], "a Ana joga por dois: 80 × 2 contra 100 + 40");
  assert.match(await C.textContent("#nt-times .t0"), /160/);
  assert.match(await C.textContent("#nt-fim"), /160.*140/);
  assert.equal(await A.locator("#players .player.t1").count(), 2);
  await cabe(A, "placar dos times");
  await foto(A, "3-revelado");
  step("placar dos times: soma, com o time menor compensado, igual nas três telas");

  // O Caio cai: o time azul não é punido por isso.
  await A.click("#game-next");
  await C.close();
  await responder(A, 50);
  await responder(B, 70);
  await A.waitForFunction(() => partida.fase === "revelado", null, { timeout: 15000 });
  assert.deepEqual(await placar(A), [160 + 200, 140 + 280], "último em dobro; o Beto conta por ele e pelo Caio");
  step("quem cai no meio fica fora da conta naquela rodada");
  await A.click("#game-next");
  for (const p of [A, B]) await p.waitForSelector("#screen-results:not([hidden])");
  assert.equal(await A.locator("#res-ranking .nt-time").count(), 2);
  assert.match(await A.textContent("#res-ranking .nt-time.first"), /420/);
  assert.equal(await A.locator("#res-ranking .nt-do-time").count(), 3);
  assert.match(await A.textContent("#res-sub"), /Beto/);
  await A.click("#res-share");
  assert.match(await A.evaluate(() => window.__copiado), /🔵 .*420\n🔴 .*360\n.*Beto/);
  await cabe(A, "resultado em times");
  await foto(B, "4-fim");
  step("resultado: time campeão, quem fez os pontos, destaque e compartilhar");

  // ── A sala cheia (10 pessoas) cabe na tela da rodada ──
  await A.evaluate(() => {
    const nomes = ["Ana", "Beto", "Caio", "Dani Oliveira", "Edu", "Fernanda Souza", "Gabi", "Henrique Dias", "Isa", "João Pedro Lima"];
    partida = gzNovaOnline({ jogadores: nomes.map((nome, i) => ({ id: i ? "x" + i : me.id, nome })), rodadas: ntRodadas(["contazi", "corzi"], 1, 1) });
    partida.times = ntDividir(partida.jogadores.map((j) => j.id), null);
    modo = "online";
    partida.jogadores.forEach((j, i) => gzOnlineResponder(partida, j.id, 100 - i * 7, 1, ntValida));
    show("game");
    renderJogo();
  });
  await A.waitForTimeout(300);
  await A.evaluate(() => { gzOnlineRevelar(partida, ntAvaliar); renderJogo(); });
  assert.ok(await A.evaluate(() => document.getElementById("nt-palco").clientHeight) >= 200, "sobra espaço para ver a resposta");
  assert.equal(await A.evaluate(() => { const r = document.getElementById("game-next").getBoundingClientRect(); return r.bottom <= innerHeight; }), true, "o botão fica à vista");
  await cabe(A, "dez pessoas");
  await foto(A, "5-dez");
  step("com 10 pessoas, a resposta e o botão continuam à vista");

  assert.deepEqual(errors, []);
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
