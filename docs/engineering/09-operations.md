# Operação e implantação

Produção oficial: https://graph-wars-rouge.vercel.app/. Vercel usa Node e funções em gru1; Turso permanece em São Paulo. O endereço antigo de Sites não é o endereço oficial do produto. O link histórico da conversa pode continuar visível no registro; use o link da Vercel nos convites e materiais novos.

## Antes de publicar v5

1. Validar o PR e testes com banco local isolado.
2. Confirmar backup/recuperação no provedor do banco conforme plano disponível. Não assumir retenção de backup sem verificar a conta Turso.
3. Aplicar npm run db:migrate no ambiente de confiança com as variáveis de produção já configuradas. A migração 0005 é aditiva e preserva as tabelas antigas.
4. Integrar em main após checks aprovados; a integração Vercel publica o commit. Conferir estado terminal da implantação no GitHub/Vercel.
5. Verificar acesso, carreira, ranking e uma sala com contas de teste autorizadas. Não colocar dados de teste no ranking real durante a validação automatizada.

## Configuração

TURSO_DATABASE_URL e TURSO_AUTH_TOKEN continuam obrigatórios para contas, carreira sincronizada e multiplayer. AUTH_SECRET e credenciais GitHub são opcionais para OAuth. Conta email/senha não exige serviço de e-mail. Sem banco, treino livre local permanece utilizável; carreiras sincronizadas e amizades não devem fingir sucesso.

## Reversão

Reverter o deploy para o commit anterior se o novo fluxo falhar. Manter a migração aditiva: não apagar dados ou executar down migration em incidente. Depois corrigir em novo PR. Recuperação de dados exige restauração separada, com cuidado para não apagar salas e progresso criado desde o backup. Nunca automatizar restauração destrutiva sem alvo e autorização claros.

## Rotinas

Monitorar erros das APIs, limites de tentativa, latência e crescimento de tabelas. Revisar tentativas expiradas e sessões, política de retenção e dependências. A limpeza oportunista atual não substitui uma política de retenção institucional. Nenhuma automação recorrente de manutenção foi criada nesta entrega.

A identidade de implantação antiga (.openai/hosting.json) foi retirada do repositório Next.js para evitar publicação acidental no Sites. A página histórica é tratada separadamente como encaminhamento para o endereço oficial.

O endereço histórico do Sites recebeu uma versão dedicada que responde com encaminhamento HTTP 303 para a Vercel, sem repassar corpo, query ou credenciais do visitante. O aplicativo é publicado somente no projeto Vercel; o encaminhamento preserva o uso dos links antigos.
