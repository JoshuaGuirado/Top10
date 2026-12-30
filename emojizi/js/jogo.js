// Regras do Emojizi, sem tela (testadas em tests/jogos-novos.test.js). Aparecem uns emojis e quatro alternativas:
// qual filme, desenho, série, história ou lugar eles contam? Acertou: de 50 a 100 pontos, quanto mais rápido, mais
// (../gamezi-rodadas.js). As alternativas erradas são do mesmo tipo da certa.
// Itens novos entram no FIM de data/itens.js (os ids são a ordem) e precisam de uma linha nova em EJ_DIARIO_POOLS
// valendo a partir de amanhã, para o Emojizi do dia de hoje não mudar.

const EJ_INICIO = Date.UTC(2026, 9, 23); // Emojizi do dia: o dia 1 é 23/10/2026
const EJ_SEGUNDOS = 15;
const EJ_ITENS = []; // { id, cat, emojis, nome: [pt, en, es] }
const EJ_DIARIO_POOLS = [
  { desde: 1, itens: 84 },
  { desde: 2, itens: 391 }, // data/itens-2.js (todos os temas)
  { desde: 70, itens: 391, semRepetir: true }, // 31/12/2026: só repete depois de sair todos (../gamezi-sorteio.js)
];
// Temas da partida livre e do online ("tudo" mistura todos). Cada item é de um tema (cat).
const EJ_TEMAS = ["tudo", "filme", "personagem", "lugar", "comida", "profissao", "esporte", "festa", "game", "famoso"];

function ejItens(cat, lista) {
  for (const [emojis, pt, en, es] of lista) EJ_ITENS.push({ id: "e" + (EJ_ITENS.length + 1), cat, emojis, nome: [pt, en, es] });
}

let ejIndice = null;

function ejItem(id) {
  if (!ejIndice || ejIndice.size !== EJ_ITENS.length) ejIndice = new Map(EJ_ITENS.map((i) => [i.id, i]));
  return ejIndice.get(id) || null;
}

// Dificuldade da partida livre: quantas alternativas erradas aparecem e quantos segundos.
const EJ_DIFICULDADES = { facil: { erradas: 2, seg: 20 }, medio: { erradas: 3 }, dificil: { erradas: 5, seg: 8 } };

function ejSegundos(r) {
  return (r && r.seg) || EJ_SEGUNDOS;
}

// Uma rodada: o item e as quatro alternativas embaralhadas (três do mesmo tipo).
function ejRodada(item, rnd, itens = EJ_ITENS, erradas = 3) {
  const outros = gzEmbaralhar(itens.filter((i) => i.cat === item.cat && i.id !== item.id), rnd).slice(0, erradas).map((i) => i.id);
  return { id: item.id, opcoes: gzEmbaralhar([item.id, ...outros], rnd) };
}

function ejDoTema(tema) {
  return !tema || tema === "tudo" ? EJ_ITENS : EJ_ITENS.filter((i) => i.cat === tema);
}

function ejSortear(n, rnd, itens = EJ_ITENS) {
  return gzEmbaralhar(itens, rnd).slice(0, n).map((i) => ejRodada(i, rnd, itens));
}

function ejDiario(dia) {
  const pool = EJ_DIARIO_POOLS.filter((p) => p.desde <= Math.max(dia, 1)).pop();
  const itens = EJ_ITENS.slice(0, pool.itens), rnd = gzRng(dia * 7919 + 37);
  const ids = gameziSemRepetir({ dia, qtd: GZ_DIARIO_QTD, semente: 1037, pools: EJ_DIARIO_POOLS, ids: (p) => EJ_ITENS.slice(0, p.itens).map((i) => i.id), antes: (d) => ejDiario(d).map((r) => r.id) });
  return ids ? ids.map((id) => ejRodada(ejItem(id), rnd, itens)) : ejSortear(GZ_DIARIO_QTD, rnd, itens);
}

// Partida livre: os itens do tema embaralhados, sem repetir até dar a volta.
function ejLivre(tema = "tudo", rnd = Math.random, dif = "medio") {
  const d = EJ_DIFICULDADES[dif] || EJ_DIFICULDADES.medio;
  const itens = ejDoTema(tema);
  let fila = [];
  return () => {
    if (!fila.length) fila = gzEmbaralhar(itens, rnd);
    const r = ejRodada(fila.pop(), rnd, EJ_ITENS, d.erradas);
    if (d.seg) r.seg = d.seg;
    return r;
  };
}

function ejOnline(tema = "tudo", rnd = Math.random) {
  return ejSortear(GZ_DIARIO_QTD, rnd, ejDoTema(tema));
}

function ejAvaliar(r, v, ms) {
  const certo = v === r.id;
  return { certo, pontos: certo ? gzPontosTempo(ms, ejSegundos(r)) : 0 };
}

function ejValida(r, v) {
  return typeof v === "string" && r.opcoes.includes(v);
}

// Gamezi do dia (../gamezi-sorteio.js): a rodada de um dia.
function ejCircuito(dia) {
  const pool = EJ_DIARIO_POOLS.filter((p) => p.desde <= Math.max(dia, 1)).pop();
  const id = gameziUmPorDia({
    dia, inicio: EJ_INICIO, semente: 2037, pools: EJ_DIARIO_POOLS, ids: (p) => EJ_ITENS.slice(0, p.itens).map((i) => i.id),
    doDia: (d) => ejDiario(d).map((r) => r.id),
  });
  return ejRodada(ejItem(id), gzRng(dia * 7919 + 2037), EJ_ITENS.slice(0, pool.itens));
}
