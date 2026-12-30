// Pato do dia: as mesmas 5 cartas para todo mundo. Chegue perto da resposta sem passar (até 100 por carta).
// O resultado fica no aparelho (pz:diario) e vai para o ranking do dia no banco (patozi_diario).

function diarioHoje() {
  return pzDiaNumero();
}

function diarioDados() {
  return store("diario") || {};
}

// No Gamezi do dia (../gamezi-circuito.js) é uma carta só e o resultado não fica no Patozi.
let regCircuito = null;

function comecarCircuito(dia) {
  regCircuito = { chutes: [], pontos: [] };
  diarioEstado = { dia, ids: [pzCircuito(dia)], mostrando: false };
  show("daily");
  renderDiario();
}

function diarioDoDia(dia) {
  if (regCircuito) return regCircuito;
  return diarioDados()[dia] || { chutes: [], pontos: [] };
}

function diarioSalvar(dia, reg) {
  if (regCircuito) return;
  const todos = diarioDados();
  todos[dia] = reg;
  store("diario", todos);
}

function diarioTotal(reg) {
  return reg.pontos.reduce((a, b) => a + b, 0);
}

function diarioCompleto(reg) {
  return reg.pontos.length >= PZ_DIARIO_QTD;
}

// Dias completos (o Pato do dia só conta inteiro).
function diarioCompletos() {
  return Object.fromEntries(Object.entries(diarioDados()).filter(([, reg]) => diarioCompleto(reg)));
}

// Dias seguidos com o Pato do dia completo (a regra, com 1 dia recuperado por semana, é de ../gamezi-conta.js).
function diarioSequencia() {
  return gameziSequenciaDoJogo(diarioCompletos(), diarioHoje()).dias;
}

// Semana de domingo a sábado, como no Contexto: os dias completos ficam marcados e os que já passaram dá
// para jogar tocando no dia.
function semanaHtml(hojeData = new Date()) {
  const loc = { pt: "pt-BR", en: "en", es: "es" }[lang];
  const hoje = pzDiaNumero(hojeData);
  const todos = diarioDados();
  const dias = Array.from({ length: 7 }, (_, i) => new Date(hojeData.getFullYear(), hojeData.getMonth(), hojeData.getDate() - hojeData.getDay() + i));
  return `<div class="week">${dias.map((d) => {
    const n = pzDiaNumero(d);
    const cls = ["day", todos[n] && diarioCompleto(todos[n]) ? "done" : "", n === hoje ? "today" : ""].filter(Boolean).join(" ");
    return `<button type="button" class="${cls}" data-dia="${n}" ${n > hoje || n < 1 ? "disabled" : ""} aria-label="${escapeHtml(t("daily.kicker", { n }))}">
      <small>${escapeHtml(d.toLocaleDateString(loc, { weekday: "short" }))}</small><b>${d.getDate()}</b></button>`;
  }).join("")}</div>`;
}

// Cartão do Pato do dia no início: data, Jogar (ou o ranking, se já jogou) e a semana.
function renderDailyCard() {
  const dia = diarioHoje();
  const el = $("daily-card");
  if (dia < 1) {
    el.hidden = true;
    return;
  }
  const reg = diarioDoDia(dia);
  const feito = diarioCompleto(reg);
  const seq = diarioSequencia();
  const loc = { pt: "pt-BR", en: "en", es: "es" }[lang];
  el.hidden = false;
  el.innerHTML = `
    <div class="daily-top">
      <b class="daily-name">${escapeHtml(t("daily.name"))}</b>
      <span class="daily-date">${escapeHtml(new Date().toLocaleDateString(loc, { day: "2-digit", month: "2-digit" }))}</span>
      <button type="button" class="btn ${feito ? "ghost" : ""}" id="daily-btn">${escapeHtml(t(feito ? "daily.see" : "btn.play"))}</button>
    </div>
    ${semanaHtml()}
    ${feito ? `<p class="daily-status">${escapeHtml(t("daily.total", { pts: diarioTotal(reg) }))}${seq > 1 ? ` · ${escapeHtml(tn("daily.streak", seq))}` : ""}</p>` : ""}`;
  $("daily-btn").onclick = () => abrirDiario(dia);
  el.querySelectorAll("[data-dia]").forEach((b) => (b.onclick = () => abrirDiario(Number(b.dataset.dia))));
}

let diarioEstado = null; // { dia, ids, mostrando }

function abrirDiario(dia = diarioHoje()) {
  if (!(dia >= 1 && dia <= diarioHoje())) return;
  // O Pato de hoje vai para o ranking: sem nome, pede o nome antes (../gamezi-ranking.js).
  if (dia === diarioHoje() && !diarioCompleto(diarioDoDia(dia)) && typeof gameziNomeAntesDoDia === "function" && !gameziNick(store("nick"))) {
    return gameziNomeAntesDoDia({ nick: store("nick"), lang, guardarNick: (n) => store("nick", n), comecar: () => abrirDiario(dia) });
  }
  diarioEstado = { dia, ids: pzDiarioCartas(dia), mostrando: false };
  show("daily");
  renderDiario();
}

function renderDiario() {
  const { dia, ids } = diarioEstado;
  const reg = diarioDoDia(dia);
  $("daily-title").textContent = t("daily.kicker", { n: dia });
  const i = diarioEstado.mostrando ? reg.pontos.length - 1 : reg.pontos.length;
  const dots = ids.map((_, k) => `<i class="${k < reg.pontos.length ? (reg.pontos[k] ? "done" : "zero") : k === i ? "now" : ""}"></i>`).join("");
  if (diarioCompleto(reg) && !diarioEstado.mostrando) return renderDiarioFim(reg, dots);
  $("daily-progress").textContent = t("daily.progress", { i: i + 1, n: ids.length });
  const carta = pzCarta(ids[i]);
  let corpo = `
    <div class="daily-dots">${dots}</div>
    <article class="card">
      <div class="card-head"><span class="card-theme">${themeIcon(carta.tema)}${escapeHtml(temaNome(carta.tema))}</span></div>
      <p class="card-q">${escapeHtml(tr(carta.q))}</p>
      ${unidade(carta) ? `<p class="card-unit">${escapeHtml(t("card.unit", { u: unidade(carta) }))}</p>` : ""}
    </article>`;
  if (diarioEstado.mostrando) {
    const chute = reg.chutes[i];
    const pts = reg.pontos[i];
    const passou = chute > carta.resposta;
    const ultimo = i === ids.length - 1;
    corpo += `
      <div class="reveal-box">
        <p class="reveal-call">${escapeHtml(t("game.guessPh"))}: <b>${fmtU(chute, carta)}</b></p>
        <p class="reveal-label">${escapeHtml(t("game.answerIs"))}</p>
        <p class="reveal-answer"><span id="answer-num">${fmt(carta.resposta)}</span>${unidadeHtml(carta)}</p>
        <p class="verdict">${escapeHtml(passou ? t("daily.over") : t("daily.pts", { n: pts }))}</p>
        <div class="actions center"><button type="button" class="btn big" id="daily-next">${escapeHtml(t(ultimo ? "daily.finish" : "daily.next"))}</button></div>
      </div>`;
    $("daily-body").innerHTML = corpo;
    contarAte($("answer-num"), carta.resposta, false);
    $("daily-next").onclick = () => {
      diarioEstado.mostrando = false;
      renderDiario();
    };
    $("daily-next").focus({ preventScroll: true });
  } else {
    corpo += `
      <form class="guess-row daily-form" id="daily-form">
        ${campoChute("daily-guess", t("daily.guessPh"), carta)}
        <button type="submit" class="btn">${escapeHtml(t("daily.send"))}</button>
      </form>
      <p class="input-error" id="daily-error"></p>`;
    $("daily-body").innerHTML = corpo;
    // Tempo para responder (desempata o ranking): conta desde que a carta apareceu. Fica salvo, então sair e
    // voltar não zera o relógio da carta.
    if (!reg.vista) {
      reg.vista = Date.now();
      diarioSalvar(dia, reg);
    }
    $("daily-form").onsubmit = (e) => {
      e.preventDefault();
      const v = lerNumero($("daily-guess").value);
      if (!Number.isFinite(v)) return ($("daily-error").textContent = t("game.errNum"));
      const r = diarioDoDia(dia);
      r.ms = (r.ms || 0) + Math.max(0, Date.now() - (r.vista || Date.now()));
      delete r.vista;
      r.chutes.push(v);
      r.pontos.push(pzDiarioPontos(v, carta.resposta));
      if (diarioCompleto(r)) gameziMarcarDia(r);
      diarioSalvar(dia, r);
      diarioEstado.mostrando = true;
      if (r.pontos[r.pontos.length - 1]) sfx.good();
      else sfx.quack();
      if (diarioCompleto(r)) {
        diarioTerminou(r);
        gameziAvisarAtraso(diarioCompletos(), dia, diarioHoje(), lang);
      }
      renderDiario();
      if (regCircuito) gameziCircuitoFim(r.pontos[0], r.ms);
    };
    if (matchMedia("(hover: hover)").matches) $("daily-guess").focus({ preventScroll: true });
  }
  $("leaderboard").hidden = true;
}

function diarioTerminou(reg) {
  const st = loadStats();
  st.diarios += 1;
  st.melhorDiario = Math.max(st.melhorDiario || 0, diarioTotal(reg));
  store("stats", st);
  // Só o dia de hoje entra no ranking (os dias que passaram dá para jogar, mas não contam).
  if (typeof enviarDiario === "function" && diarioEstado.dia === diarioHoje()) enviarDiario(diarioEstado.dia, reg).then(() => renderRanking(), () => {});
}

function renderDiarioFim(reg, dots) {
  const { dia, ids } = diarioEstado;
  const total = diarioTotal(reg);
  $("daily-progress").textContent = "";
  $("daily-body").innerHTML = `
    <div class="daily-dots">${dots}</div>
    <div class="daily-result">
      <p class="daily-score">${total}</p>
      <p class="muted"><b>${escapeHtml(t("daily.total", { pts: total }))}</b> · ${escapeHtml(tn("daily.streak", diarioSequencia()))}</p>
      <div class="actions center">
        <button type="button" class="btn" id="daily-share">${escapeHtml(t("btn.share"))}</button>
        <button type="button" class="btn ghost" id="daily-home">${escapeHtml(t("btn.home"))}</button>
      </div>
      <div class="daily-lines">${ids.map((id, k) => {
        const c = pzCarta(id);
        return `<div class="daily-line ${reg.pontos[k] ? "" : "zero"}"><p>${escapeHtml(tr(c.q))}<br><small>${escapeHtml(t("game.guessPh"))}: ${fmtU(reg.chutes[k], c)} · ${escapeHtml(t("daily.answer", { n: fmtU(c.resposta, c) }))}</small></p><b>${reg.pontos[k]}</b></div>`;
      }).join("")}</div>
    </div>`;
  $("daily-share").onclick = (e) => {
    const linha = reg.pontos.map((p) => (p === 0 ? "X" : p >= 90 ? "■" : p >= 60 ? "▣" : "□")).join(" ");
    shareText(gameziTextoDoDia(t("daily.shareText", { n: dia, pts: total, linha, url: location.origin + location.pathname })), e.target);
  };
  $("daily-home").onclick = irInicio;
  renderRanking();
}

// Ranking do dia (pontos e, no empate, o tempo): desenhado por ../gamezi-ranking.js, igual em todos os jogos.
async function renderRanking() {
  if (!diarioEstado || document.body.dataset.screen !== "daily") return;
  const box = $("leaderboard");
  box.hidden = false;
  if (typeof ensureOnline !== "function" || !onlineConfigured()) {
    box.innerHTML = `<h3>${escapeHtml(t("daily.rankTitle"))}</h3><p class="small muted">${escapeHtml(t("daily.rankOff"))}</p>`;
    return;
  }
  await gameziRankingDesenhar(box, ensureOnline().then(() => sb), "patozi", diarioEstado.dia, lang);
}
