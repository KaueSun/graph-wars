# Graph Wars

Jogo de Teoria dos Grafos em português: seis modos, duelos privados 1v1, convidados, perfis com nomes repetidos e ranking. Next.js, TypeScript, Tailwind, SVG, Auth.js e Turso/libSQL. Preparado para Vercel com servidor Node; não exige Cloudflare Workers nem D1.

## Publicar na Vercel

1. Crie um banco [Turso](https://docs.turso.tech/sdk/ts/quickstart) e obtenha a URL e um token com permissão de escrita. Todas as instâncias do jogo precisam usar o mesmo banco remoto.
2. Importe `KaueSun/graph-wars` na Vercel. O arquivo `vercel.json` configura instalação e build.
3. Configure `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` nas variáveis de ambiente da Vercel, nos ambientes desejados. Não use SQLite em arquivo na Vercel: o armazenamento local não é compartilhado nem persistente entre funções.
4. Em uma máquina de confiança, configure essas mesmas variáveis e execute `npm ci` e `npm run db:migrate`. As migrações são incrementais e transacionais; repetir o comando não apaga dados. Execute a migração antes da primeira publicação. O build não altera o banco.
5. Publique. Para testar: dois navegadores ou dispositivos, **Duelo**, criar sala como convidado e compartilhar o convite. Abas normais no mesmo navegador compartilham a identidade; use janela anônima para o segundo jogador.

O solo funciona sem banco. Convidados online, perfis e ranking exigem banco configurado e migrado. Uma implantação sem essas variáveis não oferece multiplayer operacional. Não há sincronização automática dos dados da instalação anterior no Sites; o banco Turso começa vazio. O endereço antigo permanece na versão anterior até uma migração/publicação própria.

### OAuth opcional

O login gerenciado pelo Sites não acompanha o código fora daquela hospedagem. Nesta versão, Auth.js usa GitHub OAuth com sessão JWT assinada. Convidados continuam disponíveis sem configurar OAuth.

- Crie uma [OAuth App GitHub](https://authjs.dev/guides/configuring-github).
- Callback: `https://SEU-DOMINIO/api/auth/callback/github`.
- Configure na Vercel: `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` e `AUTH_SECRET` (segredo aleatório, pelo menos 32 bytes, gerado por exemplo com `npx auth secret`).
- Use um domínio estável para testes OAuth e registre o callback exato. Configure credenciais separadas para ambientes distintos quando necessário.
- Sem essas variáveis, a tela de login explica que o acesso por conta ainda não foi configurado e oferece jogar como convidado.

Não coloque tokens em variáveis `NEXT_PUBLIC_*`, commits ou mensagens. Use `.env.example` como referência.

## Executar localmente

Node.js 22.13+ e npm. Copie `.env.example` para `.env.local`. Para um banco local de testes, configure `TURSO_DATABASE_URL=file:./work/local.db`, deixe o token vazio e crie a pasta `work`. Esse banco fica ignorado pelo Git.

```sh
npm ci
npm run db:migrate
npm run dev
```

Abra `http://localhost:3000`. Para verificar a versão de produção: `npm run build` e `npm start`.

## Desafios e dificuldade

- Iniciante: 6–8 vértices, poucas ligações adicionais, pesos 1–9.
- Intermediário: 9–11 vértices, mais alternativas, pesos 1–16.
- Avançado: 12–14 vértices, redes mais densas, pesos 1–25.

Cada modo deriva sua própria sequência pseudoaleatória da semente. Há árvores de base aleatórias, três famílias de disposição com variação de posições, objetivos variáveis e diferentes quantidades de conexões. O labirinto sorteia chave e salas bloqueadas com percurso acessível garantido. Euler preserva a paridade dos graus e varia circuitos/caminhos; Hamilton inclui um percurso testemunha para garantir solução. Dificuldade aumenta também ciclos e alternativas.

Solo normal usa novas sementes por rodada; diários usam data de São Paulo e duelos compartilham a semente do servidor. Aleatoriedade não substitui validação: Dijkstra, Kruskal, coloração exata DSATUR, BFS, Hierholzer e busca hamiltoniana verificam as soluções. As regras do gerador são versão 3; sementes de versões anteriores podem gerar desafios diferentes.

## Interface e desempenho

Lobby de missões, grafo arrastável com teclado/toque, zoom, campo ampliável com rolagem, indicadores de custo e cronômetro. Telas secundárias carregam sob demanda. As salas consultam o servidor a cada segundo durante a partida, a cada dois segundos na espera e a cada dez segundos com a aba oculta. Não há dependência de WebSocket persistente em funções Vercel.

Fontes e ilustrações são locais; efeitos sonoros opcionais começam desligados; animações respeitam movimento reduzido. Histórico e XP solo ficam no navegador. O ranking e as vitórias de duelos são persistidos pelo servidor. Nomes iguais são permitidos; identidade e autorização usam IDs, nunca o nome.

### Música da arena

O ícone de nota musical no cabeçalho abre três trilhas instrumentais originais: **Nexus**, **Órbita de Dijkstra** e **Cores do Infinito**. Melodias percorrem transições entre notas como vértices de um grafo, com piano sintetizado, arpejos, marimba e camadas de atmosfera. Não há arquivos externos de áudio nem assinaturas de streaming.

Música e efeitos têm botões e volumes independentes. A primeira visita começa silenciosa; preferências ficam neste navegador. Quando já ativada, a música pode retomar após a primeira interação, conforme a política de áudio do navegador. Ela pausa com a aba oculta e para ao fechar o jogo. Os controles funcionam por toque ou teclado; Escape fecha o painel.

## Verificações

```sh
npm test
npm run typecheck
npm run build
```

Para incluir a integração, mantenha o servidor local com banco migrado em execução e defina `GRAPH_WARS_TEST_URL=http://127.0.0.1:3000` antes de `npm test`. Nunca rode esse teste contra o banco de produção: ele cria convidados e partidas.

Os testes cobrem algoritmos independentes, 1.800 amostras de variedade em todos os modos/níveis, 900 desafios de percursos, IDs distintos com nomes iguais, proteção de origem, autorização das salas, pontuação do servidor e um único vencedor em envios simultâneos.

Torneios online com várias rodadas, matchmaking e sincronização do histórico solo entre dispositivos continuam como próximos incrementos. Hoje o multiplayer oferece salas privadas de uma rodada.
