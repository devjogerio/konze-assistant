# Konze · Assistente Inteligente

[![CI](https://github.com/devjogerio/konze-assistant/actions/workflows/ci.yml/badge.svg)](https://github.com/devjogerio/konze-assistant/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/devjogerio/konze-assistant/actions/workflows/pages.yml/badge.svg)](https://github.com/devjogerio/konze-assistant/actions/workflows/pages.yml)

Sistema de gestão de locação de veículos via WhatsApp e painel web para a
**Konze Locação e Comércio de Veículos Ltda**. A base foi extraída da Proposta
Comercial de 22/12/2026 e cobre as rotinas de fechamento de sábado, caução,
quilometragem, fidelidade, carregador, sinistros e gestão da frota.

- **Demonstração pública (GitHub Pages):** <https://devjogerio.github.io/konze-assistant/>
- **App mobile (demonstração):** <https://devjogerio.github.io/konze-assistant/app>
- **Repositório:** <https://github.com/devjogerio/konze-assistant>

> **Estado atual (24/12/2026):** base da Fase 0 concluída e ecossistema inicial em
> execução — banco PostgreSQL 17 migrado via Docker (18 tabelas), API Fastify com
> healthcheck e rotas de IA/WhatsApp, serviço Python de OCR assistido e FAQ em
> `services/ai`, integração WhatsApp plugável (Cloud API oficial como padrão e
> WPPConnect experimental), painel web com status ao vivo, app mobile com cara de
> aplicativo de celular e demonstração pública no GitHub Pages. As regras de negócio
> dos módulos começam na Fase 1, seguindo o [plano de implementação](docs/09-plano-de-implementacao.md)
> e o [roadmap de desenvolvimento](docs/10-roadmap-de-desenvolvimento.md).

## Stack

| Camada             | Tecnologia                                          | Observação                                                        |
| ------------------ | --------------------------------------------------- | ----------------------------------------------------------------- |
| Runtime            | Node.js 24+ e TypeScript 5.9                        | ESM, modo `strict`                                                |
| API                | Fastify 5 + Zod 4                                   | HTTP, webhooks, regras de aplicação e ponte para IA/WhatsApp      |
| Banco              | PostgreSQL 17 + Drizzle ORM                         | Dinheiro em centavos; migração `0000_init` aplicada via Docker    |
| Filas              | Redis 7 + BullMQ                                    | Redis já sobe no compose; BullMQ entra na Fase 2                  |
| IA e OCR           | Python 3.13 + FastAPI (`services/ai`)               | OCR assistido de painel e PIX; FAQ rastreável com fonte e handoff |
| WhatsApp           | Cloud API (Meta) + WPPConnect                       | Porta `WhatsAppProvider`; WPPConnect é experimental (ADR 0003)    |
| Painel web         | React 19 + Vite 8 + React Router 8                  | SPA responsiva com modo demonstração para o GitHub Pages          |
| App mobile         | Rota `/app` em React + PWA                          | 5 abas, moldura de celular no desktop e tela cheia no celular     |
| Testes e qualidade | Vitest 5, ESLint 10, Prettier 3, Ruff, Mypy, pytest | `npm run check` (Node) e `npm run ai:check` (Python)              |
| Armazenamento      | S3-compatível                                       | Fotos, comprovantes e documentos com URL assinada (Fase 1)        |

O projeto usa um **pacote npm único com módulos internos** (`apps/` e `packages/`).
Os aliases `@konze/core`, `@konze/contracts` e `@konze/database` são resolvidos
por `tsconfig.json`, Vite e Vitest. Isso elimina links simbólicos de workspaces —
necessário porque o volume `D:` deste ambiente é exFAT — e mantém a separação
entre domínio, aplicação, dados e interfaces.

## Estrutura

```text
konze-assistant/
├─ .github/workflows/         # CI (Node + Postgres + Python) e deploy do GitHub Pages
├─ apps/
│  ├─ api/                    # Fastify: rotas, webhooks, módulos e integrações
│  │  └─ src/
│  │     ├─ config/           # validação de ambiente e carga do .env
│  │     ├─ routes/           # health, IA e WhatsApp (+ testes)
│  │     ├─ modules/          # módulos de negócio (padrão documentado)
│  │     └─ integrations/     # ai/ (cliente Python) e whatsapp/ (Cloud API + WPPConnect)
│  ├─ worker/                 # jobs agendados/assíncronos (esqueleto + catálogo)
│  └─ web/                    # painel React/Vite, rotas por módulo e app mobile /app
├─ packages/
│  ├─ core/                   # domínio puro: dinheiro, planos e regras da proposta
│  ├─ contracts/              # schemas Zod (inclui contratos de IA e WhatsApp)
│  └─ database/               # schema Drizzle, cliente e migração inicial
├─ services/ai/               # serviço Python (FastAPI): OCR assistido e FAQ
├─ scripts/                   # run-ai.mjs (venv Python) e build-pages.mjs (demo estática)
├─ docs/                      # plano, roadmap, arquitetura, regras, backlogs, ADRs, plano e roadmap dev
├─ infra/                     # docker-compose local (Postgres + Redis + perfil ai)
├─ .env.example               # todas as variáveis, sem segredos
└─ package.json
```

## Como rodar

Pré-requisitos: Node.js 24+, npm 11+, Docker Desktop em execução e Python 3.11+
(para o serviço de IA local).

```powershell
npm install
Copy-Item .env.example .env      # no Linux/macOS: cp .env.example .env
npm run infra:up                 # Postgres :5432 e Redis :6379
npm run db:migrate               # aplica packages/database/drizzle/0000_init.sql (18 tabelas)
npm run ai:setup                 # cria services/ai/.venv e instala dependências

npm run ai:dev                   # terminal 1: serviço Python em http://127.0.0.1:8000
npm run dev                      # terminal 2: API :3001 + painel :5173
```

- Painel: <http://localhost:5173>
- App mobile: <http://localhost:5173/app>
- Healthcheck: <http://localhost:3001/api/v1/health>
- Status da IA: <http://localhost:3001/api/v1/ai/status>
- Status do WhatsApp: <http://localhost:3001/api/v1/whatsapp/status>
- Em dev, o Vite encaminha `/api` para a API local; não é necessário CORS.
- O serviço Python também pode rodar em container: `npm run ai:docker` (perfil `ai`
  do `infra/docker-compose.yml`). A API sobe sem ele; as rotas `/api/v1/ai/*`
  respondem `503 AI_UNAVAILABLE` enquanto o Python estiver fora.

### WhatsApp: provedor oficial e WPPConnect experimental

O padrão é a **WhatsApp Cloud API oficial** (`WHATSAPP_PROVIDER=cloud_api`), alvo
de produção. Para homologar texto sem depender da aprovação da Meta, existe o
provedor experimental **WPPConnect** (WhatsApp Web via navegador), habilitado por
`WHATSAPP_PROVIDER=wppconnect` com um **número dedicado**:

```powershell
$env:WHATSAPP_PROVIDER='wppconnect'
npm run whatsapp:login           # exibe o QR Code em ASCII no terminal; sessão em storage/
npm run dev:api                  # GET /api/v1/whatsapp/status mostra o estado da sessão
```

> **Atenção (ADR 0003):** o WPPConnect não é uma API oficial da Meta e o uso de
> automação no WhatsApp Web pode levar ao bloqueio do número. Use apenas em
> desenvolvimento/homologação, com número dedicado e nunca no número principal da
> Konze. Produção usa a Cloud API. As rotas `/api/v1/ai/*` e
> `/api/v1/whatsapp/session/*` deverão ficar atrás de autenticação administrativa
> (KZ-201) antes de qualquer exposição pública.

### Demonstração pública (GitHub Pages)

O workflow `.github/workflows/pages.yml` publica a cada push em `main` o build
estático em modo demonstração (`VITE_DEMO_MODE=true`, `VITE_BASE_PATH=/konze-assistant/`),
gerado por `npm run pages:build` (inclui `404.html` para rotas do SPA e `.nojekyll`).
Sem backend, o painel exibe o banner de demonstração e dados fictícios; o app mobile
funciona em `/app`. Localmente: `npm run pages:build` e `npm run preview:web`.

Sem Docker, é possível validar a estrutura com `npm run check` (lint, tipos,
testes e build) e `npm run ai:check` (ruff, mypy e pytest). O `worker` ainda não
consome filas: `npm run dev:worker` apenas lista o catálogo de jobs planejados até
a Fase 2.

## Scripts

| Script                                         | Função                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------- |
| `npm run dev`                                  | Sobe API e painel em paralelo                                       |
| `npm run dev:api` / `dev:web` / `dev:worker`   | Sobe cada processo isoladamente                                     |
| `npm run build`                                | Gera bundles da API/worker (`tsup`) e do painel (`vite build`)      |
| `npm run start:api` / `start:worker`           | Executa os bundles de produção                                      |
| `npm run test`                                 | Roda os testes Vitest (Node)                                        |
| `npm run typecheck`                            | Checagem TypeScript sem emitir arquivos                             |
| `npm run lint` / `format` / `format:check`     | ESLint e Prettier                                                   |
| `npm run check`                                | lint + typecheck + testes + build                                   |
| `npm run pages:build`                          | Build estático de demonstração para o GitHub Pages                  |
| `npm run infra:up` / `infra:down`              | Sobe/derruba Postgres e Redis locais                                |
| `npm run db:generate`                          | Gera nova migração a partir do schema Drizzle                       |
| `npm run db:migrate` / `db:studio`             | Aplica migrações / abre o Drizzle Studio                            |
| `npm run ai:setup`                             | Cria `services/ai/.venv` e instala dependências (`.[dev]`)          |
| `npm run ai:dev`                               | Sobe o FastAPI local em `127.0.0.1:8000` com reload                 |
| `npm run ai:docker`                            | Sobe o serviço Python em container (perfil `ai` do compose)         |
| `npm run ai:lint` / `ai:typecheck` / `ai:test` | Ruff, mypy strict e pytest no serviço Python                        |
| `npm run ai:check`                             | lint + typecheck + testes do serviço Python                         |
| `npm run whatsapp:login`                       | Pareia uma sessão WPPConnect via QR Code no terminal (experimental) |

## Documentação

Leia nesta ordem:

1. [Plano de ação](docs/01-plano-de-acao.md) — ações detalhadas, etapas, papéis, riscos e DoD.
2. [Roadmap](docs/02-roadmap.md) — cronograma de 8 semanas, gates, escopo por opção e KPIs.
3. [Arquitetura](docs/03-arquitetura.md) — componentes, fluxos, dados, integrações e deploy.
4. [Módulos e regras](docs/04-modulos-e-regras.md) — regras extraídas da proposta e o que validar.
5. [Backlog essencial](docs/05-backlog-essencial.md) — histórias das Opções 1, 2 e 3 (núcleo).
6. [Backlog frota e web](docs/06-backlog-frota-e-web.md) — PIX, sinistros, painel, go-live.
7. [Segurança e LGPD](docs/07-seguranca-e-lgpd.md) — acessos, segredos, retenção e incidentes.
8. [Qualidade e operação](docs/08-qualidade-e-operacao.md) — testes, CI/CD, observabilidade e runbook.
9. [Plano de implementação](docs/09-plano-de-implementacao.md) — work packages, arquivos, rotas, contratos e critérios de pronto.
10. [Roadmap de desenvolvimento](docs/10-roadmap-de-desenvolvimento.md) — sprints S0–S8, marcos, demos e fluxo Git/CI.
11. Decisões registradas: [ADR 0001](docs/adr/0001-monolito-modular-em-typescript.md),
    [ADR 0002](docs/adr/0002-regras-financeiras-por-contrato.md),
    [ADR 0003](docs/adr/0003-whatsapp-wppconnect-como-provedor-nao-oficial.md) e
    [ADR 0004](docs/adr/0004-servico-python-de-ia-e-ocr.md).

## O que já existe e o que ainda não existe

**Existe:** documentação completa (01–10 e ADRs 0001–0004); schema com 18 tabelas
migrado em Postgres 17 via Docker; catálogo de planos (10/30/50 veículos, R$ 18,00
por extra) e constantes das regras da proposta em `packages/core`; API com
`/api/v1/health`, status/proxy de IA e status/sessão de WhatsApp; serviço Python
com OCR assistido de painel e PIX e FAQ rastreável (20 testes); WPPConnect e Cloud
API atrás da porta `WhatsAppProvider`; painel web com visão geral do ecossistema e
15 rotas de módulos; app mobile `/app` navegável com PWA; build de demonstração no
GitHub Pages; CI (Node + Python) e deploy do Pages; infra local; scripts de qualidade.

**Ainda não existe:** autenticação/RBAC, CRUDs e regras de negócio dos módulos,
worker BullMQ consumindo filas, webhook e mídia, engine de cobrança/caução/OCR de
imagem/PIX/fidelidade, carregador, sinistros, multas, revisões, relatórios e o
consumo de dados reais pelo painel e app mobile. Cada item está descrito no
[plano de implementação](docs/09-plano-de-implementacao.md) e no
[roadmap de desenvolvimento](docs/10-roadmap-de-desenvolvimento.md). Os valores da
proposta marcados como “a validar” em `docs/04-modulos-e-regras.md` não devem ir
para produção sem confirmação do contrato real.

## Segurança

Nenhum segredo deve ser commitado. Variáveis ficam no `.env` (ignorado pelo Git)
e estão documentadas em `.env.example`; a sessão do WPPConnect fica em `storage/`
(fora do Git) e o Python roda em `services/ai/.venv` (ignorado). Antes do go-live,
cumpra o checklist de `docs/07-seguranca-e-lgpd.md`.
