# Auditoria anterior à implementação

Base: `main`, commit `c89310845ecd6bdb541edd0b510a30cf21f43039` (v5). Trabalho isolado em `feat/education-learning-exams-mentoring`. O inventário de arquivos e os módulos de execução, estudo, autenticação, persistência e testes foram examinados antes das alterações.

## Estrutura e tecnologias existentes

| Área         | Implementação encontrada                                                                             | Decisão                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Aplicação    | Next.js 16 App Router, React 19, TypeScript estrito, Node                                            | Preservar rotas e build webpack existente                                                                                                    |
| Interface    | `Arena`, `GameHeader`, `LearnPage`, `CareerPage`, SVG `StudyBoard`, Lucide, Tailwind 4 e CSS global  | Acrescentar área educacional à Academia; reutilizar paleta, componentes e SVG                                                                |
| Matemática   | `lib/graph`, `lib/study`: Dijkstra, Kruskal, coloração, percursos, fluxo, DAGs e provas construtivas | Reaproveitar gerador/validador de Euler/Hamilton e funções adequadas; criar representações com multiplicidade e motor de etapas independente |
| Estudo       | Dez capítulos, 63 fases de carreira; 21 tipos de missão no treino livre                              | Manter; nova trilha começa pelos fundamentos antes dos algoritmos                                                                            |
| Contas       | E-mail/senha com scrypt, recuperação por chave, sessões opacas revogáveis; Auth.js/GitHub opcional   | Reutilizar identidade e cookies; nenhuma autenticação paralela                                                                               |
| Persistência | Turso/libSQL, Drizzle, migrações SQL incrementais, seis migrações até `0005`                         | Acrescentar `0006`, sem alterar tabelas de usuários ou partidas                                                                              |
| Multiplayer  | Salas HTTP persistentes, chat temporário, revanches e validação no servidor                          | Preservar, fora da expansão educacional                                                                                                      |
| Operação     | Vercel Node, `vercel.json`, `.env.example`, GitHub Actions                                           | Manter produção intacta durante revisão; teste local isolado                                                                                 |
| Testes       | Node test runner via tsx; 67 testes anteriores, incluindo contas e partidas HTTP                     | Ampliar com testes matemáticos, convidados e monitoria; serializar arquivos que compartilham o banco local                                   |
| Engenharia   | Doze documentos em `docs/engineering`, templates de issue/PR e Project existente                     | Complementar com contratos, guia e rastreabilidade educacionais                                                                              |

Não havia script ou configuração de lint. A verificação de tipos usa `tsc --noEmit`; não foi adicionada uma ferramenta de lint apenas para aparentar cobertura. Fontes/dados de configuração locais não foram publicados. O repositório também contém dependências e auxiliares legados de Workers/Vite: a execução ativa é Next.js; a limpeza desses itens fica fora desta alteração.

## Lacunas resolvidas

O treino anterior dependia de missões específicas, sem uma trilha de fundamentos, simulado configurável, contratos gerais de etapas reproduzíveis ou turmas com autorização por responsável. A nova camada separa conteúdo, representação matemática, questões, histórico, execução de algoritmos e serviços de monitoria. A interface mantém as funcionalidades anteriores acessíveis.

## Cuidados de integração

1. Código de turma concede associação; não concede acesso às respostas dos colegas.
2. Respostas de avaliações são corrigidas no servidor, com configuração e enunciados congelados por sessão.
3. Dados locais de convidados nunca são promovidos a resultados avaliativos de uma turma.
4. Testes HTTP e avanço artificial de prazos usam exclusivamente SQLite em arquivo ignorado pelo Git.
5. A migração de produção e o merge não fazem parte da execução automática desta branch.
