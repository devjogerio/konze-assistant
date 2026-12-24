# Plano de Ação — Assistente Inteligente Konze

> **Versão:** 1.0 · **Data:** 24/12/2026
> **Fonte:** Proposta Comercial de 22/12/2026 (Opções 1, 2 e 3) e Fase 0 já entregue.
> **Prazo-alvo:** 8 semanas até o go-live, seguidas de 30 dias de operação assistida.

## 1. Objetivo e resultado esperado

Implantar o Assistente Inteligente Konze para automatizar, pelo WhatsApp e por um painel web, a rotina de locação de veículos: fechamento semanal de sábado (R$ 1.150,00), caução em 9 parcelas de R$ 150,00, quilometragem por foto do painel (franquia de 1.800 km e R$ 0,88/km excedente), comprovação de PIX, fidelidade de 26ª semana grátis, carregador 220V, sinistros, multas, revisões e relatórios gerenciais.

Resultado esperado ao final da Semana 8:

- fechamento semanal gerado e cobrado automaticamente, com lembrete na quinta-feira, cobrança no sábado e baixa por PIX validada por humano;
- motorista atendido pelo WhatsApp com histórico versionado de mensagens, mídias e documentos;
- gestor com painel web, trilha de auditoria e resumo gerencial semanal;
- regras financeiras da proposta aplicadas por contrato, com valores rastreáveis e auditáveis.

## 2. Premissas e limites

| #   | Premissa                                                                                        | Se mudar                                                                        |
| --- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| P1  | Time enxuto: 1 tech lead, 1 dev fullstack, QA parcial e PO/gestor da Konze disponível 4h/semana | Replanejar escopo das Fases 2–3 ou estender o prazo                             |
| P2  | Alvo arquitetural é a Opção 3 (Completa + Gestão Web); recursos são liberados por plano         | Nada muda no código: `capabilities` por plano já modelam o feature gating       |
| P3  | WhatsApp oficial (Cloud API) na Opção 3; nas demais, canal a confirmar com o gestor             | Se a Opção 1/2 exigir outro canal, isolar em `integrations/whatsapp`            |
| P4  | Regras marcadas como “a validar” em `docs/04-modulos-e-regras.md` recebem hipótese documentada  | Hipótese vira configurável por contrato; nunca fica fixa no código sem registro |
| P5  | Um único repositório, deploy em nuvem (API + worker + SPA + Postgres + Redis + bucket S3)       | Ambientes e custos revisados na Semana 0                                        |
| P6  | Volume inicial de até 50 veículos, com pico de mensagens no sábado                              | Arquitetura suporta folga; revisar filas e índices ao passar de ~500 contratos  |

## 3. Visão das fases

| Fase   | Janela           | Foco                                       | Ações   | Gate   |
| ------ | ---------------- | ------------------------------------------ | ------- | ------ |
| Fase 0 | Semana 0         | Mobilização, regras, ambientes, CI, banco  | A00–A04 | G0     |
| Fase 1 | Semanas 1–2      | Acesso, cadastros, contrato e WhatsApp     | A05–A09 | G1     |
| Fase 2 | Semanas 3–6      | Cobrança, caução, OCR, PIX, fidelidade, IA | A10–A15 | G2     |
| Fase 3 | Semanas 5–7      | Sinistros, carregador, multas, grupos, web | A16–A20 | pré-G3 |
| Fase 4 | Semanas 7–8 +30d | UAT, hardening, go-live, hipercuidado      | A21–A24 | G3     |

As Fases 1 a 4 correspondem às Etapas 1 a 3 da proposta comercial: Etapa 1 (Semanas 1–2: cadastro do contrato, veículo piloto e conexão do WhatsApp), Etapa 2 (Semanas 3–6: cobranças de sábado, leitura de fotos do painel e comprovantes, painel web na Opção 3) e Etapa 3 (Semanas 7–8: validação nos fechamentos reais de sábado, ajustes finos e entrega final). As Fases 2 e 3 se sobrepõem de propósito: o painel web e os módulos ampliados evoluem em paralelo à automação financeira, desde que a ordem de dependências do roadmap seja respeitada.

## 4. Ações detalhadas

### A00 · Mobilização e governança

**O quê:** kickoff com o gestor; confirmar opção contratada, escopo e limites; nomear PO e ponto focal de TI/WhatsApp; abrir canais de comunicação e quadro de backlog com os IDs `KZ-xxx`.
**Entregável:** termo de abertura com escopo, cronograma, papéis e rituais; quadro de backlog publicado.
**Aceite:** opção contratada e PO confirmados por escrito; rituais na agenda; todos com acesso ao repositório e ao quadro.
**Responsável/prazo:** Tech Lead + PO · Semana 0 · —.

### A01 · Validação das regras do contrato

**O quê:** workshop de 2h com o gestor para responder as pendências `[V]` de `docs/04-modulos-e-regras.md` (periodicidade da franquia, critério de “em dia”, feriados, carregador, sinistro, caução, grupos, escopo do resumo gerencial). Onde a resposta não vier na hora, registrar hipótese de trabalho com prazo.
**Entregável:** ata de decisões; tabela de regras atualizada; `RULES_PENDING_VALIDATION` revisada em `packages/core`; testes das regras fechadas.
**Aceite:** 100% das pendências com resposta aprovada ou hipótese datada e responsável; nenhuma pendência sem impacto mapeado no backlog.
**Responsável/prazo:** PO + Tech Lead · Semana 0 · transversal.

### A02 · Ambientes, acessos e segredos

**O quê:** definir dev, homologação e produção; criar conta Meta Business/WhatsApp (número oficial e número de teste), bucket S3 privado, provedor de OCR/IA e cofre de segredos; aplicar mínimo privilégio.
**Entregável:** três ambientes documentados (`.env.example` completo); cofre configurado; checklist de acessos; API, worker e web respondendo em homologação.
**Aceite:** healthcheck verde em homologação; nenhum segredo em git; credenciais de teste restritas a números na allowlist.
**Responsável/prazo:** Tech Lead · Semana 0 · `KZ-102`.

### A03 · CI e qualidade contínua

**O quê:** pipeline em todo push/PR com `npm ci`, `lint`, `typecheck`, `test`, `build` e `npm audit --omit=dev`; proteção de branch; commits convencionais; template de PR; atualização automatizada de dependências.
**Entregável:** workflow verde na branch principal; regras de proteção ativas; badge de status no README.
**Aceite:** PR com erro de lint ou teste fica bloqueado; `npm run check` reproduz o pipeline localmente.
**Responsável/prazo:** Dev · Semana 0 · `KZ-101`.

### A04 · Banco de dados e migrações

**O quê:** subir Postgres 17 e Redis 7 (`npm run infra:up`); aplicar `0000_init.sql`; criar seed de desenvolvimento (usuários fake, 3 veículos, 3 motoristas, contratos de exemplo); definir política de migração (gerar, revisar SQL, aplicar; expand/contract em produção) e backup automático em homologação/produção.
**Entregável:** migração aplicada em dev e homologação; script de seed; runbook de backup e restore.
**Aceite:** `npm run db:migrate` roda em base limpa e é reexecutável sem efeito colateral; restore testado e cronometrado.
**Responsável/prazo:** Dev · Semana 0 · `KZ-103`.

### A05 · Autenticação e RBAC

**O quê:** login por e-mail e senha com hash forte (argon2id), sessão em cookie `httpOnly`/`Secure`/`SameSite`, expiração configurável, rate limit e bloqueio progressivo; papéis `admin`, `manager`, `operator`, `finance`; autorização por rota e por ação; MFA (TOTP) para administradores como recomendação.
**Entregável:** módulos `auth` e `users`, telas de login e de usuários, middleware de autorização, registro em `audit_logs`.
**Aceite:** testes cobrem acesso permitido e negado por papel; ações sensíveis geram auditoria; sessão expira e pode ser revogada.
**Responsável/prazo:** Dev · Semana 1 · `KZ-201`, `KZ-202`.

### A06 · Cadastros e contratos

**O quê:** CRUD de veículos, motoristas e contratos; snapshot das regras no contrato; status e vigência; vínculo motorista ↔ veículo; validações (placa, telefone E.164, um contrato ativo por veículo); limite de veículos e `capabilities` do plano; carga inicial via CSV da planilha da Konze.
**Entregável:** módulos `vehicles`, `drivers` e `contracts`; telas de lista, detalhe e edição; importador com relatório de erros.
**Aceite:** alterar os defaults não muda contrato existente; criar contrato acima do limite do plano é bloqueado; toda criação/alteração relevante é auditada.
**Responsável/prazo:** Dev · Semanas 1–2 · `KZ-211`, `KZ-212`, `KZ-213`.

### A07 · Outbox e notificações

**O quê:** despacho transacional pela `notification_outbox` com chave de idempotência; worker BullMQ/Redis (Fase 2) consumindo `notifications.dispatch-outbox`; retentativas com backoff exponencial, DLQ e reprocessamento manual; templates versionados; status `pending → queued → sent | failed | cancelled`.
**Entregável:** módulo `notifications`, job de despacho, tela de acompanhamento e reprocessamento.
**Aceite:** evento duplicado não gera segunda mensagem; falha transitória é recuperada sem intervenção; teste de concorrência com dois workers não duplica envio.
**Responsável/prazo:** Dev · Semanas 2–3 · `KZ-302`.

### A08 · WhatsApp Cloud API oficial

**O quê:** configurar app Meta, WABA, `phone_number_id`, token de sistema de longa duração e verificação do webhook; redigir e submeter templates (lembrete de quinta, cobrança de sábado, pedido de foto do painel, placar de fidelidade, aviso de pendência, sinistro); respeitar janela de atendimento de 24h e política de opt-in da Meta.
**Entregável:** integração de envio em `integrations/whatsapp`, templates aprovados, registro de status de entrega das mensagens.
**Aceite:** envio real para número de teste em homologação; status de entrega registrado; falha de template aparece no painel e alerta o gestor.
**Responsável/prazo:** Dev + Tech Lead · Semana 1 (iniciar cedo pelo prazo de aprovação da Meta) · `KZ-301`, `KZ-302`.

### A09 · Webhook inbound e mídia

**O quê:** endpoint público de webhook com verificação GET e validação de assinatura `X-Hub-Signature-256`; resposta 200 em menos de 5 s e processamento assíncrono; deduplicação por `waMessageId`; persistência de conversa e mensagem; download de mídia pela Graph API, validação de tipo/tamanho, hash SHA-256 e gravação no bucket com chave versionada; roteamento por tipo de conteúdo.
**Entregável:** módulo `whatsapp` (webhook) e `documents` (storage); testes com payloads reais sanitizados.
**Aceite:** replay do mesmo evento não duplica mensagem nem documento; mídia inválida ou grande demais é rejeitada com mensagem ao motorista; URL assinada expira.
**Responsável/prazo:** Dev · Semanas 1–2 · `KZ-303`, `KZ-304`.

### A10 · Cobrança semanal

**O quê:** gerar faturas dos contratos ativos para a semana (número da semana, vencimento no dia configurado no contrato — padrão sábado), com unicidade por contrato e semana; lembrete na quinta (job `billing.thursday-reminder`, 09:00); cobrança no sábado (`billing.saturday-charge`, 08:00) consolidando eventuais excedentes e caução em atraso; aviso de pendências; baixa manual pelo financeiro com motivo; isenção/cancelamento com auditoria; tratamento de feriado conforme decisão do gestor (`[V]`).
**Entregável:** módulo `billing`, jobs de quinta e sábado, telas de fechamento semanal e detalhe da fatura.
**Aceite:** simulação com 10 contratos gera 10 faturas únicas; reexecutar o job não duplica; mensagens saem nos horários previstos com idempotência; baixa reflete no placar de fidelidade.
**Responsável/prazo:** Dev · Semanas 3–4 · `KZ-401`, `KZ-402`, `KZ-403`, `KZ-404`.

### A11 · Caução em 9 parcelas

**O quê:** gerar o cronograma de 9 parcelas de R$ 150,00 na criação do contrato (ou no início acordado — `[V]`), alinhado ao fechamento semanal; baixa por pagamento; saldo devedor; quitação; registro de devolução ao final do contrato conforme regra validada.
**Entregável:** módulo `security-deposit`, tela de caução por contrato e por parcela.
**Aceite:** 9 parcelas únicas por contrato; baixa total e parcial refletem saldo correto; quitação gera registro auditável; nenhuma cobrança após quitação.
**Responsável/prazo:** Dev · Semana 4 · `KZ-411`, `KZ-412`.

### A12 · OCR do painel e quilometragem

**O quê:** solicitar foto do painel no sábado junto à cobrança (`mileage.saturday-request`); receber e validar a imagem; extrair quilometragem e bateria com percentual de confiança; encaminhar para revisão humana quando a confiança for baixa ou houver divergência; confirmar a leitura atualizando o odômetro do veículo sem retroceder; calcular excedente conforme periodicidade validada (`[V]`) e lançar na fatura ou em fatura complementar.
**Entregável:** pipeline de OCR em `documents`, módulo `mileage`, fila de revisão no painel, job `documents.ocr-retry`.
**Aceite:** foto nítida gera leitura pendente/confirmada conforme limiar; baixa confiança cai em revisão; excedente calculado em centavos e auditado; reenvio da mesma foto não duplica leitura.
**Responsável/prazo:** Dev · Semanas 4–5 · `KZ-501`, `KZ-502`, `KZ-503`.

### A13 · PIX e conciliação

**O quê:** receber comprovante (imagem ou PDF), extrair valor, data, pagador e identificador da transação; deduplicar por identificador e hash; sugerir vínculo com fatura ou parcela de caução; confirmar a baixa sempre por humano com trilha de auditoria; rejeitar com motivo e avisar o motorista; permitir conciliação manual sem comprovante.
**Entregável:** módulo `payments`, integração de OCR de comprovante, tela de fila de conciliação.
**Aceite:** comprovante válido sugere vínculo correto; nenhuma baixa ocorre sem confirmação; duplicidade é detectada; divergências aparecem em relatório.
**Responsável/prazo:** Dev · Semanas 5–6 · `KZ-601`, `KZ-602`.

### A14 · Fidelidade e 26ª semana grátis

**O quê:** apurar semanalmente se o contrato ficou “em dia” segundo o critério validado (`[V]`); registrar `loyalty_weeks` (`on_time`, `late`, `exempt`); acompanhar a sequência consecutiva; enviar o placar ao motorista (`loyalty.weekly-score`); ao atingir 25 semanas em dia, marcar a semana 26 como grátis (`is_free_week = true`, valor zero) e comunicar; tratar atraso, pagamento no limite e caução conforme decisão do gestor.
**Entregável:** módulo `loyalty`, job de apuração, tela de acompanhamento e histórico por contrato.
**Aceite:** cenários de teste (25 semanas em dia, atraso isolado, pagamento no limite) reproduzem a regra acordada; fatura grátis é identificada e não cobrada; comunicação enviada.
**Responsável/prazo:** Dev · Semanas 5–6 · `KZ-701`, `KZ-702`.

### A15 · Atendimento e FAQ com guardrails

**O quê:** base de conhecimento versionada (regras do contrato, recarga segura, procedimentos); respostas geradas somente a partir de trechos da base, com citação da fonte; fallback para atendente humano quando a confiança for baixa; handoff com resumo da conversa; proibição de prometer isenções ou valores fora da base; proteção contra prompt injection; limite de custo mensal; avaliação com conjunto de perguntas-gabarito.
**Entregável:** módulo `assistant`, integração de IA, tela da base de conhecimento e da fila de handoff.
**Aceite:** conjunto de 30 perguntas de teste com respostas aderentes e fonte; zero invenção no conjunto de avaliação; handoff funcional em homologação; custo por conversa monitorado.
**Responsável/prazo:** Dev · Semanas 5–6 · `KZ-801`, `KZ-802`.

### A16 · Carregador 220V

**O quê:** confirmar escopo (`[V]`: abrangência por plano, orientação ou acessório físico); publicar FAQ de recarga segura 24h; registrar entrega e devolução com checklist fotográfico; sinalizar avaria ou falta e controlar o risco de reposição de R$ 1.500,00 conforme a regra de devolução validada (`[V]`), com decisão do gestor e evidências.
**Entregável:** módulo `charger`, eventos `delivered`/`returned`, telas de checklist e de decisão do gestor.
**Aceite:** entrega e devolução registradas com foto; nenhuma cobrança de reposição é automática; decisão, evidências e eventual cobrança rastreáveis na auditoria.
**Responsável/prazo:** Dev · Semanas 6–7 · `KZ-811`, `KZ-812`.

### A17 · Sinistros Universo

**O quê:** reconhecer pedido de sinistro por palavra-chave ou comando; responder imediatamente com **0800 222 8000** e **matrícula 1641362**; coletar localização (GPS compartilhado) e fotos; alertar o gestor em minutos; registrar `claims` com status e número de protocolo; acompanhar até o encerramento.
**Entregável:** módulo `claims`, fluxo de urgência no atendimento, alerta ao gestor e tela de sinistros.
**Aceite:** simulação em homologação envia telefone e matrícula corretos, coleta GPS/fotos e alerta o gestor em menos de 2 minutos; registro íntegro e auditável.
**Responsável/prazo:** Dev · Semanas 6–7 · `KZ-821`, `KZ-822`.

### A18 · Oficinas, multas e revisões

**O quê:** (a) spike de viabilidade de grupos na API oficial do WhatsApp, com alternativa documentada caso não seja suportado; (b) cadastro de multas manual/CSV com vínculo a veículo, motorista e contrato, notificação e status; (c) alertas de revisão por quilometragem a partir de leituras confirmadas, com gatilho configurável e histórico (`maintenance.check-alerts`).
**Entregável:** relatório de spike com ADR; módulos `fines` e `maintenance`; grupos conforme decisão; telas correspondentes.
**Aceite:** decisão sobre grupos registrada e aceita pelo gestor; multa registrada notifica o responsável; alerta dispara no km gatilho e é concluível no painel.
**Responsável/prazo:** Dev + Tech Lead · Semanas 6–7 · `KZ-901`, `KZ-911`, `KZ-921`.

### A19 · Painel web

**O quê:** concluir a SPA sobre as 15 rotas já navegáveis: dashboard operacional (frota ativa, faturas em aberto, recebimentos da semana, leituras pendentes, sinistros abertos, alertas); telas por módulo; filtros, busca, paginação e estados vazios/erro; permissões por papel; testes E2E dos fluxos críticos.
**Entregável:** painel funcional em homologação, cobrindo fechamento, revisão de OCR, conciliação, contratos e sinistros.
**Aceite:** fluxos críticos executáveis sem terminal; nenhum erro de console; navegação por teclado e contraste verificados.
**Responsável/prazo:** Dev · Semanas 5–7 · `KZ-1001`, `KZ-1002`.

### A20 · Relatórios, lucro por placa e resumo gerencial

**O quê:** definir com o gestor quais custos compõem o lucro por placa (`[V]`) e criar o lançamento de custos por veículo (nova migração); relatórios de receitas, inadimplência, atrasos e excedentes; exportação CSV/PDF; resumo gerencial semanal no WhatsApp (`reports.weekly-summary`, sábado 18h), com escopo e destinatários validados.
**Entregável:** módulo `reports`, migração de custos, tela de relatórios e job de resumo.
**Aceite:** números conferem com faturas e pagamentos em base de teste; exportação abre corretamente em planilha; resumo chega ao gestor no horário.
**Responsável/prazo:** Dev · Semana 7 · `KZ-1003`, `KZ-1004`.

### A21 · UAT, treinamento e material

**O quê:** roteiro de UAT em homologação com dados sanitizados cobrindo fechamento de sábado, baixa, conciliação, OCR, fidelidade, sinistro e relatórios; sessões com gestor e financeiro; correções priorizadas; treinamento gravado e guias rápidos (gestor e motorista).
**Entregável:** termo de aceite do UAT, guia do gestor, guia do motorista, gravação do treinamento.
**Aceite:** 100% dos cenários críticos aprovados; pendências restantes são cosméticas ou têm contorno; usuários-chave treinados.
**Responsável/prazo:** PO + QA + Dev · Semanas 7–8 · `KZ-1101`.

### A22 · Hardening e LGPD

**O quê:** revisão OWASP Top 10, rate limit, validação de uploads, cabeçalhos de segurança e CSP, revisão de dependências, logs sem dados pessoais, prazos de retenção, contratos com subprocessadores, política de privacidade, fluxo de direitos do titular e offboarding (aviso prévio de 30 dias com exportação de dados).
**Entregável:** relatório de hardening, checklist LGPD assinado, política de retenção e procedimento de exportação/eliminação testado.
**Aceite:** achados críticos e altos corrigidos; exportação e eliminação testadas; segredos revisados e rotacionados.
**Responsável/prazo:** Tech Lead + Dev · Semana 8 · `KZ-1102`.

### A23 · Observabilidade e operação

**O quê:** logs estruturados com `requestId` e sem PII; métricas de outbox, erros HTTP, OCR, crons e negócio (faturas, pagamentos, atrasos); rastreamento e captura de erros (OTel/Sentry, opcionais); alertas para falha ou atraso no fechamento; backup e restore testados; runbook e escala de plantão de sábado.
**Entregável:** dashboards, alertas, runbook em `docs/08-qualidade-e-operacao.md` e plano de plantão.
**Aceite:** simulação de worker parado dispara alerta; restore de backup validado; runbook revisado por outra pessoa do time.
**Responsável/prazo:** Dev + Tech Lead · Semana 8 · `KZ-1103`.

### A24 · Go-live e operação assistida (30 dias)

**O quê:** cutover com checklist; carga inicial validada; ativação gradual (piloto de 3–5 veículos → 10 → 30 → 50); conferência de saldos de caução e faturas em aberto; acompanhamento em tempo real dos primeiros quatro sábados; daily de hipercuidado nos primeiros 15 dias e retro semanal; correções rápidas; transferência para a operação.
**Entregável:** termo de go-live, relatórios de hipercuidado, backlog pós-go-live priorizado e documentação entregue.
**Aceite:** quatro fechamentos reais consecutivos concluídos com acompanhamento e nenhum incidente crítico em aberto; operação da Konze apta a rodar o ciclo sem o time de desenvolvimento.
**Responsável/prazo:** Todos · Semana 8 + 30 dias · `KZ-1104`.

## 5. Critérios de saída (gates)

| Gate | Momento      | Critérios objetivos de aprovação                                                                                                                                                                           |
| ---- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G0   | Fim Semana 0 | `npm run check` verde em CI; migração aplicada em dev/homologação com restore testado; pendências `[V]` respondidas ou com hipótese datada; acessos Meta/S3/IA provisionados; backlog priorizado com o PO. |
| G1   | Fim Semana 2 | Login e RBAC funcionando; cadastros e contratos com snapshot; WhatsApp oficial enviando templates em homologação; webhook idempotente recebendo texto e mídia; piloto de 3–5 contratos cadastrado.         |
| G2   | Fim Semana 6 | Fechamento de sábado, caução, OCR de painel, PIX, fidelidade e FAQ rodando ponta a ponta em homologação com dados simulados; taxa de revisão de OCR medida; nenhum bug bloqueante aberto.                  |
| G3   | Fim Semana 8 | UAT aprovado; hardening e LGPD concluídos; observabilidade e plantão ativos; treinamento realizado; plano de cutover aprovado; go-live autorizado pelo PO.                                                 |

## 6. Papéis e rituais

| Papel               | Quem                | Responsabilidade principal                                                      |
| ------------------- | ------------------- | ------------------------------------------------------------------------------- |
| Product Owner       | Gestor da Konze     | Prioridade, decisões de negócio, validação das regras `[V]`, aceite de entregas |
| Tech Lead           | Desenvolvimento     | Arquitetura, revisão de código, integrações críticas, segurança, go-live        |
| Dev Fullstack       | Desenvolvimento     | Implementação ponta a ponta, testes e documentação técnica                      |
| QA                  | Parcial             | Roteiro de UAT, testes exploratórios e de regressão, critérios de aceite        |
| Operação/Financeiro | Financeiro da Konze | Baixas, conciliação, validação do fechamento semanal e do painel                |

- **Daily** (15 min, terça a sexta): impedimentos e foco do dia.
- **Planejamento** (segunda, 30 min): priorização da semana e riscos.
- **Review/Demo** (sexta, 30 min): incremento em homologação para o PO.
- **Retrospectiva** (quinzenal, 45 min): ações de melhoria com responsável.
- **Plantão de sábado** (a partir da Semana 4 em homologação e no go-live): acompanhamento do fechamento em tempo real.
- **Comitê de mudança**: alterações de escopo, prazo ou custo passam pelo PO e pelo Tech Lead e são registradas.

## 7. Riscos e mitigação

| Risco                                                | Prob. | Impacto | Mitigação                                                                                                                                    |
| ---------------------------------------------------- | ----- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Aprovação de templates e verificação da Meta demorar | Média | Alto    | Iniciar A08 na Semana 1; ter número de teste; templates curtos e variantes; usar janela de 24h nas respostas                                 |
| API oficial não oferecer grupos                      | Alta  | Médio   | Spike `KZ-901` no início da Semana 6; plano alternativo com mensagens individuais/listas aprovado na mesma semana; decisão registrada em ADR |
| Regras ambíguas gerarem retrabalho                   | Alta  | Médio   | Workshop A01 na Semana 0; snapshot por contrato; defaults configuráveis; nenhuma regra fixa sem registro                                     |
| OCR errar quilometragem ou comprovante               | Média | Médio   | Revisão humana obrigatória, limiar de confiança, fallback de digitação e guarda da imagem original                                           |
| Vazamento de dados ou incidente LGPD                 | Baixa | Alto    | Cofre, mínimo privilégio, logs sem PII, hardening A22, plano de incidentes em `docs/07-seguranca-e-lgpd.md`                                  |
| Dados legados inconsistentes nas planilhas da Konze  | Média | Médio   | Importador com relatório de divergências; conferência com o gestor; ativação gradual                                                         |
| Sábado é o momento mais crítico da operação          | Média | Alto    | Congelamento de deploy entre sexta e sábado; plantão; idempotência para reprocessar sem duplicar                                             |
| Custo de IA e de conversas Meta acima do previsto    | Baixa | Médio   | Orçamento mensal, limite de uso, cache de FAQ, métricas de custo por conversa                                                                |
| Time enxuto e escopo de 8 semanas                    | Média | Alto    | Priorização MoSCoW; itens não essenciais vão para o pós-go-live; gates com critérios objetivos                                               |
| Dependência de disponibilidade do gestor             | Média | Médio   | Agenda recorrente reservada; decisões assíncronas com prazo de 48h; hipóteses documentadas                                                   |

## 8. Definition of Done (DoD)

Uma história só é considerada concluída quando:

- critérios de aceite atendidos e demonstrados em homologação;
- testes unitários e, quando houver I/O, de integração escritos e verdes;
- `npm run check` (lint, tipos, testes e build) passa sem avisos novos;
- migração revisada e aplicável em base limpa, quando houver mudança de schema;
- ações sensíveis gravam `audit_logs` e respeitam o plano contratado (`capabilities`);
- nenhum segredo em código ou log; dados pessoais tratados conforme `docs/07-seguranca-e-lgpd.md`;
- observabilidade mínima (log estruturado e alerta, quando aplicável);
- documentação, backlog e runbook atualizados;
- revisão de código aprovada por outra pessoa do time.

## 9. Próximas 72 horas

1. Confirmar a opção contratada, o PO e o ponto focal de TI/WhatsApp (A00).
2. Agendar o workshop de regras (A01) em até 5 dias úteis, com a pauta de `docs/04-modulos-e-regras.md`.
3. Subir Postgres e Redis (`npm run infra:up`), aplicar a migração e criar o seed de desenvolvimento (A04).
4. Criar o repositório remoto, ativar o pipeline e proteger a branch principal (A03).
5. Abrir a conta Meta Business e iniciar a verificação do número e os templates (A08).
6. Provisionar homologação, bucket S3 e cofre de segredos (A02).
7. Definir provedor de OCR/IA e teto de orçamento mensal (A12, A13, A15).
8. Levar o backlog de `docs/05-backlog-essencial.md` e `docs/06-backlog-frota-e-web.md` para o quadro, com prioridades e responsáveis (A00).

## 10. Decisões que dependem da Konze

- Regras marcadas `[V]` na Semana 0: periodicidade da franquia, critério de “em dia”, feriados, carregador, sinistro, caução, grupos e resumo gerencial.
- Opção contratada e cronograma de ativação (piloto → frota completa).
- Número oficial de WhatsApp, dados da empresa na Meta e responsável pela aprovação de templates.
- Quais custos compõem o lucro por placa e quem os lança.
- Usuários do painel, papéis e política de férias/devoluções que impactam o fechamento.
