# Backlog Frota e Web — Operação Ampliada ao Go-live (E08 a E14)

> **Versão:** 1.0 · **Data:** 24/12/2026
> **Continuação de:** [Backlog Essencial](05-backlog-essencial.md) (E00 a E07, com o formato de leitura, prioridades, estimativas e status)
> **Contexto:** [Roadmap](02-roadmap.md) · [Módulos e Regras](04-modulos-e-regras.md) · [Segurança e LGPD](07-seguranca-e-lgpd.md) · [Qualidade e Operação](08-qualidade-e-operacao.md)

## Como ler

Este arquivo segue o mesmo formato do backlog essencial: narrativa, critérios de aceite, notas técnicas e metadados. As histórias daqui cobrem as capacidades das **Opções 2 e 3** (PIX, sinistros, carregador, multas, revisões, grupos, painel e relatórios) e o **go-live**. A prioridade `Should` indica que, em caso de atraso, o corte segue a ordem inversa da prioridade do roadmap antes de qualquer item `Must`.

## Visão dos épicos

| Épico | Tema                           | Histórias         | Fase   | Prioridade | Pontos | Capacidade / opção                                      |
| ----- | ------------------------------ | ----------------- | ------ | ---------- | ------ | ------------------------------------------------------- |
| E08   | PIX e conciliação              | KZ-601, KZ-602    | Fase 2 | Should     | 6      | Opção 2+ (`pix_receipt_ocr`)                            |
| E09   | Sinistros Universo             | KZ-821, KZ-822    | Fase 3 | Should     | 5      | Opção 2+ (`claim_protocol_universo`)                    |
| E10   | Carregador 220V                | KZ-811, KZ-812    | Fase 3 | Should     | 4      | Todos? (`[V]` V-07)                                     |
| E11   | Multas e revisões              | KZ-911, KZ-921    | Fase 3 | Should     | 4      | Opção 2+ (`fines_control`, `maintenance_alerts`)        |
| E12   | Grupos operacionais            | KZ-901            | Fase 3 | Should     | 3      | Opção 2+ (`group_management`, sujeito a spike)          |
| E13   | Painel, relatórios e resumo    | KZ-1001 a KZ-1004 | Fase 3 | Should     | 13     | Opção 3 (`web_panel`, `reports_and_profit_per_vehicle`) |
| E14   | Qualidade, segurança e go-live | KZ-1101 a KZ-1104 | Fase 4 | Must       | 12     | Todos os planos                                         |

**Totais:** E08 a E14 somam **47 pontos**; com os 71 pontos do backlog essencial, o escopo completo soma **118 pontos** (ver nota de capacidade em `docs/05-backlog-essencial.md`).

## Épico E08 — PIX e conciliação (Fase 2)

Objetivo: ler comprovantes PIX por foto, sugerir o vínculo com a obrigação correta e só dar baixa com confirmação humana.

### KZ-601 · Leitura de comprovante PIX por OCR

**Como** motorista, **quero** enviar o comprovante PIX por foto, **para** ter meu pagamento reconhecido sem digitar dados.

- **Aceite:** imagem ou PDF de comprovante recebido pelo WhatsApp é registrado como `documents.kind = pix_receipt` e processado pelo OCR (valor, data, pagador e identificador da transação quando existir); documento de baixa qualidade vai para `needs_review`; o OCR não altera nada financeiro sozinho; hash e identificador detectam comprovante repetido.
- **Técnico:** `modules/payments` (ingestão), `integrations/ocr` (parser de comprovante + fake com fixtures reais sanitizadas), `documents`, `payments.receipt_document_id`; aproveita o pipeline de OCR de KZ-502. **Parcial:** o serviço Python já extrai valor em centavos, data, E2E e pagador/recebedor de texto de comprovante (`POST /v1/ocr/pix`, ADR 0004); faltam imagem/PDF, dedupe e ingestão em `payments`.
- **Meta:** Fase 2 · Should · 3 pts · Depende de: KZ-304, KZ-502 · **Status:** `[~]`

### KZ-602 · Fila de conciliação e baixa auditada

**Como** financeiro, **quero** revisar os comprovantes recebidos e confirmar a baixa, **para** manter o contas a receber confiável.

- **Aceite:** item entra em `payments.status = pending_review` com sugestão de vínculo (fatura mais antiga em aberto ou parcela de caução) e valor extraído; tela `/pagamentos` lista pendências com documento, sugestão e divergências; confirmação humana grava `confirmed`, `confirmed_by_user_id` e `confirmed_at`, dá baixa na fatura ou parcela e gera `audit_logs`; rejeição exige motivo e notifica o motorista; comprovante duplicado é bloqueado; conciliação manual sem comprovante está disponível ao financeiro.
- **Técnico:** `modules/payments` integrado a `billing` e `security-deposit` em transação, `payments`, `audit_logs`, reavaliação de fidelidade; fila com filtros e paginação; decisão `[V]` V-13 para pagamento parcial.
- **Meta:** Fase 2 · Should · 3 pts · Depende de: KZ-601, KZ-411, KZ-404, KZ-303 · **Status:** `[ ]`

## Épico E09 — Sinistros Universo (Fase 3)

Objetivo: responder imediatamente ao motorista em um sinistro, coletar evidências e alertar o gestor.

### KZ-821 · Fluxo de urgência 24h com orientação imediata

**Como** motorista, **quero** receber imediatamente o telefone da Proteção Universo e a matrícula ao relatar um sinistro, **para** agir rápido.

- **Aceite:** mensagens com indício de sinistro disparam resposta imediata com **0800 222 8000** e matrícula **1641362**, em qualquer horário e sem esperar atendente; em seguida o sistema pede localização (GPS) e fotos; motorista não identificado ainda recebe a orientação e o caso fica sem contrato para triagem; o fluxo não depende de IA generativa.
- **Técnico:** `modules/claims` (classificador por palavras-chave e estado da conversa), template `claim_guidance`, constantes `CLAIM_PHONE` e `CLAIM_REGISTRATION` em `@konze/core` com teste; `[V]` V-05 (elegibilidade e horário).
- **Meta:** Fase 3 · Should · 3 pts · Depende de: KZ-303, KZ-213, KZ-304 · **Status:** `[ ]`

### KZ-822 · Registro do sinistro, protocolo e alerta ao gestor

**Como** gestor, **quero** ser alertado e acompanhar cada sinistro com evidências, **para** agir junto à seguradora.

- **Aceite:** caso registrado em `claims` (`open → awaiting_driver_info → sent_to_insurer → closed`) vinculado ao contrato; GPS e fotos anexados; gestor alertado via outbox em até 2 minutos; número de protocolo e observações editáveis com auditoria; tela `/sinistros` com filtros e histórico; `manager_notified_at`, `requires_gps` e `requires_photos` preenchidos.
- **Técnico:** `modules/claims`, `claims`, `documents.kind = claim_photo` e `gps_location`, template `claim_manager_alert`; meta de tempo medida por timestamps; `[V]` V-05.
- **Meta:** Fase 3 · Should · 2 pts · Depende de: KZ-821, KZ-302 · **Status:** `[ ]`

## Épico E10 — Carregador 220V (Fase 3)

Objetivo: orientar a recarga segura, registrar entrega e devolução com fotos e controlar o risco de reposição de R$ 1.500,00.

### KZ-811 · Orientação de recarga segura e checklist de entrega

**Como** motorista, **quero** orientação de recarga segura e um registro claro da entrega do carregador, **para** usar o equipamento com segurança e sem dúvidas.

- **Aceite:** FAQ de recarga segura disponível 24h na base de conhecimento aprovada; entrega registrada em `charger_events` do tipo `delivered` com foto (`charger_photo`), checklist marcado, observações e responsável; comprovante consultável no painel.
- **Técnico:** `modules/charger`, `charger_events`, `documents.kind = charger_photo`, artigos em `knowledge_articles` (depende de KZ-801); `[V]` V-07 (escopo por plano).
- **Meta:** Fase 3 · Should · 2 pts · Depende de: KZ-801, KZ-304, KZ-213 · **Status:** `[ ]`

### KZ-812 · Devolução, avarias e risco de reposição

**Como** gestor, **quero** registrar a devolução do carregador e sinalizar avarias ou faltas, **para** controlar o risco de reposição de R$ 1.500,00.

- **Aceite:** devolução registrada em `charger_events` do tipo `returned` com foto e checklist; divergência ou avaria sinalizada ao gestor com as duas evidências (entrega × devolução); eventual cobrança de R$ 1.500,00 ocorre somente após decisão humana registrada e com evidências; nenhuma cobrança automática; histórico por contrato e auditoria.
- **Técnico:** `modules/charger`, `charger_events`, `audit_logs`, alerta via outbox; cobrança manual e documentada; `[V]` V-04 e V-07.
- **Meta:** Fase 3 · Should · 2 pts · Depende de: KZ-811, KZ-202 · **Status:** `[ ]`

## Épico E11 — Multas e revisões (Fase 3)

Objetivo: controlar multas por veículo e motorista e alertar revisões preventivas a partir da quilometragem confirmada.

### KZ-911 · Controle de multas

**Como** gestor, **quero** registrar multas por veículo e motorista e notificar o responsável, **para** não perder prazos nem esquecer repasses.

- **Aceite:** cadastro manual e importação CSV com `external_id` único; vínculo obrigatório ao veículo e opcional a contrato e motorista; status `open → notified → paid | appealed → closed`; notificação via outbox com `notified_at`; tela `/multas` com filtros por veículo, status e período; sem cobrança automática na fatura (V-14).
- **Técnico:** `modules/fines`, `fines` (`fines_external_id_unique`), template `fine_notice`; reutilizar o parser CSV de contratos; `[V]` V-14.
- **Meta:** Fase 3 · Should · 2 pts · Depende de: KZ-213, KZ-302 · **Status:** `[ ]`

### KZ-921 · Alertas de revisão por quilometragem

**Como** gestor, **quero** ser alertado quando um veículo atinge o marco de revisão, **para** agendar a manutenção antes do problema.

- **Aceite:** `maintenance_alerts` com gatilho por km configurável por veículo (absoluto ou intervalo, V-15); job `maintenance.check-alerts` (diário, 08:00) alerta o gestor (e a oficina, se houver contato ou grupo) ao cruzar o marco com leitura confirmada; status `scheduled → notified → done | cancelled`; conclusão registrada com data e observações; sem alerta duplicado para o mesmo marco.
- **Técnico:** `modules/maintenance`, `maintenance_alerts`, `vehicles.current_odometer_km`, job `maintenance.check-alerts`; `[V]` V-15; integração com grupos condicionada a KZ-901.
- **Meta:** Fase 3 · Should · 2 pts · Depende de: KZ-502, KZ-302 · **Status:** `[ ]`

## Épico E12 — Grupos operacionais (Fase 3)

Objetivo: verificar a viabilidade de grupos na API oficial e, se possível, gerenciar grupos de oficinas e pátio com mensagens segmentadas.

### KZ-901 · Grupos de oficinas e pátio (spike + entrega condicionada)

**Como** gestor, **quero** administrar grupos de oficinas e pátio e enviar mensagens segmentadas, **para** coordenar a operação em um só lugar.

- **Aceite:** relatório de spike em até 3 dias úteis sobre o suporte da API oficial a grupos, com ADR e plano alternativo; se viável, cadastro de grupos e participantes e envio segmentado; se inviável, fluxo alternativo aprovado pelo gestor (lista de contatos por grupo e mensagens individuais) com a limitação registrada; consentimento dos participantes e saída de grupo tratados; nenhuma automação não oficial do WhatsApp.
- **Técnico:** `modules/groups`, migração `whatsapp_groups` e `whatsapp_group_members` (se viável), `integrations/whatsapp`; `[V]` V-09; a estimativa cobre o spike e o mínimo viável.
- **Meta:** Fase 3 · Should · 3 pts · Depende de: KZ-301, KZ-213 · **Status:** `[ ]`

## Épico E13 — Painel, relatórios e resumo gerencial (Fase 3)

Objetivo: entregar o painel web completo (Opção 3), relatórios exportáveis, lucro por placa e o resumo gerencial semanal.

### KZ-1001 · Painel web operacional

**Como** operador, **quero** executar no navegador as tarefas do dia a dia, **para** não depender de terminal ou planilhas.

- **Aceite:** login e navegação respeitando o papel; visão geral com frota ativa, faturas em aberto, recebimentos da semana, leituras pendentes, sinistros abertos e alertas; telas funcionais de frota, contratos, fechamento, caução, quilometragem (revisão), pagamentos (conciliação), carregador, sinistros, multas, revisões, relatórios e usuários; filtros, busca, paginação e estados vazios/erro; sem erros de console; acessibilidade básica.
- **Técnico:** `apps/web` (React 19, Vite 8, Router 8) sobre as 15 rotas de `navigation.ts`, componentes por módulo, hooks de API e schemas de `@konze/contracts`; testes E2E dos fluxos críticos; capability `web_panel` (Opção 3). **Parcial:** painel com visão geral do ecossistema ao vivo, 15 rotas navegáveis e app mobile `/app` em 5 abas (PWA), ainda com dados fictícios; build de demonstração no GitHub Pages.
- **Meta:** Fase 3 · Should · 5 pts · Depende de: KZ-201, KZ-401, KZ-404, KZ-502, KZ-602 · **Status:** `[~]`

### KZ-1002 · Relatórios filtráveis e exportáveis

**Como** gestor, **quero** relatórios filtráveis e exportáveis de frota e finanças, **para** analisar o negócio fora do sistema.

- **Aceite:** relatórios de faturas, recebimentos, inadimplência, atrasos, excedentes, caução, contratos e leituras por período, veículo, motorista e status; totais conferem com os lançamentos; exportação em CSV compatível com planilha e em PDF; filtros aplicados à exportação; acesso por papel.
- **Técnico:** `modules/reports`, queries agregadas com índices adequados, geração de CSV/PDF no servidor; testes de reconciliação com dados de exemplo; capability `reports_and_profit_per_vehicle`.
- **Meta:** Fase 3 · Should · 3 pts · Depende de: KZ-1001, KZ-404, KZ-602 · **Status:** `[ ]`

### KZ-1003 · Lucro por placa

**Como** gestor, **quero** ver receita, custos e lucro por veículo, **para** saber quais carros dão resultado.

- **Aceite:** custos por veículo e período lançados manualmente (categoria, valor, data, descrição) com auditoria; critério de custos validado (V-11); lucro = receitas recebidas − custos lançados no período; quando faltarem custos, o relatório sinaliza “lucro incompleto”; detalhamento por placa e exportação.
- **Técnico:** migração `vehicle_costs` (planejada), `modules/reports`, tela `/relatorios`; `[V]` V-11; depende de KZ-1002 para a visão consolidada.
- **Meta:** Fase 3 · Should · 3 pts · Depende de: KZ-1002 · **Status:** `[ ]`

### KZ-1004 · Resumo gerencial semanal no WhatsApp

**Como** gestor, **quero** receber um resumo semanal organizado no WhatsApp, **para** acompanhar a frota sem abrir conversa por conversa.

- **Aceite:** job `reports.weekly-summary` (sábado, 18:00) consolida frota ativa, recebimentos da semana, pendências e atrasos, leituras em revisão, sinistros abertos, multas e revisões; enviado aos destinatários configurados conforme V-08; reexecução não duplica; valores conferem com os relatórios; inclui link para o painel quando o plano tiver `web_panel`.
- **Técnico:** `modules/reports`, job `reports.weekly-summary`, template `weekly_manager_summary`, outbox; `[V]` V-08 e V-12.
- **Meta:** Fase 3 · Should · 2 pts · Depende de: KZ-921, KZ-911, KZ-821, KZ-302 · **Status:** `[ ]`

## Épico E14 — Qualidade, segurança e go-live (Fase 4)

Objetivo: validar com o cliente, endurecer a segurança, operar com visibilidade e fazer a virada com acompanhamento.

### KZ-1101 · Testes E2E, UAT e treinamento

**Como** PO, **quero** validar o sistema em cenários reais e treinar a equipe, **para** autorizar o go-live com segurança.

- **Aceite:** roteiro de UAT em homologação cobrindo fechamento de sábado, baixa, conciliação, OCR, fidelidade, sinistro e relatórios, com evidências registradas; termo de aceite assinado; guias do gestor e do motorista e gravação do treinamento; testes E2E automatizados dos fluxos críticos verdes no CI; validação em fechamentos reais de sábado acompanhada na Semana 8.
- **Técnico:** suíte E2E no navegador, seed e dados de teste, checklist de UAT; ação A21 do plano.
- **Meta:** Fase 4 · Must · 3 pts · Depende de: KZ-1001, KZ-802, KZ-822 · **Status:** `[ ]`

### KZ-1102 · Hardening de segurança e conformidade LGPD

**Como** gestor, **quero** que dados de motoristas e financeiros estejam protegidos e em conformidade com a LGPD, **para** evitar vazamentos e sanções.

- **Aceite:** checklist de `docs/07-seguranca-e-lgpd.md` revisado; achados críticos e altos corrigidos; rate limit, cabeçalhos de segurança, CSP e validação de upload aplicados; logs sem PII; política de privacidade, retenção e papéis definidos; exportação dos dados do cliente e eliminação testadas (aviso prévio de 30 dias); usuários e acessos revisados; segredos rotacionados.
- **Técnico:** revisão OWASP Top 10, `npm audit --omit=dev`, pentest leve interno, cofre e rotação de segredos; ação A22 do plano.
- **Meta:** Fase 4 · Must · 3 pts · Depende de: KZ-1001, KZ-201 · **Status:** `[ ]`

### KZ-1103 · Observabilidade, alertas e runbook

**Como** time de operação, **quero** enxergar falhas rapidamente e ter procedimentos prontos, **para** resolver incidentes sem improviso.

- **Aceite:** logs estruturados com `requestId` e sem PII em API e worker; métricas de outbox, erros HTTP, OCR, crons e negócio; alertas para outbox parada há mais de 15 minutos, falha no fechamento de sábado, 5xx acima de 1% em 5 minutos, cron não executado e token/template do WhatsApp próximo de expirar; dashboards; runbook de `docs/08-qualidade-e-operacao.md` validado com simulação de falha e restore de backup.
- **Técnico:** `integrations/observability` (Sentry/OTel opcionais), Pino, `GET /api/v1/ready`; ação A23 do plano.
- **Meta:** Fase 4 · Must · 3 pts · Depende de: KZ-104, KZ-302, KZ-401 · **Status:** `[ ]`

### KZ-1104 · Cutover, migração de dados e operação assistida

**Como** gestor, **quero** uma virada controlada e acompanhada, **para** começar a operar sem sustos.

- **Aceite:** plano de cutover com checklist e responsáveis; carga inicial validada com o gestor (veículos, motoristas, contratos, saldos de caução e faturas em aberto); ativação gradual piloto (3–5) → 10 → 30 → 50 veículos; quatro sábados acompanhados com relatório diário e nenhum incidente crítico em aberto ao final; transferência da operação para a Konze com documentação entregue.
- **Técnico:** scripts de importação e validação, checklist de go-live, dashboard de hipercuidado; ação A24 do plano; formatos da planilha legada confirmados na Semana 1.
- **Meta:** Fase 4 · Must · 3 pts · Depende de: KZ-1101, KZ-1102, KZ-1103 · **Status:** `[ ]`

## Fora de escopo desta entrega

- Aplicativo nativo, portal do motorista e operação multiempresa.
- Conciliação bancária automática (Open Finance) e integração com ERP ou contabilidade.
- Integração sistêmica com a seguradora (Proteção Universo): o protocolo é registrado manualmente.
- Assinatura eletrônica de contratos, emissão fiscal e cobrança por boleto/cartão.
- Automação não oficial do WhatsApp ou qualquer prática contrária à política da Meta.

Itens fora de escopo entram no roadmap pós-go-live (dias 31–90) somente após priorização com o PO.

## Apêndice — rastreabilidade das 15 rotas do painel

| Rota             | Módulo do painel     | Épico | Histórias              | Capacidade                                    |
| ---------------- | -------------------- | ----- | ---------------------- | --------------------------------------------- |
| `/frota`         | Frota e contratos    | E02   | KZ-211, KZ-212, KZ-213 | Todos os planos                               |
| `/cobrancas`     | Fechamento de sábado | E04   | KZ-401 a KZ-404        | `weekly_billing`                              |
| `/caucao`        | Caução               | E04   | KZ-411, KZ-412         | `security_deposit`                            |
| `/quilometragem` | Quilometragem        | E05   | KZ-501 a KZ-503        | `panel_photo_mileage`                         |
| `/fidelidade`    | 26ª semana grátis    | E06   | KZ-701, KZ-702         | `loyalty_26th_week`                           |
| `/carregador`    | Carregador 220V      | E10   | KZ-811, KZ-812         | `[V]` V-07                                    |
| `/sinistros`     | Sinistros Universo   | E09   | KZ-821, KZ-822         | `claim_protocol_universo`                     |
| `/oficinas`      | Oficinas e pátio     | E12   | KZ-901                 | `group_management` (spike)                    |
| `/pagamentos`    | Comprovantes PIX     | E08   | KZ-601, KZ-602         | `pix_receipt_ocr`                             |
| `/multas`        | Multas               | E11   | KZ-911                 | `fines_control`                               |
| `/whatsapp`      | WhatsApp             | E03   | KZ-301 a KZ-304        | `official_whatsapp_business` (Opção 3)        |
| `/atendimento`   | Atendimento e FAQ    | E07   | KZ-801, KZ-802         | `contract_faq`                                |
| `/revisoes`      | Revisões por km      | E11   | KZ-921                 | `maintenance_alerts`                          |
| `/relatorios`    | Relatórios e lucro   | E13   | KZ-1001 a KZ-1004      | `web_panel`, `reports_and_profit_per_vehicle` |
| `/configuracoes` | Usuários e auditoria | E01   | KZ-201, KZ-202         | Todos os planos                               |
