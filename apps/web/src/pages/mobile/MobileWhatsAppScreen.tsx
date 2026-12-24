import { useState } from 'react';

import { useToast } from '../../app/MobileAppShell';
import { DEMO_THREADS, type DemoThread } from '../../demo/data';
import { Icon } from '../../shared/components/Icon';
import {
  ConfirmModal,
  DetailSheet,
  FormField,
  FormModal,
  SheetBlock,
  SheetRow,
} from './m-modals';
import { ScreenHeader, SectionTitle, StatusPill, type Tone } from './screen-parts';

const TONE_MAP: Record<DemoThread['tone'], Tone> = {
  ok: 'ok',
  info: 'info',
  warn: 'warn',
};

const FLOWS: readonly { name: string; description: string; backlog: string }[] = [
  {
    name: 'Lembrete quinta',
    description: 'Todo motorista em aberto recebe o lembrete do fechamento na quinta-feira.',
    backlog: 'KZ-401 · job billing.thursday-reminder',
  },
  {
    name: 'Cobrança sábado',
    description: 'Cobrança oficial da semana no sábado, com aviso de pendência ao gestor.',
    backlog: 'KZ-402/KZ-403 · job billing.saturday-charge',
  },
  {
    name: 'Foto do painel',
    description: 'Pedido semanal da foto do painel ligado para OCR de km e bateria.',
    backlog: 'KZ-501/KZ-502 · job mileage.saturday-request',
  },
  {
    name: 'Comprovante PIX',
    description: 'Leitura do comprovante por OCR com fila de conciliação e revisão humana.',
    backlog: 'KZ-601/KZ-602 · OCR /v1/ocr/pix',
  },
  {
    name: 'Sinistro 24h',
    description: 'Resposta imediata com o roteiro da Universo, GPS, fotos e alerta ao gestor.',
    backlog: 'KZ-821/KZ-822 · fluxo de urgência',
  },
];

type WaModal =
  | { kind: 'channel' }
  | { kind: 'flow'; flow: string }
  | { kind: 'flow-confirm'; flow: string }
  | { kind: 'chat-actions' }
  | { kind: 'reply' }
  | { kind: 'pause-confirm' }
  | { kind: 'handoff-confirm' }
  | null;

/** WhatsApp no app: canal, automações e conversas com ações de atendimento. */
export function MobileWhatsAppScreen() {
  const notify = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<WaModal>(null);
  const selected = DEMO_THREADS.find((thread) => thread.id === selectedId) ?? null;
  const activeFlow = FLOWS.find((flow) => flow.name === (modal?.kind === 'flow' ? modal.flow : ''));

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
          <button
            type="button"
            className="m-chat-title"
            onClick={() => setModal({ kind: 'chat-actions' })}
          >
            <strong>{selected.title}</strong>
            <small>{selected.subtitle}</small>
          </button>
          <button
            type="button"
            className="m-icon-button"
            aria-label="Mais opções da conversa"
            onClick={() => setModal({ kind: 'chat-actions' })}
          >
            <Icon name="more" size={18} />
          </button>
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
            setModal({ kind: 'reply' });
          }}
        >
          <input type="text" placeholder="Responder (demonstração)" aria-label="Mensagem" />
          <button type="submit" className="m-send-button" aria-label="Enviar mensagem">
            <Icon name="send" size={17} />
          </button>
        </form>

        {/* ---------- Ações da conversa ---------- */}
        <DetailSheet
          open={modal?.kind === 'chat-actions'}
          onClose={() => setModal(null)}
          eyebrow={selected.subtitle}
          title="Ações da conversa"
          pill={<StatusPill tone={TONE_MAP[selected.tone]}>{selected.badge}</StatusPill>}
          footer={
            <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
              Fechar
            </button>
          }
        >
          <div className="m-action-list">
            <button type="button" className="m-action-row" onClick={() => setModal({ kind: 'reply' })}>
              <Icon name="send" size={17} />
              <span>
                <strong>Responder motorista</strong>
                <small>abre o campo de mensagem (demo)</small>
              </span>
            </button>
            <button
              type="button"
              className="m-action-row"
              onClick={() => notify('Demonstração: conversa marcada como lida.')}
            >
              <Icon name="check" size={17} />
              <span>
                <strong>Marcar como lida</strong>
                <small>remove o destaste de não lida</small>
              </span>
            </button>
            <button
              type="button"
              className="m-action-row"
              onClick={() => setModal({ kind: 'pause-confirm' })}
            >
              <Icon name="clock" size={17} />
              <span>
                <strong>Pausar automações</strong>
                <small>assistente para de responder nesta conversa</small>
              </span>
            </button>
            <button
              type="button"
              className="m-action-row"
              onClick={() => setModal({ kind: 'handoff-confirm' })}
            >
              <Icon name="shield" size={17} />
              <span>
                <strong>Transferir para atendente</strong>
                <small>handoff humano com contexto (KZ-802)</small>
              </span>
            </button>
          </div>
        </DetailSheet>
        <FormModal
          open={modal?.kind === 'reply'}
          onClose={() => setModal(null)}
          eyebrow={selected.title}
          title="Responder motorista"
          submitLabel="Enviar mensagem"
          onSubmit={() => notify('Demonstração: o envio real entra na Fase 1 (KZ-303).')}
        >
          <FormField label="Mensagem">
            <textarea
              name="message"
              placeholder="Escreva a resposta que o assistente enviaria ao motorista…"
              required
            />
          </FormField>
        </FormModal>
        <ConfirmModal
          open={modal?.kind === 'pause-confirm'}
          onClose={() => setModal(null)}
          title="Pausar automações nesta conversa"
          icon="clock"
          confirmLabel="Pausar automações"
          message="O assistente para de responder automaticamente até que a equipe Konze retome o atendimento."
          onConfirm={() => notify('Demonstração: automações pausadas nesta conversa (fictício).')}
        />
        <ConfirmModal
          open={modal?.kind === 'handoff-confirm'}
          onClose={() => setModal(null)}
          title="Transferir para atendente"
          icon="shield"
          confirmLabel="Transferir agora"
          message="A conversa vai para a fila humana com o histórico completo; o motorista é avisado da transferência."
          onConfirm={() => notify('Demonstração: handoff para atendente registrado (fictício).')}
        />
      </div>
    );
  }

  return (
    <div className="m-screen">
      <ScreenHeader eyebrow="Comunicação" title="WhatsApp">
        <StatusPill tone="ok">Canal ativo</StatusPill>
      </ScreenHeader>

      <section className="m-channel" aria-label="Status do canal WhatsApp">
        <button
          type="button"
          className="m-channel-top"
          onClick={() => setModal({ kind: 'channel' })}
        >
          <span className="m-channel-logo">
            <Icon name="chat" size={21} />
          </span>
          <div>
            <strong>WPPConnect · sessão konze</strong>
            <small>Provedor experimental em homologação (ADR 0003)</small>
          </div>
        </button>
        <div className="m-channel-stats">
          <button type="button" className="m-channel-stat" onClick={() => setModal({ kind: 'channel' })}>
            <strong>26</strong>
            <small>enviadas hoje</small>
          </button>
          <button type="button" className="m-channel-stat" onClick={() => setModal({ kind: 'channel' })}>
            <strong>24</strong>
            <small>entregues</small>
          </button>
          <button type="button" className="m-channel-stat" onClick={() => setModal({ kind: 'channel' })}>
            <strong>2</strong>
            <small>em revisão</small>
          </button>
        </div>
        <p className="m-channel-note">
          <Icon name="shield" size={14} /> Alvo de produção: WhatsApp Cloud API oficial (Opção 3).
        </p>
      </section>

      <div className="m-chip-cloud" aria-label="Automações ativas">
        {FLOWS.map((flow) => (
          <button
            type="button"
            className="m-flow"
            key={flow.name}
            onClick={() => setModal({ kind: 'flow', flow: flow.name })}
          >
            {flow.name}
          </button>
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

      {/* ---------- Detalhe do canal ---------- */}
      <DetailSheet
        open={modal?.kind === 'channel'}
        onClose={() => setModal(null)}
        eyebrow="Comunicação"
        title="Canal WhatsApp"
        pill={<StatusPill tone="ok">ativo · sessão konze</StatusPill>}
        footer={
          <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
            Fechar
          </button>
        }
      >
        <SheetBlock title="Provedores da porta WhatsAppProvider">
          <SheetRow
            label="Cloud API (Meta)"
            value="alvo de produção"
            hint="templates oficiais, webhook idempotente e mídia versionada (Opção 3)"
          />
          <SheetRow
            label="WPPConnect"
            value="experimental"
            hint="sessão por QR em número dedicado para homologação de texto (ADR 0003)"
          />
        </SheetBlock>
        <SheetBlock title="Métricas de hoje">
          <SheetRow label="Mensagens enviadas" value="26" />
          <SheetRow label="Entregues" value="24" hint="confirmação de entrega do provedor" />
          <SheetRow label="Em revisão humana" value="2" hint="OCR e conciliação passam pela equipe" />
        </SheetBlock>
        <SheetBlock title="Confiabilidade (Fase 2)">
          <SheetRow label="Outbox transacional" value="envio único garantido" hint="retry e reprocessamento" />
          <SheetRow label="Deduplicação" value="por wa_message_id" hint="webhook repetido não duplica" />
          <SheetRow label="Storage de mídia" value="S3 privado + URL assinada" />
        </SheetBlock>
        <p className="m-inline-note">
          Nenhuma mensagem real é enviada nesta demonstração; o envio oficial entra na Fase 2
          (KZ-301 a KZ-304).
        </p>
      </DetailSheet>

      {/* ---------- Detalhe da automação ---------- */}
      <DetailSheet
        open={modal?.kind === 'flow' && activeFlow !== undefined}
        onClose={() => setModal(null)}
        eyebrow="Automação ativa"
        title={activeFlow?.name ?? ''}
        pill={<StatusPill tone="ok">no ar</StatusPill>}
        footer={
          <>
            <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
              Fechar
            </button>
            <button
              type="button"
              className="m-button m-button-forest"
              onClick={() =>
                activeFlow ? setModal({ kind: 'flow-confirm', flow: activeFlow.name }) : undefined
              }
            >
              <Icon name="send" size={15} /> Disparar teste
            </button>
          </>
        }
      >
        <SheetBlock title="Como funciona">
          <SheetRow label="Fluxo" value={activeFlow?.description ?? ''} />
          <SheetRow label="Referência" value={activeFlow?.backlog ?? ''} hint="backlog e job do worker" />
          <SheetRow label="Agendamento" value="America/Sao_Paulo" hint="worker BullMQ (Fase 2)" />
        </SheetBlock>
        <p className="m-inline-note">
          Toque em “Disparar teste” para simular o envio da automação na demonstração.
        </p>
      </DetailSheet>
      <ConfirmModal
        open={modal?.kind === 'flow-confirm'}
        onClose={() => setModal(null)}
        title={`Disparar “${modal?.kind === 'flow-confirm' ? modal.flow : ''}”`}
        icon="send"
        confirmLabel="Disparar teste"
        message="Uma mensagem de demonstração seria enviada aos motoristas elegíveis; nada real é enviado."
        onConfirm={() =>
          notify('Demonstração: automação disparada para teste (nenhum envio real).')
        }
      />
    </div>
  );
}
