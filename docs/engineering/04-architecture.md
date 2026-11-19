# Arquitetura e decisões

## Contexto e componentes

```mermaid
flowchart LR
 Aluno[Aluno / visitante] --> UI[Next.js + React + SVG]
 UI --> Contas[API de contas]
 UI --> Carreira[API da carreira]
 UI --> Social[API de comunidade]
 UI --> Arena[APIs de salas existentes]
 Contas --> DB[(Turso/libSQL)]
 Carreira --> Dominio[Currículo + geradores + verificadores]
 Carreira --> DB
 Social --> DB
 Arena --> DB
 GitHub[GitHub PR + CI] --> Vercel[Vercel Node / gru1]
 Vercel --> UI
```

O monólito modular mantém a implantação simples. Regras compartilhadas ficam em lib/career e lib/study; rotas delegam a lib/server. CareerPage coordena o mapa e a persistência; StudyMission continua responsável pela interação visual. Banco e identidade nunca são escolhidos pelo cliente. IDs de tentativas, sementes e fase são emitidos pelo servidor.

## Decisões (ADR)

- ADR01 Vercel + Turso: aproveitar infraestrutura existente, sem servidor de sockets dedicado. Salas continuam com protocolo persistente anterior. Trade-off: chamadas ao banco e polling em vez de presença social em tempo real.
- ADR02 sessão opaca para e-mail: token aleatório no cookie, apenas hash no banco. Revogação simples e nenhum segredo global adicional obrigatório. Custo: consulta ao banco por sessão.
- ADR03 senha derivada com scrypt: sal aleatório por senha e comparação de tempo constante. Sem senha em texto nem recuperação por e-mail improvisada. Parâmetros atuais são os padrões do Node; reavaliar custo sob carga.
- ADR04 recuperação por chave de alta entropia: funciona sem provedor de mensagens. Limite explícito: perder senha e chave impede recuperação autônoma; e-mail não é comprovado. Não serve como atestado de identidade escolar.
- ADR05 IDs públicos aleatórios: esconder email/ID interno nas URLs. Perfil público mostra somente projeção permitida, nunca serialize a linha de credenciais.
- ADR06 XP por melhor fase: evita repetição ilimitada para pontuar. Permite refazer para aprender e manter elos.
- ADR07 amigos como par canônico: um par ordenado é único, evitando pedidos duplicados e aceite implícito em pedidos cruzados.
- ADR08 documentação em Markdown/Mermaid: legível no GitHub, versionada e revisável no mesmo PR. Não depende de ferramentas pagas de modelagem.

## Limites técnicos

A prova final é validada no servidor. Parte dos erros de interação é contada no navegador e transmitida; não há replay criptograficamente verificável de cada clique. As conquistas são incentivos educacionais, não certificados, premiações financeiras ou sistema antifraude profissional. Recomenda-se uma revisão externa antes de uso institucional com avaliações formais.
