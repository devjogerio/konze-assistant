/**
 * Konze Mobile — Tela Inicial (Dashboard)
 * Layout fiel ao design de referência: métricas, ações rápidas, saúde da operação, atividade recente.
 */

import { useState, type ReactNode } from 'react';

import { useToast } from '../../app/MobileAppShell';
import {
  DEPOSIT_INSTALLMENT_CENTS,
  DEPOSIT_INSTALLMENTS,
  WEEKLY_AMOUNT_CENTS,
  summarizeFleet,
  type DemoActivity,
  type DemoVehicle,
} from '../../demo/data';
import { useDemoStore } from '../../demo/store';
import { BILLING_LABEL, formatBRL, formatKm } from '../../demo/format';
import { Icon, type IconName } from '../../shared/components/Icon';
import {
  KButton,
  KCard,
  KConfirmModal,
  KDetailSheet,
  KProgress,
  KSelectModal,
  KSheetBlock,
  KSheetRow,
  KToast,
  type KSelectOption,
} from '../../shared/components/mobile-components';
import { SectionTitle, StatusPill } from './screen-parts';

const QUICK_ACTIONS: readonly {
  readonly label: string;
  readonly icon: IconName;
  readonly tone: 'wine' | 'green' | 'amber' | 'rose';
}[] = [
  { label: 'Cobrar', icon: 'send', tone: 'wine' },
  { label: 'Foto painel', icon: 'camera', tone: 'green' },
  { label: 'PIX QR', icon: 'qr', tone: 'amber' },
  { label: 'Sinistro', icon: 'alert', tone: 'rose' },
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
  const { state, dispatch } = useDemoStore();
  const vehicles = state.vehicles;
  const activities = state.activities;
  const summary = summarizeFleet(vehicles);
  const photoPercent = Math.round((summary.photosReceived / Math.max(1, vehicles.length)) * 100);
  const [modal, setModal] = useState<HomeModal>(null);
  const [toast, setToast] = useState<string | null>(null);

  const openVehicles = vehicles.filter((vehicle) => vehicle.billing !== 'pago');
  const photoPending = vehicles.filter((vehicle) => !vehicle.panelPhoto);
  const eligible = vehicles.filter((vehicle) => vehicle.loyaltyWeeks >= 25);
  const pixVehicle = vehicles.find((vehicle) => vehicle.plate === 'BYD-0K92') ?? null;

  const sendToDriver = (driver: string, text: string, tone: 'ok' | 'info' | 'warn' = 'info') => {
    const vehicle = vehicles.find((item) => item.driver === driver);
    const thread = state.threads.find(
      (item) => item.driver === driver || (vehicle ? item.plate === vehicle.plate : false),
    );
    if (thread) {
      dispatch({
        type: 'ADD_THREAD_MESSAGE',
        threadId: thread.id,
        from: 'assistant',
        text,
        patch: { state: 'Mensagem enviada', tone, unread: false },
      });
    } else {
      dispatch({ type: 'ADD_ACTIVITY', text, tone });
    }
    notify('Mensagem registrada no WhatsApp (demo).');
  };

  const toOption = (vehicle: DemoVehicle): KSelectOption => ({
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
            const activity = activities[0];
            if (activity) setModal({ kind: 'activity', activity });
          }}
        >
          <Icon name="bell" size={19} />
          <span className="m-badge-dot" aria-hidden="true" />
        </button>
      </header>

      {/* ---------- Hero: fechamento de sábado ---------- */}
      <section className="m-hero" aria-label="Resumo do fechamento semanal">
        <div className="m-hero-top">
          <span className="m-hero-label">Fechamento de sábado</span>
          <StatusPill tone="ok">faltam 2 dias</StatusPill>
        </div>
        <div className="m-hero-value">
          <small>Em aberto</small>
          <strong>{formatBRL(summary.openCents)}</strong>
          <span>
            {summary.openCount} de {vehicles.length} veículos · recebido{' '}
            {formatBRL(summary.paidCents)}
          </span>
        </div>
        <KProgress value={summary.paidPercent} tone="wine" label="Percentual recebido da semana" />
        <div className="m-hero-actions">
          <KButton
            variant="outline"
            icon="send"
            onClick={() => setModal({ kind: 'remind-select' })}
          >
            Enviar lembretes
          </KButton>
          <button
            type="button"
            className="m-hero-link"
            onClick={() => setModal({ kind: 'closing' })}
          >
            Ver detalhes
          </button>
        </div>
      </section>

      {/* ---------- Ações rápidas ---------- */}
      <div className="m-quick-grid">
        {QUICK_ACTIONS.map((action) => {
          const ariaLabel = action.label === 'Cobrar' ? 'Cobrar rápido' :
            action.label === 'Foto painel' ? 'Tirar foto do painel' :
            action.label === 'PIX QR' ? 'Realizar cobrança PIX QR' :
            action.label === 'Sinistro' ? 'Registrar sinistro ou manutenção' : '';
          return (
            <KCard
              key={action.label}
              interactive
              aria-label={ariaLabel}
              onClick={() => {
                if (action.label === 'Cobrar') setModal({ kind: 'charge-select' });
                else if (action.label === 'Foto painel') setModal({ kind: 'photo-select' });
                else if (action.label === 'PIX QR') setModal({ kind: 'pix' });
                else setModal({ kind: 'incident' });
              }}
            >
              <span className={`m-quick-icon ${action.tone}`}>
                <Icon name={action.icon} size={19} />
              </span>
              <span style={{ fontSize: '0.62rem', fontWeight: '700', color: 'var(--ink)' }}>
                {action.label}
              </span>
            </KCard>
          );
        })}
      </div>

      {/* ---------- Visão rápida (KPIs) ---------- */}
      <SectionTitle aside="semana atual">Visão rápida</SectionTitle>
      <div className="m-kpi-grid">
        <KCard interactive onClick={() => setModal({ kind: 'kpi', kpi: 'ativos' })}>
          <span className="m-kpi-icon m-kpi-icon-lime">
            <Icon name="car" size={17} />
          </span>
          <strong>{vehicles.length}</strong>
          <small>veículos ativos</small>
        </KCard>
        <KCard interactive onClick={() => setModal({ kind: 'kpi', kpi: 'faturas' })}>
          <span className="m-kpi-icon m-kpi-icon-ok">
            <Icon name="check" size={17} />
          </span>
          <strong>{summary.paidCount}</strong>
          <small>faturas em dia</small>
        </KCard>
        <KCard interactive onClick={() => setModal({ kind: 'kpi', kpi: 'fotos' })}>
          <span className="m-kpi-icon m-kpi-icon-info">
            <Icon name="camera" size={17} />
          </span>
          <strong>{summary.photosReceived}/{vehicles.length}</strong>
          <small>fotos do painel</small>
        </KCard>
        <KCard interactive onClick={() => setModal({ kind: 'kpi', kpi: 'fidelidade' })}>
          <span className="m-kpi-icon m-kpi-icon-warn">
            <Icon name="sparkle" size={17} />
          </span>
          <strong>{summary.loyaltyEligible}</strong>
          <small>na 26ª semana grátis</small>
        </KCard>
      </div>

      {/* ---------- Saúde da operação ---------- */}
      <SectionTitle>Saúde da operação</SectionTitle>
      <article className="m-card">
        <button
          type="button"
          className="m-meter"
          onClick={() => setModal({ kind: 'health', health: 'fechamento' })}
        >
          <div className="m-meter-head">
            <span>Fechamento semanal</span>
            <strong>{summary.paidPercent}%</strong>
          </div>
          <KProgress value={summary.paidPercent} tone="wine" label="Fechamento semanal" />
        </button>
        <button
          type="button"
          className="m-meter"
          onClick={() => setModal({ kind: 'health', health: 'fotos' })}
        >
          <div className="m-meter-head">
            <span>Fotos do painel recebidas</span>
            <strong>{photoPercent}%</strong>
          </div>
          <KProgress value={photoPercent} tone="amber" label="Fotos do painel recebidas" />
        </button>
        <button
          type="button"
          className="m-meter"
          onClick={() => setModal({ kind: 'health', health: 'caucao' })}
        >
          <div className="m-meter-head">
            <span>Caução acumulada da frota</span>
            <strong>{summary.depositPaidAverage}%</strong>
          </div>
          <KProgress value={summary.depositPaidAverage} tone="green" label="Caução acumulada" />
        </button>
      </article>

      {/* ---------- Atividade recente ---------- */}
      <SectionTitle aside="tempo real">Atividade recente</SectionTitle>
      <article className="m-card m-activity">
        {activities.map((item) => (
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

      {/* Toast */}
      {toast && <KToast message={toast} />}

      {/* ---------- Folha: fechamento semanal completo ---------- */}
      <KDetailSheet
        open={modal?.kind === 'closing'}
        onClose={() => setModal(null)}
        eyebrow="Operação"
        title="Fechamento de sábado"
        footer={
          <>
            <KButton variant="ghost" onClick={() => setModal(null)}>
              Fechar
            </KButton>
            <KButton variant="primary" icon="send" onClick={() => setModal({ kind: 'remind-select' })}>
              Enviar lembretes
            </KButton>
          </>
        }
      >
        <KSheetBlock title="Resumo financeiro">
          <KSheetRow label="Total da semana" value={formatBRL(summary.billedCents)} />
          <KSheetRow
            label="Recebido"
            value={formatBRL(summary.paidCents)}
            hint={`${summary.paidCount} faturas em dia`}
          />
          <KSheetRow
            label="Em aberto"
            value={formatBRL(summary.openCents)}
            hint={`${summary.openCount} veículos pendentes`}
          />
          <KSheetRow label="Fatura semanal" value={formatBRL(WEEKLY_AMOUNT_CENTS)} hint="por veículo ativo" />
        </KSheetBlock>
        <KSheetBlock title={`Faturas por veículo (${vehicles.length})`}>
          {vehicleList(vehicles, (vehicle) => (
            <StatusPill tone={vehicle.billing === 'pago' ? 'ok' : vehicle.billing === 'atrasado' ? 'warn' : 'info'}>
              {BILLING_LABEL[vehicle.billing]}
            </StatusPill>
          ))}
        </KSheetBlock>
        <p className="m-inline-note">
          Lembrete na quinta, cobrança no sábado e baixa por comprovante PIX com revisão humana
          (KZ-401 a KZ-404).
        </p>
      </KDetailSheet>

      {/* ---------- Seleção + confirmação: lembretes ---------- */}
      <KSelectModal
        open={modal?.kind === 'remind-select'}
        onClose={() => setModal(null)}
        eyebrow="Fechamento semanal"
        title="Enviar lembrete para quem?"
        options={openVehicles.map(toOption)}
        onSelect={(option) =>
          setModal({ kind: 'remind-confirm', driver: option.label.split(' · ')[1] ?? option.label })
        }
      />
      <KConfirmModal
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
        onConfirm={() => {
          if (modal?.kind === 'remind-confirm') {
            sendToDriver(
              modal.driver,
              `Olá ${modal.driver}, seu fechamento semanal está pendente. Regularize pelo PIX para manter o veículo liberado.`,
              'warn',
            );
            setToast('Lembrete enviado (demo)');
          }
        }}
      />

      {/* ---------- Cobrar (ação rápida) ---------- */}
      <KSelectModal
        open={modal?.kind === 'charge-select'}
        onClose={() => setModal(null)}
        eyebrow="Cobrança"
        title="Cobrar qual veículo?"
        options={openVehicles.map(toOption)}
        onSelect={(option) =>
          setModal({ kind: 'charge-confirm', driver: option.label.split(' · ')[1] ?? option.label })
        }
      />
      <KConfirmModal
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
        onConfirm={() => {
          if (modal?.kind === 'charge-confirm') {
            sendToDriver(
              modal.driver,
              `Olá ${modal.driver}, segue a cobrança do fechamento semanal no valor de ${formatBRL(WEEKLY_AMOUNT_CENTS)}. Pague pelo PIX e envie o comprovante por aqui.`,
              'warn',
            );
            setToast('Cobrança registrada (demo)');
          }
        }}
      />

      {/* ---------- Foto do painel ---------- */}
      <KSelectModal
        open={modal?.kind === 'photo-select'}
        onClose={() => setModal(null)}
        eyebrow="Quilometragem"
        title="Pedir foto do painel"
        options={photoPending.map(toOption)}
        onSelect={(option) =>
          setModal({ kind: 'photo-confirm', driver: option.label.split(' · ')[1] ?? option.label })
        }
      />
      <KConfirmModal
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
        onConfirm={() => {
          if (modal?.kind === 'photo-confirm') {
            sendToDriver(
              modal.driver,
              `Olá ${modal.driver}, envie por favor a foto do painel com o carro ligado, mostrando quilometragem e bateria.`,
              'info',
            );
            setToast('Pedido de foto enviado (demo)');
          }
        }}
      />

      {/* ---------- PIX em revisão ---------- */}
      <KDetailSheet
        open={modal?.kind === 'pix'}
        onClose={() => setModal(null)}
        eyebrow="Financeiro"
        title="Comprovantes PIX"
        footer={
          <>
            <KButton variant="ghost" onClick={() => setModal(null)}>
              Fechar
            </KButton>
            <KButton variant="primary" icon="check" onClick={() => setModal({ kind: 'pix-confirm', plate: pixVehicle?.plate ?? '' })}>
              Dar baixa (demo)
            </KButton>
          </>
        }
      >
        <KSheetBlock title="Aguardando conferência humana">
          <KSheetRow
            label={pixVehicle ? `${pixVehicle.plate} · ${pixVehicle.driver}` : 'Comprovante PIX'}
            value={formatBRL(pixVehicle?.billingAmountCents ?? WEEKLY_AMOUNT_CENTS)}
            hint="OCR leu valor, data e E2E · confiança 1,0"
          />
          <KSheetRow label="Recebido em" value="22/12/2026 09:32" />
          <KSheetRow label="Identificador E2E" value="E1234567890123456789012345678901" />
        </KSheetBlock>
        <p className="m-inline-note">
          A OCR do comprovante sugere o vínculo da fatura, mas a baixa só acontece após a
          confirmação da equipe Konze (KZ-601/KZ-602).
        </p>
      </KDetailSheet>
      <KConfirmModal
        open={modal?.kind === 'pix-confirm'}
        onClose={() => setModal(null)}
        title="Confirmar baixa do PIX"
        icon="qr"
        confirmLabel="Dar baixa"
        message={`Fatura de ${formatBRL(pixVehicle?.billingAmountCents ?? WEEKLY_AMOUNT_CENTS)} do ${pixVehicle?.plate ?? 'veículo'} será marcada como paga com trilha de auditoria.`}
        onConfirm={() => {
          if (pixVehicle) {
            dispatch({ type: 'REGISTER_PAYMENT', id: pixVehicle.id, method: 'PIX' });
            notify(`Baixa de PIX de ${pixVehicle.plate} confirmada (demo).`);
            setToast('Baixa de PIX confirmada (demo)');
          }
        }}
      />

      {/* ---------- Sinistro ---------- */}
      <KDetailSheet
        open={modal?.kind === 'incident'}
        onClose={() => setModal(null)}
        eyebrow="Urgência 24h"
        title="Fluxo de sinistro"
        footer={
          <>
            <KButton variant="ghost" onClick={() => setModal(null)}>
              Fechar
            </KButton>
            <KButton variant="danger" icon="alert" onClick={() => setModal({ kind: 'incident-confirm' })}>
              Acionar fluxo (demo)
            </KButton>
          </>
        }
      >
        <KSheetBlock title="Passos imediatos">
          <KSheetRow label="1 · Seguradora" value="Universo · 0800 222 8000" />
          <KSheetRow label="2 · Matrícula" value="1641362" />
          <KSheetRow label="3 · Motorista envia" value="GPS + fotos do local" />
          <KSheetRow label="4 · Gestor" value="alerta imediato no painel" />
        </KSheetBlock>
        <p className="m-inline-note">
          O assistente responde em segundos com o roteiro completo e mantém o gestor informado
          (KZ-821/KZ-822).
        </p>
      </KDetailSheet>
      <KConfirmModal
        open={modal?.kind === 'incident-confirm'}
        onClose={() => setModal(null)}
        title="Acionar fluxo de sinistro"
        icon="alert"
        danger
        confirmLabel="Acionar agora"
        message="O assistente envia o roteiro da Universo ao motorista, pede GPS e fotos e alerta o gestor."
        onConfirm={() => {
          dispatch({
            type: 'ADD_ACTIVITY',
            text: 'Proteção Universo acionada — 0800 222 8000 · matrícula 1641362 · gestor notificado',
            tone: 'warn',
          });
          notify('Fluxo de sinistro acionado — 0800 222 8000 · matrícula 1641362.');
          setToast('Sinistro acionado (demo)');
        }}
      />

      {/* ---------- KPIs ---------- */}
      <KDetailSheet
        open={modal?.kind === 'kpi'}
        onClose={() => setModal(null)}
        eyebrow="Visão rápida"
        title={
          modal?.kind === 'kpi'
            ? { ativos: 'Veículos ativos', faturas: 'Faturas em dia', fotos: 'Fotos do painel', fidelidade: '26ª semana grátis' }[modal.kpi]
            : ''
        }
        footer={
          <KButton variant="ghost" onClick={() => setModal(null)}>
            Fechar
          </KButton>
        }
      >
        {modal?.kind === 'kpi' && modal.kpi === 'ativos'
          ? vehicleList(vehicles, (vehicle) => (
              <StatusPill tone="muted">{formatKm(vehicle.odometerKm)}</StatusPill>
            ))
          : null}
        {modal?.kind === 'kpi' && modal.kpi === 'faturas'
          ? vehicleList(
              vehicles.filter((vehicle) => vehicle.billing === 'pago'),
              () => <StatusPill tone="ok">pago</StatusPill>,
            )
          : null}
        {modal?.kind === 'kpi' && modal.kpi === 'fotos'
          ? vehicleList(vehicles, (vehicle) => (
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
      </KDetailSheet>

      {/* ---------- Saúde da operação ---------- */}
      <KDetailSheet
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
          <KButton variant="ghost" onClick={() => setModal(null)}>
            Fechar
          </KButton>
        }
      >
        {modal?.kind === 'health' && modal.health === 'fechamento'
          ? vehicleList(vehicles, (vehicle) => (
              <StatusPill tone={vehicle.billing === 'pago' ? 'ok' : 'warn'}>
                {BILLING_LABEL[vehicle.billing]}
              </StatusPill>
            ))
          : null}
        {modal?.kind === 'health' && modal.health === 'fotos'
          ? vehicleList(vehicles, (vehicle) => (
              <StatusPill tone={vehicle.panelPhoto ? 'ok' : 'warn'}>
                {vehicle.panelPhoto ? 'recebida' : 'pendente'}
              </StatusPill>
            ))
          : null}
        {modal?.kind === 'health' && modal.health === 'caucao'
          ? vehicleList(vehicles, (vehicle) => (
              <span className="m-meter">
                <span className="m-meter-head">
                  <small>{vehicle.depositPaid}/{DEPOSIT_INSTALLMENTS} parcelas</small>
                  <strong>{formatBRL(vehicle.depositPaid * DEPOSIT_INSTALLMENT_CENTS)}</strong>
                </span>
                <KProgress
                  value={(vehicle.depositPaid / DEPOSIT_INSTALLMENTS) * 100}
                  tone="green"
                  label={`Caução de ${vehicle.plate}`}
                />
              </span>
            ))
          : null}
        <p className="m-inline-note">
          Indicadores da frota fictícia da demonstração; em produção são calculados sobre os dados
          reais dos contratos.
        </p>
      </KDetailSheet>

      {/* ---------- Atividade ---------- */}
      <KDetailSheet
        open={modal?.kind === 'activity'}
        onClose={() => setModal(null)}
        eyebrow="Atividade recente"
        title={modal?.kind === 'activity' ? modal.activity.text : ''}
        footer={
          <KButton variant="ghost" onClick={() => setModal(null)}>
            Fechar
          </KButton>
        }
      >
        <KSheetBlock title="Contexto">
          <KSheetRow label="Quando" value={modal?.kind === 'activity' ? modal.activity.time : ''} />
          <KSheetRow
            label="Canal"
            value="WhatsApp · assistente Konze"
            hint="automações com revisão humana"
          />
          <KSheetRow label="Situação" value="evento registrado na trilha" />
        </KSheetBlock>
        <p className="m-inline-note">
          Toque nas notificações do sino para abrir a atividade mais recente. Em produção, cada
          evento aparece com o contrato e o motorista vinculados.
        </p>
      </KDetailSheet>
    </div>
  );
}

