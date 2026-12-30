// Textos do Gamezi do dia em [português, inglês, espanhol]. O idioma é o mesmo dos jogos (tt:lang).
const LANGS = ["pt", "en", "es"];

const GD_NOMES = {
  topzi: "Topzi", patozi: "Patozi", datazi: "Datazi", maisoumenozi: "Maiorzi", cravazi: "Cravazi", tamanhozi: "Tamanhozi",
  emojizi: "Emojizi", contazi: "Contazi", memorizi: "Memorizi", fotozi: "Fotozi", censurazi: "Censurazi", corzi: "Corzi",
};

// O que fazer na rodada de cada jogo (aparece no botão que leva para ela).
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

const TEXTOS = {
  "nav.back": ["Voltar para o Gamezi", "Back to Gamezi", "Volver a Gamezi"],
  "nav.settings": ["Configurações", "Settings", "Ajustes"],
  "nav.lang": ["Idioma", "Language", "Idioma"],
  "nav.theme": ["Tema", "Theme", "Tema"],
  "nav.dark": ["Usar modo escuro", "Switch to dark mode", "Usar modo oscuro"],
  "nav.light": ["Usar modo claro", "Switch to light mode", "Usar modo claro"],
  "btn.close": ["Fechar", "Close", "Cerrar"],
  "btn.play": ["Jogar", "Play", "Jugar"],
  "btn.continue": ["Continuar", "Continue", "Continuar"],
  "btn.result": ["Ver resultado", "See result", "Ver resultado"],
  "btn.share": ["Compartilhar", "Share", "Compartir"],
  "btn.home": ["Início", "Home", "Inicio"],
  "btn.retry": ["Tentar de novo", "Try again", "Intentar de nuevo"],
  "copied": ["Copiado!", "Copied!", "¡Copiado!"],
  "nome": ["Gamezi do dia", "Daily Gamezi", "Gamezi del día"],
  "tag": ["Uma rodada de cada jogo e uma nota só.", "One round of every game, one single score.", "Una ronda de cada juego y una sola nota."],
  "hoje": ["Hoje: #{n}", "Today: #{n}", "Hoy: #{n}"],
  "kicker": ["Gamezi do dia #{n}", "Daily Gamezi #{n}", "Gamezi del día #{n}"],
  "help.title": ["Como jogar", "How to play", "Cómo jugar"],
  "help.html": [
    "<ol class=\"help-steps\"><li>São 12 rodadas, uma de cada jogo do Gamezi, as mesmas para todo mundo no dia.</li><li>Cada rodada vale de 0 a 100 pontos. A nota vai até 1.200.</li><li>Pode parar e continuar depois: o que você já jogou fica guardado.</li></ol><p>Terminou? Sua nota entra no ranking do dia. No empate, ganha quem levou menos tempo.</p>",
    "<ol class=\"help-steps\"><li>There are 12 rounds, one from each Gamezi game, the same for everyone that day.</li><li>Each round is worth 0 to 100 points. The top score is 1,200.</li><li>You can stop and continue later: what you've played is saved.</li></ol><p>Done? Your score goes to the daily ranking. On a tie, the faster player wins.</p>",
    "<ol class=\"help-steps\"><li>Son 12 rondas, una de cada juego de Gamezi, las mismas para todos ese día.</li><li>Cada ronda vale de 0 a 100 puntos. La nota llega hasta 1.200.</li><li>Puedes parar y seguir después: lo que ya jugaste queda guardado.</li></ol><p>¿Terminaste? Tu nota entra en el ranking del día. En el empate, gana quien tardó menos.</p>",
  ],
  "home.andamento": ["Você parou na rodada {a} de {b}", "You stopped at round {a} of {b}", "Te quedaste en la ronda {a} de {b}"],
  "home.feito": ["{n} pontos", "{n} points", "{n} puntos"],
  "seq": ["{n} dias seguidos", "{n} days in a row", "{n} días seguidos"],
  "recorde": ["Recorde: {n}", "Best: {n}", "Récord: {n}"],
  "novoRecorde": ["Novo recorde!", "New record!", "¡Nuevo récord!"],
  "pts": ["{n} pts", "{n} pts", "{n} pts"],
  "carregando": ["Carregando o {jogo}…", "Loading {jogo}…", "Cargando {jogo}…"],
  "demorou": ["O {jogo} não abriu. Veja a internet e tente de novo.", "{jogo} didn't open. Check your connection and try again.", "{jogo} no se abrió. Revisa la conexión e inténtalo de nuevo."],
  "sair": ["Sair e continuar depois", "Leave and continue later", "Salir y seguir después"],
  "proximo": ["Próximo: {jogo}", "Next: {jogo}", "Siguiente: {jogo}"],
  "ganhou": ["+{n} pontos", "+{n} points", "+{n} puntos"],
  "ganhou0": ["0 pontos", "0 points", "0 puntos"],
  "res.pts": ["{n} pontos", "{n} points", "{n} puntos"],
  "res.de": ["de {n}", "of {n}", "de {n}"],
  "res.rodadas": ["As 12 rodadas", "The 12 rounds", "Las 12 rondas"],
  "res.share": ["Gamezi do dia #{n}: {p} de {max} pontos\n{linha}\n{url}", "Daily Gamezi #{n}: {p} of {max} points\n{linha}\n{url}", "Gamezi del día #{n}: {p} de {max} puntos\n{linha}\n{url}"],
};
