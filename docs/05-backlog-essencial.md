# Backlog Essencial — Fundação à Automação (E00 a E07)

> **Versão:** 1.0 · **Data:** 24/12/2026
> **Continuação:** [Backlog Frota e Web](06-backlog-frota-e-web.md) (E08 a E14)
> **Contexto:** [Plano de Ação](01-plano-de-acao.md) · [Roadmap](02-roadmap.md) · [Módulos e Regras](04-modulos-e-regras.md)

## Como ler

Cada história traz a narrativa (**Como** … **quero** … **para** …), os critérios de aceite, notas técnicas e uma linha de metadados. Os IDs `KZ-xxx` são os mesmos usados na navegação do painel (`apps/web/src/app/navigation.ts`), no roadmap e no plano de ação.

- **Prioridade:** `Must` (núcleo ou fundação, não corta) · `Should` (capacidades das Opções 2 e 3, entram nas Semanas 5–7) · `Could` (corta primeiro se o prazo apertar).
- **Estimativa:** pontos de história (Fibonacci), incluindo código, testes, revisão e documentação — não é prazo em dias.
- **Status:** `[ ]` a fazer · `[~]` em andamento · `[x]` concluído. O status reflete o scaffold atual em 24/12/2026.
- **Dependência:** história que precisa estar concluída antes (ou decisão `[V]` de `docs/04-modulos-e-regras.md`).

**Capacidade:** este arquivo soma **71 pontos**; o conjunto completo (`05` + `06`) soma **118 pontos**. A capacidade nominal de duas pessoas em tempo integral por 8 semanas é de aproximadamente 110–120 pontos, ou seja, o plano fecha no limite. Após a Semana 1, reestimar com a velocidade real; se ficar abaixo de 14 pontos por semana, acionar o corte na ordem inversa da prioridade definida em `docs/02-roadmap.md` (seção 7) e registrar a decisão com o PO.

## Visão dos épicos

| Épico | Tema               | Histórias                | Fase   | Prioridade | Pontos | Capacidade / opção         |
| ----- | ------------------ | ------------------------ | ------ | ---------- | ------ | -------------------------- |
| E00   | Fundação           | KZ-101 a KZ-104          | Fase 0 | Must       | 10     | Todos os planos            |
| E01   | Acesso e auditoria | KZ-201, KZ-202           | Fase 1 | Must       | 5      | Todos os planos            |
| E02   | Frota e contratos  | KZ-211 a KZ-213          | Fase 1 | Must       | 7      | Todos os planos            |
| E03   | WhatsApp e mídia   | KZ-301 a KZ-304          | Fase 1 | Must       | 14     | Todos · oficial na Opção 3 |
| E04   | Cobrança e caução  | KZ-401 a KZ-404, 411–412 | Fase 2 | Must       | 14     | Todos os planos            |
| E05   | Quilometragem      | KZ-501 a KZ-503          | Fase 2 | Must       | 10     | Todos os planos            |
| E06   | Fidelidade         | KZ-701, KZ-702           | Fase 2 | Must       | 5      | Todos os planos            |
| E07   | Atendimento e FAQ  | KZ-801, KZ-802           | Fase 2 | Must       | 6      | Todos · IA condicionada    |

## Épico E00 — Fundação (Fase 0)

Objetivo: deixar o projeto pronto para desenvolver com segurança — CI, ambientes, banco e observabilidade mínima.

### KZ-101 · Pipeline de CI e proteção de branch

**Como** time de desenvolvimento, **quero** um pipeline que rode lint, tipos, testes e build em cada PR, **para** manter a qualidade e evitar regressões.

- **Aceite:** workflow de CI executa `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` e `npm audit --omit=dev`; PR fica bloqueado quando algum passo falha; branch principal protegida; dependências atualizadas automaticamente; badge de status visível no README.
- **Técnico:** `.github/workflows/ci.yml` (Node 24, cache do npm, serviço Postgres 17, job Python com ruff/mypy/pytest, `pages:build` e `npm audit --omit=dev`) e `.github/workflows/pages.yml` (demonstração pública); badge no README; falta proteção de branch e Dependabot; status `[~]`.
- **Meta:** Fase 0 · Must · 2 pts · Depende de: — · **Status:** `[~]`

### KZ-102 · Ambientes, segredos e serviços externos

**Como** time de desenvolvimento, **quero** ambientes separados e credenciais fora do código, **para** desenvolver com segurança e liberar as integrações externas.

- **Aceite:** ambientes dev, homologação e produção definidos; `.env.example` documenta todas as variáveis; configuração validada na inicialização (falha cedo); segredos em cofre em homologação e produção; contas Meta Business/WhatsApp, bucket S3 privado e provedor de OCR/IA criados com mínimo privilégio; nenhum segredo versionado.
- **Técnico:** `loadRootEnv` e `loadApiEnv` já existem; `.env.example` documenta `DATABASE_URL`, `REDIS_URL`, `S3_*`, `WHATSAPP_*`, `WHATSAPP_PROVIDER`, `WPPCONNECT_*`, `AI_SERVICE_URL`, `AI_*`, `AUTH_SECRET` e `SESSION_TTL_MINUTES`; o schema Zod da API já valida IA, provedor de WhatsApp, WPPConnect e versão da API; falta validar `DATABASE_URL`, `REDIS_URL`, `S3_*` e `AUTH_SECRET` na inicialização; status `[~]`.
- **Meta:** Fase 0 · Must · 3 pts · Depende de: — · **Status:** `[~]`

### KZ-103 · Banco, migrações, seed e backup

**Como** time de desenvolvimento, **quero** o banco versionado, populável e com restore testado, **para** desenvolver com dados realistas e recuperar o sistema com segurança.

- **Aceite:** `npm run db:migrate` aplica `0000_init.sql` em base limpa e é reexecutável sem efeito colateral; seed cria usuários fake, 3 veículos, 3 motoristas e contratos de exemplo; migração é verificada em CI; backup automático em homologação/produção com restore testado e cronometrado; `npm run db:generate` documentado no fluxo de mudança de schema.
- **Técnico:** `packages/database` (schema das 18 tabelas, cliente e `drizzle/0000_init.sql`), script `src/seed.ts`, workflow de migração em CI; status `[~]` (migração aplicada em Postgres 17 via Docker em 24/12/2026 com 18 tabelas; faltam seed de desenvolvimento, verificação em base limpa no CI e restore cronometrado).
- **Meta:** Fase 0 · Must · 3 pts · Depende de: KZ-102 · **Status:** `[~]`

### KZ-104 · Observabilidade e prontidão operacional

**Como** time de desenvolvimento, **quero** logs estruturados, healthchecks e alertas básicos, **para** detectar e diagnosticar falhas antes dos usuários.

- **Aceite:** logs JSON com `requestId`, módulo e duração, sem PII; `GET /api/v1/health` (liveness) e `GET /api/v1/ready` (Postgres, Redis e storage); erros da API e do worker capturados com contexto; métricas mínimas definidas e alertas planejados para ativação na Fase 4.
- **Técnico:** logger Pino do Fastify, `routes/health.ts` existente, `routes/ai.ts` e `routes/whatsapp.ts` com status dos serviços, `integrations/observability` (Sentry/OTel opcionais), `GET /api/v1/ready`; status `[~]` (health e logs básicos prontos; falta `/ready` e observabilidade).
- **Meta:** Fase 0 · Must · 2 pts · Depende de: KZ-103 · **Status:** `[~]`

## Épico E01 — Acesso e auditoria (Fase 1)

Objetivo: permitir que pessoas autorizadas acessem o painel com o mínimo privilégio e que toda ação sensível seja rastreável.

### KZ-201 · Login, sessão e RBAC

**Como** usuário do painel, **quero** entrar com e-mail e senha e ver apenas o que o meu papel permite, **para** proteger os dados da operação.

- **Aceite:** login e logout funcionando; senha com hash argon2id; sessão em cookie `httpOnly`/`Secure`/`SameSite` com TTL `SESSION_TTL_MINUTES`; papéis `admin`, `manager`, `operator` e `finance` aplicados na API e refletidos na UI; rate limit e bloqueio progressivo no login; testes cobrem acesso permitido e negado por papel; usuário inativo não autentica.
- **Técnico:** `modules/auth` e `modules/users`, middleware de autorização, tabela `sessions` (migração) ou cookie assinado; auditoria de login e logout; matriz de permissões em `docs/07-seguranca-e-lgpd.md`.
- **Meta:** Fase 1 · Must · 3 pts · Depende de: KZ-103 · **Status:** `[ ]`

### KZ-202 · Gestão de usuários e trilha de auditoria

**Como** administrador, **quero** gerenciar usuários e papéis e consultar quem fez cada ação sensível, **para** manter a governança da operação.

- **Aceite:** CRUD de usuários com definição de senha inicial ou convite; ativação/desativação; mudança de papel auditada; `audit_logs` grava ator, ação, entidade, metadados e data/hora para baixas, isenções, mudanças de plano ou regra, exclusões e acessos a dados pessoais; tela de consulta com filtros e paginação.
- **Técnico:** `users`, `audit_logs`, helper transacional `recordAuditLog(tx, evento)`; eventos de domínio disparam auditoria; teste garantindo registro em ação sensível e ausência de PII desnecessária nos metadados.
- **Meta:** Fase 1 · Must · 2 pts · Depende de: KZ-201 · **Status:** `[ ]`

## Épico E02 — Frota e contratos (Fase 1)

Objetivo: cadastrar a base operacional (veículos, motoristas e contratos) com o snapshot das regras da proposta.

### KZ-211 · Cadastro de veículos

**Como** operador, **quero** cadastrar e manter veículos, **para** controlar a frota, o status e o odômetro de cada carro.

- **Aceite:** CRUD com placa validada e normalizada (padrão antigo e Mercosul) e única; marca, modelo, ano, odômetro inicial e atual; status `active`, `inactive`, `maintenance` ou `returned`; busca e filtros; cadastro de veículo ativo acima do limite do plano é bloqueado; veículo com histórico não é excluído fisicamente.
- **Técnico:** `modules/vehicles`, `vehicles`, `isVehicleCountWithinPlan` de `@konze/core`, schemas em `@konze/contracts`, rotas `/api/v1/vehicles`, tela `/frota` (aba veículos).
- **Meta:** Fase 1 · Must · 2 pts · Depende de: KZ-201 · **Status:** `[ ]`

### KZ-212 · Cadastro de motoristas

**Como** operador, **quero** cadastrar motoristas com telefone válido, **para** vinculá-los aos contratos e identificá-los no WhatsApp.

- **Aceite:** nome e telefone em E.164 (Brasil com DDI 55) únicos e validados; ativo/inativo; busca por nome ou telefone; histórico de contratos por motorista; dados pessoais tratados conforme a LGPD.
- **Técnico:** `modules/drivers`, `drivers`, normalização/validação de telefone em `@konze/contracts` ou `@konze/core`, telas em `/frota` (aba motoristas); máscara de telefone apenas na exibição.
- **Meta:** Fase 1 · Must · 2 pts · Depende de: KZ-201 · **Status:** `[ ]`

### KZ-213 · Contrato com snapshot de regras

**Como** gestor, **quero** firmar contratos que guardem as regras vigentes, **para** que reajustes futuros não alterem contratos existentes.

- **Aceite:** contrato vincula veículo e motorista e grava o snapshot completo (`weeklyRentCents`, `weeklyDueWeekday`, `securityDepositInstallments`, `securityDepositInstallmentCents`, `mileageAllowanceKm`, `excessMileageCentsPerKm`, `loyaltyRequiredOnTimeWeeks`, `freeWeekNumber`, `chargerReplacementCents`); no máximo um contrato `active` por veículo; status `active`, `ended` ou `cancelled` com datas e motivo; valores vêm de `PROPOSAL_RENTAL_RULES` ou são informados; alteração de contrato existente é auditada; importação CSV com relatório de erros.
- **Técnico:** `modules/contracts`, `rental_contracts`, fábrica pura `createContractRules` em `@konze/core` (ADR 0002), rotas `/api/v1/contracts`, telas de contrato; decisão `[V]` V-06 (início da cobrança) documentada com hipótese padrão.
- **Meta:** Fase 1 · Must · 3 pts · Depende de: KZ-211, KZ-212 · **Status:** `[ ]`

## Épico E03 — WhatsApp e mídia (Fase 1)

Objetivo: conectar o WhatsApp oficial, enviar mensagens sem duplicidade e receber textos e mídias com segurança.

### KZ-301 · Conexão com WhatsApp Cloud API e templates

**Como** gestor, **quero** conectar o número oficial e ter templates aprovados, **para** falar com os motoristas pelo WhatsApp com credibilidade e sem bloqueios.

- **Aceite:** app Meta configurado com WABA, `phone_number_id`, token de sistema de longa duração e `app_secret`; verificação do webhook concluída; templates das rotinas submetidos e aprovados pela Meta; envio de teste para número da allowlist em homologação com status de entrega registrado; falha de envio visível no painel e alertada.
- **Técnico:** `integrations/whatsapp` (cliente Graph API com timeout e classificação de erros), variáveis `WHATSAPP_*` validadas em `config/env.ts`, adaptador fake para testes; decisão `[V]` V-10 sobre o canal das Opções 1 e 2. **Parcial:** porta `WhatsAppProvider`, adaptador `cloud_api` com envio de texto, adaptador `wppconnect` experimental (QR/status, ADR 0003) e seleção por `WHATSAPP_PROVIDER`; faltam templates, mídia, classificação de erros e verificação ativa de conexão.
- **Meta:** Fase 1 · Must · 5 pts · Depende de: KZ-102 · **Status:** `[~]`

### KZ-302 · Outbox e envio idempotente de mensagens

**Como** operação, **quero** que cada fato de negócio gere uma única mensagem, mesmo com falhas e reexecuções, **para** não cobrar nem avisar em duplicidade.

- **Aceite:** registro na `notification_outbox` na mesma transação do fato de negócio; job `notifications.dispatch-outbox` com retry exponencial, limite de tentativas, estado `failed` e reprocessamento manual; `idempotency_key` único; transições `pending → queued → sent | failed | cancelled`; dois workers concorrentes não enviam a mesma mensagem duas vezes; tela de outbox com filtros e ação de reprocessar.
- **Técnico:** `modules/notifications`, `notification_outbox`, claim com `SELECT ... FOR UPDATE SKIP LOCKED`; BullMQ/Redis na Fase 2 (na Fase 1, dispatcher mínimo via `setInterval` ou BullMQ já habilitado); testes de concorrência e de falha transitória.
- **Meta:** Fase 1 · Must · 3 pts · Depende de: KZ-103, KZ-301 · **Status:** `[ ]`

### KZ-303 · Webhook inbound idempotente

**Como** sistema, **quero** receber mensagens e status da Meta com segurança e sem duplicidade, **para** processá-las exatamente uma vez.

- **Aceite:** `GET` de verificação responde ao desafio com `WHATSAPP_WEBHOOK_VERIFY_TOKEN`; `POST` valida `X-Hub-Signature-256` com `WHATSAPP_APP_SECRET` e rejeita assinatura inválida; resposta 200 em menos de 5 s; processamento assíncrono; `wa_message_id` único deduplica reenvios; conversa e mensagem persistidas; status de entrega e leitura atualizados; testes com payloads reais sanitizados.
- **Técnico:** rota pública `/api/v1/webhooks/whatsapp` em `modules/whatsapp`, `conversations`, `messages`, fila de processamento; vínculo telefone → motorista → contrato ativo.
- **Meta:** Fase 1 · Must · 3 pts · Depende de: KZ-301, KZ-302 · **Status:** `[ ]`

### KZ-304 · Mídia recebida versionada

**Como** sistema, **quero** baixar e guardar as mídias recebidas com integridade, **para** usá-las em OCR, conciliação e evidências.

- **Aceite:** mídia baixada da Graph API pelo `media_id`; MIME e tamanho validados; gravação em bucket privado com chave única e hash SHA-256; registro em `documents` com tipo, origem e vínculo à mensagem; acesso somente por URL assinada de curta duração; falha no download reenfileira sem perder a mensagem.
- **Técnico:** `integrations/storage` (S3), `documents` (`source_message_id`, `storage_key` único), `document_kind`; adaptador fake em desenvolvimento; teste de MIME inválido e de repetição.
- **Meta:** Fase 1 · Must · 3 pts · Depende de: KZ-102, KZ-303 · **Status:** `[ ]`

## Épico E04 — Cobrança semanal e caução (Fase 2)

Objetivo: gerar, cobrar e dar baixa no fechamento de sábado e nas 9 parcelas de caução, com idempotência e auditoria.

### KZ-401 · Gerar faturas semanais idempotentes

**Como** financeiro, **quero** faturas geradas automaticamente por contrato ativo, **para** cobrar o fechamento de sábado sem conferência manual.

- **Aceite:** uma fatura por contrato e semana, com `weekNumber` sequencial e `dueDate` no dia configurado no contrato (padrão sábado); reexecução na mesma competência não duplica nem altera fatura paga; contrato encerrado ou cancelado não gera semana futura; valor em centavos; fatura vencida passa a `overdue`; feriado tratado conforme V-03.
- **Técnico:** `modules/billing`, `weekly_invoices` com `unique (contract_id, week_number)`, cálculo puro em `@konze/core` (`weekly-invoice.ts`), job `billing.saturday-charge`; decisões `[V]` V-03 e V-16; primeira cobrança no primeiro sábado após o início do contrato (V-06).
- **Meta:** Fase 2 · Must · 3 pts · Depende de: KZ-213, KZ-302, KZ-103 · **Status:** `[ ]`

### KZ-402 · Lembrete de quinta-feira

**Como** motorista, **quero** receber um lembrete na quinta-feira, **para** me organizar para o fechamento de sábado.

- **Aceite:** job `billing.thursday-reminder` (quinta, 09:00, `America/Sao_Paulo`) gera lembrete para cada contrato ativo com fatura da semana; a mensagem informa o valor e orienta o pagamento; não envia para contrato sem fatura nem para semana grátis; reexecução não duplica (`idempotency_key` por contrato, semana e template).
- **Técnico:** handler do job, template `billing_thursday_reminder`, seleção por competência; agendamento no worker; horário confirmado em V-12.
- **Meta:** Fase 2 · Must · 2 pts · Depende de: KZ-401 · **Status:** `[ ]`

### KZ-403 · Cobrança de sábado e aviso de pendências

**Como** motorista, **quero** receber no sábado o valor da semana e eventuais pendências, **para** pagar com clareza e evitar atrasos.

- **Aceite:** job `billing.saturday-charge` (sábado, 08:00) gera as faturas da competência e envia mensagem consolidada com aluguel, excedentes confirmados e pendências de caução ou faturas vencidas; valores em reais; não envia duas vezes para a mesma chave; a cobrança é registrada mesmo se o envio falhar (retentativa pela outbox); fatura grátis não é cobrada.
- **Técnico:** `modules/billing` + outbox transacional, templates `billing_saturday_charge` e `billing_pending_notice`, consulta de pendências; decisões `[V]` V-03 e V-12.
- **Meta:** Fase 2 · Must · 3 pts · Depende de: KZ-401, KZ-411 · **Status:** `[ ]`

### KZ-404 · Baixa manual, isenção e cancelamento

**Como** financeiro, **quero** registrar pagamentos e exceções com motivo, **para** manter o contas a receber fiel à realidade.

- **Aceite:** baixa da fatura com valor, data, método e observação, gravando `paidAmountCents`, `paidAt` e autor; toda ação gera `audit_logs`; isenção exige motivo e papel `admin`, `manager` ou `finance`; cancelamento só em fatura não paga; tela `/cobrancas` lista faturas por status e permite agir; baixa impacta a apuração de fidelidade.
- **Técnico:** `modules/billing` (serviço transacional), `weekly_invoices`, `audit_logs`; evento de baixa consumido por `loyalty`; decisão `[V]` V-13 para pagamento parcial.
- **Meta:** Fase 2 · Must · 2 pts · Depende de: KZ-401, KZ-202 · **Status:** `[ ]`

### KZ-411 · Cronograma de caução em 9 parcelas

**Como** gestor, **quero** que o sistema crie as 9 parcelas da caução de cada contrato, **para** não depender de planilha.

- **Aceite:** 9 parcelas de R$ 150,00 por contrato, numeradas de 1 a 9, com vencimentos semanais alinhados ao fechamento; criadas automaticamente na ativação do contrato; `unique (contract_id, installment_number)`; tela `/caucao` mostra saldo devedor, próxima parcela e cronograma; baixa e quitação registradas com auditoria.
- **Técnico:** `modules/security-deposit`, `security_deposit_installments`, geração pura em `@konze/core` (`deposit-schedule.ts`), decisão `[V]` V-06.
- **Meta:** Fase 2 · Must · 2 pts · Depende de: KZ-213, KZ-202 · **Status:** `[ ]`

### KZ-412 · Baixa, quitação e devolução da caução

**Como** financeiro, **quero** baixar parcelas e registrar quitação e devolução da caução, **para** encerrar o contrato com rastreabilidade.

- **Aceite:** baixa de parcela por pagamento confirmado ou ação manual com auditoria; saldo devedor = soma das parcelas `pending` e `overdue`; quitação quando todas as 9 estão `paid` ou `waived`; devolução ou retenção registrada pelo gestor com motivo, valor e evidências; extrato da caução por contrato; nenhuma cobrança após a quitação.
- **Técnico:** `security-deposit`, `payments` (vínculo opcional à parcela), `audit_logs`; se o gestor exigir controle financeiro da devolução, criar migração `deposit_refunds`; decisão `[V]` V-06.
- **Meta:** Fase 2 · Must · 2 pts · Depende de: KZ-411, KZ-404 · **Status:** `[ ]`

## Épico E05 — Quilometragem (Fase 2)

Objetivo: pedir a foto do painel todo sábado, extrair km e bateria com revisão humana e calcular o excedente em centavos.

### KZ-501 · Pedido semanal de foto do painel

**Como** motorista, **quero** receber todo sábado o pedido da foto do painel, **para** registrar quilometragem e bateria sem esforço.

- **Aceite:** job `mileage.saturday-request` (sábado, 09:00) envia o pedido aos contratos ativos; apenas um pedido por contrato e semana; a mensagem explica como fotografar o painel com km e bateria legíveis; a imagem de resposta é vinculada à solicitação; operador pode reenviar o pedido manualmente.
- **Técnico:** `modules/mileage`, template `mileage_panel_request`, vínculo conversa → contrato para rotear a imagem; horário confirmado em V-12.
- **Meta:** Fase 2 · Must · 2 pts · Depende de: KZ-401, KZ-304 · **Status:** `[ ]`

### KZ-502 · OCR de quilometragem e bateria com revisão humana

**Como** operador, **quero** extrair km e bateria da foto com revisão quando necessário, **para** reduzir digitação sem perder precisão.

- **Aceite:** imagem `panel_photo` é processada pelo OCR e registrada em `mileage_readings` com percentual de confiança; leitura confiável fica pendente de confirmação e leitura de baixa confiança vai para `needs_review`; operador confirma, corrige ou rejeita com motivo; odômetro confirmado nunca retrocede; o mesmo documento não gera duas leituras; `documents.ocr-retry` reprocessa falhas; tela `/quilometragem` lista pendências de revisão.
- **Técnico:** `integrations/ocr` (adaptador + fake com fixtures reais sanitizadas), `modules/documents`, `modules/mileage`, `mileage_readings.photo_document_id` único; limiar de confiança configurável; auditoria da correção humana. **Parcial:** o serviço Python já extrai km e bateria de texto (`POST /v1/ocr/mileage`) com confiança e `needs_review`; faltam transcrição da imagem, persistência em `mileage_readings` e fila de revisão.
- **Meta:** Fase 2 · Must · 5 pts · Depende de: KZ-304, KZ-501 · **Status:** `[~]`

### KZ-503 · Cálculo do excedente de quilometragem

**Como** gestor, **quero** calcular automaticamente o excedente acima da franquia, **para** cobrar o valor exato em centavos.

- **Aceite:** para cada leitura confirmada, o cálculo usa o snapshot do contrato e a periodicidade validada (V-01): `excedente = max(0, km do período − 1.800) × R$ 0,88`; resultado gravado em `excessKm` e `excessAmountCents`; leitura pendente ou rejeitada não gera excedente; cobrança conforme V-16 com trilha auditável; recálculo após correção gera auditoria; itens da fatura discriminados.
- **Técnico:** funções puras em `@konze/core/src/domain/mileage.ts` com testes de limite (0 km, exatamente 1.800 km, fração de km, valores altos); integração em `billing`; migração `weekly_invoice_items` (planejada); decisões `[V]` V-01 e V-16.
- **Meta:** Fase 2 · Must · 3 pts · Depende de: KZ-502, KZ-401 · **Status:** `[ ]`

## Épico E06 — Fidelidade (Fase 2)

Objetivo: apurar semanas em dia, enviar o placar ao motorista e liberar a 26ª semana grátis.

### KZ-701 · Apuração semanal e placar de fidelidade

**Como** motorista, **quero** acompanhar quantas semanas estou em dia, **para** me manter pontual e conquistar a 26ª semana grátis.

- **Aceite:** job `loyalty.weekly-score` (sábado, 10:00) apura cada contrato conforme o critério validado (V-02) e registra `loyalty_weeks` (`on_time`, `late`, `exempt`), único por contrato e semana; atraso zera a sequência e feriado não a quebra (V-03); placar enviado ao motorista com sequência e semanas restantes; reprocessamento atualiza sem duplicar; gestor acompanha em `/fidelidade`.
- **Técnico:** `modules/loyalty`, `loyalty_weeks`, cálculo puro em `@konze/core` (`loyalty.ts`), template `loyalty_scoreboard`; decisões `[V]` V-02, V-03 e V-13.
- **Meta:** Fase 2 · Must · 3 pts · Depende de: KZ-401, KZ-404 · **Status:** `[ ]`

### KZ-702 · 26ª semana grátis

**Como** motorista com 25 semanas em dia, **quero** receber a 26ª semana sem cobrança, **para** ser reconhecido pela pontualidade.

- **Aceite:** ao atingir 25 semanas `on_time` consecutivas, a semana 26 é criada ou ajustada com `isFreeWeek = true`, `amountCents = 0` e status `waived`; nenhuma cobrança é enviada para ela; motorista e gestor são comunicados; novo ciclo recomeça depois dela (hipótese validada com V-02); cenários de teste cobrem 25 em dia, atraso isolado, feriado e pagamento no limite.
- **Técnico:** `modules/loyalty` e `modules/billing` (fatura grátis), testes de cenário em `@konze/core`; decisão `[V]` V-02.
- **Meta:** Fase 2 · Must · 2 pts · Depende de: KZ-701 · **Status:** `[ ]`

## Épico E07 — Atendimento e FAQ (Fase 2)

Objetivo: responder dúvidas com respostas rastreáveis, guardrails e transferência segura para atendimento humano.

### KZ-801 · Base de conhecimento e FAQ com respostas rastreáveis

**Como** motorista, **quero** tirar dúvidas sobre o contrato e recarga segura a qualquer hora, **para** resolver sem esperar atendimento humano.

- **Aceite:** artigos versionados (título, conteúdo, tags, vigência) com estados rascunho, aprovado e publicado; perguntas cobertas (regras do contrato, cobrança, caução, km, carregador e sinistro) recebem resposta com citação do artigo e da versão; assunto fora da base recebe fallback; interações registradas em `messages`; conjunto de 30 perguntas-gabarito avaliado sem respostas inventadas.
- **Técnico:** migração `knowledge_articles` (planejada), `modules/assistant`, `integrations/assistant`, roteamento de texto no webhook; provedor e orçamento definidos em A02/A15. **Parcial:** FAQ lexical determinístico no Python (`POST /v1/assistant/answer`, `GET /v1/assistant/faq`) com `matched_id`, `source`, `confidence` e `suggestions`, exposto pela API em `/api/v1/ai/assistant/answer`, e base curada em `services/ai/src/konze_ai/assistant/knowledge.py` (ADR 0004); faltam tabela versionada, registro em `messages` e avaliação de 30 perguntas.
- **Meta:** Fase 2 · Must · 3 pts · Depende de: KZ-303, KZ-102 · **Status:** `[~]`

### KZ-802 · Guardrails, fallback e handoff humano

**Como** gestor, **quero** que o assistente encaminhe para uma pessoa quando não souber responder, **para** evitar orientação errada ao motorista.

- **Aceite:** respostas apenas a partir de artigos publicados; bloqueio de promessas de isenção ou de valores fora do sistema; proteção contra prompt injection; dados pessoais minimizados no envio ao provedor; handoff com resumo da conversa e pausa do bot enquanto houver atendente; fila de atendimento no painel; métricas de custo e de taxa de handoff.
- **Técnico:** `modules/assistant` (sessão de handoff e fila), `integrations/assistant` (política de prompt e teto de custo), `conversations`; se necessário, migração para sessões de atendimento. **Parcial:** o FAQ sinaliza `handoff: true` quando não há correspondência acima do limiar; faltam sessão/fila de atendimento humano, pausa do bot e métricas.
- **Meta:** Fase 2 · Must · 3 pts · Depende de: KZ-801, KZ-201 · **Status:** `[~]`

## Definição de pronto e de preparado

- **Pronto (DoD):** ver `docs/01-plano-de-acao.md`, seção 8 (aceite, testes, `npm run check`, auditoria, plano, documentação e revisão).
- **Preparado (DoR):** história com critérios de aceite revisados pelo PO; dependências concluídas ou hipótese `[V]` registrada; schema e contratos definidos; impacto em plano/capability avaliado; estimativa confirmada pelo time; dados ou fixtures de teste disponíveis.
