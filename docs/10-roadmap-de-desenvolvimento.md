# Roadmap de Desenvolvimento — sprints e marcos

> **Versão:** 1.0 · **Data:** 24/12/2026
> **Base:** [Plano de Ação](01-plano-de-acao.md) · [Roadmap de 8 semanas](02-roadmap.md) · [Plano de Implementação](09-plano-de-implementacao.md) · [Backlogs](05-backlog-essencial.md) · [ADRs](adr/0001-monolito-modular-em-typescript.md)
> **Legenda:** S0 = sprint concluída (24/12/2026) · S1–S8 = sprints semanais · Hipercuidado = 30 dias após o go-live
> **Datas:** indicativas, contadas a partir de 24/12/2026 (segunda 21/12 a domingo 27/12); confirmar no gate G0.

## 1. Como este roadmap é usado

O `02-roadmap.md` organiza o negócio em fases e gates; este documento traduz cada semana em **um sprint de desenvolvimento** com itens do backlog (`KZ-xxx`), work packages do `09-plano-de-implementacao.md` (`WP-xx`), entregável demonstrável na demo de sexta-feira e critério de saída. Cada sprint cabe em uma semana do time enxuto (1 tech lead + 1 dev fullstack, QA parcial e PO com 4 h/semana).

Três regras valem para todos os sprints:

1. **`main` sempre verde e implantável.** Nenhum merge sem o pipeline do `.github/workflows/ci.yml` verde (lint, typecheck, testes Node com Postgres 17, build, job Python e `pages:build`).
2. **Sábado é sagrado.** Sem deploy entre sexta 18h e sábado 18h a partir da S4; ensaios de fechamento acontecem nas S4, S6 e S7.
3. **Regra `[V]` não bloqueia código.** Entra com hipótese padrão parametrizada por contrato e teste; a decisão do gestor ajusta o default.

## 2. Marcos (GitHub Milestones)

| Marco                             | Semana   | Gate         | Escopo                                                                                                     | Itens             | Situação em 24/12/2026                                                               |
| --------------------------------- | -------- | ------------ | ---------------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------ |
| M0 · Fundação e ecossistema base  | S0       | G0 (parcial) | Estrutura, banco migrado, API base, serviço Python, WPPConnect, painel, app mobile, GitHub Pages, CI/Pages | KZ-101 a KZ-104   | Base entregue; seed, `/ready`, branch protection e credenciais externas entram na S1 |
| M1 · Acesso, contratos e WhatsApp | S1–S2    | G1           | Auth/RBAC, frota, contratos com snapshot, worker, outbox, webhook, mídia, envio oficial                    | KZ-201 a KZ-304   | A fazer                                                                              |
| M2 · Automação financeira         | S3–S6    | G2           | Fechamento de sábado, caução, OCR de painel, PIX, fidelidade, FAQ com handoff                              | KZ-401 a KZ-802   | A fazer                                                                              |
| M3 · Operação ampliada e painel   | S5–S7    | pré-G3       | Carregador, sinistros, multas, revisões, grupos, painel real, app mobile com dados reais, relatórios       | KZ-811 a KZ-1004  | A fazer                                                                              |
| M4 · Go-live e operação assistida | S8 + 30d | G3           | UAT, E2E, hardening, LGPD, observabilidade, cutover, hipercuidado                                          | KZ-1101 a KZ-1104 | A fazer                                                                              |

## 3. Calendário de sprints

| Sprint | Janela indicativa     | Foco                                   | Itens concluídos                                  | Pontos | Marcos |
| ------ | --------------------- | -------------------------------------- | ------------------------------------------------- | ------ | ------ |
| S0     | 21–27/12/2026         | Fundação + ecossistema base            | KZ-101, KZ-102 (base)                             | 5      | M0     |
| S1     | 28/12/2026–03/01/2027 | Acesso, cadastros e contratos          | KZ-103, KZ-104, KZ-201 a KZ-213                   | 17     | M1     |
| S2     | 04–10/01/2027         | WhatsApp, outbox, webhook e mídia      | KZ-301 a KZ-304                                   | 14     | M1     |
| S3     | 11–17/01/2027         | Cobrança semanal de sábado             | KZ-401 a KZ-404                                   | 10     | M2     |
| S4     | 18–24/01/2027         | Caução + 1º ensaio de sábado           | KZ-411, KZ-412, KZ-501                            | 6      | M2     |
| S5     | 25–31/01/2027         | OCR de painel, PIX e fidelidade        | KZ-502, KZ-503, KZ-601, KZ-602, KZ-701            | 17     | M2–M3  |
| S6     | 01–07/02/2027         | Fechamento completo, FAQ e sinistros   | KZ-702, KZ-801, KZ-802, KZ-821, KZ-822, KZ-901    | 16     | M2–M3  |
| S7     | 08–14/02/2027         | Operação ampliada, painel e relatórios | KZ-811, KZ-812, KZ-911, KZ-921, KZ-1001 a KZ-1004 | 21     | M3     |
| S8     | 15–21/02/2027         | UAT, hardening e go-live               | KZ-1101 a KZ-1104                                 | 12     | M4     |
| +30d   | 22/02–23/03/2027      | Operação assistida (hipercuidado)      | Backlog pós-go-live                               | —      | M4     |

**Leitura da capacidade:** o conjunto soma 118 pontos (ver `docs/05-backlog-essencial.md`); a base já entregue na S0 cobre 5 pontos e parte de KZ-102/103/104. As sprints S1, S5, S6 e S7 estão acima da média de 14 pontos/semana, mas absorvem trabalho antecipado de trilhas paralelas: autenticação e contratos começam na S0/S1, o painel (E13) é construído em paralelo desde a S5 e a S7 é mais curta por causa do Carnaval (08–09/02). Se a velocidade real ficar abaixo de 14 pontos/semana ao fim da S1, aplicar o corte MoSCoW na ordem inversa (`docs/02-roadmap.md`, seção 7) e registrar com o PO em 24 h.

## 4. Sprints em detalhe

### S0 · Fundação e ecossistema base — concluída em 24/12/2026

- **Foco:** sair do scaffold para uma base executável de ponta a ponta.
- **Entregue:** estrutura TypeScript com `@konze/core`, contratos e banco Drizzle (18 tabelas migradas em Postgres 17 no Docker); API Fastify com healthcheck e rotas de status/proxy de IA e de sessão WhatsApp; serviço Python `services/ai` (FastAPI, OCR assistido de painel e PIX, FAQ rastreável, 20 testes); provedor WhatsApp plugável com Cloud API (padrão) e WPPConnect (experimental, ADR 0003); painel com visão geral ao vivo do ecossistema e 15 rotas de módulos; app mobile `/app` em 5 abas com PWA; build de demonstração para GitHub Pages; workflows de CI e Pages; documentação 01–10 e ADRs 0001–0004; repositório público.
- **Carry-over para S1:** seed de desenvolvimento, `GET /api/v1/ready`, proteção de branch e badge, credenciais Meta/S3.

### S1 · Acesso, cadastros e contratos (Semana 1)

- **Backlog:** KZ-101 (fechar proteção/badge), KZ-103, KZ-104, KZ-201, KZ-202, KZ-211, KZ-212, KZ-213; iniciar KZ-301 (conta Meta, templates).
- **WPs:** WP-02, WP-03, fechamento do WP-00.
- **Entregas técnicas:** `modules/auth` e `users` com RBAC e `audit_logs`; `modules/vehicles`, `drivers` e `contracts` com snapshot; seed; `/api/v1/ready`; proteção das rotas administrativas (inclusive `/api/v1/ai/*` e `/api/v1/whatsapp/session/*`); telas de login e `/frota`; templates submetidos à Meta.
- **Demo de sexta:** login com papéis diferentes, cadastro de veículo/motorista/contrato, bloqueio por limite de plano e trilha de auditoria visível.
- **Saída:** gate G1 em preparação — 3 a 5 contratos do piloto cadastrados/importados em homologação; pipeline verde com branch protection.

### S2 · WhatsApp, webhook, mídia e outbox (Semana 2)

- **Backlog:** KZ-301, KZ-302, KZ-303, KZ-304.
- **WPs:** WP-01, WP-04.
- **Entregas técnicas:** worker BullMQ com agendamento em `America/Sao_Paulo`; outbox transacional com retry e reprocessamento; webhook oficial com verificação e HMAC; deduplicação por `wa_message_id`; storage S3 privado com hash e URL assinada; envio de templates e mídia pela Cloud API; dispatcher no worker. WPPConnect continua permitido apenas para testes locais de texto em número dedicado.
- **Demo de sexta:** mensagem de teste sai uma única vez pela outbox; replay do mesmo webhook não duplica conversa/mensagem; imagem recebida é armazenada com hash e acesso por URL assinada.
- **Saída:** **G1 aprovado** — texto e imagem chegam, são processados uma única vez e rastreados ponta a ponta.

### S3 · Cobrança semanal (Semana 3)

- **Backlog:** KZ-401, KZ-402, KZ-403, KZ-404.
- **WPs:** WP-05 (billing).
- **Entregas técnicas:** `weekly-invoice.ts` em `@konze/core`; `modules/billing`; migração `weekly_invoice_items`; jobs `billing.thursday-reminder` e `billing.saturday-charge`; baixa manual, isenção e cancelamento com auditoria; tela `/cobrancas` com dados reais.
- **Demo de sexta:** fechamento simulado com 10 contratos gera 10 faturas; reexecução não duplica nem altera fatura paga; lembrete de quinta e cobrança de sábado saem com status de entrega; baixa manual auditada.
- **Saída:** simulação de fechamento com 10 contratos sem duplicidade.

### S4 · Caução e 1º ensaio de sábado (Semana 4)

- **Backlog:** KZ-411, KZ-412, KZ-501.
- **WPs:** WP-05 (caução), início do WP-06.
- **Entregas técnicas:** `deposit-schedule.ts` no core; `modules/security-deposit`; 9 parcelas de R$ 150,00 na ativação do contrato; baixa, saldo devedor, quitação e registro de devolução/retenção; tela `/caucao`; job `mileage.saturday-request`; **1º ensaio de fechamento** em homologação com dados fictícios.
- **Demo de sexta:** ativação de contrato gera 9 parcelas; baixa e quitação refletem o saldo; relatório do ensaio com falhas classificadas.
- **Saída:** primeiro sábado simulado de ponta a ponta sem cobrança duplicada.

### S5 · OCR de painel, PIX e fidelidade (Semana 5)

- **Backlog:** KZ-502, KZ-503, KZ-601, KZ-602, KZ-701; início de KZ-1001.
- **WPs:** WP-06, WP-07, WP-08 (apuração), início do WP-11.
- **Entregas técnicas:** pipeline `panel_photo → texto → /v1/ocr/mileage` com fila de revisão e `documents.ocr-retry`; cálculo de excedente com snapshot; `mileage_readings` revisável; comprovante PIX via `/v1/ocr/pix` com `pending_review`, dedupe e sugestão de vínculo; confirmação humana com auditoria; `loyalty.ts` e job `loyalty.weekly-score`; camada `shared/api` no painel e telas `/quilometragem`, `/pagamentos` e `/fidelidade`.
- **Demo de sexta:** foto de painel sanitizada percorre o fluxo até a revisão; comprovante PIX sugere vínculo e só baixa após confirmação; placar semanal calculado.
- **Saída:** uma foto de painel e um comprovante PIX reais (sanitizados) percorrem o fluxo completo; taxa de revisão de OCR medida.

### S6 · Fechamento completo e atendimento (Semana 6)

- **Backlog:** KZ-702, KZ-801, KZ-802, KZ-821, KZ-822, KZ-901; conclusão de KZ-602.
- **WPs:** WP-08 (semana grátis), WP-09, WP-10 (sinistros e grupos).
- **Entregas técnicas:** semana 26 grátis e comunicação; migração `knowledge_articles` e CRUD; roteamento do texto inbound para o FAQ Python com fonte e handoff; fila de atendimento e pausa do bot; conjunto de 30 perguntas-gabarito; fluxo de sinistro com resposta imediata (0800 222 8000 / matrícula 1641362), GPS, fotos e alerta ao gestor; spike de grupos com ADR; **2º ensaio de sábado**.
- **Demo de sexta:** ensaio completo (fatura + foto + PIX + fidelidade); FAQ responde com fonte e encaminha fora da base; simulação de sinistro alerta o gestor em menos de 2 minutos.
- **Saída:** **G2 aprovado** — ciclo financeiro roda sozinho em homologação com dados simulados.

### S7 · Operação ampliada, painel e relatórios (Semana 7)

- **Backlog:** KZ-811, KZ-812, KZ-911, KZ-921, KZ-1001, KZ-1002, KZ-1003, KZ-1004; entrega de grupos conforme decisão do spike.
- **WPs:** WP-10, conclusão do WP-11; início do WP-12.
- **Entregas técnicas:** carregador com checklist fotográfico e decisão humana sobre R$ 1.500,00; multas e alertas de revisão; painel com dados reais e permissões por papel; app mobile `/app` consumindo API real (mantendo `DEMO_MODE` só no Pages); migração `vehicle_costs`; relatórios com CSV, lucro por placa e job `reports.weekly-summary`; **3º ensaio de sábado** e início do UAT.
- **Demo de sexta:** sinistro, carregador, multa e revisão operando no painel; lucro por placa e resumo gerencial; app mobile com dados reais.
- **Saída:** pré-G3 — UAT com cenários críticos executados e pendências priorizadas.

### S8 · UAT, hardening e go-live (Semana 8)

- **Backlog:** KZ-1101, KZ-1102, KZ-1103, KZ-1104.
- **WPs:** WP-12.
- **Entregas técnicas:** E2E Playwright dos fluxos críticos; correções do UAT; hardening OWASP e checklist LGPD; observabilidade, alertas e runbook; treinamento e guias; cutover com carga inicial validada e piloto de 3–5 veículos; confirmação de `WHATSAPP_PROVIDER=cloud_api` com templates aprovados.
- **Demo de sexta:** UAT assinado, restore cronometrado, simulação de worker parado dispara alerta, primeiro sábado real assistido.
- **Saída:** **G3 aprovado** — go-live autorizado pelo PO; inicia a operação assistida de 30 dias.

## 5. Rotina e cerimônias

- **Segunda — planning (30 min):** puxar itens do topo priorizado, confirmar dependências e riscos, atualizar o quadro e os marcos.
- **Terça a quinta — daily (15 min) e pareamento:** impedimentos e foco do dia; PRs pequenos (< 400 linhas) revisados no mesmo dia.
- **Sexta — demo (30 min) + retrospectiva (quinzenal, 45 min):** incremento em homologação para o PO; aceite ou ajustes registrados; riscos atualizados.
- **Sábados das S4 em diante — ensaio/plantão:** acompanhamento do fechamento; nenhum deploy entre sexta 18h e sábado 18h.
- **Gates G0–G3:** reunião de 30 min com PO, Tech Lead e QA usando os critérios objetivos de `docs/02-roadmap.md` (seção 4); critério não atendido vira ação com responsável e prazo.

## 6. Fluxo Git, CI e releases

- **Branches curtas:** `feat/kz-xxx-descricao`, `fix/...`, `docs/...`, `chore/...` a partir de `main`; sem commits diretos na `main` após a S1.
- **Commits:** Conventional Commits (`feat(api): ...`, `fix(web): ...`, `docs: ...`, `chore(ci): ...`); squash merge; cada PR referencia o `KZ-xxx` e work package.
- **PR:** o que mudou, por quê, evidências (saída de testes/screenshots), riscos, impacto em regras `[V]` e em `capabilities`; template em `.github/PULL_REQUEST_TEMPLATE.md` (S1).
- **Pipeline obrigatório:** `.github/workflows/ci.yml` — Node 24 com Postgres 17 de serviço (`npm ci`, lint, typecheck, testes, build, `npm audit --omit=dev`) e job Python (`ruff`, `mypy`, `pytest`). Branch protection exige PR e checks verdes.
- **Demonstração contínua:** `.github/workflows/pages.yml` publica a cada push em `main` o build `VITE_DEMO_MODE` em <https://devjogerio.github.io/konze-assistant/> (sem backend, com banner de demonstração).
- **Releases:** tag `v0.x.0` ao fechar cada gate; changelog derivado dos commits; Dependabot semanal para npm e pip; migrações revisadas no PR que as introduz.
- **Segurança de entrega:** features incompletas ficam atrás de flag (`WHATSAPP_PROVIDER`, `AI_SERVICE_URL`, `VITE_DEMO_MODE`) ou não são registradas; migrações seguem expand/contract; rollback é a imagem anterior.

## 7. Controle de progresso

- **Quadro:** colunas Backlog · Pronto (DoR) · Em andamento · Em revisão · Homologação · Concluído (DoD); itens fora da sprint atual ficam no topo do backlog.
- **Atualização semanal:** percentual por épico (`E00` a `E14`) e por marco (`M0` a `M4`), pontos concluídos, riscos e decisões pendentes no relatório de segunda.
- **Indicadores técnicos:** cobertura dos módulos financeiros (≥ 95% em `@konze/core`), taxa de revisão de OCR, testes Node/Python, tempo de pipeline, alertas abertos, dívidas técnicas registradas.
- **Gatilhos de replanejamento:** velocidade < 14 pts/semana após a S1; atraso de aprovação da Meta que impeça a S2; taxa de revisão de OCR acima de 15% por duas semanas; ausência de decisão `[V]` que afete Must. Em qualquer caso, comunicar o PO em 24 h com opções e impacto, e ajustar escopo antes de prazo.

## 8. Pós-go-live — visão de desenvolvimento (90 dias)

| Janela     | Foco de desenvolvimento                                                                                                             | Saída                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Dias 1–15  | Hipercuidado: correções rápidas, sem features novas; observação dos dois primeiros sábados reais                                    | Relatório diário de incidentes e ajustes        |
| Dias 16–30 | Ajustes de horários e templates, revisão de custo de IA/mensagens, fechamento do backlog de hipercuidado                            | Relatório de encerramento da operação assistida |
| Dias 31–60 | Otimizações (cache de FAQ, lote de envio, índices), revisão de defaults de regras, dívidas técnicas                                 | Backlog pós-go-live priorizado                  |
| Dias 61–90 | Evoluções aprovadas (relatórios adicionais, gateway de pagamento, grupos se a Meta suportar, app instalado com dados reais/offline) | Roadmap do próximo trimestre                    |

## 9. Riscos de cronograma

| Risco                                         | Sinal de alerta                           | Resposta                                                                                                     |
| --------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Velocidade abaixo do planejado                | < 14 pts/semana ao fim da S1              | Corte MoSCoW (Could primeiro: KZ-901; depois Should de menor impacto); nunca cortar Must ou segurança        |
| Aprovação da Meta atrasar                     | Templates sem aprovação até o fim da S1   | Seguir a S2 com adaptador fake e allowlist; WPPConnect só em número dedicado para homologar texto (ADR 0003) |
| Feriados reduzirem capacidade                 | 01/01 na S1; Carnaval 08–09/02 na S7      | Antecipar itens de painel para S5–S6; proteger o ensaio de sábado e o gate G2                                |
| OCR de imagem real pior que o esperado        | Taxa de revisão > 15% por duas semanas    | Manter revisão humana obrigatória, ajustar limiar e provedor de transcrição; não bloquear S6                 |
| Dependência do gestor para regras `[V]`       | Pendência sem resposta até o fim da S1    | Manter hipótese padrão testada e configurável; registrar a decisão quando chegar                             |
| Dívida de frontend (15 telas + 5 abas mobile) | Telas de E13 sem dados reais ao fim da S6 | Trilha de frontend dedicada desde a S5; `DEMO_MODE` preserva a demonstração pública enquanto isso            |
