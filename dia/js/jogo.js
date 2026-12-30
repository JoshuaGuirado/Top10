// Regras do Gamezi do dia, sem tela (testadas em tests/dia.test.js): um circuito com uma rodada de cada jogo do Gamezi e
// uma nota só. Cada rodada vale de 0 a 100, então a nota vai até 1.200. As mesmas rodadas para todo mundo no mesmo dia.
// A rodada de cada jogo é a <prefixo>Circuito(dia) do jogo.js dele, jogada na tela dele (../gamezi-circuito.js).
// O dia 1 é 30/12/2026 (GAMEZI_INICIO.gamezi, em gamezi-conta.js).

const GD_RODADA_MAX = 100;
// A ordem das rodadas: rápidas e de pensar misturadas; a lista do Topzi fecha. Jogo novo do Gamezi: entra aqui só com data
// marcada para valer (muda a nota máxima, aqui e no banco), senão o ranking do dia mistura notas diferentes.
const GD_ORDEM = ["maisoumenozi", "emojizi", "datazi", "corzi", "patozi", "contazi", "fotozi", "memorizi", "tamanhozi", "censurazi", "cravazi", "topzi"];
const GD_MAX = GD_ORDEM.length * GD_RODADA_MAX;

// Andamento de um dia: { pontos: [os das rodadas já jogadas], ms: tempo pensando até aqui }.
function gdNovo() {
  return { pontos: [], ms: 0 };
}

// O andamento guardado no aparelho serve? (senão, começa de novo)
function gdValido(a) {
  return !!a && Array.isArray(a.pontos) && a.pontos.length <= GD_ORDEM.length && Number.isFinite(a.ms) && a.ms >= 0 &&
    a.pontos.every((p) => Number.isInteger(p) && p >= 0 && p <= GD_RODADA_MAX);
}

// Terminou a rodada da vez. jogo: quem mandou os pontos (se não é o da vez, não vale). Devolve se contou.
function gdMarcar(a, jogo, pontos, ms) {
  if (gdAcabou(a) || jogo !== GD_ORDEM[a.pontos.length] || !Number.isFinite(pontos)) return false;
  a.pontos.push(Math.max(0, Math.min(GD_RODADA_MAX, Math.round(pontos))));
  a.ms += Number.isFinite(ms) && ms > 0 ? Math.round(ms) : 0;
  return true;
}

function gdAcabou(a) {
  return a.pontos.length >= GD_ORDEM.length;
}

function gdTotal(a) {
  return a.pontos.reduce((s, p) => s + p, 0);
}

// Quadradinhos para compartilhar, em duas linhas de seis: verde (70 ou mais), amarelo (fez pontos) e preto (zerou).
function gdQuadradinhos(pontos) {
  const q = pontos.map((p) => (p >= 70 ? "🟩" : p > 0 ? "🟨" : "⬛"));
  return q.slice(0, 6).join("") + "\n" + q.slice(6).join("");
}
