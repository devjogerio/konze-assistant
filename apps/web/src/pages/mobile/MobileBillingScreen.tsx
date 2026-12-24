import { useToast } from '../../app/MobileAppShell';
import {
  DEMO_VEHICLES,
  DEPOSIT_INSTALLMENT_CENTS,
  DEPOSIT_INSTALLMENTS,
  WEEKLY_AMOUNT_CENTS,
  summarizeFleet,
} from '../../demo/data';
import { BILLING_LABEL, formatBRL, formatKm } from '../../demo/format';
import { Icon } from '../../shared/components/Icon';
import { ProgressBar, ScreenHeader, SectionTitle, StatusPill, type Tone } from './screen-parts';

const BILLING_TONE: Record<(typeof DEMO_VEHICLES)[number]['billing'], Tone> = {
  pago: 'ok',
  pendente: 'info',
  atrasado: 'warn',
};

/** Cobranças no app: visão do fechamento de sábado, faturas, caução e 26ª semana. */
export function MobileBillingScreen() {
  const notify = useToast();
  const summary = summarizeFleet();
  const eligible = DEMO_VEHICLES.filter((vehicle) => vehicle.loyaltyWeeks >= 25);
  const depositTotalCents = DEPOSIT_INSTALLMENT_CENTS * DEPOSIT_INSTALLMENTS;
  const donutStyle = {
    background: `conic-gradient(var(--lime) ${summary.paidPercent * 3.6}deg, rgba(255,255,255,0.12) 0deg)`,
  };

  return (
    <div className="m-screen">
      <ScreenHeader eyebrow="Financeiro" title="Cobranças">
        <StatusPill tone="ok">Sábado · 26/12</StatusPill>
      </ScreenHeader>

      <section className="m-hero m-billing-hero" aria-label="Resumo financeiro da semana">
        <div
          className="m-donut"
          style={donutStyle}
          role="img"
          aria-label={`${summary.paidPercent}% recebido`}
        >
          <span>
            <strong>{summary.paidPercent}%</strong>
            <small>recebido</small>
          </span>
        </div>
        <div className="m-billing-legend">
          <div>
            <small>Recebido</small>
            <strong>{formatBRL(summary.paidCents)}</strong>
          </div>
          <div>
            <small>Em aberto</small>
            <strong>{formatBRL(summary.openCents)}</strong>
          </div>
          <div>
            <small>Total da semana</small>
            <strong>{formatBRL(summary.billedCents)}</strong>
          </div>
        </div>
      </section>

      <SectionTitle aside={`${DEMO_VEHICLES.length} faturas`}>Faturas da semana</SectionTitle>
      <div className="m-list">
        {DEMO_VEHICLES.map((vehicle) => (
          <article className="m-card m-invoice" key={vehicle.id}>
            <div className="m-invoice-main">
              <span className="m-plate">{vehicle.plate}</span>
              <div>
                <strong>{vehicle.driver}</strong>
                <small>{vehicle.model}</small>
              </div>
            </div>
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
                onClick={() =>
                  notify(
                    vehicle.billing === 'atrasado'
                      ? `Demonstração: cobrança de atraso seria enviada para ${vehicle.driver}.`
                      : `Demonstração: lembrete de fechamento seria enviado para ${vehicle.driver}.`,
                  )
                }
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
        <div className="m-meter-head">
          <span>
            9 parcelas de {formatBRL(DEPOSIT_INSTALLMENT_CENTS)} · {formatBRL(depositTotalCents)}{' '}
            por veículo
          </span>
          <strong>{summary.depositPaidAverage}%</strong>
        </div>
        <ProgressBar value={summary.depositPaidAverage} tone="lime" label="Caução média da frota" />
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
        <p className="m-card-text">
          Motoristas com 25 semanas consecutivas em dia liberam a 26ª semana sem cobrança.
        </p>
        <div className="m-list m-list-tight">
          {DEMO_VEHICLES.map((vehicle) => (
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
          Placar enviado pelo WhatsApp · última foto registrada:{' '}
          {formatKm(DEMO_VEHICLES[0]?.kmWeek ?? 0)} (KZA0A01).
        </p>
      </article>
    </div>
  );
}
