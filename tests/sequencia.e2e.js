// Sequência com dia recuperado (1 por semana): portal → Topzi, um jogo do kit, o Patozi e o Datazi. Rode com: npm run test:online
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

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await playwright.chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {});
  const step = (name) => console.log("ok -", name);
  const errors = [];
  const pagina = async () => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, serviceWorkers: "block", locale: "pt-BR" });
    await ctx.route("**/js/config.js", (r) => r.fulfill({ contentType: "application/javascript", body: 'const SUPABASE_URL = ""; const SUPABASE_ANON_KEY = "";' }));
    await ctx.route(/fonts\.|_vercel|jsdelivr/, (r) => r.abort());
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "index.html");
    return p;
  };
  // Guarda resultados de k dias atrás, jogados no próprio dia.
  const jogados = (p, jogo, chave, ks, reg) => p.evaluate(([jogo, chave, ks, reg]) => {
    const hoje = gameziHojeUTC() / 864e5, n = gameziDiaDe(jogo), o = {};
    ks.forEach((k) => (o[n - k] = { ...reg, em: hoje - k }));
    localStorage.setItem(chave, JSON.stringify(o));
  }, [jogo, chave, ks, reg]);

  // Portal: faltou ontem, dá para voltar a 5 dias. O link abre a Lista do dia de ontem.
  const A = await pagina();
  await jogados(A, "topzi", "tt:diaria", [0, 2, 3, 4], { score: 20, total: 55, found: [], ms: 1000 });
  await A.reload();
  assert.equal(await A.locator("#portal-streak").isHidden(), true, "um no lugar do outro");
  assert.match(await A.textContent("#portal-recuperar"), /volte a 5 dias/);
  assert.ok(await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "cabe em 320 px");
  await A.click("#portal-recuperar");
  await A.waitForFunction(() => document.body.dataset.screen === "game");
  assert.equal(await A.evaluate(() => game.daily), await A.evaluate(() => todayNumber() - 1));
  await A.evaluate(() => { game.endedAt = Date.now(); recordDaily(game); });
  assert.match(await A.textContent(".gz-aviso"), /Dia recuperado! Sequência: 5 dias/);
  assert.equal(await A.evaluate(() => dailyStreaks().current), 5);
  await A.goto(base + "index.html");
  assert.match(await A.textContent("#portal-streak"), /^🔥 5 dias seguidos/);
  assert.equal(await A.locator("#portal-recuperar").isHidden(), true);
  step("portal: oferece, abre o dia que faltou no Topzi e a sequência volta");

  // Jogo do kit: o primeiro atrasado recupera; o segundo da mesma semana, não.
  const B = await pagina();
  await jogados(B, "contazi", "ct:diario", [0, 3, 4], { acertos: 500 });
  await B.goto(base + "contazi/index.html");
  const jogarDia = async (k) => {
    await B.evaluate((k) => { irInicio(); abrirDia(diaHoje() - k); }, k);
    for (let i = 0; i < 10; i++) {
      await B.evaluate(() => responderAgora(rodadaDaVez().resposta));
      await B.click("#game-next");
    }
    await B.waitForSelector("#screen-results:not([hidden])");
  };
  await jogarDia(1);
  assert.match(await B.locator(".gz-aviso").last().textContent(), /recuperado! Sequência: 2 dias/);
  await jogarDia(2);
  assert.match(await B.locator(".gz-aviso").last().textContent(), /não entrou na sequência/);
  assert.equal(await B.evaluate(() => sequenciaDiaria()), 2);
  step("Contazi: 1 por semana, e o segundo avisa que não contou");

  // Patozi (5 cartas) e Datazi, no dia de hoje: marcam a data e não avisam nada.
  const C = await pagina();
  await C.evaluate(() => { localStorage.setItem("pz:nick", '"Ana"'); localStorage.setItem("dz:nick", '"Ana"'); });
  await jogados(C, "patozi", "pz:diario", [2, 3], { chutes: [1, 1, 1, 1, 1], pontos: [1, 1, 1, 1, 1] });
  await C.goto(base + "patozi/index.html");
  for (const k of [0, 1]) {
    await C.evaluate((k) => abrirDiario(diarioHoje() - k), k);
    for (let i = 0; i < 5; i++) {
      await C.fill("#daily-guess", "1");
      await C.press("#daily-guess", "Enter");
      await C.click("#daily-next");
    }
    assert.equal(await C.locator(".gz-aviso").count(), k, "só o atrasado avisa");
  }
  assert.equal(await C.evaluate(() => diarioSequencia()), 4);
  // Patozi: virou o pato e tocou em "Jogar de novo" antes do efeito das penas (0,4 s). Não pode dar erro.
  await C.evaluate(() => {
    modo = "local";
    partida = pzNovaPartida({ jogadores: [{ id: "eu", nome: "Ana", cor: 0 }, { id: "b", nome: "Beto", cor: 1, bot: true }] });
    partida.jogadores[0].cartas.push({ id: PZ_CARTAS[0].id, patos: 3 });
    partida.fim = true;
    mostrarResultado();
    partida = null;
  });
  await C.waitForTimeout(600);
  assert.deepEqual(errors, []);
  for (const [jogo, fn, chave] of [["datazi", "dzDiaNumero", "dz"], ["maisoumenozi", "mmDiaNumero", "mm"], ["tamanhozi", "tzDiaNumero", "tm"], ["cravazi", "czDiaNumero", "cz"]]) {
    await jogados(C, jogo, chave + ":diario", [0, 1, 2], { acertos: 5, pontos: 5 });
    await C.goto(base + jogo + "/index.html");
    assert.equal(await C.evaluate(() => sequenciaDiaria()), 3, jogo);
    assert.ok(await C.evaluate((fn) => window[fn]() > 60, fn));
  }
  step("Patozi, Datazi, Maiorzi, Tamanhozi e Cravazi usam a mesma regra");

  assert.deepEqual(errors, []);
  await browser.close();
  server.close();
  console.log("Sequência: tudo certo");
})().catch((e) => { console.error(e); process.exit(1); });
