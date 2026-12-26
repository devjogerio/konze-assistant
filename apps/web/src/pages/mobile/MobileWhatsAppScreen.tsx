/**
 * Konze Mobile — Tela WhatsApp (mockups 06/09)
 * Assistente Konze • WhatsApp • Automação e Conversas: busca, cartões de conversa
 * com CTA de automação, ações rápidas, conversa com bolhas, composição e status
 * do canal via API /whatsapp/status com fallback gracioso para o modo demo.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { WhatsAppStatus } from '@konze/contracts';

import { useToast } from '../../app/MobileAppShell';
import {
  DEFAULT_SAMPLE_VARS,
  renderTemplate,
  threadActionBody,
} from '../../demo/operations';
import type { DemoThread, ThreadActionKind } from '../../demo/data';
import { formatBRL, initials } from '../../demo/format';
import { useDemoStore } from '../../demo/store';
import { getWhatsAppStatus, type ApiCallResult } from '../../shared/api';
import { Icon } from '../../shared/components/Icon';
import {
  KButton,
  KDetailSheet,
  KSheetBlock,
  KSheetRow,
} from '../../shared/components/mobile-components';
import { ActionSheet, type ActionItem } from './m-ui';

type WaModal =
  | { kind: 'quick'; id: string }
  | { kind: 'compose'; id: string }
  | { kind: 'channel' }
  | null;

const TONE_CLASS: Record<DemoThread['tone'], string> = {
  ok: 'ok',
  info: 'info',
  warn: 'warn',
};

const QUICK_ACTIONS: readonly {
  readonly kind: ThreadActionKind;
  readonly icon: 'receipt' | 'camera' | 'sparkle' | 'check' | 'send';
  readonly label: string;
}[] = [
  { kind: 'weekly_charge', icon: 'receipt', label: 'Cobrança do fechamento semanal' },
  { kind: 'photo_request', icon: 'camera', label: 'Lembrete de foto do painel' },
  { kind: 'loyalty', icon: 'sparkle', label: 'Aviso de 26ª semana grátis' },
  { kind: 'pix_confirm', icon: 'check', label: 'Confirmar recebimento de PIX' },
  { kind: 'send_now', icon: 'send', label: 'Disparar mensagem agora' },
];

export function MobileWhatsAppScreen() {
  const navigate = useNavigate();
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const threads = state.threads;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState<WaModal>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [composeTemplateId, setComposeTemplateId] = useState('');
  const [composeText, setComposeText] = useState('');
  const [composeError, setComposeError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [channel, setChannel] = useState<ApiCallResult<WhatsAppStatus> | null>(null);
  const [channelLoading, setChannelLoading] = useState(true);
  const [channelError, setChannelError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const selected = threads.find((thread) => thread.id === selectedId) ?? null;
  const modalThread =
    modal && modal.kind !== 'channel'
      ? (threads.find((thread) => thread.id === modal.id) ?? null)
      : null;

  const fetchChannel = useCallback(() => {
    getWhatsAppStatus()
      .then((result) => {
        setChannel(result);
        if (!result.ok) setChannelError(result.error ?? 'API indisponível');
      })
      .catch(() => setChannelError('Não foi possível consultar o status do canal.'))
      .finally(() => setChannelLoading(false));
  }, []);

  const loadChannel = () => {
    setChannelLoading(true);
    setChannelError(null);
    fetchChannel();
  };

  useEffect(() => {
    fetchChannel();
  }, [fetchChannel]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return threads;
    return threads.filter((thread) => {
      const haystack = [
        thread.driver,
        thread.vehicle,
        thread.plate,
        thread.title,
        thread.meta,
        thread.state,
        ...thread.messages.map((message) => message.text),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [threads, query]);

  useEffect(() => {
    if (selectedId && bottomRef.current) {
      bottomRef.current.scrollIntoView({ block: 'end' });
    }
  }, [selectedId, selected?.messages.length, sendingId]);

  if (selected) {
    const sendDraft = () => {
      const text = draft.trim();
      if (text.length < 1) return;
      dispatch({
        type: 'ADD_THREAD_MESSAGE',
        threadId: selected.id,
        from: 'assistant',
        text,
        patch: { state: 'Mensagem enviada', unread: false },
      });
      setDraft('');
      notify('Mensagem adicionada à conversa (demo).');
    };

    return (
      <div className="m-screen kv-screen kv-chat">
        <header className="kv-chat-head">
          <button
            type="button"
            className="kv-icon-btn kv-icon-btn-plain"
            aria-label="Voltar para as conversas"
            onClick={() => setSelectedId(null)}
          >
            <Icon name="arrowLeft" size={19} />
          </button>
          <div className="kv-chat-title">
            <strong>{selected.driver}</strong>
            <small>
              {selected.vehicle} • {selected.plate}
            </small>
          </div>
          <button
            type="button"
            className="kv-icon-btn"
            aria-label="Ações rápidas da conversa"
            onClick={() => setModal({ kind: 'quick', id: selected.id })}
          >
            <Icon name="bolt" size={18} />
          </button>
        </header>

        <div className={`kv-chat-summary kv-tone-${TONE_CLASS[selected.tone]}`}>
          <span className="kv-chat-summary-title">{selected.title}</span>
          <small>{selected.meta}</small>
          <em>{selected.state}</em>
        </div>

        <div className="kv-chat-body" aria-live="polite">
          <p className="kv-chat-day">Hoje</p>
          {selected.messages.map((message) => (
            <div key={message.id} className={`kv-bubble-row ${message.from}`}>
              <div className={`kv-bubble kv-bubble-${message.from}`}>
                <p>{message.text}</p>
                <small>{message.time}</small>
              </div>
            </div>
          ))}
          {sendingId === selected.id ? (
            <div className="kv-bubble-row assistant">
              <div className="kv-bubble kv-bubble-assistant kv-bubble-typing">
                <span className="kv-spinner" aria-hidden="true" /> Assistente digitando...
              </div>
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>

        <form
          className="kv-chat-input"
          onSubmit={(event) => {
            event.preventDefault();
            sendDraft();
          }}
        >
          <input
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Responder (demonstração)"
            aria-label="Mensagem para o motorista"
          />
          <button
            type="submit"
            className="kv-send-btn"
            aria-label="Enviar mensagem"
            disabled={draft.trim().length === 0}
          >
            <Icon name="send" size={17} />
          </button>
        </form>

        <ActionSheet
          open={modal?.kind === 'quick' && modalThread !== null}
          onClose={() => setModal(null)}
          eyebrow="Ações Rápidas • Assistente Konze"
          title={`Ações Rápidas • ${modalThread?.driver ?? ''}`}
          header={
            <div className="kv-quick-head">
              <strong>Enviar mensagem automática para {modalThread?.driver}</strong>
              <small>
                {modalThread?.vehicle} • {modalThread?.plate}
              </small>
            </div>
          }
          actions={
            modalThread
              ? createQuickActions(modalThread)
              : []
          }
        />

        <ComposeSheet
          open={modal?.kind === 'compose' && modalThread !== null}
          thread={modalThread}
          templates={state.templates}
          templateId={composeTemplateId}
          text={composeText}
          error={composeError}
          onChangeTemplate={(id) => {
            setComposeTemplateId(id);
            const template = state.templates.find((item) => item.id === id);
            if (template && modalThread) {
              setComposeText(renderTemplate(template.content, varsForThread(modalThread)));
              setComposeError(null);
            }
          }}
          onChangeText={(value) => {
            setComposeText(value);
            setComposeError(null);
          }}
          onClose={() => setModal(null)}
          onSubmit={() => {
            if (!modalThread) return;
            if (composeText.trim().length < 2) {
              setComposeError('Escreva uma mensagem antes de disparar.');
              return;
            }
            sendingFor(modalThread, () => {
              dispatch({
                type: 'ADD_THREAD_MESSAGE',
                threadId: modalThread.id,
                from: 'assistant',
                text: composeText.trim(),
                patch: { state: 'Mensagem disparada agora', unread: false, tone: 'info' },
              });
              notify(`Mensagem disparada para ${modalThread.driver} (demo).`);
            });
            setModal(null);
          }}
        />

        <ChannelSheet
          open={modal?.kind === 'channel'}
          onClose={() => setModal(null)}
          channel={channel}
          loading={channelLoading}
          error={channelError}
          onRetry={loadChannel}
        />
      </div>
    );

    function createQuickActions(thread: DemoThread): ActionItem[] {
      const actions: ActionItem[] = QUICK_ACTIONS.map((action) => ({
        id: action.kind,
        icon: action.icon,
        label: action.label,
        description:
          action.kind === 'send_now'
            ? 'Personalize o texto antes de disparar'
            : `Template automático para ${thread.driver}`,
        onSelect: () => {
          if (action.kind === 'send_now') openCompose(thread);
          else runAction(thread, action.kind);
        },
      }));
      actions.push({
        id: 'chat',
        icon: 'chat',
        label: 'Abrir conversa',
        description: 'Ver histórico e responder manualmente',
        tone: 'ok',
        onSelect: () => setSelectedId(thread.id),
      });
      return actions;
    }
  }

  function openCompose(thread: DemoThread) {
    const preferred =
      state.templates.find((template) => template.id === thread.templateId) ??
      state.templates[0];
    setComposeTemplateId(preferred?.id ?? '');
    setComposeText(preferred ? renderTemplate(preferred.content, varsForThread(thread)) : '');
    setComposeError(null);
    setModal({ kind: 'compose', id: thread.id });
  }

  function varsForThread(thread: DemoThread): Record<string, string> {
    const vehicle = state.vehicles.find(
      (item) => item.plate === thread.plate || item.driver === thread.driver,
    );
    return {
      ...DEFAULT_SAMPLE_VARS,
      nome_motorista: thread.driver,
      placa: thread.plate,
      valor_pix: vehicle ? formatBRL(vehicle.billingAmountCents) : (DEFAULT_SAMPLE_VARS.valor_pix ?? ''),
    };
  }

  function sendingFor(thread: DemoThread, callback: () => void) {
    setSendingId(thread.id);
    window.setTimeout(() => {
      callback();
      setSendingId(null);
    }, 550);
  }

  function runAction(thread: DemoThread, kind: ThreadActionKind) {
    if (sendingId === thread.id) return;
    if (kind === 'send_now') {
      openCompose(thread);
      return;
    }
    if (kind === 'message') {
      openCompose(thread);
      return;
    }
    sendingFor(thread, () => {
      const vehicle = state.vehicles.find(
        (item) => item.plate === thread.plate || item.driver === thread.driver,
      );
      if (kind === 'pix_confirm' && vehicle && vehicle.billing !== 'pago') {
        dispatch({ type: 'REGISTER_PAYMENT', id: vehicle.id, method: 'PIX' });
        dispatch({
          type: 'ADD_THREAD_MESSAGE',
          threadId: thread.id,
          from: 'assistant',
          text: `Obrigado, ${thread.driver}! Comprovante recebido e veículo desbloqueado.`,
          patch: {
            title: 'Comprovante PIX validado',
            meta: `${formatBRL(vehicle.billingAmountCents)} • Pago via PIX`,
            state: 'Confirmação enviada',
            tone: 'ok',
            unread: false,
          },
        });
        notify(`PIX confirmado e veículo liberado (demo).`);
        return;
      }
      const presentation = {
        title:
          kind === 'pix_confirm'
            ? 'Comprovante PIX validado'
            : kind === 'photo_request'
              ? 'Foto do Painel'
              : kind === 'loyalty'
                ? 'Aviso 26ª Semana Grátis'
                : kind === 'weekly_charge' || kind === 'reminder'
                  ? 'Lembrete de Cobrança'
                  : thread.title,
        meta: thread.meta,
        state:
          kind === 'pix_confirm'
            ? 'Confirmação enviada'
            : kind === 'photo_request'
              ? 'Pedido de foto enviado'
              : kind === 'loyalty'
                ? 'Aviso enviado'
                : 'Lembrete enviado agora',
        tone: (kind === 'reminder' ? 'warn' : kind === 'photo_request' ? 'info' : 'ok') as
          | 'ok'
          | 'info'
          | 'warn',
      };
      dispatch({
        type: 'ADD_THREAD_MESSAGE',
        threadId: thread.id,
        from: 'assistant',
        text: threadActionBody(kind, thread, vehicle, state.templates),
        patch: presentation,
      });
      notify(
        kind === 'pix_confirm'
          ? 'Confirmação de recebimento enviada (demo).'
          : kind === 'photo_request'
            ? 'Lembrete de foto do painel enviado (demo).'
            : kind === 'loyalty'
              ? 'Aviso de 26ª semana grátis enviado (demo).'
              : 'Lembrete de cobrança enviado (demo).',
      );
    });
  }

  // ---------------------------------------------------------------------
  // Lista de conversas (tela principal da aba)
  // ---------------------------------------------------------------------
  const channelState = channel?.data.state ?? 'connected';
  const channelLabel = channelLoading
    ? 'Consultando canal...'
    : channelError
      ? 'Canal em modo demo'
      : channelState === 'connected'
        ? 'Canal ativo'
        : channelState === 'connecting' || channelState === 'qr_pending'
          ? 'Conectando...'
          : 'Canal desconectado';

  const quickDefault =
    threads.find((thread) => thread.id === 't-ricardo') ?? threads[0] ?? null;

  return (
    <div className="m-screen kv-screen">
      <header className="kv-head kv-wa-head">
        <div>
          <span className="kv-eyebrow">Comunicação</span>
          <h1 className="kv-title">Assistente Konze</h1>
          <p className="kv-subtitle">WhatsApp • Automação e Conversas</p>
        </div>
        <button
          type="button"
          className={`kv-channel-chip${channelLoading ? ' is-loading' : ''}`}
          onClick={() => setModal({ kind: 'channel' })}
          aria-label={`Status do canal WhatsApp: ${channelLabel}`}
        >
          <i className="kv-dot" aria-hidden="true" />
          {channelLoading ? '...' : channelError ? 'Demo' : 'Ativo'}
        </button>
      </header>

      <label className="kv-search">
        <Icon name="search" size={17} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Pesquisar mensagens..."
          aria-label="Pesquisar mensagens"
        />
        {query ? (
          <button
            type="button"
            className="kv-search-clear"
            aria-label="Limpar busca"
            onClick={() => setQuery('')}
          >
            <Icon name="x" size={13} />
          </button>
        ) : null}
      </label>

      <div className="kv-wa-tools">
        <button type="button" className="kv-tool-btn" onClick={() => navigate('/app/modelos')}>
          <Icon name="template" size={15} /> Modelos de mensagem
        </button>
        <button
          type="button"
          className="kv-tool-btn"
          disabled={!quickDefault}
          onClick={() => quickDefault && setModal({ kind: 'quick', id: quickDefault.id })}
        >
          <Icon name="bolt" size={15} /> Ações rápidas
        </button>
      </div>

      <div className="kv-section-head">
        <h2>Conversas</h2>
        <span>{filtered.length} de {threads.length}</span>
      </div>

      <div className="kv-list">
        {filtered.map((thread) => {
          const last = thread.messages[thread.messages.length - 1];
          const sending = sendingId === thread.id;
          return (
            <article
              key={thread.id}
              className={`kv-thread-card kv-thread-${TONE_CLASS[thread.tone]}`}
              role="button"
              tabIndex={0}
              aria-label={`Conversa com ${thread.driver}, ${thread.vehicle}: ${thread.title}. Abrir conversa`}
              onClick={() => setSelectedId(thread.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setSelectedId(thread.id);
                }
              }}
            >
              <div className="kv-thread-top">
                <span className={`kv-avatar kv-avatar-${TONE_CLASS[thread.tone]}`}>
                  {initials(thread.driver)}
                  {thread.unread ? <i className="kv-unread-dot" aria-label="Não lida" /> : null}
                </span>
                <div className="kv-thread-who">
                  <strong>
                    {thread.driver} <small>• {thread.vehicle}</small>
                  </strong>
                  <span className={`kv-thread-title kv-tone-text-${TONE_CLASS[thread.tone]}`}>
                    {thread.title}
                  </span>
                </div>
                <button
                  type="button"
                  className="kv-thread-more"
                  aria-label={`Ações rápidas para ${thread.driver}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setModal({ kind: 'quick', id: thread.id });
                  }}
                >
                  <Icon name="more" size={17} />
                </button>
              </div>
              <p className="kv-thread-meta">{thread.meta}</p>
              <p className="kv-thread-preview">{last?.text ?? 'Sem mensagens ainda.'}</p>
              <div className="kv-thread-foot">
                <span className="kv-thread-state">{thread.state}</span>
                <button
                  type="button"
                  className={`kv-cta${thread.tone === 'ok' ? ' kv-cta-soft' : ''}`}
                  disabled={sending}
                  onClick={(event) => {
                    event.stopPropagation();
                    runAction(thread, thread.actionKind);
                  }}
                >
                  {sending ? (
                    <>
                      <span className="kv-spinner" aria-hidden="true" /> Enviando...
                    </>
                  ) : (
                    <>
                      <Icon name="send" size={13} /> {thread.actionLabel}
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}

        {filtered.length === 0 ? (
          <div className="kv-empty">
            <Icon name="search" size={26} />
            <strong>Nenhuma conversa encontrada</strong>
            <p>Ajuste a pesquisa ou limpe a busca para ver todas as conversas.</p>
            <KButton variant="outline" size="sm" onClick={() => setQuery('')}>
              Limpar busca
            </KButton>
          </div>
        ) : null}
      </div>

      <ActionSheet
        open={modal?.kind === 'quick' && modalThread !== null}
        onClose={() => setModal(null)}
        eyebrow="Ações Rápidas • Assistente Konze"
        title={`Ações Rápidas • ${modalThread?.driver ?? ''}`}
        header={
          <div className="kv-quick-head">
            <strong>Enviar mensagem automática para {modalThread?.driver}</strong>
            <small>
              {modalThread?.vehicle} • {modalThread?.plate} · {modalThread?.meta}
            </small>
          </div>
        }
        actions={
          modalThread
            ? [
                ...QUICK_ACTIONS.map<ActionItem>((action) => ({
                  id: action.kind,
                  icon: action.icon,
                  label: action.label,
                  description:
                    action.kind === 'send_now'
                      ? 'Personalize o texto antes de disparar'
                      : `Template automático para ${modalThread.driver}`,
                  onSelect: () => {
                    if (action.kind === 'send_now') openCompose(modalThread);
                    else runAction(modalThread, action.kind);
                  },
                })),
                {
                  id: 'chat',
                  icon: 'chat',
                  label: 'Abrir conversa',
                  description: 'Ver histórico e responder manualmente',
                  tone: 'ok',
                  onSelect: () => setSelectedId(modalThread.id),
                },
              ]
            : []
        }
      />

      <ComposeSheet
        open={modal?.kind === 'compose' && modalThread !== null}
        thread={modalThread}
        templates={state.templates}
        templateId={composeTemplateId}
        text={composeText}
        error={composeError}
        onChangeTemplate={(id) => {
          setComposeTemplateId(id);
          const template = state.templates.find((item) => item.id === id);
          if (template && modalThread) {
            setComposeText(renderTemplate(template.content, varsForThread(modalThread)));
            setComposeError(null);
          }
        }}
        onChangeText={(value) => {
          setComposeText(value);
          setComposeError(null);
        }}
        onClose={() => setModal(null)}
        onSubmit={() => {
          if (!modalThread) return;
          if (composeText.trim().length < 2) {
            setComposeError('Escreva uma mensagem antes de disparar.');
            return;
          }
          const thread = modalThread;
          const text = composeText.trim();
          setModal(null);
          setSendingId(thread.id);
          window.setTimeout(() => {
            dispatch({
              type: 'ADD_THREAD_MESSAGE',
              threadId: thread.id,
              from: 'assistant',
              text,
              patch: { state: 'Mensagem disparada agora', unread: false, tone: 'info' },
            });
            notify(`Mensagem disparada para ${thread.driver} (demo).`);
            setSendingId(null);
          }, 550);
        }}
      />

      <ChannelSheet
        open={modal?.kind === 'channel'}
        onClose={() => setModal(null)}
        channel={channel}
        loading={channelLoading}
        error={channelError}
        onRetry={loadChannel}
      />
    </div>
  );
}

/* ==========================================================================
   Subcomponentes
   ========================================================================== */

function ComposeSheet({
  open,
  thread,
  templates,
  templateId,
  text,
  error,
  onChangeTemplate,
  onChangeText,
  onClose,
  onSubmit,
}: {
  readonly open: boolean;
  readonly thread: DemoThread | null;
  readonly templates: readonly { readonly id: string; readonly name: string; readonly content: string }[];
  readonly templateId: string;
  readonly text: string;
  readonly error: string | null;
  readonly onChangeTemplate: (id: string) => void;
  readonly onChangeText: (value: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: () => void;
}) {
  return (
    <KDetailSheet
      open={open}
      onClose={onClose}
      eyebrow="WhatsApp • Ações Rápidas"
      title={`Mensagem para ${thread?.driver ?? ''}`}
    >
      <form
        className="kv-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <label className="kv-field">
          <span>Modelo de mensagem</span>
          <select
            className="kv-input"
            value={templateId}
            onChange={(event) => onChangeTemplate(event.target.value)}
          >
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </select>
        </label>
        <label className="kv-field">
          <span>Mensagem</span>
          <textarea
            className="kv-input kv-textarea"
            rows={5}
            value={text}
            onChange={(event) => onChangeText(event.target.value)}
            aria-invalid={error ? true : undefined}
            placeholder="Escreva a mensagem que será enviada..."
          />
          {error ? <small className="kv-field-error">{error}</small> : null}
        </label>
        <p className="kv-note">
          <Icon name="send" size={13} /> A mensagem entra no histórico da conversa de{' '}
          {thread?.driver} (demonstração, nada é enviado de verdade).
        </p>
        <div className="kv-form-actions">
          <KButton variant="ghost" onClick={onClose}>
            Cancelar
          </KButton>
          <KButton variant="primary" type="submit" icon="send">
            Disparar mensagem agora
          </KButton>
        </div>
      </form>
    </KDetailSheet>
  );
}

function ChannelSheet({
  open,
  onClose,
  channel,
  loading,
  error,
  onRetry,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly channel: ApiCallResult<WhatsAppStatus> | null;
  readonly loading: boolean;
  readonly error: string | null;
  readonly onRetry: () => void;
}) {
  const status = channel?.data;
  return (
    <KDetailSheet
      open={open}
      onClose={onClose}
      eyebrow="Comunicação"
      title="Canal WhatsApp"
      footer={
        <>
          <KButton variant="ghost" onClick={onClose}>
            Fechar
          </KButton>
          <KButton variant="outline" icon="refresh" disabled={loading} onClick={onRetry}>
            {loading ? 'Atualizando...' : 'Atualizar status'}
          </KButton>
        </>
      }
    >
      {loading ? (
        <div className="kv-loading-block" role="status">
          <span className="kv-spinner" aria-hidden="true" /> Consultando /api/v1/whatsapp/status...
        </div>
      ) : null}
      {error ? (
        <div className="kv-alert" role="alert">
          <Icon name="alert" size={15} />
          <span>API indisponível ({error}). Exibindo dados de demonstração.</span>
        </div>
      ) : null}
      <KSheetBlock title="Status do provedor">
        <KSheetRow
          label="Provedor"
          value={status?.provider === 'cloud_api' ? 'WhatsApp Cloud API' : 'WPPConnect'}
          hint={status?.session ? `sessão ${status.session}` : 'sessão de demonstração'}
        />
        <KSheetRow
          label="Estado"
          value={
            status?.state === 'connected'
              ? 'Conectado'
              : status?.state === 'qr_pending'
                ? 'Aguardando QR Code'
                : status?.state === 'connecting'
                  ? 'Conectando'
                  : 'Desconectado'
          }
          hint={status?.detail ?? 'Sem detalhes adicionais'}
        />
        <KSheetRow
          label="Origem dos dados"
          value={channel?.source === 'api' ? 'API /api/v1' : 'Fallback demo'}
        />
      </KSheetBlock>
      <KSheetBlock title="Mensagens de hoje">
        <KSheetRow label="Enviadas" value="26" hint="templates + respostas do assistente" />
        <KSheetRow label="Entregues" value="24" hint="confirmação do provedor" />
        <KSheetRow label="Em revisão humana" value="2" hint="OCR de comprovante e vistoria" />
      </KSheetBlock>
      <KSheetBlock title="Confiabilidade">
        <KSheetRow label="Outbox transacional" value="envio único garantido" hint="retry e reprocessamento" />
        <KSheetRow label="Deduplicação" value="por wa_message_id" hint="webhook repetido não duplica" />
        <KSheetRow label="Mídia" value="storage privado + URL assinada" />
      </KSheetBlock>
      <p className="kv-note">
        <Icon name="shield" size={13} /> Nenhuma mensagem real é enviada nesta demonstração. Em
        produção, o envio usa a Cloud API oficial com templates aprovados.
      </p>
    </KDetailSheet>
  );
}
