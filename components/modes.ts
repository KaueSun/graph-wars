import {
  GitBranch,
  Palette,
  Route,
  Footprints,
  Repeat2,
  Waypoints,
} from "lucide-react";
import type { Mode } from "@/lib/graph";
export const MODES = [
  {
    id: "path" as Mode,
    title: "Caminho mínimo",
    description: "Encontre a melhor rota.",
    icon: Route,
    tag: "DIJKSTRA",
    color: "purple",
    lesson:
      "Cada rua tem um custo. O melhor caminho tem a menor soma de pesos, mesmo que passe por mais cruzamentos.",
    algorithm:
      "Dijkstra começa com custo zero na origem. Visita o vértice de menor distância conhecida e atualiza os custos dos vizinhos.",
  },
  {
    id: "tree" as Mode,
    title: "Árvore mínima",
    description: "Conecte. Economize. Vença.",
    icon: GitBranch,
    tag: "KRUSKAL",
    color: "orange",
    lesson:
      "Leve internet a todas as cidades. Cada cabo custa dinheiro. Conecte toda a rede sem voltas desnecessárias.",
    algorithm:
      "Kruskal ordena as arestas por peso e adiciona uma por vez, pulando qualquer aresta que crie um ciclo. Para em n − 1 arestas.",
  },
  {
    id: "color" as Mode,
    title: "Coloração",
    description: "Cores certas, zero conflitos.",
    icon: Palette,
    tag: "COLORAÇÃO",
    color: "teal",
    lesson:
      "Matérias com alunos em comum não podem ter provas no mesmo horário. Cada cor é um horário; cada aresta é um conflito.",
    algorithm:
      "Comece pelos vértices com mais vizinhos. Use uma cor diferente dos vizinhos e tente reaproveitar as cores existentes.",
  },
  {
    id: "maze" as Mode,
    title: "Labirinto",
    description: "Uma chave. A menor saída.",
    icon: Footprints,
    tag: "BFS / DFS",
    color: "teal",
    lesson:
      "Seu personagem precisa coletar uma chave e chegar à saída. Algumas salas estão bloqueadas. O estado inclui a sala atual e se você tem a chave.",
    algorithm:
      "BFS explora por camadas e encontra o menor percurso em redes sem pesos. DFS segue um ramo até o fim e volta quando fica sem saída. Compare as duas explorações na arena.",
  },
  {
    id: "euler" as Mode,
    title: "Percurso euleriano",
    description: "Todas as arestas. Uma vez.",
    icon: Repeat2,
    tag: "EULER",
    color: "orange",
    lesson:
      "Imagine entregar cartas em cada rua sem repetir nenhuma. Você pode voltar ao mesmo cruzamento, mas deve usar cada rua exatamente uma vez.",
    algorithm:
      "Em um grafo conectado, zero vértices de grau ímpar permitem um circuito. Exatamente dois permitem um caminho entre eles. Hierholzer constrói o percurso combinando ciclos.",
  },
  {
    id: "hamilton" as Mode,
    title: "Desafio hamiltoniano",
    description: "Cada vértice. Sem repetir.",
    icon: Waypoints,
    tag: "HAMILTON",
    color: "purple",
    lesson:
      "Visite todas as cidades exatamente uma vez. Aqui os vértices são o objetivo: não é necessário percorrer todas as arestas.",
    algorithm:
      "Planeje os vértices com poucas saídas. Se ficar sem caminho, volte e escolha outro ramo. A busca com retrocesso é viável nos grafos pequenos desta arena.",
  },
];
