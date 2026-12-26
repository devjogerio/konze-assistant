# Plano de Implementação — do scaffold ao go-live

> **Versão:** 1.0 · **Data:** 24/12/2026
> **Contexto:** [Plano de Ação](01-plano-de-acao.md) · [Roadmap](02-roadmap.md) · [Arquitetura](03-arquitetura.md) · [Módulos e Regras](04-modulos-e-regras.md) · [Backlogs](05-backlog-essencial.md) · [Roadmap de Desenvolvimento](10-roadmap-de-desenvolvimento.md)
> **Decisões:** [ADR 0001](adr/0001-monolito-modular-em-typescript.md) · [ADR 0002](adr/0002-regras-financeiras-por-contrato.md) · [ADR 0003](adr/0003-whatsapp-wppconnect-como-provedor-nao-oficial.md) · [ADR 0004](adr/0004-servico-python-de-ia-e-ocr.md)

## 1. Para que serve este documento

O Plano de Ação (`01`) e o Roadmap (`02`) dizem **o quê** entregar e **quando**; os backlogs (`05`, `06`) definem **critérios de aceite**; este documento responde **como** construir: quais work packages (WP) existem, em que ordem, com quais arquivos, rotas, tabelas, contratos e testes, e como saber que cada um terminou. O [Roadmap de Desenvolvimento](10-roadmap-de-desenvolvimento.md) distribui esses WPs em sprints de uma semana.

## 2. Ponto de partida (24/12/2026)

| Frente              | O que já está no repositório                                                                                                                                                                              | Situação                                                              |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Fundação TypeScript | Pacote npm único, aliases `@konze/*`, TypeScript strict, ESLint 10, Prettier 3, Vitest 5, `@konze/core` com dinheiro, planos e regras da proposta                                                         | Concluído                                                             |
| Banco               | Schema Drizzle com 18 tabelas e migração `0000_init.sql` **aplicada** no Postgres 17 via Docker (`npm run infra:up` + `npm run db:migrate`)                                                               | Migração aplicada; seed e restore pendentes (KZ-103)                  |
| API Node            | Fastify 5 com `/api/v1/health`, `/api/v1/ai/status`, `/api/v1/ai/assistant/answer`, `/api/v1/whatsapp/status`, `/api/v1/whatsapp/session/connect`; DI via `buildApp(options, deps)`; env validado com Zod | Parcial (sem auth, sem módulos de negócio)                            |
| Serviço Python      | `services/ai` (FastAPI): OCR assistido de painel e PIX por texto, FAQ lexical rastreável com fonte e handoff; sem geração livre e sem cobrança; `ruff` + `mypy --strict` + `pytest` (20 testes)           | Base pronta; OCR de imagem e LLM guardado entram nas histórias        |
| WhatsApp            | Porta `WhatsAppProvider` com `cloud_api` (padrão, envio de texto) e `wppconnect` (experimental, sessão por QR, `npm run whatsapp:login`); `phone.ts` E.164; ADR 0003                                      | Envio de texto e status; webhook, templates, mídia e outbox pendentes |
| Painel web          | SPA React 19: visão geral com status ao vivo do ecossistema, 15 rotas de módulos, banner de demonstração e build estático para GitHub Pages                                                               | Parcial (dados reais e auth pendentes)                                |
| App mobile          | Rota `/app`: moldura de celular no desktop, tela cheia no celular, PWA standalone, 5 abas (Início, Frota, Cobranças, WhatsApp, Mais) com dados fictícios                                                  | Protótipo navegável validado                                          |
| Qualidade e entrega | `npm run check` (37 testes Node), `npm run ai:check`, `npm run pages:build`, `.env.example`, `.gitignore`, CI (`ci.yml`) e deploy do Pages (`pages.yml`)                                                  | Pipeline configurado                                                  |
| Governança          | Documentação 01–10, ADRs 0001–0004, repositório público `devjogerio/konze-assistant`                                                                                                                      | Publicado                                                             |

**Ainda não existe:** autenticação/RBAC, CRUDs de frota e contratos, outbox e worker BullMQ, webhook e mídia, cobrança, caução, fidelidade, conciliação PIX, carregador, sinistros, multas, revisões, grupos, relatórios e o consumo de dados reais pelo painel/app. Nada disso está pronto e cada item tem WP e história abaixo.

## 3. Princípios de implementação

1. **Contrato antes do código.** Toda fronteira (rota, job, integração ou resposta do Python) nasce com schema Zod em `packages/contracts` (ou Pydantic em `services/ai`) e teste de parse válido/inválido no mesmo PR.
2. **Anatomia fixa de módulo.** `routes.ts` (HTTP + Zod) → `service.ts` (caso de uso e transação) → `repository.ts` (Drizzle) → `*.test.ts`. Regra financeira pura só em `@konze/core`; SDK externo só em `integrations/`.
3. **Dinheiro em centavos e snapshot por contrato** (ADR 0002). Fatura emitida não muda de valor; correção gera ajuste auditado.
4. **Idempotência e outbox por padrão.** Fato de negócio e mensagem nascem na mesma transação com `idempotency_key`; jobs usam `jobId` determinístico por competência; webhooks deduplicam por `wa_message_id`.
5. **IA sugere, humano decide** (ADR 0004). OCR devolve campos + confiança + `needs_review`; nenhuma baixa, reembolso ou cobrança de carregador ocorre sem confirmação registrada em `audit_logs`.
6. **Nada exposto sem autenticação.** Rotas administrativas — inclusive `/api/v1/ai/*` e `/api/v1/whatsapp/session/*` — ficam atrás de sessão/RBAC (WP-02) antes de qualquer deploy público.
7. **Placeholders não viram dívida silenciosa.** Cada rota hoje estática em `apps/web` é substituída por um hook de API no WP-11, mantendo o modo demonstração (`DEMO_MODE`) apenas para o build do GitHub Pages.

## 4. Mapa de work packages

| WP    | Tema                                | Fase · Semana | Backlog                              | Depende de           | Situação |
| ----- | ----------------------------------- | ------------- | ------------------------------------ | -------------------- | -------- |
| WP-00 | Fundação, CI e entrega contínua     | Fase 0 · S0   | KZ-101 a KZ-104                      | —                    | Em curso |
| WP-01 | Worker, filas e agendamento         | Fase 1–2 · S2 | KZ-302 (infra), KZ-401               | WP-00                | A fazer  |
| WP-02 | Identidade, sessão e auditoria      | Fase 1 · S1   | KZ-201, KZ-202                       | WP-00                | A fazer  |
| WP-03 | Frota e contratos                   | Fase 1 · S1   | KZ-211 a KZ-213                      | WP-02                | A fazer  |
| WP-04 | WhatsApp, outbox e mídia            | Fase 1 · S1–2 | KZ-301 a KZ-304                      | WP-01, WP-02, WP-03  | Parcial  |
| WP-05 | Cobrança semanal e caução           | Fase 2 · S3–4 | KZ-401 a KZ-404, KZ-411, KZ-412      | WP-01, WP-03, WP-04  | A fazer  |
| WP-06 | Quilometragem e OCR de painel       | Fase 2 · S5   | KZ-501 a KZ-503                      | WP-04, WP-05         | Parcial  |
| WP-07 | PIX e conciliação                   | Fase 2 · S5   | KZ-601, KZ-602                       | WP-05, WP-06         | Parcial  |
| WP-08 | Fidelidade e 26ª semana grátis      | Fase 2 · S5–6 | KZ-701, KZ-702                       | WP-05                | A fazer  |
| WP-09 | Atendimento, FAQ e handoff          | Fase 2 · S6   | KZ-801, KZ-802                       | WP-02, WP-04         | Parcial  |
| WP-10 | Operação ampliada                   | Fase 3 · S7   | KZ-811, 812, 821, 822, 901, 911, 921 | WP-04, WP-05, WP-09  | A fazer  |
| WP-11 | Painel web, app mobile e relatórios | Fase 3 · S5–7 | KZ-1001 a KZ-1004                    | WP-02, WP-05 a WP-08 | Parcial  |
| WP-12 | Qualidade, segurança e go-live      | Fase 4 · S8   | KZ-1101 a KZ-1104                    | WP-01 a WP-11        | A fazer  |

## 5. Detalhamento dos work packages

### WP-00 · Fundação, CI e entrega contínua

- **Objetivo:** fechar o gate G0 — pipeline, banco populável/restaurável e prontidão operacional.
- **Entregas:** `.github/workflows/ci.yml` (Node 24 + Postgres 17 de serviço; job Python com ruff/mypy/pytest) e `pages.yml` (build demo + deploy); proteção da `main`; badge e template de PR; `packages/database/src/seed.ts` (usuários fake, 3 veículos, 3 motoristas, contratos de exemplo); `GET /api/v1/ready` (Postgres, Redis, storage); runbook de backup/restore; Dependabot.
- **Aceite:** PR vermelho bloqueia merge; `npm run check` e `npm run ai:check` verdes no CI; `db:migrate` reexecutável em base limpa; restore cronometrado.

### WP-01 · Worker, filas e agendamento

- **Objetivo:** dar ao `apps/worker` um runtime real para jobs idempotentes.
- **Entregas:** conexão BullMQ/Redis (`REDIS_URL`), registro de handlers a partir de `apps/worker/src/jobs/catalog.ts`, agendamentos recorrentes em `America/Sao_Paulo` com `jobId` determinístico (`nome:competencia`), shutdown gracioso, heartbeat de saúde; alarme de job atrasado.
- **Testes:** dois agendamentos da mesma competência geram um único `jobId`; virada de dia/sábado no fuso correto; falha de Redis não derruba a API.

### WP-02 · Identidade, sessão e auditoria

- **Objetivo:** proteger o painel e as rotas administrativas com o mínimo privilégio.
- **Entregas:** `modules/auth`, `modules/users`; senha com argon2id; sessão em cookie `httpOnly`/`Secure`/`SameSite` com `SESSION_TTL_MINUTES` (tabela `sessions` ou cookie assinado); papéis `admin`, `manager`, `operator`, `finance` via hook `preHandler`; rate limit e bloqueio progressivo no login; helper `recordAuditLog(tx, evento)`; rotas `/api/v1/auth/{login,logout,me}` e `/api/v1/users`; tela de login e guarda de rota no painel; proteção de `/api/v1/ai/*` e `/api/v1/whatsapp/session/*`.
- **Regras:** toda ação sensível grava `audit_logs` sem PII desnecessária; usuário inativo não autentica; login/logout auditados.
- **Aceite:** testes de acesso permitido/negado por papel; sessão expira e pode ser revogada; rotas administrativas retornam 401/403 sem sessão.

### WP-03 · Frota e contratos

- **Objetivo:** base operacional (veículos, motoristas, contratos) com snapshot da proposta.
- **Entregas:** `modules/vehicles` (placa validada antiga/Mercosul e única, status, odômetro, limite do plano via `isVehicleCountWithinPlan`), `modules/drivers` (telefone E.164 único, ativo/inativo), `modules/contracts` (snapshot completo de `rental_contracts`, no máximo um contrato `active` por veículo, status e datas, encerramento/cancelamento com motivo); importador CSV com relatório de erros; rotas `/api/v1/{vehicles,drivers,contracts}`; telas `/frota` (abas veículos, motoristas e contratos).
- **Aceite:** alterar defaults não muda contrato existente (teste); veículo com histórico não é excluído; criação/alteração relevante auditada; V-06 com hipótese padrão registrada.

### WP-04 · WhatsApp, outbox e mídia

- **Objetivo:** mensagens ponta a ponta, sem duplicidade, com o provedor atrás da porta `WhatsAppProvider`.
- **Entregas:** `modules/notifications` (claim `SELECT … FOR UPDATE SKIP LOCKED`, retry com backoff, `failed`, reprocessamento manual), `modules/whatsapp` (webhook `GET` de verificação + `POST` com HMAC `X-Hub-Signature-256`, resposta 200 em < 5 s, processamento assíncrono, dedupe por `wa_message_id`), `modules/documents` + `integrations/storage` (S3 privado, chave única, SHA-256, URL assinada, MIME/tamanho); ampliar `cloud-api-provider` para templates e mídia; registro versionado de templates; envio via dispatcher do worker.
- **Regras:** WPPConnect segue o ADR 0003 (número dedicado, experimental, sem grupos); inbound oficial só pela Cloud API; allowlist de números de teste em homologação.
- **Aceite:** replay do mesmo webhook não duplica; dois workers não enviam a mesma mensagem; assinatura inválida → 401; falha de mídia reenfileira sem perder a mensagem.

### WP-05 · Cobrança semanal e caução

- **Objetivo:** fechamento de sábado e 9 parcelas de caução gerados e baixados com rastreabilidade.
- **Entregas:** funções puras `weekly-invoice.ts`, `deposit-schedule.ts` e parâmetros de calendário em `@konze/core`; `modules/billing` e `modules/security-deposit`; jobs `billing.thursday-reminder` (qui 09:00) e `billing.saturday-charge` (sáb 08:00); baixa manual, isenção e cancelamento com motivo e auditoria; baixa de parcela, saldo devedor, quitação e registro de devolução/retenção; migração `weekly_invoice_items` e, se exigido, `deposit_refunds`; rotas `/api/v1/invoices*` e `/api/v1/contracts/:id/deposit*`; telas `/cobrancas` e `/caucao`.
- **Regras:** `unique (contract_id, week_number)` e `unique (contract_id, installment_number)`; fatura paga nunca é alterada; V-02, V-03, V-06, V-12, V-13, V-16 como parâmetros do contrato.
- **Aceite:** simulação com 10 contratos gera 10 faturas únicas; reexecução não duplica nem altera; 9 parcelas de R$ 150,00 por contrato; baixa impacta fidelidade.

### WP-06 · Quilometragem e OCR de painel

- **Objetivo:** foto do painel → leitura revisável → excedente em centavos.
- **Entregas:** etapa de transcrição da imagem (Tesseract local ou provedor, isolada em `integrations/ocr`) chamando `POST /v1/ocr/mileage` do Python; `modules/documents` (pipeline `processing → needs_review → confirmed`, job `documents.ocr-retry`); `modules/mileage` (`mileage_readings` com `photo_document_id` único, confiança e status; confirmação/correção/rejeição com auditoria; odômetro nunca retrocede); `mileage.ts` no core para o excedente com snapshot; job `mileage.saturday-request` (sáb 09:00); rotas `/api/v1/mileage/*`; tela `/quilometragem`.
- **Regras:** OCR aqui já é assistido por texto (ADR 0004); limiar de confiança configurável; leitura pendente/rejeitada não gera excedente; V-01 e V-16.
- **Aceite:** imagem nítida e imagem ruim percorrem os dois caminhos; reenvio da mesma foto não duplica leitura; cálculo testado em 0 km, 1.800 km, fração e valores altos.

### WP-07 · PIX e conciliação

- **Objetivo:** comprovante recebido sugere vínculo; humano confirma a baixa.
- **Entregas:** pipeline de comprovante (imagem/PDF → texto → `POST /v1/ocr/pix`); `modules/payments` com `pending_review → confirmed | rejected`; dedupe por identificador E2E e hash; sugestão de vínculo com fatura aberta ou parcela de caução; rotas `/api/v1/payments*` (confirmar/rejeitar/conciliar manualmente); disparo da reavaliação de fidelidade após baixa; tela `/pagamentos`.
- **Regras:** somente `finance`/`admin` confirma; rejeição exige motivo e avisa o motorista; divergência de valor aparece em relatório.
- **Aceite:** comprovante válido sugere o vínculo correto; nenhuma baixa ocorre sem confirmação; duplicidade detectada; auditoria em cada decisão.

### WP-08 · Fidelidade e 26ª semana grátis

- **Objetivo:** apurar semanas em dia, enviar placar e liberar a semana grátis.
- **Entregas:** `loyalty.ts` no core (sequência, atraso zera, feriado não quebra, semana 26); `modules/loyalty`; `loyalty_weeks` único por contrato/semana; job `loyalty.weekly-score` (sáb 10:00); fatura da semana 26 com `is_free_week = true`, valor zero, status `waived`; mensagem de placar; rota `/api/v1/loyalty/*`; tela `/fidelidade`.
- **Regras:** V-02; pagamento parcial não conta como `on_time` (V-13); reprocessamento atualiza sem duplicar.
- **Aceite:** cenários de 25 semanas, atraso isolado, feriado e pagamento no limite; elegível recebe semana grátis e nenhum lembrete é cobrado.

### WP-09 · Atendimento, FAQ e handoff

- **Objetivo:** tirar dúvidas com fonte e escalar para humano quando necessário.
- **Entregas:** migração `knowledge_articles` (rascunho/aprovado/publicado, versão, vigência) e CRUD no painel; `modules/assistant` integrando o roteador de texto do webhook ao Python (`/v1/assistant/answer`); registro da interação em `messages`; sessão de handoff (pausa do bot, resumo da conversa, fila e atribuição); conjunto de 30 perguntas-gabarito como teste de avaliação; rota `/api/v1/assistant/*`; tela `/atendimento`.
- **Regras:** respostas só de artigos publicados; proibido prometer isenção ou valor fora do sistema; proteção contra prompt injection; PII minimizada; teto de custo e provedor generativo, se aprovados, entram como segundo estágio ancorado nos trechos e atrás do mesmo contrato.
- **Aceite:** 30 perguntas avaliadas sem invenção; fora da base → `handoff: true`; atendente retoma e pausa o bot.

### WP-10 · Operação ampliada

- **Objetivo:** carregador, sinistros, multas, revisões e decisão sobre grupos.
- **Entregas:** `modules/charger` (checklist fotográfico de entrega/devolução em `charger_events`; avaria sinalizada; decisão humana sobre os R$ 1.500,00 com evidências — V-04); `modules/claims` (detecção de sinistro → resposta imediata com **0800 222 8000** e **matrícula 1641362**, coleta de localização e fotos, alerta ao gestor, protocolo e status); `modules/fines` (manual/CSV, vínculo veículo/motorista/contrato, notificação, status — V-14); `modules/maintenance` (alerta por km com `maintenance.check-alerts` sobre leituras confirmadas — V-15); spike `KZ-901` e ADR: grupos só na API oficial, com plano alternativo de envio individual segmentado; telas `/carregador`, `/sinistros`, `/multas`, `/oficinas`, `/revisoes`.
- **Aceite:** nenhuma reposição de carregador é automática; simulação de sinistro envia telefone/matrícula corretos e alerta em < 2 min; multa notifica o responsável; alerta de revisão nasce da leitura confirmada.

### WP-11 · Painel web, app mobile e relatórios

- **Objetivo:** trocar dados fictícios por dados reais e entregar indicadores ao gestor.
- **Entregas:** camada `shared/api` no painel (fetch tipado com `@konze/contracts`, estados de carregamento/erro/vazio, paginação); substituição de `apps/web/src/demo/data.ts` por hooks reais nas 15 telas e nas 5 abas do `/app`, preservando `DEMO_MODE` para o Pages; permissões por papel na UI; migração `vehicle_costs`; `modules/reports` (filtros, CSV, lucro por placa — V-11); job `reports.weekly-summary` (sáb 18:00) e resumo ao gestor (V-08); telas `/relatorios` e `/configuracoes`.
- **Aceite:** fluxos críticos (fechamento, revisão de OCR, conciliação, contratos, sinistros) executáveis sem terminal; números conferem com faturas/pagamentos; CSV abre em planilha; app mobile funcional em tela de celular e instalável como PWA.

### WP-12 · Qualidade, segurança e go-live

- **Objetivo:** atravessar o gate G3 com evidência.
- **Entregas:** E2E Playwright dos fluxos críticos em homologação; UAT com gestor e financeiro; hardening OWASP (rate limit, CSP/cabeçalhos, uploads, dependências, `npm audit --omit=dev`); checklist LGPD (retenção, exportação/eliminação, subprocessadores); observabilidade (métricas, alertas, OTel/Sentry opcionais); runbook e plantão de sábado; cutover com carga inicial validada e ativação gradual (3–5 → 10 → 30 → 50 veículos); 30 dias de operação assistida.
- **Regras:** antes de atender motoristas reais, `WHATSAPP_PROVIDER=cloud_api` com templates aprovados (ADR 0003); segredos rotacionados; restore de backup validado.
- **Aceite:** 100% dos cenários críticos do UAT aprovados; achados altos/críticos corrigidos; quatro fechamentos reais acompanhados sem incidente crítico aberto.

## 6. Convenções técnicas e contratos

- **HTTP:** prefixo `/api/v1`; JSON em `camelCase` na API Node e `snake_case` no contrato do Python (`packages/contracts/src/ai.ts` faz a ponte); erro no formato `{ code, message, details? }`; datas ISO 8601; dinheiro sempre inteiro em centavos; IDs UUID.
- **Validação:** Zod em toda entrada de rota e job; Pydantic no Python; nenhum `any` sem justificativa.
- **Paginação e filtros:** `limit`/`offset` com teto, filtros explícitos por status/período/veículo; listas sempre ordenadas por campo determinístico.
- **Idempotência:** `Idempotency-Key` em POST financeiro quando o cliente puder reenviar; chaves internas por fato (`invoice:<id>:charge`, `loyalty:<contract>:<week>`).
- **Jobs:** nomes do catálogo (`apps/worker/src/jobs/catalog.ts`); handler registrado por nome; horários em `America/Sao_Paulo`; reprocessamento manual auditado.
- **Migrações:** `npm run db:generate` → revisão do SQL → aplicação em base limpa no CI → homologação → produção; forward-only e expand/contract.
- **Python:** novos endpoints sob `/v1`, schemas em `konze_ai/schemas.py`, sem estado e sem segredo; qualquer nova capacidade precisa de contrato Zod correspondente na API Node.

## 7. Migrações planejadas

| Migração                                    | WP    | Finalidade                                                        |
| ------------------------------------------- | ----- | ----------------------------------------------------------------- |
| `sessions` (se a sessão for persistida)     | WP-02 | Sessões revogáveis e TTL                                          |
| `weekly_invoice_items`                      | WP-05 | Itens discriminados da fatura (aluguel, excedente, pendências)    |
| `deposit_refunds` (se o gestor exigir)      | WP-05 | Devolução/retenção da caução com evidências                       |
| `knowledge_articles`                        | WP-09 | Base de conhecimento versionada do atendimento                    |
| `assistant_handoffs` (se necessário)        | WP-09 | Fila e atribuição de atendimento humano                           |
| `whatsapp_groups`, `whatsapp_group_members` | WP-10 | Grupos operacionais, somente se o spike na API oficial for viável |
| `vehicle_costs`                             | WP-11 | Custos por veículo e período para o lucro por placa               |

Todas são incrementais e numeradas após `0000_init`; nenhuma altera a migração inicial já aplicada.

## 8. Testes e critérios de aceite por camada

| Camada                  | Ferramenta                | O que precisa cobrir                                                          |
| ----------------------- | ------------------------- | ----------------------------------------------------------------------------- |
| Domínio (`@konze/core`) | Vitest                    | Fatura, caução, excedente, fidelidade, limites de plano, arredondamento       |
| Contratos               | Vitest                    | Parse válido e inválido de todo schema público                                |
| Rotas e serviços (API)  | Vitest + `app.inject()`   | Casos felizes, erros, RBAC, idempotência com adaptadores fake                 |
| Integração              | Vitest + Postgres 17 (CI) | Transações, constraints únicas, claim da outbox com dois consumidores         |
| Python (`services/ai`)  | pytest + `TestClient`     | OCR de painel/PIX, FAQ com fonte, fallback/handoff                            |
| E2E                     | Playwright (homologação)  | Login, contrato, fechamento, revisão de OCR, conciliação, sinistro, relatório |
| Aceitação               | UAT manual assistido      | Roteiro de negócio com gestor e financeiro                                    |

Portas de qualidade: `npm run check` (lint, typecheck, testes Node, build), `npm run ai:check` (ruff, mypy, pytest) e `npm run pages:build` (garante que o build de demonstração continua válido).

## 9. Ordem de execução

1. **Espinha dorsal (S1–S2):** WP-02 → WP-03 → WP-04, com WP-01 em paralelo assim que o WP-00 fechar o CI.
2. **Dinheiro (S3–S4):** WP-05 (cobrança e caução) e primeiro ensaio de sábado.
3. **Inteligência assistida (S5–S6):** WP-06 → WP-07 → WP-08 → WP-09, com WP-11 crescendo em paralelo.
4. **Ampliação (S7):** WP-10 e conclusão do WP-11 (relatórios, lucro por placa, resumo gerencial).
5. **Go-live (S8):** WP-12.

O caminho crítico é WP-02 → WP-03 → WP-04 → WP-05 → WP-06 → WP-07 → WP-12. Atraso em qualquer elo desse caminho ameaça o gate seguinte e deve ser comunicado ao PO em 24 h com opções de corte (ver `docs/02-roadmap.md`, seção 7).

## 10. Riscos técnicos e mitigação

| Risco                                                    | Mitigação                                                                                                          |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Aprovação de templates e número da Meta demorar          | Iniciar A08 na S1; homologar texto com WPPConnect em número dedicado (ADR 0003); nunca levar WPPConnect à produção |
| Sessão WPPConnect cair ou número ser bloqueado           | Número dedicado, sessão fora do Git, escopo restrito a status/texto; produção só na Cloud API                      |
| OCR de imagem real abaixo da meta de 85% sem revisão     | Separar transcrição da extração; confiança + revisão humana; medir taxa de revisão nas S4–S6                       |
| Resposta de IA inventar regra ou valor                   | FAQ determinístico com fonte; geração só ancorada em artigos; 30 perguntas de avaliação; teto de custo             |
| Regras `[V]` sem decisão do gestor                       | Hipótese padrão parametrizada por contrato e testada (ADR 0002); ajuste muda default, não estrutura                |
| Falha no sábado                                          | Congelamento de deploy sexta 18h → sábado 18h; idempotência; ensaios nas S4, S6 e S7; plantão                      |
| Volume acima de ~500 contratos                           | Índices e particionamento de tabelas históricas conforme gatilhos do ADR 0001                                      |
| Serviço Python fora do ar ou lento                       | Timeout por chamada, HTTP 503 `AI_UNAVAILABLE`, fallback de handoff; API sobe sem o Python                         |
| Rotas administrativas (IA, QR do WhatsApp) expostas      | WP-02 antes de qualquer deploy público; uso local até lá                                                           |
| `D:` exFAT sem symlinks (pacote único) e Windows no venv | Aliases `@konze/*`, `scripts/run-ai.mjs` e `scripts/build-pages.mjs` abstraem as diferenças de sistema             |

## 11. Critério de conclusão

Um WP é considerado concluído quando: critérios de aceite demonstrados em homologação; testes das camadas afetadas verdes; `npm run check` e `npm run ai:check` sem avisos novos; migração (se houver) revisada e aplicada em base limpa; ações sensíveis auditadas e respeitando `capabilities`; nenhum segredo em código ou log; documentação, backlog e runbook atualizados; e revisão aprovada por outra pessoa.
