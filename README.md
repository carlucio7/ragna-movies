# Ragna Movies

Faça filmes de Ragnarok Online que o próprio jogo exibe. Você monta a cena (mapa, personagens, monstros, falas, habilidades,
efeitos), vê a prévia na hora e grava um replay `.rrf`. O jogo abre o arquivo e roda o filme.

**[Abrir o Ragna Movies](https://carlucio7.github.io/ragna-movies/)** (Chrome, Edge ou Firefox, no computador)

## Duas maneiras de criar

- **No editor:** escolha o mapa, ponha gente em cena, clique no que cada um faz e grave.
- **Com o Claude:** conte a história em palavras e ele monta o filme.
  1. Baixe a extensão: [ragna-movies.mcpb](https://carlucio7.github.io/ragna-movies/ragna-movies.mcpb).
  2. Abra o arquivo com o aplicativo do Claude para Windows ou Mac e confirme a instalação. Se ele não abrir sozinho:
     Configurações > Extensões > Configurações avançadas > Instalar extensão.
  3. Numa conversa, peça: "Crie um filme no Ragna Movies em que…".

  O que o Claude faz abre no editor, e o que você salva no editor o Claude lê.

  No Claude Code: descompacte o `.mcpb` (é um zip) numa pasta e rode
  `claude mcp add ragna-movies -- node <pasta>/mcp/servidor.mjs`. Precisa do Node 18 ou mais novo.

## O que é bom saber

- Os mapas e as figuras vêm do seu Ragnarok instalado (`data.grf`). Nenhuma arte do jogo é distribuída aqui, e o jogo só é
  lido, nunca alterado.
- O editor não manda nada para a internet. A extensão roda no seu computador; as imagens das cenas que o Claude pede para
  conferir entram na sua conversa com ele.
- Todo filme começa com um aviso de que é um replay sintético. Não use para fingir que algo aconteceu.
- Os replays valem para a versão atual do jogo no servidor LATAM. Depois de uma atualização grande, grave o filme de novo.

O código legível do editor e da extensão vai dentro do `.mcpb`, nas pastas `src` e `mcp`.

Licença: GPL-3.0-or-later. Ragnarok Online pertence à Gravity; este projeto não tem ligação com ela nem com a Anthropic.
