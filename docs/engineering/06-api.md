# Contratos das APIs novas

Todas as mutações usam JSON, mesma origem e cookie da conta; respostas privadas têm Cache-Control: private, no-store e Vary: Cookie. Identidade é inferida do cookie, nunca do corpo. Limites de corpo: conta/comunidade 4 KiB em caracteres; carreira 64 KiB em caracteres. As APIs antigas mantêm os contratos anteriores.

| Método / rota | Entrada principal | Saída / comportamento |
|---|---|---|
| POST /api/account | action register: name,email,password | autentica; recoveryCode uma vez; cookie HttpOnly |
| POST /api/account | action login: email,password | autentica; cookie |
| POST /api/account | action recover: email,code,password | nova senha/chave; invalida sessões anteriores |
| POST /api/account | action logout | revoga sessão local e expira cookie |
| GET /api/profile | cookie opcional | perfil privado da própria conta ou convidado |
| GET /api/career | cookie opcional | account false ou progresso, XP, nível, elos e conquistas |
| POST /api/career | start: stageId | attemptId + missão gerada no servidor |
| POST /api/career | hint: attemptId | dica de método; registra uso |
| POST /api/career | mistake: attemptId | registra erro da interação |
| POST /api/career | submit: attemptId,proof,mistakes,hints | valida prova; estado canônico; reenvio idempotente |
| GET /api/community | sem parâmetros, autenticado | perfil público próprio, vitrine, ganhos e amizades/pedidos |
| GET /api/community?profile=ID | ID público hexadecimal | projeção pública, self, canRequest e relação própria |
| GET /api/community?ranking=weekly | nenhum | top 20, início da semana e totais |
| POST /api/community | showcase: badges (até 3) | valida posse e salva vitrine |
| POST /api/community | request/accept/decline/cancel/remove: publicId | altera somente relação com a conta atual |

## Erros

200: operação atendida. 400: corpo, prova ou credenciais inválidas. 401: conta necessária. 403: fase bloqueada. 404: perfil público inexistente. 429: limite de janela excedido. Falhas internas devem evitar expor consultas, senha, tokens ou detalhes do banco; indisponibilidade de leitura retorna erro recuperável. A interface deve permitir repetir salvamento usando a mesma tentativa.

## Provas

Dijkstra envia distâncias finais (infinito serializado como null); topologia envia ordem e, se necessário, ciclo; buscas enviam a sequência; coloração envia cores; matrizes enviam células; árvore/induzido/complemento enviam seleção; fluxo envia fluxo físico e corte; Hamilton/Euler enviam percurso ou certificado. Não aceitar um simples completed=true do navegador.

## Limites

Conta: 15 tentativas por chave de endereço e 60 por IP em 15 min. Carreira: 240 operações por conta na janela. Social: 60 operações por conta na janela, limite de 100 vínculos no cadastro de pedidos. Limites são configurados no código atual, não uma promessa de capacidade de carga.
