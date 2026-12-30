// Regras do Fotozi, sem tela (testadas em tests/jogos-fotozi-censurazi-corzi.test.js).
// Aparece só um pedacinho bem ampliado de uma foto (um jogador, uma comida, um lugar…). A pessoa chuta o nome;
// cada chute errado (ou "abrir mais") afasta bastante a foto e a rodada vale menos: de 100 a 20 pontos, em 5 etapas.
// As fotos são as principais dos artigos da Wikipédia em português (licença livre); o navegador busca na hora.
// Cada rodada leva duas fotos reserva do mesmo tema, para o caso de uma foto não carregar.
// Fotos novas entram no FIM de data/fotos-*.js (os ids são a ordem) e precisam de uma linha nova em
// FZ_DIARIO_POOLS valendo a partir de amanhã, para o Fotozi do dia de hoje não mudar.

const FZ_INICIO = Date.UTC(2026, 9, 26); // Fotozi do dia: o dia 1 é 26/10/2026
const FZ_SEGUNDOS = 60;
// Quanto a foto está ampliada em cada nível: poucas etapas, cada erro afasta bastante (o dono pediu assim).
const FZ_ZOOM = [4.5, 3, 2, 1.4, 1];
const FZ_PONTOS = [100, 80, 60, 40, 20]; // quanto vale acertar em cada nível
// Conferência das fotos (data/focos.js, feito a partir de ferramentas/fotozi/fotos.json, conferido a olho):
// FZ_FOCOS[id] = [arquivo da foto na Wikipédia, x, y]: onde o zoom começa, em % da foto inteira (o rosto, nas de gente);
// FZ_FORA: fotos estranhas ou sem sentido, fora do sorteio (do dia 2 em diante no Fotozi do dia).
const FZ_FOCOS = {};
const FZ_FORA = new Set();
const FZ_RESERVAS = 2;
const FZ_QUANTIAS = [5, 10, 15]; // rodadas da partida online (o anfitrião escolhe)
const FZ_FOTOS = []; // { id, tema, titulo, nome: [pt, en, es], apelidos: [] }
const FZ_DIARIO_POOLS = [
  { desde: 1, fotos: 427 },
  { desde: 2, fotos: 873, conferidas: true }, // fotos-4.js a fotos-6.js; sem as de FZ_FORA (conferidas a olho)
  { desde: 67, fotos: 873, conferidas: true, semRepetir: true }, // 31/12/2026: só repete depois de sair todas (../gamezi-sorteio.js)
];
const FZ_TEMAS = ["tudo", "futebol", "famosos", "musicos", "atores", "atletas", "historia", "comidas", "frutas", "bebidas", "animais", "pets", "plantas", "lugares", "carros", "transportes", "objetos", "instrumentos", "esportes", "pinturas"];
const FZ_PESSOAS = ["futebol", "famosos", "musicos", "atores", "atletas", "historia"]; // nas fotos de gente, o pedacinho é o rosto

function fzFotos(tema, lista) {
  for (const [titulo, pt, en, es, apelidos] of lista) {
    FZ_FOTOS.push({ id: "f" + (FZ_FOTOS.length + 1), tema, titulo, nome: [pt, en || pt, es || pt], apelidos: apelidos ? apelidos.split("|") : [] });
  }
}

let fzIndice = null;
function fzFoto(id) {
  if (!fzIndice || fzIndice.size !== FZ_FOTOS.length) fzIndice = new Map(FZ_FOTOS.map((f) => [f.id, f]));
  return fzIndice.get(id) || null;
}

function fzDoTema(tema) {
  return FZ_FOTOS.filter((f) => !FZ_FORA.has(f.id) && (!tema || tema === "tudo" || f.tema === tema));
}

// O ponto conferido da foto, se a foto que veio da Wikipédia ainda é a mesma que foi conferida.
function fzFocoConferido(foto, arquivo) {
  const c = FZ_FOCOS[foto.id];
  const igual = (a) => String(a || "").replace(/_/g, " ").toLowerCase();
  return c && igual(c[0]) === igual(arquivo) ? { x: c[1], y: c[2] } : null;
}

// Ponto de reserva do pedacinho ampliado (em % da foto), quando a tela não consegue achar a parte com mais detalhe
// (js/app.js, fzFocoDetalhe). Sempre o mesmo para a mesma foto.
function fzFoco(foto) {
  let h = 0;
  for (const c of foto.id + foto.titulo) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = gzRng(h);
  const gente = FZ_PESSOAS.includes(foto.tema);
  return gente ? { x: 50, y: 30 } : { x: Math.round(32 + rnd() * 36), y: Math.round(30 + rnd() * 40) };
}

function fzNormal(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
}

function fzDistancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[a.length][b.length];
}

// Todos os jeitos aceitos de escrever a resposta (nos 3 idiomas e os apelidos), já normalizados.
function fzAceitos(foto) {
  return [...new Set([...foto.nome, ...foto.apelidos].map(fzNormal).filter(Boolean))];
}

// O chute bate com a foto? Perdoa acento, maiúscula e um ou dois errinhos de digitação em nomes compridos.
function fzAcertou(foto, chute) {
  const g = fzNormal(chute);
  if (!g) return false;
  return fzAceitos(foto).some((a) => g === a || (a.length >= 6 && fzDistancia(g, a) <= (a.length >= 10 ? 2 : 1)));
}

// Uma rodada: a foto e as reservas (do mesmo tema), na ordem de tentar.
// Dificuldade da partida livre: o zoom de cada nível e o tempo (os pontos de cada nível são os mesmos).
const FZ_DIFICULDADES = {
  facil: { zoom: [3, 2.2, 1.6, 1.2, 1], seg: 90 },
  medio: { zoom: FZ_ZOOM },
  dificil: { zoom: [6, 4.2, 2.9, 2, 1.3], seg: 40 },
};

function fzZooms(r) {
  return (FZ_DIFICULDADES[(r && r.dif) || "medio"] || FZ_DIFICULDADES.medio).zoom;
}

function fzSegundos(r) {
  return (FZ_DIFICULDADES[(r && r.dif) || "medio"] || FZ_DIFICULDADES.medio).seg || FZ_SEGUNDOS;
}

function fzRodada(foto, rnd, fotos = FZ_FOTOS) {
  const reservas = gzEmbaralhar(fotos.filter((f) => f.tema === foto.tema && f.id !== foto.id), rnd).slice(0, FZ_RESERVAS).map((f) => f.id);
  return { ids: [foto.id, ...reservas] };
}

function fzSortear(n, rnd, fotos = FZ_FOTOS) {
  return gzEmbaralhar(fotos, rnd).slice(0, n).map((f) => fzRodada(f, rnd, fotos));
}

function fzDoPool(p) {
  return FZ_FOTOS.slice(0, p.fotos).filter((f) => !p.conferidas || !FZ_FORA.has(f.id));
}

function fzDiario(dia) {
  const pool = FZ_DIARIO_POOLS.filter((p) => p.desde <= Math.max(dia, 1)).pop();
  const fotos = fzDoPool(pool), rnd = gzRng(dia * 7919 + 71);
  const ids = gameziSemRepetir({ dia, qtd: GZ_DIARIO_QTD, semente: 1071, pools: FZ_DIARIO_POOLS, ids: (p) => fzDoPool(p).map((f) => f.id), antes: (d) => fzDiario(d).map((r) => r.ids[0]) });
  return ids ? ids.map((id) => fzRodada(fzFoto(id), rnd, fotos)) : fzSortear(GZ_DIARIO_QTD, rnd, fotos);
}

// Partida livre: as fotos do tema embaralhadas, sem repetir até dar a volta.
function fzLivre(tema = "tudo", rnd = Math.random, dif = "medio") {
  const fotos = fzDoTema(tema);
  let fila = [];
  return () => {
    if (!fila.length) fila = gzEmbaralhar(fotos, rnd);
    const r = fzRodada(fila.pop(), rnd);
    if (dif !== "medio") r.dif = dif;
    return r;
  };
}

function fzOnline(tema = "tudo", qtd = 10, rnd = Math.random) {
  return fzSortear(FZ_QUANTIAS.includes(qtd) ? qtd : 10, rnd, fzDoTema(tema));
}

// Resposta: { id: a foto que apareceu, g: o chute certo, n: o nível da foto (0 a 7) }. A tela só manda quando acerta
// (ou com g vazio, quando a pessoa desiste).
function fzValida(r, v) {
  return !!v && typeof v === "object" && r.ids.includes(v.id) && typeof v.g === "string" && v.g.length <= 60 && Number.isInteger(v.n) && v.n >= 0 && v.n < FZ_PONTOS.length;
}

function fzAvaliar(r, v) {
  const certo = fzValida(r, v) && fzAcertou(fzFoto(v.id), v.g);
  return { certo, pontos: certo ? FZ_PONTOS[v.n] : 0 };
}

// Gamezi do dia (../gamezi-sorteio.js): a foto da rodada de um dia.
function fzCircuito(dia) {
  const pool = FZ_DIARIO_POOLS.filter((p) => p.desde <= Math.max(dia, 1)).pop();
  const id = gameziUmPorDia({
    dia, inicio: FZ_INICIO, semente: 2077, pools: FZ_DIARIO_POOLS, ids: (p) => fzDoPool(p).map((f) => f.id),
    doDia: (d) => fzDiario(d).map((r) => r.ids[0]),
  });
  return fzRodada(fzFoto(id), gzRng(dia * 7919 + 2077), fzDoPool(pool));
}
