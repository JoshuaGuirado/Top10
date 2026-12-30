// Regras da Noite de jogos, sem tela (testadas em tests/noite.test.js): a turma entra numa sala só e joga vários jogos
// seguidos, com um placar somado e um campeão no fim. Cada rodada é a <prefixo>Circuito(dia) do jogo, jogada na tela dele
// (../gamezi-circuito.js), e vale de 0 a 100. O último jogo da noite vale o dobro, para dar tempo de virar.
// A sala, o placar e a troca de anfitrião são do kit (../gamezi-kit.js); aqui fica só o que é da noite.

// limite: segundos para responder. proprio: o jogo já tem a barra de tempo dele (a da noite não aparece).
// embaixo: a resposta aparece no fim da tela dele (na hora de mostrar, rola até lá).
// media: segundos que uma rodada costuma levar (para dizer quanto a noite demora). Jogo novo do Gamezi: entra aqui.
const NT_JOGOS = {
  topzi: { limite: 60, proprio: true, media: 55 },
  patozi: { limite: 40, media: 18, embaixo: true },
  datazi: { limite: 30, media: 14 },
  maisoumenozi: { limite: 20, media: 9 },
  cravazi: { limite: 75, media: 45 },
  tamanhozi: { limite: 40, media: 18, embaixo: true },
  emojizi: { limite: 15, proprio: true, media: 9 },
  contazi: { limite: 12, proprio: true, media: 8 },
  memorizi: { limite: 25, proprio: true, media: 13 },
  fotozi: { limite: 60, proprio: true, media: 30 },
  censurazi: { limite: 45, proprio: true, media: 25 },
  corzi: { limite: 8, proprio: true, media: 5 },
};
const NT_IDS = Object.keys(NT_JOGOS);
const NT_QUANTIAS = [1, 2, 3, 5]; // rodadas de cada jogo
const NT_QTD = 3;
const NT_SORTEIO = 5; // quantos jogos o "Sortear" escolhe
const NT_MIN_JOGOS = 2;
const NT_ABERTURA_MS = 4500; // antes da 1ª rodada de cada jogo: o nome dele e o que fazer
const NT_FOLGA = 12; // segundos a mais para quem demora a abrir o jogo, antes de o anfitrião revelar sem ele

function ntSortear(rnd = Math.random) {
  return gzEmbaralhar(NT_IDS, rnd).slice(0, NT_SORTEIO);
}

// Os jogos guardados na sala, só os que existem e sem repetir (na ordem de sempre). Menos que o mínimo: null.
function ntJogosValidos(lista) {
  const ok = NT_IDS.filter((j) => Array.isArray(lista) && lista.includes(j));
  return ok.length >= NT_MIN_JOGOS ? ok : null;
}

// As rodadas da noite: os jogos em ordem sorteada, qtd rodadas seguidas de cada um. hoje: número do Gamezi do dia de hoje
// — as rodadas saem de dias bem à frente, para nunca ser a do Gamezi do dia de hoje nem uma que alguém já jogou.
// n seguidos do mesmo jogo não repetem item (é a mesma fila do Gamezi do dia).
function ntRodadas(jogos, qtd, hoje, rnd = Math.random) {
  const ordem = gzEmbaralhar(jogos, rnd);
  return ordem.flatMap((jogo, i) => {
    const n = Math.max(1, hoje) + 30 + Math.floor(rnd() * 300);
    return Array.from({ length: qtd }, (_, k) => ({ jogo, n: n + k, k, de: qtd, i, jogos: ordem.length, vezes: i === ordem.length - 1 ? 2 : 1 }));
  });
}

function ntRodadaValida(r) {
  return !!r && NT_IDS.includes(r.jogo) && Number.isInteger(r.n) && r.n > 0 && r.n < 99999;
}

// Até quando o anfitrião espera pela rodada (depois revela com quem respondeu).
function ntSegundos(r) {
  return (NT_JOGOS[r.jogo] || { limite: 60 }).limite + NT_FOLGA + (r.k ? 0 : Math.ceil(NT_ABERTURA_MS / 1000));
}

// A resposta de cada um são os pontos que o jogo deu (0 a 100).
function ntValida(r, v) {
  return Number.isInteger(v) && v >= 0 && v <= 100;
}

function ntAvaliar(r, v) {
  return { certo: v > 0, pontos: v * (r.vezes === 2 ? 2 : 1) };
}

// Quem ganhou cada jogo que já terminou: [{ jogo, vezes, pontos: { id: soma }, venceu: [ids] }] (ninguém pontuou: []).
function ntPorJogo(s) {
  const lista = [];
  s.hist.forEach(({ r, ganhos }) => {
    let x = lista[lista.length - 1];
    if (!x || x.i !== r.i) lista.push((x = { i: r.i, jogo: r.jogo, vezes: r.vezes, pontos: Object.fromEntries(s.jogadores.map((j) => [j.id, 0])) }));
    for (const id of Object.keys(ganhos)) if (id in x.pontos) x.pontos[id] += ganhos[id];
  });
  return lista.map((x) => {
    const max = Math.max(...Object.values(x.pontos));
    return { ...x, venceu: max > 0 ? Object.keys(x.pontos).filter((id) => x.pontos[id] === max) : [] };
  });
}

// ───────────── em times ─────────────
// Dois times (0 e 1). Na sala, settings.times = { id: time }; na partida, s.times. Em cada rodada, o time faz a média de quem
// está jogando × o tamanho do time maior: com times iguais é a soma pura; o time menor (ou com alguém que caiu: h.fora) não sai perdendo.

// Todo mundo num time: quem já escolheu fica, quem chegou vai para o menor.
function ntDividir(ids, mapa) {
  const times = {}, n = [0, 0];
  ids.forEach((id) => { const x = mapa && Object.hasOwn(mapa, id) ? mapa[id] : null; if (x === 0 || x === 1) { times[id] = x; n[x] += 1; } });
  ids.forEach((id) => { if (!(id in times)) { const x = n[1] < n[0] ? 1 : 0; times[id] = x; n[x] += 1; } });
  return times;
}

function ntSortearTimes(ids, rnd = Math.random) {
  const comeca = rnd() < 0.5 ? 0 : 1; // com gente ímpar, o time maior também é sorteado
  return Object.fromEntries(gzEmbaralhar(ids, rnd).map((id, i) => [id, (i + comeca) % 2]));
}

function ntDoTime(s, time) {
  return s.jogadores.filter((j) => s.times[j.id] === time);
}

// Pontos dos dois times numa rodada (h: um item de s.hist).
function ntPontosDosTimes(s, h) {
  const maior = Math.max(ntDoTime(s, 0).length, ntDoTime(s, 1).length);
  return [0, 1].map((time) => {
    const jogando = ntDoTime(s, time).filter((j) => !(h.fora || []).includes(j.id));
    const soma = jogando.reduce((t, j) => t + (h.ganhos[j.id] || 0), 0);
    return jogando.length ? Math.round((soma / jogando.length) * maior) : 0;
  });
}

function ntSomarTimes(s, hist = s.hist) {
  return hist.reduce((t, h) => { const p = ntPontosDosTimes(s, h); return [t[0] + p[0], t[1] + p[1]]; }, [0, 0]);
}

// Quem ganhou: 0, 1 ou null (empate).
function ntTimeQueGanhou([a, b]) {
  return a === b ? null : a > b ? 0 : 1;
}

// Quantos minutos a noite costuma levar.
function ntMinutos(jogos, qtd) {
  const seg = jogos.reduce((t, j) => t + 6 + qtd * (NT_JOGOS[j].media + 8), 0); // 8: ver o placar e seguir
  return Math.max(1, Math.round(seg / 60));
}
