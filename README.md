# Graph Wars

Jogo em português com seis modos solo, duelos por convite, convidados, login OAuth com ChatGPT e perfis com nomes repetidos permitidos.

## Experiência de jogo

Lobby com seleção de missões e dificuldade, cenário vetorial animado e acesso direto à arena. A partida coloca o grafo no centro, com vértices em plataformas, conexões neon, cronômetro e custo da jogada. O resultado mostra pontuação, conquistas e animação de vitória.

O botão de som ativa efeitos sintetizados de seleção, início de partida, erro e vitória. A preferência fica neste navegador; o áudio começa desligado. Fontes e ilustrações são locais. A interface adapta a arena e os controles ao celular e respeita a preferência por movimento reduzido.

## Jogar

A arena solo funciona sem login: escolha a missão e pressione **Jogar agora**. Para disputar, abra **Duelo**, escolha seu nome de convidado ou entre com ChatGPT, crie uma sala e compartilhe o convite. O adversário também pode jogar como convidado.

- O mesmo grafo, dificuldade e objetivo são usados pelos dois jogadores.
- Há uma contagem de três segundos após a entrada do segundo jogador.
- O servidor valida soluções, mede o tempo e concede a vitória por uma atualização condicional atômica. Apenas um jogador vence, mesmo com envios simultâneos.
- O placar é sincronizado a cada segundo por consultas HTTP. Esta versão hospedada não usa Socket.IO ou Supabase Realtime; utiliza o próprio servidor do Site e D1. Um transporte WebSocket/Socket.IO pode ser acrescentado sem alterar a validação autoritativa.
- Convites têm oito caracteres e expiram em dez minutos. Sair da sala cancela partidas em andamento, sem conceder pontos.
- Ranking semanal e temporada mensal somam somente vitórias de duelos verificadas pelo servidor. Histórico e XP solo continuam locais.

## Login, perfis e convidados

- OAuth com ChatGPT é gerenciado pela hospedagem Sites. O aplicativo não coleta senhas nem implementa um segundo fluxo OAuth.
- IDs estáveis do provedor identificam as contas. **`display_name` não tem restrição de unicidade**: pessoas diferentes podem usar o mesmo nome, inclusive no ranking.
- Perfis autenticados ficam em D1 e acompanham a conta entre dispositivos. Só o dono pode editar seu perfil.
- Convidados recebem uma identidade própria, sem cadastro, por cookie `HttpOnly`, `SameSite=Lax` e `Secure` em HTTPS. O banco armazena apenas o hash do token da sessão. Ela dura até trinta dias.
- O nome do convidado pode ser alterado na aba Perfil e não precisa ser único.
- Escritas validam origem e conteúdo JSON. Pessoas fora de uma sala não podem ler ou enviar soluções nela.
- O perfil e o histórico local de contas OAuth são separados dos dados de convidados neste navegador.
- O Site deve estar público para permitir convidados sem login. As rotas de perfil e sala continuam aplicando autorização individual.

## Modos

1. **Caminho mínimo:** Dijkstra, pesos positivos e rotas ótimas alternativas aceitas.
2. **Árvore geradora mínima:** Kruskal/Union-Find, sem ciclos e com custo mínimo. Árvores ótimas alternativas são aceitas.
3. **Coloração:** conflitos visuais e mínimo de cores verificado por DSATUR com retrocesso exato.
4. **Labirinto:** colete a chave, evite salas bloqueadas e alcance a saída no menor número de passos. BFS valida o percurso e há uma demonstração comparativa de BFS/DFS.
5. **Percurso euleriano:** caminhos e circuitos, percorrendo todas as arestas uma vez. O gerador preserva as condições de paridade; a solução de referência usa Hierholzer.
6. **Desafio hamiltoniano:** visite todos os vértices uma vez, com origem e destino definidos. A geração garante uma solução e a busca de referência usa retrocesso em grafos pequenos.

Todos os modos usam SVG com arraste, zoom, teclado e toque. Os desafios diários usam sementes reproduzíveis e data em `America/Sao_Paulo`. O circuito solo mantém três rodadas: caminho mínimo, árvore mínima e coloração.

## Pontos

Base de 1.000, bônus de dificuldade de 0/250/500 e até 300 de velocidade (menos 2 por segundo). Dicas solo custam 100; cada validação incorreta custa 50. Mínimo de 100. No duelo não há dicas; tempo e pontuação enviados pelo cliente são ignorados.

## Executar localmente

Requer Node.js 22.13 ou superior, npm e Git. O projeto usa TypeScript, React, Tailwind CSS e as convenções do Next.js App Router, executadas por Vinext para hospedagem em Cloudflare Workers.

```sh
npm ci
npm run build
```

Aplique **uma única vez e na ordem** as migrações ainda não aplicadas ao banco local:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_tearful_barracuda.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_free_eternity.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_nappy_the_call.sql
npm run dev -- --host 127.0.0.1
```

O endereço local é `http://127.0.0.1:5173/`. Somente no desenvolvimento, o botão ChatGPT usa a identidade de teste `Seedy`. Essa simulação não é incluída na publicação; a hospedagem gerencia o OAuth real.

Para testar dois convidados no mesmo computador, use `127.0.0.1` em uma sessão e `localhost` na outra, ou use perfis de navegador distintos. Abas normais no mesmo domínio compartilham a identidade por cookie.

## Verificar

```sh
npm test
npm run typecheck
npm run build
```

O teste de integração usa o servidor local em execução. No PowerShell:

```powershell
$env:GRAPH_WARS_TEST_URL='http://127.0.0.1:5173'
npm test
```

Os testes cobrem referências independentes em 150 grafos dos modos originais, solubilidade de 900 desafios dos novos modos, nomes duplicados, autorização, proteção de origem, sessões de convidados, envios simultâneos, ranking e pontuação calculada pelo servidor.

## Organização

- `lib/graph.ts` e `lib/challenges.ts`: núcleo matemático e geradores.
- `lib/profile.ts`: validação de nomes e proteção de origem.
- `lib/duel.ts`: formato de soluções e avaliação autoritativa.
- `lib/server/`: sessões de convidados, salas e operações atômicas.
- `app/api/`: perfis, convidados, salas e ranking.
- `db/schema.ts` e `drizzle/`: esquema e migrações incrementais D1.
- `components/`: arena, perfil, duelos, exploração BFS/DFS e SVG.

## Publicação e próximos incrementos

Esta versão precisa de servidor Worker e banco D1; não é mais uma exportação estática. O fluxo Sites provisiona o banco e aplica as migrações ao publicar. Credenciais e sessões locais não fazem parte do código-fonte.

Torneios online com várias rodadas, matchmaking público, recompensas de temporada e sincronização do histórico solo entre dispositivos permanecem como próximos incrementos. Hoje são oferecidos duelos privados de uma rodada e ranking persistente de duelos.
