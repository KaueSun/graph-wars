# Como contribuir

Use `main` para versões publicáveis e branches curtas: `feat/`, `fix/`, `docs/`, `chore/` seguidas do assunto. Abra uma issue com problema e critérios de aceitação; mova-a no projeto Graph Wars e vincule o PR. Não crie branches por pessoa nem branches permanentes por aula.

Rode `npm ci`, configure um banco SQLite local ignorado pelo Git, migre e execute tipos, testes e build. Testes de integração exigem servidor local e variáveis GRAPH_WARS_TEST_*. Nunca aponte testes para Turso de produção. A migração SQL numerada é a fonte de implantação; mantenha o schema Drizzle correspondente.

Prefira PRs pequenos, descrição de comportamento, evidências de teste e tratamento explícito de migrações. Faça squash após os checks aprovados. O mantenedor pode revisar o próprio trabalho em projeto individual; revisão externa é recomendada para autenticação e privacidade. Conflitos matemáticos exigem um contraexemplo e uma referência verificável.

Não faça commits de PDFs pessoais, capturas com dados privados, segredos, bancos ou dados de alunos. Reporte segurança em canal privado do mantenedor; não publique formas de acesso a contas em issues.
