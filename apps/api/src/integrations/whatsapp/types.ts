import type { WhatsAppProviderName, WhatsAppStatus } from '@konze/contracts';

/** Porta única para os provedores de WhatsApp (Cloud API oficial ou WPPConnect). */
export interface WhatsAppProvider {
  readonly name: WhatsAppProviderName;
  status(): WhatsAppStatus;
  start(): Promise<void>;
  sendText(toPhone: string, text: string): Promise<void>;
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
