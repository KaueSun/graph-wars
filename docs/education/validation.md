# Validação, rastreabilidade e limites

## Evidências automatizadas

Validação local em Windows/Node 24, com migrações `0000`–`0006` aplicadas a **SQLite isolado**. Nenhuma migração desta entrega foi aplicada ao Turso de produção.

| Verificação                                            | Resultado                                                                        |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `npm run typecheck`                                    | Aprovada, TypeScript estrito sem erros                                           |
| `npm run build`                                        | Aprovada, build Next.js webpack e rotas da API educacional                       |
| `npm test` com servidor e duas variáveis de integração | **77 testes aprovados, zero falhas e zero ignorados**                            |
| `git diff --check`                                     | Aprovada                                                                         |
| Prettier nos novos módulos, testes e documentação      | Formatação conferida; não substitui análise estática de lint                     |
| Lint                                                   | Repositório sem script/configuração de lint; não se declara execução inexistente |

O workflow `Quality` executa instalação limpa, migração, tipos, build e todas as integrações com banco local descartável. Os arquivos de testes são serializados porque compartilham o mesmo SQLite; solicitações simultâneas continuam sendo testadas dentro dos cenários de concorrência. Uma execução inicial em paralelo entre arquivos falhou no início de uma fase v5; a mesma suíte isolada passou. A serialização remove a interferência de fixtures compartilhadas observada naquele arranjo, sem reduzir os cenários de corrida de participação, entrada ou envio.

## O que os testes novos verificam

- Graus com laços e paralelas, soma dos graus, vizinhança, adjacência/lista/incidência, orientação, componentes, pontes, articulações e classificações de passeios.
- BFS/DFS com ordem estável, fila/pilha, retorno, alcance direcionado, rede desconexa e independência entre estados armazenados.
- Dijkstra com empates, pesos zero, destino inalcançável e rejeição de pesos negativos/não finitos.
- Prim/Kruskal com empates, laços, pesos negativos e floresta desconexa; rejeição de orientação.
- Comparação dos novos algoritmos com referências independentes: Floyd–Warshall e enumeração exaustiva de subconjuntos de arestas em 45 grafos pequenos.
- 32 modelos × 3 dificuldades × 12 sementes = **1.152 questões reproduzíveis**, com referências aceitas pela correção. Esses testes de consistência são complementados por casos independentes, respostas erradas e soluções ótimas alternativas; não são a única evidência matemática.
- Matrizes direcionadas transpostas rejeitadas, listas equivalentes aceitas, partições renumeradas aceitas, seleção duplicada/cíclica rejeitada e árvores mínimas diferentes com o mesmo custo aceitas.
- Persistência local: tentativas, três níveis de dica, histórico, conclusão, simulado, término por prazo e separação entre identidades.
- API com três contas reais de teste: responsável, aluno e pessoa de fora. Criação/renomeação de turma, associação idempotente, atividade, início concorrente, resposta única, dicas, encerramento e correção comentada.
- Proteção de origem, autorização por turma/sessão e ausência de gabarito/nota/acertos em avaliação reservada, inclusive no histórico pessoal.
- Estatísticas calculadas dos envios, denominadores, ajuda, filtros, ausência de dados, amostra pequena e liberação posterior da correção.

Os testes anteriores de carreira, contas, perfis, amizade, recuperação, algoritmos, variedade de grafos, música, salas, revanches, prazos e migração continuam aprovados.

## Rastreabilidade dos critérios de aceite

| Critério                                  | Implementação e evidência                                                            |
| ----------------------------------------- | ------------------------------------------------------------------------------------ |
| Estudar e completar uma trilha            | `content`, `EducationHub`, `GraphLab`, `SessionPlayer`; testes de convidados e conta |
| Corrigir grafos e explicar erros          | `math`, `questions`; matrizes, incidências, árvores alternativas, 1.152 modelos      |
| Dicas progressivas                        | Três dicas/aula, registro por sessão/questão; testes de limite e retomada            |
| Simulados e histórico corretos            | `SessionConfig`, `resultsFor`, `scoreResults`, adaptadores local/servidor            |
| Cinco algoritmos reproduzíveis            | `trace`, `Simulator`; referências independentes e controle de estados                |
| Monitor criar atividade e aluno responder | Serviço educacional e `Mentoring`; testes HTTP de ponta a ponta                      |
| Diagnóstico com dados reais               | `diagnose` e consultas autorizadas; denominadores, filtros e amostras pequenas       |
| Permissões                                | Guardas de responsável/membro/dono da sessão; testes de acesso indevido              |
| Interface integrada                       | Academia existente, SVG compartilhado, paleta original, controles responsivos        |
| Documentação e operação                   | Auditoria, arquitetura/convenções, guia e este relatório                             |

## Revisão de interface

Revisão manual no navegador local, com telas de computador, tablet (768 px) e celular (390 px): navegação educacional, aula com laço, seleção do exemplo resolvido, dica, resposta incorreta e correção, retomada, conclusão e percentual do módulo, configuração/resultado de simulado, avanço/retorno do simulador, peso negativo, iniciar/pausar, criação de turma/lista e apresentação com resolução oculta/revelada. A revisão também verifica transbordamento horizontal, tabelas roláveis, foco e navegação principal por teclado. Não equivale a auditoria completa de WCAG, teste em dispositivos físicos ou estudo de eficácia pedagógica.

## Limitações e pendências reais

1. **Implantação:** PR preparado para revisão; merge e migração/publicação de produção permanecem pendentes por instrução do usuário. Preview precisa de Turso separado e migrado, conforme o guia.
2. **Uso acadêmico:** conteúdo e correção têm testes determinísticos; eficácia pedagógica e aderência à nomenclatura de cada professor precisam de revisão docente/piloto com alunos. Aulas explicam convenções que variam entre livros.
3. **Prática e avaliação:** grafos e algoritmos são públicos. A API não entrega correções reservadas, mas a plataforma não é um sistema de fiscalização ou prevenção de cola.
4. **Banco de questões:** há 32 modelos parametrizados e nove formatos, sem editor de enunciados arbitrários nem importação de PDFs. O responsável escolhe assuntos e gera listas; quantidade menor que assuntos inclui somente os primeiros, com aviso.
5. **Escala:** editor/animações são para redes pequenas, não milhões de vértices. Diagnóstico limita o recorte a 10.000 respostas recentes, declara o limite e exibe até 200 respostas individuais. Não houve ensaio de carga em infraestrutura Vercel/Turso.
6. **Persistência:** convidado depende do armazenamento do navegador; dados locais não são importados para conta. Rascunhos não enviados não são sincronizados. O banco conserva histórico, enquanto a interface pessoal exibe janelas de 100 sessões/500 respostas (50 na tabela).
7. **Gestão de turmas:** criação, renomeação, ingresso, listas e encerramento funcionam. Exclusão/arquivamento, remoção de membros, rotação do código e transferência de responsável não foram adicionadas. Código compartilhado permite ingresso; não usá-lo como segredo de avaliação.
8. **Contas:** reutiliza o mecanismo v5, sem verificação de propriedade do e-mail ou envio de recuperação por e-mail. Recuperação usa chave entregue no cadastro. Contas GitHub/e-mail não são vinculadas automaticamente.
9. **Automação visual:** fluxos de interface foram revisados manualmente; a suíte automatizada cobre domínio e API, sem nova dependência de navegador. Testes físicos multibrowser/leitor de tela ficam para homologação.

## Organização da entrega

Branch `feat/education-learning-exams-mentoring`, milestone educacional e issues #6 (núcleo), #7 (simulados/algoritmos) e #8 (monitoria) no Project existente. Issues permanecem abertas até revisão/merge; o PR referencia seu fechamento e não é mesclado automaticamente. Commits separam implementação, testes e documentação. Não há nova dependência de execução.
