/**
 * Componentes compartilhados das telas v2: folhas de ação (mockup 09),
 * modal de Cobrança PIX e modal de Vistoria Foto do Painel (mockup 08).
 */

import { useEffect, useMemo, useState } from 'react';

import { useToast } from '../../app/MobileAppShell';
import {
  PIX_KEY,
  type DemoVehicle,
  type ThreadActionKind,
} from '../../demo/data';
import {
  BILLING_LABEL,
  INVOICE_LABEL,
  formatBRL,
  formatKmNumber,
  vehicleHeadline,
} from '../../demo/format';
import {
  buildPixPayload,
  pseudoQrMatrix,
  threadActionPresentation,
} from '../../demo/operations';
import { useDemoStore } from '../../demo/store';
import { analyzePanelPhoto, type PanelAnalysisResult } from '../../shared/api';
import { Icon, type IconName } from '../../shared/components/Icon';
import { KButton, KDetailSheet } from '../../shared/components/mobile-components';

/* ==========================================================================
   Utilidades
   ========================================================================== */

/** Copia texto com fallback para navegadores sem Clipboard API. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // segue para o fallback
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/* ==========================================================================
   ActionSheet (mockup 09)
   ========================================================================== */

export interface ActionItem {
  readonly id: string;
  readonly icon: IconName;
  readonly label: string;
  readonly description?: string;
  readonly tone?: 'default' | 'ok' | 'danger';
  readonly onSelect: () => void;
}

export function ActionSheet({
  open,
  onClose,
  eyebrow,
  title,
  header,
  actions,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly eyebrow: string;
  readonly title: string;
  readonly header?: React.ReactNode;
  readonly actions: readonly ActionItem[];
}) {
  return (
    <KDetailSheet
      open={open}
      onClose={onClose}
      eyebrow={eyebrow}
      title={title}
      footer={
        <KButton variant="ghost" full onClick={onClose}>
          Cancelar
        </KButton>
      }
    >
      {header ? <div className="kv-sheet-summary">{header}</div> : null}
      <div className="kv-action-list">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            className={`kv-action-row${action.tone ? ` kv-action-${action.tone}` : ''}`}
            onClick={() => {
              onClose();
              action.onSelect();
            }}
          >
            <span className="kv-action-icon">
              <Icon name={action.icon} size={18} />
            </span>
            <span className="kv-action-text">
              <strong>{action.label}</strong>
              {action.description ? <small>{action.description}</small> : null}
            </span>
            <Icon name="chevronRight" size={16} />
          </button>
        ))}
      </div>
    </KDetailSheet>
  );
}

/* ==========================================================================
   QR Code ilustrativo
   ========================================================================== */

function PseudoQr({ seed }: { readonly seed: string }) {
  const matrix = useMemo(() => pseudoQrMatrix(seed, 21), [seed]);
  const cells: React.ReactNode[] = [];
  matrix.forEach((row, rowIndex) => {
    row.forEach((filled, colIndex) => {
      if (filled) {
        cells.push(
          <rect
            key={`${rowIndex}-${colIndex}`}
            x={colIndex}
            y={rowIndex}
            width={1}
            height={1}
            rx={0.18}
          />,
        );
      }
    });
  });
  return (
    <svg
      className="kv-qr"
      viewBox="-1 -1 23 23"
      role="img"
      aria-label="QR Code PIX demonstrativo"
    >
      <rect x={-1} y={-1} width={23} height={23} fill="#ffffff" rx={1.6} />
      <g fill="#0D1620">{cells}</g>
    </svg>
  );
}

/* ==========================================================================
   Modal Cobrança PIX (mockup 08)
   ========================================================================== */

export function PixChargeModal({
  open,
  onClose,
  vehicle,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly vehicle: DemoVehicle | null;
}) {
  if (!open || !vehicle) return null;
  return <PixChargeSheet key={vehicle.id} onClose={onClose} vehicle={vehicle} />;
}

function PixChargeSheet({
  onClose,
  vehicle,
}: {
  readonly onClose: () => void;
  readonly vehicle: DemoVehicle;
}) {
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const amount = vehicle.billingAmountCents;
  const statusLabel = INVOICE_LABEL[vehicle.billing];
  const payload = buildPixPayload(vehicle.plate, amount);

  const handleCopy = async () => {
    const ok = await copyToClipboard(PIX_KEY);
    if (ok) {
      setCopied(true);
      notify(`Chave PIX copiada: ${PIX_KEY}`);
    } else {
      notify(`Chave PIX (demo): ${PIX_KEY}`);
    }
  };

  const handleSend = () => {
    if (sending || sent) return;
    setSending(true);
    window.setTimeout(() => {
      const thread = state.threads.find((item) => item.plate === vehicle.plate);
      const text = `Olá ${vehicle.driver || 'motorista'}, segue a cobrança PIX de ${formatBRL(amount)} referente ao veículo ${vehicle.plate} (${vehicle.model}). Chave PIX: ${PIX_KEY}. Envie o comprovante por aqui!`;
      const presentation: DemoThreadPatch = {
        title: 'Cobrança PIX enviada',
        meta: `${formatBRL(amount)} • aguardando comprovante`,
        state: 'Cobrança enviada',
        tone: 'warn',
      };
      if (thread) {
        dispatch({
          type: 'ADD_THREAD_MESSAGE',
          threadId: thread.id,
          from: 'assistant',
          text,
          patch: presentation,
        });
      } else {
        dispatch({
          type: 'ADD_ACTIVITY',
          text: `Cobrança PIX de ${formatBRL(amount)} preparada para ${vehicle.driver || vehicle.plate}`,
          tone: 'info',
        });
      }
      setSending(false);
      setSent(true);
      notify('Cobrança PIX enviada no WhatsApp (demo).');
    }, 700);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };
  
  return (
    <KDetailSheet
      open
      onClose={onClose}
      eyebrow="Cobranças"
      title={`Cobrança PIX${vehicle.driver ? ` • ${vehicle.driver.split(' ')[0]}` : ''}`}
      role="dialog"
      aria-modal="true"
      aria-describedtext="Digite a chave PIX ou escaneie o código para realizar o pagamento"
      onKeyDown={handleKeyDown}
      footer={
        <div className="kv-modal-actions">
          <KButton variant="outline" icon={copied ? 'check' : 'copy'} full onClick={handleCopy}>
            {copied ? 'Chave copiada' : 'Copiar chave PIX'}
          </KButton>
          <KButton
            variant="primary"
            icon="send"
            full
            disabled={sending || sent}
            onClick={handleSend}
          >
            {sending ? 'Enviando...' : sent ? 'Enviado no WhatsApp' : 'Enviar no WhatsApp'}
          </KButton>
        </div>
      }
    >
      <div className="kv-pix-head">
        <span className="kv-pix-model">
          {vehicle.model} <small>• {vehicle.plate}</small>
        </span>
        <strong className="kv-pix-amount">{formatBRL(amount)}</strong>
        <span className="kv-pix-sub">
          Fechamento semanal • {statusLabel.toLowerCase()}
        </span>
      </div>

      <div className="kv-pix-qr-card">
        <PseudoQr seed={payload} />
        <p>Aponte a câmera para pagar ou copie o código</p>
        <code className="kv-pix-key">{PIX_KEY}</code>
      </div>

      <section>
        <h3>Detalhes do PIX QR</h3>
        <p>Chave PIX: {PIX_KEY}</p>
        <p>Valor: {formatBRL(amount)}</p>
        <p>Modelo: {vehicle.model}</p>
        <p>Placa: {vehicle.plate}</p>
      </section>

      <p className="kv-note">
        <Icon name="shield" size={13} /> Demonstração: o QR Code é ilustrativo e nenhum pagamento
        real é processado.
      </p>
    </KDetailSheet>
  );
}

/** Patch aceito por ADD_THREAD_MESSAGE (evita importar o tipo interno do reducer). */
type DemoThreadPatch = {
  readonly title: string;
  readonly meta: string;
  readonly state: string;
  readonly tone: 'ok' | 'info' | 'warn';
};


function PixChargeSheet({
  onClose,
  vehicle,
}: {
  readonly onClose: () => void;
  readonly vehicle: DemoVehicle;
}) {
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const amount = vehicle.billingAmountCents;
  const statusLabel = INVOICE_LABEL[vehicle.billing];
  const payload = buildPixPayload(vehicle.plate, amount);

  const handleCopy = async () => {
    const ok = await copyToClipboard(PIX_KEY);
    if (ok) {
      setCopied(true);
      notify(`Chave PIX copiada: ${PIX_KEY}`);
    } else {
      notify(`Chave PIX (demo): ${PIX_KEY}`);
    }
  };

  const handleSend = () => {
    if (sending || sent) return;
    setSending(true);
    window.setTimeout(() => {
      const thread = state.threads.find((item) => item.plate === vehicle.plate);
      const text = `Olá ${vehicle.driver || 'motorista'}, segue a cobrança PIX de ${formatBRL(amount)} referente ao veículo ${vehicle.plate} (${vehicle.model}). Chave PIX: ${PIX_KEY}. Envie o comprovante por aqui!`;
      const presentation: DemoThreadPatch = {
        title: 'Cobrança PIX enviada',
        meta: `${formatBRL(amount)} • aguardando comprovante`,
        state: 'Cobrança enviada',
        tone: 'warn',
      };
      if (thread) {
        dispatch({
          type: 'ADD_THREAD_MESSAGE',
          threadId: thread.id,
          from: 'assistant',
          text,
          patch: presentation,
        });
      } else {
        dispatch({
          type: 'ADD_ACTIVITY',
          text: `Cobrança PIX de ${formatBRL(amount)} preparada para ${vehicle.driver || vehicle.plate}`,
          tone: 'info',
        });
      }
      setSending(false);
      setSent(true);
      notify('Cobrança PIX enviada no WhatsApp (demo).');
    }, 700);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };
  
  return (
    <KDetailSheet
      open
      onClose={onClose}
      eyebrow="Cobranças"
      title={`Cobrança PIX${vehicle.driver ? ` • ${vehicle.driver.split(' ')[0]}` : ''}`}
      role="dialog"
      aria-modal="true"
      aria-describedtext="Digite a chave PIX ou escaneie o código para realizar o pagamento"
      onKeyDown={handleKeyDown}
      footer={
        <div className="kv-modal-actions">
          <KButton variant="outline" icon={copied ? 'check' : 'copy'} full onClick={handleCopy}>
            {copied ? 'Chave copiada' : 'Copiar chave PIX'}
          </KButton>
          <KButton
            variant="primary"
            icon="send"
            full
            disabled={sending || sent}
            onClick={handleSend}
          >
            {sending ? 'Enviando...' : sent ? 'Enviado no WhatsApp' : 'Enviar no WhatsApp'}
          </KButton>
        </div>
      }
    >
      <div className="kv-pix-head">
        <span className="kv-pix-model">
          {vehicle.model} <small>• {vehicle.plate}</small>
        </span>
        <strong className="kv-pix-amount">{formatBRL(amount)}</strong>
        <span className="kv-pix-sub">
          Fechamento semanal • {statusLabel.toLowerCase()}
        </span>
      </div>

      <div className="kv-pix-qr-card">
        <PseudoQr seed={payload} />
        <p>Aponte a câmera para pagar ou copie o código</p>
        <code className="kv-pix-key">{PIX_KEY}</code>
      </div>

      <section>
        <h3>Detalhes do PIX QR</h3>
        <p>Chave PIX: {PIX_KEY}</p>
        <p>Valor: {formatBRL(amount)}</p>
        <p>Modelo: {vehicle.model}</p>
        <p>Placa: {vehicle.plate}</p>
      </section>

      <p className="kv-note">
        <Icon name="shield" size={13} /> Demonstração: o QR Code é ilustrativo e nenhum pagamento real é processado.
      </p>
    </KDetailSheet>
  );
}

/* ==========================================================================
   Modal Vistoria • Foto do Painel (mockup 08)
   ========================================================================== */

export function PhotoInspectionModal({
  open,
  onClose,
  vehicle,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly vehicle: DemoVehicle | null;
}) {
  if (!open || !vehicle) return null;
  return <PhotoInspectionSheet key={vehicle.id} onClose={onClose} vehicle={vehicle} />;
}

function PhotoInspectionSheet({
  onClose,
  vehicle,
}: {
  readonly onClose: () => void;
  readonly vehicle: DemoVehicle;
}) {
  const notify = useToast();
  const { dispatch } = useDemoStore();
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState<PanelAnalysisResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    analyzePanelPhoto(vehicle, attempt)
      .then((result) => {
        if (!cancelled) setReading(result);
      })
      .catch(() => {
        if (!cancelled) setError('Não foi possível ler a foto agora. Tente novamente.');
      });
    return () => {
      cancelled = true;
    };
  }, [vehicle, attempt]);

  const loading = !error && reading?.attempts !== attempt + 1;
  const battery = reading?.battery ?? vehicle.battery;

  const retake = () => {
    setError(null);
    setAttempt((current) => current + 1);
  };

  const confirm = () => {
    if (!reading || loading || error) return;
    dispatch({
      type: 'CONFIRM_VISTORIA',
      id: vehicle.id,
      odometerKm: reading.odometerKm,
      battery: reading.battery,
      kmWeek: reading.kmWeek,
    });
    notify(`Vistoria de ${vehicle.plate} confirmada: ${formatKmNumber(reading.odometerKm)} km • ${reading.battery}% bateria.`);
    onClose();
  };

  return (
    <KDetailSheet
      open
      onClose={onClose}
      eyebrow="Vistoria • Foto do Painel"
      title="Vistoria • Foto do Painel"
      footer={
        <div className="kv-modal-actions">
          <KButton variant="outline" icon="camera" full disabled={loading} onClick={retake}>
            Tirar nova foto
          </KButton>
          <KButton
            variant="primary"
            icon="check"
            full
            disabled={loading || !reading || error !== null}
            onClick={confirm}
          >
            Confirmar Vistoria
          </KButton>
        </div>
      }
    >
      <div className="kv-vista-head">
        <div>
          <strong>{vehicle.model}</strong>
          <small>{vehicle.plate}</small>
        </div>
        <span className="kv-battery-ring" aria-label={`Bateria ${battery}%`}>
          {battery}%
        </span>
      </div>

      <div className="kv-panel-shot">
        <div className="kv-panel-display" aria-hidden="true">
          <span className="kv-panel-speed">{reading ? `${formatKmNumber(reading.odometerKm)} km` : '— km'}</span>
          <span className="kv-panel-battery">
            <Icon name="battery" size={15} /> {battery}%
          </span>
        </div>
        <span className="kv-panel-caption">Foto do painel com o veículo ligado</span>
        {loading ? (
          <div className="kv-panel-loading" role="status">
            <span className="kv-spinner" aria-hidden="true" />
            Analisando foto com IA...
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="kv-alert kv-alert-danger" role="alert">
          <Icon name="alert" size={15} />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="kv-ai-note">
        <Icon name="sparkle" size={15} />
        <span>
          {loading ? 'Leitura IA em andamento...' : error ? 'Leitura IA indisponível' : 'Leitura IA: Odômetro e bateria OK'}
        </span>
      </div>

      <div className="kv-data-grid">
        <div>
          <small>Odômetro</small>
          <strong>{reading ? `${formatKmNumber(reading.odometerKm)} km` : '—'}</strong>
        </div>
        <div>
          <small>Bateria</small>
          <strong>{reading ? `${reading.battery}%` : '—'}</strong>
        </div>
        <div>
          <small>Confiança</small>
          <strong>{reading ? `${reading.confidence}%` : '—'}</strong>
        </div>
      </div>
      <p className="kv-note">
        A leitura é ilustrativa no modo demo. Ao confirmar, a quilometragem e a bateria do veículo
        são atualizadas e a vistoria fica registrada.
      </p>
    </KDetailSheet>
  );
}

/* ==========================================================================
   Cabeçalho de resumo do veículo usado nas folhas de ação
   ========================================================================== */

export function VehicleSummary({ vehicle }: { readonly vehicle: DemoVehicle }) {
  return (
    <div className="kv-vehicle-summary">
      <span className="kv-plate">{vehicle.plate}</span>
      <div>
        <strong>{vehicle.driver || vehicle.model}</strong>
        <small>
          {vehicle.driver ? vehicle.model : 'Sem motorista'} • {BILLING_LABEL[vehicle.billing]}
        </small>
      </div>
      <span className="kv-summary-state">{vehicleHeadline(vehicle)}</span>
    </div>
  );
}

/* ==========================================================================
   Ações de WhatsApp reutilizadas por Cobranças e Frota
   ========================================================================== */

export function useThreadQuickAction() {
  const notify = useToast();
  const { state, dispatch } = useDemoStore();

  return (threadId: string, kind: ThreadActionKind, customText?: string): void => {
    const thread = state.threads.find((item) => item.id === threadId);
    if (!thread) return;
    const vehicle = state.vehicles.find(
      (item) => item.plate === thread.plate || item.driver === thread.driver,
    );
    const presentation = threadActionPresentation(kind, thread, vehicle);
    const body = customText?.trim()
      ? customText.trim()
      : kind === 'pix_confirm'
        ? `Olá ${thread.driver}, recebemos e validamos o seu PIX${vehicle ? ` de ${formatBRL(vehicle.billingAmountCents)}` : ''}. Obrigado, comprovante recebido e veículo desbloqueado.`
        : kind === 'reminder' || kind === 'weekly_charge'
          ? `Olá ${thread.driver}, seu fechamento semanal${vehicle ? ` de ${formatBRL(vehicle.billingAmountCents)}` : ''} está pendente. Pode pagar via PIX por aqui?`
          : kind === 'photo_request'
            ? `Olá ${thread.driver}, precisamos da foto do painel do veículo ${thread.plate} com o carro ligado, mostrando km e bateria. Envie por aqui!`
            : kind === 'loyalty'
              ? `Parabéns, ${thread.driver}! Você completou 25 semanas em dia com o ${thread.plate}. Sua 26ª semana é grátis!`
              : `Olá ${thread.driver}, mensagem automática do Assistente Konze sobre o veículo ${thread.plate}.`;

    dispatch({
      type: 'ADD_THREAD_MESSAGE',
      threadId,
      from: 'assistant',
      text: body,
      patch: presentation,
    });
    if (kind === 'pix_confirm' && vehicle && vehicle.billing !== 'pago') {
      dispatch({ type: 'REGISTER_PAYMENT', id: vehicle.id, method: 'PIX' });
    }
    notify(presentation.state === 'Aguardando foto' ? 'Pedido de foto enviado no WhatsApp (demo).' : `${presentation.state} (demo).`);
  };
}
