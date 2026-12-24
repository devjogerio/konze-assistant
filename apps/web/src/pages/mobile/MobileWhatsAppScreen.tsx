import { useState } from 'react';

import { useToast } from '../../app/MobileAppShell';
import { DEMO_THREADS, type DemoThread } from '../../demo/data';
import { Icon } from '../../shared/components/Icon';
import { ScreenHeader, SectionTitle, StatusPill, type Tone } from './screen-parts';

const TONE_MAP: Record<DemoThread['tone'], Tone> = {
  ok: 'ok',
  info: 'info',
  warn: 'warn',
};

const FLOWS: readonly string[] = [
  'Lembrete quinta',
  'Cobrança sábado',
  'Foto do painel',
  'Comprovante PIX',
  'Sinistro 24h',
];

/** WhatsApp no app: status do canal e caixa de entrada com conversas simuladas do assistente. */
export function MobileWhatsAppScreen() {
  const notify = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = DEMO_THREADS.find((thread) => thread.id === selectedId) ?? null;

  if (selected) {
    return (
      <div className="m-screen m-chat-screen">
        <header className="m-chat-head">
          <button
            type="button"
            className="m-icon-button m-icon-button-plain"
            aria-label="Voltar para as conversas"
            onClick={() => setSelectedId(null)}
          >
            <Icon name="arrowLeft" size={19} />
          </button>
          <div className="m-chat-title">
            <strong>{selected.title}</strong>
            <small>{selected.subtitle}</small>
          </div>
          <StatusPill tone={TONE_MAP[selected.tone]}>{selected.badge}</StatusPill>
        </header>

        <div className="m-chat-body">
          <p className="m-chat-day">Hoje</p>
          {selected.messages.map((message) => (
            <div key={message.id} className={`m-bubble-row ${message.from}`}>
              <div className={`m-bubble m-bubble-${message.from}`}>
                <p>{message.text}</p>
                <small>{message.time}</small>
              </div>
            </div>
          ))}
        </div>

        <form
          className="m-chat-input"
          onSubmit={(event) => {
            event.preventDefault();
            notify('Demonstração: o envio real entra na Fase 1 (KZ-303).');
          }}
        >
          <input type="text" placeholder="Responder (demonstração)" aria-label="Mensagem" />
          <button type="submit" className="m-send-button" aria-label="Enviar mensagem">
            <Icon name="send" size={17} />
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="m-screen">
      <ScreenHeader eyebrow="Comunicação" title="WhatsApp">
        <StatusPill tone="ok">Canal ativo</StatusPill>
      </ScreenHeader>

      <section className="m-channel" aria-label="Status do canal WhatsApp">
        <div className="m-channel-top">
          <span className="m-channel-logo">
            <Icon name="chat" size={21} />
          </span>
          <div>
            <strong>WPPConnect · sessão konze</strong>
            <small>Provedor experimental em homologação (ADR 0003)</small>
          </div>
        </div>
        <div className="m-channel-stats">
          <div>
            <strong>26</strong>
            <small>enviadas hoje</small>
          </div>
          <div>
            <strong>24</strong>
            <small>entregues</small>
          </div>
          <div>
            <strong>2</strong>
            <small>em revisão</small>
          </div>
        </div>
        <p className="m-channel-note">
          <Icon name="shield" size={14} /> Alvo de produção: WhatsApp Cloud API oficial (Opção 3).
        </p>
      </section>

      <div className="m-chip-cloud" aria-label="Automações ativas">
        {FLOWS.map((flow) => (
          <span className="m-flow" key={flow}>
            {flow}
          </span>
        ))}
      </div>

      <SectionTitle aside={`${DEMO_THREADS.length} conversas`}>Caixa de entrada</SectionTitle>
      <div className="m-list">
        {DEMO_THREADS.map((thread) => {
          const last = thread.messages[thread.messages.length - 1];
          return (
            <button
              key={thread.id}
              type="button"
              className="m-card m-thread"
              onClick={() => setSelectedId(thread.id)}
            >
              <span className="m-thread-avatar">
                {thread.title.slice(0, 1)}
                {thread.unread ? <span className="m-badge-dot" aria-hidden="true" /> : null}
              </span>
              <span className="m-thread-main">
                <span className="m-thread-top">
                  <strong>{thread.title}</strong>
                  <small>{last?.time}</small>
                </span>
                <span className="m-thread-preview">{last?.text}</span>
                <StatusPill tone={TONE_MAP[thread.tone]}>{thread.badge}</StatusPill>
              </span>
              <span className="m-chevron">
                <Icon name="chevronRight" size={17} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
