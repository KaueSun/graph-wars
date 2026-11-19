# Planejamento, riscos e rastreabilidade

## Gestão

Quadro próprio: https://github.com/users/KaueSun/projects/2. Manter o projeto anterior do usuário intacto. Issues #1 carreira, #2 acesso, #3 social e #4 engenharia/endereço estão associadas ao milestone v5. Colunas: Todo, In Progress, Done. Concluir somente após PR integrado e evidência de validação.

Fluxo de branches: main publicável; feat/student-career-community nesta entrega; branches curtas feat/, fix/, docs/, chore/. PR com squash e exclusão da branch após integração. Templates orientam problemas, critérios e informações de teste. Check Quality executa testes em ambiente isolado; proteção de branch depende do plano/permissões do GitHub e não deve ser descrita como habilitada sem confirmação.

## Rastreabilidade

| Entrega | Requisitos | Componentes | Testes |
|---|---|---|---|
| #1 | RF01–06; RN02–06 | career.ts, proof.ts, server/career, CareerPage, StudyMission | career.test, student.integration, study.test |
| #2 | RF07–08; RN01/09 | server/accounts, server/auth, AccountForm, API account | student.integration; profile.test |
| #3 | RF09–11; RN07–08 | server/community, CommunityPanel, PublicProfile, CareerRanking | student.integration; ranking de perfil |
| #4 | RF12–13; RNF05 | docs/engineering, .github, README, homepage | checks, revisão documental e publicação |

## Riscos e mitigação

- Escopo amplo: modularizar e preservar arena; limitar a primeira versão social a pedidos explícitos, sem chat privado.
- Conteúdo inadequado à aula: referenciar material original e revisar com professor; matemática tem verificadores, pedagogia ainda precisa de validação humana.
- Abandono por bloqueio: permitir treino livre e repetição; não retirar XP por interrupção de sequência.
- Recuperação sem chave: orientação clara no cadastro; avaliar provedor de email em evolução futura, sem impor infraestrutura agora.
- Exposição de alunos: nomes opcionais/pseudônimos, email privado, controle de vitrine, revisão de política antes de adoção institucional.
- Indisponibilidade ou custo: começar no banco compartilhado atual e medir; definir SLOs só após observar produção.

## Evolução sugerida

Fase seguinte: revisão com alunos, acessibilidade, painel de privacidade/bloqueio e exclusão de conta. Depois: recuperação por email verificado, turmas e indicadores pedagógicos. Vinculação de provedores somente com prova de controle de ambas as contas. Não há estimativa de esforço fechada sem descoberta e priorização dessas futuras fases.

### Estado do GitHub nesta entrega

O repositório permanece privado. A API de proteção de branches respondeu 403: o plano atual exige GitHub Pro ou repositório público para esse recurso. A proteção obrigatória de main não foi habilitada, nem a visibilidade foi alterada para contornar o limite. Checks, PR, squash, exclusão da branch integrada e quadro de entregas são usados normalmente.
