// Reações rápidas do online, em todos os jogos: um botão no topo abre seis emojis e o escolhido sobe na tela de todo
// mundo da sala com o nome de quem mandou. Vai pelo canal do Realtime que o jogo já usa (evento "reacao"), sem banco.
// O online.js do jogo chama gameziReacoesLigar(canal, { eu: () => meu id, nome: (id) => apelido }) ANTES do subscribe
// e gameziReacoesSair() ao sair do canal. O botão só aparece na sala, na partida e no resultado (gamezi-visual.css).

var GAMEZI_REACOES = ["😂", "🔥", "👏", "😱", "😭", "🦆"];
var GAMEZI_REACOES_ESPERA = 500; // uma reação a cada meio segundo por pessoa
var gameziReacoesCanal = null; // { canal, eu, nome }
var gameziReacoesUltima = {}; // id → quando mandou a última

function gameziReacoesTexto() {
  var l = null;
  try { l = JSON.parse(localStorage.getItem("tt:lang")); } catch (e) { l = null; }
  var i = ["pt", "en", "es"].indexOf(l || (typeof lang === "string" ? lang : "pt"));
  return ["Reagir", "React", "Reaccionar"][i < 0 ? 0 : i];
}

// Vale reagir agora? Emoji da lista e sem mandar um atrás do outro.
function gameziReacaoVale(id, i, agora) {
  if (!id || !Number.isInteger(i) || i < 0 || i >= GAMEZI_REACOES.length) return false;
  if (agora - (gameziReacoesUltima[id] || 0) < GAMEZI_REACOES_ESPERA) return false;
  gameziReacoesUltima[id] = agora;
  return true;
}

function gameziReacoesLigar(canal, o) {
  gameziReacoesSair();
  gameziReacoesCanal = { canal: canal, eu: o.eu, nome: o.nome };
  canal.on("broadcast", { event: "reacao" }, function (m) {
    var p = (m && m.payload) || {};
    var nome = gameziReacoesCanal && gameziReacoesCanal.canal === canal && o.nome(p.uid);
    // Só de quem está na sala, com o apelido que a sala conhece.
    if (nome && gameziReacaoVale(p.uid, p.i, Date.now())) gameziReacaoSubir(p.i, nome);
  });
  gameziReacoesBotao();
  document.body.classList.add("gz-na-sala");
}

function gameziReacoesSair() {
  gameziReacoesCanal = null;
  gameziReacoesUltima = {};
  if (typeof document === "undefined") return;
  document.body.classList.remove("gz-na-sala");
  gameziReacoesAbrir(false);
}

function gameziReacoesMandar(i) {
  var c = gameziReacoesCanal, id = c && c.eu();
  if (!c || !gameziReacaoVale(id, i, Date.now())) return;
  c.canal.send({ type: "broadcast", event: "reacao", payload: { uid: id, i: i } });
  gameziReacaoSubir(i, c.nome(id) || "");
}

function gameziReacaoSubir(i, nome) {
  if (document.querySelectorAll(".gz-reacao").length >= 14) return;
  var el = document.createElement("div");
  el.className = "gz-reacao";
  el.setAttribute("aria-hidden", "true");
  el.style.left = 8 + Math.random() * 62 + "%";
  var b = document.createElement("b"), s = document.createElement("small");
  b.textContent = GAMEZI_REACOES[i];
  s.textContent = nome;
  el.appendChild(b);
  if (nome) el.appendChild(s);
  document.body.appendChild(el);
  setTimeout(function () { el.remove(); }, 2600);
}

function gameziReacoesAbrir(sim) {
  var caixa = document.querySelector(".gz-reagir");
  if (!caixa) return;
  caixa.querySelector(".gz-reagir-lista").hidden = !sim;
  caixa.querySelector(".gz-reagir-btn").setAttribute("aria-expanded", String(!!sim));
}

function gameziReacoesBotao() {
  var topo = document.querySelector(".topbar-actions");
  if (!topo) return;
  var caixa = topo.querySelector(".gz-reagir");
  if (!caixa) {
    caixa = document.createElement("div");
    caixa.className = "gz-reagir";
    caixa.innerHTML = '<button type="button" class="icon-btn gz-reagir-btn" aria-expanded="false"><svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8 14a4.6 4.6 0 0 0 8 0"/><path d="M8.8 9.2v.6M15.2 9.2v.6"/></svg></button>' +
      '<div class="gz-reagir-lista" hidden>' + GAMEZI_REACOES.map(function (e, i) { return '<button type="button" data-reacao="' + i + '" aria-label="' + e + '">' + e + "</button>"; }).join("") + "</div>";
    topo.insertBefore(caixa, topo.firstChild);
    caixa.querySelector(".gz-reagir-btn").onclick = function () { gameziReacoesAbrir(caixa.querySelector(".gz-reagir-lista").hidden); };
    // A lista fica aberta para mandar mais de uma; fecha tocando fora ou com Esc.
    caixa.querySelector(".gz-reagir-lista").onclick = function (e) {
      var b = e.target.closest("[data-reacao]");
      if (b) gameziReacoesMandar(Number(b.dataset.reacao));
    };
    document.addEventListener("pointerdown", function (e) { if (!e.target.closest(".gz-reagir")) gameziReacoesAbrir(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") gameziReacoesAbrir(false); });
  }
  var b = caixa.querySelector(".gz-reagir-btn");
  b.title = gameziReacoesTexto();
  b.setAttribute("aria-label", b.title);
}
