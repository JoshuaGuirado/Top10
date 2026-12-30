// Teste de ponta a ponta do que é igual nos jogos do kit e no online de todos: a próxima rodada que vem sozinha depois
// do acerto, o combo, a dificuldade com o próprio recorde, o link de desafiar um amigo (as mesmas perguntas em outro
// aparelho) e as reações na sala dos 12 jogos. Rode com: npm run test:online
// PARTE=kit ou PARTE=reacoes roda só uma metade.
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

const CERTA = {
  emojizi: "(r) => r.id",
  contazi: "(r) => r.resposta",
  memorizi: "(r) => r.seq",
  corzi: "(r) => r.resposta",
  censurazi: "(r) => ({ g: csCarta(r.id).txt.pt[0], n: 0 })",
  fotozi: "(r) => ({ id: r.ids[0], g: fzFoto(r.ids[0]).nome[0], n: 0 })",
};
const RAPIDOS = ["contazi", "emojizi", "memorizi", "corzi"]; // a próxima vem sozinha

(async () => {
  await new Promise((r) => server.listen(0, r));
  const site = `http://localhost:${server.address().port}`;
  const browser = await playwright.chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {});
  const errors = [];
  const step = (name) => console.log("ok -", name);
  const aparelho = async (nome) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", locale: "pt-BR" });
    await ctx.addInitScript(fs.readFileSync(path.join(__dirname, "supabase-falso.js"), "utf8"));
    await ctx.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: (x) => { window.__copiado = x; return Promise.resolve(); } } }));
    await ctx.route("**/js/config.js", (r) => r.fulfill({ contentType: "application/javascript", body: 'const SUPABASE_URL = "https://falso.supabase.co"; const SUPABASE_ANON_KEY = "x";' }));
    await ctx.route(/fonts\.|_vercel|jsdelivr|wikimedia/, (r) => r.abort());
    await ctx.route("https://pt.wikipedia.org/**", (r) => {
      const titulos = new URL(r.request().url()).searchParams.get("titles").split("|");
      const pages = Object.fromEntries(titulos.map((t, i) => [i + 1, { title: t, thumbnail: { source: `${site}/brand/patozi-og.png` }, pageimage: `Foto_${i}.jpg` }]));
      r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ query: { pages } }) });
    });
    const nova = async () => {
      const p = await ctx.newPage();
      p.on("pageerror", (e) => errors.push(nome + ": " + e.message));
      p.on("dialog", (d) => d.accept());
      return p;
    };
    return { ctx, nova };
  };
  const seguir = (p) => p.evaluate(() => document.getElementById("game-next").click());
  const acertar = (p, jogo) => p.evaluate(`responderAgora((${CERTA[jogo]})(rodadaDaVez()))`);
  const errar = (p) => p.evaluate(() => responderAgora(null));
  const escolher = async (p, dado, id) => {
    if (await p.isHidden(`#free-temas [data-${dado}="${id}"]`)) await p.click("#free-temas [data-mudar-tema]");
    await p.click(`#free-temas [data-${dado}="${id}"]`);
  };

  const kit = async (jogo) => {
    const { ctx, nova } = await aparelho(jogo);
    const p = await nova();
    await p.goto(`${site}/${jogo}/index.html`);
    await p.evaluate(() => localStorage.setItem(GZ.prefixo + ":nick", '"Ana <b>"'));

    // ── Dificuldade: fechado mostra só o tema e a dificuldade; cada uma tem o seu recorde ──
    assert.equal(await p.locator("#free-temas .chip:visible").count(), 3, "tema, dificuldade e Mudar");
    assert.equal(await p.getAttribute('#free-temas [data-dif="medio"]', "aria-checked"), "true", "começa no médio");
    await escolher(p, "dif", "dificil");
    assert.equal(await p.locator("#free-temas .chip:visible").count(), 3, "fecha depois de escolher");
    await p.click("#free-btn");
    assert.equal(await p.evaluate(() => difDaPartida), "dificil");

    // ── A próxima vem sozinha quando acerta; nos outros jogos espera o toque ──
    await acertar(p, jogo);
    assert.match(await p.textContent("#verdict"), /Certo! \+\d+$/, "o primeiro acerto vale ×1");
    if (RAPIDOS.includes(jogo)) {
      assert.equal(await p.isVisible("#game-next"), true);
      await p.waitForFunction(() => partida.n === 1 && !partida.respostas[1], null, { timeout: 5000 });
    } else {
      await p.waitForTimeout(1400);
      assert.equal(await p.evaluate(() => partida.n), 0, "aqui dá para ver a resposta com calma");
      await seguir(p);
    }
    // ── Combo: do 4º acerto seguido em diante, ×2 ──
    for (let i = 1; i < 3; i++) { await acertar(p, jogo); await seguir(p); }
    assert.equal(await p.textContent("#game-combo"), "×2");
    assert.equal(await p.isVisible("#game-combo"), true);
    await acertar(p, jogo);
    assert.match(await p.textContent("#verdict"), /Certo! \+\d+ \(×2\)/);
    assert.ok(await p.evaluate(() => partida.respostas[3].pontos) >= 100, "o dobro dos pontos");
    await seguir(p);
    // Errou: fica parado para ver a resposta, e o combo acaba.
    await errar(p);
    await p.waitForTimeout(1300);
    assert.equal(await p.evaluate(() => partida.n), 4, "no erro espera o toque");
    assert.equal(await p.isHidden("#game-combo"), true);
    await seguir(p);
    await errar(p); await seguir(p); await errar(p);
    const pontos = await p.evaluate(() => partida.pontos), rodadas = await p.evaluate(() => JSON.stringify(partida.rodadas));
    await seguir(p);
    await p.waitForSelector("#screen-results:not([hidden])");
    assert.match(await p.textContent("#res-sub"), /Novo recorde!/);
    const st = await p.evaluate(() => stats());
    assert.equal(st.recordeDificil, pontos);
    assert.equal(st.recorde, 0, "o recorde do médio não muda");
    step(`${jogo}: difícil com recorde próprio, combo e ritmo`);

    // ── Desafiar um amigo: o link abre em outro aparelho com as mesmas perguntas ──
    await p.click("#res-desafiar");
    await p.waitForFunction(() => window.__copiado);
    const texto = await p.evaluate(() => window.__copiado);
    assert.match(texto, new RegExp(`Fiz ${pontos.toLocaleString("pt-BR").replace(".", "\\.")} pontos`));
    const url = texto.match(/https?:\S+$/)[0];
    const amigo = await aparelho(jogo + " (amigo)");
    const q = await amigo.nova();
    await q.goto(url);
    await q.waitForSelector("#duelo-dialog[open]");
    assert.equal(await q.textContent("#duelo-titulo"), "Ana <b> te desafiou!", "o nome é texto, nunca HTML");
    assert.equal(new URL(q.url()).search, "", "o link sai do endereço");
    await q.click("#duelo-sim");
    assert.match(await q.textContent("#game-title"), /Vença/);
    for (let i = 0; i < 4; i++) { await acertar(q, jogo); await seguir(q); }
    for (let i = 0; i < 2; i++) { await errar(q); await seguir(q); }
    await errar(q);
    assert.equal(await q.evaluate(() => JSON.stringify(partida.rodadas)), rodadas, "as mesmas perguntas, na mesma ordem");
    await q.evaluate(() => { partida.pontos = duelo.pontos + 1; });
    await seguir(q);
    await q.waitForSelector("#screen-results:not([hidden])");
    assert.match(await q.textContent("#res-sub"), /^Você venceu! Ana <b> fez/);
    assert.equal(await q.textContent("#res-desafiar"), "Devolver o desafio");
    assert.equal((await q.evaluate(() => stats())).recordeDificil, undefined, "desafio não vale recorde");
    await q.click("#res-again");
    assert.equal(await q.evaluate(() => duelo), null, "jogar de novo é uma partida nova");
    // Link estragado não atrapalha: abre o início.
    await q.goto(`${site}/${jogo}/index.html?desafio=abc.nada.x.1`);
    assert.equal(await q.evaluate(() => document.body.dataset.screen), "home");
    assert.equal(await q.locator("#duelo-dialog[open]").count(), 0);
    step(`${jogo}: link de desafio com as mesmas perguntas`);

    // ── O fácil também joga até o fim ──
    await p.click("#res-home");
    await escolher(p, "dif", "facil");
    await p.click("#free-btn");
    for (let i = 0; i < 3; i++) { await acertar(p, jogo); await seguir(p); }
    assert.equal(await p.evaluate(() => partida.acertos), 3);
    // No desafio do dia não tem combo: o máximo continua 1.000.
    await p.click("#game-quit");
    await p.click("#daily-btn");
    for (let i = 0; i < 4; i++) { await acertar(p, jogo); await seguir(p); }
    assert.ok(await p.evaluate(() => partida.pontos <= 400 && partida.respostas.every((r) => !r.vezes)), "desafio do dia sem combo");
    await ctx.close();
    await amigo.ctx.close();
  };

  const reacoes = async (jogo) => {
    const { ctx, nova } = await aparelho(jogo);
    const A = await nova();
    await A.goto(`${site}/${jogo}/index.html`);
    await A.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close()));
    await A.click("#online-btn");
    assert.equal(await A.locator(".gz-reagir:visible").count(), 0, "fora da sala não tem o botão");
    await A.fill("#online-nick", "Lara");
    await A.click("#create-room-btn");
    await A.waitForSelector("#screen-lobby:not([hidden])");
    const code = (await A.textContent("#room-code")).trim();
    await A.evaluate(() => Object.keys(localStorage).filter((k) => /(:sala|:nick|:room)$|^tt:players$/.test(k)).forEach((k) => localStorage.removeItem(k)));
    const B = await nova();
    await B.goto(`${site}/${jogo}/index.html?sala=${code}`);
    await B.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close()));
    if (await B.isHidden("#screen-lobby")) {
      await B.fill("#online-nick", "Beto");
      await B.fill("#join-code", code);
      await B.press("#join-code", "Enter");
    }
    await B.waitForSelector("#screen-lobby:not([hidden])");
    await A.waitForFunction(() => /Beto/.test(document.getElementById("lobby-players").textContent));
    await B.click(".gz-reagir-btn");
    const caixa = await B.locator(".gz-reagir-lista").boundingBox();
    assert.ok(caixa.x >= 0 && caixa.x + caixa.width <= 390, jogo + ": a lista cabe na tela");
    await B.click('[data-reacao="0"]');
    await A.waitForSelector(".gz-reacao");
    assert.equal(await A.textContent(".gz-reacao"), "😂Beto", jogo + ": chega com o nome de quem mandou");
    assert.equal(await B.locator(".gz-reacao").count(), 1, "quem mandou também vê");
    await B.click('[data-reacao="1"]'); // cedo demais: não repete
    assert.ok(await B.locator(".gz-reacao").count() <= 2);
    // Quem não está na sala não aparece.
    const n = await A.locator(".gz-reacao").count();
    await B.evaluate(() => gameziReacoesCanal.canal.send({ type: "broadcast", event: "reacao", payload: { uid: "intruso", i: 0 } }));
    await A.waitForTimeout(150);
    assert.ok(await A.locator(".gz-reacao").count() <= n);
    await B.keyboard.press("Escape");
    assert.equal(await B.isHidden(".gz-reagir-lista"), true);
    await B.click("#leave-room, #lobby-leave");
    await B.waitForFunction(() => document.body.dataset.screen !== "lobby");
    assert.equal(await B.locator(".gz-reagir:visible").count(), 0, "saiu da sala, some");
    step(`${jogo}: reações na sala`);
    await ctx.close();
  };

  const parte = process.env.PARTE;
  if (parte !== "reacoes") await Promise.all(["contazi", "emojizi", "memorizi"].map(kit));
  if (parte !== "reacoes") await Promise.all(["corzi", "censurazi", "fotozi"].map(kit));
  const TODOS = ["topzi", "patozi", "datazi", "maisoumenozi", "cravazi", "tamanhozi", "emojizi", "contazi", "memorizi", "fotozi", "censurazi", "corzi"];
  if (parte !== "kit") for (let i = 0; i < 12; i += 4) await Promise.all(TODOS.slice(i, i + 4).map(reacoes));

  assert.deepEqual(errors, []);
  console.log("\nGameplay: tudo certo");
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
