# Requisitos e regras de negócio

| ID | Requisito / aceitação observável | Entrega |
|---|---|---|
| RF01 | Acessar carreira organizada pelas dez aulas; mostrar fases e dificuldade | #1 |
| RF02 | Ler explicação antes da fase ou jogar diretamente; poder consultar a teoria no treino | #1 |
| RF03 | Manipular grafos e confirmar construções matematicamente válidas | #1 |
| RF04 | Pedir dica de estratégia sem receber caminho, cores ou resposta final | #1 |
| RF05 | Desbloquear a próxima fase depois de concluir a anterior; repetir fases abertas | #1 |
| RF06 | Guardar estrelas, melhor XP, conquistas e dias de estudo na conta | #1 |
| RF07 | Criar conta, entrar, sair e recuperar acesso sem exigir GitHub | #2 |
| RF08 | Manter convidados no solo e nas salas; carreira local disponível | #2 |
| RF09 | Escolher até três conquistas já ganhas para vitrine | #3 |
| RF10 | Visitar perfis públicos a partir dos rankings de carreira e de contas nos duelos | #3 |
| RF11 | Enviar, receber, aceitar, recusar e cancelar pedidos; desfazer amizade | #3 |
| RF12 | Manter repositório, quadro, issues, PRs e documentação vinculados à versão | #4 |
| RF13 | Usar Vercel como endereço oficial | #4 |

## Regras

- RN01: identidade é imutável e independente do nome. Nomes de exibição repetidos são permitidos; e-mail de credencial é único, normalizado e privado.
- RN02: carreira concede uma, duas ou três estrelas: houve erro; sem erro com dica; sem erro e sem dica. XP = estrelas × 100. Fica salvo apenas o melhor resultado da fase. Reenvio da mesma tentativa não concede XP nem dia adicional.
- RN03: o nível é `floor(XP/1000)+1`. As fases seguem o catálogo STAGES, com aulas e três dificuldades. Uma fase fica disponível quando a anterior foi concluída.
- RN04: concluir uma atividade no dia mantém o elo. O dia vira à meia-noite de São Paulo. Ontem ainda conta como corrente ativa antes de estudar hoje; um dia inteiro sem conclusão interrompe a corrente. Não apaga fases, conquistas ou XP.
- RN05: repetir fase com nova tentativa conta como estudo do dia, mas não acumula XP ilimitado. Tentativas expiram após 24 horas.
- RN06: conquista é atribuída pelo servidor e só pode ser exibida por seu dono. São sete: primeira conexão, sem desvios, capítulo concluído, três elos, sete elos, dez fases e carreira concluída.
- RN07: pedidos opostos não aceitam amizade automaticamente. Apenas o destinatário aceita. Ninguém modifica vínculos de terceiros.
- RN08: ranking de carreira considera fases concluídas pela primeira vez desde segunda-feira em Brasília, ordenando melhor XP, quantidade de fases e primeira conclusão. Repetir uma fase de semana anterior não vira uma nova fase semanal.
- RN09: GitHub e e-mail são contas independentes; não unir pelo e-mail não verificado. Progresso antigo local e de convidado não é importado como pontuação verificada.

## Qualidade

RNF01 precisão matemática: verificadores determinísticos e referências independentes nos testes. RNF02 integridade: transações para conclusão e vitrine; chaves únicas para impedir duplicação. RNF03 segurança: senhas derivadas, cookies HttpOnly, sessão revogável, verificação de origem, limites e consultas parametrizadas. RNF04 responsividade: fluxo em coluna no celular e controles de alternativa ao SVG. RNF05 manutenção: TypeScript, módulos de domínio, SQL incremental, CI e documentação. RNF06 disponibilidade: falha de servidor mostra erro e permite repetir salvamento; não apresentar sincronização falsa. Metas de latência e disponibilidade ainda precisam de medições de produção.
