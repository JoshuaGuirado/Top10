// Tela do Gamezi do dia. As regras estão em jogo.js e os textos em textos.js.
// Cada rodada é a tela do próprio jogo num quadro (iframe), que joga uma rodada e devolve os pontos: ver
// ../gamezi-circuito.js. O próximo jogo carrega escondido enquanto a pessoa joga, para não ter espera entre um e outro.
// O que já foi jogado fica em gd:andamento ({ dia: andamento }); terminado, em gd:diario.

const $ = (id) => document.getElementById(id);
const GD_ESPERA_MS = 15000; // sem o jogo abrir nesse tempo, aparece o "Tentar de novo"

function store(key, value) {
  const k = (["lang", "theme"].includes(key) ? "tt:" : "gd:") + key;
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(k));
    localStorage.setItem(k, JSON.stringify(value));
    if (typeof gameziProgressoMudou === "function") gameziProgressoMudou(k);
  } catch (e) {
    return null;
  }
}

let lang = (() => {
  const l = store("lang");
  if (LANGS.includes(l)) return l;
  const nav = (navigator.language || "pt").slice(0, 2);
  return LANGS.includes(nav) ? nav : "pt";
})();

function tr(tres) {
  return tres[LANGS.indexOf(lang)] || tres[0];
}

function t(key, vars = {}) {
  let s = tr(TEXTOS[key]);
  for (const k in vars) s = s.split(`{${k}}`).join(vars[k]);
  return s;
}

function fmt(n) {
  return n.toLocaleString({ pt: "pt-BR", en: "en-US", es: "es-ES" }[lang], { useGrouping: "always" });
}

function show(tela) {
  document.body.dataset.screen = tela;
  ["home", "game", "results"].forEach((n) => ($("screen-" + n).hidden = n !== tela));
  $("hud").hidden = tela !== "game";
  const rotulo = t(tela === "game" ? "sair" : "nav.back");
  $("voltar").setAttribute("aria-label", rotulo);
  $("voltar").title = rotulo;
  scrollTo(0, 0);
}

function icone(jogo) {
  const arq = jogo === "topzi" ? "simbolo" : jogo + "-simbolo";
  return `<span class="gd-icone" data-cor="${jogo}"><img class="logo-light" src="../brand/${arq}.svg" alt=""><img class="logo-dark" src="../brand/${arq}-escuro.svg" alt=""></span>`;
}

// ───────────── o que está guardado ─────────────

function diaHoje() {
  return gameziDiaDe("gamezi");
}

function diarios() {
  return store("diario") || {};
}

function andamentoDe(dia) {
  const a = (store("andamento") || {})[dia];
  return gdValido(a) && !gdAcabou(a) ? a : null;
}

function guardarAndamento(dia, a) {
  const todos = store("andamento") || {};
  if (a) todos[dia] = a;
  else delete todos[dia];
  store("andamento", todos);
}

// ───────────── início ─────────────

function semanaHtml(hoje = new Date()) {
  const loc = { pt: "pt-BR", en: "en", es: "es" }[lang];
  const n0 = diaHoje(), todos = diarios();
  return `<div class="week">${Array.from({ length: 7 }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - hoje.getDay() + i);
    const n = n0 + i - hoje.getDay();
    const cls = ["day", todos[n] ? "done" : "", n === n0 ? "today" : ""].filter(Boolean).join(" ");
    return `<button type="button" class="${cls}" data-dia="${n}" ${n > n0 || n < 1 ? "disabled" : ""} aria-label="${t("kicker", { n })}"><small>${d.toLocaleDateString(loc, { weekday: "short" })}</small><b>${d.getDate()}</b></button>`;
  }).join("")}</div>`;
}

function irInicio() {
  fecharQuadros();
  andamento = null;
  show("home");
  renderHome();
}

function renderHome() {
  const dia = diaHoje(), feito = diarios()[dia], a = andamentoDe(dia);
  const seq = gameziSequenciaDoJogo(diarios(), dia).dias, st = store("stats") || {};
  const status = [
    feito ? t("home.feito", { n: fmt(feito.acertos) }) : a && a.pontos.length ? t("home.andamento", { a: a.pontos.length + 1, b: GD_ORDEM.length }) : "",
    seq > 1 ? t("seq", { n: seq }) : "",
    st.recorde && !(a && a.pontos.length) ? t("recorde", { n: fmt(st.recorde) }) : "",
  ].filter(Boolean).join(" · ");
  $("daily-card").innerHTML = `
    <div class="daily-top">
      <b class="daily-name">${t("hoje", { n: dia })}</b>
      <span class="daily-date">${new Date().toLocaleDateString({ pt: "pt-BR", en: "en", es: "es" }[lang], { day: "2-digit", month: "2-digit" })}</span>
      <button type="button" class="btn ${feito ? "ghost" : ""}" id="daily-btn">${t(feito ? "btn.result" : a && a.pontos.length ? "btn.continue" : "btn.play")}</button>
    </div>
    ${semanaHtml()}
    ${status ? `<p class="daily-status">${status}</p>` : ""}`;
  $("daily-btn").onclick = () => abrirDia(dia);
  $("daily-card").querySelectorAll("[data-dia]").forEach((b) => (b.onclick = () => abrirDia(Number(b.dataset.dia))));
  const pontos = feito ? feito.pontos : a ? a.pontos : [];
  $("gd-jogos").innerHTML = GD_ORDEM.map((j, i) => {
    const fez = i < pontos.length;
    return `<div class="gd-jogo${fez ? " feito" : i === pontos.length && i ? " vez" : ""}" title="${GD_NOMES[j]}">${icone(j)}<span>${fez ? pontos[i] : i + 1}</span></div>`;
  }).join("");
}

function abrirDia(dia) {
  if (dia < 1 || dia > diaHoje()) return;
  const feito = diarios()[dia];
  if (feito) return mostrarResultado(dia, feito);
  // O de hoje vai para o ranking: sem nome, pede o nome antes (../gamezi-ranking.js).
  if (dia === diaHoje() && !gameziNick(store("nick"))) {
    return gameziNomeAntesDoDia({ nick: store("nick"), lang, guardarNick: (n) => store("nick", n), comecar: () => jogar(dia) });
  }
  jogar(dia);
}

// ───────────── as rodadas ─────────────

let diaAtual = 0;
let andamento = null; // o dia que está sendo jogado (gdNovo), ou null
let quadros = {}; // número da rodada → { jogo, el, pronto }
let naVez = -1; // rodada que está na tela
let jogando = false; // o jogo da vez já começou e ainda não mandou os pontos
let esperaTimer = null;

function jogar(dia) {
  diaAtual = dia;
  andamento = andamentoDe(dia) || gdNovo();
  show("game");
  abrirRodada();
}

function quadro(i) {
  if (!quadros[i]) {
    const el = document.createElement("iframe");
    el.src = `../${GD_ORDEM[i]}/index.html#circuito=${diaAtual}`;
    el.title = GD_NOMES[GD_ORDEM[i]];
    el.tabIndex = -1;
    quadros[i] = { jogo: GD_ORDEM[i], el, pronto: false };
    $("palco").appendChild(el);
  }
  return quadros[i];
}

function fecharQuadros() {
  clearTimeout(esperaTimer);
  Object.values(quadros).forEach((q) => q.el.remove());
  quadros = {};
  naVez = -1;
  jogando = false;
}

function abrirRodada() {
  const i = andamento.pontos.length;
  Object.keys(quadros).forEach((k) => {
    if (Number(k) < i) {
      quadros[k].el.remove();
      delete quadros[k];
    }
  });
  naVez = i;
  jogando = false;
  $("barra").hidden = true;
  $("espera-btn").hidden = true;
  const q = quadro(i);
  renderRodada();
  if (q.pronto) return comecarRodada();
  clearTimeout(esperaTimer);
  esperaTimer = setTimeout(() => {
    $("espera-btn").hidden = false;
    renderRodada();
  }, GD_ESPERA_MS);
}

function comecarRodada() {
  clearTimeout(esperaTimer);
  const i = naVez, q = quadros[i];
  jogando = true;
  q.el.classList.add("na-vez");
  q.el.tabIndex = 0;
  q.el.contentWindow.postMessage({ gamezi: "comecar" }, "*");
  q.el.contentWindow.focus();
  setTimeout(() => { if (andamento && naVez === i && i + 1 < GD_ORDEM.length) quadro(i + 1); }, 600);
}

function renderRodada() {
  const i = naVez, jogo = GD_ORDEM[i], respondida = andamento.pontos.length > i;
  $("hud-jogo").textContent = GD_NOMES[jogo];
  $("hud-pedido").textContent = tr(GD_PEDIDO[jogo]);
  $("hud-pontos").textContent = t("pts", { n: fmt(gdTotal(andamento)) });
  $("pontinhos").innerHTML = GD_ORDEM.map((_, k) => {
    const p = andamento.pontos[k];
    return `<i class="${k === i && !respondida ? "vez" : p === undefined ? "" : p >= 70 ? "bom" : p > 0 ? "meio" : "zero"}"></i>`;
  }).join("");
  $("espera-txt").textContent = t($("espera-btn").hidden ? "carregando" : "demorou", { jogo: GD_NOMES[jogo] });
  if (!respondida) return;
  const proximo = GD_ORDEM[i + 1], p = andamento.pontos[i];
  $("ganhou").textContent = p ? t("ganhou", { n: p }) : t("ganhou0");
  $("seguir-txt").textContent = proximo ? t("proximo", { jogo: GD_NOMES[proximo] }) : t("btn.result");
  $("seguir-sub").textContent = proximo ? tr(GD_PEDIDO[proximo]) : "";
  $("seguir-sub").hidden = !proximo;
}

addEventListener("message", (e) => {
  const d = e.data;
  if (!d || typeof d !== "object") return;
  const i = Object.keys(quadros).map(Number).find((k) => quadros[k].el.contentWindow === e.source);
  if (i === undefined) return;
  if (d.gamezi === "pronto" && !quadros[i].pronto) {
    quadros[i].pronto = true;
    if (i === naVez && !jogando) comecarRodada();
  }
  if (d.gamezi === "fim" && i === naVez && jogando) fimDaRodada(d);
});

function fimDaRodada(d) {
  if (!gdMarcar(andamento, d.jogo, d.pontos, d.ms)) return;
  jogando = false;
  // A última rodada já fecha o dia: se a pessoa sair agora, o resultado está salvo.
  if (gdAcabou(andamento)) salvarDia();
  else guardarAndamento(diaAtual, andamento);
  renderRodada();
  $("barra").hidden = false;
  $("seguir").focus({ preventScroll: true });
}

let recordeAgora = false;

function salvarDia() {
  const reg = gameziMarcarDia({ acertos: gdTotal(andamento), pontos: andamento.pontos, ms: andamento.ms });
  const st = { partidas: 0, recorde: 0, ...(store("stats") || {}) };
  recordeAgora = st.partidas > 0 && reg.acertos > st.recorde;
  st.partidas += 1;
  st.recorde = Math.max(st.recorde, reg.acertos);
  store("diario", { ...diarios(), [diaAtual]: reg });
  store("stats", st);
  guardarAndamento(diaAtual, null);
}

function seguir() {
  if (!andamento || andamento.pontos.length <= naVez) return;
  if (!gdAcabou(andamento)) return abrirRodada();
  const dia = diaAtual;
  fecharQuadros();
  andamento = null;
  mostrarResultado(dia, diarios()[dia], true);
  gameziAvisarAtraso(diarios(), dia, diaHoje(), lang);
}

// ───────────── resultado ─────────────

// agora: acabou de terminar (os pontos sobem e tem festa); sem ele, é um resultado salvo.
function mostrarResultado(dia, reg, agora = false) {
  diaAtual = dia;
  show("results");
  const pontos = (n) => t("res.pts", { n: fmt(n) });
  $("res-kicker").textContent = t("kicker", { n: dia });
  if (agora) gameziSubirPontos($("res-score"), reg.acertos, pontos);
  else gameziPontosFixos($("res-score"), pontos(reg.acertos));
  const medalha = gameziMedalha($("res-kicker"), reg.acertos / GD_MAX);
  if (agora) gameziEfeitoFim(recordeAgora || medalha === 1 ? "chuva" : medalha === 2 ? "festa" : "");
  const seq = gameziSequenciaDoJogo(diarios(), diaHoje()).dias;
  $("res-sub").textContent = [t("res.de", { n: fmt(GD_MAX) }), gameziTempo(reg.ms), agora && recordeAgora ? t("novoRecorde") : "", seq > 1 ? t("seq", { n: seq }) : ""].filter(Boolean).join(" · ");
  $("res-share").onclick = (e) => compartilhar(dia, reg, e.currentTarget);
  $("res-home").onclick = irInicio;
  $("res-lista").innerHTML = GD_ORDEM.map((j, i) => `<a class="gd-linha" href="../${j}/index.html">${icone(j)}<b>${GD_NOMES[j]}</b><em class="${reg.pontos[i] ? "" : "zero"}">${reg.pontos[i] || 0}</em></a>`).join("");
  gameziRankingDoDia({
    box: $("leaderboard"), jogo: "gamezi", dia, hoje: diaHoje(), reg, lang, nick: store("nick"),
    salvar: (r) => store("diario", { ...diarios(), [dia]: r }),
    guardarNick: (n) => store("nick", n),
  });
}

function compartilhar(dia, reg, btn) {
  const texto = gameziTextoDoDia(t("res.share", { n: dia, p: fmt(reg.acertos), max: fmt(GD_MAX), linha: gdQuadradinhos(reg.pontos), url: location.origin + location.pathname.replace(/index\.html$/, "") }), lang);
  if (navigator.share && matchMedia("(hover: none)").matches) return navigator.share({ text: texto }).catch(() => {});
  if (navigator.clipboard) navigator.clipboard.writeText(texto).then(() => {
    btn.textContent = t("copied");
    setTimeout(() => (btn.textContent = t("btn.share")), 1800);
  }, () => {});
}

// ───────────── topo: tema, idioma e ajuda ─────────────

const GD_LUA = '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
const GD_SOL = '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';

function isDark() {
  return (document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
}

function renderTema() {
  const b = $("theme-btn");
  b.innerHTML = isDark() ? GD_SOL : GD_LUA;
  b.title = t(isDark() ? "nav.light" : "nav.dark");
  b.setAttribute("aria-label", b.title);
}

function applyI18n() {
  document.documentElement.lang = { pt: "pt-BR", en: "en", es: "es" }[lang];
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
    el.title = t(el.dataset.i18nAria);
  });
  $("help-body").innerHTML = t("help.html");
}

function ligar() {
  $("voltar").onclick = (e) => {
    if (document.body.dataset.screen === "home") return; // o link leva ao portal
    e.preventDefault();
    irInicio();
  };
  $("seguir").onclick = seguir;
  $("espera-btn").onclick = () => {
    fecharQuadros();
    abrirRodada();
  };
  $("help-btn").onclick = () => $("help-dialog").showModal();
  $("settings-btn").onclick = () => $("settings-dialog").showModal();
  $("lang-select").value = lang;
  // O idioma e o tema só mudam fora da rodada (as linhas somem durante o jogo): cada quadro abre com os guardados.
  $("lang-select").onchange = (e) => {
    lang = e.target.value;
    store("lang", lang);
    applyI18n();
    renderTema();
    if (document.body.dataset.screen === "results") mostrarResultado(diaAtual, diarios()[diaAtual]);
    else renderHome();
  };
  $("theme-btn").onclick = () => {
    const novo = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = novo;
    store("theme", novo);
    renderTema();
  };
  document.querySelectorAll("dialog [data-close]").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
  document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    addEventListener("load", () => navigator.serviceWorker.register("../sw.js", { scope: "../" }).catch(() => {}));
  }
}

applyI18n();
renderTema();
ligar();
irInicio();
