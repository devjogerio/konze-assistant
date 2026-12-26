import type { WhatsAppErrorCode, WhatsAppProviderName, WhatsAppStatus } from '@konze/contracts';

/** Porta única para os provedores de WhatsApp (Cloud API oficial ou WPPConnect). */
export interface WhatsAppProvider {
  readonly name: WhatsAppProviderName;
  status(): WhatsAppStatus;
  start(): Promise<void>;
  sendText(toPhone: string, text: string): Promise<void>;
  sendTemplate?(input: {
    readonly to: string;
    readonly templateName: string;
    readonly languageCode: string;
    readonly components?: Array<{ readonly type: string; readonly text?: string }>;
  }): Promise<void>;
  verifyConnection?(): Promise<{
    readonly provider: 'cloud_api';
    readonly connected: boolean;
    readonly detail: string | null;
    readonly lastCheckedAt: string;
  }>;
  stop(): Promise<void>;
}

export class InvalidPhoneError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidPhoneError';
  }
}

export class WhatsAppNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WhatsAppNotConfiguredError';
  }
}

/** Erro da Cloud API com classificação para decidir retry. */
export class WhatsAppError extends Error {
  readonly code: WhatsAppErrorCode;
  readonly retryable: boolean;
  readonly statusCode: number;

  constructor(message: string, code: WhatsAppErrorCode, retryable: boolean, statusCode: number) {
    super(message);
    this.name = 'WhatsAppError';
    this.code = code;
    this.retryable = retryable;
    this.statusCode = statusCode;
  }
}
