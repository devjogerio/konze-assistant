import { useState, type ReactNode } from 'react';

import { useToast } from '../../app/MobileAppShell';
import {
  DEMO_VEHICLES,
  DEPOSIT_INSTALLMENT_CENTS,
  DEPOSIT_INSTALLMENTS,
  WEEKLY_AMOUNT_CENTS,
  type DemoActivity,
  type DemoVehicle,
  RECENT_ACTIVITY,
  summarizeFleet,
} from '../../demo/data';
import { BILLING_LABEL, formatBRL, formatKm } from '../../demo/format';
import { Icon, type IconName } from '../../shared/components/Icon';
import {
  ConfirmModal,
  DetailSheet,
  SelectModal,
  SheetBlock,
  SheetRow,
  type SelectOption,
} from './m-modals';
import { ProgressBar, SectionTitle, StatusPill } from './screen-parts';

const QUICK_ACTIONS: readonly { label: string; icon: IconName }[] = [
  { label: 'Cobrar', icon: 'send' },
  { label: 'Foto painel', icon: 'camera' },
  { label: 'PIX', icon: 'qr' },
  { label: 'Sinistro', icon: 'alert' },
];

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

type KpiKind = 'ativos' | 'faturas' | 'fotos' | 'fidelidade';
type HealthKind = 'fechamento' | 'fotos' | 'caucao';

type HomeModal =
  | { kind: 'closing' }
  | { kind: 'remind-select' }
  | { kind: 'remind-confirm'; driver: string }
  | { kind: 'charge-select' }
  | { kind: 'charge-confirm'; driver: string }
  | { kind: 'photo-select' }
  | { kind: 'photo-confirm'; driver: string }
  | { kind: 'pix' }
  | { kind: 'pix-confirm'; plate: string }
  | { kind: 'incident' }
  | { kind: 'incident-confirm' }
  | { kind: 'kpi'; kpi: KpiKind }
  | { kind: 'health'; health: HealthKind }
  | { kind: 'activity'; activity: DemoActivity }
  | null;

/** Linha de veículo reutilizada nas folhas de detalhe. */
function VehicleRow({
  vehicle,
  aside,
}: {
  readonly vehicle: DemoVehicle;
  readonly aside?: ReactNode;
}) {
  return (
    <div className="m-loyalty-row">
      <span className="m-plate">{vehicle.plate}</span>
      <span className="m-loyalty-name">
        {vehicle.driver}
        <small>{vehicle.model}</small>
      </span>
      {aside}
    </div>
  );
}

/** Tela inicial do app: resumo clicável do fechamento, ações rápidas e atividades. */
export function MobileHomeScreen() {
  const notify = useToast();
  const summary = summarizeFleet();
  const photoPercent = Math.round((summary.photosReceived / DEMO_VEHICLES.length) * 100);
  const [modal, setModal] = useState<HomeModal>(null);

  const openVehicles = DEMO_VEHICLES.filter((vehicle) => vehicle.billing !== 'pago');
  const photoPending = DEMO_VEHICLES.filter((vehicle) => !vehicle.panelPhoto);
  const eligible = DEMO_VEHICLES.filter((vehicle) => vehicle.loyaltyWeeks >= 25);

  const toOption = (vehicle: DemoVehicle): SelectOption => ({
    id: vehicle.id,
    label: `${vehicle.plate} · ${vehicle.driver}`,
    description: `${vehicle.model} — ${BILLING_LABEL[vehicle.billing]}`,
  });

  const vehicleList = (vehicles: readonly DemoVehicle[], aside: (v: DemoVehicle) => ReactNode) => (
    <div className="m-list m-list-tight">
      {vehicles.map((vehicle) => (
        <VehicleRow key={vehicle.id} vehicle={vehicle} aside={aside(vehicle)} />
      ))}
    </div>
  );

  return (
    <div className="m-screen">
      <header className="m-top">
        <div className="m-greeting">
          <span className="m-avatar">K</span>
          <div>
            <span className="m-greeting-hi">{greeting()}, gestor</span>
            <strong>Konze Locação</strong>
          </div>
        </div>
        <button
          type="button"
          className="m-icon-button"
          aria-label="Notificações"
          onClick={() => {
            const activity = RECENT_ACTIVITY[0];
            if (activity) setModal({ kind: 'activity', activity });
          }}
        >
          <Icon name="bell" size={19} />
          <span className="m-badge-dot" aria-hidden="true" />
        </button>
      </header>

      <section className="m-hero" aria-label="Resumo do fechamento semanal">
        <div className="m-hero-top">
          <span className="m-hero-label">Fechamento de sábado</span>
          <StatusPill tone="ok">faltam 2 dias</StatusPill>
        </div>
        <div className="m-hero-value">
          <small>Em aberto</small>
          <strong>{formatBRL(summary.openCents)}</strong>
          <span>
            {summary.openCount} de {DEMO_VEHICLES.length} veículos · recebido{' '}
            {formatBRL(summary.paidCents)}
          </span>
        </div>
        <ProgressBar
          value={summary.paidPercent}
          tone="lime"
          label="Percentual recebido da semana"
        />
        <div className="m-hero-actions">
          <button
            type="button"
            className="m-hero-button"
            onClick={() => setModal({ kind: 'remind-select' })}
          >
            <Icon name="send" size={16} /> Enviar lembretes
          </button>
          <button
            type="button"
            className="m-hero-link"
            onClick={() => setModal({ kind: 'closing' })}
          >
            Ver detalhes
          </button>
        </div>
      </section>

      <div className="m-quick-grid">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.label}
            type="button"
            className="m-quick"
            onClick={() => {
              if (action.label === 'Cobrar') setModal({ kind: 'charge-select' });
              else if (action.label === 'Foto painel') setModal({ kind: 'photo-select' });
              else if (action.label === 'PIX') setModal({ kind: 'pix' });
              else setModal({ kind: 'incident' });
            }}
          >
            <span className="m-quick-icon">
              <Icon name={action.icon} size={19} />
            </span>
            <span>{action.label}</span>
          </button>
        ))}
      </div>

      <SectionTitle aside="semana atual">Visão rápida</SectionTitle>
      <div className="m-kpi-grid">
        <button type="button" className="m-kpi" onClick={() => setModal({ kind: 'kpi', kpi: 'ativos' })}>
          <span className="m-kpi-icon">
            <Icon name="car" size={17} />
          </span>
          <strong>{DEMO_VEHICLES.length}</strong>
          <small>veículos ativos</small>
        </button>
        <button type="button" className="m-kpi" onClick={() => setModal({ kind: 'kpi', kpi: 'faturas' })}>
          <span className="m-kpi-icon m-kpi-icon-ok">
            <Icon name="check" size={17} />
          </span>
          <strong>{summary.paidCount}</strong>
          <small>faturas em dia</small>
        </button>
        <button type="button" className="m-kpi" onClick={() => setModal({ kind: 'kpi', kpi: 'fotos' })}>
          <span className="m-kpi-icon m-kpi-icon-info">
            <Icon name="camera" size={17} />
          </span>
          <strong>
            {summary.photosReceived}/{DEMO_VEHICLES.length}
          </strong>
          <small>fotos do painel</small>
        </button>
        <button type="button" className="m-kpi" onClick={() => setModal({ kind: 'kpi', kpi: 'fidelidade' })}>
          <span className="m-kpi-icon m-kpi-icon-warn">
            <Icon name="sparkle" size={17} />
          </span>
          <strong>{summary.loyaltyEligible}</strong>
          <small>na 26ª semana grátis</small>
        </button>
      </div>

      <SectionTitle>Saúde da operação</SectionTitle>
      <article className="m-card">
        <button type="button" className="m-meter" onClick={() => setModal({ kind: 'health', health: 'fechamento' })}>
          <div className="m-meter-head">
            <span>Fechamento semanal</span>
            <strong>{summary.paidPercent}%</strong>
          </div>
          <ProgressBar value={summary.paidPercent} label="Fechamento semanal" />
        </button>
        <button type="button" className="m-meter" onClick={() => setModal({ kind: 'health', health: 'fotos' })}>
          <div className="m-meter-head">
            <span>Fotos do painel recebidas</span>
            <strong>{photoPercent}%</strong>
          </div>
          <ProgressBar value={photoPercent} tone="amber" label="Fotos do painel recebidas" />
        </button>
        <button type="button" className="m-meter" onClick={() => setModal({ kind: 'health', health: 'caucao' })}>
          <div className="m-meter-head">
            <span>Caução acumulada da frota</span>
            <strong>{summary.depositPaidAverage}%</strong>
          </div>
          <ProgressBar value={summary.depositPaidAverage} tone="lime" label="Caução acumulada" />
        </button>
      </article>

      <SectionTitle aside="tempo real">Atividade recente</SectionTitle>
      <article className="m-card m-activity">
        {RECENT_ACTIVITY.map((item) => (
          <button
            type="button"
            className="m-activity-row"
            key={item.id}
            onClick={() => setModal({ kind: 'activity', activity: item })}
          >
            <span className={`m-activity-dot m-tone-${item.tone}`} aria-hidden="true" />
            <p>{item.text}</p>
            <small>{item.time}</small>
          </button>
        ))}
      </article>

      <p className="m-disclaimer">
        Prévia com dados fictícios · nenhuma cobrança ou mensagem real é enviada.
      </p>

      {/* ---------- Folha: fechamento semanal completo ---------- */}
      <DetailSheet
        open={modal?.kind === 'closing'}
        onClose={() => setModal(null)}
        eyebrow="Operação"
        title="Fechamento de sábado"
        pill={<StatusPill tone="ok">26/12 · semanal</StatusPill>}
        footer={
          <>
            <button
              type="button"
              className="m-button m-button-ghost"
              onClick={() => setModal(null)}
            >
              Fechar
            </button>
            <button
              type="button"
              className="m-button m-button-forest"
              onClick={() => setModal({ kind: 'remind-select' })}
            >
              <Icon name="send" size={15} /> Enviar lembretes
            </button>
          </>
        }
      >
        <SheetBlock title="Resumo financeiro">
          <SheetRow label="Total da semana" value={formatBRL(summary.billedCents)} />
          <SheetRow label="Recebido" value={formatBRL(summary.paidCents)} hint={`${summary.paidCount} faturas em dia`} />
          <SheetRow label="Em aberto" value={formatBRL(summary.openCents)} hint={`${summary.openCount} veículos pendentes`} />
          <SheetRow label="Fatura semanal" value={formatBRL(WEEKLY_AMOUNT_CENTS)} hint="por veículo ativo" />
        </SheetBlock>
        <SheetBlock title={`Faturas por veículo (${DEMO_VEHICLES.length})`}>
          {vehicleList(DEMO_VEHICLES, (vehicle) => (
            <StatusPill tone={vehicle.billing === 'pago' ? 'ok' : vehicle.billing === 'atrasado' ? 'warn' : 'info'}>
              {BILLING_LABEL[vehicle.billing]}
            </StatusPill>
          ))}
        </SheetBlock>
        <p className="m-inline-note">
          Lembrete na quinta, cobrança no sábado e baixa por comprovante PIX com revisão humana
          (KZ-401 a KZ-404).
        </p>
      </DetailSheet>

      {/* ---------- Seleção + confirmação: lembretes ---------- */}
      <SelectModal
        open={modal?.kind === 'remind-select'}
        onClose={() => setModal(null)}
        eyebrow="Fechamento semanal"
        title="Enviar lembrete para quem?"
        options={openVehicles.map(toOption)}
        onSelect={(option) =>
          setModal({ kind: 'remind-confirm', driver: option.label.split(' · ')[1] ?? option.label })
        }
      />
      <ConfirmModal
        open={modal?.kind === 'remind-confirm'}
        onClose={() => setModal(null)}
        title="Confirmar lembrete"
        icon="send"
        confirmLabel="Enviar lembrete"
        message={
          modal?.kind === 'remind-confirm'
            ? `O assistente enviará o lembrete de fechamento para ${modal.driver} pelo WhatsApp.`
            : null
        }
        onConfirm={() => notify('Demonstração: lembrete de fechamento enviado (nada real é enviado).')}
      />

      {/* ---------- Cobrar (ação rápida) ---------- */}
      <SelectModal
        open={modal?.kind === 'charge-select'}
        onClose={() => setModal(null)}
        eyebrow="Cobrança"
        title="Cobrar qual veículo?"
        options={openVehicles.map(toOption)}
        onSelect={(option) =>
          setModal({ kind: 'charge-confirm', driver: option.label.split(' · ')[1] ?? option.label })
        }
      />
      <ConfirmModal
        open={modal?.kind === 'charge-confirm'}
        onClose={() => setModal(null)}
        title="Confirmar cobrança"
        icon="receipt"
        confirmLabel="Cobrar agora"
        message={
          modal?.kind === 'charge-confirm'
            ? `Cobrança de ${formatBRL(WEEKLY_AMOUNT_CENTS)} enviada para ${modal.driver}. A baixa ocorre após conferência do comprovante.`
            : null
        }
        onConfirm={() => notify('Demonstração: cobrança registrada para conferência (fictícia).')}
      />

      {/* ---------- Foto do painel ---------- */}
      <SelectModal
        open={modal?.kind === 'photo-select'}
        onClose={() => setModal(null)}
        eyebrow="Quilometragem"
        title="Pedir foto do painel"
        options={photoPending.map(toOption)}
        onSelect={(option) =>
          setModal({ kind: 'photo-confirm', driver: option.label.split(' · ')[1] ?? option.label })
        }
      />
      <ConfirmModal
        open={modal?.kind === 'photo-confirm'}
        onClose={() => setModal(null)}
        title="Solicitar foto"
        icon="camera"
        confirmLabel="Enviar pedido"
        message={
          modal?.kind === 'photo-confirm'
            ? `${modal.driver} receberá o pedido de foto do painel com o carro ligado (km total e bateria).`
            : null
        }
        onConfirm={() => notify('Demonstração: pedido de foto enviado (fictício).')}
      />

      {/* ---------- PIX em revisão ---------- */}
      <DetailSheet
        open={modal?.kind === 'pix'}
        onClose={() => setModal(null)}
        eyebrow="Financeiro"
        title="Comprovantes PIX"
        pill={<StatusPill tone="warn">1 em conferência</StatusPill>}
        footer={
          <>
            <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
              Fechar
            </button>
            <button
              type="button"
              className="m-button m-button-forest"
              onClick={() => setModal({ kind: 'pix-confirm', plate: 'KZA0A04' })}
            >
              <Icon name="check" size={15} /> Dar baixa (demo)
            </button>
          </>
        }
      >
        <SheetBlock title="Aguardando conferência humana">
          <SheetRow
            label="KZA0A04 · Diego Rocha"
            value={formatBRL(WEEKLY_AMOUNT_CENTS)}
            hint="OCR leu valor, data e E2E · confiança 1,0"
          />
          <SheetRow label="Recebido em" value="22/12/2026 09:32" />
          <SheetRow label="Identificador E2E" value="E1234567890123456789012345678901" />
        </SheetBlock>
        <p className="m-inline-note">
          A OCR do comprovante sugere o vínculo da fatura, mas a baixa só acontece após a
          confirmação da equipe Konze (KZ-601/KZ-602).
        </p>
      </DetailSheet>
      <ConfirmModal
        open={modal?.kind === 'pix-confirm'}
        onClose={() => setModal(null)}
        title="Confirmar baixa do PIX"
        icon="qr"
        confirmLabel="Dar baixa"
        message={`Fatura de ${formatBRL(WEEKLY_AMOUNT_CENTS)} do KZA0A04 será marcada como paga com trilha de auditoria.`}
        onConfirm={() => notify('Demonstração: baixa de PIX confirmada com auditoria (fictícia).')}
      />

      {/* ---------- Sinistro ---------- */}
      <DetailSheet
        open={modal?.kind === 'incident'}
        onClose={() => setModal(null)}
        eyebrow="Urgência 24h"
        title="Fluxo de sinistro"
        pill={<StatusPill tone="warn">Universo</StatusPill>}
        footer={
          <>
            <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
              Fechar
            </button>
            <button
              type="button"
              className="m-button m-button-danger"
              onClick={() => setModal({ kind: 'incident-confirm' })}
            >
              <Icon name="alert" size={15} /> Acionar fluxo (demo)
            </button>
          </>
        }
      >
        <SheetBlock title="Passos imediatos">
          <SheetRow label="1 · Seguradora" value="Universo · 0800 222 8000" />
          <SheetRow label="2 · Matrícula" value="1641362" />
          <SheetRow label="3 · Motorista envia" value="GPS + fotos do local" />
          <SheetRow label="4 · Gestor" value="alerta imediato no painel" />
        </SheetBlock>
        <p className="m-inline-note">
          O assistente responde em segundos com o roteiro completo e mantém o gestor informado
          (KZ-821/KZ-822).
        </p>
      </DetailSheet>
      <ConfirmModal
        open={modal?.kind === 'incident-confirm'}
        onClose={() => setModal(null)}
        title="Acionar fluxo de sinistro"
        icon="alert"
        danger
        confirmLabel="Acionar agora"
        message="O assistente envia o roteiro da Universo ao motorista, pede GPS e fotos e alerta o gestor."
        onConfirm={() =>
          notify('Demonstração: fluxo de sinistro acionado — 0800 222 8000 · matrícula 1641362.')
        }
      />

      {/* ---------- KPIs ---------- */}
      <DetailSheet
        open={modal?.kind === 'kpi'}
        onClose={() => setModal(null)}
        eyebrow="Visão rápida"
        title={
          modal?.kind === 'kpi'
            ? { ativos: 'Veículos ativos', faturas: 'Faturas em dia', fotos: 'Fotos do painel', fidelidade: '26ª semana grátis' }[modal.kpi]
            : ''
        }
        footer={
          <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
            Fechar
          </button>
        }
      >
        {modal?.kind === 'kpi' && modal.kpi === 'ativos'
          ? vehicleList(DEMO_VEHICLES, (vehicle) => (
              <StatusPill tone="muted">{formatKm(vehicle.odometerKm)}</StatusPill>
            ))
          : null}
        {modal?.kind === 'kpi' && modal.kpi === 'faturas'
          ? vehicleList(
              DEMO_VEHICLES.filter((vehicle) => vehicle.billing === 'pago'),
              () => <StatusPill tone="ok">pago</StatusPill>,
            )
          : null}
        {modal?.kind === 'kpi' && modal.kpi === 'fotos'
          ? vehicleList(DEMO_VEHICLES, (vehicle) => (
              <StatusPill tone={vehicle.panelPhoto ? 'ok' : 'warn'}>
                {vehicle.panelPhoto ? 'recebida' : 'pendente'}
              </StatusPill>
            ))
          : null}
        {modal?.kind === 'kpi' && modal.kpi === 'fidelidade'
          ? vehicleList(eligible, () => <StatusPill tone="ok">Semana 26 liberada</StatusPill>)
          : null}
        {modal?.kind === 'kpi' && modal.kpi === 'fidelidade' ? (
          <p className="m-inline-note">
            Elegíveis com 25 semanas consecutivas em dia (KZ-701/KZ-702). O placar é enviado pelo
            WhatsApp.
          </p>
        ) : null}
      </DetailSheet>

      {/* ---------- Saúde da operação ---------- */}
      <DetailSheet
        open={modal?.kind === 'health'}
        onClose={() => setModal(null)}
        eyebrow="Saúde da operação"
        title={
          modal?.kind === 'health'
            ? {
                fechamento: 'Fechamento semanal',
                fotos: 'Fotos do painel',
                caucao: 'Caução acumulada',
              }[modal.health]
            : ''
        }
        footer={
          <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
            Fechar
          </button>
        }
      >
        {modal?.kind === 'health' && modal.health === 'fechamento'
          ? vehicleList(DEMO_VEHICLES, (vehicle) => (
              <StatusPill tone={vehicle.billing === 'pago' ? 'ok' : 'warn'}>
                {BILLING_LABEL[vehicle.billing]}
              </StatusPill>
            ))
          : null}
        {modal?.kind === 'health' && modal.health === 'fotos'
          ? vehicleList(DEMO_VEHICLES, (vehicle) => (
              <StatusPill tone={vehicle.panelPhoto ? 'ok' : 'warn'}>
                {vehicle.panelPhoto ? 'recebida' : 'pendente'}
              </StatusPill>
            ))
          : null}
        {modal?.kind === 'health' && modal.health === 'caucao'
          ? vehicleList(DEMO_VEHICLES, (vehicle) => (
              <span className="m-meter">
                <span className="m-meter-head">
                  <small>
                    {vehicle.depositPaid}/{DEPOSIT_INSTALLMENTS} parcelas
                  </small>
                  <strong>{formatBRL(vehicle.depositPaid * DEPOSIT_INSTALLMENT_CENTS)}</strong>
                </span>
                <ProgressBar
                  value={(vehicle.depositPaid / DEPOSIT_INSTALLMENTS) * 100}
                  tone="lime"
                  label={`Caução de ${vehicle.plate}`}
                />
              </span>
            ))
          : null}
        <p className="m-inline-note">
          Indicadores da frota fictícia da demonstração; em produção são calculados sobre os dados
          reais dos contratos.
        </p>
      </DetailSheet>

      {/* ---------- Atividade ---------- */}
      <DetailSheet
        open={modal?.kind === 'activity'}
        onClose={() => setModal(null)}
        eyebrow="Atividade recente"
        title={modal?.kind === 'activity' ? modal.activity.text : ''}
        footer={
          <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
            Fechar
          </button>
        }
      >
        <SheetBlock title="Contexto">
          <SheetRow label="Quando" value={modal?.kind === 'activity' ? modal.activity.time : ''} />
          <SheetRow
            label="Canal"
            value="WhatsApp · assistente Konze"
            hint="automações com revisão humana"
          />
          <SheetRow label="Situação" value="evento registrado na trilha" />
        </SheetBlock>
        <p className="m-inline-note">
          Toque nas notificações do sino para abrir a atividade mais recente. Em produção, cada
          evento aparece com o contrato e o motorista vinculados.
        </p>
      </DetailSheet>
    </div>
  );
}
