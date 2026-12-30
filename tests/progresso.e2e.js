// Progresso na conta (gamezi-progresso.js) com dois aparelhos: o que se joga num aparece no outro, nada se perde quando os
// dois jogam, e sem a tabela no banco (schema.sql antigo) o jogo continua igual, só neste aparelho.
// Usa o Supabase falso de tests/supabase-falso.js. Rode com: npm run test:online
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
  // "Próxima" sozinho: depois de um acerto a partida pode já ter seguido (KIT_AVANCA_MS), e aí o botão não faz nada.
  const seguir = (p) => p.evaluate(() => document.getElementById("game-next").click());
  const errors = [];

  // Um aparelho = um contexto (armazenamento próprio). O banco falso mora no localStorage, então é copiado de um para o outro.
  const aparelho = async (nome, antes) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", locale: "pt-BR" });
    await ctx.addInitScript(fs.readFileSync(path.join(__dirname, "supabase-falso.js"), "utf8"));
    if (antes) await ctx.addInitScript(antes);
    await ctx.route("**/js/config.js", (r) => r.fulfill({ contentType: "application/javascript", body: 'const SUPABASE_URL = "https://falso.supabase.co"; const SUPABASE_ANON_KEY = "x";' }));
    await ctx.route(/fonts\.|_vercel|jsdelivr/, (r) => r.abort());
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(nome + ": " + e.message));
    p.on("dialog", (d) => d.accept());
    await p.goto(base + "index.html");
    return p;
  };
  const levarBanco = async (de, para) => {
    const banco = await de.evaluate(() => [localStorage.getItem("__fakedb"), localStorage.getItem("__fakeusers")]);
    await para.evaluate(([a, b]) => { if (a) localStorage.setItem("__fakedb", a); if (b) localStorage.setItem("__fakeusers", b); }, banco);
  };
  const conta = (p, jogo) => p.evaluate((j) => (JSON.parse(localStorage.getItem("__fakedb") || "{}").gamezi_progresso || []).find((x) => x.jogo === j) || null, jogo);
  const entrar = async (p) => {
    await p.goto(base + "conta.html");
    await p.waitForSelector("#login-form:not([hidden])");
    await p.fill("#email", "ana@exemplo.com");
    await p.fill("#password", "segredo123");
    await p.press("#password", "Enter");
    await p.waitForSelector("#logged:not([hidden])");
  };
  const guardado = (p, chave) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), chave);

  // Celular 1: joga o Contazi do dia SEM conta e depois entra. O que já tinha jogado sobe.
  const A = await aparelho("celular 1");
  await A.evaluate(() => localStorage.setItem("ct:nick", '"Ana"'));
  await A.goto(base + "contazi/index.html");
  await A.click("#daily-btn");
  for (let i = 0; i < 10; i++) {
    await A.evaluate((i) => responderAgora(rodadaDaVez().resposta + (i > 6 ? 1 : 0)), i);
    await seguir(A);
  }
  await A.waitForSelector("#screen-results:not([hidden])");
  const hoje = await A.evaluate(() => gameziDiaDe("contazi"));
  const pontos = (await guardado(A, "ct:diario"))[hoje].acertos;
  assert.ok(pontos > 300);
  assert.equal(await conta(A, "contazi"), null, "sem conta não sobe nada");
  await A.evaluate(() => { localStorage.setItem("ct:stats", JSON.stringify({ partidas: 8, pontos: 5000, recorde: 700, online: 1 })); });
  await A.evaluate(async () => { await window.supabase.createClient().auth.signUp({ email: "ana@exemplo.com", password: "segredo123" }); });
  await A.goto(base + "contazi/index.html");
  await A.waitForFunction(() => ((JSON.parse(localStorage.getItem("__fakedb") || "{}").gamezi_progresso || []).find((x) => x.jogo === "contazi") || { stats: {} }).stats.recorde === 700);
  assert.equal((await conta(A, "contazi")).diario[hoje].acertos, pontos);
  assert.equal((await conta(A, "contazi")).nick, "Ana");
  step("o que foi jogado antes de entrar sobe para a conta");

  // Celular 2, novo: entra na conta e o portal já mostra o desafio feito, a sequência e o nível.
  const B = await aparelho("celular 2");
  await levarBanco(A, B);
  assert.equal(await B.locator("#portal-streak").isHidden(), true);
  await entrar(B);
  await B.waitForFunction(() => /8/.test([...document.querySelectorAll('.my-game[href="contazi/"] small')].map((x) => x.textContent).join()));
  await B.goto(base + "index.html");
  await B.waitForFunction(() => document.querySelector('.game-daily[data-jogo="contazi"]').textContent.includes("✓"));
  assert.equal(await B.locator("#portal-streak").isVisible(), true, "a sequência vem junto");
  await B.goto(base + "contazi/index.html");
  await B.click("#daily-btn"); // já feito: compartilha, não joga de novo
  assert.equal(await B.isVisible("#screen-game"), false);
  assert.equal((await guardado(B, "ct:diario"))[hoje].acertos, pontos);
  step("celular novo: desafio feito, sequência e estatísticas aparecem");

  // Os dois jogam: o 2 bate o recorde e faz um dia antigo; o 1, sem saber, faz outro dia. Nada se perde.
  await B.evaluate((d) => { store("stats", { ...stats(), partidas: 9, recorde: 950 }); store("diario", { ...diarios(), [d - 1]: { acertos: 610 } }); }, hoje);
  await B.waitForFunction((d) => { const l = JSON.parse(localStorage.getItem("__fakedb")).gamezi_progresso.find((x) => x.jogo === "contazi"); return l.stats.recorde === 950 && l.diario[d - 1]; }, hoje, { timeout: 6000 });
  await levarBanco(B, A);
  await A.evaluate((d) => { store("diario", { ...diarios(), [d - 2]: { acertos: 420 } }); }, hoje);
  await A.waitForFunction((d) => JSON.parse(localStorage.getItem("__fakedb")).gamezi_progresso.find((x) => x.jogo === "contazi").diario[d - 2], hoje, { timeout: 6000 });
  const junto = await conta(A, "contazi");
  assert.deepEqual([hoje, hoje - 1, hoje - 2].map((d) => junto.diario[d].acertos), [pontos, 610, 420], "os três dias na conta");
  assert.equal(junto.stats.recorde, 950);
  await A.goto(base + "contazi/index.html");
  await A.waitForFunction(() => stats().recorde === 950 && Object.keys(diarios()).length === 3);
  step("os dois aparelhos jogam e nada se perde");

  // Sem novidade, não baixa nem manda de novo.
  const versao = (await conta(A, "contazi")).updated_at;
  await A.goto(base + "contazi/index.html");
  await A.waitForTimeout(600);
  assert.equal((await conta(A, "contazi")).updated_at, versao);
  step("sem novidade, nada é mandado de novo");

  // Os outros jogos também mandam (cada um com o próprio store).
  for (const [jogo, p] of [["datazi", "dz"], ["maisoumenozi", "mm"], ["cravazi", "cz"], ["tamanhozi", "tm"], ["emojizi", "ej"], ["memorizi", "mz"], ["fotozi", "fz"], ["censurazi", "cs"], ["corzi", "cr"], ["gamezi", "gd"]]) {
    await A.goto(base + (jogo === "gamezi" ? "dia" : jogo) + "/index.html"); // o Gamezi do dia fica na pasta dia/
    await A.evaluate(() => store("stats", { partidas: 3 }));
    await A.waitForFunction((j) => JSON.parse(localStorage.getItem("__fakedb")).gamezi_progresso.some((x) => x.jogo === j && x.stats.partidas === 3), jogo, { timeout: 6000 });
    assert.equal((await guardado(A, p + ":stats")).partidas, 3);
  }
  step("os outros 9 jogos e o Gamezi do dia também salvam na conta");

  // schema.sql antigo (sem a tabela): sem erro, e o progresso fica neste aparelho.
  const C = await aparelho("banco antigo", () => {
    const criar = window.supabase.createClient;
    window.supabase.createClient = (...a) => {
      const c = criar(...a), from = c.from, rpc = c.rpc;
      const erro = { data: null, error: { code: "PGRST205", message: "Could not find the table" } };
      c.from = (t) => (t === "gamezi_progresso" ? { select: () => ({ eq: () => Promise.resolve(erro) }) } : from.call(c, t));
      c.rpc = (n, x) => (n === "gamezi_salvar_progresso" ? Promise.resolve(erro) : rpc.call(c, n, x));
      return c;
    };
  });
  await C.evaluate(async () => { await window.supabase.createClient().auth.signUp({ email: "bia@exemplo.com", password: "segredo123" }); });
  await C.goto(base + "contazi/index.html");
  await C.evaluate(() => store("stats", { partidas: 5, recorde: 300 }));
  await C.waitForTimeout(1900);
  assert.equal((await guardado(C, "ct:stats")).recorde, 300);
  await C.goto(base + "index.html");
  await C.goto(base + "conta.html");
  await C.waitForSelector("#logged:not([hidden])");
  step("sem a tabela no banco, tudo continua funcionando neste aparelho");

  assert.deepEqual(errors, []);
  await browser.close();
  server.close();
  console.log("Progresso na conta: tudo certo");
})().catch((e) => { console.error(e); process.exit(1); });
