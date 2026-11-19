# Casos de uso e jornadas

| UC | Ator | Fluxo principal | Alternativa / pós-condição |
|---|---|---|---|
| UC01 Criar conta | visitante | e-mail, nome, senha; guardar chave; continuar | endereço em uso ou limite: orientar entrada/recuperação; nunca autenticar outra identidade |
| UC02 Entrar | aluno | e-mail e senha; cookie de sessão | mensagem genérica para credenciais inválidas |
| UC03 Recuperar | aluno | e-mail + chave + nova senha | chave usada é revogada, sessões antigas encerradas; entregar nova chave |
| UC04 Praticar | aluno/convidado | selecionar fase aberta; explicação ou jogo direto; manipular e concluir | erro orienta tentativa; dica preserva atividade; falha de rede permite salvar novamente |
| UC05 Evoluir | aluno | validar prova; gravar melhor resultado, dia e conquistas | duplicação não concede novo XP; fase seguinte fica aberta |
| UC06 Exibir conquista | aluno | abrir perfil, selecionar até três ganhas, salvar | conquista inexistente ou não ganha: rejeitar |
| UC07 Conectar colegas | aluno | abrir perfil/link; pedir; destinatário aceita | recusa, cancelamento ou remoção; não publicar lista privada de amigos |
| UC08 Descobrir perfis | visitante | ranking semanal; abrir jogador | convidados dos duelos não têm perfil público persistente |

```mermaid
sequenceDiagram
 participant A as Aluno
 participant UI as Navegador
 participant API as Servidor Next
 participant DB as Turso
 A->>UI: Selecionar fase e explicação opcional
 UI->>API: start(stageId), cookie
 API->>DB: Validar progresso e criar tentativa/seed
 API-->>UI: Grafo e ID da tentativa
 A->>UI: Construir solução / pedir dica
 UI->>API: hint ou mistake (quando aplicável)
 A->>UI: Concluir atividade
 UI->>API: submit(prova, tentativa)
 API->>API: Regenerar grafo e verificar prova
 API->>DB: Transação: melhor fase + dia + conquistas
 API-->>UI: Estado canônico atualizado
 UI-->>A: Estrelas, elos e nova fase
```

```mermaid
stateDiagram-v2
 [*] --> Bloqueada
 Bloqueada --> Disponivel: fase anterior concluída
 Disponivel --> Preparacao: selecionar
 Preparacao --> EmJogo: ler teoria ou pular
 EmJogo --> EmJogo: erro / dica / recomeço
 EmJogo --> Salvando: prova local válida
 Salvando --> Salvando: repetir envio após falha
 Salvando --> Concluida: servidor confirma
 Concluida --> EmJogo: nova tentativa
```
