# Qualidade, testes e critérios de aceite

## Estratégia

1. Testes de domínio: sementes, provas de todas as fases, algoritmos de referência, elos em fronteiras de data e requisitos das conquistas.
2. Integração HTTP com banco SQLite isolado: cadastro de duas identidades com o mesmo nome; senha inválida; origem inválida; progresso por fase; tentativa alheia; prova forjada; dica; reenvio; vitrine sem posse; privacidade; pedidos cruzados; aceite indevido; recuperação e revogação.
3. Regressão: validações matemáticas, salas persistentes, nomes repetidos, música, migração e ranking da arena.
4. Verificação no navegador: teoria antes de jogar, primeira fase até salvar, leitura em celular, perfil e feedback de falha.

## Execução reproduzível

Configure TURSO_DATABASE_URL=file:./work/ci.db e token vazio; crie work; migre e faça build. Inicie em 127.0.0.1:3001. Defina GRAPH_WARS_TEST_URL=http://127.0.0.1:3001 e GRAPH_WARS_TEST_DATABASE_URL=file:./work/ci.db antes de npm test. Não execute integração contra Turso de produção. Sem variáveis, os testes de integração são explicitamente ignorados; não contar skip como sucesso de integração.

A CI repete instalação, migração local, tipos, build e suíte completa contra servidor. Os testes mutam somente o banco de teste. A documentação de release/PR deve registrar contagem e resultado realmente obtidos.

## Matriz de aceitação

| Área | Evidência mínima |
|---|---|
| Carreira | Todas as fases têm prova válida; bloqueio por pré-requisito; primeira e última fase concluíveis |
| Elos | Virada 02:59:59Z/03:00:00Z em São Paulo; lacuna; duplicação no mesmo dia |
| Conquistas | Ganhos coerentes, persistentes e vitrine sem privilégio indevido |
| Contas | Acesso volta em nova sessão; hash não contém senha; logout e recuperação revogam acesso |
| Social | Só destinatário aceita; nomes iguais mantêm IDs distintos; visitante não recebe email |
| Resiliência | Reenvio da tentativa não duplica XP; falha mostra mensagem e retry |
| Interface | Layout sem rolagem lateral em tela de celular; controles de teclado e alternativa ao SVG |

## Validação ainda necessária

Teste com estudantes reais e docente, auditoria de acessibilidade com tecnologia assistiva, carga com muitas turmas, revisão externa de segurança e exercício de restauração de banco. Não apresentar essas atividades como realizadas sem evidência.

## Evidência da entrega v5

Verificação local em 19/11/2026: TypeScript e build Next.js aprovados; 67 testes aprovados, zero falhas e zero skips, incluindo integração completa das 63 fases, contas, recuperação, vitrine, amizades e salas persistentes. No navegador: convidado com progresso após recarregar; cadastro e primeira fase de conta; duas conquistas salvas e visíveis no perfil público; verificação móvel a 390 × 844 sem rolagem lateral. A verificação não usou dados de alunos nem inseriu testes no banco de produção.
