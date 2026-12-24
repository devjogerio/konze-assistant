# Worker Konze

Este workspace concentrará os jobs agendados e assíncronos do sistema:

- lembretes de quinta e cobranças de sábado;
- pedido de foto do painel e cálculo de quilometragem;
- placar de fidelidade e 26ª semana grátis;
- despacho idempotente da outbox de notificações;
- reprocessamento de OCR;
- resumo gerencial semanal e alertas de revisão.

## Estado atual (estrutura inicial)

- `src/jobs/catalog.ts` define nomes, descrição, cron, timezone e fase de cada job.
- `src/main.ts` apenas lista o catálogo; ainda **não** conecta ao Redis/BullMQ.
- A conexão real com BullMQ, os handlers e o agendamento entram na Fase 2, conforme
  `docs/02-roadmap.md` e `docs/03-arquitetura.md`.

Os horários do catálogo são padrões operacionais e precisam ser validados com o
gestor antes do go-live. Todos usam `America/Sao_Paulo`.
