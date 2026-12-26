import type { Conversation, Message } from '@konze/contracts';

import type { WhatsAppRepository } from './repository';

export interface WhatsAppMessageInput {
  readonly from: string;
  readonly waMessageId: string | null;
  readonly messageType: string;
  readonly body: string | null;
  readonly timestamp: string | null;
}

export interface WhatsAppWebhookService {
  readonly processInbound: (input: WhatsAppMessageInput) => Promise<{
    readonly conversation: Conversation;
    readonly message: Message;
    readonly isDuplicate: boolean;
  }>;
}

/** Processa uma mensagem inbound do webhook do WhatsApp com dedup por wa_message_id. */
export function createWhatsAppWebhookService(
  repository: WhatsAppRepository,
): WhatsAppWebhookService {
  return {
    async processInbound(input): Promise<{
      readonly conversation: Conversation;
      readonly message: Message;
      readonly isDuplicate: boolean;
    }> {
      if (input.waMessageId) {
        const existing = await repository.findMessageByWaMessageId(input.waMessageId);
        if (existing) {
          const conversation =
            (await repository.findConversationByPhone(input.from)) ??
            (await repository.createConversation({ phoneE164: input.from, driverId: null }));
          return { conversation, message: existing, isDuplicate: true };
        }
      }

      const conversation =
        (await repository.findConversationByPhone(input.from)) ??
        (await repository.createConversation({ phoneE164: input.from, driverId: null }));

      const sentAt = input.timestamp ? new Date(input.timestamp) : null;
      const message = await repository.createMessage({
        conversationId: conversation.id,
        waMessageId: input.waMessageId ?? null,
        direction: 'inbound',
        messageType: input.messageType,
        body: input.body,
        payload: {},
        sentAt: input.timestamp,
      });

      await repository.touchConversation({
        id: conversation.id,
        lastMessageAt: sentAt ?? new Date(),
      });

      return { conversation, message, isDuplicate: false };
    },
  };
}
