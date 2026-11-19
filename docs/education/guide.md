# Guia de uso e operação

## Aluno

Abra **Academia → Plataforma de estudos → Aprender**. Os seis módulos estão em ordem de pré-requisitos, mas nenhuma aula é bloqueada para revisão. Cada aula oferece uma definição, exemplo visual, aplicação, prática e resumo. Nos exemplos, altere laços, paralelas e orientação e inspecione os vértices. Nas aulas de algoritmos, use a execução passo a passo.

Escolha Fácil/Média/Difícil e **Praticar esta aula**. A resposta pode ser desenhada com vértices/arestas ou preenchida na representação pedida. Os botões de seleção também permitem interação por teclado. **Pedir dica** revela até três orientações, sem desconto automático de nota. Depois de um erro, o treino explica o raciocínio e permite nova tentativa. Acertar conclui a aula; o percentual do módulo é atualizado.

**Continuar depois** preserva a sessão e as respostas já enviadas. Retome pela trilha ou por **Meu Progresso**, que também mostra resultados e revisões. Uma resposta ainda não enviada não é sincronizada. Como convidado, use o mesmo navegador/identidade para manter os dados; limpeza do armazenamento perde esse histórico. Criar conta não importa automaticamente práticas anteriores.

Em **Resolver Provas**, configure assuntos, dificuldade, 1–30 questões, limite opcional de até 120 minutos e correção imediata ou final. Os assuntos se alternam na ordem selecionada; o formulário avisa se a quantidade não inclui todos. O banco permite filtrar assunto, tipo e dificuldade da prática. Tempo estimado é orientação, não um limite obrigatório. No simulado há um envio por questão; questões em branco contam como erro na nota. O resultado mostra nota, percentual, tempo, assuntos, respostas enviadas, referências e sugestões de revisão.

Em **Simular Algoritmos**, escolha BFS, DFS, Dijkstra, Prim ou Kruskal, origem e velocidade. Para Dijkstra, escolha também o destino. Iniciar/Pausar controlam reprodução; Avançar/Voltar/Reiniciar funcionam sem animação. O editor permite alterar pesos e pontas, adicionar vértices/arestas, remover ligações e mudar a orientação. As alterações reiniciam a execução. Pesos negativos são rejeitados em Dijkstra com explicação; Prim/Kruskal exigem grafo não direcionado.

## Monitoria presencial

1. Entre com a conta existente (e-mail/senha ou GitHub opcional). Abra **Modo Monitoria**, dê nome à turma e escolha **Criar turma**. Cada turma pertence à conta criadora, sem necessidade de um papel administrativo global.
2. Compartilhe o código de dez caracteres ou o link exibido. Alunos entram em suas próprias contas e escolhem **Entrar na turma**. Saber o código permite associação: distribua-o apenas à turma pretendida.
3. Selecione a turma e crie uma **Lista de exercícios** com título, assuntos, quantidade, dificuldade e prazo opcional. Escolha correção imediata para prática guiada ou final para atividade reservada.
4. Na correção final, escolha liberar no término de cada aluno ou somente ao encerrar a atividade/prazo terminar. Em correção imediata, cada envio já libera sua resolução. Essa escolha precisa corresponder ao objetivo pedagógico da aula.
5. Alunos abrem **Abrir minha atividade / resultado**. Há uma participação por conta/atividade, que pode ser retomada. O grafo e a configuração são os mesmos para todos; as respostas são individuais. Para repetir a lista como nova tentativa, crie uma nova atividade.
6. **Apresentar questões** abre uma demonstração com grafo grande e controles de questão anterior/próxima, ocultar/revelar resolução e tela cheia. Questões de algoritmo também oferecem o simulador sobre a mesma rede. Essa demonstração não entra nas estatísticas.
7. Em **Diagnóstico da turma**, filtre atividade, assunto e período e escolha **Calcular indicadores**. Veja acertos/tentativas, participantes, respostas com ajuda, evolução diária, questões com maior proporção de erros e respostas individuais. Cada número vem de envios reais. O painel não inventa desempenho para questões em branco.
8. Se faltarem dados, recolha mais respostas. “Amostra pequena” não significa desempenho ruim. Os critérios de revisão são configuráveis; com menos de três alunos respondentes a cautela permanece. As recomendações orientam revisão e não certificam domínio.
9. **Encerrar e liberar correção** termina participações ainda abertas e libera as resoluções reservadas. Alunos podem escolher **Consultar liberação da correção** ou reabrir o resultado. A atividade permanece no histórico; não é reaberta silenciosamente.

Alunos não podem consultar estatísticas da turma, apresentações reservadas ou sessões dos colegas. Monitores não podem consultar turmas de outro responsável. Professores/monitores não recebem endereços de e-mail no diagnóstico.

## Executar localmente

Requisitos: Node.js 22.13+ (CI usa 24) e npm. Na raiz do repositório:

```powershell
npm ci
New-Item -ItemType Directory -Force work
$env:TURSO_DATABASE_URL='file:./work/local-education.db'
$env:TURSO_AUTH_TOKEN=''
npm run db:migrate
npm run dev
```

Abra http://localhost:3000/?view=learn. Não é preciso um serviço de e-mail ou conta de provedor para testar o cadastro local. Um convidado pode estudar sem banco; dados de contas e turmas exigem banco migrado. Variáveis já definidas no processo têm precedência sobre `.env.local`; use um arquivo local para testes e nunca a URL de produção.

Para verificar uma versão de produção local:

```powershell
npm run typecheck
npm run build
npm start -- --hostname 127.0.0.1 --port 3001
```

Em outro terminal, usando **o mesmo arquivo** que o servidor:

```powershell
$env:GRAPH_WARS_TEST_URL='http://127.0.0.1:3001'
$env:GRAPH_WARS_TEST_DATABASE_URL='file:./work/local-education.db'
npm test
```

Os testes criam identidades de teste e avançam prazos diretamente nesse arquivo. Sem as duas variáveis, as integrações HTTP ficam ignoradas; isso não equivale à validação completa. Arquivos de teste executam serialmente porque compartilham SQLite; testes de concorrência de entradas, envios e participação continuam disparando solicitações paralelas dentro de suas suítes.

## Persistência, autenticação e publicação

- **Produção:** reutiliza `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` da instalação existente. Use banco remoto compartilhado na Vercel, nunca SQLite em arquivo. Não adicione credenciais ao código ou a variáveis `NEXT_PUBLIC_*`.
- **Migração obrigatória:** `0006_educational_platform.sql` acrescenta seis tabelas educacionais e índices. Após backup e revisão, execute `npm run db:migrate` apontando explicitamente para o ambiente pretendido, antes do deploy. O build não migra o banco. A migração é incremental; não apaga perfis nem partidas.
- **Preview do PR:** use banco separado de produção, migre-o e configure as variáveis somente no ambiente Preview da Vercel. Uma prévia que herda o banco de produção sem `0006` não terá monitoria funcional. Não execute migrações automaticamente como parte de cada build concorrente.
- **Contas:** reutiliza o cadastro v5, com scrypt, sessão revogável e recuperação por chave. Guarde a chave fornecida no cadastro. Não há envio de mensagem/verificação de propriedade do e-mail. GitHub é opcional e requer as variáveis Auth.js já documentadas no README; contas de e-mail/GitHub permanecem identidades distintas.
- **Retorno de versão:** a migração é aditiva. Em caso de problema na interface, é possível voltar à versão anterior da aplicação preservando as novas tabelas para diagnóstico. Não aplicar scripts destrutivos de reversão aos dados de alunos.

Esta entrega fica em uma branch e PR para revisão. Não implica merge ou atualização automática do endereço oficial. O responsável pela publicação deve validar a prévia migrada e revisar o conteúdo com um docente antes de utilizar notas para decisões acadêmicas.
