# Cobertura da academia

Os materiais fornecidos pelo usuário são fontes didáticas. Foram usados para criar textos e exemplos próprios; os PDFs, a foto e os dados pessoais dos slides não são publicados. Páginas abaixo são páginas físicas do PDF, a partir de 1.

## Assuntos da prova

| Frente | Missões e ação do jogador | Aula / páginas |
| --- | --- | --- |
| Dijkstra | Escolher o menor rótulo provisório e preencher relaxamentos; inclui empates, peso zero e inalcançáveis | Aula 06, 15–16 e 18–19 |
| Coloração | Pintar vértices; pintar arestas; escolher ordem do guloso; comparar com mínimo exato | Aula 07, 3, 7–9 e 12–16 |
| Grafos direcionados | Contar entrada/saída, traçar caminho, marcar alcance e agrupar componentes fortes | Aula 08, 2–7 e 11–12 |
| Ordenação topológica | Remover fontes no grafo restante; quando há bloqueio, desenhar um ciclo como certificado | Aula 08, 11 e 14–15 |
| Fluxo | Caminhos aumentantes, gargalos, cancelamento em arcos inversos e certificado fluxo/corte | Aula 09, 4–6 e 8–10 |
| Hamiltoniano | Construir um ciclo completo; aplicar a condição necessária de componentes para provar impossibilidade; examinar Dirac | Aula 10, 3–8 |

## Apoio dos demais slides

| Material | Aplicação |
| --- | --- |
| Aula 01 — Estrutura de dados, 5–6 | Pilha e fila visíveis nas missões DFS/BFS |
| 02 — Conceitos Básicos, 8–14 | Matriz de adjacência, vértices, arestas e orientação |
| Aula 03 — Operações entre grafos, 4–7 | Construir subgrafo induzido e complemento |
| Aula 04 — Conectividade e caminhos, 3–8 | Conectividade nas missões de árvore/corte e contraste Euler/Hamilton |
| Aula 05 — Arvores, 6–12 | Conectividade, ausência de ciclos e árvore geradora mínima |
| Aula 06 — Caminho mais curto, 6–10 | Percorrer DFS e BFS passo a passo |

A seleção prioriza o quadro de assuntos da prova. Não substitui a leitura integral das aulas nem pretende exercitar cada definição dos dez PDFs.

## Precisão e convenções

- Dijkstra permite pesos zero e exige pesos não negativos. Qualquer mínimo empatado é elegível. Vértices inalcançáveis permanecem em infinito; não são processados como se tivessem distância zero.
- Coloração de vértices e de arestas usa mínimos exatos por DSATUR, neste último caso sobre o grafo linha. O guloso não é tratado como algoritmo exato. As condições e exceções de Brooks aparecem na explicação.
- Há múltiplas ordens topológicas válidas. O bloqueio deve ser certificado por um ciclo real: nem todo vértice que sobra pertence a um ciclo.
- Fluxos físicos são inteiros não negativos dentro da capacidade; cada arco residual tem a identidade do arco original e o sentido de ajuste. Percorrer o inverso reduz o envio físico, equivalente à convenção antissimétrica dos slides. Conservação é obrigatória. Fluxo viável igual à capacidade de um corte s–t certifica o máximo.
- Hamilton visita vértices; Euler percorre arestas. Dirac é suficiente e não necessário. A violação de `c(G−S) ≤ |S|` prova que não há ciclo hamiltoniano; a ausência de uma violação encontrada não prova existência.
- BFS usa fila; DFS usa pilha com preferência alfabética. Uma entrada pendente pode ser promovida ao topo quando descoberta pelo ramo atual, reproduzindo a visita recursiva sem duplicar a fronteira.
- Circuito: uma de cada seis frentes, 15 minutos totais com prazo baseado no relógio real. Sair encerra a tentativa. Treino livre não tem limite. A avaliação explica erros; dicas e teoria ficam indisponíveis durante o circuito.
- Pontos por conclusão: `max(100, 1000 + bônus da dificuldade − 70 × erros − 120 × dicas)`. Bônus: 0/150/300. Tempo é informativo no treino. Recomeçar não apaga erros da tentativa; nova variação inicia outra tentativa. Pontos de estudo não entram no ranking multiplayer.

## Verificação

`tests/study.test.ts` compara Dijkstra com Floyd–Warshall, colorações com busca independente, fluxo com enumeração de todos os cortes e buscas com implementações de fila/recursão. Também verifica sementes, ciclos, certificados, conservação, arcos antiparalelos, operações e representações. A integração existente continua cobrindo as salas persistentes.
