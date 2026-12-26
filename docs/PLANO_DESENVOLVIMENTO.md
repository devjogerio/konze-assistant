# Plano de Desenvolvimento — Konze Assistant

> **Base:** `docs/01-plano-de-acao.md` + `docs/02-roadmap.md` + `Design System Oficial - Konze Assistente Inteligente.pdf`  
> **Versão:** 1.0 · **Data:** 26/12/2026  
> **Status:** Fase 0 concluída · Em execução: Fase 1 (Semanas 1–2)

---

## 1. Situação atual

### ✅ Fase 0 concluída (Semana 0)
- Monólito modular em TypeScript (Fastify + React 19 + Python FastAPI)
- 3 aplicações (`apps/api`, `apps/worker`, `apps/web`) + 3 pacotes (`packages/core`, `packages/contracts`, `packages/database`)
- Serviço de IA/OCR (`services/ai`)
- 18 tabelas migradas em PostgreSQL 17 via Drizzle
- Ecossistema Docker completo (`docker/`, `docker-compose.yml`, `docker-compose.prod.yml`)
- GitHub Actions CI/CD (`.github/workflows/ci.yml`, `cd.yml`, `pages.yml`)
- Template de PR (`.github/pull_request_template.md`)
- COMMANDS.md com fluxo padronizado de commits/PRs
- Documentação de arquitetura Clean Architecture + DDD (`docs/ARQUITETURA_CLEAN_DDD.md`)

### 🚧 Fase 1 em andamento (Semanas 1–2) — Regras & WhatsApp
- **A05:** Autenticação e RBAC — não iniciado
- **A06:** Cadastros e contratos — não iniciado
- **A07:** Outbox e notificações — não iniciado
- **A08:** WhatsApp Cloud API oficial — não iniciado
- **A09:** Webhook inbound e mídia — não iniciado

### 📋 Fases 2–4 pendentes
- Fase 2 (Semanas 3–6): Cobrança, caução, OCR, PIX, fidelidade, FAQ
- Fase 3 (Semanas 5–7): Sinistros, carregador, multas, grupos, painel, relatórios
- Fase 4 (Semanas 7–8 + 30d): UAT, hardening, go-live, operação assistida

---

## 2. Escopo por capacidade (Plano de Ação §5)

| Capacidade | Chave técnica | Essencial | Frota Completa | Completa + Gestão Web |
|------------|--------------|-----------|----------------|-----------------------|
| Limite de veículos | `vehicleLimit` | 10 | 30 | 50 |
| Fechamento semanal automático | `weekly_billing` | ✓ | ✓ | ✓ |
| Caução em 9 parcelas | `security_deposit` | ✓ | ✓ | ✓ |
| Quilometragem por foto do painel | `panel_photo_mileage` | ✓ | ✓ | ✓ |
| 26ª semana grátis | `loyalty_26th_week` | ✓ | ✓ | ✓ |
| FAQ do contrato | `contract_faq` | ✓ | ✓ | ✓ |
| Gestão de grupos | `group_management` | — | ✓ | ✓ |
| OCR de comprovante PIX | `pix_receipt_ocr` | — | ✓ | ✓ |
| Protocolo de sinistro Universo | `claim_protocol_universo` | — | ✓ | ✓ |
| Controle de multas | `fines_control` | — | ✓ | ✓ |
| Alertas de revisão por km | `maintenance_alerts` | — | ✓ | ✓ |
| Painel web | `web_panel` | — | — | ✓ |
| Relatórios e lucro por placa | `reports_and_profit_per_vehicle` | — | — | ✓ |
| WhatsApp Business oficial | `official_whatsapp_business` | — | — | ✓ |

---

## 3. Ordem de implementação (caminho crítico)

O caminho crítico definido no roadmap §6:

```
A08/A09 (WhatsApp) → A10 (cobrança) → A12/A13 (OCR) → A14 (fidelidade) → A21 (UAT) → A24 (go-live)
```

Dependências diretas:
- **A05 (Auth/RBAC)** é pré-requisito de quase tudo (protege rotas, audit_logs)
- **A06 (Cadastros/contratos)** é pré-requisito de cobrança, caução, quilometragem, PIX
- **A07 (Outbox)** é pré-requisito de notificações de cobrança, lembretes, fidelidade
- **A08/A09 (WhatsApp)** é pré-requisito de cobrança (envio de fatura), OCR (pedido de foto), sinistro

**Ordem recomendada de execução:**
1. **Semana 1:** A05 (Auth/RBAC) + A06 (Cadastros/contratos) + início A08 (WhatsApp)
2. **Semana 2:** A07 (Outbox) + conclusão A08 + A09 (Webhook/mídia)
3. **Semana 3:** A10 (Cobrança semanal)
4. **Semana 4:** A11 (Caução) + início A12 (OCR painel)
5. **Semana 5:** Conclusão A12 + A13 (PIX) + A14 (Fidelidade)
6. **Semana 6:** A15 (FAQ) + 2º ensaio sábado
7. **Semana 7:** A16-A20 (Sinistros, carregador, multas, painel, relatórios)
8. **Semana 8:** A21-A24 (UAT, hardening, go-live)

---

## 4. Regras de negócio fixas (Proposta Comercial 22/12/2026)

Valores extraídos do plano de ação §1 e roadmap §5:

| Regra | Valor | Observação |
|-------|-------|------------|
| Fechamento semanal | R$ 1.150,00 | Por contrato, por semana |
| Caução | 9 × R$ 150,00 | Total R$ 1.350,00 |
| Franquia de km | 1.800 km | Por período validado |
| Excedente de km | R$ 0,88/km | Acima da franquia |
| Fidelidade | 26ª semana grátis | Após 25 semanas em dia |
| Carregador 220V | Reposição R$ 1.500,00 | Em validação `[V]` |
| Sinistro Universo | 0800 222 8000 / matrícula 1641362 | Contato imediato |
| Limite veículos (Essencial) | 10 | Plano base |
| Limite veículos (Frota Completa) | 30 | Plano intermediário |
| Limite veículos (Completa + Web) | 50 | Plano completo |
| Veículo extra | R$ 18,00/mês | Acima do limite do plano |

---

## 5. Definition of Done (DoD) — por história

Uma história só é concluída quando:
- [ ] Critérios de aceite atendidos e demonstrados em homologação
- [ ] Testes unitários e de integração escritos e verdes
- [ ] `npm run check` passa (lint, tipos, testes, build)
- [ ] Migração revisada e aplicável em base limpa (quando houver schema)
- [ ] Ações sensíveis gravam `audit_logs` e respeitam `capabilities` por plano
- [ ] Nenhum segredo em código ou log; LGPD respeitada
- [ ] Observabilidade mínima (log estruturado)
- [ ] Documentação e backlog atualizados
- [ ] Revisão de código aprovada por outra pessoa

---

## 6. Como usar este plano

Cada fase acima deve ser executada seguindo o fluxo de `COMMANDS.md`:

```bash
# 1. Criar branch
git checkout main && git pull origin main
git checkout -b feature/<descricao>

# 2. Implementar (testes primeiro, depois código)
# 3. Commit
git add .
git commit -m "feat(descricao): ..."
# 4. Push
git push -u origin feature/<descricao>
# 5. Criar PR com template
gh pr create --base main --head feature/<descricao> --body-file .github/pull_request_template.md
```

---

## 7. Próximas 72 horas (Plano de Ação §9)

1. Confirmar opção contratada, PO e ponto focal de TI/WhatsApp (A00)
2. Agendar workshop de regras (A01) — pauta em `docs/04-modulos-e-regras.md`
3. Subir Postgres/Redis, aplicar migração, criar seed (A04)
4. Criar repositório remoto, ativar pipeline, proteger branch (A03)
5. Abrir conta Meta Business e iniciar verificação (A08)
6. Provisionar homologação, bucket S3, cofre de segredos (A02)
7. Definir provedor de OCR/IA e teto de orçamento mensal (A12, A13, A15)
8. Migrar backlog para o quadro com prioridades e responsáveis (A00)

---

Co-Authored-By: Claude Code <noreply@anthropic.com>
🤖 Generated with [Claude Code](https://claude.com/claude-code)
