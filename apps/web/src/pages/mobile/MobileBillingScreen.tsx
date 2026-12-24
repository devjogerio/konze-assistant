import { useState } from 'react';

import { useToast } from '../../app/MobileAppShell';
import {
  DEMO_VEHICLES,
  DEPOSIT_INSTALLMENT_CENTS,
  DEPOSIT_INSTALLMENTS,
  WEEKLY_AMOUNT_CENTS,
  type DemoVehicle,
  summarizeFleet,
} from '../../demo/data';
import { BILLING_LABEL, formatBRL, formatKm } from '../../demo/format';
import { Icon } from '../../shared/components/Icon';
import {
  ConfirmModal,
  DetailSheet,
  FormField,
  FormModal,
  SelectModal,
  SheetBlock,
  SheetRow,
  type SelectOption,
} from './m-modals';
import { ProgressBar, ScreenHeader, SectionTitle, StatusPill, type Tone } from './screen-parts';

const BILLING_TONE: Record<DemoVehicle['billing'], Tone> = {
  pago: 'ok',
  pendente: 'info',
  atrasado: 'warn',
};

type BillingModal =
  | { kind: 'summary' }
  | { kind: 'invoice'; vehicle: DemoVehicle }
  | { kind: 'pay'; vehicle: DemoVehicle }
  | { kind: 'edit'; vehicle: DemoVehicle }
  | { kind: 'waive'; vehicle: DemoVehicle }
  | { kind: 'cancel'; vehicle: DemoVehicle }
  | { kind: 'deposit' }
  | { kind: 'deposit-select' }
  | { kind: 'deposit-confirm'; plate: string }
  | { kind: 'loyalty' }
  | { kind: 'loyalty-send' }
  | null;

/** Cobranças no app: fechamento, faturas, caução e fidelidade com detalhes e ações. */
export function MobileBillingScreen() {
  const notify = useToast();
  const summary = summarizeFleet();
  const eligible = DEMO_VEHICLES.filter((vehicle) => vehicle.loyaltyWeeks >= 25);
  const depositTotalCents = DEPOSIT_INSTALLMENT_CENTS * DEPOSIT_INSTALLMENTS;
  const [modal, setModal] = useState<BillingModal>(null);
  const donutStyle = {
    background: `conic-gradient(var(--lime) ${summary.paidPercent * 3.6}deg, rgba(255,255,255,0.12) 0deg)`,
  };

  const active =
    modal?.kind === 'invoice' || modal?.kind === 'pay' || modal?.kind === 'edit' || modal?.kind === 'waive' || modal?.kind === 'cancel'
      ? modal.vehicle
      : null;

  const vehicleOption = (vehicle: DemoVehicle): SelectOption => ({
    id: vehicle.id,
    label: `${vehicle.plate} · ${vehicle.driver}`,
    description: `Caução ${vehicle.depositPaid}/${DEPOSIT_INSTALLMENTS} parcelas pagas`,
  });

  return (
    <div className="m-screen">
      <ScreenHeader eyebrow="Financeiro" title="Cobranças">
        <StatusPill tone="ok">Sábado · 26/12</StatusPill>
      </ScreenHeader>

      <section className="m-hero m-billing-hero" aria-label="Resumo financeiro da semana">
        <button
          type="button"
          className="m-donut"
          style={donutStyle}
          role="img"
          aria-label={`${summary.paidPercent}% recebido — abrir detalhes`}
          onClick={() => setModal({ kind: 'summary' })}
        >
          <span>
            <strong>{summary.paidPercent}%</strong>
            <small>recebido</small>
          </span>
        </button>
        <div className="m-billing-legend">
          <button type="button" className="m-legend-item" onClick={() => setModal({ kind: 'summary' })}>
            <small>Recebido</small>
            <strong>{formatBRL(summary.paidCents)}</strong>
          </button>
          <button type="button" className="m-legend-item" onClick={() => setModal({ kind: 'summary' })}>
            <small>Em aberto</small>
            <strong>{formatBRL(summary.openCents)}</strong>
          </button>
          <button type="button" className="m-legend-item" onClick={() => setModal({ kind: 'summary' })}>
            <small>Total da semana</small>
            <strong>{formatBRL(summary.billedCents)}</strong>
          </button>
        </div>
      </section>

      <SectionTitle aside={`${DEMO_VEHICLES.length} faturas`}>Faturas da semana</SectionTitle>
      <div className="m-list">
        {DEMO_VEHICLES.map((vehicle) => (
          <article className="m-card m-invoice" key={vehicle.id}>
            <button
              type="button"
              className="m-invoice-main"
              onClick={() => setModal({ kind: 'invoice', vehicle })}
            >
              <span className="m-plate">{vehicle.plate}</span>
              <div>
                <strong>{vehicle.driver}</strong>
                <small>{vehicle.model}</small>
              </div>
            </button>
            <div className="m-invoice-side">
              <strong>{formatBRL(WEEKLY_AMOUNT_CENTS)}</strong>
              <StatusPill tone={BILLING_TONE[vehicle.billing]}>
                {BILLING_LABEL[vehicle.billing]}
              </StatusPill>
            </div>
            {vehicle.billing !== 'pago' ? (
              <button
                type="button"
                className="m-button m-button-soft m-invoice-action"
                onClick={() => setModal({ kind: 'invoice', vehicle })}
              >
                <Icon name="send" size={15} />{' '}
                {vehicle.billing === 'atrasado' ? 'Cobrar atraso' : 'Enviar lembrete'}
              </button>
            ) : null}
          </article>
        ))}
      </div>

      <SectionTitle>Caução</SectionTitle>
      <article className="m-card">
        <button
          type="button"
          className="m-meter"
          onClick={() => setModal({ kind: 'deposit' })}
        >
          <div className="m-meter-head">
            <span>
              9 parcelas de {formatBRL(DEPOSIT_INSTALLMENT_CENTS)} · {formatBRL(depositTotalCents)}{' '}
              por veículo
            </span>
            <strong>{summary.depositPaidAverage}%</strong>
          </div>
          <ProgressBar value={summary.depositPaidAverage} tone="lime" label="Caução média da frota" />
        </button>
        <div className="m-tags m-tags-spaced">
          {DEMO_VEHICLES.slice(0, 3).map((vehicle) => (
            <StatusPill key={vehicle.id} tone="muted">
              {vehicle.plate} · {vehicle.depositPaid}/{DEPOSIT_INSTALLMENTS}
            </StatusPill>
          ))}
          <StatusPill tone="muted">+{DEMO_VEHICLES.length - 3} veículos</StatusPill>
        </div>
        <p className="m-inline-note">
          Devolução e uso da caução seguem o contrato e passam por análise da Konze.
        </p>
      </article>

      <SectionTitle aside={`${eligible.length} elegíveis`}>26ª semana grátis</SectionTitle>
      <article className="m-card">
        <button type="button" className="m-card-button" onClick={() => setModal({ kind: 'loyalty' })}>
          <p className="m-card-text">
            Motoristas com 25 semanas consecutivas em dia liberam a 26ª semana sem cobrança.
          </p>
          <div className="m-list m-list-tight">
            {DEMO_VEHICLES.slice(0, 4).map((vehicle) => (
              <div className="m-loyalty-row" key={vehicle.id}>
                <span className="m-plate">{vehicle.plate}</span>
                <span className="m-loyalty-name">{vehicle.driver}</span>
                {vehicle.loyaltyWeeks >= 25 ? (
                  <StatusPill tone="ok">Semana 26 liberada</StatusPill>
                ) : (
                  <small className="m-loyalty-weeks">{vehicle.loyaltyWeeks}/25 semanas</small>
                )}
              </div>
            ))}
          </div>
          <p className="m-inline-note">
            +{DEMO_VEHICLES.length - 4} motoristas no placar completo · toque para ver.
          </p>
        </button>
      </article>

      {/* ---------- Resumo financeiro completo ---------- */}
      <DetailSheet
        open={modal?.kind === 'summary'}
        onClose={() => setModal(null)}
        eyebrow="Financeiro"
        title="Resumo da semana"
        pill={<StatusPill tone="ok">{summary.paidPercent}% recebido</StatusPill>}
        footer={
          <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
            Fechar
          </button>
        }
      >
        <SheetBlock title="Fechamento de sábado">
          <SheetRow label="Total faturado" value={formatBRL(summary.billedCents)} />
          <SheetRow label="Recebido" value={formatBRL(summary.paidCents)} hint={`${summary.paidCount} faturas`} />
          <SheetRow label="Em aberto" value={formatBRL(summary.openCents)} hint={`${summary.openCount} veículos`} />
          <SheetRow label="Vencimento" value="sábado · 26/12/2026" hint="lembrete na quinta" />
        </SheetBlock>
        <SheetBlock title="Faturas em aberto">
          {DEMO_VEHICLES.filter((vehicle) => vehicle.billing !== 'pago').map((vehicle) => (
            <SheetRow
              key={vehicle.id}
              label={`${vehicle.plate} · ${vehicle.driver}`}
              value={formatBRL(WEEKLY_AMOUNT_CENTS)}
              hint={BILLING_LABEL[vehicle.billing]}
            />
          ))}
        </SheetBlock>
        <p className="m-inline-note">
          Reexecução do fechamento não duplica nem altera fatura paga (idempotência por competência,
          KZ-401/KZ-402).
        </p>
      </DetailSheet>

      {/* ---------- Detalhe da fatura ---------- */}
      <DetailSheet
        open={active !== null && modal?.kind === 'invoice'}
        onClose={() => setModal(null)}
        eyebrow={`${active?.plate ?? ''} · ${active?.model ?? ''}`}
        title={`Fatura · ${active?.driver ?? ''}`}
        pill={active ? <StatusPill tone={BILLING_TONE[active.billing]}>{BILLING_LABEL[active.billing]}</StatusPill> : null}
        footer={
          active ? (
            <>
              <button
                type="button"
                className="m-button m-button-ghost"
                onClick={() => setModal({ kind: 'edit', vehicle: active })}
              >
                Editar
              </button>
              <button
                type="button"
                className="m-button m-button-ghost"
                onClick={() => setModal({ kind: 'waive', vehicle: active })}
              >
                Isentar
              </button>
              {active.billing !== 'pago' ? (
                <button
                  type="button"
                  className="m-button m-button-forest"
                  onClick={() => setModal({ kind: 'pay', vehicle: active })}
                >
                  <Icon name="check" size={15} /> Dar baixa
                </button>
              ) : null}
              <button
                type="button"
                className="m-button m-button-danger"
                onClick={() => setModal({ kind: 'cancel', vehicle: active })}
              >
                Cancelar
              </button>
            </>
          ) : null
        }
      >
        {active ? (
          <>
            <SheetBlock title="Dados da fatura">
              <SheetRow label="Competência" value="semana de 21–26/12/2026" />
              <SheetRow label="Valor" value={formatBRL(WEEKLY_AMOUNT_CENTS)} hint="semanal por veículo" />
              <SheetRow label="Situação" value={BILLING_LABEL[active.billing]} />
              <SheetRow label="Forma de baixa" value="PIX com conferência humana" hint="ou baixa manual auditada" />
            </SheetBlock>
            <SheetBlock title="Motorista e veículo">
              <SheetRow label="Motorista" value={active.driver} />
              <SheetRow label="Km na semana" value={formatKm(active.kmWeek)} hint="franja de 1.800 km" />
              <SheetRow
                label="Caução"
                value={`${active.depositPaid}/${DEPOSIT_INSTALLMENTS} parcelas`}
              />
              <SheetRow
                label="Fidelidade"
                value={`${Math.min(active.loyaltyWeeks, 25)}/25 semanas`}
                hint={active.loyaltyWeeks >= 25 ? '26ª semana grátis liberada' : 'em andamento'}
              />
            </SheetBlock>
            <p className="m-inline-note">
              Fatura emitida não muda de valor; correção gera ajuste auditado (ADR 0002).
            </p>
          </>
        ) : null}
      </DetailSheet>

      {/* ---------- Ações da fatura ---------- */}
      <ConfirmModal
        open={modal?.kind === 'pay' && active !== null}
        onClose={() => setModal(null)}
        title="Dar baixa na fatura"
        icon="check"
        confirmLabel="Confirmar baixa"
        message={`Fatura de ${formatBRL(WEEKLY_AMOUNT_CENTS)} de ${active?.driver ?? ''} (${active?.plate ?? ''}) será paga com trilha de auditoria.`}
        onConfirm={() => notify('Demonstração: baixa confirmada com auditoria (fictícia).')}
      />
      <FormModal
        open={modal?.kind === 'edit' && active !== null}
        onClose={() => setModal(null)}
        eyebrow={`${active?.plate ?? ''} · ajuste`}
        title="Editar fatura"
        submitLabel="Salvar ajuste"
        onSubmit={() => notify('Demonstração: ajuste registrado com auditoria (fictício).')}
      >
        <FormField label="Valor (R$)">
          <input name="amount" type="number" step="0.01" defaultValue="1150.00" required />
        </FormField>
        <FormField label="Motivo do ajuste">
          <select name="reason" defaultValue="correcao">
            <option value="correcao">Correção de valor</option>
            <option value="desconto">Desconto autorizado</option>
            <option value="acordo">Acordo de pagamento</option>
          </select>
        </FormField>
        <FormField label="Observação">
          <textarea name="note" placeholder="Descreva o motivo do ajuste (fica na trilha de auditoria)" />
        </FormField>
      </FormModal>
      <ConfirmModal
        open={modal?.kind === 'waive' && active !== null}
        onClose={() => setModal(null)}
        title="Isentar fatura"
        icon="shield"
        confirmLabel="Isentar com registro"
        message={`Isenção da fatura de ${active?.driver ?? ''} exige justificativa e fica registrada na auditoria (regra [V] do contrato).`}
        onConfirm={() => notify('Demonstração: isenção registrada na auditoria (fictícia).')}
      />
      <ConfirmModal
        open={modal?.kind === 'cancel' && active !== null}
        onClose={() => setModal(null)}
        title={`Cancelar fatura de ${active?.plate ?? ''}?`}
        icon="alert"
        danger
        confirmLabel="Cancelar fatura"
        message="A fatura seria cancelada com ajuste auditado; o histórico original permanece para conferência."
        onConfirm={() => notify('Demonstração: fatura cancelada com auditoria (fictícia).')}
      />

      {/* ---------- Caução ---------- */}
      <DetailSheet
        open={modal?.kind === 'deposit'}
        onClose={() => setModal(null)}
        eyebrow="Financeiro"
        title="Caução da frota"
        pill={<StatusPill tone="muted">{summary.depositPaidAverage}% acumulado</StatusPill>}
        footer={
          <>
            <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
              Fechar
            </button>
            <button
              type="button"
              className="m-button m-button-forest"
              onClick={() => setModal({ kind: 'deposit-select' })}
            >
              <Icon name="plus" size={15} /> Registrar parcela
            </button>
          </>
        }
      >
        <SheetBlock title="Regra do contrato">
          <SheetRow label="Parcelas" value={`9 × ${formatBRL(DEPOSIT_INSTALLMENT_CENTS)}`} />
          <SheetRow label="Total por veículo" value={formatBRL(depositTotalCents)} />
          <SheetRow label="Vinculação" value="junto ao fechamento semanal" hint="KZ-411/KZ-412" />
        </SheetBlock>
        <SheetBlock title="Progresso por veículo">
          {DEMO_VEHICLES.map((vehicle) => (
            <div className="m-sheet-progress" key={vehicle.id}>
              <div className="m-meter-head">
                <span>
                  {vehicle.plate} · {vehicle.driver}
                </span>
                <strong>
                  {vehicle.depositPaid}/{DEPOSIT_INSTALLMENTS}
                </strong>
              </div>
              <ProgressBar
                value={(vehicle.depositPaid / DEPOSIT_INSTALLMENTS) * 100}
                tone="lime"
                label={`Caução de ${vehicle.plate}`}
              />
            </div>
          ))}
        </SheetBlock>
        <p className="m-inline-note">
          Quitação e devolução passam por análise da Konze; saldo devedor é cobrado no fechamento.
        </p>
      </DetailSheet>
      <SelectModal
        open={modal?.kind === 'deposit-select'}
        onClose={() => setModal(null)}
        eyebrow="Caução"
        title="Registrar parcela de qual veículo?"
        options={DEMO_VEHICLES.filter(
          (vehicle) => vehicle.depositPaid < DEPOSIT_INSTALLMENTS,
        ).map(vehicleOption)}
        onSelect={(option) => setModal({ kind: 'deposit-confirm', plate: option.label })}
      />
      <ConfirmModal
        open={modal?.kind === 'deposit-confirm'}
        onClose={() => setModal(null)}
        title="Registrar parcela da caução"
        icon="check"
        confirmLabel="Registrar"
        message={`Parcela de ${formatBRL(DEPOSIT_INSTALLMENT_CENTS)} registrada para ${modal?.kind === 'deposit-confirm' ? modal.plate : ''}.`}
        onConfirm={() => notify('Demonstração: parcela da caução registrada (fictícia).')}
      />

      {/* ---------- Fidelidade ---------- */}
      <DetailSheet
        open={modal?.kind === 'loyalty'}
        onClose={() => setModal(null)}
        eyebrow="Programa de fidelidade"
        title="26ª semana grátis"
        pill={<StatusPill tone="ok">{eligible.length} elegíveis</StatusPill>}
        footer={
          <>
            <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
              Fechar
            </button>
            <button
              type="button"
              className="m-button m-button-forest"
              onClick={() => setModal({ kind: 'loyalty-send' })}
            >
              <Icon name="send" size={15} /> Enviar placar
            </button>
          </>
        }
      >
        <SheetBlock title="Placar completo">
          {DEMO_VEHICLES.map((vehicle) => (
            <div className="m-sheet-progress" key={vehicle.id}>
              <div className="m-meter-head">
                <span>
                  {vehicle.plate} · {vehicle.driver}
                </span>
                <strong>{Math.min(vehicle.loyaltyWeeks, 25)}/25</strong>
              </div>
              <ProgressBar
                value={(Math.min(vehicle.loyaltyWeeks, 25) / 25) * 100}
                tone={vehicle.loyaltyWeeks >= 25 ? 'lime' : 'amber'}
                label={`Fidelidade de ${vehicle.plate}`}
              />
            </div>
          ))}
        </SheetBlock>
        <p className="m-inline-note">
          O placar é apurado toda semana (KZ-701) e enviado ao motorista pelo WhatsApp (KZ-702).
          Sequência quebrada reinicia a contagem.
        </p>
      </DetailSheet>
      <ConfirmModal
        open={modal?.kind === 'loyalty-send'}
        onClose={() => setModal(null)}
        title="Enviar placar de fidelidade"
        icon="send"
        confirmLabel="Enviar placar"
        message={`O placar semanal seria enviado por WhatsApp aos ${DEMO_VEHICLES.length} motoristas da frota.`}
        onConfirm={() => notify('Demonstração: placar de fidelidade enviado (fictício).')}
      />
    </div>
  );
}
