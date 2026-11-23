# Animações de ações

Complemento à revisão de responsividade. Nenhuma dependência nova, migração ou alteração matemática.

- Cliques e ativações por teclado em botões e menus geram um pulso roxo de até 280 ms. O efeito não muda a dimensão do controle nem sua área de toque.
- Navegação e painéis entram com fade; menus e modais têm entrada curta. O indicador da aba ativa e seu ícone acompanham a seleção.
- Vértices e arestas suavizam mudanças de cor e seleção. As coordenadas não são interpoladas, preservando a resposta imediata do arraste.
- Dicas, mensagens, resultados e novas mensagens do chat têm feedback de entrada.
- Avançar/retroceder no simulador anima a explicação da etapa. A região `aria-live` permanece montada; o grafo não é remontado para obter o efeito.

`app/motion.css` concentra os efeitos; `components/ActionMotion.tsx` aplica o pulso usando a API nativa Web Animations e um único listener delegado, incluindo controles montados depois. Animações anteriores do mesmo controle são canceladas; os listeners e efeitos são liberados no unmount. Não há temporizador atrasando ações, envios ou etapas.

Todos os efeitos CSS são condicionados a `prefers-reduced-motion: no-preference`. O controlador de cliques consulta a preferência do sistema e cancela efeitos ativos quando o usuário pede redução de movimento. A preferência é respeitada sem modificar configurações do computador.

Validação inicial: TypeScript, build, formatação e suíte existente no workflow do PR. Na primeira entrega, a validação visual automática ficou pendente porque o controle do navegador no Windows não conseguiu confirmar a URL com segurança. Essa restrição foi respeitada.

Revisão de 23/11/2026: os fluxos visuais foram exercitados em Chromium, incluindo navegação, modais, etapas, página inicial educacional e ampliação dos grafos. A revisão encontrou e corrigiu uma camada persistente deixada por `animation-fill-mode: both`: os efeitos de entrada agora terminam sem reter um contexto de empilhamento. Capturas, matriz final de 96 combinações e limites da validação estão no [relatório complementar](responsiveness-followup.md). Não foram medidos FPS, homologados aparelhos físicos ou alterada a preferência do sistema para testar movimento reduzido.
