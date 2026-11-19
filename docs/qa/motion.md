# Animações de ações

Complemento à revisão de responsividade. Nenhuma dependência nova, migração ou alteração matemática.

- Cliques e ativações por teclado em botões e menus geram um pulso roxo de até 280 ms. O efeito não muda a dimensão do controle nem sua área de toque.
- Navegação e painéis entram com fade; menus e modais têm entrada curta. O indicador da aba ativa e seu ícone acompanham a seleção.
- Vértices e arestas suavizam mudanças de cor e seleção. As coordenadas não são interpoladas, preservando a resposta imediata do arraste.
- Dicas, mensagens, resultados e novas mensagens do chat têm feedback de entrada.
- Avançar/retroceder no simulador anima a explicação da etapa. A região `aria-live` permanece montada; o grafo não é remontado para obter o efeito.

`app/motion.css` concentra os efeitos; `components/ActionMotion.tsx` aplica o pulso usando a API nativa Web Animations e um único listener delegado, incluindo controles montados depois. Animações anteriores do mesmo controle são canceladas; os listeners e efeitos são liberados no unmount. Não há temporizador atrasando ações, envios ou etapas.

Todos os efeitos CSS são condicionados a `prefers-reduced-motion: no-preference`. O controlador de cliques consulta a preferência do sistema e cancela efeitos ativos quando o usuário pede redução de movimento. A preferência é respeitada sem modificar configurações do computador.

Validação: TypeScript, build, formatação e suíte existente no workflow do PR. Nesta atualização, a validação visual automática ficou pendente: o controle do navegador no Windows foi interrompido por não conseguir confirmar a URL com segurança. Não foram contornadas as restrições nem produzidas capturas que aparentassem comprovar a animação. As capturas da revisão de responsividade anterior continuam documentando apenas aquela revisão.
