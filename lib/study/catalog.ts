import type { StudyKind } from "./types";
export type StudyGroup =
  | "dijkstra"
  | "color"
  | "directed"
  | "topology"
  | "flow"
  | "hamilton"
  | "foundations";
export type StudyCard = {
  id: string;
  kind: StudyKind;
  group: StudyGroup;
  title: string;
  subtitle: string;
  objective: string;
  principle: string;
  trap: string;
  hint: string;
  source: { file: string; pages: string };
};
const files = {
  basics: "02 - Conceitos Básicos.pdf",
  structures: "Aula 01 - Estrutura de dados.pdf",
  operations: "Aula 03 - Operações entre grafos.pdf",
  connectivity: "Aula 04 - Conectividade e caminhos.pdf",
  trees: "Aula 05 - Arvores.pdf",
  path: "Aula 06 - Caminho mais curto.pdf",
  color: "Aula 07 - Coloração de vértice e aresta.pdf",
  directed: "Aula 08 - Grafos Direcionados.pdf",
  flow: "Aula 09 - Fluxo.pdf",
  hamilton: "Aula 10 - Hamiltoniano.pdf",
};
export const STUDY_GROUPS: Record<
  StudyGroup,
  { title: string; tag: string; summary: string }
> = {
  dijkstra: {
    title: "Dijkstra",
    tag: "01",
    summary: "Escolha a menor distância provisória e faça os relaxamentos.",
  },
  color: {
    title: "Coloração",
    tag: "02",
    summary: "Vértices, arestas, número cromático e a ordem do guloso.",
  },
  directed: {
    title: "Grafos direcionados",
    tag: "03",
    summary: "Setas, graus, alcançabilidade e componentes fortes.",
  },
  topology: {
    title: "Ordenação topológica",
    tag: "04",
    summary: "Remova fontes, respeite dependências e reconheça ciclos.",
  },
  flow: {
    title: "Fluxo máximo",
    tag: "05",
    summary: "Capacidades, gargalos e caminhos na rede residual.",
  },
  hamilton: {
    title: "Hamiltoniano",
    tag: "06",
    summary: "Feche o ciclo, visite todos e justifique quando é impossível.",
  },
  foundations: {
    title: "Fundamentos",
    tag: "BASE",
    summary: "Representações, operações, conectividade, buscas e árvores.",
  },
};
export const STUDY_CARDS: StudyCard[] = [
  {
    id: "dijkstra",
    kind: "dijkstra",
    group: "dijkstra",
    title: "Central de rotas",
    subtitle: "Execute Dijkstra, não só o caminho final.",
    objective:
      "Fixe um vértice por vez e preencha as novas distâncias dos vizinhos. Termine a tabela de todos os vértices.",
    principle:
      "A origem começa em 0 e os demais em ∞. Entre os não fixados, escolha a menor distância finita. Atualize d(v) = min(d(v), d(u) + peso(u,v)).",
    trap: "Dijkstra admite peso zero, mas não admite pesos negativos. Uma distância provisória pode melhorar; ∞ não significa zero. Empates na escolha permitem mais de uma execução correta.",
    hint: "Escolha o menor valor finito que ainda não foi fixado. No relaxamento, compare o valor antigo com a soma pela estação atual.",
    source: { file: files.path, pages: "15–16, 18–19" },
  },
  {
    id: "vertex-color",
    kind: "vertex-color",
    group: "color",
    title: "Frequências sem conflito",
    subtitle: "Pinte os vértices usando o mínimo.",
    objective:
      "Escolha uma cor e pinte os vértices. Vizinhos precisam de cores diferentes; tente usar o menor número possível.",
    principle:
      "χ(G) é o mínimo de cores em uma coloração própria de vértices. Um clique de tamanho k exige pelo menos k cores. Brooks: em um grafo simples e conexo, χ ≤ Δ, exceto nos completos e ciclos ímpares, em que χ = Δ + 1.",
    trap: "Um grafo bipartido com alguma aresta tem χ = 2. Sem arestas e com vértices, χ = 1. O limite de Brooks não se aplica sem observar suas hipóteses e exceções.",
    hint: "Procure um triângulo para obter um limite inferior. Reutilize cores entre vértices que não são vizinhos.",
    source: { file: files.color, pages: "3, 7–9" },
  },
  {
    id: "edge-color",
    kind: "edge-color",
    group: "color",
    title: "Canais de transmissão",
    subtitle: "Agora quem recebe cor são as arestas.",
    objective:
      "Pinte as arestas. Arestas que compartilham uma extremidade não podem ter a mesma cor. Use o mínimo.",
    principle:
      "A coloração de arestas separa conflitos entre ligações incidentes no mesmo vértice. Seu mínimo é o índice cromático χ′(G), diferente de χ(G).",
    trap: "Colorir arestas não é pintar as pontas. Todas as arestas incidentes em um vértice precisam de cores distintas.",
    hint: "Comece pelo vértice de maior grau: suas arestas já impõem um número mínimo de cores.",
    source: { file: files.color, pages: "16" },
  },
  {
    id: "greedy",
    kind: "greedy",
    group: "color",
    title: "A ordem muda o jogo",
    subtitle: "Controle a ordem do algoritmo guloso.",
    objective:
      "Escolha a ordem dos vértices. O jogo aplica a primeira cor disponível. Encontre uma ordem que alcance o número cromático.",
    principle:
      "O guloso escolhe a primeira cor ausente nos vizinhos já coloridos. Sua resposta depende da ordem de processamento.",
    trap: "Uma coloração gulosa válida pode usar mais cores que χ(G). Neste grafo, alternar pares de certos vértices pode desperdiçar uma cor.",
    hint: "Experimente escolher primeiro os vértices que não têm ligações entre si, formando um conjunto independente.",
    source: { file: files.color, pages: "12–15" },
  },
  {
    id: "degrees",
    kind: "degrees",
    group: "directed",
    title: "Controle de tráfego",
    subtitle: "Conte graus de entrada e de saída.",
    objective:
      "Preencha d⁻ e d⁺ de cada vértice. Clique em uma estação para destacar os arcos que chegam e saem.",
    principle:
      "Cada arco contribui 1 para um grau de saída e 1 para um grau de entrada. Portanto Σd⁻ = Σd⁺ = |A|.",
    trap: "Fonte tem grau de entrada zero; sumidouro tem grau de saída zero. Um vértice isolado satisfaz as duas condições.",
    hint: "Conte pontas de seta que chegam para d⁻ e origens de seta que saem para d⁺.",
    source: { file: files.directed, pages: "5–7" },
  },
  {
    id: "directed-path",
    kind: "directed-path",
    group: "directed",
    title: "Mão única",
    subtitle: "Alcance o destino respeitando as setas.",
    objective:
      "Desenhe um caminho da origem até o destino. Cada passo deve seguir a orientação de um arco.",
    principle:
      "Em um digrafo, existir u → v não garante v → u. A orientação faz parte da estrutura do grafo.",
    trap: "O grafo associado, sem as setas, pode ser conexo mesmo quando o digrafo não é fortemente conexo.",
    hint: "Olhe para a ponta da seta antes de avançar. Uma linha desenhada entre dois nós não é uma rua de mão dupla.",
    source: { file: files.directed, pages: "2–4, 11–12" },
  },
  {
    id: "reachability",
    kind: "reachability",
    group: "directed",
    title: "Radar de alcance",
    subtitle: "Marque todas as estações alcançáveis.",
    objective:
      "Selecione todos os vértices que podem ser alcançados a partir da origem, incluindo a própria origem.",
    principle:
      "Alcançabilidade depende da direção de cada passo. Um caminho pode ter várias etapas, mas todas precisam respeitar as setas.",
    trap: "Ser vizinho no desenho não basta. Um arco apontando para a origem não permite sair dela por esse arco.",
    hint: "Faça uma busca a partir da origem e vá marcando cada novo destino acessível.",
    source: { file: files.directed, pages: "11–12" },
  },
  {
    id: "scc",
    kind: "scc",
    group: "directed",
    title: "Ilhas de ida e volta",
    subtitle: "Pinte componentes fortemente conexas.",
    objective:
      "Use a mesma cor exatamente para os vértices que conseguem alcançar uns aos outros. Componentes diferentes recebem cores diferentes.",
    principle:
      "Em uma componente fortemente conexa, qualquer vértice alcança qualquer outro por caminhos dirigidos.",
    trap: "Um único arco ligando dois grupos não os torna uma componente forte: precisa existir também um caminho de volta.",
    hint: "Procure ciclos. Uma ligação só de ida entre dois ciclos mantém os grupos em componentes distintas.",
    source: { file: files.directed, pages: "11–12" },
  },
  {
    id: "topological",
    kind: "topological",
    group: "topology",
    title: "Ordem de lançamento",
    subtitle: "Resolva dependências com o método das fontes.",
    objective:
      "Escolha uma estação com grau de entrada zero no grafo restante, retire-a e repita até ordenar tudo.",
    principle:
      "Para cada arco u → v, u precisa aparecer antes de v. A cada remoção, os arcos de saída deixam de bloquear seus destinos.",
    trap: "Pode existir mais de uma ordem correta. O grau relevante é o do grafo restante, não o grau original.",
    hint: "Procure uma estação sem nenhum arco vindo de outra estação que ainda não foi retirada.",
    source: { file: files.directed, pages: "14–15" },
  },
  {
    id: "topological-cycle",
    kind: "topological",
    group: "topology",
    title: "Dependência circular",
    subtitle: "Prove por que a fila de lançamento travou.",
    objective:
      "Remova as fontes disponíveis. Se restarem vértices sem nenhuma fonte, desenhe um ciclo dirigido para certificar o bloqueio.",
    principle:
      "Um digrafo tem ordenação topológica se e somente se é acíclico. Um ciclo exige que uma tarefa venha antes de si própria.",
    trap: "Nem todo vértice que sobra pertence a um ciclo. Mostrar um ciclo real é uma justificativa melhor que apontar qualquer vértice bloqueado.",
    hint: "Siga setas entre as estações restantes até voltar a uma estação já visitada no percurso.",
    source: { file: files.directed, pages: "11, 14–15" },
  },
  {
    id: "flow",
    kind: "flow",
    group: "flow",
    title: "Energia em movimento",
    subtitle: "Envie o maior fluxo pela rede.",
    objective:
      "Na rede residual, trace um caminho de s até t, calcule o gargalo e envie esse valor. No final, marque um corte que certifique o máximo.",
    principle:
      "A capacidade residual direta é c − f; a inversa permite desfazer parte do fluxo. O gargalo é o menor residual do caminho aumentante.",
    trap: "Somar todas as capacidades não dá o fluxo máximo. Nos vértices internos, entrada e saída devem se equilibrar. A inversa residual não é uma nova via física.",
    hint: "Escolha um caminho residual completo e procure seu menor número. Quando não houver caminho até t, os vértices ainda alcançáveis a partir de s definem um corte mínimo.",
    source: { file: files.flow, pages: "4–6, 8–10" },
  },
  {
    id: "residual-flow",
    kind: "flow",
    group: "flow",
    title: "Desfazer para avançar",
    subtitle: "Repare um envio usando uma aresta inversa.",
    objective:
      "Já existe um envio viável, mas ele bloqueou uma boa rota. Use a rede residual para redirecionar o fluxo e atingir o máximo.",
    principle:
      "Ford–Fulkerson não fica preso à primeira escolha. Percorrer uma aresta residual inversa reduz o fluxo de seu arco original.",
    trap: "Uma capacidade residual inversa positiva não autoriza tornar negativo o fluxo de um arco físico. Neste jogo, os fluxos físicos são não negativos; o cancelamento é explícito.",
    hint: "Ao chegar a uma estação sem saída direta útil, procure uma seta residual tracejada para desfazer parte do envio anterior.",
    source: { file: files.flow, pages: "6, 8–10" },
  },
  {
    id: "hamilton-cycle",
    kind: "hamilton-cycle",
    group: "hamilton",
    title: "Volta completa",
    subtitle: "Visite todos os vértices e volte ao início.",
    objective:
      "Construa um ciclo hamiltoniano: visite cada vértice uma vez e, só ao final, feche o ciclo na origem.",
    principle:
      "Hamilton olha para os vértices; Euler olha para as arestas. Em um ciclo hamiltoniano, cada vértice usa duas arestas do ciclo. Dirac: um grafo simples com n ≥ 3 e grau mínimo δ ≥ n/2 tem um ciclo hamiltoniano.",
    trap: "Fechar um subciclo antes de visitar todos prende sua solução. Dirac é suficiente, não necessário: falhar em δ ≥ n/2 não prova que o grafo não é hamiltoniano.",
    hint: "Priorize as estações com poucas saídas. Uma estação de grau 2 obriga o uso das duas arestas em qualquer ciclo hamiltoniano.",
    source: { file: files.hamilton, pages: "3–8" },
  },
  {
    id: "hamilton-cut",
    kind: "hamilton-cut",
    group: "hamilton",
    title: "Sabotagem comprovada",
    subtitle: "Encontre um certificado de impossibilidade.",
    objective:
      "Selecione um conjunto S cuja remoção deixe mais componentes que |S|. Isso prova que não existe ciclo hamiltoniano.",
    principle:
      "Se G tem ciclo hamiltoniano, remover um conjunto não vazio S não pode deixar mais de |S| componentes.",
    trap: "Esta é uma condição necessária. Encontrar uma violação prova impossibilidade; não encontrar uma violação não prova que o ciclo existe.",
    hint: "Procure uma articulação ou um pequeno grupo que sustente várias partes da rede.",
    source: { file: files.hamilton, pages: "5–8" },
  },
  {
    id: "adjacency",
    kind: "adjacency",
    group: "foundations",
    title: "Código da rede",
    subtitle: "Monte a matriz de adjacência.",
    objective:
      "Ative as células que representam ligações no desenho. Linha é origem; coluna é destino. Use 0 ou 1.",
    principle:
      "A matriz de um grafo não direcionado simples é simétrica. Em digrafos, M[u,v] e M[v,u] podem ser diferentes.",
    trap: "A diagonal só marca laços; cruzamentos de linhas sem um vértice desenhado não criam adjacência.",
    hint: "Leia uma linha de cada vez e marque os vizinhos de saída do vértice correspondente.",
    source: { file: files.basics, pages: "8–14" },
  },
  {
    id: "complement",
    kind: "complement",
    group: "foundations",
    title: "Inverta as conexões",
    subtitle: "Construa o complemento de um grafo simples.",
    objective:
      "Selecione exatamente as ligações ausentes no grafo original. Não adicione laços nem mantenha uma aresta que já existia.",
    principle:
      "O complemento conserva V e contém cada par distinto que não era aresta de G.",
    trap: "Complementar não significa inverter setas nem remover os vértices. A operação aqui é em um grafo simples não direcionado.",
    hint: "Para cada par de estações, escolha a ligação se e somente se ela não existia na rede de referência.",
    source: { file: files.operations, pages: "7" },
  },
  {
    id: "induced",
    kind: "induced",
    group: "foundations",
    title: "Recorte fiel",
    subtitle: "Selecione as arestas do subgrafo induzido.",
    objective:
      "Dado o conjunto U destacado, selecione todas e somente as arestas com as duas extremidades em U.",
    principle:
      "O subgrafo induzido G[U] conserva todas as arestas de G internas ao conjunto escolhido.",
    trap: "Escolher qualquer subconjunto dessas arestas produz um subgrafo, mas pode deixar de ser o subgrafo induzido.",
    hint: "Uma ligação só entra no recorte quando suas duas pontas pertencem ao conjunto U.",
    source: { file: files.operations, pages: "4–6" },
  },
  {
    id: "tree",
    kind: "tree",
    group: "foundations",
    title: "Rede essencial",
    subtitle: "Construa uma árvore geradora mínima.",
    objective:
      "Selecione n − 1 arestas que conectem todos os vértices, sem ciclos e com o menor custo total.",
    principle:
      "Uma árvore é conexa e acíclica. Kruskal escolhe arestas baratas e rejeita as que fecham ciclos.",
    trap: "Ter n − 1 arestas sozinho não garante uma árvore: também é preciso conectar todos os vértices.",
    hint: "Ordene os pesos mentalmente e tente cada aresta barata que ligue componentes diferentes.",
    source: { file: files.trees, pages: "6–12" },
  },
  {
    id: "bfs",
    kind: "bfs",
    group: "foundations",
    title: "Expansão em camadas",
    subtitle: "Opere a fila da busca em largura.",
    objective:
      "Escolha a próxima estação da fila. Os novos vizinhos são considerados em ordem alfabética.",
    principle:
      "Uma fila atende primeiro quem entrou primeiro (FIFO). BFS usa essa fila e explora por camadas. Em um grafo sem pesos, encontra menores distâncias em número de arestas.",
    trap: "Menos arestas não significa menor soma de pesos em uma rede ponderada.",
    hint: "Na fila, quem entrou primeiro é processado primeiro. Veja o início da fronteira mostrada na tela.",
    source: { file: files.path, pages: "9–10; apoio: Aula 01, p. 6" },
  },
  {
    id: "dfs",
    kind: "dfs",
    group: "foundations",
    title: "Mergulho na rede",
    subtitle: "Use a pilha da busca em profundidade.",
    objective:
      "Escolha a próxima estação do topo da pilha. O menor vizinho alfabético é explorado primeiro.",
    principle:
      "Uma pilha retira primeiro o último item colocado (LIFO), como uma pilha de pratos. DFS aprofunda um ramo antes de voltar. A pilha guarda os próximos passos; a recursão também usa uma pilha.",
    trap: "DFS não garante o menor caminho. A ordem da lista de adjacência influencia a ordem da busca.",
    hint: "O topo aparece primeiro na fronteira. Vizinhos recém-descobertos entram à frente das alternativas antigas.",
    source: { file: files.path, pages: "6–8; apoio: Aula 01, p. 5" },
  },
  {
    id: "euler",
    kind: "euler",
    group: "foundations",
    title: "Todas as ligações",
    subtitle: "Separe Euler de Hamilton na prática.",
    objective:
      "Percorra todas as arestas exatamente uma vez. Você pode repetir vértices.",
    principle:
      "No suporte conectado das arestas, zero graus ímpares permitem um circuito; dois permitem uma trilha aberta entre os vértices ímpares.",
    trap: "Euler exige todas as arestas; Hamilton exige todos os vértices. Em um grau não direcionado, um laço conta duas vezes.",
    hint: "Ao sair de uma estação, evite isolar arestas que você ainda precisa percorrer.",
    source: { file: files.connectivity, pages: "3–8" },
  },
];
export const cardFor = (id: string) =>
  STUDY_CARDS.find((card) => card.id === id)!;
export const EXAM_IDS = [
  "dijkstra",
  "vertex-color",
  "degrees",
  "topological",
  "flow",
  "hamilton-cycle",
];
