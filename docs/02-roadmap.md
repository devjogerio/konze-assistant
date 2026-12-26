# Roadmap — 8 semanas até o go-live

> **Versão:** 1.0 · **Data:** 24/12/2026 · **Base:** Plano de Ação (`docs/01-plano-de-acao.md`)
> **Legenda:** Fase 0 = Fundação · Fase 1 = Regras & WhatsApp · Fase 2 = Automação · Fase 3 = Operação & Painel · Fase 4 = Go-live

## 1. Como ler este roadmap

O cronograma foi desenhado para um time enxuto (ver premissas em `docs/01-plano-de-acao.md`) e para entregar valor em ordem de risco: primeiro o que destrava a operação (acesso, contratos e WhatsApp), depois o que automatiza o dinheiro (fechamento, caução, OCR, PIX, fidelidade) e por último o que amplia a gestão (sinistros, carregador, multas, grupos, painel e relatórios).

Três regras guiam a execução:

1. **Sábado é sagrado.** Nenhum deploy relevante entre sexta 18h e sábado 18h a partir da Semana 4; ensaios de fechamento acontecem nas Semanas 4, 6 e 7.
2. **Integrações externas começam cedo.** Meta, S3 e provedor de OCR/IA são iniciados na Semana 0–1 porque seus prazos de aprovação não dependem do time.
3. **Regra ambígua não bloqueia código.** Toda pendência `[V]` tem hipótese padrão configurável por contrato e teste; quando o gestor decidir, muda-se o default, não a estrutura.

**Correspondência com a proposta comercial:** a Etapa 1 da proposta (Semanas 1–2: cadastro do contrato, veículo piloto e conexão do WhatsApp) equivale à Fase 1 deste roadmap; a Etapa 2 (Semanas 3–6: cobranças de sábado, leitura de fotos do painel e comprovantes, painel web na Opção 3) distribui-se entre as Fases 2 e 3; a Etapa 3 (Semanas 7–8: validação nos fechamentos reais de sábado, ajustes finos e entrega final) concentra-se na Fase 4, com o hipercuidado de 30 dias como extensão natural do go-live.

## 2. Visão geral das fases

| Fase   | Janela            | Tema               | Entregas-chave                                                                             | Gate |
| ------ | ----------------- | ------------------ | ------------------------------------------------------------------------------------------ | ---- |
| Fase 0 | Semana 0          | Fundação           | Regras validadas, CI, banco, ambientes, acessos Meta/S3/IA, backlog priorizado             | G0   |
| Fase 1 | Semanas 1–2       | Regras & WhatsApp  | Auth/RBAC, cadastros, contratos com snapshot, WhatsApp oficial, webhook e mídia, outbox    | G1   |
| Fase 2 | Semanas 3–6       | Automação          | Fechamento semanal, caução, OCR de painel, PIX, fidelidade, atendimento com guardrails     | G2   |
| Fase 3 | Semanas 5–7       | Operação & Painel  | Sinistros, carregador, multas, revisões, grupos, painel web, relatórios e resumo gerencial | G3   |
| Fase 4 | Semanas 7–8 + 30d | Go-live e operação | UAT, treinamento, hardening, LGPD, observabilidade, cutover e hipercuidado                 | G3   |

## 3. Cronograma semana a semana

### Semana 0 — Fundação (Fase 0)

- **Foco:** mobilização, decisões de negócio, infraestrutura e qualidade.
- **Entregas:** A00–A04 concluídas; `npm run check` verde em CI; Postgres/Redis em homologação com migração inicial e restore testado; contas Meta Business, bucket S3 e provedor de OCR/IA provisionados; respostas ou hipóteses para todas as pendências `[V]`; quadro de backlog priorizado.
- **Saída:** gate **G0** aprovado pelo PO e pelo Tech Lead.

### Semana 1 — Acesso, cadastros e WhatsApp conectado (Fase 1)

- **Foco:** A05, A06, início de A08 e A09.
- **Entregas:** login, sessão e RBAC funcionando; CRUD de veículos, motoristas e contratos com snapshot e limite por plano; integração de envio do WhatsApp em sandbox; templates submetidos à Meta; webhook verificado respondendo ao desafio.
- **Saída:** gestor cadastra de 3 a 5 contratos reais em homologação e recebe uma mensagem de teste no número da allowlist.

### Semana 2 — Webhook, mídia e outbox (Fase 1)

- **Foco:** A07, conclusão de A08 e A09.
- **Entregas:** webhook idempotente persistindo conversas e mensagens; mídia baixada da Graph API e armazenada em bucket privado com URL assinada; outbox com retry, DLQ e reprocessamento; status de entrega das mensagens; piloto de 3–5 contratos em homologação.
- **Saída:** gate **G1** — mensagens de texto e imagem chegam, são processadas uma única vez e rastreadas ponta a ponta.

### Semana 3 — Cobrança semanal (Fase 2)

- **Foco:** A10 e início de A11.
- **Entregas:** geração idempotente de faturas por contrato/semana; job de lembrete na quinta (09:00) e de cobrança no sábado (08:00), em `America/Sao_Paulo`; aviso de pendências; baixa manual com motivo e auditoria; tela de fechamento semanal.
- **Saída:** simulação de fechamento com 10 contratos gera e envia as 10 faturas sem duplicidade ao reexecutar.

### Semana 4 — Caução e 1º ensaio de sábado (Fase 2)

- **Foco:** A11, início de A12 e A14; **1º ensaio de fechamento**.
- **Entregas:** cronograma de 9 parcelas de R$ 150,00, baixa, saldo devedor e quitação; pedido de foto do painel junto à cobrança; primeiro ensaio completo de sábado em homologação com dados fictícios.
- **Saída:** relatório do ensaio com falhas classificadas e corrigidas; nenhuma cobrança duplicada.

### Semana 5 — OCR de painel, PIX e fidelidade (Fase 2)

- **Foco:** A12, A13, A14, início de A15 e A19.
- **Entregas:** OCR de quilometragem e bateria com fila de revisão humana; cálculo de excedente (R$ 0,88/km) conforme regra validada; recebimento de comprovante PIX com extração de dados e sugestão de vínculo; apuração semanal on-time e placar enviado ao motorista; primeiras telas do painel.
- **Saída:** uma foto real de painel e um comprovante PIX real (sanitizado) percorrem o fluxo completo em homologação.

### Semana 6 — Fechamento completo e atendimento com guardrails (Fase 2)

- **Foco:** conclusão de A13 e A14; A15; spike `KZ-901`; início de A16 e A17; **2º ensaio de sábado**.
- **Entregas:** conciliação de PIX com confirmação humana; 26ª semana grátis liberada após 25 semanas em dia; atendimento FAQ com fonte, fallback e handoff; decisão sobre grupos registrada; segundo ensaio de sábado com fatura + foto do painel + PIX + fidelidade.
- **Saída:** gate **G2** — fluxo financeiro completo aprovado em homologação, com taxa de revisão de OCR medida.

### Semana 7 — Operação ampliada, painel e relatórios (Fase 3)

- **Foco:** A16, A17, A18, A19, A20; início de A21; **3º ensaio de sábado**.
- **Entregas:** carregador (checklist e eventual reposição de R$ 1.500,00 com aprovação), sinistros (0800 222 8000 / matrícula 1641362, GPS, fotos e alerta), multas, revisões por km, grupos conforme decisão do spike; painel funcional; relatórios, lucro por placa e resumo gerencial no WhatsApp; início do UAT com gestor e financeiro.
- **Saída:** UAT com cenários críticos executados e pendências priorizadas; visão pré-G3.

### Semana 8 — UAT, hardening e go-live (Fase 4)

- **Foco:** A21–A24.
- **Entregas:** correções do UAT; hardening de segurança e checklist LGPD; observabilidade, alertas, runbook e plantão de sábado; treinamento gravado e guias; cutover com carga inicial validada; ativação do piloto real.
- **Saída:** gate **G3** — go-live autorizado pelo PO; primeiro sábado real acompanhado.

## 4. Gates de aprovação

| Gate | Momento      | Pergunta de aprovação                                               | Evidência mínima                                                                                   |
| ---- | ------------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| G0   | Fim Semana 0 | A fundação está pronta e as regras estão decididas?                 | CI verde; banco migrado; ata de regras; acessos criados; backlog priorizado                        |
| G1   | Fim Semana 2 | Conectamos o WhatsApp com segurança e conseguimos operar contratos? | Envio e recebimento idempotentes em homologação; 3–5 contratos cadastrados; RBAC testado           |
| G2   | Fim Semana 6 | O ciclo financeiro semanal roda sozinho em homologação?             | Ensaio de sábado completo; faturas sem duplicidade; OCR com revisão; PIX conciliado; fidelidade    |
| G3   | Fim Semana 8 | Temos segurança, operação e aceite para atender motoristas reais?   | UAT assinado; hardening e LGPD concluídos; alertas e runbook ativos; treinamento e cutover prontos |

Regras dos gates: o gate é aprovado em reunião de 30 minutos com PO, Tech Lead e QA; qualquer critério não atendido vira ação com responsável e prazo e pode ser aceito como risco residual explícito pelo PO, exceto itens de segurança e LGPD.

## 5. Escopo por opção

As capacidades por plano já estão modeladas em `packages/core/src/domain/plans.ts` (`PLAN_CATALOG` e `PLAN_CAPABILITIES`).

| Capacidade                              | Chave técnica                    | Essencial | Frota Completa | Completa + Gestão Web |
| --------------------------------------- | -------------------------------- | :-------: | :------------: | :-------------------: |
| Limite de veículos                      | `vehicleLimit`                   |    10     |       30       |          50           |
| Fechamento semanal automático           | `weekly_billing`                 |     ✓     |       ✓        |           ✓           |
| Caução em 9 parcelas                    | `security_deposit`               |     ✓     |       ✓        |           ✓           |
| Quilometragem por foto do painel        | `panel_photo_mileage`            |     ✓     |       ✓        |           ✓           |
| 26ª semana grátis                       | `loyalty_26th_week`              |     ✓     |       ✓        |           ✓           |
| FAQ do contrato                         | `contract_faq`                   |     ✓     |       ✓        |           ✓           |
| Gestão de grupos                        | `group_management`               |     —     |       ✓        |           ✓           |
| OCR de comprovante PIX                  | `pix_receipt_ocr`                |     —     |       ✓        |           ✓           |
| Protocolo de sinistro Universo          | `claim_protocol_universo`        |     —     |       ✓        |           ✓           |
| Controle de multas                      | `fines_control`                  |     —     |       ✓        |           ✓           |
| Alertas de revisão por km               | `maintenance_alerts`             |     —     |       ✓        |           ✓           |
| Painel web                              | `web_panel`                      |     —     |       —        |           ✓           |
| Relatórios e lucro por placa            | `reports_and_profit_per_vehicle` |     —     |       —        |           ✓           |
| WhatsApp Business oficial               | `official_whatsapp_business`     |     —     |       —        |           ✓           |
| Veículo extra (acima do limite)         | `extraVehicleMonthlyCents`       | R$ 18/mês |   R$ 18/mês    |       R$ 18/mês       |
| Carregador 220V (reposição R$ 1.500,00) | — (em validação `[V]`)           |   `[V]`   |     `[V]`      |         `[V]`         |
| Resumo gerencial no WhatsApp            | — (em validação `[V]`)           |   `[V]`   |     `[V]`      |         `[V]`         |

Notas de escopo:

- **WhatsApp nos planos:** a operação de mensagens com o motorista existe em todos os planos; a conta oficial (Cloud API) está associada à Opção 3. O canal das Opções 1 e 2 será confirmado na Semana 0 (`[V]`); o código isola o provedor em `apps/api/src/integrations/whatsapp`.
- **Carregador e resumo gerencial:** a proposta cita ambos, mas não deixa claro em quais opções estão incluídos; permanecem fora do `PLAN_CATALOG` até decisão do gestor.
- **Atendimento com IA:** o FAQ faz parte do núcleo; o uso de modelo generativo fica condicionado à confirmação comercial e ao teto de custo acordado na Semana 0.

### 5.1 Ativação, upgrade e veículos extras

1. **Ativação:** o plano é registrado com data de vigência; `planIncludesCapability` libera telas, jobs e mensagens; o limite de veículos ativos é validado no cadastro e na importação.
2. **Upgrade:** conforme a proposta, quem inicia pela Opção 1 ou 2 e migra para a Opção 3 paga apenas a diferença do valor de implantação. No sistema, registra-se o novo plano com vigência e motivo; o histórico e os dados são preservados; a ação gera `audit_logs`.
3. **Veículos extras:** R$ 18,00/mês por veículo acima do limite do plano (10, 30 ou 50). É uma cobrança comercial da Konze, não uma fatura semanal do motorista; o sistema apenas controla o limite e sinaliza o excedente no painel.
4. **Downgrade:** só é permitido se a frota ativa couber no novo limite; caso contrário, o gestor precisa inativar ou devolver veículos antes.

## 6. Dependências e caminho crítico

| Dependência                                        | Precisa estar pronta até | Impacto se atrasar                              | Contorno                                          |
| -------------------------------------------------- | ------------------------ | ----------------------------------------------- | ------------------------------------------------- |
| Respostas às regras `[V]` (workshop A01)           | Semana 0                 | Regras financeiras com hipótese não validada    | Hipótese configurável por contrato; ajuste depois |
| Conta Meta Business, número e templates            | Semana 1–2               | Envio oficial bloqueado                         | Número de teste e allowlist; janela de 24h        |
| Bucket S3 e provedor de OCR/IA                     | Semana 2                 | Sem mídia versionada, sem OCR de painel e PIX   | Adaptador fake; armazenamento local só em dev     |
| Planilha de veículos, motoristas e contratos       | Semana 1                 | Carga inicial atrasada                          | Cadastro manual no piloto                         |
| Disponibilidade do gestor e do financeiro para UAT | Semana 7                 | Go-live sem aceite formal                       | Sessões agendadas desde a Semana 0                |
| Número oficial e opt-in dos motoristas             | Antes do go-live         | Mensagens não entregues ou bloqueadas pela Meta | Confirmação prévia na carga inicial               |

**Caminho crítico:** A08/A09 (WhatsApp) → A10 (cobrança) → A12/A13 (OCR) → A14 (fidelidade) → A21 (UAT) → A24 (go-live).

## 7. Estratégia de escopo (MoSCoW)

- **Must (não negocia):** auth/RBAC, cadastros e contratos, WhatsApp, fechamento semanal, caução, OCR de painel, PIX, fidelidade, auditoria e backup.
- **Should (entra nas Semanas 5–7):** sinistro, carregador, multas, revisões, painel web, relatórios e lucro por placa, resumo gerencial.
- **Could (se houver folga):** grupos operacionais, IA generativa além do FAQ, automação de cobrança por outros meios, otimizações de UX.
- **Won't (fora desta fase):** aplicativo nativo, conciliação bancária automática (Open Finance), integração contábil/ERP, portal do motorista, operação multiempresa.

Se houver atraso, o corte segue a ordem inversa de prioridade — primeiro itens _Could_, depois _Should_ de menor impacto —, nunca os itens _Must_ nem os controles de segurança.

## 8. Pós-go-live (30, 60 e 90 dias)

| Janela     | Foco                                                                                                              | Saída                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Dias 1–15  | Hipercuidado diário; dois primeiros sábados com plantão em tempo real; correções rápidas                          | Relatório diário de incidentes e ajustes               |
| Dias 16–30 | Sábados 3 e 4 assistidos; ajuste de horários e templates; treinamento de reforço; medição de KPIs                 | Relatório de encerramento da operação assistida        |
| Dias 31–60 | Backlog de melhorias priorizado com o gestor; otimização de custo de IA e mensagens; revisão de regras e defaults | Backlog pós-go-live aprovado e próximo ciclo planejado |
| Dias 61–90 | Evoluções priorizadas (ex.: relatórios adicionais, automações de cobrança, grupos se suportado pela Meta)         | Roadmap do trimestre seguinte                          |

## 9. KPIs de sucesso

| Indicador                                                     | Meta                                   | Fonte de medição                                   |
| ------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------- |
| Fechamentos semanais gerados pelo sistema sem ajuste manual   | ≥ 95% até 30 dias após o go-live       | `weekly_invoices` vs. lançamentos manuais          |
| Cobranças com status de entrega registrado                    | ≥ 98%                                  | `notification_outbox` e mensagens                  |
| Atraso entre o horário programado e o aviso no WhatsApp       | ≤ 5 minutos                            | `scheduled_for` vs. `sent_at`                      |
| Leituras de painel aprovadas sem revisão humana               | ≥ 85% (medir e melhorar continuamente) | `mileage_readings.status`                          |
| Comprovantes PIX com vínculo sugerido corretamente            | ≥ 90%                                  | `payments` conciliados vs. corrigidos              |
| Divergências financeiras por fechamento                       | 0 em auditoria amostral                | Conferência diária no hipercuidado                 |
| Tempo de resposta ao motorista em sinistro                    | ≤ 1 minuto; alerta ao gestor ≤ 2 min   | Timestamps de `claims` e outbox                    |
| Faturas grátis concedidas corretamente na 26ª semana          | 100% dos elegíveis                     | `weekly_invoices.is_free_week` vs. `loyalty_weeks` |
| Disponibilidade da API no sábado (06h–18h)                    | ≥ 99,9%                                | Monitoração e logs de acesso                       |
| Redução de atrasos e inadimplência em relação à linha de base | Definir com o gestor na Semana 0       | Relatórios financeiros do sistema                  |

Os KPIs de negócio (adimplência, atraso) dependem de linha de base levantada na Semana 0 com os dados atuais da Konze; o sistema fornecerá os relatórios para comparação antes e depois.

## 10. Rituais de acompanhamento do cronograma

- **Segunda:** replanejamento da semana e atualização do quadro; revisão do caminho crítico.
- **Sexta:** demo em homologação para o PO e registro de aceite ou ajustes.
- **Semanal:** relatório de progresso com percentual de conclusão por épico, riscos e decisões pendentes.
- **A cada gate:** reunião formal de aprovação com evidências; registro em ata.
- **Imprevisto:** qualquer risco que ameace um gate é comunicado ao PO em até 24 horas, com opções de contorno e impacto.
