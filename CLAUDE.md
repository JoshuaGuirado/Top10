# Gamezi (plataforma), Topzi, Patozi, Datazi, Maiorzi, Cravazi, Tamanhozi, Emojizi, Contazi e Memorizi (jogos) — instruções para o Claude

- Responder em português.
- Ao terminar uma mudança: commit na branch de trabalho e, em seguida, levar o mesmo commit para a `main`
  (o dono pediu que tudo que for feito vá sempre para o código principal). Sem PR, a menos que ele peça.
- Projeto estático (HTML/CSS/JS puro, sem build, abre direto pelo arquivo). A raiz é o portal do **Gamezi**
  (`index.html`, `gamezi.css`); cada jogo fica numa pasta — o Topzi está em `topzi/` e o Patozi em `patozi/`. Imagens da marca ficam em
  `brand/` (na raiz; o Topzi usa `../brand/…`). Termos, privacidade e manual de marca são do Gamezi.
- No Topzi, os scripts são comuns (não são módulos ES) e compartilham variáveis globais; a ordem de carga está
  no fim do `topzi/index.html`.
- Script novo em `topzi/js/` ou `topzi/data/`: incluir no `topzi/index.html` **e** na lista `FILES` do `sw.js`
  da raiz, com o caminho `topzi/…` (o teste `tests/arquivos.test.js` acusa se faltar).
- Antes de enviar: `npm test` e testar o fluxo no navegador (Playwright com o Chromium do ambiente).
- Mexeu no online (`topzi/js/online.js`, `patozi/js/online.js`, partida ou resultado)? Rode também `npm run test:online`
  (duas abas com o Supabase falso de `tests/supabase-falso.js`, para os dois jogos). Mudou o banco? Só no `supabase/schema.sql` (um script só, que precisa poder rodar de novo; nada de script parcial) e rode
  `sh tests/banco.sh` se tiver Postgres (o GitHub roda sozinho). O dono atualiza o Supabase colando o `schema.sql` inteiro.
- Listas novas de 10 itens: entram no fim (arquivo novo carregado depois dos outros) e precisam de uma linha
  nova em `DAILY_POOLS` (`topzi/js/diaria.js`) valendo a partir de amanhã, senão a lista do dia de hoje muda.
- Desafio do dia do Topzi em três tamanhos, com abas Top 10 / Top 30 / Top 50 no cartão do início (`topzi/js/diaria.js`; o
  `size` das funções, 10 quando não vem): a Lista do dia (Top 10, dia 1 = 1º/10/2026, resultados em `diaria`) e o Top 30 e o
  Top 50 do dia (dia 1 = 14/11/2026, resultados em `diaria30`/`diaria50`, sorteio em `DAILY_POOLS_BIG`; o dia 1 de cada um
  está fixado em `tests/diaria.test.js`). Os três desafios do dia não têm vidas (o dono pediu; `withLives` em `partida.js`). Ranking: tabelas `topzi30_diario`/`topzi50_diario`
  pela função `topzi_registrar_diario_grande` e `gamezi_ranking_dia('topzi30'|'topzi50', …)`. Listas novas de 30 ou 50: linha
  nova em `DAILY_POOLS_BIG` valendo a partir de amanhã. O Top 30 e o Top 50 não entram nas ligas nem no `gamezi_uso`.
- Lista oficial nova precisa do título em inglês e espanhol em `topzi/data/traducoes-titulos.js` (o teste
  `tests/traducoes.test.js` acusa). Itens com nome diferente em outro idioma vão em `topzi/data/traducoes-itens-*.js`;
  nome com dois sentidos (Lula, Peru, Natal…) usa a chave `"id-da-lista/Nome"`.
- Links antigos na raiz (`?sala=`, `#lista=`, `#como-jogar`) são mandados para `topzi/` por um script no `<head>` do
  `index.html` da raiz; o retorno do login (links do e-mail) vai para `conta.html`. Não remova.
- A conta é do **Gamezi**, uma só para todos os jogos: entrar, criar conta, esqueci/trocar senha e sair ficam só em
  `conta.html` (raiz). Os jogos não têm tela de login: leem a sessão com `gamezi-conta.js` e mandam para
  `conta.html?volta=<jogo>`. Jogo novo: carregar `../gamezi-conta.js`, pôr a pasta em `GAMEZI_JOGOS` e em `JOGOS` da `conta.html`.
- Portal (`index.html`): os jogos ficam numa grade (`.game-grid`; 3 por linha no celular, para caber sem rolar). Jogo novo: cartão
  no fim da grade com frase curta nos 3 idiomas (`<jogo>Kind`) e `<small class="game-daily" data-jogo="<jogo>">`; o dia 1 do
  desafio do dia fica em `GAMEZI_INICIO` (`gamezi-conta.js`), que também dá o ✓ de feito hoje e a 🔥 sequência do portal. O
  `tests/todos-os-jogos.e2e.js` (no `npm run test:online`) confere em todos os jogos: sala online com skin, ranking e portal.
- Patozi: scripts comuns como no Topzi (ordem no fim do `patozi/index.html`); script novo também vai no `FILES` do
  `sw.js` com o caminho `patozi/…` (o `tests/patozi.test.js` acusa). Regras e computador ficam em `patozi/js/jogo.js`, sem tela.
  Na partida, "Chutar" e "Nem a pato!" ficam separados
  (bloco do chute, "ou", botão amarelo) e o placar escreve "X patos" e "N de M cartas": o dono pediu por causa de confusão.
- Cartas do Patozi precisam ser **difíceis**: recorde, peso, altura, distância, quantidade que ninguém sabe de cabeça
  (nada de "quantas patas tem a aranha" ou "quantas estrelas tem a bandeira"). As óbvias antigas ficam em
  `patozi/data/aposentadas.js` (fora do sorteio; não apague linhas dos `cartas-*.js`, os ids mudariam).
- Cartas novas do Patozi (a última é `cartas-7.js`): arquivo novo em `patozi/data/` carregado depois dos outros, pergunta em português, inglês e
  espanhol, resposta inteira (ano com `"ano"` no fim) e uma linha nova em `PZ_DIARIO_POOLS` valendo a partir de amanhã.
  Número que muda com o tempo leva a data na pergunta ("até 2022").
- Mudou carta do Patozi (nova ou resposta)? Rode `node supabase/gerar-respostas.js` e mande o `supabase/patozi-respostas.sql`
  para rodar no Supabase: o banco calcula os pontos do Pato do dia com essas respostas (o `tests/patozi.test.js` acusa).
- Gamezi do dia (`dia/`, chaves `gd:*`, dia 1 = 30/12/2026): um circuito com UMA rodada de cada um dos 12 jogos e uma nota só (0 a 100 por
  rodada, até 1.200), com ranking (`gamezi_diario`, `gamezi_registrar_diario`, `gamezi_ranking_dia('gamezi', …)`). Cada rodada é a tela
  do próprio jogo num quadro: `../<jogo>/index.html#circuito=N`. `gamezi-circuito.js` (raiz, no `<head>` dos jogos ANTES do
  `gamezi-brilho.js`) faz a conversa: o jogo chama `gameziCircuitoLigar(…)` no `iniciar()` e `gameziCircuitoFim(pontos, ms)` ao
  responder; nesse modo não grava nada dele, e o "Próximo" é da página de fora. O que some da tela do jogo está no fim do `gamezi-visual.css`
  (`.gz-circuito`). A rodada do dia é a `<prefixo>Circuito(dia)` do `js/jogo.js` (Topzi: `circuitoList`, 1 minuto para a lista): nunca é
  item do desafio do próprio jogo naquele dia, e o dia 1 está fixado em `tests/dia.test.js`. Regra, ordem ou jogo novo no circuito: só
  com data marcada (muda a nota máxima, aqui e no `schema.sql`). Não entra nas ligas; vale para a sequência, o nível e o
  `gamezi_uso`. No portal é o cartão `#dia-card` em cima da grade (baixinho, para a grade continuar cabendo no celular). O teste
  `tests/dia.e2e.js` joga as 12 rodadas (`FOTOS=pasta` guarda as telas).
- Noite de jogos (`noite/`, chaves `nt:*`, tabelas `noite_*`): uma sala só, vários jogos seguidos (o anfitrião escolhe ou sorteia 5; 1, 2, 3 ou 5
  rodadas de cada), placar somado e campeão. É o online do kit (`GZ.soOnline`, `GZ.sala`, `GZ.listaFinal`…, ver o topo do `gamezi-kit.js`) com
  a rodada num quadro como no Gamezi do dia (`#circuito=N`; os pontos, 0 a 100, são a resposta). N é um dia de 30 a 330 à frente de hoje, para
  nunca ser a rodada do Gamezi do dia de hoje. A ordem é sorteada e o último jogo vale o dobro. Quem responde só vê o resultado quando todos
  respondem. Regras e tempo de cada jogo em `noite/js/jogo.js` (`NT_JOGOS`; `proprio: true` = o jogo já tem barra de tempo). Não tem ranking, não
  conta nas ligas nem no recorde dos jogos. Nomes, pedidos e símbolos dos jogos (dia e noite): `dia/js/jogos.js`. No portal, os cartões do Gamezi do
  dia e da Noite ficam lado a lado (`.dia-par`), para a grade caber no celular. Jogo novo do Gamezi: pôr em `NT_JOGOS`, `GD_NOMES`, `GD_PEDIDO` e em
  `tests/jogar-rodada.js`. Teste: `tests/noite.e2e.js` (as 12 rodadas em duas abas).
  Em times (`settings.emTimes` e `settings.times` na sala; `s.times` na partida): dois times, Vermelho e Azul. Quem guarda é o anfitrião; o convidado
  pede a troca pelo evento `pedido` do canal, então não precisa de coluna no banco. Conta em `ntPontosDosTimes`: média de quem está jogando × o
  tamanho do time maior (times iguais: soma pura; quem caiu, `h.fora`, não pesa). Teste: `tests/noite-times.e2e.js` (três abas).
- Desafio do dia sem repetir: `gamezi-sorteio.js` (raiz; Datazi, Cravazi, Patozi, Emojizi, Censurazi e Fotozi), a partir de 31/12/2026: um item só
  volta depois que todos saíram. Vale para a linha do `*_DIARIO_POOLS` com `semRepetir: true`; **toda linha nova desses jogos
  leva `semRepetir: true`** (sem isso, volta o sorteio antigo). `tests/sorteio.test.js` fixa os dias que já passaram.
- Sequência 🔥 (dias seguidos): a regra é uma só, em `gamezi-conta.js`, para o portal, todos os jogos e as conquistas. Dia jogado
  atrasado recupera a sequência, mas só **1 por semana** (segunda a domingo, pela data em que foi jogado; o dono escolheu). O
  resultado do dia guarda em `em` quando foi jogado; sem `em` é de antes da regra e conta como no dia. Jogo novo: salvar com
  `gameziMarcarDia(reg)`, chamar `gameziAvisarAtraso(...)` depois e contar com `gameziSequenciaDoJogo`. O portal oferece o dia que
  faltou (`gameziRecuperavel`, link `topzi/#dia=N`). Testes: `tests/gamezi.test.js` e `tests/sequencia.e2e.js`.
- Progresso na conta: `gamezi-progresso.js` (raiz) salva recorde, partidas e desafios do dia dos jogos sem perfil próprio (todos menos
  Topzi e Patozi) em `gamezi_progresso`, só pela função `gamezi_salvar_progresso`, que junta e nunca apaga. O `store()` do jogo
  chama `gameziProgressoMudou(k)`; o portal e a `conta.html` trazem tudo (`gameziTrazerTudo`). Jogo novo: pôr o prefixo em
  `GAMEZI_PROGRESSO`, o id na lista da função do banco, o script no `index.html` do jogo e o caso em `tests/progresso.e2e.js`
  (dois aparelhos). Sem a tabela no Supabase, tudo fica no aparelho, sem erro.
- Ranking: `gamezi_conferir_tempo` (schema.sql) recusa resultado impossível (menos de 1/4 de segundo por acerto ou sem tempo). Jogo
  novo: chamar na `*_registrar_diario` dele. As respostas ficam no site, então isso barra só o número inventado grosseiro.
- Rankings do dia (`topzi_diario`, `patozi_diario`, `cravazi_diario`…) só recebem resultado pelas funções `*_registrar_diario` do banco.
- Ligas entre amigos (`gamezi-ligas.js`, aba "👥 Ligas" do `ranking.html`; convite `ranking.html?liga=CODIGO`): ranking da semana
  (segunda a domingo) somando o desafio do dia de todos os jogos, cada um de 0 a 100 (pontos ÷ máximo do jogo, na função
  `gamezi_liga_ranking` do banco). Tabelas `gamezi_ligas`/`gamezi_liga_membros` só pelas funções `gamezi_liga_*`. Jogo novo
  com desafio do dia: pôr o dia 1 e o máximo em `gamezi_liga_ranking` e na visão `gamezi_uso` (schema.sql) e no
  `tests/supabase-falso.js`. Métricas: `gameziEvento` (Vercel) e a visão `gamezi_uso` (painel do Supabase).
- Quem começa a partida com vez de jogar (Topzi online, Cravazi com a turma e online, Patozi) é SORTEADO a cada partida,
  nunca sempre o anfitrião (o dono pediu; sorteio por partida, não por rodada). No Cravazi a vez de começar continua girando
  a cada rodada a partir do sorteado (`inicio` em `czNovaPartida`); no Patozi quem perde abre a rodada seguinte.
- Desafio do dia de qualquer jogo: sem nome para o ranking, o nome é pedido **antes** de começar (`gameziNomeAntesDoDia`, em
  `gamezi-ranking.js`). Nunca mandar "Jogador" ou "Pato" para o ranking; sem nome, não manda.
- Tabelas do banco sempre com o nome do jogo na frente: `topzi_*` (perfis, salas, sala_jogadores, partidas) e `patozi_*`.
- Datazi (`datazi/`): scripts comuns, ordem no fim do `datazi/index.html`; script novo vai no `FILES` do `sw.js` com o caminho
  `datazi/…` (o `tests/datazi.test.js` acusa). Acontecimento novo: arquivo novo em `datazi/data/` (o último é
  `eventos-2.js`), carregado depois dos outros, sem o ano no texto, e linha nova em
  `DZ_DIARIO_POOLS` valendo a partir de amanhã (o Datazi do dia 1 está fixado no teste).
- Nível e conquistas (todos os jogos) ficam em `gamezi-conta.js`; jogo novo precisa entrar em `gameziDadosLocais`.
- O Patozi usa o mesmo Supabase do Topzi (chaves em `topzi/js/config.js`) e tabelas próprias `patozi_*`. Nunca mexa no
  `topzi/` por causa do Patozi.
- Maiorzi (antigo Maisoumenozi): a pasta `maisoumenozi/`, os arquivos `brand/maisoumenozi-*`, as tabelas `maisoumenozi_*`, o id
  `maisoumenozi` e as chaves `mm:*` continuam com o nome antigo (não quebra links, contas nem ranking); na tela é Maiorzi. Scripts comuns, ordem no fim do `maisoumenozi/index.html` (`js/jogo.js` antes de `data/`);
  script novo vai no `FILES` do `sw.js` com o caminho `maisoumenozi/…` (o `tests/maisoumenozi.test.js` acusa). Assunto ou item novo:
  arquivo novo em `maisoumenozi/data/` carregado depois dos outros (`mmTema`/`mmMais`), textos nos 3 idiomas, pelo menos 3 perguntas
  por assunto que não citem os nomes, e linha nova em `MM_DIARIO_POOLS` valendo a partir de amanhã (o dia 1 está fixado no teste
  e usa o gerador antigo `mmGeradorV1`, que não pode mudar). Comparação maluca nova: no fim de `data/uau-1.js` (ou arquivo novo),
  os dois valores na mesma unidade e com diferença clara, e o total novo em `uau` na linha nova de `MM_DIARIO_POOLS`.
  Número que muda com o tempo leva o ano no título do assunto ("(2024)"). Assunto novo precisa da pergunta curta em
  `data/perguntas.js` (verbo que serve para qualquer nome, sem "é mais alto": "mede mais ou menos de altura?") e botões "Mais"/"Menos".
  O dono quer a tela simples: referência, pergunta e dois botões. Nada de título de assunto, frases variadas ou enfeite na partida.
- Cravazi (`cravazi/`): de 2 a 8 pessoas com a turma (um celular) ou online, e o Cravazi do dia sozinho com ranking. Scripts comuns, ordem
  no fim do `cravazi/index.html` (`js/jogo.js` antes de `data/`); script novo vai no `FILES` do `sw.js` com o caminho `cravazi/…` (o
  `tests/cravazi.test.js` acusa). As skins são as do Topzi: o Cravazi carrega `../topzi/js/avatars.js` (que também tem os nomes das
  skins em inglês e espanhol) — não renomeie nada ali sem conferir o Cravazi. Online e Cravazi do dia usam o Supabase do Topzi
  (tabelas `cravazi_*`, rode `npm run test:online`). Pergunta nova: resposta inteira, nos 3 idiomas, difícil, que faça sentido sozinha
  (as perguntas são sorteadas), que não repita carta do Patozi e uma linha nova em `CZ_DIARIO_POOLS` valendo a partir de amanhã (o dia 1
  está fixado no teste). Tela simples: pergunta, "É MAIS"/"É MENOS", de quem é a vez e o campo do chute.
  Com a turma/online: 3 chutes de cada por rodada (`CZ_CHUTES_POR_JOGADOR`); ninguém cravou, ninguém pontua. Cravazi do dia:
  6 chutes por pergunta a partir do dia 6 (`czChutesDoDia`; os dias antigos continuam com 10).
- Datazi: 2 vidas (`DZ_VIDAS`); o Datazi do dia usa `dzVidasDoDia` (3 até o dia 6). Mudou regra de desafio do dia? Vale a partir
  de amanhã, como as listas. Três modos (`DZ_MODOS`): linha do tempo (o do dia), "Qual veio antes?" e "Em que ano?", na partida
  livre e no online (salas `datazi_*`, como no Tamanhozi; rode `npm run test:online`). O desafio do dia continua só na linha do tempo.
- Tamanhozi (`tamanhozi/`, antigo Mapazi; `mapazi/` só redireciona): ajustar o tamanho de uma coisa perto de outra (monumentos,
  pessoas e monstros, animais, veículos, objetos e países). Sozinho (desafio do dia com ranking e partida livre por tema) e online
  (todo mundo ajusta a mesma coisa; quem chegar mais perto leva 1 ponto; tabelas `tamanhozi_*`, rode `npm run test:online`).
  Scripts comuns, ordem no fim do `tamanhozi/index.html` (`js/jogo.js` antes de `data/`); script novo vai no `FILES` do `sw.js`
  (o `tests/tamanhozi.test.js` acusa). Dados gerados: `data/itens.js` por `ferramentas/gerar-tamanhozi.js` (animais do acervo
  de domínio público github.com/kazuhito84455/qgissvganimals; o resto desenhado no gerador com as medidas reais, para a proporção
  largura × altura ser a de verdade — o dono reclamou de proporção errada; nada de ícone de enfeite) e `data/paises.js` por
  `ferramentas/gerar-tamanhozi-paises.js` (Natural Earth, projeção de área igual). Item novo: no fim da lista `ITENS` do gerador
  (medida que todo mundo encontra; personagem com a obra no nome), gerar de novo e linha nova em `TZ_DIARIO_POOLS` valendo a partir
  de amanhã (o dia 1 está fixado no teste). Chaves `tm:*`.
- Música de fundo: `gamezi-musica.js` (raiz), feita na hora com Web Audio, sem arquivo de áudio; liga/desliga na linha "Música"
  que ela mesma põe no `#settings-dialog` (chave `tt:musica`, a mesma para todos), com a linha "Volume" logo abaixo (0 a 100 em
  `tt:musica-volume`, ganho (v/100)²; o dono pediu margem bem grande: do silêncio a ~14× o volume antigo, que é o 26). A setinha da linha "Música"
  abre as faixas (`FAIXAS` em `gamezi-musica.js`, escolhida em `tt:musica-trilha`): "Padrão" (a de sempre) e "Entardecer"
  (id `especial`), ORIGINAL no estilo das trilhas ambientes de jogo (piano abafado, muito eco, tempo solto, motivo curto que
  volta, fundo suave, pausas curtas com nota de fundo e trecho que termina na tônica — o dono achou o silêncio longo e
  o começo/fim secos) e "Varanda" (id `varanda`, ORIGINAL no estilo chill/tropical: piano elétrico com chorus, dedilhado tipo guitarra,
  riff curto original em loop guardado como "qual nota do acorde" (acompanha cada acorde; o dono achou notas soltas
  aleatórias), piano no mesmo ritmo a seção toda, vamp de 2–3 acordes, bumbo em todo tempo, fundo que "bombeia"; o dono pediu "estilo Ylang
  Ylang", do FKJ, que tem dono: nunca o riff dela, nem transposto), "Tempestade" (id `tempestade`, rápida no estilo czardas/
  Presto agitato, só piano de verdade (`pianoReal`; o dono não quis som eletrônico): menor harmônica com a 7ª elevada só no V, melodia sem saltos de oitava e com nota do acorde em todo tempo forte, mão esquerda em arpejo ou "um-pá") e "Meia-Noite" (id `meianoite`, jazz SIMPLES e "escorridinho": balada lenta com UM
  sax só — notas ligadas que escorregam, frases de 2 compassos que respiram, forma A A' B A —, piano discreto,
  contrabaixo em 2 e vassourinha; o dono achou a versão com trompete e sax em dupla "música de shopping"), todas ORIGINAIS e sorteadas na hora. `AJUSTE_FAIXA` iguala o volume
  das faixas (medir o pico de cada uma ao criar uma nova). `tests/musica.test.js` toca todas as faixas com um áudio de mentira
  e acusa erro ou faixa muda (já aconteceu de apagar funções de uma faixa sem querer ao mexer em outra). Faixa nova: item em `FAIXAS`, nome nos 3 idiomas e o caso em
  `agendar()`. Faixa "Clássicas" (id `classicas`, um item da lista como as outras — o dono não quis aba
  nem escolher música por música; sorteia uma e emenda outra, nunca a mesma em seguida): músicas em DOMÍNIO PÚBLICO em `gamezi-classicas.js` (raiz, carregado pela própria música quando a faixa toca;
  está no `FILES` do `sw.js`), tocadas no `pianoReal` com as notas EXATAS das partituras livres do Mutopia Project (o dono
  achou notas erradas nas escritas de memória). Caminho: `ferramentas/classicas/lista.txt` (id e pasta no Mutopia) → o robô
  `.github/workflows/classicas-midi.yml` baixa os MIDIs prontos para `ferramentas/classicas/midi/` (só na branch de
  trabalho, não na `main`; o contêiner não alcança o site, e rodar os arquivos do LilyPond aqui foi bloqueado) →
  `node ferramentas/classicas/gerar.js` lê os MIDIs (leitor próprio), corta perto de 4 min num fim de compasso e grava
  `gamezi-classicas.js` com o crédito e a licença de cada partitura (`ferramentas/classicas/musicas.json`: nome nos 3
  idiomas, autor, fonte). Música nova: só compositor morto há mais de 70 anos ou tradicional, nas duas listas. Nome sempre o ORIGINAL (o mesmo nos 3
  idiomas; o dono não quis traduzido); ordem embaralhada que só repete depois de tocar todas. Partitura com
  `\alternative` (casa 1/casa 2) cujo MIDI do site não desdobra as repetições (sem `\unfoldRepeats` nem o antigo
  `#unfold-repeats`) sai do compasso: essas vão em `ferramentas/classicas/repeticoes.txt`, e o robô
  `.github/workflows/classicas-repeticoes.yml` gera o MIDI de novo com o LilyPond num job SEM permissão de escrita (o dono
  liberou; o arquivo de partitura pode ter código) e grava só o .mid (Für Elise, Gymnopédie nº 1 e a Arabesca do Burgmüller). Nada de copiar melodia de música com dono (o dono pediu as do Minecraft/C418: só o clima, nunca as notas). Jogo novo: carregar `../gamezi-musica.js`.
- Brilho da tela: `gamezi-brilho.js` (raiz), no `<head>` de todas as páginas com conta (portal, conta, ranking e jogos), para a
  tela já abrir escura. Camada preta por cima de tudo (sem pegar o toque) e filtro nas janelas abertas; linha "Brilho" de
  10 a 100 nas Configurações, igual à do volume (o dono quis escurecer mais que o mínimo do aparelho). Valor em `gz:brilho`.
  Jogo novo: carregar `../gamezi-brilho.js` no `<head>`.
- Visual comum: `gamezi-visual.css` (raiz), carregado DEPOIS do `style.css` em todos os jogos e no portal. Tem a cor de cada jogo
  (`<html data-cor="jogo">` e o cartão do portal; só atrás do símbolo e no confete — botão e Z seguem vermelhos, ver `brand.html`), o
  início em duas colunas no computador, a medalha e nada de letra abaixo de 12 px. No início de cada jogo, o "Jogar" do desafio do dia é
  vermelho e os outros são pretos (`btn dark`); a exceção é o "Contra o relógio" do Maiorzi. A data do cartão do dia vai sem o ano.
- Sons e festa: `gamezi-efeitos.js` (raiz) nos jogos que não tinham (Datazi, Cravazi, Tamanhozi e os do kit): `gameziSom`,
  `gameziConfete`, `gameziEfeitoRodada`, `gameziEfeitoFim`, `gameziSubirPontos` e `gameziMedalha` (85/65/45% dos pontos do dia; 1ª vermelha,
  2ª preta, 3ª contorno). Põe a linha "Som" nas Configurações (chave `tt:sound`, a mesma do Topzi, Patozi e Maiorzi, que têm os próprios
  sons). Resultado salvo reaberto não toca nem solta confete. Jogo novo: os dois arquivos, `data-cor` e a cor (o `tests/visual.test.js` acusa).
- Ranking do dia: "Melhor que X% de quem jogou" (`gameziMelhorQue`) só aparece com 5 pessoas ou mais e da metade para cima.
- Jogos do kit com mais de 4 temas mostram só o escolhido e o botão "Mudar" (`chipsTemas`), para o Online não sair da tela.
- O "Como jogar" do Topzi não abre sozinho na primeira visita: tem uma bolinha vermelha no "?".
- Testes online: quem começa é sorteado, então o teste usa `comecar(p)`, que faz o sorteio cair no anfitrião.
- Skin única do Gamezi (`gamezi-skins.js`, raiz): a mesma em todos os jogos, menos no Patozi (lá é o guarda-roupa do pato).
  Fica em `gz:skin` ({ presetId, avatar }); `gameziMinhaSkin()` lê (na 1ª vez aproveita a do Topzi ou do Cravazi) e
  `gameziGuardarSkin()` grava. A janela tem as prontas e o editor "Criar a minha"; a conta (`conta.html`) mostra e troca a skin
  e salva no perfil (`topzi_perfis.avatar`). No Topzi, o jogador 1 é a skin única (`savePlayers`); no Cravazi, `minhaSkin()`.
  Os bonecos são de `topzi/js/avatars.js` com visual 3D (degradês de luz em `renderAvatar`; desliga em `gz:3d`). Todo jogo
  carrega `../topzi/js/avatars.js` e `../gamezi-skins.js`; coluna `skin` em `<jogo>_sala_jogadores` (Topzi: `avatar`).
  Jogo novo precisa de online com skin.
- Maiorzi online (`maisoumenozi/js/online.js`, tabelas `maisoumenozi_*`): todo mundo responde a mesma comparação (15 s), acertou
  vale 1 (a maluca, 2); 10 rodadas sorteadas por `mmNovaOnline`. Usa os cartões da partida sozinho (`renderNormal`/`renderUau`).
- Emojizi (`emojizi/`), Contazi (`contazi/`) e Memorizi (`memorizi/`) são "jogos do kit": as telas (início, partida, resultado,
  online e sala), o desafio do dia com ranking, a partida livre (3 vidas) e o online com skin são de `gamezi-kit.js` +
  `gamezi-kit.css` (raiz); as rodadas (pontos de 50 a 100 pelo tempo) são de `gamezi-rodadas.js`. Cada jogo só tem `js/jogo.js`
  (regras, sem tela), `js/app.js` (desenha a rodada e chama `gzIniciar`) e `style.css`. O dia 1 dos três é 23/10/2026 e está fixado
  em `tests/jogos-novos.test.js`. Chaves: `ej:*`, `ct:*`, `mz:*`. Item novo no Emojizi: no fim de `emojizi/data/itens.js`, nos 3
  idiomas, e linha nova em `EJ_DIARIO_POOLS` valendo a partir de amanhã. Banco: tabelas `<jogo>_salas`, `_sala_jogadores`,
  `_partidas` e `_diario` (no `schema.sql`). Jogo novo do mesmo tipo: copiar um dos três.
- Temas dos jogos do kit (partida livre e sala online; `GZ.temas`, `store("tema")`, `settings.tema` da sala): Emojizi `EJ_TEMAS`
  (o `cat` de cada item; itens novos em `data/itens-2.js` ou arquivo novo, nos 3 idiomas, com linha nova em `EJ_DIARIO_POOLS`),
  Contazi `CT_TEMAS`/`CT_GERADORES` (toda conta dá inteiro ≥ 0; frase em [pt, en, es]; o testes confere) e Memorizi `MZ_TEMAS`
  (de 4 a 9 botões). O desafio do dia não usa tema: Contazi e Memorizi continuam com o misto e as 4 cores (o dia 1 está fixado).
- Partida livre dos jogos do kit: três dificuldades (`store("dif")`, `GZ.livre(tema, rnd, dif)`; "medio" é o de sempre e fica com o
  `recorde` antigo, as outras com `recordeFacil`/`recordeDificil`; números em `*_DIFICULDADES` do `js/jogo.js`) e combo (×2 depois de 3
  acertos seguidos, até ×5, `gzMultiplicador`). O desafio do dia e o online NÃO têm combo nem dificuldade (máximo de 1.000 no banco e
  nas ligas). `GZ.avanca: true` (Contazi, Corzi, Emojizi, Memorizi): acertou, a próxima vem sozinha em 1 s; errou, espera o toque. No
  Fotozi e no Censurazi não, para dar tempo de ver a resposta. Fechado, o cartão mostra só tema, dificuldade e "Mudar".
- Desafiar um amigo (kit, `gzDesafioTexto`/`gzLerDesafio`, link `?desafio=`, sem banco): a partida livre é sorteada por uma semente, então
  tudo que `livre` sorteia tem de usar o `rnd` recebido, nunca `Math.random`. Não vale recorde (o link dá para abrir de novo). Mudou a
  lista de itens ou a dificuldade? Os links já mandados passam a dar outras perguntas. O nome do link aparece só com `textContent`.
- Reações do online (`gamezi-reacoes.js`, os 12 jogos): evento `reacao` no canal do jogo. O `online.js` chama `gameziReacoesLigar(canal, …)`
  antes do `subscribe` e `gameziReacoesSair()` ao sair. Botão no topo só na sala, na partida e no resultado. Jogo novo: carregar o
  script e ligar (o `tests/visual.test.js` acusa). Tudo isto é testado em `tests/gameplay.e2e.js`; teste que acerta num jogo rápido usa
  `seguir(p)`, porque a partida pode já ter seguido sozinha.
- Fotozi (`fotozi/`), Censurazi (`censurazi/`) e Corzi (`corzi/`) também são jogos do kit (chaves `fz:*`, `cs:*`, `cr:*`; o dia 1 é
  26/10/2026, fixado em `tests/jogos-fotozi-censurazi-corzi.test.js`; banco no `schema.sql`).
  O kit aceita `GZ.quantias` (o anfitrião escolhe quantas rodadas na sala; Corzi 10/20/30, Fotozi 5/10/15) e `GZ.extra` (cartão e
  telas próprias no início: o "Na mesa" do Censurazi, em `censurazi/js/mesa.js`).
- Fotozi: as fotos NÃO ficam no repositório. Cada item é o título do artigo da Wikipédia em português (`fotozi/data/fotos-*.js`); o
  navegador busca a foto principal (licença livre) pela API da Wikipédia e mostra o crédito. Foto nova: título que existe no
  pt.wikipedia, nome nos 3 idiomas e apelidos, no FIM, com linha nova em `FZ_DIARIO_POOLS`. Zoom em 5 etapas (`FZ_ZOOM`
  4,5× → 1×; 100, 80, 60, 40, 20 pontos): o dono pediu poucas etapas e cada erro afastando bastante. TODA foto é conferida a olho:
  o robô do GitHub Actions (`.github/workflows/fotozi-fotos.yml`, `ferramentas/fotozi/verificar.py`, roda no push dele ou à mão;
  o contêiner não alcança a Wikipédia) baixa as fotos, acha o rosto (OpenCV) e faz folhas de conferência com grade A–E × 1–5;
  quem revisa anota em `ferramentas/fotozi/revisao.json` (`{"foco": "C2"}` ou `[x, y]`, ou `{"fora": "motivo"}`) e roda
  `node ferramentas/fotozi/gerar-focos.js`, que gera `fotozi/data/focos.js` (`FZ_FOCOS`: onde o zoom começa, centrado no quadro;
  `FZ_FORA`: fora do sorteio). Gente: sempre o ROSTO; bicho: a CABEÇA (o dono reclamou de zoom no corpo e na barriga do cachorro).
  Foto estranha (mapa, logo, desenho, montagem, imagem preta, foto de outra coisa) vai para `fora`. As folhas não ficam na `main`.
  Sem foco conferido (a Wikipédia trocou a foto), entram `fzFocoRosto`/`fzFocoDetalhe` no navegador. Páginas de desambiguação e
  imagens que não são foto (assinatura, mapa, brasão, logo…) são puladas e entra a reserva. Os testes simulam a Wikipédia.
- Censurazi: cartas com a palavra e 5 proibidas nos 3 idiomas (da mais vaga para a mais óbvia), no FIM, com linha nova em
  `CS_DIARIO_POOLS`. Corzi: cores em `CZR_CORES` (aparecem num cartão escuro).
