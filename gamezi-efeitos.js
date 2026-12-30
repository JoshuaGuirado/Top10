// Som, confete, pontos subindo e medalha dos jogos do Gamezi que não tinham (Datazi, Cravazi, Tamanhozi e os do kit:
// Emojizi, Contazi, Memorizi, Fotozi, Censurazi e Corzi). O Topzi, o Patozi e o Maiorzi têm os próprios.
// Tudo feito na hora: som com Web Audio (sem arquivo) e confete num <canvas> que só existe enquanto cai.
// O som liga e desliga na linha "Som" que este script põe no #settings-dialog, na mesma chave dos outros jogos
// (tt:sound). Quem pede menos movimento no aparelho fica sem confete e com os pontos já no número final.

var GAMEZI_EFEITOS_TEXTOS = {
  som: ["Som", "Sound", "Sonido"],
  desligar: ["Desligar o som", "Mute sound", "Apagar el sonido"],
  ligar: ["Ligar o som", "Turn sound on", "Activar el sonido"],
  medalha1: ["Craque!", "Ace!", "¡Crack!"],
  medalha2: ["Mandou bem!", "Well played!", "¡Muy bien!"],
  medalha3: ["Boa!", "Nice!", "¡Bien!"],
};

function gameziEfeitoTexto(chave) {
  var l = null;
  try { l = JSON.parse(localStorage.getItem("tt:lang")); } catch (e) { l = null; }
  var i = ["pt", "en", "es"].indexOf(l || (typeof lang === "string" ? lang : "pt"));
  return GAMEZI_EFEITOS_TEXTOS[chave][i < 0 ? 0 : i];
}

function gameziMenosMovimento() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ───────────── som ─────────────

function gameziSomLigado() {
  try { return JSON.parse(localStorage.getItem("tt:sound")) !== false; } catch (e) { return true; }
}

var gameziSom = (function () {
  var audio = null;

  function bip(notas, tipo, dur, passo, vol) {
    if (!gameziSomLigado()) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      var t0 = audio.currentTime;
      notas.forEach(function (f, i) {
        var o = audio.createOscillator(), g = audio.createGain(), at = t0 + i * passo;
        o.type = tipo;
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(vol, at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g).connect(audio.destination);
        o.start(at);
        o.stop(at + dur + 0.02);
      });
    } catch (e) { /* sem som, sem problema */ }
  }

  return {
    // Acertos seguidos deixam o "acertou" cada vez mais agudo.
    certo: function (seguidos) {
      var k = 1 + Math.min(Math.max((seguidos || 1) - 1, 0), 10) * 0.04;
      bip([523 * k, 659 * k, 784 * k], "triangle", 0.14, 0.07, 0.16);
    },
    quase: function () { bip([523, 587], "triangle", 0.12, 0.08, 0.12); },
    errado: function () { bip([196, 147], "sawtooth", 0.18, 0.12, 0.07); },
    neutro: function () { bip([440], "sine", 0.12, 0, 0.1); },
    tique: function () { bip([1100], "square", 0.04, 0, 0.03); },
    sobe: function () { bip([392, 587], "triangle", 0.12, 0.08, 0.13); },   // "É MAIS"
    desce: function () { bip([587, 392], "triangle", 0.12, 0.08, 0.13); },  // "É MENOS"
    vitoria: function () { bip([523, 659, 784, 1047, 784, 1047, 1319], "triangle", 0.2, 0.11, 0.16); },
    fim: function () { bip([392, 494, 587], "triangle", 0.18, 0.12, 0.12); },
  };
})();

// ───────────── confete ─────────────

// quanto: "chuva" (a tela toda), "festa" (uma explosão no alto) ou um elemento (um punhado saindo dele).
function gameziConfete(quanto) {
  if (gameziMenosMovimento() || typeof document === "undefined") return;
  var d = Math.min(devicePixelRatio || 1, 2);
  var c = document.createElement("canvas");
  c.className = "gamezi-confete";
  c.setAttribute("aria-hidden", "true");
  c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60";
  c.width = innerWidth * d;
  c.height = innerHeight * d;
  document.body.appendChild(c);
  var ctx = c.getContext("2d");
  var doJogo = getComputedStyle(document.documentElement).getPropertyValue("--cor").trim();
  var preto = getComputedStyle(document.documentElement).getPropertyValue("--fg").trim() || "#171717";
  var cores = ["#FF4D3D", doJogo || "#FFC93C", preto, "#FF4D3D", "#C9A86A"];
  var partes = [], i, n;
  function parte(x, y, vx, vy, t, vida) {
    partes.push({ x: x * d, y: y * d, vx: vx * d, vy: vy * d, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35, t: t * d, cor: cores[partes.length % cores.length], vida: vida });
  }
  if (quanto && quanto.getBoundingClientRect) {
    var b = quanto.getBoundingClientRect();
    for (i = 0; i < 18; i++) parte(b.left + b.width / 2 + (Math.random() - 0.5) * b.width * 0.7, b.top + b.height / 2, (Math.random() - 0.5) * 7, -2 - Math.random() * 6, 5 + Math.random() * 5, 40 + Math.random() * 25);
  } else {
    n = quanto === "chuva" ? 90 : 0;
    for (i = 0; i < n; i++) parte(Math.random() * innerWidth, -20 - Math.random() * innerHeight * 0.6, (Math.random() - 0.5) * 2, Math.random() * 3, 6 + Math.random() * 7, 150 + Math.random() * 70);
    for (i = 0; i < 90; i++) parte(innerWidth / 2, innerHeight * 0.32, (Math.random() - 0.5) * 20, -4 - Math.random() * 13, 6 + Math.random() * 7, 90 + Math.random() * 50);
  }
  function quadro() {
    ctx.clearRect(0, 0, c.width, c.height);
    partes = partes.filter(function (p) { return p.vida > 0 && p.y < c.height + 40; });
    partes.forEach(function (p) {
      p.vy += 0.25 * d;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      p.vida -= 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.globalAlpha = Math.min(1, p.vida / 25);
      ctx.fillStyle = p.cor;
      ctx.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2);
      ctx.restore();
    });
    if (partes.length) requestAnimationFrame(quadro);
    else c.remove();
  }
  requestAnimationFrame(quadro);
}

// ───────────── efeito de uma rodada e do resultado ─────────────

// el: onde a palavra "Certo!" aparece. o: { certo, quase, neutro, seguidos }
function gameziEfeitoRodada(el, o) {
  if (o.certo) {
    gameziSom.certo(o.seguidos);
    gameziConfete(el);
  } else if (o.quase) gameziSom.quase();
  else if (o.neutro) gameziSom.neutro();
  else gameziSom.errado();
  gameziPop(el);
}

function gameziPop(el) {
  if (!el) return;
  el.classList.remove("gz-pop");
  void el.offsetWidth; // reinicia a animação
  el.classList.add("gz-pop");
}

// Fim da partida: festa: "chuva", "festa" ou nada.
function gameziEfeitoFim(festa) {
  if (festa) {
    gameziSom.vitoria();
    gameziConfete(festa);
  } else gameziSom.fim();
}

// Os pontos sobem até o número final. texto(n) devolve o que aparece ("820 pontos"). Número pequeno vai direto.
function gameziSubirPontos(el, n, texto) {
  el.textContent = texto(n);
  if (!(n >= 50) || gameziMenosMovimento() || document.hidden) return;
  var ini = performance.now(), ms = 900, vez = (el.gzVez = (el.gzVez || 0) + 1);
  el.setAttribute("aria-label", texto(n));
  (function passo(agora) {
    if (el.gzVez !== vez) return;
    var k = Math.min(1, Math.max(0, (agora - ini) / ms));
    el.textContent = texto(Math.round(n * (1 - Math.pow(1 - k, 3))));
    if (k < 1) return requestAnimationFrame(passo);
    el.removeAttribute("aria-label");
  })(ini);
}

// Para o que estava subindo (o resultado mudou) e escreve o texto novo.
function gameziPontosFixos(el, texto) {
  el.gzVez = (el.gzVez || 0) + 1;
  el.removeAttribute("aria-label");
  el.textContent = texto;
}

// Medalha do desafio do dia pela parte dos pontos (0 a 1): 1 = 85% ou mais, 2 = 65%, 3 = 45%, 0 = sem medalha.
function gameziNivelMedalha(parte) {
  return parte >= 0.85 ? 1 : parte >= 0.65 ? 2 : parte >= 0.45 ? 3 : 0;
}

// Como no pódio do Topzi (brand.html): a 1ª é vermelha, a 2ª preta e a 3ª só o contorno. Fica antes de el.
function gameziMedalha(el, parte) {
  var m = el.parentNode.querySelector(".gz-medalha");
  var nivel = parte === null ? 0 : gameziNivelMedalha(parte);
  if (!nivel) {
    if (m) m.remove();
    return 0;
  }
  if (!m) {
    m = document.createElement("p");
    el.parentNode.insertBefore(m, el);
  }
  m.className = "gz-medalha m" + nivel;
  m.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fita" d="M7.5 2h3l1.5 4 1.5-4h3l-3 8h-3z"/><circle cx="12" cy="15" r="7"/>' +
    '<path class="estrela" d="M12 10.9l1.25 2.6 2.85.4-2.05 2 .5 2.85L12 17.4l-2.55 1.35.5-2.85-2.05-2 2.85-.4z"/></svg><span></span>';
  m.querySelector("span").textContent = gameziEfeitoTexto("medalha" + nivel);
  return nivel;
}

// ───────────── linha "Som" nas Configurações ─────────────

(function () {
  if (typeof document === "undefined") return;
  var CAIXA = '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>';
  var ICONE = { on: CAIXA + '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>', off: CAIXA + '<path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>' };

  function por() {
    var tema = document.querySelector("#settings-dialog #theme-btn");
    if (!tema || document.getElementById("sound-btn")) return;
    var linha = document.createElement("div");
    linha.className = "setting-row";
    linha.innerHTML = '<span></span><button type="button" class="icon-btn" id="sound-btn"></button>';
    tema.closest(".setting-row").insertAdjacentElement("afterend", linha);
    var b = linha.querySelector("button");
    function atualizar() {
      var on = gameziSomLigado();
      linha.querySelector("span").textContent = gameziEfeitoTexto("som");
      b.innerHTML = ICONE[on ? "on" : "off"];
      b.title = gameziEfeitoTexto(on ? "desligar" : "ligar");
      b.setAttribute("aria-label", b.title);
      b.setAttribute("aria-pressed", String(on));
    }
    b.onclick = function () {
      try { localStorage.setItem("tt:sound", JSON.stringify(!gameziSomLigado())); } catch (e) { /* sem armazenamento */ }
      atualizar();
      gameziSom.neutro();
    };
    atualizar();
    new MutationObserver(atualizar).observe(document.getElementById("settings-dialog"), { attributes: true, attributeFilter: ["open"] });
    var idioma = document.getElementById("lang-select");
    if (idioma) idioma.addEventListener("change", function () { setTimeout(atualizar, 0); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", por);
  else por();
})();
