export const MODULES = [
  {
    id: "foundations",
    title: "Fundamentos",
    summary: "Leia uma rede antes de executar algoritmos.",
  },
  {
    id: "types",
    title: "Tipos de grafos",
    summary: "Entenda as hipóteses que mudam cada problema.",
  },
  {
    id: "representations",
    title: "Representações",
    summary: "Conecte desenho, matrizes e listas.",
  },
  {
    id: "connectivity",
    title: "Caminhos e conectividade",
    summary: "Descubra como uma rede se mantém conectada.",
  },
  { id: "trees", title: "Árvores", summary: "Conecte tudo sem criar ciclos." },
  {
    id: "algorithms",
    title: "Algoritmos",
    summary: "Acompanhe estruturas, escolhas e invariantes.",
  },
];
export type Topic =
  | "vertices"
  | "order"
  | "size"
  | "degree"
  | "handshake"
  | "neighbors"
  | "simple"
  | "multiple"
  | "directed"
  | "complete"
  | "regular"
  | "bipartite"
  | "subgraph"
  | "complement"
  | "adjacency"
  | "list"
  | "incidence"
  | "conversion"
  | "walk"
  | "components"
  | "bridges"
  | "articulation"
  | "euler"
  | "hamilton"
  | "tree"
  | "spanning"
  | "mst"
  | "bfs"
  | "dfs"
  | "dijkstra"
  | "prim"
  | "kruskal";
export type Lesson = {
  id: Topic;
  module: string;
  title: string;
  intro: string;
  definition: string;
  example: string;
  application: string;
  summary: string;
  hints: [string, string, string];
};
const L = (
  id: Topic,
  module: string,
  title: string,
  intro: string,
  definition: string,
  example: string,
  application: string,
  summary: string,
  hints: [string, string, string],
): Lesson => ({
  id,
  module,
  title,
  intro,
  definition,
  example,
  application,
  summary,
  hints,
});
export const LESSONS: Lesson[] = [
  L(
    "vertices",
    "foundations",
    "Vértices e arestas",
    "Pense em lugares e nas conexões entre eles. Um cruzamento no desenho só é vértice se estiver marcado.",
    "Um grafo G=(V,E) possui um conjunto de vértices V e ligações E. Aqui cada ligação tem um ID próprio.",
    "Clique nas estações e nas ligações para descobrir suas extremidades.",
    "Estações de metrô e os trechos que as conectam.",
    "A posição do desenho pode mudar; as extremidades determinam a conexão.",
    [
      "Observe os pontos marcados.",
      "Uma aresta tem duas extremidades, que podem coincidir em um laço.",
      "Siga a ligação destacada e marque as estações em suas pontas.",
    ],
  ),
  L(
    "order",
    "foundations",
    "Ordem de um grafo",
    "Antes de resolver um problema, conte quantos objetos há na rede.",
    "A ordem de G é |V|, a quantidade de vértices.",
    "Mova uma estação: o número de vértices continua igual.",
    "Quantas cidades uma rede de entregas atende?",
    "Ordem conta vértices, não ligações.",
    [
      "Conte os vértices.",
      "Cada rótulo identifica uma estação distinta.",
      "Anote os rótulos uma vez cada; o total é |V|.",
    ],
  ),
  L(
    "size",
    "foundations",
    "Tamanho de um grafo",
    "Duas redes com as mesmas estações podem ter números diferentes de conexões.",
    "O tamanho de G é |E|, a quantidade de arestas ou arcos, contando multiplicidades e laços.",
    "Use os IDs das ligações para não esquecer as paralelas.",
    "Quantos cabos serão instalados?",
    "Tamanho conta ligações; cada ID conta uma vez.",
    [
      "Conte ligações, não pontos.",
      "Arestas paralelas são ligações distintas.",
      "Percorra a lista de IDs; um laço também é uma aresta.",
    ],
  ),
  L(
    "degree",
    "foundations",
    "Grau dos vértices",
    "O grau mede quantas incidências chegam a um vértice.",
    "Em grafos não direcionados, d(v) conta incidências; um laço conta duas vezes. Em digrafos, d⁻ conta entradas e d⁺ saídas.",
    "Clique no vértice pedido e conte suas ligações, incluindo laços.",
    "Dimensionar portas de um roteador.",
    "Incidência não é o mesmo que quantidade de vizinhos distintos.",
    [
      "Observe as arestas incidentes.",
      "Uma aresta comum contribui 1 e um laço contribui 2.",
      "Marque cada ID incidente e some as contribuições; paralelas contam separadamente.",
    ],
  ),
  L(
    "handshake",
    "foundations",
    "Lema do aperto de mãos",
    "Ao somar os graus, cada ligação é contada nas suas duas pontas.",
    "Para um grafo não direcionado finito, Σ d(v)=2|E|, inclusive com laços e paralelas. Portanto a quantidade de graus ímpares é par.",
    "Compare a soma dos graus com o dobro do total de ligações.",
    "Conferir se um relatório de conexões pode estar correto.",
    "Arestas contam duas incidências na soma global.",
    [
      "Lembre que cada aresta tem duas pontas.",
      "Some os graus ou conte duas incidências por aresta.",
      "Um laço soma 2 no mesmo vértice; as duas formas de cálculo devem coincidir.",
    ],
  ),
  L(
    "neighbors",
    "foundations",
    "Vizinhança e adjacência",
    "Ser vizinho significa ter uma ligação direta. Um caminho com várias etapas não basta.",
    "N(v) é o conjunto de vértices adjacentes a v. Em digrafos distinguimos vizinhos de saída e entrada; o exercício usa os de saída.",
    "Selecione os destinos ligados diretamente ao vértice destacado.",
    "Contatos diretos de uma pessoa em uma rede.",
    "Conjuntos de vizinhos não repetem o mesmo rótulo.",
    [
      "Procure somente conexões diretas.",
      "Siga as setas de saída quando houver orientação.",
      "Paralelas não criam novos vizinhos; um laço torna o próprio vértice adjacente a si nesta convenção.",
    ],
  ),
  L(
    "simple",
    "types",
    "Grafos simples",
    "Alguns algoritmos e teoremas exigem que não existam ligações repetidas ou laços.",
    "Um grafo simples não tem laços nem arestas paralelas. No digrafo simples adotado, arcos opostos podem coexistir; duplicatas no mesmo sentido não.",
    "Inspecione extremidades e IDs de cada ligação.",
    "Uma rede em que interessa apenas saber se duas pessoas se conhecem.",
    "Verifique hipóteses antes de aplicar uma fórmula.",
    [
      "Procure uma ligação que sai e volta à mesma estação.",
      "Compare pares de extremidades, respeitando o sentido.",
      "Um único laço ou uma repetição do mesmo par já impede a classificação como simples.",
    ],
  ),
  L(
    "multiple",
    "types",
    "Multigrafos e pseudografos",
    "Nem toda ligação repetida é um erro: duas cidades podem ter duas estradas distintas.",
    "Adotamos multigrafo sem laços para permitir paralelas; pseudografo permite laços e paralelas. Outras fontes usam multigrafo em sentido mais amplo.",
    "Clique em ligações paralelas: cada uma possui seu próprio ID.",
    "Vários voos entre o mesmo par de aeroportos.",
    "O ID distingue arestas mesmo quando as pontas são iguais.",
    [
      "Compare as pontas das ligações.",
      "Separe a presença de paralelas da presença de laços.",
      "Nesta aula: simples não tem ambos; multigrafo sem laços tem paralelas; pseudografo possui ao menos um laço no exercício.",
    ],
  ),
  L(
    "directed",
    "types",
    "Grafos direcionados",
    "Uma rua de mão única não permite automaticamente a volta.",
    "Um arco u→v é um par ordenado. Uma aresta não direcionada liga u e v nos dois sentidos de travessia.",
    "Observe se o desenho apresenta pontas de seta.",
    "Dependências entre tarefas e ruas de mão única.",
    "A orientação pertence ao problema, não é apenas um detalhe visual.",
    [
      "Observe as pontas de seta.",
      "Um arco u→v não implica v→u.",
      "Compare os passos permitidos com a orientação de cada ligação.",
    ],
  ),
  L(
    "complete",
    "types",
    "Grafos completos",
    "Uma rede completa liga diretamente todo par de estações distintas.",
    "O grafo completo simples não direcionado K_n tem n(n−1)/2 arestas.",
    "Escolha um par de estações e verifique se a ligação existe.",
    "Todos os participantes de uma reunião conversando entre si.",
    "A fórmula exige grafo simples e não direcionado.",
    [
      "Verifique todos os pares distintos.",
      "Uma ligação faltando já impede que o grafo seja completo.",
      "Compare a adjacência de cada vértice com os outros n−1 vértices.",
    ],
  ),
  L(
    "regular",
    "types",
    "Grafos regulares",
    "Uma rede pode ser uniforme mesmo sem estar completa.",
    "Um grafo não direcionado é k-regular se todos os vértices têm grau k.",
    "Conte os graus e compare; o desenho pode enganar.",
    "Projetar uma rede com a mesma quantidade de conexões em cada estação.",
    "Regularidade compara graus, não a forma do desenho.",
    [
      "Calcule os graus.",
      "O valor comum pode ser diferente de n−1.",
      "Compare o menor e o maior grau: são iguais exatamente quando todos os graus coincidem.",
    ],
  ),
  L(
    "bipartite",
    "types",
    "Grafos bipartidos",
    "Separe dois grupos de modo que as ligações só atravessem de um grupo ao outro.",
    "G é bipartido se V=X∪Y, X∩Y=∅ e toda aresta tem uma ponta em cada parte. Equivalentemente, não há ciclo ímpar.",
    "Tente alternar duas cores ao seguir as ligações.",
    "Alunos e atividades, pessoas e vagas disponíveis.",
    "Um ciclo ímpar impede a separação em duas partes.",
    [
      "Comece atribuindo grupos alternados.",
      "Vizinhos precisam pertencer a partes diferentes.",
      "Se uma ligação exigir que duas estações do mesmo grupo fiquem juntas, procure o ciclo ímpar que causa o conflito.",
    ],
  ),
  L(
    "subgraph",
    "types",
    "Subgrafos induzidos",
    "Escolher um conjunto de estações define um recorte da rede.",
    "G[U] contém os vértices U e todas as arestas de G com ambas as pontas em U. Um subgrafo geral pode omitir algumas delas.",
    "Selecione as ligações que ficam inteiramente no conjunto U.",
    "Analisar apenas os laboratórios de um campus.",
    "Induzido exige conservar todas as ligações internas.",
    [
      "Observe o conjunto U.",
      "Uma ligação entra somente se as duas pontas estiverem em U.",
      "Não esqueça nenhuma ligação interna e exclua as ligações que saem do recorte.",
    ],
  ),
  L(
    "complement",
    "types",
    "Grafo complementar",
    "Agora imagine exatamente as conexões que faltam.",
    "Para um grafo simples não direcionado, o complemento mantém V e contém cada par distinto ausente de E.",
    "O painel oferece todos os pares; selecione os ausentes no original.",
    "Encontrar pares de colegas que ainda não trabalharam juntos.",
    "Complementar não significa inverter setas.",
    [
      "Compare um par por vez.",
      "Uma ligação existente não entra no complemento.",
      "Entre as n(n−1)/2 possibilidades, selecione apenas as que não estão no original.",
    ],
  ),
  L(
    "adjacency",
    "representations",
    "Matriz de adjacência",
    "Uma tabela também pode descrever uma rede.",
    "M[u,v] conta arcos u→v. Em grafos não direcionados usamos multiplicidades e diagonal com 2 por laço; assim a soma da linha é o grau.",
    "Ative as células correspondentes às ligações do desenho.",
    "Guardar uma rede pequena e consultar adjacência rapidamente.",
    "Linha é origem, coluna é destino; a convenção dos laços precisa ser explícita.",
    [
      "Leia uma linha de cada vez.",
      "Em grafo não direcionado a matriz é simétrica.",
      "Conte paralelas; nesta convenção um laço não direcionado acrescenta 2 na diagonal, e um laço dirigido acrescenta 1.",
    ],
  ),
  L(
    "list",
    "representations",
    "Lista de adjacência",
    "Uma lista por estação pode economizar espaço em redes esparsas.",
    "Cada linha enumera os vizinhos de saída, preservando multiplicidades. No não direcionado registramos as duas incidências de um laço.",
    "Digite vizinhos separados por espaço ou vírgula; a ordem na linha não altera a rede.",
    "Representar milhões de pessoas com relativamente poucos contatos por pessoa.",
    "Ordem de armazenamento pode variar, mas multiplicidades devem ser preservadas.",
    [
      "Encontre as ligações de cada estação.",
      "Liste somente destinos de saída no digrafo.",
      "Repita um rótulo para cada ligação paralela; vazio significa não haver vizinhos de saída.",
    ],
  ),
  L(
    "incidence",
    "representations",
    "Matriz de incidência",
    "Desta vez cada coluna representa uma ligação, não um vértice.",
    "No não direcionado I[v,e] conta extremidades de e em v. No dirigido usamos −1 na origem, +1 no destino; laços dirigidos geram coluna zero.",
    "Use as colunas e0, e1… para relacionar pontas e ligações.",
    "Modelar balanço de fluxo em sistemas de transporte.",
    "A incidência orientada não permite identificar sozinha a posição de um laço.",
    [
      "Cada coluna corresponde a uma aresta.",
      "No não direcionado a soma de cada coluna é 2.",
      "No dirigido, subtraia na origem e some no destino; em um laço as contribuições se cancelam.",
    ],
  ),
  L(
    "conversion",
    "representations",
    "Converta representações",
    "Desenho, lista e matriz devem representar as mesmas conexões.",
    "Duas representações são equivalentes quando preservam vértices, incidências, orientação e multiplicidades.",
    "Observe a matriz apresentada e construa a lista correspondente.",
    "Importar uma rede de um arquivo para outro formato.",
    "Converter exige preservar a informação, não a aparência do desenho.",
    [
      "Leia os rótulos das linhas e colunas.",
      "O valor da célula indica quantas incidências devem aparecer na lista.",
      "Expanda cada valor da matriz em repetições do rótulo da coluna; cuidado com a convenção da diagonal.",
    ],
  ),
  L(
    "walk",
    "connectivity",
    "Passeios, trilhas, caminhos e ciclos",
    "Repetir uma estação e repetir uma ligação são coisas diferentes.",
    "Passeio segue ligações; trilha não repete arestas; caminho não repete vértices; ciclo é uma trilha fechada sem repetir vértices internos.",
    "Leia a sequência proposta e identifique a classificação mais específica.",
    "Planejar um trajeto sem repetir ruas ou sem revisitar locais.",
    "Uma volta pelo mesmo trecho usa a mesma aresta no grafo não direcionado.",
    [
      "Verifique primeiro se cada passo existe.",
      "Compare repetições de vértices e de arestas separadamente.",
      "Fechar no início pode formar um ciclo; voltar pela mesma aresta não forma uma trilha.",
    ],
  ),
  L(
    "components",
    "connectivity",
    "Componentes conexas",
    "Uma rede pode ter ilhas que não conversam entre si.",
    "Componente conexa é um subconjunto maximal conectado por caminhos no grafo não direcionado. Aqui o exercício usa conectividade sem orientação.",
    "Use a mesma cor exatamente para estações na mesma componente.",
    "Encontrar regiões isoladas após uma falha na rede.",
    "Uma estação isolada é uma componente.",
    [
      "Comece uma busca a partir de uma estação.",
      "Tudo que ela alcança pertence à mesma componente.",
      "Repita a busca em uma estação ainda não marcada; grupos distintos devem receber cores distintas.",
    ],
  ),
  L(
    "bridges",
    "connectivity",
    "Pontes",
    "Algumas ligações são a única passagem entre partes da rede.",
    "Uma ponte é uma aresta cuja remoção aumenta o número de componentes conexas.",
    "Selecione ligações e imagine removê-las uma por vez.",
    "Identificar um cabo cuja falha separa uma rede.",
    "Laços não são pontes; duas paralelas podem oferecer rotas alternativas.",
    [
      "Procure uma rota alternativa entre as pontas.",
      "Compare a quantidade de componentes antes e depois de remover a ligação.",
      "Remova apenas aquele ID de aresta: uma paralela continua existindo.",
    ],
  ),
  L(
    "articulation",
    "connectivity",
    "Vértices de articulação",
    "Uma estação também pode ser um ponto único de falha.",
    "Articulação é um vértice cuja remoção, junto de suas arestas incidentes, aumenta o número de componentes.",
    "Marque os vértices cuja retirada separa a rede.",
    "Avaliar redundância de um centro de distribuição.",
    "Retirar um vértice isolado reduz componentes; não o torna articulação.",
    [
      "Observe as partes conectadas por uma estação.",
      "Retire mentalmente o vértice e todas as suas ligações.",
      "Compare componentes no grafo original e no restante, incluindo outras partes já desconexas.",
    ],
  ),
  L(
    "euler",
    "connectivity",
    "Percursos eulerianos",
    "Neste desafio, cada ligação deve ser percorrida uma única vez.",
    "Uma trilha euleriana usa todas as arestas. No suporte conectado das arestas de um grafo não direcionado, 0 graus ímpares permitem circuito e 2 permitem trilha aberta.",
    "Construa o circuito clicando nas próximas estações; vértices podem repetir.",
    "Inspecionar todas as ruas sem repetir trechos.",
    "Euler exige arestas, não apenas vértices.",
    [
      "Marque arestas utilizadas.",
      "Vértices podem ser revisitados.",
      "Evite encerrar um circuito deixando ligações não percorridas em outra parte da rede.",
    ],
  ),
  L(
    "hamilton",
    "connectivity",
    "Caminhos e ciclos hamiltonianos",
    "Agora o objetivo é visitar cada estação, sem repeti-la.",
    "Um caminho hamiltoniano visita todo vértice uma vez; um ciclo hamiltoniano também retorna à origem.",
    "Visite todas as estações antes de fechar o ciclo.",
    "Organizar uma visita a cada laboratório do campus.",
    "Hamilton olha para vértices; Euler olha para arestas.",
    [
      "Observe estações com poucas saídas.",
      "Não feche um subciclo antes de visitar todos.",
      "A última estação precisa ter ligação para a origem para formar um ciclo.",
    ],
  ),
  L(
    "tree",
    "trees",
    "Propriedades das árvores",
    "Uma árvore conecta sem criar voltas.",
    "Uma árvore não direcionada é conexa e acíclica. Para n≥1, isso equivale a ser conexa com n−1 arestas.",
    "Compare uma cadeia e uma rede com ligação extra.",
    "Organizar hierarquias e redes sem redundância.",
    "Ter n−1 arestas sozinho não garante uma árvore.",
    [
      "Verifique conexão e ciclos.",
      "Entre dois vértices de uma árvore existe um único caminho simples.",
      "Conte arestas e componentes; não use somente a contagem n−1.",
    ],
  ),
  L(
    "spanning",
    "trees",
    "Árvores geradoras",
    "Você pode escolher parte das ligações e ainda alcançar todas as estações.",
    "Uma árvore geradora é um subgrafo que contém todos os vértices e é uma árvore. Existe se e somente se o grafo não direcionado é conexo.",
    "Selecione ligações para conectar tudo sem ciclos.",
    "Implantar uma rede básica que alcance todos os prédios.",
    "Geradora descreve cobertura; mínima acrescenta um objetivo de custo.",
    [
      "Comece ligando estações ainda separadas.",
      "Adicionar uma aresta dentro de um grupo já conectado cria ciclo.",
      "Ao final, todos devem estar conectados e deve haver n−1 arestas.",
    ],
  ),
  L(
    "mst",
    "trees",
    "Árvores e florestas mínimas",
    "Economizar ligações não é o mesmo que economizar o peso total.",
    "Uma árvore geradora mínima minimiza a soma dos pesos entre árvores geradoras. Se o grafo é desconexo, uma floresta mínima gera cada componente.",
    "Selecione uma solução e compare o custo com os algoritmos de referência.",
    "Minimizar o custo de cabos entre edifícios de um campus.",
    "Empates podem produzir várias árvores mínimas corretas.",
    [
      "Compare custos e ciclos.",
      "Arestas baratas que ligam grupos diferentes são boas candidatas.",
      "Em c componentes são necessárias n−c arestas para uma floresta geradora; confirme o menor custo.",
    ],
  ),
  L(
    "bfs",
    "algorithms",
    "BFS: busca em largura",
    "Explore a rede em camadas usando uma fila.",
    "BFS descobre vizinhos e os enfileira; em redes sem pesos determina menores distâncias em número de arestas a partir da origem.",
    "Avance o simulador e compare fila, descoberta e processamento.",
    "Menor quantidade de conexões entre duas pessoas.",
    "Primeiro a entrar é primeiro a sair; pesos não participam da decisão.",
    [
      "Observe o início da fila.",
      "Novos vizinhos entram no fim em ordem alfabética.",
      "Ignore vértices já descobertos, inclusive os ainda esperando na fila.",
    ],
  ),
  L(
    "dfs",
    "algorithms",
    "DFS: busca em profundidade",
    "Explore um ramo antes de voltar.",
    "DFS usa uma pilha explícita ou a pilha da recursão. Um vértice termina após explorar seus descendentes.",
    "Observe a entrada na pilha e os retornos do simulador.",
    "Explorar dependências e identificar estrutura de uma rede.",
    "A ordem depende dos vizinhos; aqui usamos rótulos em ordem lexicográfica.",
    [
      "Observe o topo da pilha.",
      "Aprofunde no primeiro vizinho ainda não descoberto.",
      "Só retorne quando não houver novo vizinho no vértice atual; retome o próximo ramo pendente.",
    ],
  ),
  L(
    "dijkstra",
    "algorithms",
    "Dijkstra: caminhos mínimos",
    "Mantenha a melhor distância conhecida e melhore-a por caminhos alternativos.",
    "Com pesos não negativos, fixar a menor distância provisória e relaxar arestas produz distâncias mínimas a partir da origem.",
    "Siga cada atualização min(d(v),d(u)+peso).",
    "Calcular rotas com custos de tempo não negativos.",
    "Dijkstra não aceita pesos negativos, mas aceita peso zero.",
    [
      "A origem começa em zero.",
      "Escolha a menor distância provisória finita ainda não fixada.",
      "Compare a distância antiga com a soma pela estação atual e guarde a menor; ∞ não é zero.",
    ],
  ),
  L(
    "prim",
    "algorithms",
    "Prim: expanda uma árvore",
    "Mantenha um conjunto de estações incorporadas e atravesse sua fronteira.",
    "Prim escolhe uma aresta de menor peso entre as que ligam a árvore atual a um vértice ainda fora dela.",
    "Observe a fronteira e o peso acumulado a cada incorporação.",
    "Expandir uma rede de cabos a partir de um prédio.",
    "Em um grafo desconexo, reinicie em outra componente para obter uma floresta mínima.",
    [
      "Separe estações dentro e fora da árvore.",
      "Considere somente arestas que cruzam essa fronteira.",
      "Escolha o menor peso entre as elegíveis; aqui empates usam o ID da aresta.",
    ],
  ),
  L(
    "kruskal",
    "algorithms",
    "Kruskal: una componentes",
    "Comece com estações separadas e escolha ligações baratas que unam grupos.",
    "Kruskal ordena arestas por peso e aceita uma aresta se suas extremidades estão em componentes distintas.",
    "Veja ligações rejeitadas por ciclo e as uniões de componentes.",
    "Projetar a infraestrutura de menor custo a partir de uma lista de ligações.",
    "Conectar duas estações já no mesmo grupo fecha um ciclo.",
    [
      "Ordene os pesos.",
      "Compare as componentes das duas pontas.",
      "Aceite somente quando as componentes forem distintas; atualize a união antes de testar a próxima aresta.",
    ],
  ),
];
export const lesson = (id: string) => {
  const found = LESSONS.find((l) => l.id === id);
  if (!found) throw new Error("Assunto inválido.");
  return found;
};
