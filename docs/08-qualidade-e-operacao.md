# Qualidade e Operação

> **Versão:** 1.0 · **Data:** 24/12/2026 · **Aplica-se a:** desenvolvimento, CI/CD, ambientes, observabilidade, plantão e runbooks.
> **Relacionados:** [Plano de Ação](01-plano-de-acao.md) · [Roadmap](02-roadmap.md) · [Arquitetura](03-arquitetura.md) · [Segurança e LGPD](07-seguranca-e-lgpd.md)

## 1. Estratégia de testes

| Camada                | Escopo                                                                                                | Ferramenta             | Quando                     | Meta de cobertura / critério                                  |
| --------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------- | -------------------------- | ------------------------------------------------------------- |
| Unitário de domínio   | `@konze/core`: dinheiro, planos, regras da proposta, cálculo de fatura, excedente, fidelidade, caução | Vitest                 | Todo PR                    | ≥ 95% de linhas e branches nos módulos financeiros            |
| Unitário de aplicação | Serviços de caso de uso com repositórios fake e relógio injetado                                      | Vitest                 | Todo PR                    | Casos felizes, limites e erros                                |
| Contratos             | Schemas Zod de entrada/saída e formato de erro                                                        | Vitest                 | Todo PR                    | Todo contrato público tem teste de parse válido e inválido    |
| Integração            | Rotas Fastify com `app.inject()` + PostgreSQL real (transação revertida)                              | Vitest + Postgres 17   | Todo PR (serviço no CI)    | Fluxos críticos de cada módulo                                |
| Idempotência          | Reexecução de jobs, replay de webhook, dois workers concorrentes, `unique` sob disputa                | Vitest + Postgres      | Todo PR em módulos de fila | Nenhuma duplicidade de fatura, mensagem, leitura ou pagamento |
| E2E                   | Login, contrato, fechamento, revisão de OCR, conciliação PIX, sinistro, relatórios                    | Navegador (Playwright) | Pré-deploy em homologação  | Fluxos críticos verdes                                        |
| Segurança e carga     | `npm audit --omit=dev`, revisão OWASP, pico simulado de sábado                                        | npm, k6 ou script      | Semanal e antes do go-live | Sem achados altos/críticos; pico dentro do SLO                |
| Aceitação (UAT)       | Roteiro de negócio com gestor e financeiro em homologação                                             | Manual assistido       | Semanas 7–8                | 100% dos cenários críticos aprovados                          |

- **Dados de teste:** adaptadores fake para WhatsApp, OCR, IA, storage e observabilidade; fixtures de imagens e comprovantes reais **sanitizados**; seed de desenvolvimento (KZ-103). Dados de produção nunca são copiados para desenvolvimento.
- **Cenários obrigatórios em `@konze/core`:** aritmética em centavos; limites de plano (10/30/50 e veículo extra); snapshots de contrato; excedente em 0 km, exatamente 1.800 km, fração e valores altos; sequência de fidelidade com atraso, feriado e pagamento no limite; 9 parcelas de caução; semana 26 grátis; arredondamentos.
- **Cenários obrigatórios de idempotência:** executar o fechamento de sábado duas vezes; reenviar o mesmo webhook; confirmar o mesmo comprovante PIX duas vezes; reprocessar OCR do mesmo documento; rodar dois workers simultâneos; tentar criar duas faturas para o mesmo contrato/semana.
- **Automação de testes:** os testes rodam sem credenciais reais. Integrações externas são substituídas por fakes; testes marcados como `external` (sandbox real da Meta) rodam apenas em homologação, sob demanda.
- **Linha de base atual (24/12/2026):** 37 testes Node em 10 arquivos (`npm run test` — inclui `money`, `plans`, `contract-rules`, `health`, `catalog`, rotas de IA/WhatsApp, cliente de IA, provedores e telefone) e 20 testes Python (`npm run ai:test` — API, OCR de painel, PIX e assistente). A migração `0000_init` foi aplicada em Postgres 17 local no Docker.

## 2. Qualidade de código e revisão

- **Gate único:** `npm run check` = `lint` + `typecheck` + `test` + `build`, complementado por `npm run ai:check` (ruff lint/format, mypy strict e pytest) e `npm run pages:build`. Nenhum merge na branch principal sem o gate verde no CI (KZ-101).
- **Padrões:** TypeScript `strict`; ESLint 10 (flat config) e Prettier 3; arquivos idealmente com até 250–300 linhas e funções com até 20 linhas; retorno antecipado em vez de aninhamento profundo; nomes descritivos; regras de negócio apenas em `@konze/core`, nunca duplicadas em rota, tela ou SQL.
- **Comentários:** explicam o **porquê** e efeitos colaterais em nível de função; o **o que** fica no nome e nos testes.
- **Proibido:** segredo no repositório; `any` sem justificativa; número mágico para dinheiro, prazo ou percentual; cálculo financeiro em `float`; acesso direto ao banco pelo painel; SDK externo dentro de módulo de negócio; `dangerouslySetInnerHTML` com conteúdo de usuário.
- **Revisão de código:** PRs pequenos e focados, descrição com o que mudou, por quê, evidências (testes/screenshots) e riscos; pelo menos uma aprovação de outra pessoa; squash merge com mensagem convencional; branch principal protegida.
- **Decisões:** toda decisão arquitetural relevante vira ADR em `docs/adr/`; mudanças de regra `[V]` atualizam `docs/04-modulos-e-regras.md`, `RULES_PENDING_VALIDATION` e os testes no mesmo PR.
- **Fronteiras arquiteturais:** `@konze/core` sem I/O; `@konze/contracts` só depende de Zod; `apps/web` não importa `@konze/database`; módulos não importam SDK externo. Evolução recomendada: regra `no-restricted-imports` no ESLint para automatizar essas fronteiras.

## 3. Pipeline de CI/CD

```text
PR: npm ci → lint → typecheck → test (Postgres 17 de serviço) → build → pages:build → npm audit --omit=dev
    job Python em paralelo: pip install -e ".[dev]" → ruff check/format → mypy → pytest
main: mesmos passos → build de imagens (API, worker, web, serviços/ai) → deploy automático em homologação → smoke tests
      pages.yml publica a demonstração estática no GitHub Pages (VITE_DEMO_MODE=true, sem backend)
produção: aprovação manual → backup → migrações revisadas (expand) → deploy API/worker → deploy web → smoke → monitorar
```

- **Workflows atuais:** `.github/workflows/ci.yml` (Node 24 + Postgres 17 + job Python) e `.github/workflows/pages.yml` (build `npm run pages:build` e deploy do Pages a cada push em `main`).

- **Branching:** trunk-based com branches curtas; `main` sempre implantável; releases marcadas por tag; migrações revisadas como parte do PR.
- **Banco:** fluxo `npm run db:generate` → revisão do SQL → aplicação em base de teste/homologação → produção. Migrações são **forward-only**; em produção, seguir expand/contract (adicionar coluna/índice novo, migrar dados, remover o antigo em outro deploy). Backup imediatamente antes de cada migração em produção.
- **Deploy e rollback:** imagens versionadas por commit; rollback para a imagem anterior em caso de regressão; `/api/v1/health` e `/api/v1/ready` como critério de saúde; smoke tests após o deploy (login, leitura de contrato, health).
- **Janela de mudança:** segunda a quinta; entre sexta 18h e sábado 18h apenas correção crítica aprovada pelo Tech Lead e com o PO ciente.
- **Ferramentas:** GitHub Actions (ou equivalente) com cache de npm, artefatos de build e segredos protegidos por ambiente; Dependabot/Renovate para atualizações.

## 4. Ambientes

| Ambiente        | Uso                                    | Dados                                | WhatsApp                               | Infraestrutura                                                      | Deploy                         |
| --------------- | -------------------------------------- | ------------------------------------ | -------------------------------------- | ------------------------------------------------------------------- | ------------------------------ |
| Desenvolvimento | Máquina do dev; `npm run dev`          | Seed e fixtures fictícias            | Allowlist e adaptador fake             | Docker local (Postgres 17 + Redis 7); storage fake                  | Manual                         |
| Homologação     | Validação, UAT e integração com a Meta | Fictícios ou sanitizados; recriáveis | Número de teste + allowlist; templates | Instâncias pequenas gerenciadas; S3 privado                         | Automático a partir de `main`  |
| Produção        | Operação real da Konze                 | Dados reais da operação              | Número oficial; templates aprovados    | Gerenciado, região `sa-east-1` preferencial; backup + PITR; alertas | Aprovação manual + smoke tests |

- Configuração por variáveis de ambiente validadas na inicialização; nenhum segredo no repositório ou na imagem. Detalhes em `.env.example` e `docs/07-seguranca-e-lgpd.md`.
- Ambientes não produtivos não têm acesso aos dados nem às credenciais de produção; credenciais de homologação são diferentes das de produção.
- Comandos de produção (deploy, rollback, restore, rotação) dependem da plataforma escolhida em A02; devem ser registrados no runbook operacional até o fim da Semana 0.

## 5. Observabilidade e SLOs

| SLI                                  | Meta                                         | Janela               | Alerta / ação                                                 |
| ------------------------------------ | -------------------------------------------- | -------------------- | ------------------------------------------------------------- |
| Disponibilidade da API no fechamento | ≥ 99,9%                                      | Sábado, 06h–18h      | 5xx > 1% por 5 min → página ao plantão                        |
| Latência das rotas de leitura        | p95 < 500 ms                                 | Contínuo             | p95 > 1 s por 10 min → investigar                             |
| Resposta ao webhook da Meta          | p95 < 1 s e 100% < 5 s                       | Contínuo             | Timeout ou 5xx → alerta e reprocessamento                     |
| Atraso da outbox                     | p95 < 2 min                                  | Contínuo             | Pendente há > 15 min → alerta                                 |
| Execução dos jobs de sábado          | Início no horário ± 2 min                    | Sábado               | Não executou em 10 min → alerta ao plantão                    |
| Taxa de revisão do OCR de painel     | ≤ 15% após calibração (baseline na Semana 6) | Semanal              | Acima da meta por 2 semanas → revisar qualidade/limiar        |
| Entrega de cobranças                 | ≥ 98% com status registrado                  | Semanal              | Falhas repetidas de template → alerta ao gestor               |
| Backup e recuperação                 | RPO ≤ 15 min (PITR) e RTO ≤ 4h               | Contínuo / semestral | Falha de backup → S1; restore não testado no trimestre → ação |

- **Logs:** JSON estruturado (Pino) com `requestId`, `jobId`, módulo, duração, resultado; sem PII ou segredos; retenção conforme `docs/07-seguranca-e-lgpd.md`.
- **Métricas:** técnicas (requisições, erros, latência, conexões, fila, outbox, crons), de integração (chamadas Meta/OCR/IA, latência, erros por tipo) e de negócio (faturas emitidas/pagas/vencidas, pagamentos pendentes, leituras em revisão, sinistros abertos, tempo de alerta).
- **Tracing:** OpenTelemetry (opcional) propagando `requestId` entre API, worker e integrações; Sentry para exceções não tratadas na API, no worker e no painel.
- **Dashboards:** (1) Operação diária — outbox, fila, crons, erros; (2) Sábado — faturas geradas, mensagens enviadas/entregues, pagamentos, pendências; (3) Negócio — KPIs de `docs/02-roadmap.md`; (4) Integrações — saúde da Meta, OCR e IA.
- **Auditoria versus observabilidade:** `audit_logs` registra ações de negócio (quem fez o quê) e é retido por anos; logs técnicos servem para diagnóstico e têm retenção menor. Não confundir nem duplicar PII entre eles.

## 6. Runbook de incidentes

| Situação                                               | Diagnóstico rápido                                                                                        | Ação de contenção e recuperação                                                                                                    | Comunicação                                       |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Fechamento de sábado não gerou faturas                 | Ver logs do job `billing.saturday-charge`, agendamento no worker, lock e `weekly_invoices` da competência | Corrigir causa (worker, Redis, erro de dados); reexecutar o job com a mesma competência (idempotente); conferir contagem e valores | Gestor e financeiro em até 30 min                 |
| Mensagens duplicadas ou cobrança repetida              | Conferir `idempotency_key`, `wa_message_id` e tentativas na outbox                                        | Cancelar itens `pending`/`queued` duplicados; se já enviado, avisar o motorista; registrar incidente e ajustar a chave             | Motorista afetado e gestor                        |
| Token do WhatsApp expirado, 429 ou template rejeitado  | Logs da integração, painel da Meta, status do template                                                    | Pausar envios, renovar token no cofre, respeitar backoff/janela, reenviar templates e retomar a outbox                             | Gestor; motoristas se houver atraso relevante     |
| Webhook sem receber mensagens                          | Verificação na Meta, certificado, URL, logs de 401/404, assinatura                                        | Corrigir URL/assinatura/verificação; solicitar reenvio dos eventos na Meta; conferir mensagens faltantes                           | Time interno                                      |
| OCR em massa com baixa qualidade                       | Logs do provedor, taxa de `needs_review`, latência                                                        | Trocar para fallback/manual, reprocessar com `documents.ocr-retry`; recalibrar limiar com amostras                                 | Operação e gestor                                 |
| Comprovante PIX não reconhecido ou pagamento em dúvida | Fila de conciliação, documento original, extrato bancário                                                 | Manter `pending_review`; confirmar ou rejeitar com motivo e auditoria; nunca editar valores direto no banco                        | Financeiro e motorista                            |
| Worker parado ou fila acumulada                        | Health do worker, conexão Redis, idade da outbox                                                          | Reiniciar worker; verificar Redis; monitorar lag até normalizar; reprocessar itens `failed` com critério                           | Time interno; gestor se afetar cobrança           |
| Banco lento ou indisponível                            | Conexões, locks, queries lentas, status do provedor                                                       | Identificar query/carga; se necessário, failover/restore do backup mais recente; validar integridade antes de retomar              | PO e gestor; clientes se houver indisponibilidade |
| Suspeita de vazamento ou acesso indevido               | Logs de acesso, auditoria, alertas de segredo                                                             | Seguir `docs/07-seguranca-e-lgpd.md` (seção 9): conter, revogar segredos/sessões, preservar evidências, acionar Jurídico           | Tech Lead, PO e Jurídico imediatamente            |
| Deploy com regressão                                   | Smoke tests, logs de erro, comparação com versão anterior                                                 | Rollback para a imagem anterior; se a causa for migração, aplicar correção forward-only; revalidar health                          | Time interno e gestor se houver impacto           |
| Restauração de backup necessária                       | Escopo do incidente, último backup íntegro, RPO/RTO                                                       | Restaurar em instância nova, validar dados, apontar tráfego; registrar tempos e causas                                             | PO e gestor                                       |

- **Contatos e plantão:** preencher até a Semana 8 (Tech Lead, dev de plantão, PO/gestor, suporte da nuvem, suporte da Meta). Contatos ficam fora do repositório versionado.
- **Registro:** todo incidente S1/S2 gera registro com horários, causa-raiz, impacto, ações e post-mortem em até 5 dias úteis.
- **Simulação obrigatória antes do go-live:** worker parado, falha do job de sábado com reprocessamento, restauração de backup e revogação de token.

## 7. Rotina operacional

- **Diária (dias úteis):** conferir alertas, fila de revisão de OCR, comprovantes PIX pendentes e falhas de outbox; zerar pendências ou escalar.
- **Quinta-feira:** acompanhar o lembrete (`billing.thursday-reminder`) e a entrega das mensagens.
- **Sábado:** plantão das 07h45 às 12h nas primeiras semanas (remoto depois); conferir faturas geradas, foto do painel, placar de fidelidade, pagamentos e pendências; registrar ocorrências.
- **Segunda-feira:** revisar KPIs, incidentes da semana e backlog; atualizar o gestor.
- **Mensal:** revisar custos (Meta, OCR/IA, nuvem), acessos e capacidade; revisar dependências.
- **Trimestral:** teste de restore de backup, revisão de retenção/LGPD e revisão do roadmap.
- **Hipercuidado (30 dias após o go-live):** daily de 15 minutos, relatório diário e correções rápidas priorizadas.
- **Offboarding de pessoa do time:** revogar acessos, rotacionar segredos compartilhados, revisar a lista de usuários do painel.

## 8. Capacidade, custos e manutenção futura

- **Volume inicial (50 veículos):** cerca de 50 faturas por semana, 50 lembretes, 50 pedidos de foto, 50 placares, 1 resumo gerencial e 50–150 respostas ou mídias por semana — cerca de 1.500 mensagens/mês no total. A arquitetura tem folga de mais de uma ordem de grandeza para esse porte.
- **Caminho de crescimento:** ao aproximar-se de ~500 contratos, revisar índices e planos de consulta, separar workers por tipo de job, adicionar réplica de leitura para relatórios e particionar tabelas históricas (`messages`, `documents`, `audit_logs`) por período. Esses gatilhos estão no ADR 0001.
- **Custos a monitorar:** conversas e templates da Meta (taxas oficiais repassadas conforme a proposta), OCR e IA por uso, armazenamento, banco, Redis e observabilidade. Definir orçamento mensal e alerta de consumo de IA/OCR na Semana 0.
- **Manutenção:** dependências atualizadas semanalmente pelo bot e revisadas no ciclo semanal; revisão trimestral de dependências e licenças; migrações sempre versionadas; documentação e runbooks atualizados a cada mudança relevante; backlog técnico visível e priorizado com o PO.
- **Dívida técnica conhecida no scaffold:** ausência de containerização das aplicações Node (só o `services/ai` tem Dockerfile), de suíte E2E, de seed de desenvolvimento, de `/api/v1/ready` e de lint de fronteiras arquiteturais; `apps/web` e o app mobile `/app` ainda são estáticos em relação a dados reais; rotas de IA e de sessão WhatsApp precisam de autenticação administrativa. Todas estão endereçadas em KZ-101, KZ-103, KZ-104, KZ-201, KZ-1101 e na evolução descrita na seção 2.
