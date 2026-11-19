# Revisão de responsividade — Graph Wars

Data: 19/11/2026. Base: `main` em `569416b`. Branch: `feat/responsive-layout`.

## Diagnóstico e resultado

O cabeçalho usava regras diferentes em sete faixas, com navegação a 8–9 px e ícones menores que 44 px. Em 320 px, `body { min-width: 320px }` criava overflow quando a barra de rolagem reduzia a área útil. Nas salas, a introdução mantinha espaçamento de pôster em celular. Os grafos eram reduzidos junto com suas labels, e o zoom transformava o conteúdo dentro do mesmo SVG, podendo deixá-lo fora da área visível.

Medidas da mesma página de salas, viewport 390 × 844, no navegador de validação:

| Medida                                      |  Antes |                                   Depois |
| ------------------------------------------- | -----: | ---------------------------------------: |
| Altura do cabeçalho superior                | 112 px |                                    65 px |
| Altura do card introdutório                 | 639 px |                                   541 px |
| Posição vertical inicial do card de criação | 910 px |                                   763 px |
| Navegação inferior                          |      — | 64 px, mais área segura quando existente |

A navegação passa ao rodapé em celulares, preservando um único menu. A mudança reduz o espaço ocupado no topo e mantém todas as seções acessíveis. Há espaço reservado ao final da página para que o menu não cubra o último conteúdo. Rolagem vertical continua sendo esperada: os formulários e informações não são comprimidos para caber em uma única tela.

## Arquivos e decisões

| Arquivo                     | Alteração                                                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `app/responsive.css`        | Tokens de espaçamento/alvos de toque; cabeçalho, navegação, salas, formulários, cards, dados, gráficos, modais e telas curtas |
| `app/globals.css`           | Retirada da largura mínima do body e das antigas regras responsivas do cabeçalho, consolidadas no novo arquivo                |
| `app/layout.tsx`            | Importação da camada de layout após os estilos visuais existentes                                                             |
| `components/GameHeader.tsx` | Menu único com indicação `aria-current`, rótulo compacto da diária e acesso móvel a histórico/XP                              |
| `components/Arena.tsx`      | Estado de carregamento anunciado com `aria-busy`                                                                              |
| `components/DuelPage.tsx`   | Introdução mais direta e link de conta compatível com os métodos de login existentes                                          |
| `components/GraphBoard.tsx` | Zoom pela dimensão do SVG, exploração local e opção de ajustar a visão completa                                               |
| `components/StudyBoard.tsx` | Zoom, visão completa, exploração local por toque/teclado e controles de 44 px                                                 |

Tema, cores, fontes, imagens e estrutura do jogo foram preservados. Não há alterações nos algoritmos, regras de pontuação, geração de desafios, autenticação, API ou banco. Nenhuma dependência foi adicionada e nenhuma migração é necessária.

Os breakpoints do cabeçalho agora ficam em um único arquivo: até 640 px, navegação inferior; até 1200 px, cabeçalho em duas linhas; acima disso, disposição horizontal. Outros componentes mantêm adaptações compatíveis com suas necessidades. `clamp()`, grids com `minmax(0, 1fr)` e gutters fluidos atendem também larguras intermediárias.

O desfoque do cabeçalho é aplicado somente fora do mobile: `backdrop-filter` em um ancestral cria um bloco de referência para elementos fixos, o que prenderia a navegação inferior ao cabeçalho. Isso foi corrigido na origem. Não foi usado `overflow-x: hidden` global para encobrir problemas.

Grafos mantêm um tamanho legível com rolagem **dentro do painel**. “Ajustar grafo”/“Ajustar visualização” oferece visão completa. Zoom e ampliação não remontam a atividade. Arrastar vértices continua usando a transformação real de coordenadas da tela. Matrizes e tabelas também podem rolar localmente; a página não precisa rolar horizontalmente.

## Matriz de validação

[Resultados estruturados](responsive-audit.json): **88 combinações**, com 11 páginas/seções em oito larguras. Todas apresentaram overflow horizontal global igual a zero, nenhum elemento indevidamente fora da área útil entre os elementos medidos e controles principais medidos com pelo menos 44 px.

- Larguras: **320, 360, 375, 390, 430, 768, 1024 e 1440 px**, com altura de 844 px na matriz.
- Páginas/seções: Salas, Jogar, Missão Diária, Ranking, Perfil, Histórico, Aprender, Resolver Provas, Simular Algoritmos, Monitoria e Meu Progresso.
- Diária e histórico foram abertos pelos controles reais da navegação; seus antigos parâmetros `view` não são rotas de entrada suportadas. A checagem aguarda o carregamento da aplicação e o título correspondente, evitando confundir a tela inicial com a tela pretendida.
- Elementos medidos: limites do documento e seus descendentes, excluindo SVG e contêineres de rolagem/recorte intencional; botões do cabeçalho, menu, ajuda e ferramentas dos grafos. Essa checagem geométrica é complementada pela inspeção visual e pelos fluxos abaixo; ela não é uma prova automática de ausência de toda sobreposição possível.

Fluxos adicionais verificados no navegador, com banco **local isolado** e dados de testes:

1. Modal de ajuda em 320 × 640: cabe na tela e oferece rolagem interna.
2. Formulário de salas em 320 × 500, incluindo estado de erro; criação de sala como convidado, envio de mensagem real no chat e saída da sala.
3. Seleção de A → B na diária, ajuste de visão, zoom, ampliação e redução do campo. Os 11 pares de coordenadas e a seleção foram comparados antes/depois do redimensionamento.
4. Arraste de B por ponteiro, mantendo a solução; nova comparação das coordenadas após redimensionar.
5. Simulador avançado até a etapa 3, redimensionado de retrato para **844 × 390**: etapa e explicação preservadas; expansão e controles acessíveis.
6. Menu de áudio em tela curta, sem ativar música: painel rolável e campos acessíveis. Histórico/XP acessíveis pelo menu superior móvel e navegação por teclado.
7. Login, perfil autenticado e nome de 24 letras sem espaços em 320 px; perfil público sem overflow.
8. Monitoria autenticada: turma, estatísticas reais e tabelas com rolagem local em 320 px.
9. Carreira carregada e treino livre em 320 px, preservando seus acessos e conteúdo.

## Verificações do projeto

- `npm run typecheck`: aprovado.
- `npm test`, com servidor e banco local definidos: **78 aprovados, zero falhas, zero ignorados**.
- `npm run build`: build de produção Next.js/webpack.
- `git diff --check` e Prettier nos arquivos alterados.
- O repositório não tem configuração/script de lint. A verificação de formatação não é apresentada como lint semântico.

As capturas e a matriz foram obtidas em navegador Chromium controlado. A configuração de estilos usada na revisão corresponde ao build webpack da aplicação; a prévia do PR também passa pelo workflow existente, com instalação limpa, banco isolado, tipos, build e testes.

## Comparação visual

### Salas — celular de 390 px

| Antes                                            | Depois                                           |
| ------------------------------------------------ | ------------------------------------------------ |
| ![Salas antes](screenshots/rooms-before-390.jpg) | ![Salas depois](screenshots/rooms-after-390.jpg) |

### Salas — desktop de 1440 px

| Antes                                                        | Depois                                                       |
| ------------------------------------------------------------ | ------------------------------------------------------------ |
| ![Salas antes no desktop](screenshots/rooms-before-1440.jpg) | ![Salas depois no desktop](screenshots/rooms-after-1440.jpg) |

## Limites da validação

Redimensionamento, ponteiro, teclado e rolagem foram exercitados no navegador. A tela curta representa a redução de espaço útil; ela não emula fielmente o teclado virtual de todos os aparelhos. Áreas seguras usam `env(safe-area-inset-*)`, mas não foram testadas em iPhone físico com recorte. Pinça multitoque, Safari/iOS, Firefox e leitores de tela reais ainda requerem homologação em dispositivos. Preferência de movimento reduzido permanece respeitada no CSS. O ajuste visual não altera os testes matemáticos ou as regras competitivas.
