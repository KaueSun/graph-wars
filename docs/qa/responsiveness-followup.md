# Responsividade e animações — revisão complementar

Data: 23/11/2026. Base: `main` em `87ea543`, com as animações do PR #11 (`162dd2b`). Esta revisão complementa [a primeira auditoria](responsiveness.md); não atribui seus ajustes anteriores a esta entrega.

## Problemas encontrados e correções

- A página inicial passa a seguir a organização educacional confirmada pelo usuário: Aprender, Praticar, Laboratório, Monitoria e Meu progresso, com Desafios e Batalhas em posição secundária. Os cards abrem funcionalidades existentes, sem métricas inventadas. A paleta roxa, tipografia e efeitos do jogo foram preservados. Um único menu principal agora inclui Início; os seis alvos continuam acima de 44 px em 320 px.
- As seções compartilham um contrato de navegação tipado. O endereço acompanha a seção, incluindo diária e histórico; a primeira renderização usa o parâmetro validado pelo servidor. Recarregar a diária preserva a semente diária e a dificuldade intermediária. A seleção de ferramenta pela página inicial também sobrevive ao recarregamento.
- A Academia acumulava dois menus altos em celulares. As categorias passaram a duas colunas com texto de 13 px. As cinco ferramentas usam uma única faixa rolável no próprio menu, com rótulos sem quebra e indicador ativo. Teclado e rolagem dão acesso a todas as opções. Um `ResizeObserver` mantém a ferramenta selecionada visível ao redimensionar, sem mover a página nem reiniciar a atividade; é desconectado ao desmontar.
- As salas exigiam percorrer toda a configuração para chegar ao campo do convite. Atalhos reais levam aos formulários de criação e entrada, com destino focável e margem para o cabeçalho. Campos usam duas colunas de 380 a 640 px; abaixo disso, uma coluna preserva a largura dos rótulos e entradas.
- Dificuldade, dica, atualização do ranking, manual e link de XP tinham áreas de toque menores que 44 px. Os controles foram ampliados. A paleta aceita quebra de linha. O texto do link de XP pode quebrar e o card pode encolher, corrigindo a causa do transbordamento observado em 320 px após ampliar sua fonte.
- Explicações do modal de ajuda usavam fontes pequenas e pouco contraste. Agora usam 13 px, títulos de 14 px e texto mais claro, mantendo rolagem interna.
- O conteúdo usava o recuo seguro esquerdo nos dois lados. Cada lado agora respeita sua própria área segura, inclusive no cabeçalho móvel.
- No painel ampliado, a opção de ajustar a visualização agora considera largura **e altura** disponíveis. O SVG mantém a proporção, enquanto o modo de exploração com zoom continua rolável.
- **Regressão visual das animações:** `animation-fill-mode: both` conservava um contexto de empilhamento após o efeito terminar. O grafo ampliado ficava atrás do cabeçalho mesmo com `position: fixed` e `z-index: 90`. Os efeitos agora terminam sem reter a camada; a ampliação foi verificada novamente em paisagem. Animações de ações, seleção e etapas permanecem disponíveis, respeitando movimento reduzido.

Não houve mudança em algoritmos, pontuação, banco, autenticação ou regras das salas. Nenhuma dependência foi adicionada. Não há ocultação global de overflow. A navegação principal continua única e fixa no rodapé de celulares.

## Arquivos

| Arquivo                                                                                  | Responsabilidade                                                         |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `app/responsive.css`                                                                     | Layout, alvos de toque, formulários, menus, legibilidade e áreas seguras |
| `app/motion.css`                                                                         | Término correto das animações, sem camada persistente                    |
| `components/EducationHome.tsx`, `app/home.css`                                           | Entrada educacional com ações reais e layout adaptativo                  |
| `components/Arena.tsx`, `components/GameHeader.tsx`, `app/page.tsx`, `lib/navigation.ts` | Início padrão, menu e endereços das seções                               |
| `app/layout.tsx`                                                                         | Carregamento dos estilos da página inicial                               |
| `components/DuelPage.tsx`                                                                | Atalhos para formulários reais                                           |
| `components/education/EducationHub.tsx`                                                  | Revelar ferramenta ativa no menu durante navegação e redimensionamento   |
| `components/GraphBoard.tsx`, `components/StudyBoard.tsx`                                 | Ajustar o SVG à altura disponível quando ampliado                        |
| `README.md`                                                                              | Acesso ao relatório complementar                                         |
| `docs/qa/responsive-followup-audit.json`                                                 | Medições de 96 combinações                                               |

## Validação

Navegador Chromium, banco SQLite local isolado. Matriz final de **96 combinações**: Início, Salas, Jogar, Perfil, Ranking, Aprender, Resolver Provas, Simulador, Monitoria, Progresso, Missão Diária e Histórico, nas larguras **320, 360, 375, 390, 430, 768, 1024 e 1440 px**, com altura de 844 px. A primeira passagem cobria 88 combinações; a matriz foi repetida e ampliada após a confirmação da nova organização inicial.

O registro aguarda a hidratação e o título de cada tela. Diária e histórico são abertos pelos botões reais. Para cada combinação são registrados largura útil, largura de rolagem, título e botões/controles superiores menores que 44 px. Controles dentro de `details` fechado são excluídos. Resultado: **zero overflow horizontal global e zero botões medidos abaixo de 44 px**. O teste não considera todo vértice SVG um botão de 44 px; há controles HTML alternativos e exploração local dos grafos.

Fluxos adicionais:

- No build de produção, o menu foi medido também em **600, 640, 641, 850, 1200 e 1201 px**, além das oito larguras da matriz: 14 larguras no total. Isso identificou rótulos comprimidos em 641 px e excedente de 2 px em 1201 px; os espaçamentos foram corrigidos. A medição final confirmou zero overflow global, zero rótulos recortados e seis alvos de pelo menos 44 px em todas as larguras. [Registro do menu](responsive-navigation-audit.json).
- Seis modos de jogo em 320 px: paleta, controles e dicas sem overflow global.
- Simulador na etapa 3: explicação e cinco pares de coordenadas preservados de 320 × 844 para 844 × 390. Ampliar/reduzir o grafo não perde a etapa.
- Grafo da diária: caminho A → K e os 11 pares de coordenadas preservados de 320 para 1440 px. Ajustar o painel ampliado não produz rolagem interna excedente no modo de visão completa. No simulador em 844 × 390, área e SVG ajustados mediram 807 × 255 px, sem excedente nas duas dimensões.
- Menu de ferramentas: ferramenta Progresso continua visível após desktop → celular; Tab permite sair do menu e alcançar os dados.
- Atalho de convite chega ao formulário real; alvo recebe foco e permanece acessível acima da navegação inferior.
- Modal de ajuda em 320 × 640: conteúdo rolável e botão de fechar acessível.
- Quatro cards da página inicial: abertura da área correspondente e recarregamento confirmados; Meu progresso abre os dados existentes e Desafios e Batalhas abre o lobby. Marca e item Início retornam à página educacional.
- Diária e histórico reabertos por seus endereços e recarregados; a diária utiliza `daily-2026-11-23`, com regras e dificuldade existentes.

Verificações do projeto:

- `npm run typecheck`: aprovado.
- `npm test`, com `GRAPH_WARS_TEST_URL` e `GRAPH_WARS_TEST_DATABASE_URL` apontando ao servidor/banco local: **78 aprovados, zero falhas, zero ignorados**.
- `npm run build`: aprovado com Next.js/webpack.
- Prettier nos arquivos alterados e `git diff --check`.
- O projeto não possui script/configuração de lint. Formatação e tipos não são apresentados como execução de lint.

## Comparação visual

Nova organização inicial em desktop, com cards em duas colunas; em celulares, os cards ficam em uma coluna:

![Início educacional](screenshots/home-followup-1440.jpg)

Mesmo cenário de salas com conta de teste local em 390 px:

| Antes desta revisão                                 | Depois desta revisão                                |
| --------------------------------------------------- | --------------------------------------------------- |
| ![Antes](screenshots/rooms-followup-before-390.jpg) | ![Depois](screenshots/rooms-followup-after-390.jpg) |

Os atalhos acrescentam ações ao card introdutório; a redução de espaço vem da configuração em duas colunas e dos menus da Academia. Não se busca colocar todo o conteúdo em uma única tela.

Grafo ampliado em paisagem, após corrigir a camada de animação e usar o ajuste à área disponível:

![Grafo completo em paisagem](screenshots/graph-followup-landscape.jpg)

## Limites

Capturas e medidas em Chromium não substituem homologação em Safari/iOS, Firefox ou aparelhos físicos. Tela curta aproxima o espaço disponível com teclado virtual; não valida cada teclado móvel. Áreas seguras e movimento reduzido foram preservados no código, sem teste em iPhone físico ou alteração da preferência do sistema nesta revisão. A matriz geométrica não prova ausência de toda sobreposição: foi complementada pelos fluxos e capturas descritos. Os testes foram locais; a publicação em produção depende do merge do PR e do deploy da Vercel.
