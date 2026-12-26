# Módulos e Regras de Negócio

> **Versão:** 1.0 · **Data:** 24/12/2026
> **Fonte:** Proposta Comercial de 22/12/2026 (seções 1 a 3) e decisões registradas nos ADRs.
> **Legenda:** `[P]` regra escrita na proposta · `[V]` precisa de validação no contrato real antes de ir para produção · `[D]` decisão de engenharia.

## 1. Como usar este documento

- `[P]` é compromisso: o sistema deve refletir o que está escrito. Cada regra aponta onde vive no código e qual história do backlog a implementa.
- `[V]` é pendência de negócio: onde a proposta é omissa ou ambígua, registra-se uma **hipótese de trabalho** para não bloquear o desenvolvimento. Hipótese não é decisão; a resposta do gestor (ação A01) substitui a hipótese e atualiza os testes.
- `[D]` é decisão técnica, detalhada nos ADRs ou na arquitetura.
- Os valores da proposta vivem em `PROPOSAL_RENTAL_RULES` (`packages/core/src/domain/contract-rules.ts`) apenas como **default de novos contratos**; cada contrato guarda seu próprio snapshot (ADR 0002).

## 2. Regras da proposta `[P]`

| ID   | Regra `[P]`                              | Valor ou condição na proposta                                                                                                                                                           | Onde se aplica                    | Como está no projeto                                                                                                                             |
| ---- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| P-01 | Fechamento de sábado e caução            | Conferir R$ 1.150,00 semanais e as 9 parcelas de R$ 150,00 da caução; lembrete na quinta, cobrança no sábado, leitura de comprovante por foto e aviso automático de pendentes           | `billing`, `payments`, `whatsapp` | `weeklyRentCents = 115000`, `weeklyDueWeekday = 6`; jobs `billing.*`; KZ-401–KZ-404, KZ-601                                                      |
| P-02 | Caução                                   | 9 parcelas de R$ 150,00                                                                                                                                                                 | `security-deposit`                | `securityDepositInstallments = 9`, `securityDepositInstallmentCents = 15000`; KZ-411, KZ-412                                                     |
| P-03 | Quilometragem e excedente                | Pedido automático da foto do painel (km e bateria) todo sábado; calcular a diferença e somar R$ 0,88 por km acima de 1.800 km                                                           | `mileage`, `documents`            | `mileageAllowanceKm = 1800`, `excessMileageCentsPerKm = 88`; jobs `mileage.*`, `documents.ocr-retry`; KZ-501–KZ-503                              |
| P-04 | 26ª semana grátis                        | Motorista com 25 semanas consecutivas em dia; placar automático enviado ao motorista para incentivar pontualidade e reduzir atrasos                                                     | `loyalty`                         | `loyaltyRequiredOnTimeWeeks = 25`, `freeWeekNumber = 26`; job `loyalty.weekly-score`; KZ-701, KZ-702                                             |
| P-05 | Carregador portátil 220V                 | Orientação 24h sobre recarga segura; registro fotográfico na entrega e devolução; controlar o risco de reposição de R$ 1.500,00                                                         | `charger`, `assistant`            | `chargerReplacementCents = 150000`; `charger_events`; KZ-811, KZ-812                                                                             |
| P-06 | Sinistros e Proteção Universo            | Envio imediato do 0800 222 8000 e matrícula 1641362; pedido de GPS/fotos e alerta ao gestor                                                                                             | `claims`, atendimento             | `claims`; KZ-821, KZ-822                                                                                                                         |
| P-07 | Resumo gerencial                         | Resumo organizado no WhatsApp e painel web para acompanhar lucro, atrasos e revisões                                                                                                    | `reports`, `dashboard`            | job `reports.weekly-summary`; KZ-1003, KZ-1004; escopo por opção em `[V]`                                                                        |
| P-08 | Opção 1 — Essencial (até 10 veículos)    | Cobrança semanal de sábado, controle de caução, leitura de foto do painel (1.800 km), placar da 26ª semana e dúvidas do contrato                                                        | `plans` + módulos                 | `PLAN_CATALOG.essential`; capabilities `weekly_billing`, `security_deposit`, `panel_photo_mileage`, `loyalty_26th_week`, `contract_faq`          |
| P-09 | Opção 2 — Frota Completa (até 30)        | Tudo da Opção 1 + gestão de grupos (oficinas/pátio), leitura de comprovantes PIX, protocolo de sinistro Universo (0800), controle de multas e alertas de revisão por km                 | `plans` + módulos                 | `PLAN_CATALOG.fleet_complete` acrescenta `group_management`, `pix_receipt_ocr`, `claim_protocol_universo`, `fines_control`, `maintenance_alerts` |
| P-10 | Opção 3 — Completa + Gestão Web (até 50) | Todas as funções das Opções 1 e 2 + painel web completo (carros, contratos, faturas de sábado, caução, inadimplência, lucro por placa e relatórios) + conexão oficial WhatsApp Business | `plans` + `web` + `whatsapp`      | `PLAN_CATALOG.web_complete` acrescenta `web_panel`, `reports_and_profit_per_vehicle`, `official_whatsapp_business`                               |
| P-11 | Upgrade garantido                        | Quem inicia pela Opção 1 ou 2 e migra para a Opção 3 paga apenas a diferença do valor de implantação                                                                                    | Processo comercial + `plans`      | Registro de mudança de plano com vigência, motivo e auditoria; valores fora do código                                                            |
| P-12 | Veículos extras                          | R$ 18,00/mês por veículo adicional acima do limite do plano                                                                                                                             | `plans`, contrato comercial       | `extraVehicleMonthlyCents = 1800`; cobrança comercial da Konze, não entra na fatura do motorista                                                 |
| P-13 | Sem fidelidade / offboarding             | Suporte mensal encerrável com aviso prévio de 30 dias, com entrega de todos os dados organizados                                                                                        | Processo + `reports`              | Procedimento de exportação e eliminação em `docs/07-seguranca-e-lgpd.md`; KZ-1102, KZ-1104                                                       |
| P-14 | Prazo e etapas                           | Etapa 1 (Semanas 1–2): contrato, veículo piloto e WhatsApp; Etapa 2 (Semanas 3–6): cobranças, fotos e painel; Etapa 3 (Semanas 7–8): fechamentos reais, ajustes e entrega               | Roadmap                           | `docs/02-roadmap.md`; gates G0–G3                                                                                                                |
| P-15 | Condições comerciais                     | 50% na aprovação e 50% na entrega homologada; taxas oficiais da Meta repassadas à parte                                                                                                 | Processo comercial                | Fora do escopo do sistema; não modelado em código                                                                                                |

## 3. Pendências de validação `[V]`

| ID   | Pendência                                                                                  | Hipótese de trabalho (não é decisão)                                                                                                                                                                                                            | Impacto principal         | Backlog        |
| ---- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | -------------- |
| V-01 | Periodicidade da franquia de 1.800 km: semanal, mensal ou por ciclo do contrato            | Apuração semanal entre leituras confirmadas consecutivas, parametrizável por contrato                                                                                                                                                           | `@konze/core`, `mileage`  | KZ-503         |
| V-02 | Critério de “em dia”: horário limite, tolerância, pagamento parcial, efeito da caução      | Fatura quitada até 23h59 de sábado (`America/Sao_Paulo`) e nenhuma parcela de caução vencida em aberto                                                                                                                                          | `loyalty`                 | KZ-701         |
| V-03 | Feriados: sábado feriado antecipa, prorroga ou isenta?                                     | Sem cobrança no sábado feriado; vencimento no próximo dia útil e semana marcada como `exempt` sem quebrar a sequência                                                                                                                           | `billing`, `loyalty`      | KZ-401, KZ-701 |
| V-04 | Devolução, avaria e reposição do carregador (quando e quem decide os R$ 1.500,00)          | Registro fotográfico na entrega e devolução; sinalização de avaria; decisão humana do gestor com evidências antes de qualquer cobrança                                                                                                          | `charger`                 | KZ-812         |
| V-05 | Sinistro: elegibilidade, horário e comprovação do protocolo junto à Proteção Universo      | Resposta 24h com telefone e matrícula; coleta de GPS/fotos; alerta ao gestor; protocolo informado manualmente depois                                                                                                                            | `claims`                  | KZ-821, KZ-822 |
| V-06 | Caução: início das parcelas, reajuste, multa, retenção e devolução ao final do contrato    | 9 parcelas semanais alinhadas ao fechamento, começando na primeira semana; início da cobrança no primeiro sábado após o começo do contrato; devolução e retenções registradas pelo gestor                                                       | `security-deposit`        | KZ-411, KZ-412 |
| V-07 | Carregador: em quais opções está incluído (a proposta não discrimina)                      | Disponível em todos os planos; revisar `PLAN_CATALOG` após definição                                                                                                                                                                            | `plans`, `charger`        | KZ-811         |
| V-08 | Resumo gerencial no WhatsApp: quais planos recebem (a proposta só liga o painel à Opção 3) | Resumo no WhatsApp para o gestor em todos os planos; painel web completo só na Opção 3                                                                                                                                                          | `reports`, `plans`        | KZ-1004        |
| V-09 | Grupos de oficinas/pátio na API oficial (a Cloud API não oferece gestão de grupos)         | Spike em KZ-901; se inviável, cadastro de contatos por grupo e envio individual segmentado, com aceite do gestor                                                                                                                                | `groups`                  | KZ-901         |
| V-10 | Canal das Opções 1 e 2: a proposta só associa WhatsApp oficial à Opção 3                   | Manter a abstração `integrations/whatsapp` (Cloud API oficial como padrão); WPPConnect fica disponível como provedor experimental de homologação em número dedicado (ADR 0003) e o provedor definitivo das Opções 1 e 2 é decidido com o gestor | `whatsapp`                | KZ-301         |
| V-11 | Quais custos compõem o lucro por placa e quem os lança                                     | Cadastro manual de custos por veículo e período; lucro = receitas recebidas − custos lançados                                                                                                                                                   | `reports`                 | KZ-1003        |
| V-12 | Horários dos jobs e textos dos templates                                                   | Manter os padrões do catálogo (quinta 09:00; sábado 08:00, 09:00, 10:00 e 18:00) e confirmar na Semana 0                                                                                                                                        | `worker`, `notifications` | KZ-302, KZ-401 |
| V-13 | Pagamento parcial de fatura semanal                                                        | Baixa parcial registrada, saldo permanece em aberto e a semana não conta como `on_time`                                                                                                                                                         | `billing`, `loyalty`      | KZ-404, KZ-701 |
| V-14 | Multas: quem paga e como é repassada ao motorista                                          | Sistema controla, notifica e registra status; a cobrança é decisão humana e não entra automaticamente na fatura                                                                                                                                 | `fines`                   | KZ-911         |
| V-15 | Revisões: gatilho por quilometragem absoluta, intervalo ou plano do fabricante             | Gatilho configurável por veículo (km absoluto ou intervalo), alertando gestor e oficina quando a leitura confirmada cruzar o marco                                                                                                              | `maintenance`             | KZ-921         |
| V-16 | Momento de cobrança do excedente de quilometragem                                          | Excedente confirmado até o fechamento entra na fatura da semana; confirmado depois entra na fatura da semana seguinte, discriminado em itens da fatura                                                                                          | `billing`, `mileage`      | KZ-503         |

> Todas as hipóteses devem ser confirmadas ou corrigidas no workshop A01 (Semana 0). As respostas viram testes em `packages/core` e entram no histórico deste documento. Itens que exigem mudança de schema (ex.: itens da fatura, devolução de caução, custos por veículo) geram migração incremental na história correspondente.

## 4. Regras por módulo

### 4.1 Identidade e acesso (`auth`, `users`)

- Papéis: `admin` (configuração, usuários, planos), `manager` (gestão e aprovações), `operator` (rotina, revisão de OCR, atendimento) e `finance` (baixas, conciliação e relatórios financeiros). A matriz de permissões está em `docs/07-seguranca-e-lgpd.md`.
- Senhas com hash forte; sessão em cookie `httpOnly`/`Secure`/`SameSite`, expirando conforme `SESSION_TTL_MINUTES`; logout revoga a sessão.
- Toda ação sensível (baixa, isenção, mudança de plano, alteração de regra, exclusão, acesso a dados pessoais) grava `audit_logs` com ator, ação, entidade, metadados e data/hora.
- Usuário inativo não autentica e não mantém sessão válida.

### 4.2 Frota e contratos (`vehicles`, `drivers`, `contracts`)

- **Veículo:** placa única (normalizada em maiúsculas, aceitar padrão antigo e Mercosul), marca, modelo, ano, odômetro inicial e atual, status `active`, `inactive`, `maintenance` ou `returned`.
- **Motorista:** nome, telefone em E.164 único, ativo/inativo. O telefone é a identidade do motorista no WhatsApp.
- **Contrato:** vincula um veículo e um motorista, com `startedAt`, `endedAt`, status `active`, `ended`, `cancelled` e o snapshot das regras (P-01 a P-06). No máximo um contrato `active` por veículo.
- **Snapshot:** criado na assinatura do contrato a partir dos defaults vigentes ou de valores informados; não muda quando os defaults mudam. Ajustes posteriores seguem regra de aditivo validada (`[V]`); até lá, correção exige cancelamento e novo contrato com auditoria.
- **Limite do plano:** cadastrar veículo ativo acima do limite do plano é bloqueado pela regra `isVehicleCountWithinPlan`. A capacidade precisa estar liberada para o módulo ser acessado.
- **Exclusão:** veículos, motoristas e contratos com histórico não são excluídos fisicamente; usam status inativo/encerrado.

### 4.3 WhatsApp e outbox (`whatsapp`, `notifications`)

- **Saída:** toda mensagem nasce em `notification_outbox` na mesma transação do fato de negócio, com `template_key`, `payload`, `scheduled_for` e `idempotency_key` únicos. O job `notifications.dispatch-outbox` envia e atualiza `pending → queued → sent | failed | cancelled`.
- **Templates iniciais:** lembrete de quinta, cobrança de sábado, pedido de foto do painel, placar de fidelidade, aviso de pendências, alerta de sinistro ao gestor e resumo gerencial. Textos finais são validados pela Meta e pelo gestor (V-12).
- **Entrada:** o webhook valida assinatura, responde 200 em menos de 5 s e processa de forma assíncrona; `wa_message_id` único evita duplicidade em reenvios da Meta.
- **Mídia:** baixada da Graph API e versionada em `documents` no bucket privado; o tipo do documento deriva do contexto (foto do painel, comprovante PIX, foto de sinistro, carregador).
- **Fora de produção:** somente números da allowlist (`WHATSAPP_ALLOWED_TEST_NUMBERS`) recebem mensagens; métricas e logs mascaram o telefone.
- **Provedores (estado atual):** porta `WhatsAppProvider` em `apps/api/src/integrations/whatsapp` com `cloud_api` (oficial, padrão, envio de texto) e `wppconnect` (experimental, sessão por QR Code, número dedicado, sem grupos — ADR 0003); webhook, templates, mídia e outbox entram em KZ-301 a KZ-304.

### 4.4 Cobrança semanal (`billing`)

- Para cada contrato `active`, gerar uma fatura por semana com `weekNumber` sequencial e `dueDate` no dia da semana configurado no contrato (padrão sábado). Unicidade por `(contract_id, week_number)` impede duplicidade.
- **Composição:** `weekly_rent_cents` do snapshot + excedente de quilometragem confirmado (V-16) + ajustes aprovados. Caução é cobrada em trilha própria e comunicada na mesma mensagem.
- **Linha do tempo:** quinta 09:00 lembrete (`billing.thursday-reminder`); sábado 08:00 geração e cobrança (`billing.saturday-charge`); sábado 10:00 apuração de fidelidade.
- **Baixa:** manual pelo financeiro (valor, data, método, observação) ou por conciliação de PIX confirmada; sempre com auditoria. Isenção/cancelamento exige motivo e papel autorizado. Baixa parcial segue V-13.
- **Atraso:** fatura `pending` com `dueDate` vencida passa a `overdue`; a semana correspondente é `late` na fidelidade. Feriado segue V-03.
- **Recorrência segura:** reexecutar o job na mesma competência não cria nova fatura nem novo envio.

### 4.5 Caução (`security-deposit`)

- Gera exatamente 9 parcelas de R$ 150,00 por contrato, numeradas de 1 a 9, com vencimentos semanais alinhados ao fechamento (V-06).
- Status: `pending`, `paid`, `overdue`, `waived`, `cancelled` (reaproveita `invoice_status`). Baixa e quitação registram data e auditoria; `paidAt` alimenta o saldo devedor (soma de `pending` + `overdue`).
- Quitação ocorre quando as 9 parcelas estão `paid` ou `waived`; devolução e eventuais retenções ao final do contrato são registradas pelo gestor com motivo e evidências (V-06).
- Parcela vencida e não paga é exibida no aviso de pendências do sábado e considerada no critério de “em dia” (V-02).

### 4.6 Pagamentos e PIX (`payments`)

- Um pagamento referencia um contrato e, opcionalmente, uma fatura semanal ou uma parcela de caução; pode ter comprovante (`documents.kind = pix_receipt`).
- Comprovante gera sugestão de valor, data e vínculo; a baixa só ocorre com confirmação humana (`pending_review → confirmed`), registrando `confirmed_by_user_id` e `confirmed_at`. Rejeição exige motivo e notifica o motorista.
- Duplicidade é detectada por hash do documento e por identificador de transação extraído quando existir; um mesmo comprovante confirmado não quita duas obrigações.
- O valor confirmado deve ser compatível com a obrigação; divergências ficam na fila de conciliação para decisão humana.

### 4.7 Documentos e OCR (`documents`)

- Ciclo de vida: `uploaded → processing → processed → needs_review → approved | rejected`. O binário original nunca é apagado; correções humanas ficam registradas em `metadata` e em auditoria.
- OCR de painel extrai quilometragem e bateria (0 a 100) com percentual de confiança; OCR de comprovante extrai valor, data, pagador e identificador. O limiar de confiança é configurável e calibrado com imagens reais na Semana 5.
- Falha de OCR não descarta o documento: vai para `needs_review` ou é reprocessado por `documents.ocr-retry` (a cada 15 minutos) até o limite de tentativas.
- `sha256` e tamanho permitem detectar imagens repetidas; `storage_key` é único e as URLs de acesso são assinadas e temporárias.

### 4.8 Quilometragem (`mileage`)

- A leitura (`mileage_readings`) pertence a um contrato, referencia a foto (`photo_document_id` único) e registra `odometerKm`, `batteryPercent`, `capturedAt`, confiança e `weeklyInvoiceId` quando aplicável.
- Leitura confirmada nunca pode ser menor que a última confirmada do contrato ou do veículo; divergência vai para revisão, nunca é descartada em silêncio.
- Excedente: `excessKm = max(0, kmDoPeríodo − franquia)` e `excessAmountCents = excessKm × excessMileageCentsPerKm` (R$ 0,88/km na proposta), conforme a periodicidade validada (V-01). O cálculo vive em `@konze/core`, em centavos inteiros.
- Leitura `pending_review` não gera cobrança; somente leitura confirmada impacta fatura e odômetro do veículo.
- Foto solicitada no sábado (`mileage.saturday-request`, 09:00) e cobrável conforme V-16; o histórico permite recálculo e auditoria.

### 4.9 Fidelidade (`loyalty`)

- `loyalty_weeks` tem uma linha por contrato e semana (`on_time`, `late`, `exempt`). A apuração roda no sábado (`loyalty.weekly-score`, 10:00) sobre as faturas da semana.
- Critério de “em dia” conforme V-02; feriado conforme V-03; atraso zera a sequência e um novo ciclo recomeça na semana seguinte paga em dia (hipótese, validar junto com V-02). Semana `exempt` não interrompe a sequência.
- Ao completar 25 semanas `on_time` consecutivas, a semana 26 é grátis: `weekly_invoices.is_free_week = true`, `amount_cents = 0`, status `waived`, sem cobrança. Depois dela, o ciclo recomeça (hipótese).
- O placar enviado ao motorista informa semanas em dia, semanas restantes e status; o gestor acompanha por contrato no painel.

### 4.10 Atendimento e FAQ (`assistant`)

- A base de conhecimento (`knowledge_articles`, migração planejada) é versionada e aprovada; cada resposta cita o artigo e a versão usados.
- O assistente responde dúvidas do contrato, regras de cobrança, recarga segura e procedimentos; não cria regras, não promete isenções nem calcula valores fora do sistema.
- Baixa confiança, pedido explícito ou assunto não coberto transfere para atendente humano (`handoff`) com resumo da conversa; enquanto houver atendente designado, o bot não responde.
- Conteúdo recebido do usuário é tratado como dado, nunca como instrução (proteção contra prompt injection); dados pessoais desnecessários não são enviados ao provedor de IA.
- Toda interação fica registrada em `messages`; perguntas não respondidas alimentam a fila de melhoria da base.

### 4.11 Carregador (`charger`)

- Eventos `delivered` e `returned` por contrato, com foto (`documents.kind = charger_photo`), checklist (`checklist_ok`), observações e responsável.
- A entrega registra o checklist de segurança e orienta o uso; a devolução compara o estado e sinaliza avaria ou falta.
- Aviso de risco de reposição de R$ 1.500,00 ao gestor; qualquer cobrança exige decisão humana com evidências (V-04). A orientação 24h usa o FAQ de recarga segura.

### 4.12 Sinistros (`claims`)

- Gatilhos de urgência no atendimento (palavras como “sinistro”, “acidente”, “bati”, “colisão”) disparam resposta imediata com **0800 222 8000** e **matrícula 1641362**, sem esperar revisão humana.
- O caso vira `claims` (`open`), solicita localização e fotos e alerta o gestor; cada evidência é vinculada ao caso.
- Fluxo: `open → awaiting_driver_info → sent_to_insurer → closed`. `protocol_number` é registrado quando disponível; o alerta ao gestor tem meta de 2 minutos e a resposta ao motorista, 1 minuto.
- O sistema não substitui a seguradora: não decide cobertura nem promete atendimento; registra e encaminha (V-05).

### 4.13 Multas (`fines`)

- Multa pertence a um veículo; contrato e motorista são vinculados quando identificáveis. `external_id` único evita importação duplicada.
- Status: `open → notified → paid | appealed → closed`. Notificação ao responsável via outbox; sem cobrança automática na fatura (V-14).
- Importação por CSV/lote com relatório de erros; histórico preservado.

### 4.14 Revisões (`maintenance`)

- `maintenance_alerts` define `trigger_odometer_km` por veículo; o job `maintenance.check-alerts` (diário, 08:00) compara com a última leitura confirmada e dispara alerta ao gestor (até a oficina, se houver grupo ou contato cadastrado).
- Status: `scheduled → notified → done | cancelled`; conclusão registra data e observações; nova revisão pode ser agendada após a conclusão.
- Gatilho configurável conforme V-15; quilometragem base vem de `vehicles.current_odometer_km`.

### 4.15 Grupos operacionais (`groups`)

- Objetivo: gerenciar grupos de oficinas e pátio e enviar mensagens operacionais segmentadas (Opção 2+).
- Depende do spike KZ-901 sobre a API oficial (V-09). Se não houver suporte a grupos, entregar cadastro de grupos com lista de participantes e envio individual equivalente, com aceite do gestor.
- Participantes só recebem mensagens com consentimento registrado; saída de participante é registrada; o número oficial não pode ser usado em grupos fora da política da Meta.

### 4.16 Painel, relatórios e resumo gerencial (`reports`, `dashboard`)

- **Painel (Opção 3):** visão de todos os veículos, contratos, faturas de sábado, caução, inadimplência, leituras em revisão, sinistros, multas e revisões.
- **Lucro por placa:** receitas recebidas por veículo (aluguel, excedentes, outros lançamentos) menos custos lançados no período (`vehicle_costs`, migração planejada); critério de custos conforme V-11. Sem custos lançados, o relatório mostra receita e sinaliza “lucro incompleto”.
- **Relatórios:** filtros por período, veículo, motorista, contrato e status; exportação CSV/PDF; valores em reais com duas casas.
- **Resumo gerencial:** `reports.weekly-summary` (sábado, 18:00) consolida frota ativa, recebimentos, pendências, atrasos, leituras em revisão, sinistros, multas e revisões; destinatários e abrangência por plano conforme V-08.

## 5. Planos e feature gating

- Implementação em `packages/core/src/domain/plans.ts`: `PLAN_CATALOG`, `planIncludesCapability` e `isVehicleCountWithinPlan`.
- A API deve consultar a capacidade antes de expor rotas, jobs e mensagens; o painel apenas esconde o que o plano não libera.
- A matriz completa de capacidades por opção está em `docs/02-roadmap.md` (seção 5). Carregador e resumo gerencial só entram no catálogo depois de V-07 e V-08.

## 6. Status do scaffold (atualizado em 24/12/2026)

| Item                                         | Situação                                                                                                                                                                                                      |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Regras da proposta em `@konze/core`          | Defaults implantados e testados (`money`, `plans`, `contract-rules`)                                                                                                                                          |
| Schema das 18 tabelas e migração `0000_init` | Prontos em `packages/database` e **aplicados** em Postgres 17 no Docker (`npm run infra:up` + `npm run db:migrate`); seed e restore pendentes (KZ-103)                                                        |
| API com healthcheck                          | `GET /api/v1/health` funcional e testado; `GET /api/v1/ai/status`, `POST /api/v1/ai/assistant/answer`, `GET /api/v1/whatsapp/status` e `POST /api/v1/whatsapp/session/connect` (a proteger com auth — KZ-201) |
| Serviço Python (`services/ai`)               | FastAPI com OCR assistido de painel e PIX por texto e FAQ lexical rastreável com fonte e handoff; 20 testes verdes (ADR 0004)                                                                                 |
| WhatsApp                                     | Porta `WhatsAppProvider` com Cloud API oficial (padrão, envio de texto) e WPPConnect experimental (sessão por QR; ADR 0003)                                                                                   |
| Painel navegável e app mobile                | Visão geral com status ao vivo do ecossistema + 15 rotas de módulos; app mobile `/app` em 5 abas (PWA) com dados fictícios; build demo no GitHub Pages                                                        |
| Catálogo de jobs                             | 8 jobs planejados em `apps/worker/src/jobs/catalog.ts`; sem fila até a Fase 2                                                                                                                                 |
| Módulos de negócio e painel real             | A implementar conforme `docs/05-backlog-essencial.md`, `docs/06-backlog-frota-e-web.md` e `docs/09-plano-de-implementacao.md`                                                                                 |
| Migrações planejadas                         | `sessions`, `knowledge_articles`, `vehicle_costs`, `weekly_invoice_items`, `whatsapp_groups` (conforme decisão)                                                                                               |
