# Arquitetura — Assistente Inteligente Konze

> **Versão:** 1.1 · **Data:** 24/12/2026
> **Decisões registradas:** [ADR 0001](adr/0001-monolito-modular-em-typescript.md) · [ADR 0002](adr/0002-regras-financeiras-por-contrato.md) · [ADR 0003](adr/0003-whatsapp-wppconnect-como-provedor-nao-oficial.md) · [ADR 0004](adr/0004-servico-python-de-ia-e-ocr.md)

## 1. Visão geral

O sistema é um **monólito modular em TypeScript** organizado em um único pacote npm com três aplicações (`apps/api`, `apps/worker`, `apps/web`) e três pacotes internos (`packages/core`, `packages/contracts`, `packages/database`), apoiado por um **serviço Python de IA e OCR** (`services/ai`). A API concentra HTTP, webhooks e regras de aplicação; o worker executa jobs agendados e processamento assíncrono; o painel web é uma SPA React com app mobile em `/app`; o domínio puro fica isolado em `@konze/core`; o Python resolve OCR assistido e FAQ rastreável atrás de contrato tipado (ADR 0004). O acesso ao WhatsApp passa por uma porta única com dois adaptadores: Cloud API oficial (padrão, alvo de produção) e WPPConnect experimental (ADR 0003).

```text
  Motorista ──▶ ┌──────────────────────────────────────────────┐
  (WhatsApp)    │ WhatsAppProvider (porta única)               │
                │  · cloud_api (oficial, padrão)               │
                │  · wppconnect (experimental, QR, ADR 0003)   │
                └────────┬───────────────────────▲─────────────┘
                         │ webhook oficial       │ envio (outbox: texto, templates, mídia)
                         ▼                       │
  Gestor ──HTTPS──▶ ┌────────────────────────────────────────────┐
  (navegador)       │ apps/web — SPA React 19 / Vite / Router     │
  ou celular        │ painel + app mobile /app (PWA) + demo Pages │
                    └───────────────────┬────────────────────────┘
                                        │ /api/v1 (mesma origem via proxy)
                                        ▼
                    ┌────────────────────────────────────────────┐
                    │ apps/api — Fastify 5                         │
                    │ health · ai proxy · whatsapp session         │
                    │ (Fase 1+): auth · frota · billing · payments │
                    │ mileage · loyalty · claims · assistant ...   │
                    │ integrations: ai/ · whatsapp/ · storage      │
                    └───┬─────────────────┬──────────────────┬─────┘
                        │ SQL             │ filas            │ HTTP (AI_SERVICE_URL)
                        ▼                 ▼                  ▼
                 ┌──────────────┐  ┌──────────────┐   ┌──────────────────────────┐
                 │ PostgreSQL 17│◀▶│ Redis 7      │   │ services/ai — FastAPI    │
                 │ Drizzle ORM  │  │ apps/worker  │   │ OCR assistido + FAQ      │
                 └──────────────┘  │ jobs/crons   │   │ (stateless, sem banco)   │
                                   └──────┬───────┘   └──────────────────────────┘
                                          │
                                          ▼
                              S3 (privado) · OCR/IA · observabilidade
```

- **PostgreSQL** é a fonte da verdade. O Redis guarda apenas filas e agendamentos (BullMQ), nunca estado de negócio.
- **S3** guarda binários (fotos, comprovantes, documentos) referenciados por `documents.storage_key`.
- **Worker** e API compartilham o mesmo código de domínio e banco; a API não processa OCR nem cron em linha.
- **`services/ai`** é stateless, não acessa banco, Redis nem storage e só é chamado pela API Node; a IA sugere dados e confiança, a decisão financeira continua humana e no domínio TypeScript.
- **`apps/web`** tem dois modos de build: completo (com backend) e demonstração estática para o GitHub Pages (`VITE_DEMO_MODE=true`, dados fictícios, sem chamadas reais).

## 2. Componentes e responsabilidades

| Componente           | Responsabilidade                                                                                                                   | Não faz                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `apps/web`           | Painel do gestor/financeiro e app mobile `/app`; navegação pelos 15 módulos; estados, permissões e revisões; build demo para Pages | Regra de negócio, cálculo financeiro, acesso direto ao banco    |
| `apps/api`           | Rotas REST e webhooks, validação de entrada, autenticação/RBAC, orquestração de casos de uso, ponte para IA e WhatsApp             | Cálculo de regra financeira fora do core; jobs de longa duração |
| `apps/worker`        | Consumo da outbox, chamadas de OCR/IA, apuração de fidelidade, resumo gerencial, alertas, retentativas                             | Exposição de HTTP público                                       |
| `services/ai`        | OCR assistido de painel e comprovante PIX por texto; FAQ rastreável com fonte, confiança, sugestões e handoff                      | Geração livre de texto, banco, storage, cobrança ou baixa       |
| `packages/core`      | Domínio puro: dinheiro em centavos, regras da proposta, planos e `capabilities`                                                    | I/O, banco, HTTP, SDKs, relógio global                          |
| `packages/contracts` | Schemas Zod de entrada/saída (inclui IA e WhatsApp), formatos de erro e constantes compartilhadas                                  | Regras de negócio                                               |
| `packages/database`  | Schema Drizzle das 18 tabelas, cliente de conexão, configuração e migrações (aplicada em dev via Docker)                           | Regras de negócio ou queries de caso de uso                     |
| `infra`              | `docker-compose` local com Postgres 17, Redis 7 e perfil `ai` (`python:3.13-slim`)                                                 | Configuração de produção                                        |

## 3. Fronteiras e regras de dependência

```text
apps/web ──▶ @konze/contracts, @konze/core (tipos/constantes)
apps/api ──▶ @konze/core, @konze/contracts, @konze/database, integrations (HTTP/SDKs só aqui)
apps/worker ─▶ @konze/core, @konze/contracts, @konze/database
apps/api ──HTTP──▶ services/ai (único chamador; contrato em @konze/contracts/src/ai.ts)
@konze/database ──▶ @konze/core (apenas defaults de colunas)
@konze/contracts ──▶ zod
@konze/core ──▶ (nada)
services/ai ──▶ (nada do monólito; FastAPI + Pydantic, sem estado)
```

- **`@konze/core` não tem dependências de runtime.** Recebe datas, valores e parâmetros por argumento; devolve resultados. É o lugar dos testes mais baratos e críticos.
- **Módulos de negócio não importam SDKs externos.** Toda integração externa (WhatsApp, OCR/IA, storage, observabilidade) fica em `apps/api/src/integrations` (e equivalente no worker) atrás de uma porta/adaptador. Em desenvolvimento e teste usa-se adaptador fake.
- **`apps/web` nunca importa `@konze/database`.** Consome apenas `/api/v1` e tipos/schemas de `@konze/contracts`.
- **Anatomia de um módulo da API** (detalhada em `apps/api/src/modules/README.md`):
  - `routes.ts` — rotas HTTP e validação Zod;
  - `service.ts` — casos de uso e orquestração transacional;
  - `repository.ts` — acesso ao banco com Drizzle;
  - `*.test.ts` — testes do módulo.
- **Pacote único e aliases:** o projeto não usa npm workspaces porque o volume `D:` deste ambiente é exFAT e não suporta links simbólicos. Os aliases `@konze/*` são resolvidos por `tsconfig.json`, Vite e Vitest. A fronteira é garantida por revisão de código e, como evolução, por `no-restricted-imports` no ESLint.

## 4. Módulos previstos

| Módulo (api)           | Responsabilidade                                              | Tabelas principais                                       | Backlog                |
| ---------------------- | ------------------------------------------------------------- | -------------------------------------------------------- | ---------------------- |
| `auth`, `users`        | Login, sessão, RBAC, usuários, auditoria                      | `users`, `audit_logs`                                    | KZ-201, KZ-202         |
| `contracts` (frota)    | Veículos, motoristas, contratos com snapshot, planos          | `vehicles`, `drivers`, `rental_contracts`                | KZ-211–KZ-213          |
| `whatsapp`             | Webhook, conversas, mensagens, templates e mídia              | `conversations`, `messages`                              | KZ-301–KZ-304          |
| `documents`            | Upload, storage, OCR, revisão e versionamento de evidências   | `documents`                                              | KZ-304, KZ-502, KZ-601 |
| `notifications`        | Outbox transacional, despacho, retentativas e reprocessamento | `notification_outbox`                                    | KZ-302                 |
| `billing`              | Faturas semanais, lembretes, cobrança, baixa e isenção        | `weekly_invoices`                                        | KZ-401–KZ-404          |
| `security-deposit`     | 9 parcelas de caução, baixa, saldo e devolução                | `security_deposit_installments`                          | KZ-411, KZ-412         |
| `payments`             | Comprovantes PIX, conciliação assistida e baixa confirmada    | `payments`                                               | KZ-601, KZ-602         |
| `mileage`              | Leituras de km/bateria, revisão e cálculo de excedente        | `mileage_readings`                                       | KZ-501–KZ-503          |
| `loyalty`              | Semanas em dia, placar e 26ª semana grátis                    | `loyalty_weeks`                                          | KZ-701, KZ-702         |
| `assistant`            | Base de conhecimento, respostas com fonte, fallback e handoff | `knowledge_articles` (migração planejada)                | KZ-801, KZ-802         |
| `charger`              | Entrega/devolução, checklist e reposição de R$ 1.500,00       | `charger_events`                                         | KZ-811, KZ-812         |
| `claims`               | Fluxo de sinistro, GPS, fotos, protocolo e alerta ao gestor   | `claims`                                                 | KZ-821, KZ-822         |
| `fines`, `maintenance` | Multas e alertas de revisão por quilometragem                 | `fines`, `maintenance_alerts`                            | KZ-911, KZ-921         |
| `groups`               | Grupos operacionais (se viável na API oficial)                | `whatsapp_groups`, `whatsapp_group_members` (planejadas) | KZ-901                 |
| `reports`, `dashboard` | Indicadores, lucro por placa, exportações e resumo gerencial  | `vehicle_costs` (planejada) + agregações                 | KZ-1001–KZ-1004        |

## 5. Fluxos-chave

### 5.1 Fechamento semanal de sábado

1. `billing.saturday-charge` (sábado, 08:00, `America/Sao_Paulo`) seleciona contratos ativos e calcula a fatura da semana com base no snapshot do contrato (e excedentes confirmados, quando aplicável).
2. Em uma transação, o serviço insere a fatura (`unique (contract_id, week_number)`) e registra a mensagem na outbox com chave de idempotência `invoice:<id>:charge`. Se a fatura já existe, o job não duplica nada.
3. O job `notifications.dispatch-outbox` (a cada minuto) reivindica itens vencidos, envia pelo adaptador do WhatsApp e atualiza `status`, `attempts`, `sent_at` e `last_error`.
4. O motorista recebe a cobrança; o lembrete de quinta (`billing.thursday-reminder`, 09:00) antecede o fechamento.
5. A baixa ocorre por confirmação humana de um pagamento (manual ou PIX conciliado), atualizando `weekly_invoices.status` e `paid_at`.
6. Ao final do sábado, `loyalty.weekly-score` apura a semana e atualiza `loyalty_weeks`; `reports.weekly-summary` (18:00) consolida o resumo do gestor.

### 5.2 Recebimento de webhook do WhatsApp

1. `GET /api/v1/webhooks/whatsapp` responde ao desafio de verificação da Meta com o `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
2. `POST /api/v1/webhooks/whatsapp` valida a assinatura `X-Hub-Signature-256` com o `WHATSAPP_APP_SECRET`; payload inválido é descartado com 401.
3. O evento é confirmado com 200 em menos de 5 segundos; o processamento pesado é enfileirado.
4. Para cada mensagem, `wa_message_id` garante deduplicação; conversa e mensagem são persistidas.
5. Mídias são baixadas da Graph API, validadas (MIME, tamanho), gravadas no bucket privado com hash SHA-256 e registradas em `documents`.
6. O tipo do conteúdo direciona o fluxo: texto → atendimento/FAQ; imagem → OCR de painel ou comprovante PIX conforme o contexto da conversa; localização → sinistro.

### 5.3 Foto do painel, OCR e excedente

1. `mileage.saturday-request` (sábado, 09:00) pede a foto do painel ao motorista.
2. A imagem recebida vira `documents` do tipo `panel_photo` e é processada pelo OCR (`documents.ocr-retry` reprocessa falhas a cada 15 minutos).
3. O OCR extrai quilometragem e bateria com percentual de confiança. Confiança abaixo do limiar ou divergência de odômetro leva a `needs_review`; caso contrário, a leitura fica pendente de confirmação.
4. Na revisão humana, o operador confirma ou rejeita a leitura (`mileage_readings.status`), atualizando o odômetro do veículo sem permitir retrocesso.
5. O cálculo puro em `@konze/core` aplica a franquia e o valor por km do snapshot do contrato e devolve `excessKm` e `excessAmountCents`; o valor é lançado na fatura da semana ou em fatura complementar, com auditoria.

### 5.4 Comprovante PIX e conciliação

1. O motorista envia imagem ou PDF do comprovante; o documento é do tipo `pix_receipt`.
2. O OCR extrai valor, data, pagador e identificador da transação; duplicidades são detectadas por identificador e hash.
3. O sistema sugere o vínculo com fatura em aberto ou parcela de caução e coloca o item na fila de conciliação (`payments.status = pending_review`).
4. O financeiro confirma ou rejeita com motivo. Somente a confirmação humana dá baixa (`confirmed`), registra `confirmed_by_user_id` e gera `audit_logs`.
5. A baixa atualiza a fatura/parcela e dispara a reavaliação da fidelidade.

### 5.5 Fidelidade e 26ª semana grátis

1. `loyalty.weekly-score` avalia as faturas da semana de cada contrato conforme o critério de “em dia” validado (`[V]`).
2. Cada semana é registrada em `loyalty_weeks` (`on_time`, `late`, `exempt`), única por contrato e semana.
3. O placar é enviado ao motorista pela outbox.
4. Ao completar 25 semanas em dia, a semana 26 é marcada como grátis (`is_free_week = true`, valor zero) e comunicada; a fatura grátis não é cobrada.
5. Atrasos, pagamentos parciais e o efeito da caução seguem a decisão do gestor registrada na Semana 0.

### 5.6 Sinistro

1. Mensagem com indício de sinistro é classificada e respondida imediatamente com **0800 222 8000** e **matrícula 1641362**.
2. O sistema abre um `claim` (`open`), solicita localização e fotos e alerta o gestor.
3. A cada evidência recebida, o `claim` avança (`awaiting_driver_info` → `sent_to_insurer` → `closed`) e o número de protocolo é registrado quando informado.
4. O gestor acompanha o caso no painel; o histórico fica vinculado ao contrato e à conversa.

## 6. Modelo de dados

O schema Drizzle tem **18 tabelas** (migração `packages/database/drizzle/0000_init.sql`):

| Domínio     | Tabelas                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------- |
| Identidade  | `users`, `audit_logs`                                                                          |
| Frota       | `vehicles`, `drivers`, `rental_contracts`                                                      |
| Atendimento | `conversations`, `messages`, `notification_outbox`                                             |
| Documentos  | `documents`                                                                                    |
| Financeiro  | `weekly_invoices`, `security_deposit_installments`, `payments`                                 |
| Operação    | `mileage_readings`, `loyalty_weeks`, `claims`, `charger_events`, `fines`, `maintenance_alerts` |

Convenções:

- **Identificadores:** UUID v4 gerado pelo banco; chaves estrangeiras com `restrict`, `set null` ou `cascade` conforme a natureza do vínculo (histórico financeiro nunca é apagado em cascata).
- **Dinheiro:** inteiro em centavos, sufixo `Cents` (ex.: `weekly_rent_cents`, `excess_mileage_cents_per_km`). Nunca `float`/`double`.
- **Tempo:** `timestamptz` para eventos (UTC no banco); `date` para vencimentos e competências; regras de calendário em `America/Sao_Paulo`. `weekly_due_weekday` segue `Date.getDay()` (6 = sábado).
- **Idempotência:** índices únicos em `notification_outbox.idempotency_key`, `messages.wa_message_id`, `weekly_invoices (contract_id, week_number)`, `security_deposit_installments (contract_id, installment_number)`, `loyalty_weeks (contract_id, week_number)`, `mileage_readings.photo_document_id`, `documents.storage_key` e `fines.external_id`.
- **Snapshot por contrato:** `rental_contracts` guarda os valores das regras vigentes (ver ADR 0002); mudanças de tabela de preços não alteram contratos existentes.
- **JSONB:** usado em `messages.payload`, `documents.metadata`, `audit_logs.metadata` e `notification_outbox.payload` como conteúdo bruto/contexto, nunca como substituto de colunas de regra.
- **Auditoria:** `audit_logs` é append-only; ações sensíveis (baixa, isenção, mudança de plano, alteração de regra, exclusão) registram ator, ação, entidade e metadados.
- **Migrações planejadas:** `sessions` (se a sessão for persistida no banco), `knowledge_articles` (base do atendimento), `vehicle_costs` (lucro por placa), `whatsapp_groups` e `whatsapp_group_members` (se o spike de grupos for viável). Todas entram como migrações incrementais na fase correspondente.

## 7. Integrações externas

| Integração             | Uso                                                                                         | Adaptador                                                                                             | Variáveis (`.env`)                                                                                                                                                                                                                                                                                                                                                     | Dev/teste                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| WhatsApp (porta única) | Envio de templates e respostas, webhook, download de mídia; sessão experimental por QR      | `integrations/whatsapp` (`factory.ts`, `cloud-api-provider.ts`, `wppconnect-provider.ts`, `login.ts`) | `WHATSAPP_PROVIDER` (`cloud_api` padrão ou `wppconnect`), `WHATSAPP_API_VERSION`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_ALLOWED_TEST_NUMBERS`; WPPConnect: `WPPCONNECT_SESSION`, `WPPCONNECT_FOLDER`, `WPPCONNECT_HEADLESS`, `WPPCONNECT_CHROME_PATH` | Adaptador fake/injetado + allowlist; WPPConnect só em número dedicado (ADR 0003)                    |
| Storage S3-compatível  | Fotos e documentos; bucket privado; URLs assinadas com expiração                            | `integrations/storage`                                                                                | `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE`                                                                                                                                                                                                                                                             | Fake em memória ou bucket local de teste                                                            |
| OCR/IA (Python)        | Extração assistida de km/bateria e dados de comprovante; FAQ rastreável com fonte e handoff | `integrations/ai/client.ts` → `services/ai` (FastAPI)                                                 | `AI_SERVICE_URL` (vazio = IA desabilitada); provedores futuros: `AI_PROVIDER`, `AI_API_KEY`, `AI_OCR_MODEL`, `AI_ASSISTANT_MODEL`                                                                                                                                                                                                                                      | Serviço local `npm run ai:dev` ou `ai:docker`; testes com `TestClient` e fixtures reais sanitizadas |
| Observabilidade        | Erros, traces e métricas                                                                    | `integrations/observability`                                                                          | `SENTRY_DSN`, `OTEL_EXPORTER_OTLP_ENDPOINT`                                                                                                                                                                                                                                                                                                                            | Desabilitado ou coletor local                                                                       |

Padrões obrigatórios: timeout por chamada, retentativa apenas em falhas transitórias, breaker para não derrubar o fechamento, nenhum SDK importado por módulo de negócio e credenciais exclusivamente do ambiente. A IA responde com `confidence`, `source` e `handoff`; nenhum dado extraído por OCR gera cobrança ou baixa sem confirmação humana (ADR 0004). Rotas `/api/v1/ai/*` e `/api/v1/whatsapp/session/*` devem ficar atrás de autenticação administrativa (KZ-201) antes de exposição pública.

## 8. Resiliência, idempotência e consistência

- **Outbox transacional:** todo efeito externo (mensagem) nasce na mesma transação do fato de negócio; se a transação falha, não há mensagem; se o worker falha, o item permanece pendente.
- **Chaves de idempotência** nas tabelas listadas na seção 6 impedem duplicidade em reexecuções, replays de webhook e concorrência entre jobs.
- **Jobs agendados** usam `jobId` determinístico por competência (ex.: `saturday-charge:2026-W52`) e são seguros para rodar mais de uma vez.
- **Retentativas:** backoff exponencial com jitter na outbox e nas integrações; após o limite, `failed` com erro visível no painel e alerta; reprocessamento manual registra auditoria.
- **Webhooks:** confirmação rápida (200) e processamento assíncrono; timeout e falha de mídia não perdem a mensagem, apenas a recolocam na fila.
- **Consistência:** operações financeiras em transação (`READ COMMITTED`); saldos e totais são derivados de lançamentos, não de colunas soltas; conciliação diária de faturas e pagamentos no hipercuidado.
- **Falhas previstas:** WhatsApp indisponível → outbox acumula e alerta; OCR indisponível → documentos ficam em `processing`/`needs_review` e o job de retry atua; S3 indisponível → webhook persiste a mensagem e o download é reenfileirado.
- **Timezone:** todos os crons usam `America/Sao_Paulo`; horários propostos no catálogo de jobs (`apps/worker/src/jobs/catalog.ts`) serão confirmados com o gestor antes da Fase 2.

## 9. Segurança na arquitetura

- Autenticação por sessão em cookie `httpOnly`, `Secure` e `SameSite`, com TTL configurável (`SESSION_TTL_MINUTES`); senha com hash forte; rate limit e bloqueio progressivo no login.
- RBAC por papel (`admin`, `manager`, `operator`, `finance`) aplicado no servidor, com a UI apenas refletindo permissões.
- Validação Zod em toda entrada; respostas de erro no formato de `apiErrorSchema`; sem vazamento de stack trace em produção.
- Webhook com validação de assinatura; URLs assinadas de curta duração; uploads com limite de tamanho, MIME permitido e nome de arquivo gerado pelo servidor.
- Logs sem dados pessoais completos (telefone mascarado) e sem segredos. Detalhes e checklist em `docs/07-seguranca-e-lgpd.md`.

## 10. Deploy e ambientes

- **Topologia de produção:** proxy reverso com TLS (terminação na borda) servindo a SPA estática e encaminhando `/api` para a API; worker como processo separado; PostgreSQL e Redis gerenciados; bucket S3 privado com criptografia e política de ciclo de vida; região preferencial `sa-east-1` (São Paulo).
- **Ambientes:** `development` (local com Docker), `homolog` (espelho de produção com número de teste do WhatsApp e dados fictícios/sanitizados) e `production`.
- **Entrega:** pipeline gera bundles (`npm run build`), constrói imagens de container e aplica migrações revisadas antes de subir API e worker; migrações seguem expand/contract para permitir deploy sem downtime.
- **Rollback:** aplicação volta à imagem anterior; migrações são forward-only (correção por nova migração). Backups do Postgres com retenção e PITR; restore testado na Semana 0 e antes do go-live.
- **Janela de mudança:** deploys de segunda a quinta; entre sexta 18h e sábado 18h, somente correções críticas aprovadas pelo Tech Lead.
- **CI/CD:** `.github/workflows/ci.yml` (Node 24 + Postgres 17 de serviço + job Python) e `.github/workflows/pages.yml` (build `npm run pages:build` em modo demonstração e deploy no GitHub Pages). Ver `docs/08-qualidade-e-operacao.md`.
- **Demonstração pública:** <https://devjogerio.github.io/konze-assistant/> é estática, sem backend, com banner de demonstração e dados fictícios; o app mobile fica em `/app`. Nunca recebe segredos nem dados reais.

## 11. Observabilidade

- **Logs:** JSON estruturado do Fastify (Pino), com `requestId`, `jobId`, módulo e duração; payloads sensíveis redigidos.
- **Saúde:** `GET /api/v1/health` (já existe) para liveness; `GET /api/v1/ready` na Fase 1 para checar banco, Redis e dependências essenciais.
- **Métricas técnicas:** taxa de erro 5xx, latência p95, conexões no banco, tamanho da fila, idade da outbox pendente, falhas de webhook, execuções de cron.
- **Métricas de negócio:** faturas emitidas e pagas, atrasos, leituras de OCR em revisão, comprovantes pendentes, sinistros abertos, tempo de resposta.
- **Alertas mínimos:** outbox pendente há mais de 15 minutos; falha no job de fechamento; erro 5xx acima de 1% em 5 minutos; OCR com falha repetida; cron de sábado não executado; certificado ou token do WhatsApp prestes a expirar.
- **Rastreamento:** OpenTelemetry e Sentry são opcionais e entram pelo adaptador `observability`; nenhum módulo de negócio depende deles.

## 12. Testes e evolução

- Testes unitários de domínio em `@konze/core`, testes de rota com `app.inject()`, testes de integração com Postgres real, testes E2E dos fluxos críticos do painel e testes de idempotência dos jobs. Linha de base em 24/12/2026: **37 testes Node em 10 arquivos** (`npm run test`) e **20 testes Python** (`npm run ai:test`).
- Adaptadores fake/injetados para WhatsApp, IA, OCR e storage garantem testes determinísticos e sem custo externo; o WPPConnect aceita `createFactory` injetado e o CI nunca abre navegador.
- A arquitetura é reavaliada quando ocorrer um dos gatilhos do ADR 0001 (volume de mensagens, tamanho do time ou necessidade de escalar módulos separadamente). Mudanças de decisão geram novo ADR.
