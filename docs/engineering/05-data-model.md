# Modelo de dados

Migração: drizzle/0005_student_career.sql. Complementa as tabelas já existentes de perfis, convidados, salas, rodadas e mensagens; não remove dados antigos.

```mermaid
erDiagram
 profiles ||--o| credentials : acesso_email
 profiles ||--o{ account_sessions : autentica
 profiles ||--o{ career_attempts : tenta
 profiles ||--o{ career_progress : completa
 profiles ||--o{ study_days : estuda
 profiles ||--o{ achievements : conquista
 achievements ||--o{ profile_badges : pode_exibir
 profiles ||--o{ friendships : participa
```

| Entidade | Chave e dados principais | Integridade / uso |
|---|---|---|
| profiles | user_id; display_name; public_id; timestamps | public_id único e aleatório; nome não único |
| credentials | user_id; email único; password_hash; recovery_hash | nunca retornada por API de perfil |
| account_sessions | token_hash; user_id; expires_at | sessão de 30 dias, revogável |
| account_limits | hash da chave; hits; resets_at | limites compartilhados entre instâncias; janela de 15 min |
| career_attempts | id; user_id; stage_id; seed; status; erros/dicas; datas | prova vinculada a grafo e usuário; expira em 24 h |
| career_progress | user_id + stage_id; stars; xp; completed_at | uma linha por fase; melhor resultado; data da primeira conclusão |
| study_days | user_id + day | no máximo um dia contabilizado por conta/data |
| achievements | user_id + badge_id; earned_at | conquista permanente, sem duplicação |
| profile_badges | user_id + slot; badge_id único por usuário | slots 0..2, no máximo três; ganho verificado na aplicação |
| friendships | low_id + high_id; requester; state; created_at | par ordenado único; estado pending ou accepted |

## Transações e evolução

Cadastro cria perfil e credencial em lote atômico. Recuperação troca senha/chave e revoga sessões dentro de transação. Conclusão relê tentativa sob trava de escrita, atualiza progresso/dia/conquistas e marca tentativa concluída. Vitrine valida posse e substitui slots atomicamente. Aceite exige destinatário autenticado e estado pendente.

As migrações têm ledger próprio gw_migrations e transação por arquivo. Não editar SQL já aplicado: criar próximo arquivo numerado. O schema Drizzle também é mantido para consultas tipadas. O modelo de domínio usa StudyMission, StudyProof, Stage, Progress e CareerState; estes não são automaticamente o contrato de banco.

## Retenção

Sessões expiradas e limites antigos são limpos durante operações de conta. Tentativas abandonadas expiradas de um usuário são limpas ao iniciar outra. Progresso, dias, conquistas e amizades são persistentes. Não existe exclusão de conta pelo aluno nesta versão; a operação de remoção exige procedimento administrativo e backup controlado. Definir política institucional de retenção antes de adoção ampla.
