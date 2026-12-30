// Nome, pedido e símbolo de cada jogo, para as páginas que juntam vários: o Gamezi do dia (dia/) e a Noite de jogos (noite/).

const GD_NOMES = {
  topzi: "Topzi", patozi: "Patozi", datazi: "Datazi", maisoumenozi: "Maiorzi", cravazi: "Cravazi", tamanhozi: "Tamanhozi",
  emojizi: "Emojizi", contazi: "Contazi", memorizi: "Memorizi", fotozi: "Fotozi", censurazi: "Censurazi", corzi: "Corzi",
};

// O que fazer na rodada de cada jogo (aparece antes de ela começar).
const GD_PEDIDO = {
  maisoumenozi: ["Tem mais ou tem menos?", "More or less?", "¿Más o menos?"],
  emojizi: ["O que os emojis dizem?", "What do the emojis say?", "¿Qué dicen los emojis?"],
  datazi: ["Em que ano foi?", "What year was it?", "¿En qué año fue?"],
  corzi: ["Toque na cor certa, rápido!", "Tap the right color, fast!", "¡Toca el color correcto, rápido!"],
  patozi: ["Chegue perto sem passar", "Get close without going over", "Acércate sin pasarte"],
  contazi: ["Faça a conta, rápido!", "Do the math, fast!", "¡Haz la cuenta, rápido!"],
  fotozi: ["O que tem na foto?", "What's in the photo?", "¿Qué hay en la foto?"],
  memorizi: ["Repita a sequência", "Repeat the sequence", "Repite la secuencia"],
  tamanhozi: ["Acerte o tamanho", "Get the size right", "Acierta el tamaño"],
  censurazi: ["Descubra a palavra secreta", "Find the secret word", "Descubre la palabra secreta"],
  cravazi: ["Crave o número em 6 chutes", "Nail the number in 6 guesses", "Clava el número en 6 intentos"],
  topzi: ["1 minuto para achar a lista", "1 minute to find the list", "1 minuto para hallar la lista"],
};

function gdIcone(jogo) {
  const arq = jogo === "topzi" ? "simbolo" : jogo + "-simbolo";
  return `<span class="gd-icone" data-cor="${jogo}"><img class="logo-light" src="../brand/${arq}.svg" alt=""><img class="logo-dark" src="../brand/${arq}-escuro.svg" alt=""></span>`;
}
