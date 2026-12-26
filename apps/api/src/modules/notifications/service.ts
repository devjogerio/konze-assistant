import type { NotificationRepository } from './repository';
import type {
  InsertOutboxNotificationInput,
  NotificationStatus,
  OutboxNotification,
} from '@konze/contracts';

export interface NotificationsServiceDeps {
  readonly repository: NotificationRepository;
  readonly sendText: (to: string, text: string) => Promise<void>;
}

export interface NotificationsService {
  readonly create: (input: InsertOutboxNotificationInput) => Promise<{
    readonly notification: OutboxNotification;
  }>;
  readonly dispatch: (params: { readonly limit: number }) => Promise<{
    readonly processed: number;
    readonly sent: number;
    readonly failed: number;
  }>;
  readonly retry: (id: string) => Promise<{ readonly notification: OutboxNotification }>;
  readonly list: (params: {
    readonly page: number;
    readonly pageSize: number;
    readonly status?: NotificationStatus | null;
  }) => Promise<{
    readonly items: readonly OutboxNotification[];
    readonly total: number;
  }>;
}

/** Serviço da outbox: cria notificações com chave de idempotência e as despacha
 *  para envio via WhatsApp, respeitando tentativas e estados de falha. */
export function createNotificationsService(deps: NotificationsServiceDeps): NotificationsService {
  async function create(input: InsertOutboxNotificationInput): Promise<{
    readonly notification: OutboxNotification;
  }> {
    const existing = await deps.repository.findByIdempotencyKey(input.idempotencyKey);
    if (existing) {
      return { notification: existing };
    }
    const notification = await deps.repository.create(input);
    return { notification };
  }

  async function dispatch(params: { readonly limit: number }): Promise<{
    readonly processed: number;
    readonly sent: number;
    readonly failed: number;
  }> {
    const pending = await deps.repository.findPending({ limit: params.limit });
    let sent = 0;
    let failed = 0;

    for (const notification of pending) {
      try {
        await deps.repository.updateStatus(notification.id, { status: 'queued' });
        await deps.sendText(notification.recipientPhoneE164, notification.templateKey);
        await deps.repository.updateStatus(notification.id, {
          status: 'sent',
          sentAt: new Date().toISOString(),
        });
        sent += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Erro desconhecido.';
        await deps.repository.incrementAttempts(notification.id);
        const updated = await deps.repository.findById(notification.id);
        const attempts = updated?.attempts ?? 0;
        const status: NotificationStatus = attempts >= 3 ? 'failed' : 'pending';
        await deps.repository.updateStatus(notification.id, {
          status,
          lastError: message,
        });
        failed += 1;
      }
    }

    return { processed: pending.length, sent, failed };
  }

  async function retry(id: string): Promise<{ readonly notification: OutboxNotification }> {
    const notification = await deps.repository.findById(id);
    if (!notification) {
      throw new Error('Notificação não encontrada.');
    }
    if (notification.status !== 'failed') {
      throw new Error('Somente notificações falhadas podem ser reprocessadas.');
    }
    const updated = await deps.repository.updateStatus(id, {
      status: 'pending',
      lastError: null,
    });
    return { notification: updated };
  }

  async function list(params: {
    readonly page: number;
    readonly pageSize: number;
    readonly status?: NotificationStatus | null;
  }): Promise<{
    readonly items: readonly OutboxNotification[];
    readonly total: number;
  }> {
    return deps.repository.findAll({
      page: params.page,
      pageSize: params.pageSize,
      status: params.status ?? null,
    });
  }

  return { create, dispatch, retry, list };
}
