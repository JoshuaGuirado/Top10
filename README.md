# Gamezi

Plataforma de jogos rápidos para jogar no navegador, sozinho ou com a turma. A raiz do site (`index.html`) é o portal do Gamezi, com a lista de jogos; cada jogo fica na própria pasta: o **Topzi** (jogo de listas) em `topzi/` e o **Patozi** (jogo de chutar números, o do "Nem a pato!") em `patozi/`. Os dois usam o mesmo banco e a mesma **conta Gamezi**: o login (entrar, criar conta, esqueci a senha, trocar senha e sair) fica em `conta.html`, na raiz, e vale para a plataforma e todos os jogos. Os jogos só leem a sessão (`gamezi-conta.js`) e mandam para `conta.html?volta=<jogo>` quando a pessoa toca em "Entrar"; depois do login ela volta para o jogo.

Para adicionar um jogo novo: crie a pasta dele (`nomezi/`), ponha uma linha (`game-row`) no `index.html` da raiz (e o texto nos três idiomas, no objeto `T`), inclua os arquivos no `sw.js` com o caminho da pasta e use as mesmas cores, fonte e o Z vermelho (ver `brand.html`).

# Topzi

Jogo de adivinhar listas para jogar sozinho ou com até 8 pessoas. Cada lista tem 10, 30 ou 50 itens em ordem, e o número do item é a pontuação: o nº 1 é o óbvio e vale 1 ponto, o último é o mais difícil e vale mais.

## Modos de jogo

| Modo | Listas | Como se vence |
| --- | --- | --- |
| **Top 10** | 10 itens | Solo, 1v1 ou todos contra todos: quem somar mais pontos |
| **Top 30** | 30 itens | Igual ao Top 10, com listas maiores |
| **Top 50** | 50 itens | Igual ao Top 10, o nº 50 vale 50 pontos |
| **Equipe contra a lista** | 10, 30 ou 50 | Todos somam juntos; o que ninguém achar vira ponto da lista. A equipe vence se fizer mais da metade dos pontos. Cada chute errado custa uma vida (3 no Top 10, 6 no Top 30, 10 no Top 50), e dá para trocar uma vida por uma dica (primeira letra e tamanho de um item). |
| **Times** | 10, 30 ou 50 | Time Vermelho × Time Preto (1v1 a 4v4). A vez alterna entre os times e cada ponto vai para o time de quem acertou. |
| **Morte súbita** | 10, 30 ou 50 | Cada um tem uma vida só: errou (ou deixou o tempo acabar), está fora. Quem somar mais pontos vence. |

**Jogar online**: cada um no próprio celular. Um cria a sala, manda o código ou o link, escolhe o modo, o tempo e a lista, e começa. Funciona em todos os modos (Top 10/30/50, Equipe contra a lista e Times). Usa o Supabase (gratuito): o passo a passo está em [`supabase/LEIAME.md`](supabase/LEIAME.md) e as tabelas em [`supabase/schema.sql`](supabase/schema.sql). Quem quiser pode **entrar na conta Gamezi** com e-mail e senha para guardar perfil, skin, estatísticas e recordes (tem "Esqueci a senha" e "Trocar senha"); é a mesma conta do Patozi.

O botão **?** no topo abre o **Como jogar**, com exemplos de peças do quadro (abre sozinho na primeira visita; o endereço `/#como-jogar` também abre).

Na tela inicial também tem a **Lista do dia**: a mesma lista de 10 para todo mundo, com 3 vidas, e o resultado vira um texto com quadradinhos para compartilhar no WhatsApp.

## Como jogar

Abra o `topzi/index.html` no navegador (ou o `index.html` da raiz, que é o portal do Gamezi). Não precisa instalar nada.

1. Escolha o modo de jogo.
2. Escolha de 1 a 8 jogadores (no modo Times, toque no time de cada um para trocar).
3. Cada jogador digita o nickname e escolhe uma skin pronta (heróis, vilões, filmes, games, futebol, profissões) ou monta a sua em "Personalizar": rosto, cabelo, acessório de cabeça, roupa, item na mão e fundo.
4. Se quiser, ligue o **modo relâmpago** (15, 30 ou 60 segundos por vez). Quem não chutar a tempo perde a vez (e, contra a lista, uma vida).
5. Escolha a lista do modo: dá para pesquisar, filtrar por categoria ou sortear.
6. Na sua vez, dê um palpite. O número do item é a pontuação: acertou o nº 8, ganhou 8 pontos; numa lista de 50, o nº 50 vale 50. Errou, passa a vez sem pontos. Também dá para passar a vez.
7. A partida acaba quando todos os itens são encontrados, quando todo mundo passa a vez seguido, quando a equipe perde todas as vidas ou quando alguém encerra.

Os palpites não diferenciam maiúsculas, acentos, singular e plural, aceitam siglas e apelidos (ex.: "SP", "BH") e perdoam um errinho de digitação. Nas listas de frases, basta acertar a ideia principal (ex.: "todo mundo" vale "Você não é todo mundo").

**Algum chute estava certo?** No fim da partida, com a lista já aberta para todos, a turma pode aceitar um chute que valia (faltou um apelido na lista): escolhe o item, os pontos entram no placar e a resposta passa a valer nas próximas partidas. Só aparece com 2 ou mais jogadores e nunca na lista do dia, para ninguém aprovar o próprio chute.

**Resultado:** suspense com rufar de tambor ("E o vencedor é…"), revelação com coroa e fogos (ou trombone triste quando a lista vence), pódio subindo, destaques da partida (jogada da partida, o óbvio que ninguém lembrou, sequências) e prêmios como 🔥 3 seguidos, 🎯 zero erros e 💥 chutador oficial. Durante a partida, quem acerta 3 seguidos fica "em chamas".

**Estatísticas e recordes:** partidas, pontos, taxa de acerto, vitórias contra a lista, sequência da lista do dia e o recorde de cada lista (aparece no card da lista).

## Criar o próprio tema

Na tela de listas, "Criar lista" monta uma lista sua de 10, 30 ou 50 itens, do mais óbvio ao menos óbvio, com outras respostas aceitas para cada item. As listas criadas ficam salvas no navegador, em "Minhas listas", e podem ser editadas, apagadas ou compartilhadas: o botão "Compartilhar" copia um link que já traz a lista inteira.

## Arquivos

Na raiz ficam o portal do Gamezi (`index.html`, `gamezi.css`), a conta Gamezi (`conta.html` e `gamezi-conta.js`), as páginas de texto (`termos.html`, `privacidade.html`, `brand.html`, `404.html`, com `docs.css`), o `sw.js`, o `manifest.webmanifest`, a pasta `brand/` e os testes. O jogo fica em `topzi/`:


- `topzi/index.html` e `topzi/style.css`: telas e visual
- `topzi/data/`: categorias e as 624 listas (`listas-grandes*.js` têm as de 30 e 50; `listas-populares.js` tem a Bíblia e as listas mais procuradas de cada categoria)
- `topzi/data/traducoes*.js`: títulos, fontes e itens das listas em inglês e espanhol (a resposta vale em qualquer idioma)
- `topzi/js/`: o jogo, dividido por assunto
  - `match.js`: comparação de palpites, dicas e sugestões do "Aceitar mesmo assim" (sem tela, por isso testado)
  - `partida.js`: vez, vidas, tempo e dicas · `resultado.js`: pódio e placares · `modos.js`, `jogadores.js`, `listas.js`, `diaria.js`, `estatisticas.js`
  - `util.js`, `efeitos.js` (som e confete), `skins.js`, `avatars.js`, `icons.js`, `app.js` (liga tudo)
- `topzi/js/online.js` e `topzi/js/config.js`: modo online e perfil na conta (as chaves do Supabase vão no `config.js`)
- `supabase/`: SQL do banco e passo a passo de configuração
- `sw.js` e `manifest.webmanifest` (na raiz): instalar o Gamezi como app e jogar offline
- `tests/`: testes automáticos (`npm test`), que também rodam no GitHub a cada push, e o teste do online com duas abas e um Supabase falso (`npm run test:online`)
- `brand/` e `brand.html`: logo GAMEZI (plataforma), logo TOPZI, símbolo 10, ícones (o Z da logo no preto, na aba e no app) e manual de identidade visual (logo, cores, tipografia, componentes, ícones e tom de voz) (vermelho `#FF4D3D`, preto `#171717`, creme `#FFF4DE`)
- `termos.html` e `privacidade.html`: Termos de uso e Política de privacidade (LGPD), com o visual de `docs.css`
- `404.html`, `robots.txt` e `sitemap.xml`: página de erro e arquivos para buscadores

Listas sem dado oficial (rankings de opinião e de popularidade) indicam "Curadoria Topzi" como fonte.

## Adicionar uma lista ao jogo

Em um dos arquivos de `topzi/data/`, acrescente um bloco com `id`, `cat` (uma das categorias), `title`, `source` e 10, 30 ou 50 `items` em ordem. Cada item é uma string `"Nome|apelido|apelido"`; valores começando com `~` são palavras-chave que valem se aparecerem no palpite.

Depois rode `npm test`: ele confere tamanho, categoria, ids repetidos e se alguma resposta vale para dois itens da mesma lista.

Para o jogo em inglês e espanhol, acrescente o título traduzido em `topzi/data/traducoes-titulos.js` e, se algum item tiver outro nome nesses idiomas, a tradução em `topzi/data/traducoes-itens-*.js` (`"Nome": ["English|outra grafia", "Español"]`). O `npm test` avisa se faltar título ou se uma resposta traduzida valer para dois itens.

## Publicar

O site está em **https://top10-bay.vercel.app**. A Vercel publica sozinha a cada envio para a branch `main`. O jogo pode ser instalado no celular ("Adicionar à tela inicial") e funciona sem internet, menos o modo online. Abrindo o arquivo direto no computador, o modo offline não liga, mas o resto funciona.

# Patozi

Jogo de chutar números para 2 a 10 jogadores, no mesmo celular (dá para completar a mesa com o computador) ou online, cada um no seu.

## Como jogar

1. Uma carta é virada: uma pergunta com resposta em número ("Quantos ossos tem o corpo humano adulto?"). Cada carta vale de 1 a 3 patos.
2. Na sua vez, chute um número **maior** que o último chute, ou grite **"Nem a pato!"** se achar que o último chute já passou da resposta.
3. A resposta é revelada. Se o chute passou, quem chutou fica com a carta; se não passou, quem duvidou fica com ela. Quem ficou com a carta começa a próxima rodada.
4. Quando alguém junta a meta de cartas (5 com até 4 jogadores, 4 com até 7, 3 com mais; a duração Rápida tira 2 e a Longa põe 2), o jogo acaba. **Quem tiver mais patos perde**; todo o resto ganha.

Regras extras (ligadas por padrão, dá para desligar): **Dobrei** (chutar o dobro ou mais do chute anterior dá um escudo que tira 1 pato no fim) e **Na mosca** (duvidar de um chute exato custa a carta com patos em dobro).

**Pato do dia**: 5 perguntas iguais para todo mundo, todo dia. Chegue o mais perto possível sem passar (até 100 pontos por pergunta; passou, zero). O resultado entra no ranking do dia e vira um texto para compartilhar.

**Online**: um cria a sala, manda o código ou o link (`patozi/?sala=CODIGO`), escolhe os temas, a duração e as regras, e começa. Quem recarrega a página volta para a partida; se alguém sai no meio, o computador joga por ele.

**Vestir o pato**: cor, chapéu, rosto, roupa e item na asa. Cada jogador veste o próprio pato tocando nele na tela de jogadores (no jogo local, inclusive o computador) ou na sala online (cada um o seu, e os outros veem na hora). O seu pato também fica no Perfil e vai para a conta.

**Perfil**: nome e visual do seu pato, estatísticas (partidas, vezes que escapou, vezes que foi o pato, "Nem a pato!" certeiros, patos recebidos, dobreis, Pato do dia), conta Gamezi (a mesma do Topzi) e "Mande uma carta", que guarda sugestões de perguntas, com o tema, no banco.

**Tela inicial** (nos dois jogos, no jeito do Contexto e do Termo): uma frase, o desafio do dia com a semana (dá para jogar os dias que passaram tocando no dia), "Partida" e "Online". Idioma, tema e som ficam no ícone de Configurações.

# Datazi

Jogo de datas, em três modos:

- **Linha do tempo**: coloque os acontecimentos na ordem em que aconteceram. A linha começa com um acontecimento e o ano; a cada
  rodada aparece outro, e você toca no lugar onde ele entra. Errou, perde uma vida (são 2), e ele vai para o lugar certo.
- **Qual veio antes?**: dois acontecimentos de no máximo 40 anos de distância; toque no que veio primeiro. Até errar 2 vezes.
- **Em que ano?**: digite o ano. Em cheio vale 10; até 2 anos de diferença, 7; até 5, 5; até 10, 3; até 25, 1. Dez rodadas.

**Datazi do dia** (linha do tempo): os mesmos 8 acontecimentos para todo mundo, com a semana (dá para jogar os dias que passaram),
o resultado em quadradinhos para compartilhar e o ranking. **Partida livre**: escolhe o modo, valendo recorde em cada um.
**Online**: salas com código (até 10 pessoas, cada uma no seu celular); o anfitrião escolhe o modo e todo mundo joga a mesma
rodada (30 segundos). Na linha do tempo e no "Qual veio antes?", quem acerta leva 1 ponto; no "Em que ano?", cada um leva os
pontos do próprio chute. Dez rodadas.

- `datazi/data/eventos.js` e `eventos-2.js`: os acontecimentos (`[ano, "português", "English", "español"]`); novos entram no fim, com uma linha nova em `DZ_DIARIO_POOLS` (`datazi/js/jogo.js`) valendo a partir de amanhã
- `datazi/js/jogo.js`: regras dos três modos e do online, sem tela (testado em `tests/datazi.test.js`); `textos.js` (três idiomas);
  `app.js` (telas) e `online.js` (salas, como no Tamanhozi; tabelas `datazi_*`; testado em `tests/datazi-online.e2e.js`)
- Marca: `brand/datazi-logo*.svg` e `brand/datazi-simbolo*.svg`

# Maiorzi

Jogo de "tem mais ou tem menos?". A tela é de cima para baixo: o placar, a referência ("Comparado com: Carro popular, 1.000 kg"), a pergunta com o nome do outro item em letra grande ("Girafa — pesa mais ou menos?") e os dois botões embaixo. Depois de responder, o número aparece e o item vira a referência da próxima.

Assuntos da mesma grandeza se misturam (girafa × carro × tanque de guerra no peso; Monte Fuji × Burj Khalifa × Yao Ming × porta de casa na altura). Metade das rodadas do desafio do dia (e boa parte das outras) é **comparação maluca**: um par escolhido a dedo, com a pergunta e as duas opções para tocar ("Onde mora mais gente: na cidade do Rio ou na Nova Zelândia inteira?"), e uma curiosidade depois.

- **Contra o relógio** (o modo principal): 60 segundos; acerto vale 10 pontos (20 na maluca) e acertos seguidos multiplicam até ×5. Errar zera o combo e tira 3 segundos.
- **Desafio do dia**: as mesmas 10 para todo mundo (5 malucas, a partir do dia 2), com a semana e quadradinhos para compartilhar.
- **Sem errar**: até o primeiro erro, valendo recorde.

Arquivos:
- `maisoumenozi/data/assuntos-*.js`: os assuntos (`mmTema({ id, titulo, unidade, perguntas, botoes, margem, itens })`, cada item `[valor, "português", "English", "español"]`)
- `maisoumenozi/data/grupos.js`: grandezas que misturam assuntos (o fator põe tudo na mesma medida, ex.: cm → m = 0,01)
- `maisoumenozi/data/uau-*.js`: as comparações malucas (`{ pergunta, unidade, a: [valor, pt, en, es], b: [...], fato }`)
- `maisoumenozi/data/perguntas.js`: a pergunta de cada assunto (uma frase só, com verbo que serve para qualquer nome: "pesa mais ou menos?", "mede mais ou menos de altura?"), os botões e os assuntos fora do sorteio (sem graça; ficam só para o desafio do dia 1)
- Itens, assuntos ou malucas novos: arquivo novo carregado depois dos outros, no `sw.js`, pergunta em `perguntas.js` e uma linha nova em `MM_DIARIO_POOLS` (`maisoumenozi/js/jogo.js`) com os totais, valendo a partir de amanhã
- `maisoumenozi/js/jogo.js`: regras, pontos e combo, sem tela (testado em `tests/maisoumenozi.test.js`); `textos.js` (três idiomas e frases); `app.js` (telas, relógio, som e efeitos)

**Online**: salas com código (até 10), cada um no seu celular e com a sua skin; todo mundo responde a mesma comparação
(15 segundos) e quem acerta pontua (a maluca vale 2). `maisoumenozi/js/online.js`, testado em `tests/maiorzi-online.e2e.js`.

# Cravazi

Cada rodada tem uma pergunta com resposta em número ("Com quantos anos Mozart morreu?"). Quem chuta ouve **É MAIS** ou **É MENOS** e a faixa vai fechando ("Está entre 20 e 40"). Quem **cravar** o número exato pontua. Chute fora da faixa conhecida não vale. São três jeitos de jogar:

- **Cravazi do dia** (sozinho, com ranking): 5 perguntas, as mesmas para todo mundo, e até 10 chutes em cada. Cravou no 1º chute vale 10 pontos, no 10º vale 1; sem cravar, 0 (máximo de 50). O resultado vai uma vez para o ranking do dia (`cravazi_diario`, também no `ranking.html`), com o tempo pensando para desempatar. Depois dá para **treinar** com perguntas sorteadas, sem ranking.
- **Com a turma**: de 2 a 8 pessoas num celular só, passando de mão em mão. Um de cada vez; quem cravar leva 1 ponto e a rodada só acaba quando alguém crava. Quem começa muda a cada rodada. Depois de 5, 10 ou 15 rodadas, ganha quem tiver mais pontos.
- **Online**: as mesmas regras, cada um no seu celular. Sala com código de 5 letras e link de convite, até 8 pessoas. Como no Patozi, o aparelho do anfitrião roda a partida e manda o estado pelo Realtime; os outros mandam só o chute (ou "próxima rodada"). Quem sai na própria vez tem a vez passada; se o anfitrião sai, quem entrou primeiro assume.

Cada jogador tem uma **skin**, as mesmas do Topzi (as prontas por grupo e o editor "Personalizar"). Elas aparecem no placar, na vez, em quem cravou, no resultado e na sala online.

São 13 temas e mais de 230 perguntas difíceis, diferentes das do Patozi (o teste acusa pergunta com a mesma resposta e o mesmo assunto de uma carta do Patozi). O aparelho lembra as últimas 150 perguntas para não repetir logo.

Arquivos:
- `cravazi/data/perguntas-*.js`: os temas (`czTema({ id, nome, unidade, itens })`, cada item `[resposta inteira, "português", "English", "español", unidade?]`). Cada pergunta precisa fazer sentido sozinha (nada de "E a altura…?") e dizer como arredondar
- Perguntas novas: no fim de um tema ou em arquivo novo carregado depois dos outros (e no `sw.js`), com uma linha nova em `CZ_DIARIO_POOLS` (`cravazi/js/jogo.js`) valendo a partir de amanhã
- `cravazi/js/jogo.js`: regras, placar e Cravazi do dia, sem tela (testado em `tests/cravazi.test.js`); `textos.js` (três idiomas); `skins.js` (escolha de skin, com os bonecos de `topzi/js/avatars.js`); `sozinho.js` (Cravazi do dia, treino e ranking); `online.js` (salas); `app.js` (telas)
- Banco: `cravazi_salas`, `cravazi_sala_jogadores`, `cravazi_partidas` e `cravazi_diario` em `supabase/schema.sql`; teste de ponta a ponta em `tests/cravazi-online.e2e.js`
- Marca: `brand/cravazi-logo*.svg` e `brand/cravazi-simbolo*.svg` (um alvo)

## Nível e conquistas do Gamezi

`gamezi-conta.js` soma o que se joga em todos os jogos (partidas, desafios do dia, acertos) em XP e nível, e confere 12 conquistas. Algumas liberam itens do guarda-roupa do pato. Aparecem na página da conta e no portal (testado em `tests/gamezi.test.js`).

## Arquivos do Patozi

- `patozi/index.html` e `patozi/style.css`: telas e visual (mesmas cores, fonte e peças do Topzi)
- `patozi/data/temas.js`: os 23 temas e a função que cadastra as cartas; `patozi/data/cartas-*.js`: as cartas, em português, inglês e espanhol (419 em jogo); `patozi/data/aposentadas.js`: as cartas óbvias demais, que ficam fora do sorteio (as cartas são recordes, pesos, alturas e quantidades que ninguém sabe de cabeça)
- `patozi/js/jogo.js`: regras, computador e Pato do dia, sem tela (testado em `tests/patozi.test.js`)
- `patozi/js/partida.js` (partida na tela), `diario.js` (Pato do dia), `online.js` (salas), `conta.js` (banco e perfil na conta), `guarda-roupa.js` (vestir o pato; os itens e o desenho ficam em `visual.js`), `visual.js` (ícones, o pato, som e confete), `textos.js` (os três idiomas), `app.js` (liga tudo)
- As chaves do Supabase vêm do `topzi/js/config.js` (é o mesmo projeto)
- Banco: tabelas `patozi_*` no `supabase/schema.sql`
- Marca: `brand/patozi-logo*.svg`, `brand/patozi-simbolo*.svg` e `brand/patozi-og.png` (ver `brand.html`)

## Adicionar cartas

Crie um arquivo novo em `patozi/data/` (por exemplo `cartas-4.js`), carregado no `patozi/index.html` depois dos outros e incluído no `FILES` do `sw.js` (`patozi/data/cartas-4.js`). Dentro, use `pzCartas("tema", [[patos, resposta, "pergunta", "question", "pregunta"], ...])`; quando a resposta for um ano, ponha `"ano"` no fim. Depois, acrescente uma linha em `PZ_DIARIO_POOLS` (`patozi/js/jogo.js`) valendo a partir de amanhã, com o novo total de cartas, para o Pato do dia de hoje não mudar. O `npm test` confere tudo isso.

# Tamanhozi

Qual o tamanho de verdade? Aparece uma coisa de referência no tamanho certo (escura, com a medida) e outra do lado (vermelha)
num tamanho errado: monumentos, pessoas e monstros, animais, veículos, objetos e países. A pessoa aumenta ou diminui a vermelha
(alça do canto, arrastar no quadro, pinça, rodinha ou − e +) e confirma; aparece o contorno do tamanho real. Sozinho, em cheio vale
100 e cada vez que a área erra pelo dobro (ou pela metade) perde 50; dez rodadas no desafio do dia (igual para todos, com ranking)
ou na partida livre (com tema). Online, todo mundo ajusta a mesma coisa ao mesmo tempo (40 segundos por rodada) e quem chegar
mais perto leva 1 ponto.

- `tamanhozi/data/itens.js`: gerado por `ferramentas/gerar-tamanhozi.js`: animais do acervo "QGIS svg icons - Animal silhouettes"
  (domínio público); monumentos, veículos, objetos e pessoas desenhados no próprio gerador com as medidas reais (largura e altura)
- `tamanhozi/data/paises.js`: gerado por `ferramentas/gerar-tamanhozi-paises.js` a partir do Natural Earth (domínio público), cada
  país numa projeção de área igual centrada nele
- `tamanhozi/js/jogo.js`: regras, sem tela (testado em `tests/tamanhozi.test.js`); `textos.js`, `app.js` (telas) e `online.js`
  (salas, como no Cravazi; testado em `tests/tamanhozi-online.e2e.js`)
- Marca: `brand/tamanhozi-logo*.svg` e `brand/tamanhozi-simbolo*.svg`. O endereço antigo `mapazi/` leva para `tamanhozi/`

# Música e skins (todos os jogos)

- `gamezi-musica.js`: música de fundo feita no navegador (Web Audio), baixinha; liga/desliga em Configurações → Música.
- `gamezi-skins.js`: as skins prontas do Topzi no online do Datazi, do Tamanhozi e do Maiorzi (Topzi, Cravazi e Patozi já
  tinham as suas). A skin escolhida vale para os três.

# Emojizi, Contazi e Memorizi (jogos do kit)

- **Emojizi**: aparecem uns emojis e quatro alternativas; qual filme, desenho, série, história ou lugar eles contam?
- **Contazi**: contas de cabeça contra o relógio, digitando no teclado da tela; ficam mais difíceis a cada rodada.
- **Memorizi**: os quatro botões coloridos acendem numa sequência e você repete; a sequência cresce a cada rodada.

Nos três: acertou, de 50 a 100 pontos (quanto mais rápido, mais). **Desafio do dia** com 10 rodadas iguais para todo mundo,
semana e ranking; **partida livre** até errar 3 vezes, com recorde; **online** com salas, skin e todo mundo respondendo a mesma
rodada. **Temas** na partida livre e na sala online: Emojizi com 391 itens em 9 temas (filmes e histórias, personagens, lugares,
comidas, profissões, esportes, festas e datas, jogos e famosos), Contazi com 13 (tabuada, divisão, ordem das operações, porcentagem,
frações, potências e raízes, dobro e metade, dinheiro e troco, horas, números romanos, sequências…) e Memorizi com 13 (4 e 6 cores,
frutas, animais, números, notas musicais, setas, formas, caras, letras, clima, transportes e bolas). As telas e o online são de `gamezi-kit.js`/`gamezi-kit.css`; as rodadas, de `gamezi-rodadas.js`; cada jogo só tem as
regras (`js/jogo.js`), a rodada na tela (`js/app.js`) e o estilo dela. Testes: `tests/jogos-novos.test.js` e
`tests/jogos-novos-online.e2e.js`. Banco: `supabase/schema.sql` (roda de novo para atualizar).

# Fotozi, Censurazi e Corzi (jogos do kit)

Também são jogos do kit (`gamezi-kit.js`), com **desafio do dia** (10 rodadas e ranking; o dia 1 é 26/10/2026), **partida
livre** por tema até errar 3 vezes e **online** com salas e skin. Testes: `tests/jogos-fotozi-censurazi-corzi.test.js` e
`tests/jogos-novos-online.e2e.js`. Banco: `supabase/schema.sql` (roda de novo para atualizar).

- **Fotozi**: aparece só um pedacinho bem ampliado de uma foto (jogador de futebol, famoso, atleta, comida, fruta, bicho, lugar,
  carro ou instrumento). Cada chute errado (ou "abrir mais") afasta bastante a foto e a rodada vale 20 pontos a menos: são só 5
  etapas, de 100 (bem de perto) a 20 (a foto inteira). Enquanto digita, aparecem sugestões; vale apelido ("CR7") e errinho de digitação.
  São 873 fotos em 19 temas (jogadores, famosos, cantores e músicos, atores, atletas, gente da história, comidas, frutas, bebidas,
  animais, cachorros e pets, flores e plantas, lugares, carros, transportes, objetos, instrumentos, esportes e pinturas famosas). As fotos são as principais dos artigos da **Wikipédia em português** (licença livre, Wikimedia
  Commons): o jogo guarda só o título do artigo e o navegador busca a foto na hora, com o crédito no fim da rodada. Cada rodada
  leva duas fotos reserva do mesmo tema. **Todas as fotos são conferidas a olho**: um robô no GitHub Actions
  (`ferramentas/fotozi/verificar.py`) baixa as fotos, acha os rostos e monta folhas de conferência; a revisão
  (`ferramentas/fotozi/revisao.json`) diz onde o zoom começa (o rosto da pessoa, a cabeça do bicho) e tira as fotos estranhas
  (mapa, logo, desenho, montagem, foto de outra coisa); `node ferramentas/fotozi/gerar-focos.js` gera `fotozi/data/focos.js`.
  O ponto conferido fica no meio do quadro em cada etapa do zoom. No online o anfitrião escolhe 5, 10 ou 15 rodadas.
  - `fotozi/data/fotos-*.js`: `[título do artigo, "nome", "English"?, "español"?, "apelidos|aceitos"?]`; fotos novas no FIM e uma
    linha nova em `FZ_DIARIO_POOLS` (`fotozi/js/jogo.js`) valendo a partir de amanhã.
- **Censurazi**: cada carta tem uma palavra e 5 **proibidas**. Sozinho e online, elas viram **dicas** da palavra secreta: aparece uma de cada vez
  e cada erro mostra a próxima (100, 88, 76, 64, 52 e 40 pontos; com todas, aparece a primeira letra). **Na mesa** é o jogo clássico
  com a turma num celular só: de 2 a 4 times, um explica a palavra sem falar as proibidas e o time adivinha antes de acabar o tempo
  (60, 90 ou 120 s); acertou +1, pulou 0, falou proibida −1. São 520 cartas em 20 temas, nos 3 idiomas (o teste confere que
  nenhuma dica entrega a palavra, que nada se repete e que nenhuma resposta tem parênteses).
  - `censurazi/data/cartas-*.js`: `[tema, "palavra|5 proibidas", "word|…", "palabra|…"]`, as proibidas da mais vaga para a mais
    óbvia; cartas novas no FIM e linha nova em `CS_DIARIO_POOLS`. O "Na mesa" fica em `censurazi/js/mesa.js` (telas próprias no kit
    com `GZ.extra`).
- **Corzi**: o nome de uma cor pintado com outra tinta ("AZUL" em vermelho). A rodada pede a **COR** da tinta ou o que está
  **ESCRITO**, e a pessoa toca na alternativa certa; quanto mais rápido, mais pontos (50 a 100), como no Kahoot. Fica mais difícil a
  cada rodada (mais cores, menos tempo e alternativas pintadas para confundir). Modos: misto, só a cor e só a palavra. No online
  todo mundo vê a mesma ao mesmo tempo e o anfitrião escolhe 10, 20 ou 30 rodadas (`GZ.quantias` do kit).
