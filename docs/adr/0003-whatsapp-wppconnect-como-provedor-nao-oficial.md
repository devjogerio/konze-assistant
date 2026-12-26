# ADR 0003 — WPPConnect como provedor experimental de WhatsApp

- **Status:** Aceito com restrições (uso experimental; produção segue na Cloud API oficial)
- **Data:** 24/12/2026
- **Decisores:** Tech Lead, arquitetura e PO
- **Relacionados:** [ADR 0004](0004-servico-python-de-ia-e-ocr.md) · [Módulos e Regras](../04-modulos-e-regras.md) · [Arquitetura](../03-arquitetura.md) · V-10

## Contexto

A proposta comercial associa o **WhatsApp Business oficial (Cloud API)** à Opção 3 e deixa em aberto (`[V]`, V-10) o canal das Opções 1 e 2. A Cloud API exige conta Meta Business verificada, número oficial, aprovação de templates e cobrança por conversa — etapas que levam semanas e não dependem só do time.

Para permitir homologar o fluxo de mensagens antes dessa aprovação, o projeto passou a incluir a biblioteca `@wppconnect-team/wppconnect` como um segundo provedor. O WPPConnect automatiza uma sessão do WhatsApp Web via navegador (pareamento por QR Code). **Não é uma API oficial da Meta**: o uso de automação no WhatsApp Web pode violar os Termos de Serviço e resultar em bloqueio ou banimento do número. Por isso a decisão precisa de limites explícitos e de um caminho de saída claro para a API oficial.

## Decisão

1. **Porta única, dois adaptadores.** Todo envio/consulta passa pela porta `WhatsAppProvider` (`apps/api/src/integrations/whatsapp/types.ts`). Os adaptadores são:
   - `cloud-api-provider.ts` — Graph API oficial (`POST /{phone_number_id}/messages`), provedor **padrão** (`cloud_api`);
   - `wppconnect-provider.ts` — sessão do WhatsApp Web, provedor **experimental**, habilitado somente com `WHATSAPP_PROVIDER=wppconnect`.
2. **`cloud_api` é o padrão e o alvo de produção.** Sem configuração explícita, a API usa a Cloud API. A troca de provedor é feita apenas por variável de ambiente, sem alterar módulos de negócio.
3. **Restrições de uso do WPPConnect.** É permitido somente em desenvolvimento/homologação e apenas com **número dedicado** (nunca o número principal da Konze nem o número que atenderá os motoristas em produção). É proibido envio em massa, cadência agressiva ou uso para cobrança real de motoristas. Grupos operacionais (KZ-901) **não** usam WPPConnect: continuam condicionados à API oficial ou a envio individual segmentado.
4. **Sessão fora do repositório.** O estado da sessão fica em `storage/wppconnect/` (ou `WPPCONNECT_FOLDER`), ignorado pelo Git (`.gitignore`: `storage/`, `.wppconnect*/`, `wppconnect-token*`). O pareamento inicial é feito por CLI (`npm run whatsapp:login`), que exibe o QR Code em ASCII no terminal; a API só dispara o pareamento sob demanda (`POST /api/v1/whatsapp/session/connect`).
5. **Rotas de sessão são administrativas.** `GET /api/v1/whatsapp/status` e `POST /api/v1/whatsapp/session/connect` ficam na API, mas **devem** ficar atrás de autenticação administrativa (KZ-201) antes de qualquer exposição pública — o QR Code permite conectar um aparelho à conta pareada. Enquanto não houver auth, o uso é restrito ao ambiente local (`127.0.0.1`/rede de desenvolvimento).
6. **Segredos e navegador via ambiente.** `WHATSAPP_PROVIDER`, `WPPCONNECT_SESSION`, `WPPCONNECT_FOLDER`, `WPPCONNECT_HEADLESS` e `WPPCONNECT_CHROME_PATH` estão documentados em `.env.example`. O download do Chromium pelo Puppeteer fica desativado por padrão (`PUPPETEER_SKIP_DOWNLOAD=true` no install); usa-se o Chrome instalado ou o caminho informado.
7. **Testes sem navegador nem WhatsApp real.** `createWppConnectProvider` aceita `createFactory` injetado; os testes cobrem o mapeamento de status (`mapWppStatus`), normalização de telefone E.164 (`phone.ts`), `sendText` e estados sem abrir o Puppeteer. CI nunca instancia o navegador.
8. **Mesmo contrato de mensagens.** Outbox transacional, chaves de idempotência, templates e retentativas (Fase 1–2) são agnósticos de provedor. Quando a Cloud API estiver aprovada, basta configurar `WHATSAPP_PROVIDER=cloud_api` e as credenciais `WHATSAPP_*`.

## Consequências

**Positivas**

- Homologação do atendimento e dos fluxos de mensagem sem esperar a aprovação da Meta.
- Provedor plugável: o domínio e a outbox não conhecem SDK; a troca para a Cloud API é operacional.
- Risco isolado por configuração, com sessão fora do Git e testes determinísticos.

**Negativas**

- Risco real de bloqueio do número pareado e de descumprimento dos Termos do WhatsApp; por isso o uso é restrito a número dedicado e a ambientes não produtivos.
- A sessão depende de navegador (Chrome/Chromium + Puppeteer) e pode cair com atualizações do WhatsApp Web; não tem SLA nem webhook oficial de status.
- O recebimento inbound e o envio de mídia pelo WPPConnect não estão implementados nesta etapa (o adaptador cobre status, pareamento e texto). Inbound em produção continua dependendo do webhook oficial (KZ-303).
- Aumenta a superfície operacional (processo de navegador, disco para sessão, troubleshooting de QR Code).

**Neutras**

- O WPPConnect pode ser removido do projeto sem impacto de domínio: basta apagar o adaptador, o script de login e as variáveis `WPPCONNECT_*`.
- Se o gestor decidir que as Opções 1 e 2 também usarão canal oficial, o caminho é contratar números/templates adicionais na Meta — a arquitetura não muda.

## Alternativas descartadas

1. **Somente Cloud API oficial:** é o alvo de produção, mas bloqueia a homologação do fluxo até a aprovação da Meta e não atende ao pedido de disponibilizar o WPPConnect no projeto.
2. **Outras bibliotecas não oficiais (ex.: Baileys):** trocariam uma dependência por outra com o mesmo risco de política; o WPPConnect foi o escolhido por já expor pareamento por QR Code e status de sessão prontos para o CLI.
3. **Automação própria sobre WhatsApp Web:** custo de manutenção e risco maiores sem ganho sobre uma biblioteca mantida.
4. **Adiar qualquer integração de WhatsApp para a Fase 1:** manteria o ecossistema sem caminho de teste ponta a ponta; a porta + adaptadores permite evoluir os dois lados em paralelo.

## Referências

- `apps/api/src/integrations/whatsapp/{types,phone,cloud-api-provider,wppconnect-provider,factory,login}.ts`
- `apps/api/src/routes/whatsapp.ts`, `apps/api/src/routes/whatsapp.test.ts`, `apps/api/src/integrations/whatsapp/providers.test.ts`
- `packages/contracts/src/whatsapp.ts`
- `docs/04-modulos-e-regras.md` (V-10), `docs/07-seguranca-e-lgpd.md`, `.env.example`
- Uso do WPPConnect: `npm run whatsapp:login`; API: `WHATSAPP_PROVIDER=wppconnect npm run dev:api`
