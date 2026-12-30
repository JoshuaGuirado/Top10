// Gamezi do dia (pasta dia/): cada jogo abre num quadro da página do circuito, com #circuito=N no endereço (N é o número
// do Gamezi do dia), joga UMA rodada na tela dele mesmo e devolve de 0 a 100 pontos. Carregado no <head> de todos os
// jogos, antes do gamezi-brilho.js. Fora do quadro (o jogo aberto direto), não faz nada.
//
// O jogo, no iniciar(): if (GAMEZI_CIRCUITO) return gameziCircuitoLigar((dia) => …começa a rodada do dia…);
// e, quando a pessoa responde: gameziCircuitoFim(pontos, ms). Quem põe o botão "Próximo" é a página do circuito.
// Nesse modo o jogo não grava nada dele (recorde, partidas, desafio do dia) nem mexe com sala online, e a música, o
// brilho e as métricas ficam só com a página de fora.

var GAMEZI_CIRCUITO = (function () {
  if (typeof window === "undefined" || window.parent === window) return null;
  var m = /^#circuito=(\d{1,5})$/.exec(location.hash);
  if (!m) return null;
  document.documentElement.classList.add("gz-circuito"); // o que some da tela está em gamezi-visual.css
  if (typeof window.va === "function") window.va("beforeSend", function () { return null; }); // não conta como visita ao jogo
  return { n: Number(m[1]) };
})();

function gameziCircuitoMandar(o) {
  o.jogo = document.documentElement.dataset.cor;
  window.parent.postMessage(o, "*"); // só o nome do jogo e os pontos da rodada
}

// Avisa que o jogo carregou e espera a página mandar começar (o próximo jogo carrega escondido durante a rodada).
function gameziCircuitoLigar(comecar) {
  var foi = false, jogo = document.documentElement.dataset.cor;
  addEventListener("message", function (e) {
    if (foi || e.source !== window.parent || !e.data || e.data.gamezi !== "comecar") return;
    foi = true;
    comecar(GAMEZI_CIRCUITO.n + (GAMEZI_INICIO.gamezi - GAMEZI_INICIO[jogo]) / 864e5);
  });
  gameziCircuitoMandar({ gamezi: "pronto" });
}

function gameziCircuitoFim(pontos, ms) {
  gameziCircuitoMandar({ gamezi: "fim", pontos: Math.max(0, Math.min(100, Math.round(pontos) || 0)), ms: Math.max(0, Math.round(ms) || 0) });
}
