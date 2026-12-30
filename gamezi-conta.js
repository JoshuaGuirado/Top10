// Conta do Gamezi: uma conta só para a plataforma e todos os jogos (um único projeto do Supabase).
// Entrar, criar conta, trocar senha e sair ficam em conta.html, na raiz. O portal e os jogos só leem
// a sessão que o Supabase guarda neste navegador e, para entrar ou mexer na conta, mandam a pessoa
// para conta.html com ?volta=<pasta do jogo>, que a traz de volta para o jogo depois do login.

var GAMEZI_JOGOS = ["topzi", "patozi", "datazi", "maisoumenozi", "cravazi", "tamanhozi", "emojizi", "contazi", "memorizi", "fotozi", "censurazi", "corzi"];

// Sessão salva pelo Supabase neste navegador: { email, anon } ou null. Não precisa carregar a biblioteca.
function gameziSessao() {
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (!/^sb-.+-auth-token$/.test(k)) continue;
      var s = JSON.parse(localStorage.getItem(k));
      var u = s && s.user;
      if (u) return { email: u.email || null, anon: !!u.is_anonymous || !u.email };
    }
  } catch (e) { /* sem armazenamento */ }
  return null;
}

// Tem conta conectada (e-mail e senha), não só o login anônimo usado para jogar online.
function gameziLogado() {
  var s = gameziSessao();
  return !!(s && !s.anon);
}

// Endereço da página da conta. raiz: caminho até a raiz do site ("" no portal, "../" nos jogos).
function gameziContaUrl(raiz, volta) {
  return raiz + "conta.html" + (GAMEZI_JOGOS.indexOf(volta) >= 0 ? "?volta=" + volta : "");
}

// Chegou num jogo por um link do e-mail (nova senha, confirmação): quem cuida disso é a conta.html.
function gameziRetornoDoLogin(raiz) {
  if (!/access_token|error_description|type=recovery/.test(location.hash)) return false;
  location.replace(raiz + "conta.html" + location.hash);
  return true;
}

// ═════════════════════════════ nível e conquistas ═════════════════════════════
// Contam o que a pessoa joga em todos os jogos do Gamezi. Vêm do que cada jogo guarda neste aparelho
// (e que a conta leva para outros aparelhos): tt:* (Topzi), pz:* (Patozi), dz:* (Datazi), mm:* (Maiorzi), cz:* (Cravazi), tm:* (Tamanhozi), ej:* (Emojizi), ct:* (Contazi), mz:* (Memorizi).
// Algumas conquistas liberam itens do guarda-roupa do pato (ver GAMEZI_CONQUISTAS[].item e o Patozi).

function gameziLer(chave) {
  try { return JSON.parse(localStorage.getItem(chave)); } catch (e) { return null; }
}

// Dados de cada jogo neste aparelho, no formato que gameziProgresso espera.
function gameziDadosLocais() {
  return {
    topzi: { stats: gameziLer("tt:stats") || {}, diaria: gameziLer("tt:diaria") || {} },
    patozi: { stats: gameziLer("pz:stats") || {}, diario: gameziLer("pz:diario") || {} },
    datazi: { stats: gameziLer("dz:stats") || {}, diario: gameziLer("dz:diario") || {} },
    maisoumenozi: { stats: gameziLer("mm:stats") || {}, diario: gameziLer("mm:diario") || {} },
    tamanhozi: { stats: gameziLer("tm:stats") || {}, diario: gameziLer("tm:diario") || {} },
    cravazi: { stats: gameziLer("cz:stats") || {}, diario: gameziLer("cz:diario") || {} },
    emojizi: { stats: gameziLer("ej:stats") || {}, diario: gameziLer("ej:diario") || {} },
    contazi: { stats: gameziLer("ct:stats") || {}, diario: gameziLer("ct:diario") || {} },
    memorizi: { stats: gameziLer("mz:stats") || {}, diario: gameziLer("mz:diario") || {} },
    fotozi: { stats: gameziLer("fz:stats") || {}, diario: gameziLer("fz:diario") || {} },
    censurazi: { stats: gameziLer("cs:stats") || {}, diario: gameziLer("cs:diario") || {} },
    corzi: { stats: gameziLer("cr:stats") || {}, diario: gameziLer("cr:diario") || {} },
    gamezi: { diario: gameziLer("gd:diario") || {} }, // o Gamezi do dia (pasta dia/)
  };
}

// Dia 1 do desafio do dia de cada jogo (a mesma conta de cada jogo: a data do aparelho, contada em UTC).
var GAMEZI_INICIO = {
  topzi: Date.UTC(2026, 9, 1), patozi: Date.UTC(2026, 9, 8), datazi: Date.UTC(2026, 9, 8), maisoumenozi: Date.UTC(2026, 9, 9),
  cravazi: Date.UTC(2026, 9, 9), tamanhozi: Date.UTC(2026, 9, 13), emojizi: Date.UTC(2026, 9, 23), contazi: Date.UTC(2026, 9, 23),
  memorizi: Date.UTC(2026, 9, 23), fotozi: Date.UTC(2026, 9, 26), censurazi: Date.UTC(2026, 9, 26), corzi: Date.UTC(2026, 9, 26),
  gamezi: Date.UTC(2026, 11, 30), // o Gamezi do dia (pasta dia/): uma rodada de cada jogo
};

// Métrica de uso (eventos do Vercel Web Analytics; o painel da Vercel mostra os eventos no plano Pro). Nunca leva
// nome, e-mail nem nada da pessoa: só o jogo e o que aconteceu. Sem a Vercel (arquivo aberto direto), não faz nada.
function gameziEvento(nome, dados) {
  if (typeof GAMEZI_CIRCUITO !== "undefined" && GAMEZI_CIRCUITO) return;
  try { if (typeof window !== "undefined" && typeof window.va === "function") window.va("event", { name: nome, data: dados || {} }); } catch (e) { /* métrica nunca atrapalha o jogo */ }
}

function gameziHojeUTC(quando) {
  var d = quando || new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

// Número do desafio do dia de um jogo hoje (ou na data dada).
function gameziDiaDe(jogo, quando) {
  return Math.floor((gameziHojeUTC(quando) - GAMEZI_INICIO[jogo]) / 864e5) + 1;
}

// Números dos desafios do dia que cada jogo terminou neste aparelho: { topzi: [24, 25], …, gamezi: [1] (o Gamezi do dia) }.
function gameziDesafiosFeitos(d) {
  d = d || gameziDadosLocais();
  var out = {};
  GAMEZI_JOGOS.concat("gamezi").forEach(function (j) {
    var reg = (j === "topzi" ? d.topzi && d.topzi.diaria : d[j] && d[j].diario) || {};
    out[j] = Object.keys(reg).filter(function (k) {
      return j !== "patozi" || (reg[k] && reg[k].pontos && reg[k].pontos.length >= 5); // o Pato do dia só conta inteiro
    }).map(Number);
  });
  return out;
}

// ───────────── sequência (dias seguidos) ─────────────
// A regra é uma só, no portal e em todos os jogos: dia jogado no próprio dia conta sempre; dia jogado atrasado recupera a
// sequência, mas só 1 por semana (segunda a domingo, como nas ligas, pela data em que foi jogado). Cada resultado do dia
// guarda em `em` quando foi jogado (gameziMarcarDia). Resultado sem `em` é de antes da regra e conta como no dia.
// Os dias aqui são "dias desde 1970" na data do aparelho.

function gameziSemana(dia) {
  return Math.floor((dia + 3) / 7); // 1º/1/1970 foi quinta; a semana vira na segunda
}

// Anota no resultado o dia em que a partida COMEÇOU (tempo de jogo e 10 minutos de folga: quem vira a meia-noite não perde).
function gameziMarcarDia(reg, agora) {
  var fim = agora ? agora.getTime() : Date.now();
  if (reg.em === undefined) reg.em = gameziHojeUTC(new Date(fim - (reg.ms || 0) - 6e5)) / 864e5;
  return reg;
}

// Semana em que o dia foi recuperado, ou null se foi jogado no próprio dia.
function gameziSemanaDoAtraso(reg, dia) {
  return reg && typeof reg.em === "number" && reg.em > dia ? gameziSemana(reg.em) : null;
}

// Põe um resultado em dias ({ dia: true (em dia) ou [semanas em que foi recuperado] }).
function gameziPorDia(dias, dia, reg) {
  var semana = gameziSemanaDoAtraso(reg, dia);
  if (semana === null) dias[dia] = true;
  else if (dias[dia] !== true) dias[dia] = (dias[dia] || []).concat(semana);
}

// Conta para trás a partir de hoje (ou de ontem, se ainda não jogou hoje).
// { dias, recuperados: [dia…], semanas: { semana: true }, limite: dia que ficou de fora porque a semana já tinha usado a
//   recuperação (ou null), falta: primeiro dia sem jogar (ou null) }
function gameziContarDias(dias, hoje) {
  var r = { dias: 0, recuperados: [], semanas: {}, limite: null, falta: null };
  for (var k = dias[hoje] ? hoje : hoje - 1; ; k--) {
    if (!dias[k]) { r.falta = k; return r; }
    if (dias[k] !== true) {
      var livre = dias[k].filter(function (s) { return !r.semanas[s]; })[0];
      if (livre === undefined) { r.limite = k; return r; }
      r.semanas[livre] = true;
      r.recuperados.push(k);
    }
    r.dias++;
  }
}

// Todos os desafios do dia de todos os jogos, por dia.
function gameziDiasJogados(d) {
  d = d || gameziDadosLocais();
  var feitos = gameziDesafiosFeitos(d), dias = {};
  Object.keys(feitos).forEach(function (j) {
    var reg = j === "topzi" ? d.topzi.diaria : (d[j] || {}).diario;
    feitos[j].forEach(function (n) { gameziPorDia(dias, GAMEZI_INICIO[j] / 864e5 + n - 1, reg[n]); });
  });
  return dias;
}

// Sequência do Gamezi: dias seguidos, até hoje (ou até ontem, se ainda não jogou hoje), com pelo menos um desafio do
// dia de qualquer jogo. { dias, jogouHoje, hoje: quantos jogos já fez hoje }
function gameziSequenciaAtual(d, quando) {
  var dias = gameziDiasJogados(d), hoje = gameziHojeUTC(quando) / 864e5, feitos = gameziDesafiosFeitos(d), deHoje = 0;
  GAMEZI_JOGOS.forEach(function (j) { if (feitos[j].indexOf(gameziDiaDe(j, quando)) >= 0) deHoje++; });
  return { dias: gameziContarDias(dias, hoje).dias, jogouHoje: !!dias[hoje], hoje: deHoje };
}

// Dá para salvar a sequência jogando um dia que faltou? Só um dos últimos 7 dias, com a recuperação da semana livre e pelo
// menos 2 dias seguidos antes dele. { dia: número da Lista do dia do Topzi, data, dias: como a sequência fica } ou null.
function gameziRecuperavel(d, quando) {
  var dias = gameziDiasJogados(d), hoje = gameziHojeUTC(quando) / 864e5, agora = gameziContarDias(dias, hoje), falta = agora.falta;
  if (falta === null || falta < hoje - 7 || agora.semanas[gameziSemana(hoje)]) return null;
  dias[falta] = [gameziSemana(hoje)];
  var depois = gameziContarDias(dias, hoje).dias;
  if (depois < agora.dias + 3) return null;
  return { dia: falta - GAMEZI_INICIO.topzi / 864e5 + 1, data: new Date(falta * 864e5), dias: depois };
}

// Sequência de um jogo só. regs: { número do dia: resultado }; hojeNum: o número do dia de hoje nesse jogo.
function gameziSequenciaDoJogo(regs, hojeNum) {
  var hoje = gameziHojeUTC() / 864e5, dias = {};
  Object.keys(regs).forEach(function (n) { gameziPorDia(dias, hoje - hojeNum + Number(n), regs[n]); });
  return gameziContarDias(dias, hoje);
}

// Maior sequência numa lista de números de dia. Com regs (os resultados) e inicio (dia 1 do jogo, em dias desde 1970),
// vale a regra de 1 recuperado por semana.
function gameziSequencia(dias, regs, inicio) {
  var ord = dias.map(Number).filter(function (n) { return n >= 1; }).sort(function (a, b) { return a - b; });
  var melhor = 0, desde = 0, usadas = {}; // usadas: { semana: posição do último recuperado nela }
  for (var i = 0; i < ord.length; i++) {
    if (i && ord[i - 1] !== ord[i] - 1) desde = i;
    var semana = regs ? gameziSemanaDoAtraso(regs[ord[i]], inicio + ord[i] - 1) : null;
    if (semana !== null) {
      if (usadas[semana] >= desde) desde = usadas[semana] + 1;
      usadas[semana] = i;
    }
    melhor = Math.max(melhor, i - desde + 1);
  }
  return melhor;
}

var GAMEZI_AVISO_ATRASO = {
  sim: ["🔥 Dia recuperado! Sequência: {n} dias. Dá para recuperar 1 dia por semana.", "🔥 Day recovered! Streak: {n} days. You can recover 1 day per week.", "🔥 ¡Día recuperado! Racha: {n} días. Puedes recuperar 1 día por semana."],
  nao: ["Este dia não entrou na sequência 🔥: só dá para recuperar 1 por semana.", "This day didn't count for your streak 🔥: you can only recover 1 per week.", "Este día no entró en la racha 🔥: solo se puede recuperar 1 por semana."],
};

// Terminou um desafio de um dia que já passou: diz se ele recuperou a sequência (do Gamezi ou do próprio jogo).
// Chamar depois de guardar o resultado. Devolve "sim", "nao" ou null (não mexeu com a sequência: não diz nada).
function gameziAvisarAtraso(regs, num, hojeNum, l) {
  if (num >= hojeNum) return null;
  var hoje = gameziHojeUTC() / 864e5, dia = hoje - hojeNum + num;
  var contas = [gameziContarDias(gameziDiasJogados(), hoje), gameziSequenciaDoJogo(regs, hojeNum)];
  var boa = contas.filter(function (c) { return c.dias > 1 && c.recuperados.indexOf(dia) >= 0; })[0];
  var qual = boa ? "sim" : contas.some(function (c) { return c.limite === dia; }) ? "nao" : null;
  if (!qual || typeof document === "undefined") return qual;
  var i = Math.max(0, ["pt", "en", "es"].indexOf(l)), el = document.createElement("p");
  el.className = "gz-aviso";
  el.setAttribute("role", "status");
  el.style.cssText = "position:fixed;z-index:60;left:50%;bottom:18px;transform:translateX(-50%);margin:0;box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px);padding:12px 18px;border-radius:14px;background:var(--fg,#141414);color:var(--bg,#fff);font-weight:700;font-size:.92rem;line-height:1.35;text-align:center;pointer-events:none;box-shadow:0 6px 24px rgba(0,0,0,.3)";
  el.textContent = GAMEZI_AVISO_ATRASO[qual][i].replace("{n}", boa ? boa.dias : "");
  document.body.appendChild(el);
  setTimeout(function () { el.remove(); }, 7000);
  return qual;
}

var GAMEZI_CONQUISTAS = [
  { id: "primeira", nome: ["Primeira partida", "First game", "Primera partida"], como: ["Jogue uma partida de qualquer jogo", "Play a game of anything", "Juega una partida de cualquier juego"], ok: function (p) { return p.partidas >= 1; } },
  { id: "dez", nome: ["10 partidas", "10 games", "10 partidas"], como: ["Jogue 10 partidas", "Play 10 games", "Juega 10 partidas"], ok: function (p) { return p.partidas >= 10; }, item: "rosto:estrela" },
  { id: "cem", nome: ["100 partidas", "100 games", "100 partidas"], como: ["Jogue 100 partidas", "Play 100 games", "Juega 100 partidas"], ok: function (p) { return p.partidas >= 100; } },
  { id: "dias3", nome: ["3 dias seguidos", "3-day streak", "3 días seguidos"], como: ["Faça o desafio do dia 3 dias seguidos", "Play the daily challenge 3 days in a row", "Haz el desafío del día 3 días seguidos"], ok: function (p) { return p.sequencia >= 3; }, item: "chapeu:aureola" },
  { id: "dias7", nome: ["7 dias seguidos", "7-day streak", "7 días seguidos"], como: ["Faça o desafio do dia 7 dias seguidos", "Play the daily challenge 7 days in a row", "Haz el desafío del día 7 días seguidos"], ok: function (p) { return p.sequencia >= 7; }, item: "asa:foguete" },
  { id: "completa", nome: ["Lista completa", "Full list", "Lista completa"], como: ["Ache todos os itens de uma lista no Topzi", "Find every item on a Topzi list", "Encuentra todos los ítems de una lista en Topzi"], ok: function (p) { return p.listaCompleta >= 1; } },
  { id: "venceu", nome: ["Venceu a lista", "Beat the list", "Le ganaste a la lista"], como: ["Vença a lista no Topzi (contra a lista ou lista do dia)", "Beat the list in Topzi (vs. the list or daily list)", "Gánale a la lista en Topzi (contra la lista o lista del día)"], ok: function (p) { return p.venceuLista >= 1; }, item: "asa:medalha" },
  { id: "escapou", nome: ["Escapou 10 vezes", "Escaped 10 times", "Te salvaste 10 veces"], como: ["Não seja o pato em 10 partidas do Patozi", "Don't be the duck in 10 Patozi games", "No seas el pato en 10 partidas de Patozi"], ok: function (p) { return p.escapou >= 10; }, item: "roupa:dourada" },
  { id: "nempato", nome: ["Nem a pato certeiro", "Spot-on call", "Ni de pato certero"], como: ["Acerte 5 \"Nem a pato!\" no Patozi", "Make 5 correct \"No way!\" calls in Patozi", "Acierta 5 \"¡Ni de pato!\" en Patozi"], ok: function (p) { return p.duvidasCertas >= 5; } },
  { id: "dois", nome: ["Explorador", "Explorer", "Explorador"], como: ["Jogue pelo menos dois jogos do Gamezi", "Play at least two Gamezi games", "Juega al menos dos juegos de Gamezi"], ok: function (p) { return p.jogos >= 2; } },
  { id: "nivel5", nome: ["Nível 5", "Level 5", "Nivel 5"], como: ["Chegue ao nível 5", "Reach level 5", "Llega al nivel 5"], ok: function (p) { return p.nivel >= 5; }, item: "chapeu:mago" },
  { id: "nivel10", nome: ["Nível 10", "Level 10", "Nivel 10"], como: ["Chegue ao nível 10", "Reach level 10", "Llega al nivel 10"], ok: function (p) { return p.nivel >= 10; } },
];

// XP: 10 por partida, 15 por desafio do dia (e pelo Gamezi do dia), 1 por acerto no Topzi e 5 por vez que escapou no Patozi.
// Nível n começa em 50·n·(n−1) XP (nível 2 com 100, 3 com 300, 4 com 600…).
function gameziProgresso(d) {
  d = d || gameziDadosLocais();
  var tz = (d.topzi && d.topzi.stats) || {}, pz = (d.patozi && d.patozi.stats) || {}, dz = (d.datazi && d.datazi.stats) || {}, mm = (d.maisoumenozi && d.maisoumenozi.stats) || {};
  var cz = (d.cravazi && d.cravazi.stats) || {}, tm = (d.tamanhozi && d.tamanhozi.stats) || {};
  var diasTopzi = Object.keys((d.topzi && d.topzi.diaria) || {});
  var diasPatozi = Object.keys((d.patozi && d.patozi.diario) || {}).filter(function (k) {
    var r = d.patozi.diario[k];
    return r && r.pontos && r.pontos.length >= 5;
  });
  var diasDatazi = Object.keys((d.datazi && d.datazi.diario) || {});
  var diasMais = Object.keys((d.maisoumenozi && d.maisoumenozi.diario) || {});
  var diasCravazi = Object.keys((d.cravazi && d.cravazi.diario) || {});
  var diasTamanhozi = Object.keys((d.tamanhozi && d.tamanhozi.diario) || {});
  // Os jogos do kit (Emojizi, Contazi, Memorizi, Fotozi, Censurazi, Corzi) contam do mesmo jeito: partidas em stats e dias em diario.
  var novos = ["emojizi", "contazi", "memorizi", "fotozi", "censurazi", "corzi"].map(function (j) {
    var st = (d[j] && d[j].stats) || {};
    return { partidas: st.partidas || 0, dias: Object.keys((d[j] && d[j].diario) || {}), reg: d[j] && d[j].diario, inicio: GAMEZI_INICIO[j] / 864e5 };
  });
  var diasGamezi = Object.keys((d.gamezi && d.gamezi.diario) || {}); // o Gamezi do dia vale como um desafio do dia
  var p = {
    partidas: (tz.games || 0) + (pz.partidas || 0) + (dz.partidas || 0) + (mm.partidas || 0) + (cz.partidas || 0) + (tm.partidas || 0) + novos.reduce(function (n, j) { return n + j.partidas; }, 0),
    desafios: diasGamezi.length + diasTopzi.length + diasPatozi.length + diasDatazi.length + diasMais.length + diasCravazi.length + diasTamanhozi.length + novos.reduce(function (n, j) { return n + j.dias.length; }, 0),
    sequencia: Math.max.apply(null, [gameziSequencia(diasGamezi, (d.gamezi || {}).diario, GAMEZI_INICIO.gamezi / 864e5), gameziSequencia(diasTopzi, (d.topzi || {}).diaria, GAMEZI_INICIO.topzi / 864e5), gameziSequencia(diasPatozi, (d.patozi || {}).diario, GAMEZI_INICIO.patozi / 864e5), gameziSequencia(diasDatazi, (d.datazi || {}).diario, GAMEZI_INICIO.datazi / 864e5), gameziSequencia(diasMais, (d.maisoumenozi || {}).diario, GAMEZI_INICIO.maisoumenozi / 864e5), gameziSequencia(diasCravazi, (d.cravazi || {}).diario, GAMEZI_INICIO.cravazi / 864e5), gameziSequencia(diasTamanhozi, (d.tamanhozi || {}).diario, GAMEZI_INICIO.tamanhozi / 864e5)].concat(novos.map(function (j) { return gameziSequencia(j.dias, j.reg, j.inicio); }))),
    listaCompleta: tz.perfect || 0,
    venceuLista: (tz.vsWins || 0) + diasTopzi.filter(function (k) { var r = d.topzi.diaria[k]; return r && r.score > r.total / 2; }).length,
    escapou: pz.escapou || 0,
    duvidasCertas: pz.duvidasCertas || 0,
    jogos: [tz.games || diasTopzi.length, pz.partidas || diasPatozi.length, dz.partidas || diasDatazi.length, mm.partidas || diasMais.length, cz.partidas || diasCravazi.length, tm.partidas || diasTamanhozi.length].concat(novos.map(function (j) { return j.partidas || j.dias.length; })).filter(Boolean).length,
  };
  p.xp = p.partidas * 10 + p.desafios * 15 + (tz.hits || 0) + (pz.escapou || 0) * 5;
  p.nivel = Math.floor((1 + Math.sqrt(1 + (8 * p.xp) / 100)) / 2);
  p.xpNivel = 50 * p.nivel * (p.nivel - 1);
  p.xpProximo = 50 * (p.nivel + 1) * p.nivel;
  p.conquistas = GAMEZI_CONQUISTAS.map(function (c) { return { id: c.id, nome: c.nome, como: c.como, item: c.item || null, feita: !!c.ok(p) }; });
  return p;
}

// Itens do guarda-roupa liberados ("chapeu:aureola" → conquista que libera).
function gameziItemLiberado(progresso, categoria, item) {
  var c = GAMEZI_CONQUISTAS.find(function (x) { return x.item === categoria + ":" + item; });
  return !c || progresso.conquistas.some(function (x) { return x.id === c.id && x.feita; });
}

function gameziConquistaDoItem(categoria, item) {
  return GAMEZI_CONQUISTAS.find(function (x) { return x.item === categoria + ":" + item; }) || null;
}
