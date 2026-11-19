# Segurança e privacidade

## Ativos e fronteiras

Proteger credenciais, sessões, identidade, progresso e relações. O navegador é não confiável. As funções da Vercel usam consultas parametrizadas em banco remoto comum. Nunca copiar token Turso para NEXT_PUBLIC, resposta HTTP, documento ou log. O repositório continua privado.

| Risco | Controle atual | Limite / evolução |
|---|---|---|
| Senha vazada em banco | scrypt com sal individual, comparação constante | revisar custo e usar auditoria externa antes de avaliação formal |
| Sessão roubada | token aleatório de 256 bits, hash no banco; HttpOnly, Lax, Secure em produção | XSS ainda pode agir na sessão; sem device management |
| CSRF / redirecionamento externo | origem + JSON em mutações; retorno restrito a caminhos locais | origin headers dependem do proxy e devem ser testados na Vercel |
| Adivinhação e spam | limites persistentes por conta/endereço/IP | NAT de escolas pode compartilhar limite; configurar após observar uso |
| IDOR em fase / vitrine / amizade | identidade do cookie, posse da tentativa e conquista; par canônico | IDs públicos são localizadores, não autorização |
| Farming / replay | grafo regenerado, prova válida, transação e chaves únicas | cliques e erros locais não têm replay antifraude completo |
| Falso vínculo de identidade | não unir GitHub e email automaticamente | e-mail não verificado; aluno não comprova identidade escolar |
| Exposição de aluno | projeção pública somente nome/progresso/insígnias; email privado; amigos privados | pseudônimo recomendado; painel de privacidade e bloqueios ainda não implementados |
| Chave de recuperação perdida | chave de 128 bits entregue uma vez; hash no banco; rotação e revogação | sem senha e sem chave, não há recuperação autônoma |

## Orientação ao mantenedor

- Faça backup e tenha fluxo de restauração testado antes de alterar schema.
- Não peça senha/chave de recuperação por mensagem. Não inclua dados reais em capturas ou issues.
- Inspecione dependências e autorizações na revisão de PR, sem assumir que testes provam ausência de vulnerabilidades.
- Antes de uso por uma instituição ou público menor de idade, defina responsáveis, necessidade de conta, aviso de dados públicos, retenção, atendimento e revisão jurídica apropriada. Este documento registra decisões técnicas, não fornece parecer legal.
- Incidente: restringir operação afetada, preservar registros mínimos, revogar sessões comprometidas, corrigir e restaurar com rastreabilidade. Não publicar detalhes de exploração contendo credenciais em issues abertas.
