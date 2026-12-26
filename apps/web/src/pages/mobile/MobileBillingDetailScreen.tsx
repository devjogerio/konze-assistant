/**
 * Konze Mobile — Detalhe completo da fatura
 * Tela em tela cheia acessível a partir das cobranças, com dados da fatura,
 * motorista, veículo e ações funcionais (baixa, editar, isentar, cancelar).
 */

import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { useToast } from '../../app/MobileAppShell';
import {
  DEPOSIT_INSTALLMENTS,
  depositInstallmentCents,
  type BillingStatus,
  type DemoVehicle,
} from '../../demo/data';
import {
  BILLING_LABEL,
  INVOICE_LABEL,
  formatBRL,
  formatCentsInput,
  formatKm,
  invoiceBadge,
  parseBRLToCents,
} from '../../demo/format';
import { useDemoStore } from '../../demo/store';
import { Icon } from '../../shared/components/Icon';
import {
  KButton,
  KConfirmModal,
  KDetailSheet,
  KEmptyState,
  KProgress,
  KSheetBlock,
  KSheetRow,
} from '../../shared/components/mobile-components';

const BILLING_TONE: Record<DemoVehicle['billing'], 'ok' | 'warn' | 'info'> = {
  pago: 'ok',
  pendente: 'info',
  atrasado: 'warn',
};

interface InvoiceDraft {
  readonly amount: string;
  readonly billing: BillingStatus;
  readonly note: string;
}

/** Tela de detalhe completo de uma fatura (tela cheia dentro da aba Cobranças). */
export function MobileBillingDetailScreen() {
  const notify = useToast();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { state, dispatch } = useDemoStore();
  const [confirm, setConfirm] = useState<'pay' | 'waive' | 'cancel' | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<InvoiceDraft>({ amount: '', billing: 'pendente', note: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const vehicle = state.vehicles.find((item) => item.id === id);

  if (!vehicle) {
    return (
      <div className="m-screen kv-screen">
        <Link to="/app/cobrancas" className="kv-back">
          <Icon name="arrowLeft" size={16} /> Cobranças
        </Link>
        <KEmptyState
          icon="receipt"
          title="Fatura não encontrada"
          subtitle="A fatura pode ter sido removida ou o link está incorreto."
          action={
            <KButton variant="primary" size="sm" onClick={() => navigate('/app/cobrancas')}>
              Voltar para Cobranças
            </KButton>
          }
        />
      </div>
    );
  }

  const depositPercent = Math.round((vehicle.depositPaid / DEPOSIT_INSTALLMENTS) * 100);
  const installmentCents = depositInstallmentCents(state.settings.depositValueCents);

  const openEdit = () => {
    setDraft({
      amount: formatCentsInput(vehicle.billingAmountCents),
      billing: vehicle.billing,
      note: vehicle.billingNote,
    });
    setErrors({});
    setEditing(true);
  };

  const saveEdit = () => {
    const cents = parseBRLToCents(draft.amount);
    const nextErrors: Record<string, string> = {};
    if (!Number.isFinite(cents) || cents < 0) nextErrors.amount = 'Informe um valor válido.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    dispatch({
      type: 'UPDATE_INVOICE',
      id: vehicle.id,
      amountCents: cents,
      billing: draft.billing,
      note: draft.note.trim() || undefined,
    });
    notify(`Fatura de ${vehicle.plate} atualizada (demo).`);
    setEditing(false);
  };

  return (
    <div className="m-screen kv-screen">
      <Link to="/app/cobrancas" className="kv-back">
        <Icon name="arrowLeft" size={16} /> Cobranças
      </Link>

      <header className="kv-head">
        <div>
          <span className="kv-eyebrow">Detalhe da fatura</span>
          <h1 className="kv-title">
            {vehicle.plate} <small>• {formatBRL(vehicle.billingAmountCents)}</small>
          </h1>
          <p className="kv-subtitle">
            {vehicle.driver || vehicle.model} · {vehicle.model}
          </p>
        </div>
        <span className={`kv-badge kv-badge-${BILLING_TONE[vehicle.billing]}`}>
          {invoiceBadge(vehicle)}
        </span>
      </header>

      <section className="kv-hero-card" aria-label="Resumo da fatura">
        <div className="kv-hero-top">
          <span className="kv-hero-label">Fechamento semanal</span>
          <span className={`kv-badge kv-badge-${BILLING_TONE[vehicle.billing]}`}>
            {INVOICE_LABEL[vehicle.billing]}
          </span>
        </div>
        <strong className="kv-pix-amount">{formatBRL(vehicle.billingAmountCents)}</strong>
        <p className="kv-hero-sub">{vehicle.billingNote || 'Fatura da semana corrente'}</p>
        <div className="kv-invoice-identity">
          <span className="kv-avatar kv-avatar-ok">
            {(vehicle.driver || vehicle.model).slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{vehicle.driver || 'Sem motorista'}</strong>
            <small>
              {vehicle.model} • {vehicle.plate}
            </small>
          </div>
        </div>
      </section>

      <section className="kv-panel" aria-label="Dados da fatura">
        <div className="kv-panel-head">
          <h2>Dados da fatura</h2>
          <span className="kv-panel-side">competência semanal</span>
        </div>
        <KSheetBlock>
          <KSheetRow label="Valor da fatura" value={formatBRL(vehicle.billingAmountCents)} hint="fechamento de sábado 18h" />
          <KSheetRow label="Situação" value={INVOICE_LABEL[vehicle.billing]} hint={vehicle.billingNote} />
          <KSheetRow
            label="Forma de baixa"
            value={vehicle.paidVia ? `Pago via ${vehicle.paidVia}` : 'PIX com conferência humana'}
            hint="ou baixa manual auditada"
          />
          <KSheetRow
            label="Caução"
            value={`${vehicle.depositPaid}/${DEPOSIT_INSTALLMENTS} parcelas`}
            hint={`${formatBRL(installmentCents)}/semana`}
          />
        </KSheetBlock>
        <KProgress value={depositPercent} tone="green" label={`Caução de ${vehicle.plate}`} />
      </section>

      <section className="kv-panel" aria-label="Motorista e veículo">
        <div className="kv-panel-head">
          <h2>Motorista e veículo</h2>
          <Link className="kv-panel-link" to={`/app/frota/${encodeURIComponent(vehicle.plate)}`}>
            Ver ficha <Icon name="chevronRight" size={13} />
          </Link>
        </div>
        <KSheetBlock>
          <KSheetRow label="Motorista" value={vehicle.driver || '—'} hint={vehicle.model} />
          <KSheetRow
            label="Km na semana"
            value={formatKm(vehicle.kmWeek)}
            hint="franquia de 1.800 km"
          />
          <KSheetRow
            label="Bateria"
            value={`${vehicle.battery}%`}
            hint={vehicle.panelPhoto ? 'foto do painel recebida' : 'foto do painel pendente'}
          />
          <KSheetRow
            label="Fidelidade"
            value={`${Math.min(vehicle.loyaltyWeeks, state.settings.freeWeekAfterWeeks)}/${state.settings.freeWeekAfterWeeks} semanas`}
            hint={
              vehicle.loyaltyWeeks >= state.settings.freeWeekAfterWeeks
                ? '26ª semana grátis liberada'
                : 'em andamento'
            }
          />
        </KSheetBlock>
      </section>

      <div className="kv-form-actions kv-form-actions-wrap">
        {vehicle.billing !== 'pago' ? (
          <>
            <KButton variant="primary" size="sm" icon="check" onClick={() => setConfirm('pay')}>
              Dar baixa
            </KButton>
            <KButton variant="ghost" size="sm" icon="shield" onClick={() => setConfirm('waive')}>
              Isentar
            </KButton>
          </>
        ) : (
          <KButton variant="ghost" size="sm" disabled>
            Fatura paga
          </KButton>
        )}
        <KButton variant="ghost" size="sm" icon="edit" onClick={openEdit}>
          Editar
        </KButton>
        <KButton variant="danger" size="sm" icon="trash" onClick={() => setConfirm('cancel')}>
          Cancelar
        </KButton>
      </div>

      <p className="kv-footnote">
        Fatura emitida não muda de valor sem ajuste auditado. Dados fictícios da demonstração.
      </p>

      <KConfirmModal
        open={confirm === 'pay'}
        onClose={() => setConfirm(null)}
        title="Dar baixa na fatura"
        icon="check"
        confirmLabel="Confirmar baixa"
        message={`Fatura de ${formatBRL(vehicle.billingAmountCents)} de ${vehicle.driver || vehicle.model} (${vehicle.plate}) será marcada como paga via PIX.`}
        onConfirm={() => {
          dispatch({ type: 'REGISTER_PAYMENT', id: vehicle.id, method: 'PIX' });
          notify(`Baixa registrada para ${vehicle.plate} (demo).`);
        }}
      />
      <KConfirmModal
        open={confirm === 'waive'}
        onClose={() => setConfirm(null)}
        title="Isentar fatura"
        icon="shield"
        confirmLabel="Isentar fatura"
        message="A fatura fica marcada como isenta pelo gestor, sem cobrança do motorista."
        onConfirm={() => {
          dispatch({ type: 'WAIVE_INVOICE', id: vehicle.id });
          notify(`Fatura de ${vehicle.plate} isentada (demo).`);
        }}
      />
      <KConfirmModal
        open={confirm === 'cancel'}
        onClose={() => setConfirm(null)}
        title={`Cancelar fatura de ${vehicle.plate}?`}
        icon="trash"
        danger
        confirmLabel="Cancelar fatura"
        message="A fatura é zerada e sai do total em aberto do fechamento semanal."
        onConfirm={() => {
          dispatch({ type: 'CANCEL_INVOICE', id: vehicle.id });
          notify(`Fatura de ${vehicle.plate} cancelada (demo).`);
        }}
      />

      <KDetailSheet
        open={editing}
        onClose={() => setEditing(false)}
        eyebrow={`${vehicle.plate} · ajuste`}
        title="Editar fatura"
      >
        <form
          className="kv-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            saveEdit();
          }}
        >
          <label className="kv-field">
            <span>Valor da fatura (R$)</span>
            <input
              className="kv-input"
              inputMode="decimal"
              value={draft.amount}
              onChange={(event) => setDraft({ ...draft, amount: event.target.value })}
              aria-invalid={errors.amount ? true : undefined}
            />
            {errors.amount ? <small className="kv-field-error">{errors.amount}</small> : null}
          </label>
          <label className="kv-field">
            <span>Situação</span>
            <select
              className="kv-input"
              value={draft.billing}
              onChange={(event) =>
                setDraft({ ...draft, billing: event.target.value as BillingStatus })
              }
            >
              <option value="pago">Pago</option>
              <option value="pendente">Pendente</option>
              <option value="atrasado">Atrasado</option>
            </select>
          </label>
          <label className="kv-field">
            <span>Observação</span>
            <input
              className="kv-input"
              value={draft.note}
              onChange={(event) => setDraft({ ...draft, note: event.target.value })}
              placeholder="Ex.: acordo de pagamento na sexta"
            />
          </label>
          <p className="kv-note">
            <Icon name="receipt" size={13} /> A situação da fatura é atualizada em {BILLING_LABEL[vehicle.billing]}.
          </p>
          <div className="kv-form-actions">
            <KButton variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </KButton>
            <KButton variant="primary" type="submit" icon="check">
              Salvar ajuste
            </KButton>
          </div>
        </form>
      </KDetailSheet>
    </div>
  );
}
