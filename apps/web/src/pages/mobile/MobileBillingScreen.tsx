/**
 * Konze Mobile — Tela Cobranças (mockups 06/08/09/13)
 * Resumo do fechamento, faturas da semana com Cobrar PIX, menu de opções de cobrança
 * (QR PIX, lembrete WhatsApp, pagamento manual, prorrogar, dar baixa) e atalhos
 * para caução, 26ª semana grátis, quilometragem excedente e lucro por placa.
 */

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { useToast } from '../../app/MobileAppShell';
import { summarizeFleet, type DemoVehicle, type PaymentMethod } from '../../demo/data';
import {
  INVOICE_LABEL,
  formatBRL,
  formatCentsInput,
  invoiceBadge,
  nextSaturdayLabel,
  parseBRLToCents,
} from '../../demo/format';
import {
  validatePaymentAmount,
  type FieldErrors,
} from '../../demo/operations';
import { useDemoStore } from '../../demo/store';
import { Icon, type IconName } from '../../shared/components/Icon';
import {
  KButton,
  KConfirmModal,
  KDetailSheet,
  KEmptyState,
  KProgress,
  KSheetBlock,
  KSheetRow,
} from '../../shared/components/mobile-components';
import {
  ActionSheet,
  PixBaseModal,
  VehicleSummary,
  useThreadQuickAction,
  type ActionItem,
} from './m-ui';

type BillingModal =
  | { kind: 'actions'; id: string }
  | { kind: 'pix'; id: string }
  | { kind: 'pay'; id: string }
  | { kind: 'postpone'; id: string }
  | { kind: 'waive'; id: string }
  | { kind: 'cancel'; id: string }
  | { kind: 'settle'; id: string }
  | { kind: 'summary' }
  | null;

type BillingFilter = 'todas' | 'abertas' | 'pagas';

const QUICK_LINKS: readonly { to: string; label: string; hint: string; icon: IconName; tone: string }[] = [
  { to: '/app/operacao/caucao', label: 'Caução', hint: '9 parcelas', icon: 'shield', tone: 'green' },
  { to: '/app/operacao/fidelidade', label: '26ª semana', hint: 'placar grátis', icon: 'sparkle', tone: 'wine' },
  { to: '/app/operacao/quilometragem', label: 'KM excedente', hint: 'R$ 0,88/km', icon: 'car', tone: 'amber' },
  { to: '/app/operacao/lucro', label: 'Lucro', hint: 'por placa', icon: 'chart', tone: 'info' },
];

function invoiceTone(vehicle: DemoVehicle): 'ok' | 'warn' | 'info' {
  if (vehicle.billing === 'pago') return 'ok';
  if (vehicle.billing === 'atrasado') return 'warn';
  return 'info';
}

export function MobileBillingScreen() {
  const navigate = useNavigate();
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const quickAction = useThreadQuickAction();
  const [modal, setModal] = useState<BillingModal>(null);
  const [filter, setFilter] = useState<BillingFilter>('todas');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('PIX');
  const [payAmount, setPayAmount] = useState('');
  const [payErrors, setPayErrors] = useState<FieldErrors>({});
  const [postponeDays, setPostponeDays] = useState('7');
  const [postponeError, setPostponeError] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const summary = useMemo(() => summarizeFleet(state.vehicles), [state.vehicles]);
  const billable = useMemo(
    () =>
      state.vehicles.filter((vehicle) => {
        if (vehicle.billingAmountCents <= 0) return false;
        if (filter === 'abertas') return vehicle.billing !== 'pago';
        if (filter === 'pagas') return vehicle.billing === 'pago';
        return true;
      }),
    [state.vehicles, filter],
  );

  const active =
    modal && modal.kind !== 'summary'
      ? (state.vehicles.find((vehicle) => vehicle.id === modal.id) ?? null)
      : null;

  const closeModal = () => setModal(null);

  const openManualPayment = (vehicle: DemoVehicle) => {
    setPayMethod(vehicle.paidVia ?? 'PIX');
    setPayAmount(formatCentsInput(vehicle.billingAmountCents));
    setPayErrors({});
    setModal({ kind: 'pay', id: vehicle.id });
  };

  const openPostpone = (vehicle: DemoVehicle) => {
    setPostponeDays('7');
    setPostponeError(null);
    setModal({ kind: 'postpone', id: vehicle.id });
  };

  const submitManualPayment = () => {
    if (!active) return;
    const nextErrors = validatePaymentAmount(payAmount);
    setPayErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    const cents = parseBRLToCents(payAmount);
    dispatch({ type: 'REGISTER_PAYMENT', id: active.id, method: payMethod, amountCents: cents });
    notify(
      `Pagamento de ${formatBRL(cents)} registrado para ${active.driver || active.plate} (${payMethod}).`,
    );
    setModal(null);
  };

  const submitPostpone = () => {
    if (!active) return;
    const days = Number(postponeDays);
    if (!Number.isInteger(days) || days < 1 || days > 30) {
      setPostponeError('Informe um número inteiro de 1 a 30 dias.');
      return;
    }
    dispatch({ type: 'POSTPONE_INVOICE', id: active.id, days });
    notify(`Vencimento de ${active.plate} prorrogado por ${days} dias (demo).`);
    setModal(null);
  };

  const sendReminder = (vehicle: DemoVehicle) => {
    const thread = state.threads.find(
      (item) => item.plate === vehicle.plate || item.driver === vehicle.driver,
    );
    if (!thread) {
      dispatch({
        type: 'ADD_ACTIVITY',
        text: `Lembrete de cobrança enviado para ${vehicle.driver || vehicle.plate} · ${vehicle.plate}`,
        tone: 'info',
      });
      notify(`Lembrete enviado para ${vehicle.driver || vehicle.plate} (demo).`);
      return;
    }
    setSendingId(vehicle.id);
    window.setTimeout(() => {
      quickAction(thread.id, vehicle.billing === 'pago' ? 'message' : 'reminder');
      setSendingId(null);
    }, 450);
  };

  const invoiceActions = (vehicle: DemoVehicle): ActionItem[] => [
    {
      id: 'pix',
      icon: 'qr',
      label: 'Gerar QR Code PIX',
      description: 'Abre a cobrança com QR Code e chave PIX copiável',
      onSelect: () => setModal({ kind: 'pix', id: vehicle.id }),
    },
    {
      id: 'reminder',
      icon: 'send',
      label: 'Enviar lembrete via WhatsApp',
      description: `Mensagem automática para ${vehicle.driver || vehicle.plate}`,
      onSelect: () => sendReminder(vehicle),
    },
    {
      id: 'manual',
      icon: 'wallet',
      label: 'Registrar pagamento manual',
      description: vehicle.billing === 'pago' ? 'Ajustar valor e forma já registrados' : 'Dar baixa total informando forma e valor',
      onSelect: () => openManualPayment(vehicle),
    },
    {
      id: 'postpone',
      icon: 'clock',
      label: 'Prorrogar vencimento',
      description: 'Adia o fechamento e avisa o motorista',
      onSelect: () => openPostpone(vehicle),
    },
    {
      id: 'settle',
      icon: 'check',
      label: 'Dar baixa na fatura',
      description:
        vehicle.billing === 'pago' ? 'Fatura já quitada' : 'Quitar a fatura como paga via PIX',
      tone: 'ok',
      onSelect: () => {
        if (vehicle.billing === 'pago') {
          notify(`${vehicle.plate} já está com a fatura paga.`);
        } else {
          setModal({ kind: 'settle', id: vehicle.id });
        }
      },
    },
    {
      id: 'detail',
      icon: 'fileText',
      label: 'Ver detalhes da fatura',
      description: 'Histórico, caução e vínculo com o veículo',
      onSelect: () => navigate(`/app/cobrancas/${vehicle.id}`),
    },
  ];

  return (
    <div className="m-screen kv-screen">
      <header className="kv-head">
        <div>
          <span className="kv-eyebrow">Financeiro</span>
          <h1 className="kv-title">
            Cobranças <small>• Sábado</small>
          </h1>
        </div>
        <span className="kv-date-chip">
          <Icon name="clock" size={13} /> {nextSaturdayLabel()}
        </span>
      </header>

      {/* ---------- Resumo do fechamento ---------- */}
      <section className="kv-billing-hero" aria-label="Resumo do fechamento semanal">
        <button
          type="button"
          className="kv-billing-main"
          onClick={() => setModal({ kind: 'summary' })}
        >
          <span className="kv-billing-open">
            <strong>{formatBRL(summary.openCents)}</strong>
            <small>em aberto</small>
          </span>
          <span className="kv-billing-caption">
            Fechamento semanal • {summary.openCount} de {summary.totalVehicles} veículos
          </span>
          <KProgress
            value={summary.paidPercent}
            tone="green"
            label={`${summary.paidPercent}% recebido`}
          />
          <span className="kv-billing-legend">
            <span>
              Recebido <strong>{formatBRL(summary.paidCents)}</strong>
            </span>
            <span>
              Faturado <strong>{formatBRL(summary.billedCents)}</strong>
            </span>
          </span>
        </button>
      </section>

      {/* ---------- Atalhos operacionais ---------- */}
      <nav className="kv-quick-grid" aria-label="Atalhos financeiros">
        {QUICK_LINKS.map((link) => (
          <button
            key={link.to}
            type="button"
            className="kv-quick-card"
            onClick={() => navigate(link.to)}
          >
            <span className={`kv-quick-icon kv-quick-${link.tone}`}>
              <Icon name={link.icon} size={18} />
            </span>
            <strong>{link.label}</strong>
            <small>{link.hint}</small>
          </button>
        ))}
      </nav>

      {/* ---------- Filtros ---------- */}
      <div className="kv-section-head">
        <h2>Fechamento semanal</h2>
        <span>
          {billable.length} {billable.length === 1 ? 'fatura' : 'faturas'}
        </span>
      </div>
      <div className="kv-chips" role="tablist" aria-label="Filtrar faturas">
        {(['todas', 'abertas', 'pagas'] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={filter === item}
            className={`kv-chip${filter === item ? ' is-active' : ''}`}
            onClick={() => setFilter(item)}
          >
            {item === 'todas' ? 'Todas' : item === 'abertas' ? 'Em aberto' : 'Pagas'}
          </button>
        ))}
      </div>

      {/* ---------- Faturas ---------- */}
      <div className="kv-list">
        {billable.map((vehicle) => {
          const tone = invoiceTone(vehicle);
          const open = vehicle.billing !== 'pago';
          const sending = sendingId === vehicle.id;
          return (
            <article
              key={vehicle.id}
              className={`kv-invoice-card kv-invoice-${tone}`}
              role="button"
              tabIndex={0}
              aria-label={`${vehicle.driver || vehicle.model}, ${vehicle.model}, ${formatBRL(vehicle.billingAmountCents)}, ${INVOICE_LABEL[vehicle.billing]}. Abrir opções de cobrança`}
              onClick={() => setModal({ kind: 'actions', id: vehicle.id })}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setModal({ kind: 'actions', id: vehicle.id });
                }
              }}
            >
              <div className="kv-invoice-top">
                <span className={`kv-avatar kv-avatar-${tone}`}>
                  {(vehicle.driver || vehicle.model).slice(0, 1).toUpperCase()}
                </span>
                <div className="kv-invoice-who">
                  <strong>{vehicle.driver || vehicle.model}</strong>
                  <small>{vehicle.model}</small>
                </div>
                <strong className="kv-invoice-amount">
                  {formatBRL(vehicle.billingAmountCents)}
                </strong>
              </div>
              <div className="kv-invoice-bottom">
                <span className={`kv-invoice-note kv-tone-text-${tone}`}>
                  {vehicle.billingNote}
                </span>
                {open ? (
                  <button
                    type="button"
                    className="kv-cta kv-cta-pix"
                    disabled={sending}
                    onClick={(event) => {
                      event.stopPropagation();
                      setModal({ kind: 'pix', id: vehicle.id });
                    }}
                  >
                    <Icon name="qr" size={14} /> {sending ? 'Enviando...' : 'Cobrar PIX'}
                  </button>
                ) : (
                  <span className={`kv-badge kv-badge-${tone}`}>{invoiceBadge(vehicle)}</span>
                )}
              </div>
            </article>
          );
        })}

        {billable.length === 0 ? (
          <KEmptyState
            icon="receipt"
            title="Nenhuma fatura neste filtro"
            subtitle="Troque o filtro para ver as demais cobranças da semana."
            action={
              <KButton variant="outline" size="sm" onClick={() => setFilter('todas')}>
                Ver todas
              </KButton>
            }
          />
        ) : null}
      </div>

      {/* ---------- Menu de opções de cobrança (mockup 09) ---------- */}
      <ActionSheet
        open={modal?.kind === 'actions' && active !== null}
        onClose={closeModal}
        eyebrow={`Opções de Cobrança • ${active?.driver ?? ''}`}
        title={active ? `${active.model} - ${formatBRL(active.billingAmountCents)}` : ''}
        header={active ? <VehicleSummary vehicle={active} /> : null}
        actions={active ? invoiceActions(active) : []}
      />

      {/* ---------- Modal Cobrança PIX (mockup 08) ---------- */}
      <PixBaseModal
        open={modal?.kind === 'pix' && active !== null}
        onClose={closeModal}
        title="Cobrança PIX"
        amount={active?.billingAmountCents ?? 0}
        vehicle={active}
      />

      {/* ---------- Registrar pagamento manual ---------- */}
      <KDetailSheet
        open={modal?.kind === 'pay' && active !== null}
        onClose={closeModal}
        eyebrow={active ? `${active.plate} · ${active.model}` : 'Cobrança'}
        title="Registrar pagamento manual"
      >
        <form
          className="kv-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submitManualPayment();
          }}
        >
          <div className="kv-pay-summary">
            <span>{active?.driver || active?.model}</span>
            <strong>{active ? formatBRL(active.billingAmountCents) : ''}</strong>
          </div>
          <label className="kv-field">
            <span>Valor recebido (R$)</span>
            <input
              className="kv-input"
              inputMode="decimal"
              value={payAmount}
              onChange={(event) => setPayAmount(event.target.value)}
              placeholder="1.150,00"
              aria-invalid={payErrors.amount ? true : undefined}
            />
            {payErrors.amount ? <small className="kv-field-error">{payErrors.amount}</small> : null}
          </label>
          <label className="kv-field">
            <span>Forma de pagamento</span>
            <select
              className="kv-input"
              value={payMethod}
              onChange={(event) => setPayMethod(event.target.value as PaymentMethod)}
            >
              <option value="PIX">PIX</option>
              <option value="Cartão">Cartão</option>
              <option value="Dinheiro">Dinheiro</option>
            </select>
          </label>
          <p className="kv-note">
            <Icon name="shield" size={13} /> O pagamento manual dá baixa total na fatura com
            registro na atividade recente.
          </p>
          <div className="kv-form-actions">
            <KButton variant="ghost" onClick={closeModal}>
              Cancelar
            </KButton>
            <KButton variant="primary" type="submit" icon="check">
              Registrar pagamento
            </KButton>
          </div>
        </form>
      </KDetailSheet>

      {/* ---------- Prorrogar vencimento ---------- */}
      <KDetailSheet
        open={modal?.kind === 'postpone' && active !== null}
        onClose={closeModal}
        eyebrow={active ? `${active.plate} · ${active.driver || active.model}` : 'Cobrança'}
        title="Prorrogar vencimento"
      >
        <form
          className="kv-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submitPostpone();
          }}
        >
          <p className="kv-body-text">
            A fatura de <strong>{active ? formatBRL(active.billingAmountCents) : ''}</strong>{' '}
            passa a vencer em novos dias e o status fica pendente até o novo prazo.
          </p>
          <label className="kv-field">
            <span>Prorrogar por quantos dias?</span>
            <input
              className="kv-input"
              type="number"
              min={1}
              max={30}
              value={postponeDays}
              onChange={(event) => setPostponeDays(event.target.value)}
              aria-invalid={postponeError ? true : undefined}
            />
            {postponeError ? <small className="kv-field-error">{postponeError}</small> : null}
          </label>
          <div className="kv-form-actions">
            <KButton variant="ghost" onClick={closeModal}>
              Cancelar
            </KButton>
            <KButton variant="primary" type="submit" icon="clock">
              Prorrogar vencimento
            </KButton>
          </div>
        </form>
      </KDetailSheet>

      {/* ---------- Confirmações: baixa, isentar, cancelar ---------- */}
      <KConfirmModal
        open={modal?.kind === 'settle' && active !== null}
        onClose={closeModal}
        title="Dar baixa na fatura"
        icon="check"
        confirmLabel="Confirmar baixa"
        message={
          active
            ? `Fatura de ${formatBRL(active.billingAmountCents)} de ${active.driver || active.model} (${active.plate}) marcada como paga via PIX.`
            : ''
        }
        onConfirm={() => {
          if (!active) return;
          dispatch({ type: 'REGISTER_PAYMENT', id: active.id, method: 'PIX' });
          notify(`Baixa registrada para ${active.plate} (demo).`);
        }}
      />
      <KConfirmModal
        open={modal?.kind === 'waive' && active !== null}
        onClose={closeModal}
        title="Isentar fatura"
        icon="shield"
        confirmLabel="Isentar fatura"
        message="A fatura fica marcada como isenta pelo gestor, sem cobrança do motorista."
        onConfirm={() => {
          if (!active) return;
          dispatch({ type: 'WAIVE_INVOICE', id: active.id });
          notify(`Fatura de ${active.plate} isentada (demo).`);
        }}
      />
      <KConfirmModal
        open={modal?.kind === 'cancel' && active !== null}
        onClose={closeModal}
        danger
        title="Cancelar fatura"
        icon="x"
        confirmLabel="Cancelar fatura"
        message="A fatura é zerada e sai do total em aberto do fechamento semanal."
        onConfirm={() => {
          if (!active) return;
          dispatch({ type: 'CANCEL_INVOICE', id: active.id });
          notify(`Fatura de ${active.plate} cancelada (demo).`);
        }}
      />

      {/* ---------- Resumo da semana ---------- */}
      <KDetailSheet
        open={modal?.kind === 'summary'}
        onClose={closeModal}
        eyebrow="Financeiro"
        title="Resumo da semana"
        footer={
          <>
            <KButton variant="ghost" onClick={closeModal}>
              Fechar
            </KButton>
            <KButton
              variant="outline"
              icon="chart"
              onClick={() => navigate('/app/operacao/lucro')}
            >
              Lucro por placa
            </KButton>
          </>
        }
      >
        <KSheetBlock title="Fechamento de sábado">
          <KSheetRow label="Total faturado" value={formatBRL(summary.billedCents)} hint={`${summary.totalVehicles} veículos na frota`} />
          <KSheetRow label="Recebido" value={formatBRL(summary.paidCents)} hint={`${summary.paidCount} faturas pagas`} />
          <KSheetRow label="Em aberto" value={formatBRL(summary.openCents)} hint={`${summary.openCount} veículos`} />
          <KSheetRow label="Recebimento" value={`${summary.paidPercent}%`} hint="meta: 100% até sábado 18h" />
        </KSheetBlock>
        <KSheetBlock title="Indicadores operacionais">
          <KSheetRow label="Bateria média da frota" value={`${summary.batteryAverage}%`} />
          <KSheetRow label="Fotos do painel" value={`${summary.photosReceived}/${summary.totalVehicles}`} hint={`${summary.photosPending} pendentes`} />
          <KSheetRow label="Caução média" value={`${summary.depositPaidAverage}%`} hint="9 parcelas por veículo" />
          <KSheetRow label="Elegíveis à 26ª semana" value={`${summary.loyaltyEligible} motoristas`} />
          <KSheetRow label="Bloqueados" value={`${summary.blockedCount} veículos`} />
          <KSheetRow label="Lucro líquido previsto" value={formatBRL(summary.netCents)} hint={`custos ${formatBRL(summary.costCents)}`} />
        </KSheetBlock>
        <div className="kv-sheet-links">
          <button type="button" className="kv-link-row" onClick={() => { closeModal(); navigate('/app/operacao/caucao'); }}>
            <Icon name="shield" size={16} /> Controle de Caução <Icon name="chevronRight" size={15} />
          </button>
          <button type="button" className="kv-link-row" onClick={() => { closeModal(); navigate('/app/operacao/fidelidade'); }}>
            <Icon name="sparkle" size={16} /> Placar 26ª Semana Grátis <Icon name="chevronRight" size={15} />
          </button>
          <button type="button" className="kv-link-row" onClick={() => { closeModal(); navigate('/app/operacao/quilometragem'); }}>
            <Icon name="car" size={16} /> Quilometragem e Excedente <Icon name="chevronRight" size={15} />
          </button>
        </div>
      </KDetailSheet>
    </div>
  );
}
