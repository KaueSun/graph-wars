# Graph Wars

Arena de Teoria dos Grafos em português, construída com **Next.js 16, React 19, TypeScript e Tailwind CSS 4**. Os grafos são renderizados em SVG, com arraste, zoom, teclado e interação por toque. Não há serviços externos necessários para jogar.

## Executar

Requer Node.js 22 ou superior.

```sh
npm ci
npm run dev
```

Abra o endereço exibido no terminal. Para verificar e gerar a versão de produção:

```sh
npm test
npm run typecheck
npm run build
```

A exportação estática fica em `out/` e pode ser servida por qualquer hospedagem estática. O comando de desenvolvimento inicia apenas em `127.0.0.1`.

## Implementado

- **Caminho mínimo**: construção de um caminho entre A e G; Dijkstra com pesos positivos. Caminhos diferentes com o mesmo custo mínimo são aceitos.
- **Árvore geradora mínima**: seleção de arestas; verificação de ciclos, conectividade e custo mínimo com Kruskal/Union-Find. Árvores ótimas alternativas são aceitas.
- **Coloração**: pintura dos vértices, conflitos destacados e verificação exata do número cromático com DSATUR e busca com retrocesso. Cinco cores disponíveis são suficientes para os grafos gerados.
- Três dificuldades com 7, 9 e 11 vértices. Topologia e pesos variam de acordo com uma semente reproduzível. Todo grafo gerado é conectado.
- Desafio diário com data em `America/Sao_Paulo`, igual para todos na mesma dificuldade e modo.
- Circuito solo com três rodadas e pontuação acumulada.
- Cronômetro iniciado na primeira interação, dicas, desfazer, limpar, resultados e animação do caminho resolvido.
- Perfil, nível, XP, histórico e ranking semanal **locais**, armazenados no navegador. Repetir uma semente no mesmo modo/dificuldade não concede XP novamente.
- Layout responsivo, navegação por teclado, foco em diálogos e respeito à preferência por movimento reduzido.

## Pontuação

Base de 1.000 pontos, bônus de dificuldade de 0/250/500, até 300 de velocidade (menos 2 por segundo), menos 100 por dica e 50 por validação incorreta. Piso de 100 pontos. Um novo nível a cada 3.000 XP. As conquistas são mantidas localmente; a tela de histórico exibe as 100 mais recentes.

## Organização

- `lib/graph.ts`: geração determinística, algoritmos, validação, pontuação e datas.
- `components/GraphBoard.tsx`: visualização SVG e interação do grafo.
- `components/Arena.tsx`: partidas, navegação, progressão e persistência local.
- `app/`: entrada Next.js e estilos responsivos.
- `tests/graph.test.ts`: casos adversos, soluções ótimas alternativas e 150 desafios comparados a referências independentes (enumeração de caminhos, Prim e busca de coloração).

## Próximas etapas previstas no escopo

Multiplayer não é simulado nesta versão. Duelo 1v1, salas privadas, torneios online, ranking global, temporadas, labirintos BFS/DFS, caminhos eulerianos e desafios hamiltonianos ainda não estão implementados.

Para o multiplayer, a arquitetura recomendada é manter este cliente e acrescentar um serviço Socket.IO autoritativo. O servidor deve gerar e enviar a semente da rodada, controlar o relógio, validar cada submissão usando o mesmo núcleo matemático, definir desempates pelo instante de recebimento no servidor e persistir resultados. Não confiar nos pontos ou tempos enviados pelo navegador. O serviço Socket.IO precisa de hospedagem compatível com conexões persistentes; a exportação estática atual não inclui servidor.

Os dados atuais são locais e editáveis pelo usuário; não representam um ranking competitivo verificado. A evolução para ranking global deve usar identidades autenticadas, validação no servidor e registros duráveis.
