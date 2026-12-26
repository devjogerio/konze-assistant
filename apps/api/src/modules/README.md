# Módulos da API

Cada módulo futuro entra aqui como uma pasta coesa, por exemplo `modules/billing/`.
O padrão é:

- `routes.ts`: rotas HTTP e validação de entrada com schemas de `@konze/contracts`.
- `service.ts` ou caso de uso: orquestração da regra, sem SQL nem detalhes de HTTP.
- `repository.ts`: acesso ao banco via `@konze/database`.
- `*.test.ts`: testes do módulo.

As regras puras (cálculos, políticas, parágrafos do contrato) ficam em
`packages/core`; os adaptadores externos ficam em `src/integrations`.

## Ordem planejada de implementação

1. `auth` e `users` — acesso ao painel e papéis.
2. `vehicles`, `drivers` e `contracts` — cadastros e regras do contrato.
3. `whatsapp` — webhook, envio, mídia e conversas.
4. `billing` e `security-deposit` — faturas de sábado, caução e lembretes.
5. `documents` e `mileage` — upload, OCR, revisão e excedente.
6. `payments` — comprovantes PIX e conciliação.
7. `loyalty` — semanas em dia, placar e 26ª semana grátis.
8. `assistant`, `charger`, `claims` — atendimento, carregador e sinistros.
9. `fines`, `maintenance` — multas e revisões por km.
10. `notifications`, `reports` e `dashboard` — resumo gerencial e painel.

Consulte `docs/04-modulos-e-regras.md` e os arquivos de backlog antes de iniciar
um módulo; os IDs das histórias estão mapeados em `docs/05-backlog-essencial.md`
e `docs/06-backlog-frota-e-web.md`.
