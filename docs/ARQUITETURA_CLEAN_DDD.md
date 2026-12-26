# Arquitetura — Clean Architecture & DDD (Konze Assistant)

> **Versão:** 1.0 · **Data:** 26/12/2026  
> **Aplica:** `apps/api`, `apps/worker`, `packages/core`, `packages/contracts`, `packages/database`  
> **Relacionado:** `docs/03-arquitetura.md`, `docs/adr/0001-monolito-modular-em-typescript.md`, `docs/adr/0002-regras-financeiras-por-contrato.md`

Este documento consolida a aplicação de **Clean Architecture** (Uncle Bob) e **Domain-Driven Design** (DDD tático) ao Assistente Inteligente Konze, definindo camadas, limites de contexto, agregados, contratos e regras de dependência.

---

## 1. Visão geral

O sistema é um **monólito modular** organizado em três aplicações e três pacotes internos, com um serviço Python separado para IA/OCR. A arquitetura segue a regra de dependência: **dependências apontam para dentro**, e o domínio nunca depende de infraestrutura.

```
┌─────────────────────────────────────────────────────────────┐
│  Frameworks & Drivers   (Fastify, React, Drizzle, PostgreSQL)│
│  Interface Adapters    (routes, controllers, presenters)      │
│  Application           (casos de uso, serviços de aplicação)  │
│  Enterprise Business   (entidades, agregados, regras de domínio)│
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Camadas da Clean Architecture

| Camada | Pacote/Diretório | Responsabilidade | Pode depender de |
|--------|------------------|------------------|------------------|
| **Frameworks & Drivers** | `apps/api/src/server.ts`, `apps/api/src/config/`, `apps/api/src/integrations/` | Servidor HTTP, banco, Redis, SDKs externos, variáveis de ambiente | Todas as camadas internas |
| **Interface Adapters** | `apps/api/src/modules/*/routes.ts`, `apps/api/src/modules/*/repository.ts` | Rotas HTTP, validação Zod, serialização, repositórios SQL | Application, Domain |
| **Application** | `apps/api/src/modules/*/service.ts` | Casos de uso, orquestração transacional, regras de aplicação | Domain |
| **Enterprise Business** | `packages/core/src/*` | Entidades, value objects, agregados, regras puras de domínio | Nenhuma (zero dependências de runtime) |
| **Contracts** | `packages/contracts/src/*` | Schemas Zod de entrada/saída, formatos de erro, constantes | `zod` apenas |

### Regra de dependência

```text
apps/web  ──▶  @konze/contracts, @konze/core (tipos)
apps/api  ──▶  @konze/core, @konze/contracts, @konze/database, integrations
apps/worker ─▶ @konze/core, @konze/contracts, @konze/database
@konze/database ──▶ @konze/core (apenas defaults de colunas)
@konze/contracts ──▶ zod
@konze/core ──▶ (nada)
```

**`@konze/core` não importa nada de runtime.** Recebe dados por parâmetro e devolve resultados. É o conjunto de testes mais baratos e críticos do sistema.

---

## 3. DDD — Limites de contexto e agregados

O domínio da Konze está dividido em **bounded contexts** alinhados aos módulos da proposta comercial:

| Contexto | Módulo da API | Agregado raiz | Tabelas principais |
|----------|--------------|---------------|--------------------|
| Identidade | `auth`, `users` | `User` | `users`, `audit_logs` |
| Frota / Contratos | `contracts` | `RentalContract` | `vehicles`, `drivers`, `rental_contracts` |
| Atendimento WhatsApp | `whatsapp` | `Conversation` | `conversations`, `messages` |
| Documentos | `documents` | `Document` | `documents` |
| Notificações | `notifications` | `NotificationOutbox` | `notification_outbox` |
| Cobrança | `billing` | `WeeklyInvoice` | `weekly_invoices` |
| Caução | `security-deposit` | `SecurityDepositInstallment` | `security_deposit_installments` |
| Pagamentos | `payments` | `Payment` | `payments` |
| Quilometragem | `mileage` | `MileageReading` | `mileage_readings` |
| Fidelidade | `loyalty` | `LoyaltyWeek` | `loyalty_weeks` |
| Assistente (FAQ) | `assistant` | `KnowledgeArticle` | `knowledge_articles` (planejada) |
| Carregador | `charger` | `ChargerEvent` | `charger_events` |
| Sinistros | `claims` | `Claim` | `claims` |
| Multas / Revisões | `fines`, `maintenance` | `Fine`, `MaintenanceAlert` | `fines`, `maintenance_alerts` |
| Relatórios | `reports`, `dashboard` | — | `vehicle_costs` (planejada) + agregações |

### Padrões DDD aplicados

- **Entidade:** objeto com identidade (UUID v4) que muda ao longo do tempo (ex.: `RentalContract`, `WeeklyInvoice`).
- **Value Object:** objeto imutável sem identidade própria, validado no construtor (ex.: `Money` em centavos, `PhoneNumber`, `Plate`, `KmReading`).
- **Agregado:** cluster de entidades e value objects com consistência transacional, acessado apenas pela raiz (ex.: `RentalContract` agrega `Vehicle` e `Driver` via referências, não por embutimento).
- **Serviço de domínio:** lógica de negócio que não pertence naturalmente a uma entidade (ex.: cálculo de excedente de km em `@konze/core`).
- **Repositório:** abstração de persistência por agregado, implementada em `apps/api/src/modules/*/repository.ts` com Drizzle.
- **Evento de domínio:** fato de negócio persistido na `notification_outbox` para efeitos externos (outbox transacional).

---

## 4. Anatomia de um módulo de negócio

Cada módulo da API segue a estrutura:

```
apps/api/src/modules/<modulo>/
├── routes.ts       # Rotas HTTP + validação Zod de entrada/saída
├── service.ts      # Casos de uso + orquestração transacional
├── repository.ts   # Acesso ao banco com Drizzle (apenas queries)
├── types.ts        # Tipos TypeScript locais do módulo (se necessário)
├── *.test.ts       # Testes unitários e de integração do módulo
└── README.md       # Documentação do módulo (regras, backlog, DoD)
```

### Fluxo de uma requisição

```
HTTP Request
    │
    ▼
routes.ts  ──▶ valida entrada com Zod  ──▶ chama service.ts
    │                                       │
    │                                       ▼
    │                         service.ts ──▶ valida regras de negócio
    │                                       │ (usa @konze/core para cálculos puros)
    │                                       ▼
    │                         service.ts ──▶ repository.ts (transação)
    │                                       │
    │                                       ▼
    │                         repository.ts ──▶ Drizzle ──▶ PostgreSQL
    │                                       │
    │                                       ▼
    │                         service.ts ──▶ registra outbox (mesma transação)
    │                                       │
    │                                       ▼
    │                         service.ts ──▶ retorna resultado
    │                                       │
    ▼                                       │
routes.ts ◄── serializa resposta com Zod ◄──┘
    │
    ▼
HTTP Response
```

---

## 5. Ports & Adapters (integrações externas)

Toda integração externa fica isolada atrás de uma **porta** (interface) com **adaptadores** substituíveis, incluindo fakes para teste.

| Porta | Adaptador (produção) | Adaptador (dev/teste) | Local |
|-------|----------------------|-----------------------|-------|
| `WhatsAppProvider` | Cloud API (Meta) | WPPConnect experimental / Fake | `apps/api/src/integrations/whatsapp/` |
| `AiClient` | `services/ai` (FastAPI) | Fake / stub | `apps/api/src/integrations/ai/client.ts` |
| `Storage` | S3-compatível | Fake em memória / bucket local | `apps/api/src/integrations/storage/` |
| `Observability` | Sentry / OpenTelemetry | Desabilitado / coletor local | `apps/api/src/integrations/observability/` |

**Regra:** módulos de negócio nunca importam SDKs externos. Toda chamada externa passa por um adaptador injetado via `AppDependencies` (veja `apps/api/src/app.ts`).

---

## 6. Contratos (@konze/contracts)

Os schemas Zod definem a fronteira de entrada e saída da API:

```text
packages/contracts/src/
├── apiErrorSchema.ts        # Formato padronizado de erros
├── ai.ts                    # Contratos de IA/OCR (request, response, confidence)
├── whatsapp.ts              # Contratos de WhatsApp (webhook, envio, sessão)
├── billing.ts               # Contratos de cobrança (fatura, baixa, isenção)
├── mileage.ts               # Contratos de quilometragem (leitura, revisão)
├── loyalty.ts               # Contratos de fidelidade (semana, placar)
├── payments.ts              # Contratos de pagamento (comprovante, conciliação)
├── contracts.ts             # Contratos de frota (veículo, motorista, contrato)
├── index.ts                 # Exportação central de todos os schemas
└── constants.ts             # Constantes compartilhadas (limites, moeda, etc.)
```

---

## 7. Domínio puro (@konze/core)

O pacote `@konze/core` contém a lógica de negócio pura, sem I/O:

```
packages/core/src/
├── money.ts                 # Money (centavos), operações, formatação
├── plans.ts                 # Catálogo de planos (10/30/50 veículos, R$ 18,00/extra)
├── capabilities.ts          # Capabilities por plano
├── rules.ts                 # Regras da proposta comercial (snapshot por contrato)
├── excess-mileage.ts        # Cálculo puro de excedente de km
├── security-deposit.ts      # Regras de caução (9 parcelas, saldo, devolução)
├── loyalty.ts               # Regras de fidelidade (26ª semana grátis)
├── index.ts                 # Exportação pública do domínio
└── *.test.ts                # Testes puros (sem mocks de I/O)
```

**Convenção:** dinheiro sempre inteiro em centavos, sufixo `Cents`, nunca `float`/`double`.

---

## 8. Banco de dados (@konze/database)

Schema Drizzle com 18 tabelas (migração `0000_init.sql`), organização por domínio:

| Domínio | Tabelas |
|---------|---------|
| Identidade | `users`, `audit_logs` |
| Frota | `vehicles`, `drivers`, `rental_contracts` |
| Atendimento | `conversations`, `messages`, `notification_outbox` |
| Documentos | `documents` |
| Financeiro | `weekly_invoices`, `security_deposit_installments`, `payments` |
| Operação | `mileage_readings`, `loyalty_weeks`, `claims`, `charger_events`, `fines`, `maintenance_alerts` |

Convenções:
- UUID v4 gerado pelo banco; `timestamptz` para eventos, `date` para vencimentos.
- Idempotência por índices únicos (`wa_message_id`, `idempotency_key`, `contract_id + week_number`, etc.).
- `JSONB` apenas para conteúdo bruto/contexto, nunca como substituto de colunas de regra.
- `audit_logs` append-only para ações sensíveis.

---

## 9. Serviço de IA/OCR (services/ai)

Serviço **stateless**, Python 3.13 + FastAPI, sem acesso a banco/Redis/storage. É chamado apenas pela API Node via HTTP:

- **OCR assistido:** extração de quilometragem e bateria de fotos do painel; extração de dados de comprovante PIX.
- **FAQ rastreável:** respostas com fonte, confiança, sugestões e handoff para atendimento humano.
- **Contrato tipado:** definido em `@konze/contracts/src/ai.ts`.

Nenhum dado extraído por OCR gera cobrança ou baixa sem confirmação humana (ADR 0004).

---

## 10. Regras de resiliência e consistência

| Padrão | Descrição |
|--------|-----------|
| **Outbox transacional** | Todo efeito externo (mensagem WhatsApp) nasce na mesma transação do fato de negócio. |
| **Idempotência** | Chaves determinísticas impedem duplicidade em reexecuções e replays de webhook. |
| **Jobs determinísticos** | `jobId` por competência (ex.: `saturday-charge:2026-W52`), seguros para reexecução. |
| **Retentativas** | Backoff exponencial com jitter; após o limite, `failed` com erro visível e alerta. |
| **Webhooks** | Confirmação rápida (200 < 5s); processamento assíncrono na fila. |
| **Consistência financeira** | Transações `READ COMMITTED`; saldos derivados de lançamentos, não colunas soltas. |

---

## 11. Gatilhos de reavaliação arquitetural

Reavaliar esta decisão (e registrar novo ADR) quando ocorrer qualquer um dos cenários:

1. Necessidade de escalar módulos de forma independente (ex.: OCR consumindo mais recursos que o restante).
2. Crescimento do time para mais de 6 desenvolvedores com conflitos frequentes de entrega.
3. Volume acima de ~500 contratos ou dezenas de milhares de mensagens por mês.
4. Requisito de isolamento regulatório ou multiempresa (SaaS para vários clientes).
5. Ambiente de desenvolvimento com suporte a links simbólicos e necessidade real de releases independentes.

---

## 12. Resumo da estrutura de pastas

```
konze-assistant/
├─ .github/workflows/         # CI (Node + Postgres + Python) + CD (Docker) + Pages
├─ docker/                    # Dockerfiles (api, worker, web, ai) + nginx + .dockerignore
├─ docker-compose.yml         # Desenvolvimento local (Postgres + Redis + API + Worker + Web + IA)
├─ docker-compose.prod.yml    # Produção (com proxy reverso nginx)
├─ apps/
│  ├─ api/                    # Fastify: rotas, módulos, integrations (ports & adapters)
│  ├─ worker/                 # Jobs agendados + outbox
│  └─ web/                    # React 19 + Vite + React Router (painel + app mobile /app)
├─ packages/
│  ├─ core/                   # Domínio puro (Clean Architecture: inner circle)
│  ├─ contracts/              # Schemas Zod (contratos de API)
│  └─ database/               # Schema Drizzle + migrações
├─ services/ai/               # FastAPI: OCR assistido + FAQ (stateless)
├─ scripts/                   # run-ai.mjs, build-pages.mjs
├─ docs/                      # Arquitetura, ADRs, plano, roadmap, backlog, segurança
└─ package.json
```
