// Listas novas (lote 16): pop. Mesmo formato de listas.js. As de 10 entram no desafio do dia a partir do dia 87
// (DAILY_POOLS em js/diaria.js). As "mais ouvidas" usam o total de reproduções no Spotify em 24/12/2026, só com as
// músicas da própria artista (parcerias em que ela é convidada ficam de fora).

const N16_SPOTIFY = "Spotify, total de reproduções em 24/12/2026 (kworb.net)";

LISTS.push(
  { id: "n16-olivia-rodrigo", cat: "musica", title: "As 10 músicas mais ouvidas da Olivia Rodrigo no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["drivers license|drivers licence", "good 4 u|good for you", "deja vu", "traitor", "vampire", "happier", "favorite crime", "jealousy, jealousy|jealousy", "All I Want", "brutal"] },
  { id: "n16-taylor-swift", cat: "musica", title: "As 10 músicas mais ouvidas da Taylor Swift no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["Cruel Summer", "Blank Space", "Lover", "cardigan", "Anti-Hero|Antihero", "Shake It Off", "Style", "august", "The Fate of Ophelia|Fate of Ophelia|Ophelia", "Don't Blame Me"] },
  { id: "n16-divas-pop", cat: "musica", title: "As 10 divas pop mais famosas", source: "Curadoria Topzi: do mais lembrado ao menos óbvio",
    items: ["Madonna", "Beyoncé", "Lady Gaga|Gaga", "Rihanna", "Taylor Swift|Taylor", "Britney Spears|Britney", "Ariana Grande|Ariana", "Mariah Carey|Mariah", "Katy Perry", "Dua Lipa"] },
  { id: "n16-sabrina-carpenter", cat: "musica", title: "As 10 músicas mais ouvidas da Sabrina Carpenter no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["Espresso", "Please Please Please", "Nonsense", "Taste", "Manchild", "Feather", "Bed Chem", "Juno", "Tears", "because i liked a boy"] },
  { id: "n16-billie-eilish", cat: "musica", title: "As 10 músicas mais ouvidas da Billie Eilish no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["BIRDS OF A FEATHER", "lovely", "bad guy", "when the party's over", "WILDFLOWER", "ocean eyes", "everything i wanted", "Happier Than Ever", "What Was I Made For?", "i love you"] },
  { id: "n16-ariana-grande", cat: "musica", title: "As 10 músicas mais ouvidas da Ariana Grande no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["7 rings|seven rings", "thank u, next|thank you next", "One Last Time", "Into You", "we can't be friends (wait for your love)|we can't be friends", "Side To Side", "positions", "Dangerous Woman", "Santa Tell Me", "no tears left to cry"] },
  { id: "n16-dua-lipa", cat: "musica", title: "As 10 músicas mais ouvidas da Dua Lipa no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["Don't Start Now", "Levitating", "New Rules", "IDGAF", "Break My Heart", "Dance The Night", "Physical", "Training Season", "Houdini", "Love Again"] },
  { id: "n16-lady-gaga", cat: "musica", title: "As 10 músicas mais ouvidas da Lady Gaga no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["Die With A Smile", "Shallow", "Poker Face", "Bad Romance", "Always Remember Us This Way", "Just Dance", "Judas", "Rain On Me", "Paparazzi", "Telephone"] },
  { id: "n16-rihanna", cat: "musica", title: "As 10 músicas mais ouvidas da Rihanna no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["We Found Love", "Umbrella", "Love On The Brain", "Only Girl (In The World)|Only Girl", "Stay", "Diamonds", "Needed Me", "Don't Stop The Music", "S&M|S and M|SM", "Work"] },
  { id: "n16-katy-perry", cat: "musica", title: "As 10 músicas mais ouvidas da Katy Perry no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["The One That Got Away", "Dark Horse", "Last Friday Night (T.G.I.F.)|Last Friday Night|TGIF", "Firework", "Roar", "Hot N Cold|Hot and Cold", "California Gurls|California Girls", "I Kissed A Girl", "Teenage Dream", "Unconditionally"] },
  { id: "n16-chappell-roan", cat: "musica", title: "As 10 músicas mais ouvidas da Chappell Roan no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["Good Luck, Babe!|Good Luck Babe", "Pink Pony Club", "HOT TO GO!", "Casual", "Red Wine Supernova", "Femininomenon", "My Kink Is Karma", "The Subway", "Naked In Manhattan", "Picture You"] },
  { id: "n16-beyonce", cat: "musica", title: "As 10 músicas mais ouvidas da Beyoncé no Spotify (até dezembro de 2026)", source: N16_SPOTIFY,
    items: ["Halo", "Crazy In Love", "CUFF IT", "Irreplaceable", "Single Ladies (Put a Ring on It)|Single Ladies", "If I Were a Boy", "Love On Top", "TEXAS HOLD 'EM|Texas Hold Em", "Drunk in Love", "Run the World (Girls)|Run the World"] },
  { id: "n16-ouvintes-spotify", cat: "musica", title: "Os 10 artistas com mais ouvintes mensais no Spotify (dezembro de 2026)", source: "Spotify, ouvintes mensais em 24/12/2026 (kworb.net)",
    items: ["Justin Bieber|Bieber", "Ariana Grande|Ariana", "Bruno Mars", "The Weeknd|Weeknd", "Rihanna", "Taylor Swift|Taylor", "Sia", "Mariah Carey|Mariah", "Drake", "Ed Sheeran|Sheeran"] },
);
