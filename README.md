# Graph Wars

**Aplicação oficial:** https://graph-wars-rouge.vercel.app/ · **[Engenharia de software](docs/engineering/README.md)**

## Comece pelo estudo

A página inicial reúne **Aprender** (aulas e trilhas), **Praticar** (exercícios e provas), **Laboratório** (algoritmos passo a passo) e **Monitoria** (turmas e atividades). **Meu progresso** abre o histórico educacional. **Desafios e Batalhas** e o menu **Jogar** mantêm o acesso à arena; salas, missão diária e ranking continuam disponíveis.

Os endereços `/?view=learn&tool=learn`, `/?view=learn&tool=exams`, `/?view=learn&tool=simulator` e `/?view=learn&tool=mentor` abrem as quatro áreas diretamente. O lobby está em `/?view=arena`; `/?view=daily` e `/?view=history` também aceitam recarregamento. A organização preserva o tema roxo e não exige cadastro para experimentar aulas e exercícios.

## Evolução educacional — em revisão

**[Documentação da plataforma educacional](docs/education/README.md)** · **[Guia do aluno e monitor](docs/education/guide.md)** · **[Validação e limitações](docs/education/validation.md)**

Em **Academia → Plataforma de estudos**, esta branch acrescenta seis módulos/32 aulas, exercícios visuais com dicas, simulados configuráveis, BFS/DFS/Dijkstra/Prim/Kruskal passo a passo e monitoria com turmas, listas compartilhadas, apresentação e diagnóstico baseado em respostas reais. O progresso sincroniza na conta existente; convidados podem estudar e praticar no navegador. Carreira e arena permanecem disponíveis.

A migração **`0006_educational_platform.sql`** é obrigatória antes de implantar esta evolução. Para testar o PR na Vercel, configure um banco Preview separado e migrado. Nenhuma migração de produção é executada pelo build. A versão publicada no endereço oficial só muda após revisão, merge e publicação.

Plataforma de apoio a estudantes de Teoria dos Grafos. Carreira por dez aulas, fases progressivas, explicações opcionais, conquistas, corrente diária de elos e amizades. Cadastro por e-mail e senha, GitHub opcional e prática como convidado. Os detalhes de versões anteriores abaixo são mantidos para operação da arena.

## Contas e carreira (v5)

Execute `npm run db:migrate` antes de publicar a versão v5. Não há nova variável obrigatória além do Turso já configurado. O cadastro por e-mail não depende de AUTH_SECRET nem de provedor externo; a recuperação utiliza uma chave entregue uma única vez no cadastro, e renovada a cada recuperação. Não há envio de e-mail nem verificação da propriedade do endereço. GitHub e e-mail são identidades separadas, sem vinculação automática.

A carreira está em **Academia → Minha carreira**. O treino anterior permanece em **Treino livre e circuito**. Fases e conquistas da carreira sincronizam na conta; como convidado, ficam no navegador e não são importadas para a conta. XP é o melhor resultado por fase (100/200/300); repetir é permitido e mantém o elo diário. A vitrine e os pedidos de amizade ficam no perfil.



Jogo de Teoria dos Grafos em português: seis modos, salas privadas para 2–8 jogadores, convidados, perfis com nomes repetidos e ranking. Next.js, TypeScript, Tailwind, SVG, Auth.js e Turso/libSQL. Preparado para Vercel com servidor Node; não exige Cloudflare Workers nem D1.

## Publicar na Vercel

1. Crie um banco [Turso](https://docs.turso.tech/sdk/ts/quickstart) e obtenha a URL e um token com permissão de escrita. Todas as instâncias do jogo precisam usar o mesmo banco remoto.
2. Importe `KaueSun/graph-wars` na Vercel. O arquivo `vercel.json` configura instalação, build e funções em São Paulo (`gru1`), próximas do banco utilizado nesta instalação. Ao mudar o banco de região, ajuste também essa configuração.
3. Configure `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` nas variáveis de ambiente da Vercel, nos ambientes desejados. Não use SQLite em arquivo na Vercel: o armazenamento local não é compartilhado nem persistente entre funções.
4. Em uma máquina de confiança, configure essas mesmas variáveis e execute `npm ci` e `npm run db:migrate`. As migrações são incrementais e transacionais; repetir o comando não apaga dados. Execute a migração antes da primeira publicação. O build não altera o banco.
5. Publique. Para testar: dois navegadores ou dispositivos, **Salas**, criar sala como convidado e compartilhar o convite. Abas normais no mesmo navegador compartilham a identidade; use janela anônima para outro jogador. O anfitrião inicia a rodada quando houver pelo menos dois participantes.

O solo funciona sem banco. Convidados online, perfis e ranking exigem banco configurado e migrado. Uma implantação sem essas variáveis não oferece multiplayer operacional. Dados não são importados automaticamente de outras instalações.

### OAuth opcional

O login gerenciado pelo Sites não acompanha o código fora daquela hospedagem. Nesta versão, Auth.js usa GitHub OAuth com sessão JWT assinada. Convidados continuam disponíveis sem configurar OAuth.

- Crie uma [OAuth App GitHub](https://authjs.dev/guides/configuring-github).
- Callback: `https://SEU-DOMINIO/api/auth/callback/github`.
- Configure na Vercel: `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` e `AUTH_SECRET` (segredo aleatório, pelo menos 32 bytes, gerado por exemplo com `npx auth secret`).
- Use um domínio estável para testes OAuth e registre o callback exato. Configure credenciais separadas para ambientes distintos quando necessário.
- Sem as variáveis OAuth, a opção GitHub fica indisponível. O cadastro por e-mail/senha continua funcionando com o banco configurado e migrado; jogar como convidado permanece disponível.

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

### Salas persistentes e revanches

- O mesmo código e os participantes permanecem após o resultado. O anfitrião inicia cada rodada ou revanche, com nova semente e placar zerado. A sala dura até 24 horas; sair dela é uma ação explícita.
- Capacidade configurável de 2 a 8 pessoas e prazo de 30 a 900 segundos (padrão: 180). A contagem de três segundos precede o início. Configurações alteradas durante a partida valem para a próxima rodada; semente, modo, dificuldade e prazo atuais são imutáveis.
- Soluções aceitas encerram somente a participação de quem enviou. O resultado é decidido quando todos encerram ou no prazo final. No **caminho mínimo multiplayer**, qualquer caminho simples válido entre início e destino é aceito, mesmo sem ser ótimo. Vence o menor custo enviado; o tempo em milissegundos só desempata custos iguais. Os pontos são `arredondar(pontuação máxima do nível × custo ótimo ÷ custo enviado)`, no mínimo 1, sem bônus de tempo ou desconto por tentativas nesse modo. O custo é calculado no servidor e aparece no resultado final; dados dos adversários ficam ocultos durante a rodada. A rota aceita fica definitiva. O solo continua exigindo o mínimo. Nos demais modos multiplayer, a validação e a comparação por pontuação/tempo permanecem iguais.
- Igualdade exata dos critérios dá empate. Quem não conclui no prazo fica sem pontos. O ranking só recebe o vencedor após o resultado definitivo, uma vez por rodada. A migração `0004_competitive_path_cost.sql` acrescenta o custo às participações sem alterar vitórias anteriores. Rodadas ainda abertas com envios da versão anterior normalizam esses envios como rotas ótimas, pois a regra anterior só aceitava o mínimo.
- Entradas durante a rodada são de espectadores, que participam da próxima. Quem sai sem concluir encerra sua participação, sem travar os demais. Uma solução já registrada permanece no resultado se seu autor sair.
- Só o anfitrião altera configurações, inicia rodadas e bane membros. O banimento vale para a identidade naquela sala, impede leitura, chat e reentrada, e desclassifica a participação se a rodada ainda estiver em andamento. Convidados são identificados pela sessão do navegador. Ao sair, o anfitrião transfere a sala ao membro ativo mais antigo; uma sala vazia expira.
- Chat restrito a membros, sem HTML executável. Até 280 caracteres por mensagem, intervalo de 1,5 segundo entre envios por jogador, últimas 50 mensagens e validade de duas horas. O conteúdo expirado deixa de ser retornado; a remoção física é feita oportunisticamente ao criar salas ou enviar mensagens.

Atualizações desta versão exigem aplicar `npm run db:migrate` **antes** do deploy. A migração adiciona tabelas sem apagar perfis ou vitórias anteriores. Convites anteriores ainda válidos são trazidos para o novo lobby, mantendo os participantes e o código; uma rodada que estava em andamento precisa ser iniciada novamente após recarregar a página.

Lobby de missões, grafo arrastável com teclado/toque, zoom, campo ampliável com rolagem, indicadores de custo e cronômetro. Telas secundárias carregam sob demanda. As salas consultam o servidor a cada segundo durante a partida, a cada dois segundos na espera e no resultado e a cada dez segundos com a aba oculta. Não há dependência de WebSocket persistente em funções Vercel.

Fontes e ilustrações são locais; efeitos sonoros opcionais começam desligados; animações respeitam movimento reduzido. Histórico e XP solo ficam no navegador. O ranking e as vitórias de duelos são persistidos pelo servidor. Nomes iguais são permitidos; identidade e autorização usam IDs, nunca o nome.

### Música da arena

O ícone de nota musical no cabeçalho abre três trilhas instrumentais originais: **Nexus**, **Órbita de Dijkstra** e **Cores do Infinito**. Melodias percorrem transições entre notas como vértices de um grafo, com piano sintetizado, arpejos, marimba e camadas de atmosfera. Não há arquivos externos de áudio nem assinaturas de streaming.

Música e efeitos têm botões e volumes independentes. A primeira visita começa silenciosa; preferências ficam neste navegador. Quando já ativada, a música pode retomar após a primeira interação, conforme a política de áudio do navegador. Ela pausa com a aba oculta e para ao fechar o jogo. Os controles funcionam por toque ou teclado; Escape fecha o painel.

## Verificações

A [revisão de responsividade](docs/qa/responsiveness.md) registra as larguras testadas, fluxos, limitações e capturas antes/depois. A matriz cobre 88 combinações de páginas e resoluções, além dos testes funcionais abaixo.

A [revisão complementar](docs/qa/responsiveness-followup.md) documenta a compactação da Academia, os atalhos das salas, novos ajustes de toque e a correção da ampliação de grafos com animações.

```sh
npm test
npm run typecheck
npm run build
```

Para incluir a integração, mantenha o servidor local com banco migrado em execução e defina `GRAPH_WARS_TEST_URL=http://127.0.0.1:3001` e `GRAPH_WARS_TEST_DATABASE_URL=file:./work/persistent-rooms-test.db` antes de `npm test`. O servidor deve usar esse mesmo banco local em `TURSO_DATABASE_URL`. Nunca use o banco de produção: o teste cria convidados e partidas e avança prazos diretamente no banco isolado.

Os testes cobrem algoritmos independentes, 1.800 amostras de variedade em todos os modos/níveis, 900 desafios de percursos, IDs distintos com nomes iguais, proteção de origem, autorização das salas, pontuação do servidor, revanches, concorrência de entrada e envio, prazos, banimento, transferência de anfitrião, limites do chat e preservação de dados na migração. O resultado de cada rodada é contabilizado uma única vez; empates exatos não concedem uma vitória no ranking.

Torneios com chaves, matchmaking público e sincronização do histórico solo entre dispositivos continuam como próximos incrementos. As salas já suportam várias rodadas com revanche, administração do anfitrião e chat temporário.

## Academia para estudar jogando

Acesse **Academia** no menu ou `/?view=learn`. São 21 missões solo inspiradas nos dez conjuntos de slides do curso. As seis frentes da prova têm prioridade: Dijkstra, coloração, grafos direcionados, ordenação topológica, fluxo e Hamiltoniano.

O jogador executa etapas, preenche a tabela de distâncias, monta ordens, colore elementos, traça caminhos residuais, calcula gargalos e constrói certificados. O treino livre oferece teoria, dicas e explicações dos erros. O circuito da prova sorteia uma missão por frente, dura 15 minutos e não oferece dicas; não estima a nota escolar. Seus pontos são próprios da academia.

O progresso e a revisão por erros/dicas ficam neste navegador, separados entre convidado e conta. Não sincronizam entre aparelhos. Sementes, dificuldade e resultados das últimas 200 conclusões ficam salvos; o limite evita crescimento ilimitado do armazenamento. Os PDFs e imagens pessoais não são enviados ao repositório nem necessários para jogar. Veja a cobertura e as convenções em [docs/study-coverage.md](docs/study-coverage.md).

Os desafios didáticos usam redes pequenas (em geral 5–8 vértices) para manter tabelas, provas e colorações legíveis no celular. Alguns contraexemplos usam famílias estruturadas, com rótulos e disposição sorteados, para preservar a propriedade estudada. Isso não altera os geradores nem as regras competitivas das salas.
