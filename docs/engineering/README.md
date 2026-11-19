# Engenharia de software — Graph Wars v5

**Evolução educacional em revisão:** consulte [o complemento de engenharia da plataforma](../education/README.md), com auditoria, contratos matemáticos, turmas/permissões, guia operacional e validação. Ele descreve a nova branch e as issues #6–#8; os documentos abaixo preservam a baseline v5 da arena e carreira.

Produto: apoio ao aprendizado de Teoria dos Grafos, com prática visual, progressão e colaboração entre alunos. Baseline: 19/11/2026. Este conjunto descreve o comportamento implementado e distingue limites atuais de evolução planejada. Documentos Markdown e diagramas Mermaid são versionados com o código.

**Produção:** https://graph-wars-rouge.vercel.app/
**Código:** https://github.com/KaueSun/graph-wars
**Quadro:** https://github.com/users/KaueSun/projects/2
**Versão:** milestone v5; issues #1–#4.

## Índice

1. [Visão e escopo](01-vision.md)
2. [Requisitos e regras](02-requirements.md)
3. [Casos de uso e jornadas](03-use-cases.md)
4. [Arquitetura e decisões](04-architecture.md)
5. [Modelo de dados](05-data-model.md)
6. [Contratos de API](06-api.md)
7. [Segurança e privacidade](07-security.md)
8. [Plano de testes e aceitação](08-quality.md)
9. [Operação, implantação e reversão](09-operations.md)
10. [Planejamento, riscos e rastreabilidade](10-project.md)
11. [Manual do aluno](11-user-guide.md)

## Convenções

RF = requisito funcional; RNF = qualidade; RN = regra de negócio; UC = caso de uso. O banco é Turso/libSQL; migrações SQL numeradas são a fonte da evolução de schema. Exemplos não contêm segredos nem dados reais de alunos. A cobertura das aulas e convenções matemáticas detalhadas permanece em [study-coverage.md](../study-coverage.md).

## Manutenção

Cada PR deve atualizar os documentos afetados. A aprovação de build não equivale à comprovação de eficácia pedagógica: ainda é necessário observar estudantes reais, medir dificuldades e revisar atividades com um docente. Este pacote não representa certificação de segurança, acessibilidade ou conformidade legal.
