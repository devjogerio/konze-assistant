# Integrações externas

Adaptadores ficam isolados atrás de portas definidas em `@konze/core` ou em um
módulo de aplicação. Nenhum módulo de negócio deve importar SDK diretamente.

Estrutura atual:

- `ai/`: cliente HTTP (`client.ts`) do serviço Python `services/ai` — status,
  OCR assistido e atendimento por FAQ; timeout por chamada e erros tipados
  (`AI_SERVICE_URL`, vazio = IA desabilitada). Contrato em `packages/contracts/src/ai.ts`.
- `whatsapp/`: porta única `WhatsAppProvider` (`types.ts`) com dois adaptadores:
  - `cloud-api-provider.ts` — WhatsApp Cloud API oficial (padrão de produção);
  - `wppconnect-provider.ts` — WPPConnect experimental por sessão/QR Code (ADR 0003);
  - `phone.ts` — normalização de telefone para E.164 sem `+`; `factory.ts` escolhe o
    provedor por `WHATSAPP_PROVIDER`; `login.ts` executa o pareamento via CLI
    (`npm run whatsapp:login`). Contrato em `packages/contracts/src/whatsapp.ts`.

Integrações previstas (Fase 1–2):

- `storage/`: armazenamento de fotos/documentos em S3 com URLs assinadas (KZ-304).
- `ocr/`: transcrição de imagem (painel e comprovante PIX) antes de chamar `ai/`.
- `assistant/`: fluxo de handoff, base de artigos e política de guardrails (KZ-801/802).
- `observability/`: logs estruturados, métricas e rastreamento.

Em desenvolvimento e testes, cada integração deve ter um adaptador fake ou
sandbox. Chaves e tokens vêm exclusivamente do ambiente (`.env`).
