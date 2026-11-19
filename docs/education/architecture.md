# Arquitetura, contratos e convenções

## Organização

| Caminho                                                 | Responsabilidade                                                                                |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `lib/education/content.ts`                              | Seis módulos e 32 aulas tipadas; introdução, definição, exemplo, aplicação, resumo e três dicas |
| `lib/education/math.ts`                                 | Graus, vizinhança, matrizes/listas, componentes, pontes, articulações, propriedades e passeios  |
| `lib/education/questions.ts`                            | Gerador `edu-v1`, nove formatos de resposta e correção matemática                               |
| `lib/education/trace.ts`                                | Cinco algoritmos puros; sequência de estados completos independentes de React                   |
| `lib/education/model.ts`                                | Sessões, tentativas, resultados, pontuação e diagnóstico                                        |
| `lib/education/local.ts`                                | Adaptador local de prática como convidado                                                       |
| `lib/server/education.ts`                               | Autorização, configurações, persistência, avaliações, turmas e estatísticas                     |
| `app/api/education/route.ts`                            | GET/POST Node delegados ao serviço                                                              |
| `components/education`                                  | Trilha, exercício visual, exemplo resolvido, simulado, reprodução, monitoria e apresentação     |
| `drizzle/0006_educational_platform.sql`, `db/schema.ts` | Armazenamento incremental e descrição Drizzle                                                   |

`StudyGraph` preserva o contrato anterior: vértices com IDs/posições, arestas com ID/pontas/peso, orientação, origem e destino. IDs distinguem arestas paralelas. A validação do editor limita o tamanho da rede para evitar animações e buscas exponenciais inadequadas a uma aula.

`Question` contém enunciado, grafo e metadados públicos; **não contém gabarito**. `grade(question, answer)` produz `Mark` com correção, motivo e uma referência válida. Respostas são conjuntos, sequências, números ou mapas tipados, conforme o formato. Matrizes são indexadas por `linha:coluna`; listas aceitam diferentes ordens e preservam multiplicidade; componentes aceitam qualquer numeração que represente a mesma partição; árvores mínimas empatadas são aceitas pelo custo ótimo e pela validade estrutural. Euler/Hamilton reaproveitam a validação construtiva existente.

`SessionView` representa a sessão e sua política de correção; respostas ainda reservadas têm `correct: null`, sem nota nem `Mark`. Um resultado sem resposta conta como incorreto na nota do simulado, mas **não vira uma tentativa enviada nas estatísticas da turma**. `TraceStep` guarda mensagem, descobertos, processados, fronteira, ordem, arestas, distâncias, pais, custo e representantes de componentes. Retroceder restaura o estado completo, sem tentar desfazer mutações visuais.

## Convenções matemáticas

| Conceito                        | Convenção adotada                                                                                                                                                                                                                  |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ordem e tamanho                 | Respectivamente `                                                                                                                                                                                                                  | V   | `e` | E   | `; paralelas contam individualmente |
| Grau não direcionado            | Número de incidências; laço contribui 2; soma dos graus = `2                                                                                                                                                                       | E   | `   |
| Grau direcionado                | Cada arco soma 1 à saída da origem e 1 à entrada do destino; laço soma 1 a cada                                                                                                                                                    |
| Adjacência não direcionada      | Contagem de ligações fora da diagonal e **duas incidências por laço na diagonal**. Outra convenção possível usa 1; aqui a escolha é explicitada na aula e na atividade                                                             |
| Adjacência direcionada          | Linha = origem, coluna = destino; laço vale 1; paralelas somam                                                                                                                                                                     |
| Lista de adjacência             | Mesmas multiplicidades da matriz; laço não direcionado aparece duas vezes                                                                                                                                                          |
| Incidência não direcionada      | Linhas são vértices, colunas são IDs de aresta; laço vale 2                                                                                                                                                                        |
| Incidência direcionada          | −1 na origem, +1 no destino; coluna de laço é zero e não permite reconstruir sua posição                                                                                                                                           |
| Grafo simples                   | Sem laços e sem paralelas; em digrafos, arcos em sentidos opostos são distintos                                                                                                                                                    |
| Multigrafo/pseudografo          | Nesta trilha, multigrafo sem laços admite paralelas; pseudografo admite laços. A terminologia varia entre livros                                                                                                                   |
| Componentes/pontes/articulações | Conectividade não direcionada; a função de componentes usa o grafo subjacente se receber digrafo. As atividades desses assuntos são não direcionadas; não confundir com componentes fortemente conexas do treino anterior          |
| Passeio/trilha/caminho/ciclo    | Passeio aceita repetições; trilha não repete arestas; caminho não repete vértices; ciclo fecha e só repete o primeiro vértice. Em multigrafos, dois lados paralelos podem formar ciclo; um laço pode formar ciclo de comprimento 1 |
| Árvore                          | Grafo simples não direcionado, conexo e acíclico. Para `n≥1`, conexidade junto com `n−1` arestas caracteriza árvore                                                                                                                |
| Floresta geradora               | Uma árvore por componente; possui `n−c` arestas. Grafo desconexo não possui uma única árvore geradora                                                                                                                              |
| Euler/Hamilton                  | Euler usa cada aresta uma vez; Hamilton visita cada vértice uma vez, com fechamento quando pedido. A condição exigida aparece no enunciado                                                                                         |

## Regras de execução

BFS descobre ao enfileirar, processa em fila FIFO; DFS apresenta a pilha recursiva e os retornos. Vizinhos e raízes restantes seguem ordem lexicográfica dos rótulos; paralelas desempatam por ID. Nos exercícios BFS/DFS são pedidos somente os alcançáveis da origem. O simulador percorre também as raízes restantes, explicando a floresta de busca.

Dijkstra usa apenas pesos finitos não negativos, fixa a menor distância e desempata pelo rótulo. Não troca o pai em empate. Vértices inalcançáveis conservam `∞`; origem igual ao destino tem caminho vazio de custo zero. Prim e Kruskal aceitam pesos negativos, rejeitam orientação e usam peso/ID como desempate. Prim reinicia em outra componente quando necessário; Kruskal usa união de componentes e rejeita ciclos. Ambos produzem floresta mínima em rede desconexa. As implementações priorizam estados didáticos completos em grafos pequenos; não alegam complexidade de heap para Dijkstra/Prim.

## Dados e decisões de persistência

```mermaid
erDiagram
  profiles ||--o{ edu_classes : possui
  profiles ||--o{ edu_members : participa
  edu_classes ||--o{ edu_members : contem
  edu_classes ||--o{ edu_activities : oferece
  profiles ||--o{ edu_sessions : realiza
  edu_activities o|--o{ edu_sessions : origina
  edu_sessions ||--o{ edu_answers : recebe
  edu_sessions ||--o{ edu_hints : registra
```

As configurações e os enunciados gerados são armazenados como JSON na atividade e na sessão. Uma avaliação por aluno/atividade é protegida por transação e índice único. Envio de resposta e término são atômicos; simulados/atividades aceitam uma resposta por questão; treino permite novas tentativas. A conclusão da aula exige uma resposta correta; encerrar sem responder não conclui a aula. A nota é o percentual de acertos arredondado, apresentado também na escala 0–10; dicas não descontam pontos.

Convidados guardam até 100 sessões/500 respostas por identidade local em `localStorage`, com o mesmo motor de exercícios. A conta guarda dados no banco e exibe as últimas 100 sessões e 500 respostas liberadas; os dados antigos não são apagados. Práticas locais não são importadas automaticamente. Rascunhos ainda não enviados não são sincronizados. Conclusão é cumulativa; “prática consolidada” significa três últimas respostas corretas, sem pretensão de certificação ou diagnóstico clínico/pedagógico definitivo.

## Segurança e API

Todas as operações autenticadas usam a identidade estabelecida pelo servidor. Nenhuma aceita `ownerId`, `userId` ou nota do navegador. Mutações exigem JSON e mesma origem; Zod valida configurações, tamanhos e limites. Há limite de 300 operações por conta/15 minutos. Respostas são privadas e sem cache compartilhado. O responsável só consulta turmas próprias; alunos só consultam sessões próprias. Apenas o responsável recebe resoluções na apresentação. O conhecimento do código permite entrar na turma e acessar os enunciados, não as respostas de colegas.

| Método/ação em `/api/education`                          | Permissão e resultado                                                          |
| -------------------------------------------------------- | ------------------------------------------------------------------------------ |
| GET `progress`, `session&id=…`                           | Progresso/sessão da própria conta; convidado recebe `account:false`            |
| POST `start`                                             | Prática por `lessonId`/dificuldade ou simulado por configuração                |
| POST `answer`, `hint`, `finish`                          | Sessão própria; resposta com índice/valor, dica progressiva ou término         |
| GET `classes`; POST `createClass`, `join`, `renameClass` | Lista vinculada, criação, associação por código; renomear exige responsável    |
| GET `activities&classId=…`                               | Apenas membro ou responsável; lista não contém gabaritos                       |
| POST `createActivity`, `closeActivity`                   | Apenas responsável pela turma correspondente                                   |
| POST `startActivity`                                     | Apenas aluno associado; retoma a participação existente                        |
| GET `presentation&activityId=…`                          | Apenas responsável; enunciados e resoluções                                    |
| GET `stats&classId=…`                                    | Apenas responsável; filtros de atividade, assunto, período e regras de revisão |

Correção imediata libera cada envio por definição. Correção final pode ser liberada no término individual ou somente no encerramento/prazo da atividade. Antes da liberação não retornam acertos, nota ou resolução, inclusive no histórico pessoal. O prazo é verificado pelo servidor ao ler/enviar, sem depender do cronômetro do navegador ou de tarefa agendada.

Os algoritmos e seus verificadores são públicos e executáveis no cliente para prática. A plataforma não oferece fiscalização de provas: alguém com conhecimento técnico pode resolver um grafo público usando ferramentas próprias. O controle de liberação protege o gabarito servido pela API; não promete impedir que o aluno resolva matematicamente o enunciado fora da interface.

## Diagnóstico

Indicadores usam respostas efetivamente enviadas, com denominadores e participantes distintos. Ausência de resposta produz “sem dados”. Por padrão, menos de cinco respostas **ou** menos de três participantes sinaliza amostra pequena; o monitor pode configurar o mínimo de respostas e o limite de revisão (padrão 60%). Sugestões são regras explícitas, não texto gerado por IA. Uso de dicas é registrado separadamente da correção. O painel limita o recorte a 10.000 respostas recentes e declara o limite; exibe até 200 respostas individuais, protegido pela mesma autorização. Filtros de período devem ser reduzidos em turmas maiores.

Extensões futuras devem acrescentar um `Topic`/aula e seu gerador/validador com testes; mudanças de convenção precisam de versionamento para não reinterpretar sessões antigas. Buscas variam origem/destino e sentidos dos arcos, incluindo casos inalcançáveis; dificuldade altera ordem e hipóteses do grafo. O gerador desta entrega usa prefixo `edu-v1`; não alterar seus contratos silenciosamente.
