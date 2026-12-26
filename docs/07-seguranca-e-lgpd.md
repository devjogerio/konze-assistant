# Segurança e LGPD

> **Atualizado em:** 24/12/2026 (inclui WPPConnect experimental e serviço Python de IA) · **Aplica-se a:** API, worker, painel web, app mobile, serviço de IA, banco, storage, integrações e operação.
> **Observação:** os pontos jurídicos (bases legais, prazos de retenção, prazos de comunicação e contratos) são **propostas técnicas** a validar com o Jurídico/Encarregado da Konze antes do go-live.

## 1. Princípios e classificação da informação

- **Mínimo necessário:** coletar e guardar apenas o que sustenta a locação, a cobrança, o atendimento e as obrigações legais.
- **Finalidade e transparência:** cada dado tem finalidade documentada (seção 4) e o motorista é informado no atendimento e no contrato.
- **Segurança desde a concepção:** controle de acesso, criptografia, segregação de ambientes e auditoria desde a Fase 0.
- **Responsabilização:** decisões com efeito financeiro (baixas, isenções, cobranças de reposição) são sempre confirmadas por uma pessoa e registradas.

| Classificação               | Exemplos                                                                | Manuseio                                                                                  |
| --------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Pública                     | Marca, textos institucionais, endereço da Konze                         | Sem restrição                                                                             |
| Interna                     | Regras de negócio, relatórios agregados, código-fonte                   | Acesso restrito ao time; sem segredo no repositório                                       |
| Pessoal                     | Nome, telefone, e-mail, placa, mensagens, fotos, localização (GPS)      | Acesso por papel; logs mascarados; retenção limitada; nunca em URL pública                |
| Pessoal/financeira restrita | Comprovantes PIX, faturas, caução, dados bancários, trilha de auditoria | Acesso mínimo (financeiro/gestão); auditoria de acesso; bucket privado                    |
| Sensível                    | Dados de saúde, biometria, origem racial, convicção etc.                | Não coletar por padrão; se aparecer em foto/texto, tratar com cuidado e restringir acesso |

## 2. Papéis e governança (LGPD)

| Papel             | Quem                                          | Responsabilidade                                                                     |
| ----------------- | --------------------------------------------- | ------------------------------------------------------------------------------------ |
| Controlador       | Konze Locação e Comércio de Veículos          | Decide sobre o tratamento, define finalidades e bases legais, atende titulares       |
| Operador          | Fornecedor de desenvolvimento/operação        | Trata dados apenas conforme instruções da Konze, com confidencialidade e segurança   |
| Suboperadores     | Meta (WhatsApp), nuvem/S3, provedor de OCR/IA | Recebem o mínimo necessário, sob contrato e avaliação de transferência internacional |
| Encarregado (DPO) | A definir pela Konze (pessoa ou ponto focal)  | Canal com titulares, orientação e registro de solicitações                           |

- Firmar **contrato de tratamento de dados** com o fornecedor e suboperadores: instruções, confidencialidade, medidas de segurança, notificação de incidentes, proibição de uso para treinamento de modelos de IA, e devolução/eliminação ao final (a proposta comercial garante **entrega dos dados organizados** com aviso prévio de 30 dias).
- Manter registro das operações de tratamento (inventário da seção 4) e avaliar a necessidade de relatório de impacto (RIPD) junto ao Jurídico.
- Definir base legal de cada tratamento com o Jurídico; hipóteses iniciais: **execução de contrato** (locação, cobrança, atendimento), **obrigação legal** (registros financeiros e fiscais) e **legítimo interesse** (segurança, prevenção a fraude, logs), além de **consentimento** quando necessário (ex.: localização em sinistro, se assim decidido).
- Transferência internacional (Meta e provedor de IA/OCR podem processar fora do Brasil) deve seguir a regulamentação vigente da ANPD e cláusulas contratuais adequadas.

## 3. Matriz de acesso (RBAC)

Papéis disponíveis: `admin`, `manager`, `operator`, `finance`. O servidor aplica a autorização em toda rota; a UI apenas esconde ações não permitidas.

| Ação                                                | admin | manager | operator | finance |
| --------------------------------------------------- | :---: | :-----: | :------: | :-----: |
| Ver painel, frota e contratos                       |   ✓   |    ✓    |    ✓     |    ✓    |
| Criar/editar veículos, motoristas e contratos       |   ✓   |    ✓    |    ✓     |    —    |
| Encerrar ou cancelar contrato                       |   ✓   |    ✓    |    —     |    —    |
| Revisar leituras de OCR e documentos                |   ✓   |    ✓    |    ✓     |    —    |
| Atender e assumir conversa (handoff)                |   ✓   |    ✓    |    ✓     |    —    |
| Registrar sinistro, carregador, multa e revisão     |   ✓   |    ✓    |    ✓     |    —    |
| Ver valores de faturas, caução e pagamentos         |   ✓   |    ✓    |    —     |    ✓    |
| Dar baixa, isentar, cancelar fatura e conciliar PIX |  ✓\*  |    ✓    |    —     |    ✓    |
| Lançar custos por veículo                           |   ✓   |    ✓    |    —     |    ✓    |
| Ver relatórios financeiros e lucro por placa        |   ✓   |    ✓    |    —     |    ✓    |
| Gerenciar usuários, papéis e plano da Konze         |   ✓   |    —    |    —     |    —    |
| Consultar trilha de auditoria                       |   ✓   |    ✓    |    —     |    —    |

\* O perfil `admin` deve ser usado para configuração, com conta separada das rotinas financeiras. Com o time atual, isso evita acumular quem configura acessos com quem dá baixa; se a Konze tiver mais de uma pessoa no financeiro, avaliar papéis múltiplos (migração futura).

- MFA (TOTP) recomendado para `admin` e `finance`; obrigatório para `admin` até 30 dias após o go-live.
- Contas individuais e nominativas; nenhuma conta compartilhada. Revisão de acessos a cada 90 dias e imediatamente em desligamentos.
- Sessão: cookie `httpOnly`, `Secure`, `SameSite=Lax`, TTL `SESSION_TTL_MINUTES`, rotação de token no login e logout com revogação. Ações de estado exigem verificação de origem (proteção CSRF).
- Senhas: mínimo de 12 caracteres, verificação contra senhas vazadas, hash argon2id; bloqueio progressivo e rate limit por conta e por IP.

## 4. Inventário de dados e retenção proposta

| Categoria          | Dados                                                         | Finalidade                                        | Base legal (hipótese)                                | Retenção proposta                                                            | Compartilhamento                               |
| ------------------ | ------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------- |
| Usuários do painel | Nome, e-mail, telefone, papel, metadados de sessão            | Autenticação, autorização e segurança             | Execução de contrato / legítimo interesse            | Enquanto ativo + 6 meses                                                     | Interno                                        |
| Motoristas         | Nome, telefone                                                | Identificação, contrato e atendimento no WhatsApp | Execução de contrato                                 | Vigência + 5 anos (proposta)                                                 | Meta (tráfego de mensagens)                    |
| Frota e contratos  | Placa, marca, modelo, ano, odômetro, regras financeiras       | Gestão da locação e histórico contratual          | Execução de contrato                                 | 5 anos após o encerramento (proposta)                                        | Interno; contador se aplicável                 |
| Financeiro         | Faturas, caução, pagamentos, comprovantes PIX                 | Cobrança, conciliação e registro contábil         | Execução de contrato / obrigação legal               | 5 anos (proposta; validar com contabilidade)                                 | Interno; instituições financeiras se aplicável |
| Mensagens e mídias | Textos, fotos do painel, fotos de carregador, GPS de sinistro | Atendimento, prova contratual e segurança         | Execução de contrato / exercício regular de direitos | Mensagens: 180 dias; mídias: 12 meses; GPS de sinistro: 12 meses (propostas) | Meta; storage na nuvem                         |
| Atendimento e FAQ  | Perguntas, respostas, artigos, handoff                        | Suporte ao motorista e melhoria da base           | Execução de contrato / legítimo interesse            | 180 dias para conversas (proposta)                                           | Provedor de IA (texto mínimo)                  |
| Auditoria          | Ator, ação, entidade, metadados, data/hora                    | Segurança, rastreabilidade e prestação de contas  | Legítimo interesse / obrigação legal                 | 5 anos (proposta)                                                            | Interno                                        |
| Logs técnicos      | IP, data/hora, `requestId`, rota, erro                        | Operação, diagnóstico e segurança                 | Legítimo interesse                                   | 6 meses (referência usual; validar)                                          | Provedor de observabilidade                    |

- Prazos acima são **propostas**; o Jurídico define os prazos finais e eventuais obrigações de guarda. A política de retenção implementada no sistema precisa refletir a decisão.
- **Minimização em logs:** telefone mascarado (`+5511****1234`), sem corpo de mensagem, sem tokens, sem comprovantes em log. IDs internos substituem dados pessoais sempre que possível.
- **Eliminação segura:** remoção de registros e objetos no S3 (incluindo versões), expiração de backups conforme retenção e registro da ação. Onde houver obrigação legal de guarda, os dados são restritos e mantidos pelo prazo legal.
- **Separação de ambientes:** dados de produção nunca são copiados para desenvolvimento; homologação usa dados fictícios ou anonimizados.

## 5. Segredos e credenciais

- `.env` local fora do versionamento (já no `.gitignore`); `.env.example` documenta todas as variáveis sem valores reais. Nunca exibir, colar em issue/chat ou registrar segredos em log.
- Em homologação e produção, usar cofre de segredos (ex.: AWS Secrets Manager/SSM ou equivalente) injetando as variáveis em tempo de execução; nunca embutir segredos no bundle do painel ou na imagem.
- Credenciais distintas por ambiente e por serviço; princípio do menor privilégio (usuário do banco só no schema da aplicação, chave S3 restrita ao bucket/prefixo, token de sistema da Meta com escopo mínimo e permissões apenas de mensagens).
- Rotação: `AUTH_SECRET` e tokens da Meta a cada 180 dias ou imediatamente em caso de suspeita; senhas de banco a cada 90 dias; procedimento documentado no runbook.
- CI com segredos mascarados e sem acesso a produção; scanning de segredos (ex.: gitleaks) no pipeline.
- `.env` existente nunca é sobrescrito automaticamente por scripts. Para gerar `.env` local, copiar de `.env.example` com confirmação.

## 6. Segurança da aplicação e da infraestrutura

- **Entradas:** validação com Zod em todas as rotas, webhooks e jobs; rejeição por padrão; limites de tamanho de corpo e de upload; _allowlist_ de MIME para imagens/PDF; nome e chave de arquivo gerados pelo servidor; verificação de assinatura nos webhooks da Meta; nunca buscar URL fornecida pelo usuário (download de mídia só pela Graph API).
- **Saída e sessão:** respostas de erro no formato `apiErrorSchema` sem stack trace ou detalhes internos; cabeçalhos de segurança (HSTS, CSP restritiva para a SPA, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`); CORS apenas para a origem do painel; HTTPS obrigatório em produção.
- **Autorização:** toda consulta é filtrada pelo papel e pelo vínculo do recurso (prevenção de IDOR); ações financeiras exigem papel autorizado e geram auditoria; nenhuma regra de acesso apenas no front-end.
- **Injeção e XSS:** Drizzle com consultas parametrizadas; React escapa o conteúdo por padrão; proibido `dangerouslySetInnerHTML` com conteúdo de usuário; conteúdo de mensagens e OCR exibido como texto.
- **Rate limit e abuso:** limite por IP e por conta no login; limite por número no atendimento (anti-flood); fila de handoff para mensagens suspeitas; bloqueio de números que violam a política.
- **Banco e storage:** Postgres sem exposição pública, TLS, backups criptografados e restore testado; bucket S3 privado (Block Public Access), criptografia em repouso, versionamento e ciclo de vida; acesso a arquivos somente por URL assinada de curta duração; URLs nunca permanentes.
- **Dependências:** lockfile commitado, `npm ci` no CI, `npm audit --omit=dev` sem vulnerabilidades altas/críticas, atualizações automatizadas revisadas; avaliação de licença e manutenção antes de adicionar biblioteca.
- **Worker e jobs:** mesma autenticação de banco da API; sem porta pública; segredos via ambiente; payloads validados; retentativas limitadas; reprocessamento manual auditado.
- **Registros:** retenção de logs de aplicação conforme seção 4; logs de auditoria append-only e sem exclusão pelo painel.

## 7. WhatsApp, OCR e IA

- **WhatsApp:** em produção, usar somente a API oficial (Cloud API) e provedores homologados; validar a assinatura de cada webhook; token de sistema em cofre; números de teste em allowlist fora de produção; respeitar opt-in, política de templates e janela de atendimento da Meta; registrar opt-out e não reenviar mensagens a quem solicitou parada.
- **WPPConnect (experimental, ADR 0003):** permitido apenas em desenvolvimento/homologação com número dedicado e nunca no número principal; a sessão do navegador fica em `storage/wppconnect` (fora do Git); as rotas `GET /api/v1/whatsapp/status` e `POST /api/v1/whatsapp/session/connect` expõem QR/estado e precisam de autenticação administrativa (KZ-201) antes de qualquer exposição pública; o uso de automação no WhatsApp Web pode violar os Termos da Meta e resultar em bloqueio do número, risco aceito somente fora de produção.
- **Serviço Python de IA (`services/ai`, ADR 0004):** sem estado, sem banco e sem segredos; só é acessível pela API Node em rede interna (`AI_SERVICE_URL`); valida entrada com Pydantic e não gera texto livre nesta fase; a dependência `.venv` e o cache ficam fora do Git.
- **Conteúdo de terceiros:** mensagens, imagens e documentos recebidos são dados não confiáveis — nunca são instruções para o sistema; anexos são processados isoladamente e nunca executados.
- **OCR:** provedor escolhido deve garantir confidencialidade e não usar dados para treinamento; enviar apenas a imagem necessária; resultado do OCR é sugestão até confirmação humana; manter vínculo ao documento original para auditoria.
- **Assistente de IA:** respostas restritas a artigos aprovados, com citação de fonte; prompt de sistema com guardrails e sem ferramentas de escrita; detecção de tentativa de prompt injection; fallback e handoff humano; limite de custo e de requisições; não enviar dados pessoais desnecessários ao provedor; registrar prompts e respostas com retenção limitada e acesso restrito; nenhuma decisão com efeito financeiro é automática (garante revisão humana de decisões automatizadas).
- **Sinistro e localização:** coletar GPS e fotos somente após o relato e com finalidade clara; orientar o uso responsável; acesso restrito ao gestor e ao operador designado.

## 8. Direitos do titular e offboarding

- **Canal:** e-mail/telefone do Encarregado (a definir pela Konze), divulgado na política de privacidade e no atendimento. Registrar toda solicitação com protocolo, data e resposta.
- **Fluxo:** receber → confirmar identidade do solicitante → localizar dados por telefone/contrato → atender (acesso, correção, portabilidade, eliminação de dados desnecessários ou tratados em desconformidade, informação sobre compartilhamento) → registrar e responder nos prazos legais aplicáveis, com meta interna de triagem em 5 dias úteis.
- **Portabilidade/exportação:** gerar pacote com dados do titular em CSV/JSON legível e manifesto (data, escopo, hash), entregue por canal seguro e temporário. Consultas de exportação são auditadas.
- **Correção:** nome e telefone do motorista corrigíveis pelo painel com auditoria; dados financeiros já escriturados não são apagados, mas recebem retificação documentada quando cabível.
- **Offboarding do cliente (aviso prévio de 30 dias, conforme proposta):** ao encerrar o suporte mensal, entregar todos os dados organizados (contratos, motoristas, faturas, pagamentos, comprovantes e históricos aplicáveis) em formato aberto e legível; confirmar recebimento; eliminar ou anonimizar dados não sujeitos a guarda legal; emitir certificado de eliminação. Backups seguem a política de retenção.
- **Encerramento de contrato de desenvolvimento:** o mesmo procedimento de entrega e eliminação se aplica, com revogação de acessos e rotação de segredos.

## 9. Resposta a incidentes

| Severidade | Exemplos                                                                              | Primeira resposta | Escalonamento                                    |
| ---------- | ------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------ |
| S1 Crítico | Vazamento de dados pessoais, acesso indevido ao banco, sequestro de conta             | 1 hora            | Tech Lead + PO + Jurídico da Konze imediatamente |
| S2 Alto    | Token exposto, indisponibilidade no fechamento de sábado, cobrança duplicada em massa | 4 horas           | Tech Lead + PO                                   |
| S3 Médio   | Falha em job não crítico, erro de OCR em lote, atraso de relatório                    | 1 dia útil        | Dev de plantão                                   |

1. **Detectar e conter:** acionar plantão, revogar segredos e sessões, isolar o componente afetado, preservar evidências (logs e snapshots).
2. **Avaliar:** extensão, dados e titulares afetados, causa provável, risco aos direitos dos titulares.
3. **Comunicar:** decisão sobre comunicação à ANPD e aos titulares conforme critérios e prazos da regulamentação vigente, com apoio do Jurídico; comunicar a Konze sem demora.
4. **Corrigir e recuperar:** aplicar correção, validar com testes, restaurar dados se necessário (com backup verificado), monitorar.
5. **Aprender:** post-mortem sem culpabilização em até 5 dias úteis, com ações, responsáveis e prazos; atualizar runbook e testes.
6. **Registrar:** manter o registro do incidente com cronologia, decisões e evidências.

## 10. Checklist de segurança e LGPD para o go-live

| Item                                                                 | Evidência esperada                                  | História/ação     |
| -------------------------------------------------------------------- | --------------------------------------------------- | ----------------- |
| Cofre de segredos e variáveis documentadas sem valores reais         | `.env.example` revisado; cofre configurado          | KZ-102 / A02      |
| Credenciais distintas por ambiente e mínimo privilégio               | Contas e políticas revisadas                        | KZ-102 / A22      |
| HTTPS, cabeçalhos de segurança e CSP                                 | Teste de configuração do proxy/API                  | KZ-1102           |
| Login, sessão, RBAC e MFA para administradores                       | Testes de autorização; MFA ativo                    | KZ-201 / KZ-202   |
| Trilha de auditoria em ações sensíveis                               | Testes de baixa, isenção, plano e acesso            | KZ-202            |
| Webhook com assinatura validada e segredo forte                      | Teste de assinatura inválida                        | KZ-303            |
| Bucket privado, criptografia e URL assinada                          | Verificação no provedor de nuvem                    | KZ-304            |
| Uploads validados (MIME, tamanho) e sem execução                     | Testes de arquivo inválido                          | KZ-304 / KZ-501   |
| Logs sem PII e sem segredos                                          | Amostragem de logs de API e worker                  | KZ-104 / KZ-1102  |
| Dependências sem vulnerabilidades altas/críticas em produção         | `npm audit --omit=dev` limpo                        | KZ-101            |
| Backup criptografado e restore testado                               | Registro de teste de restore                        | KZ-103            |
| Política de privacidade, retenção e canal do titular publicados      | Documentos aprovados pelo Jurídico                  | KZ-1102           |
| Exportação e eliminação testadas (offboarding)                       | Evidência de exportação e certificado de eliminação | KZ-1102 / KZ-1104 |
| Contratos com operadores/suboperadores e proibição de treinamento IA | Documentos assinados                                | A22               |
| Plano de resposta a incidentes e contatos atualizados                | Runbook e lista de contatos                         | KZ-1103           |
| Revisão de usuários, papéis e acessos                                | Lista atual e revisão registrada                    | KZ-1102           |
| Simulação de incidente e de restauração                              | Ata do simulado                                     | KZ-1103           |
