// Tela da Noite de jogos. A sala, o placar, as skins, as reações e a troca de anfitrião são de ../gamezi-kit.js; as regras,
// de jogo.js. Cada rodada é a tela do próprio jogo num quadro, como no Gamezi do dia (../gamezi-circuito.js): ele joga uma
// rodada e devolve os pontos, que são a resposta da pessoa. O próximo quadro carrega escondido durante a rodada.

let ntQuadros = {}; // número da rodada → { el, chave, pronto, comecou, pontos }
let ntVez = -1; // rodada que está na tela
let ntRelogios = [];

function ntDepois(ms, f) {
  ntRelogios.push(setTimeout(f, ms));
}

function ntParar() {
  ntRelogios.forEach(clearTimeout);
  ntRelogios = [];
}

function ntFechar() {
  ntParar();
  Object.values(ntQuadros).forEach((q) => q.el.remove());
  ntQuadros = {};
  ntVez = -1;
}

function ntQuadro(n) {
  const r = partida.rodadas[n];
  if (!ntRodadaValida(r)) return null; // veio do anfitrião: só abre jogo do Gamezi
  const chave = r.jogo + r.n;
  if (ntQuadros[n] && ntQuadros[n].chave !== chave) {
    ntQuadros[n].el.remove();
    delete ntQuadros[n];
  }
  if (!ntQuadros[n]) {
    const el = document.createElement("iframe");
    el.src = `../${r.jogo}/index.html#circuito=${r.n}`;
    el.title = GD_NOMES[r.jogo];
    el.tabIndex = -1;
    ntQuadros[n] = { el, chave, pronto: false, comecou: false, pontos: null };
    $("nt-palco").appendChild(el);
  }
  return ntQuadros[n];
}

// O kit chama a cada mudança da partida (e.fase: "jogando", "enviado" ou "revelado").
function ntDesenhar(el, r, e) {
  if (!$("nt-palco")) el.innerHTML = '<div class="nt-tempo" id="nt-tempo"></div><div class="nt-palco" id="nt-palco"><div class="nt-capa" id="nt-capa" aria-live="polite"></div></div><p class="nt-fim" id="nt-fim" hidden></p><div class="nt-times" id="nt-times" hidden></div>';
  const n = partida.n, nova = ntVez !== n || !ntQuadros[n] || ntQuadros[n].chave !== r.jogo + r.n;
  if (nova) ntAbrir(n, r, e.fase);
  const q = ntQuadros[n];
  // A resposta já foi mas o estado do anfitrião ainda veio sem ela: continua "enviado" e manda de novo.
  const enviado = e.fase === "enviado" || (e.fase === "jogando" && q && q.pontos !== null);
  if (enviado && e.fase === "jogando") ntDepois(800, () => { if (partida && partida.n === n) responderAgora(q.pontos); });
  ntPlacarDosTimes(e.fase);
  document.body.dataset.fase = e.fase === "revelado" ? "revelado" : enviado ? "enviado" : "jogando";
  if (e.fase === "revelado") ntRevelar(r, q);
  else if (enviado) {
    ntParar();
    $("nt-tempo").className = "nt-tempo";
    ntCapa(`<b>${escapeHtml(t("nt.enviado"))}</b><span>${escapeHtml(t("nt.esperando"))}</span>`);
  }
}

function ntCapa(html, jogo) {
  const c = $("nt-capa");
  c.hidden = !html;
  c.dataset.cor = jogo || "";
  if (html && c.innerHTML !== html) c.innerHTML = html;
}

function ntAbrir(n, r, fase) {
  ntParar();
  Object.keys(ntQuadros).forEach((k) => {
    if (Number(k) !== n) ntQuadros[k].el.classList.remove("na-vez");
    if (Number(k) < n || Number(k) > n + 1) {
      ntQuadros[k].el.remove();
      delete ntQuadros[k];
    }
  });
  ntVez = n;
  $("nt-fim").hidden = true;
  $("nt-tempo").className = "nt-tempo";
  if (fase !== "jogando") return; // voltou para a sala no meio: espera a próxima
  if (!ntQuadro(n)) return;
  // Primeira rodada do jogo: o nome dele e o que fazer, antes de começar (quem voltou no meio não vê de novo).
  if (!r.k && Date.now() - partida.comecou < NT_ABERTURA_MS + 1500) {
    ntCapa(`${gdIcone(r.jogo)}<small>${escapeHtml(t("nt.jogoDe", { a: r.i + 1, b: r.jogos }))}</small><b>${GD_NOMES[r.jogo]}</b><span>${escapeHtml(tr(GD_PEDIDO[r.jogo]))}</span>${r.vezes === 2 ? `<em>${escapeHtml(t("nt.dobro"))}</em>` : ""}${partida.times && me && me.id in partida.times ? `<strong class="nt-voce t${partida.times[me.id]}">${escapeHtml(t("nt.voceE", { time: ntNomeTime(partida.times[me.id]) }))}</strong>` : ""}<i class="nt-conta" style="animation-duration:${NT_ABERTURA_MS}ms"></i>`, r.jogo);
    return ntDepois(NT_ABERTURA_MS, () => ntComecar(n));
  }
  ntComecar(n);
}

function ntComecar(n) {
  const q = ntQuadros[n], r = partida && partida.rodadas[n];
  if (!q || !r || n !== ntVez || q.comecou || partida.fase !== "jogando") return;
  q.querendo = true;
  if (!q.pronto) {
    ntCapa(`<span>${escapeHtml(t("nt.carregando", { jogo: GD_NOMES[r.jogo] }))}</span>`);
    ntDepois(9000, () => {
      if (q.pronto || q !== ntQuadros[n]) return;
      ntCapa(`<span>${escapeHtml(t("nt.demorou", { jogo: GD_NOMES[r.jogo] }))}</span><button type="button" class="btn" data-de-novo>${escapeHtml(t("nt.deNovo"))}</button>`);
    });
    return;
  }
  ntParar();
  q.comecou = true;
  ntCapa("");
  q.el.classList.add("na-vez");
  q.el.tabIndex = 0;
  q.el.contentWindow.postMessage({ gamezi: "comecar" }, "*");
  q.el.contentWindow.focus();
  const jogo = NT_JOGOS[r.jogo];
  if (!jogo.proprio) {
    $("nt-tempo").style.setProperty("--tempo", jogo.limite + "s");
    $("nt-tempo").className = "nt-tempo andando";
    ntDepois(jogo.limite * 1000, () => ntResponder(n, 0)); // acabou o tempo
  }
  ntDepois(700, () => { if (partida && partida.n === n && partida.rodadas[n + 1]) ntQuadro(n + 1); });
}

function ntResponder(n, pontos) {
  const q = ntQuadros[n];
  if (!q || !partida || partida.n !== n || partida.fase !== "jogando" || q.pontos !== null) return;
  q.pontos = pontos;
  q.el.blur();
  responderAgora(pontos);
}

// Todo mundo respondeu (ou o tempo acabou): aparece a resposta na tela do jogo e, no fim do jogo, quem ganhou ele.
function ntRevelar(r, q) {
  ntParar();
  $("nt-tempo").className = "nt-tempo";
  const viu = q && q.comecou && q.pontos !== null;
  ntCapa(viu ? "" : `<b>${escapeHtml(t("nt.semTempo"))}</b>`);
  if (viu) {
    q.el.classList.add("na-vez");
    // O placar encolheu o quadro: em celular baixo, a resposta destes jogos ficaria escondida.
    if (NT_JOGOS[r.jogo].embaixo) ntDepois(60, () => { try { q.el.contentWindow.scrollTo({ top: 1e5, behavior: "smooth" }); } catch (e) { /* o quadro já fechou */ } });
  }
  const acabou = r.k + 1 >= r.de;
  $("nt-fim").hidden = !acabou;
  if (acabou) $("nt-fim").textContent = partida.times ? ntTimeGanhou(partida, r) : ntQuemGanhou(ntPorJogo(partida).pop());
}

// ───────────── em times ─────────────

function ntNomeTime(x) {
  return t("nt.time" + x);
}

// Os dois times lado a lado, com o total e o que fizeram nesta rodada.
function ntPlacarDosTimes(fase) {
  const s = partida, el = $("nt-times");
  el.hidden = !s.times;
  document.body.dataset.time = s.times && me && me.id in s.times ? s.times[me.id] : "";
  if (!s.times) return;
  const total = ntSomarTimes(s), agora = fase === "revelado" && s.hist.length ? ntPontosDosTimes(s, s.hist[s.hist.length - 1]) : null;
  el.innerHTML = [0, 1].map((x) => `<div class="t${x}"><b>${escapeHtml(ntNomeTime(x))}</b><span>${agora ? `<small>+${fmt(agora[x])}</small> ` : ""}${fmt(total[x])}</span></div>`).join("");
}

function ntHistDoJogo(s, r) {
  return s.hist.filter((h) => h.r.i === r.i);
}

function ntTimeGanhou(s, r) {
  const p = ntSomarTimes(s, ntHistDoJogo(s, r)), x = ntTimeQueGanhou(p), jogo = GD_NOMES[r.jogo];
  if (x === null) return p[0] ? t("nt.timesEmpate", { jogo, n: fmt(p[0]) }) : t("nt.ninguem", { jogo });
  return t("nt.timeGanhou", { time: ntNomeTime(x), jogo, a: fmt(p[x]), b: fmt(p[1 - x]) });
}

// O fim da noite em times: o time campeão, os dois placares com quem fez os pontos e o destaque.
function ntFim(s) {
  if (!s.times) return null;
  const total = ntSomarTimes(s), x = ntTimeQueGanhou(total), placar = gzPlacar(s);
  const melhores = placar.filter((j) => j.pos === 1);
  const ordem = x === 1 ? [1, 0] : [0, 1];
  return {
    titulo: x === null ? t("res.tie") : t("nt.timeVenceu", { time: ntNomeTime(x) }),
    sub: melhores[0].pontos ? t("nt.destaque", { nome: melhores.map((j) => j.nome).slice(0, 2).join(t("nt.e")), n: fmt(melhores[0].pontos) }) : "",
    venci: !!me && x !== null && s.times[me.id] === x,
    placar: ordem.map((y) => `<li class="nt-time t${y} ${x === y ? "first" : ""}"><b>${escapeHtml(ntNomeTime(y))}</b><span>${escapeHtml(t("res.pts", { n: fmt(total[y]) }))}</span></li>` +
      placar.filter((j) => s.times[j.id] === y).map((j) => `<li class="nt-do-time t${y}">${gameziBoneco(j.skin || skinDe(j.id))}<b>${escapeHtml(j.nome)}</b><span>${fmt(j.pontos)}</span></li>`).join("")).join(""),
  };
}

function ntIds() {
  return salaJogadores.map((p) => p.user_id);
}

function ntSalaEmTimes() {
  return !!(sala && sala.settings && sala.settings.emTimes);
}

// Dá para começar? Os dois times precisam de alguém.
function ntFalta() {
  if (!ntSalaEmTimes()) return "";
  const n = Object.values(ntDividir(ntIds(), sala.settings.times));
  return n.includes(0) && n.includes(1) ? "" : t("nt.timeVazio");
}

function ntMudarTime(uid, x) {
  const times = { ...ntDividir(ntIds(), sala.settings.times), [uid]: x };
  if (isHost()) return void mudarSala({ times }).catch(onlineErro);
  enviar("pedido", { uid, time: x }); // quem guarda é o anfitrião; aqui já aparece trocado
  sala.settings = { ...sala.settings, times };
  renderSala();
}

function ntDesenharTimes(anfitriao) {
  const em = ntSalaEmTimes(), times = ntDividir(ntIds(), sala.settings && sala.settings.times);
  $("nt-modo").innerHTML = [false, true].map((x) =>
    `<button type="button" role="radio" aria-checked="${x === em}" class="chip ${x === em ? "active" : ""}" data-em="${x ? 1 : ""}" ${anfitriao ? "" : "disabled"}>${escapeHtml(t(x ? "nt.emTimes" : "nt.porSi"))}</button>`).join("");
  $("nt-modo").onclick = (e) => {
    const b = e.target.closest("[data-em]");
    if (!b || !anfitriao || !!b.dataset.em === em) return;
    store("emTimes", !em);
    mudarSala({ emTimes: !em, times }).catch(onlineErro);
  };
  $("nt-times-sala").hidden = !em;
  $("nt-sortear-times").hidden = !em || !anfitriao;
  if (!em) return;
  // Chegou gente nova: o anfitrião guarda o time dela, para não mudar quando alguém sair.
  if (anfitriao && ntIds().some((id) => !((sala.settings.times || {})[id] >= 0))) setTimeout(() => {
    if (sala && isHost() && ntSalaEmTimes()) mudarSala({ times: ntDividir(ntIds(), sala.settings.times) }).catch(onlineErro);
  }, 0);
  $("nt-colunas").innerHTML = [0, 1].map((x) => `<div class="nt-coluna t${x}"><b>${escapeHtml(ntNomeTime(x))}</b>${salaJogadores.filter((p) => times[p.user_id] === x).map((p) => {
    const eu = p.user_id === me.id, pode = anfitriao || eu;
    return `<button type="button" data-troca="${escapeHtml(p.user_id)}" data-para="${1 - x}" ${pode ? `aria-label="${escapeHtml(t("nt.mover", { nome: p.nick, time: ntNomeTime(1 - x) }))}"` : "disabled"}>${gameziBoneco(eu ? gameziMinhaSkin() : p.skin)}<span>${escapeHtml(p.nick)}</span>${pode ? `<i aria-hidden="true">${x ? "‹" : "›"}</i>` : ""}</button>`;
  }).join("")}</div>`).join("");
  $("nt-colunas").onclick = (e) => {
    const b = e.target.closest("[data-troca]");
    if (b && !b.disabled) ntMudarTime(b.dataset.troca, Number(b.dataset.para));
  };
  $("nt-sortear-times").onclick = () => mudarSala({ times: ntSortearTimes(ntIds()) }).catch(onlineErro);
  $("nt-times-dica").textContent = t(anfitriao ? "nt.dicaDono" : "nt.dica");
}

function ntNomes(ids) {
  const nomes = ids.map((id) => (partida.jogadores.find((j) => j.id === id) || {}).nome);
  return nomes.length > 2 ? t("nt.varios", { n: nomes.length }) : nomes.join(t("nt.e"));
}

function ntQuemGanhou(x) {
  const jogo = GD_NOMES[x.jogo];
  if (!x.venceu.length) return t("nt.ninguem", { jogo });
  return t(x.venceu.length > 1 ? "nt.empatou" : "nt.ganhou", { nome: ntNomes(x.venceu), jogo, n: fmt(x.pontos[x.venceu[0]]) });
}

addEventListener("message", (e) => {
  const d = e.data;
  if (!d || typeof d !== "object") return;
  const n = Object.keys(ntQuadros).map(Number).find((k) => ntQuadros[k].el.contentWindow === e.source);
  if (n === undefined) return;
  const q = ntQuadros[n];
  if (d.gamezi === "pronto" && !q.pronto) {
    q.pronto = true;
    if (q.querendo) ntComecar(n);
  }
  if (d.gamezi === "fim" && q.comecou && Number.isFinite(d.pontos)) ntResponder(n, Math.max(0, Math.min(100, Math.round(d.pontos))));
});

document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-de-novo]") || !ntQuadros[ntVez]) return;
  const n = ntVez;
  ntQuadros[n].el.remove();
  delete ntQuadros[n];
  if (ntQuadro(n)) ntComecar(n);
});

// ───────────── a sala: quais jogos ─────────────

function ntDaSala() {
  return ntJogosValidos(sala && sala.settings && sala.settings.jogos) || NT_IDS.slice(0, NT_SORTEIO);
}

function ntDesenharSala(anfitriao) {
  ntDesenharTimes(anfitriao);
  const jogos = ntDaSala();
  $("nt-jogos").innerHTML = NT_IDS.map((j) =>
    `<button type="button" class="nt-jogo" aria-pressed="${jogos.includes(j)}" data-jogo="${j}" ${anfitriao ? "" : "disabled"}>${gdIcone(j)}<span>${GD_NOMES[j]}</span></button>`).join("");
  $("nt-sortear").hidden = !anfitriao;
  $("nt-resumo").textContent = t("nt.resumo", { a: jogos.length, b: jogos.length * salaQtd(), m: ntMinutos(jogos, salaQtd()) });
  $("nt-jogos").onclick = (e) => {
    const b = e.target.closest("[data-jogo]");
    if (!b || !anfitriao) return;
    const novos = ntJogosValidos(jogos.includes(b.dataset.jogo) ? jogos.filter((j) => j !== b.dataset.jogo) : [...jogos, b.dataset.jogo]);
    if (!novos) return void ($("nt-resumo").textContent = t("nt.minimo", { n: NT_MIN_JOGOS }));
    ntGuardar(novos);
    const mesmo = $("nt-jogos").querySelector(`[data-jogo="${b.dataset.jogo}"]`);
    if (mesmo) mesmo.focus({ preventScroll: true });
  };
  $("nt-sortear").onclick = () => ntGuardar(ntSortear());
}

function ntGuardar(jogos) {
  store("jogos", jogos);
  mudarSala({ jogos }).catch(onlineErro);
}

// ───────────── fim da noite ─────────────

function ntLista(s) {
  if (s.times) return ntPorJogo(s).map((x) => {
    const p = ntSomarTimes(s, ntHistDoJogo(s, x)), y = ntTimeQueGanhou(p);
    return `<li>${gdIcone(x.jogo)}<span><b>${GD_NOMES[x.jogo]}${x.vezes === 2 ? " ×2" : ""}</b><em>${escapeHtml(y === null ? (p[0] ? `${t("res.tie")} ${fmt(p[0])}` : "—") : `${ntNomeTime(y)}: ${fmt(p[y])} × ${fmt(p[1 - y])}`)}</em></span></li>`;
  }).join("");
  return ntPorJogo(s).map((x) => `<li>${gdIcone(x.jogo)}<span><b>${GD_NOMES[x.jogo]}${x.vezes === 2 ? " ×2" : ""}</b><em>${escapeHtml(x.venceu.length ? `${ntNomes(x.venceu)} +${fmt(x.pontos[x.venceu[0]])}` : "—")}</em></span></li>`).join("");
}

function ntTexto(s) {
  if (s.times) {
    const p = ntSomarTimes(s), cor = ["🔴", "🔵"];
    const linhas = (p[1] > p[0] ? [1, 0] : [0, 1]).map((x) => `${cor[x]} ${ntNomeTime(x)}: ${fmt(p[x])}`);
    return t("nt.texto", { n: ntPorJogo(s).length, placar: linhas.join("\n") + "\n" + ntFim(s).sub, url: location.origin + location.pathname.replace(/index\.html$/, "") });
  }
  const medalhas = ["🥇", "🥈", "🥉"];
  const linhas = gzPlacar(s).filter((j) => j.pos <= 3).slice(0, 5).map((j) => `${medalhas[j.pos - 1]} ${j.nome}: ${fmt(j.pontos)}`);
  return t("nt.texto", { n: ntPorJogo(s).length, placar: linhas.join("\n"), url: location.origin + location.pathname.replace(/index\.html$/, "") });
}

gzIniciar({
  id: "noite",
  prefixo: "nt",
  nome: "Noite de jogos",
  marca: "gamezi",
  soOnline: true,
  online: (tema, qtd, settings) => ntRodadas(ntJogosValidos(settings.jogos) || NT_IDS.slice(0, NT_SORTEIO), qtd, gameziDiaDe("gamezi")),
  quantias: NT_QUANTIAS,
  quantiaPadrao: NT_QTD,
  segundos: ntSegundos,
  avaliar: ntAvaliar,
  valida: ntValida,
  desenhar: ntDesenhar,
  titulo: (r) => GD_NOMES[r.jogo] + (r.vezes === 2 ? " ×2" : ""),
  resumo: (r) => GD_NOMES[r.jogo],
  respostaTexto: (r, v) => String(v),
  aoMostrar: (tela) => { if (tela !== "game") ntFechar(); },
  listaFinal: ntLista,
  aoComecar: (s, settings) => { if (settings.emTimes) s.times = ntDividir(s.jogadores.map((j) => j.id), settings.times); },
  // Quem caiu e não respondeu fica fora da conta do time naquela rodada.
  aoRevelar: (s, presentesAgora) => { const h = s.hist[s.hist.length - 1]; h.fora = s.jogadores.map((j) => j.id).filter((id) => !presentesAgora.includes(id) && !(id in h.respostas)); },
  classeJogador: (id) => (partida && partida.times && id in partida.times ? "t" + partida.times[id] : ""),
  fim: ntFim,
  textoFinal: ntTexto,
  sala: {
    html: `<div class="home-card" id="nt-equipes">
        <div class="nt-topo"><p class="card-label" data-i18n="nt.modo"></p><button type="button" class="chip" id="nt-sortear-times" data-i18n="nt.sortearTimes"></button></div>
        <div class="chips" id="nt-modo" role="radiogroup"></div>
        <div id="nt-times-sala" hidden><div class="nt-colunas" id="nt-colunas"></div><p class="small muted" id="nt-times-dica"></p></div>
      </div>
      <div class="home-card" id="nt-sala">
        <div class="nt-topo"><p class="card-label" data-i18n="nt.jogos"></p><button type="button" class="chip" id="nt-sortear" data-i18n="nt.sortear"></button></div>
        <div class="nt-jogos" id="nt-jogos"></div>
        <p class="small muted" id="nt-resumo" aria-live="polite"></p>
      </div>`,
    padrao: () => ({ jogos: ntJogosValidos(store("jogos")) || ntSortear(), emTimes: store("emTimes") === true }),
    falta: ntFalta,
    pedido: ({ uid, time }) => { if (ntSalaEmTimes() && ntIds().includes(uid) && (time === 0 || time === 1)) ntMudarTime(uid, time); },
    desenhar: ntDesenharSala,
  },
  textos: {
    "on.title": ["Noite de jogos", "Game night", "Noche de juegos"],
    "on.sub": ["A turma joga vários jogos seguidos, cada um no seu celular. Os pontos somam e no fim sai o campeão da noite.", "Play several games in a row with your friends, each on their own phone. Points add up and one champion takes the night.", "El grupo juega varios juegos seguidos, cada uno en su celular. Los puntos se suman y al final sale el campeón de la noche."],
    "on.createSub": ["Você escolhe os jogos e começa quando a turma chegar.", "You pick the games and start when everyone's in.", "Eliges los juegos y empiezas cuando lleguen todos."],
    "on.quit": ["Sair da noite de jogos?", "Leave the game night?", "¿Salir de la noche de juegos?"],
    "on.wrong": ["0", "0", "0"],
    "game.online": ["Noite de jogos", "Game night", "Noche de juegos"],
    "game.right": ["+{n} pontos", "+{n} points", "+{n} puntos"],
    "game.wrong": ["Nenhum ponto", "No points", "Ningún punto"],
    "res.rounds": ["Quem ganhou cada jogo", "Who won each game", "Quién ganó cada juego"],
    "lobby.rounds": ["Rodadas de cada jogo", "Rounds of each game", "Rondas de cada juego"],
    "lobby.shareText": ["Noite de jogos no Gamezi! Entre na sala: {url}", "Game night on Gamezi! Join the room: {url}", "¡Noche de juegos en Gamezi! Entra en la sala: {url}"],
    "nt.jogos": ["Jogos da noite", "Tonight's games", "Juegos de la noche"],
    "nt.sortear": ["Sortear 5", "Pick 5", "Sortear 5"],
    "nt.resumo": ["{a} jogos, {b} rodadas, uns {m} min. A ordem é sorteada e o último vale o dobro.", "{a} games, {b} rounds, about {m} min. The order is random and the last one counts double.", "{a} juegos, {b} rondas, unos {m} min. El orden es al azar y el último vale el doble."],
    "nt.minimo": ["Escolha pelo menos {n} jogos", "Pick at least {n} games", "Elige al menos {n} juegos"],
    "nt.jogoDe": ["Jogo {a} de {b}", "Game {a} of {b}", "Juego {a} de {b}"],
    "nt.dobro": ["Último jogo: vale o dobro!", "Last game: double points!", "¡Último juego: vale el doble!"],
    "nt.carregando": ["Abrindo o {jogo}…", "Opening {jogo}…", "Abriendo {jogo}…"],
    "nt.demorou": ["O {jogo} não abriu. Veja a internet.", "{jogo} didn't open. Check your connection.", "{jogo} no se abrió. Revisa la conexión."],
    "nt.deNovo": ["Tentar de novo", "Try again", "Intentar de nuevo"],
    "nt.enviado": ["Resposta enviada!", "Answer sent!", "¡Respuesta enviada!"],
    "nt.esperando": ["Quando todos responderem, aparece quanto você fez.", "You'll see your points when everyone has answered.", "Cuando todos respondan, verás cuánto hiciste."],
    "nt.semTempo": ["Não deu tempo desta vez", "Out of time this round", "Esta vez no hubo tiempo"],
    "nt.ganhou": ["🏆 {nome} ganhou o {jogo}, com {n}", "🏆 {nome} won {jogo}, with {n}", "🏆 {nome} ganó {jogo}, con {n}"],
    "nt.empatou": ["🏆 Empate no {jogo}: {nome}, com {n}", "🏆 Tie in {jogo}: {nome}, with {n}", "🏆 Empate en {jogo}: {nome}, con {n}"],
    "nt.ninguem": ["Ninguém pontuou no {jogo}", "Nobody scored in {jogo}", "Nadie puntuó en {jogo}"],
    "nt.modo": ["Como jogar", "How to play", "Cómo jugar"],
    "nt.porSi": ["Cada um por si", "Free for all", "Cada uno por su lado"],
    "nt.emTimes": ["Em times", "In teams", "En equipos"],
    "nt.sortearTimes": ["Sortear times", "Shuffle teams", "Sortear equipos"],
    "nt.time0": ["Time Vermelho", "Red Team", "Equipo Rojo"],
    "nt.time1": ["Time Azul", "Blue Team", "Equipo Azul"],
    "nt.mover": ["Passar {nome} para o {time}", "Move {nome} to {time}", "Pasar a {nome} al {time}"],
    "nt.dicaDono": ["Toque num nome para trocar de time. O time com menos gente tem os pontos aumentados para compensar.", "Tap a name to switch teams. The smaller team gets its points scaled up to make it fair.", "Toca un nombre para cambiar de equipo. El equipo con menos gente recibe más puntos para compensar."],
    "nt.dica": ["Toque no seu nome para trocar de time. O time com menos gente tem os pontos aumentados para compensar.", "Tap your name to switch teams. The smaller team gets its points scaled up to make it fair.", "Toca tu nombre para cambiar de equipo. El equipo con menos gente recibe más puntos para compensar."],
    "nt.timeVazio": ["Cada time precisa de pelo menos uma pessoa.", "Each team needs at least one person.", "Cada equipo necesita al menos una persona."],
    "nt.voceE": ["Você é do {time}", "You're on the {time}", "Eres del {time}"],
    "nt.timeGanhou": ["🏆 {time} ganhou o {jogo}: {a} a {b}", "🏆 {time} won {jogo}: {a} to {b}", "🏆 {time} ganó {jogo}: {a} a {b}"],
    "nt.timesEmpate": ["🏆 Empate no {jogo}: {n} para cada time", "🏆 Tie in {jogo}: {n} each", "🏆 Empate en {jogo}: {n} para cada equipo"],
    "nt.timeVenceu": ["{time} venceu!", "{time} wins!", "¡{time} ganó!"],
    "nt.destaque": ["Destaque: {nome}, com {n} pontos", "Top player: {nome}, with {n} points", "Destacado: {nome}, con {n} puntos"],
    "nt.varios": ["{n} jogadores", "{n} players", "{n} jugadores"],
    "nt.e": [" e ", " and ", " y "],
    "nt.texto": ["Noite de jogos no Gamezi · {n} jogos\n{placar}\n{url}", "Game night on Gamezi · {n} games\n{placar}\n{url}", "Noche de juegos en Gamezi · {n} juegos\n{placar}\n{url}"],
    "help.html": [
      "<ol class=\"help-steps\"><li>Crie a sala e mande o código. De 2 a 10 pessoas, cada uma no seu celular.</li><li>O anfitrião escolhe os jogos e quantas rodadas de cada um, ou toca em \"Sortear 5\".</li><li>Todo mundo joga a mesma rodada ao mesmo tempo. Ela vale de 0 a 100 pontos.</li><li>Os pontos somam de um jogo para o outro. O último jogo vale o dobro.</li></ol><p><b>Em times:</b> o anfitrião liga na sala. São dois times, e os pontos de cada um somam para o time. Se um lado tem menos gente, os pontos dele aumentam para compensar.</p><p>No fim sai o campeão da noite e quem ganhou cada jogo.</p>",
      "<ol class=\"help-steps\"><li>Create the room and share the code. 2 to 10 people, each on their own phone.</li><li>The host picks the games and how many rounds of each, or taps \"Pick 5\".</li><li>Everyone plays the same round at the same time. It's worth 0 to 100 points.</li><li>Points add up from game to game. The last game counts double.</li></ol><p><b>In teams:</b> the host turns it on in the room. There are two teams, and everyone's points add up for theirs. If one side has fewer people, its points are scaled up to make it fair.</p><p>At the end you get the champion of the night and who won each game.</p>",
      "<ol class=\"help-steps\"><li>Crea la sala y manda el código. De 2 a 10 personas, cada una en su celular.</li><li>El anfitrión elige los juegos y cuántas rondas de cada uno, o toca \"Sortear 5\".</li><li>Todos juegan la misma ronda al mismo tiempo. Vale de 0 a 100 puntos.</li><li>Los puntos se suman de un juego a otro. El último juego vale el doble.</li></ol><p><b>En equipos:</b> el anfitrión lo activa en la sala. Son dos equipos y los puntos de cada uno se suman para el suyo. Si un lado tiene menos gente, sus puntos aumentan para compensar.</p><p>Al final sale el campeón de la noche y quién ganó cada juego.</p>",
    ],
  },
});
