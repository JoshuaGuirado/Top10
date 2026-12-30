// Progresso na conta do Gamezi: recorde, partidas e desafios do dia dos jogos que não têm perfil próprio (todos menos o
// Topzi e o Patozi, que salvam em topzi_perfis e patozi_perfis). Só para quem entrou com e-mail; sem conta, sem internet
// ou com o schema.sql antigo no Supabase, fica tudo só neste aparelho, como sempre foi, sem aviso nem erro.
//
// Nada se perde: o banco (gamezi_salvar_progresso) junta os dias e fica com o maior de cada número, e aqui é igual.
// Precisa de gamezi-conta.js, gamezi-ranking.js (gameziCliente) e topzi/js/config.js. Num jogo começa sozinho (o jogo é o
// data-cor do <html>); o store() do jogo chama gameziProgressoMudou. O portal e a conta.html chamam gameziTrazerProgresso.

var GAMEZI_PROGRESSO = { datazi: "dz", maisoumenozi: "mm", cravazi: "cz", tamanhozi: "tm", emojizi: "ej", contazi: "ct", memorizi: "mz", fotozi: "fz", censurazi: "cs", corzi: "cr", gamezi: "gd" };
var gameziProgressoTimer = null;

function gameziGravar(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* sem armazenamento */ }
}

// O que já se sabe da conta, para não baixar nem mandar de novo o que não mudou: { uid, jogos: { contazi: { em: a versão
// (updated_at) que este aparelho já leu, dias: os que já estão lá, stats: os últimos mandados } } }.
function gameziProgressoSabido(uid) {
  var s = gameziLer("gz:progresso");
  return s && s.uid === uid && s.jogos ? s : { uid: uid, jogos: {} };
}

// De cada número fica o maior; o resto fica como está neste aparelho.
function gameziJuntarStats(daqui, daConta) {
  var out = Object.assign({}, daConta, daqui);
  Object.keys(out).forEach(function (k) {
    if (daqui && daConta && typeof daqui[k] === "number" && typeof daConta[k] === "number") out[k] = Math.max(daqui[k], daConta[k]);
  });
  return out;
}

// Dias dos dois lugares; dia que está nos dois: vale o da conta (é o que o banco guarda).
function gameziJuntarDias(daqui, daConta) {
  return Object.assign({}, daqui, daConta);
}

// Junta neste aparelho o que veio da conta (linha: { nick, stats, diario }). Devolve se mudou alguma coisa.
function gameziReceberProgresso(jogo, linha) {
  var p = GAMEZI_PROGRESSO[jogo] + ":", mudou = false;
  function por(chave, valor) {
    if (JSON.stringify(gameziLer(p + chave)) === JSON.stringify(valor)) return;
    gameziGravar(p + chave, valor);
    mudou = true;
  }
  if (linha.stats && Object.keys(linha.stats).length) por("stats", gameziJuntarStats(gameziLer(p + "stats") || {}, linha.stats));
  if (linha.diario && Object.keys(linha.diario).length) por("diario", gameziJuntarDias(gameziLer(p + "diario") || {}, linha.diario));
  if (linha.nick && !gameziLer(p + "nick")) por("nick", linha.nick);
  return mudou;
}

// Manda para a conta o que ela ainda não tem deste jogo.
function gameziMandarProgresso(sb, uid, jogo) {
  var p = GAMEZI_PROGRESSO[jogo] + ":", sei = gameziProgressoSabido(uid).jogos[jogo] || { em: null, dias: [], stats: "" };
  var stats = gameziLer(p + "stats") || {}, diario = gameziLer(p + "diario") || {}, nick = gameziLer(p + "nick"), faltam = {};
  Object.keys(diario).forEach(function (d) { if (sei.dias.indexOf(Number(d)) < 0) faltam[d] = diario[d]; });
  var texto = JSON.stringify(stats);
  if (!Object.keys(faltam).length && (texto === sei.stats || texto === "{}")) return Promise.resolve();
  return sb.rpc("gamezi_salvar_progresso", { p_jogo: jogo, p_nick: typeof nick === "string" ? nick.trim().slice(0, 16) : "", p_stats: stats, p_diario: faltam }).then(function (r) {
    if (r.error) throw new Error(r.error.message || "erro");
    var tudo = gameziProgressoSabido(uid), v = r.data || {};
    // Outro aparelho salvou no meio (v.antes não é a versão que este leu): a versão fica a antiga, para ler de novo depois.
    tudo.jogos[jogo] = { em: v.antes === sei.em ? v.agora : sei.em, dias: Object.keys(diario).map(Number), stats: texto };
    gameziGravar("gz:progresso", tudo);
  });
}

// Traz da conta o que mudou nos jogos dados e manda o que só está aqui. sb: cliente do Supabase (ou Promise dele).
// Devolve a Promise de { mudou } (true: vale desenhar a tela de novo); nunca falha.
function gameziTrazerProgresso(sb, jogos) {
  var uid = null, mudou = false;
  return Promise.resolve(sb).then(function (cliente) {
    sb = cliente;
    return sb.auth.getSession();
  }).then(function (r) {
    var u = r.data && r.data.session && r.data.session.user;
    if (!u || u.is_anonymous || !u.email) return null;
    uid = u.id;
    return sb.from("gamezi_progresso").select("jogo, updated_at").eq("user_id", uid).then(function (r2) {
      if (r2.error) throw new Error(r2.error.message || "erro"); // a tabela ainda não existe no Supabase
      var versoes = {};
      (r2.data || []).forEach(function (x) { versoes[x.jogo] = x.updated_at; });
      return Promise.all(jogos.map(function (jogo) {
        var sei = gameziProgressoSabido(uid).jogos[jogo];
        var ler = versoes[jogo] && (!sei || sei.em !== versoes[jogo])
          ? sb.from("gamezi_progresso").select("jogo, nick, stats, diario, updated_at").eq("user_id", uid).eq("jogo", jogo).maybeSingle().then(function (r3) {
            if (r3.error || !r3.data) throw new Error("erro");
            if (gameziReceberProgresso(jogo, r3.data)) mudou = true;
            var tudo = gameziProgressoSabido(uid);
            tudo.jogos[jogo] = { em: r3.data.updated_at, dias: Object.keys(r3.data.diario || {}).map(Number), stats: JSON.stringify(r3.data.stats || {}) };
            gameziGravar("gz:progresso", tudo);
          })
          : Promise.resolve();
        return ler.then(function () { return gameziMandarProgresso(sb, uid, jogo); }).catch(function () { /* fica para a próxima */ });
      }));
    });
  }).then(function () { return { mudou: mudou }; }, function () { return { mudou: mudou }; });
}

// Topzi e Patozi no portal e na conta: traz os desafios do dia e as estatísticas do perfil de cada um, para o ✓, a
// sequência e o nível valerem num aparelho novo sem abrir o jogo. Quem salva continua sendo o próprio jogo.
function gameziTrazerPerfis(sb) {
  var mudou = false;
  function um(tabela, p, dias, partidas) {
    return sb.from(tabela).select("updated_at").eq("id", uid).maybeSingle().then(function (r) {
      var sei = gameziProgressoSabido(uid).jogos[tabela];
      if (r.error || !r.data || (sei && sei.em === r.data.updated_at)) return null;
      return sb.from(tabela).select("data, updated_at").eq("id", uid).maybeSingle();
    }).then(function (r) {
      if (!r || r.error || !r.data) return;
      var d = r.data.data || {}, daqui = gameziLer(p + "stats") || {};
      if (d.stats && partidas(d.stats) > partidas(daqui)) { gameziGravar(p + "stats", d.stats); mudou = true; }
      dias.forEach(function (chave) {
        var aqui = gameziLer(p + chave) || {}, junto = Object.assign({}, d[chave] || {}, aqui);
        if (Object.keys(junto).length > Object.keys(aqui).length) { gameziGravar(p + chave, junto); mudou = true; }
      });
      var tudo = gameziProgressoSabido(uid);
      tudo.jogos[tabela] = { em: r.data.updated_at, dias: [], stats: "" };
      gameziGravar("gz:progresso", tudo);
    }).catch(function () { /* fica para a próxima */ });
  }
  var uid = null;
  return Promise.resolve(sb).then(function (cliente) {
    sb = cliente;
    return sb.auth.getSession();
  }).then(function (r) {
    var u = r.data && r.data.session && r.data.session.user;
    if (!u || u.is_anonymous || !u.email) return null;
    uid = u.id;
    return Promise.all([
      um("topzi_perfis", "tt:", ["diaria", "diaria30", "diaria50"], function (s) { return s.games || 0; }),
      um("patozi_perfis", "pz:", ["diario"], function (s) { return (s.partidas || 0) + (s.diarios || 0); }),
    ]);
  }).then(function () { return { mudou: mudou }; }, function () { return { mudou: mudou }; });
}

// Tudo de uma vez (portal e conta.html).
function gameziTrazerTudo(sb) {
  return Promise.all([gameziTrazerProgresso(sb, Object.keys(GAMEZI_PROGRESSO)), gameziTrazerPerfis(sb)]).then(function (r) {
    return { mudou: r[0].mudou || r[1].mudou };
  });
}

// ───────────── dentro de um jogo ─────────────

function gameziProgressoJogo() {
  if (typeof GAMEZI_CIRCUITO !== "undefined" && GAMEZI_CIRCUITO) return null; // rodada do Gamezi do dia: nada do jogo muda
  var j = typeof document !== "undefined" && document.documentElement.dataset.cor;
  return GAMEZI_PROGRESSO[j] ? j : null;
}

function gameziProgressoAgora() {
  clearTimeout(gameziProgressoTimer);
  gameziProgressoTimer = null;
  var jogo = gameziProgressoJogo();
  if (!jogo || !gameziLogado() || !gameziRankingLigado()) return;
  gameziTrazerProgresso(gameziCliente(false), [jogo]).then(function (r) {
    if (r.mudou && document.body.dataset.screen === "home" && typeof renderHome === "function") renderHome();
  });
}

// O store() de cada jogo avisa o que gravou (chave inteira, como "ct:stats").
function gameziProgressoMudou(chave) {
  var jogo = gameziProgressoJogo();
  if (!jogo || !/:(stats|diario|nick)$/.test(chave) || !gameziLogado()) return;
  clearTimeout(gameziProgressoTimer);
  gameziProgressoTimer = setTimeout(gameziProgressoAgora, 1500);
}

if (typeof window !== "undefined" && window.addEventListener && gameziProgressoJogo()) {
  addEventListener("load", gameziProgressoAgora);
  // Fechou ou trocou de aba logo depois de jogar: manda já.
  document.addEventListener("visibilitychange", function () { if (document.hidden && gameziProgressoTimer) gameziProgressoAgora(); });
}
