/**
 * Konze Mobile — Telas operacionais dos mockups 12 e 13
 * Rotas /app/operacao/:section:
 *  - quilometragem  (franquia, excedente e inclusão na fatura de sábado)
 *  - sinistros      (Central de Sinistros e Proteção Universo)
 *  - carregador     (controle do carregador portátil 220V)
 *  - caucao         (controle de parcelas e depósito)
 *  - fidelidade     (placar da 26ª semana grátis)
 *  - lucro          (resumo gerencial e lucro por placa)
 */

import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { useToast } from '../../app/MobileAppShell';
import {
  CHARGER_REPLACEMENT_CENTS,
  DEPOSIT_INSTALLMENTS,
  WEEKLY_AMOUNT_CENTS,
  WEEKLY_COST_PER_VEHICLE_CENTS,
  depositInstallmentCents,
  summarizeFleet,
  type DemoIncident,
  type DemoVehicle,
} from '../../demo/data';
import {
  BILLING_LABEL,
  formatBRL,
  formatKm,
  formatKmNumber,
  formatPercent,
  invoiceBadge,
} from '../../demo/format';
import { excessBreakdown, previewExcessInvoice } from '../../demo/operations';
import { useDemoStore } from '../../demo/store';
import { Icon } from '../../shared/components/Icon';
import {
  KButton,
  KConfirmModal,
  KDetailSheet,
  KEmptyState,
  KProgress,
  KSelectModal,
  KSheetBlock,
  KSheetRow,
  type KSelectOption,
} from '../../shared/components/mobile-components';
import { copyToClipboard } from './m-ui';

const SECTION_IDS = [
  'quilometragem',
  'sinistros',
  'carregador',
  'caucao',
  'fidelidade',
  'lucro',
] as const;

type SectionId = (typeof SECTION_IDS)[number];

function isSectionId(value: string | undefined): value is SectionId {
  return value !== undefined && (SECTION_IDS as readonly string[]).includes(value);
}

const SECTION_TITLES: Record<SectionId, { readonly eyebrow: string; readonly title: string; readonly subtitle: string }> = {
  quilometragem: {
    eyebrow: 'Operação',
    title: 'Quilometragem • Sábado',
    subtitle: 'Controle de KM e Franquias',
  },
  sinistros: {
    eyebrow: 'Operação',
    title: 'Central de Sinistros',
    subtitle: 'Ocorrências e Proteção Universo',
  },
  carregador: {
    eyebrow: 'Operação',
    title: 'Controle de Acessórios',
    subtitle: 'Carregador Portátil 220V • Acessórios e Equipamentos',
  },
  caucao: {
    eyebrow: 'Financeiro',
    title: 'Controle de Caução',
    subtitle: 'Controle de Parcelas e Depósito',
  },
  fidelidade: {
    eyebrow: 'Fidelidade',
    title: '26ª Semana Grátis',
    subtitle: 'Fidelidade Automática • Regra de 25 semanas em dia',
  },
  lucro: {
    eyebrow: 'Gestão',
    title: 'Resumo Gerencial',
    subtitle: 'Fechamento da Frota • Lucro por Placa',
  },
};

/* ==========================================================================
   Componentes compartilhados
   ========================================================================== */

function OperationHeader({
  id,
  backTo,
  backLabel,
  aside,
}: {
  readonly id: SectionId;
  readonly backTo: string;
  readonly backLabel: string;
  readonly aside?: ReactNode;
}) {
  const meta = SECTION_TITLES[id];
  return (
    <>
      <Link to={backTo} className="kv-back">
        <Icon name="arrowLeft" size={16} /> {backLabel}
      </Link>
      <header className="kv-head">
        <div>
          <span className="kv-eyebrow">{meta.eyebrow}</span>
          <h1 className="kv-title">{meta.title}</h1>
          <p className="kv-subtitle">{meta.subtitle}</p>
        </div>
        {aside}
      </header>
    </>
  );
}

function defaultVehicleId(vehicles: readonly DemoVehicle[]): string {
  return (
    vehicles.find((vehicle) => vehicle.plate === 'UBJ-6D92')?.id ??
    vehicles.find((vehicle) => vehicle.driver)?.id ??
    vehicles[0]?.id ??
    ''
  );
}

function toVehicleOption(vehicle: DemoVehicle): KSelectOption {
  return {
    id: vehicle.id,
    label: `${vehicle.model} • ${vehicle.plate}`,
    description: `${vehicle.driver || 'Disponível (sem motorista)'} — ${vehicle.loyaltyWeeks} semanas em dia`,
    right: <span className="kv-plate">{vehicle.plate}</span>,
  };
}

function VehiclePicker({
  vehicles,
  selected,
  onSelect,
}: {
  readonly vehicles: readonly DemoVehicle[];
  readonly selected: DemoVehicle;
  readonly onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const options = useMemo(() => vehicles.map(toVehicleOption), [vehicles]);

  return (
    <>
      <button
        type="button"
        className="kv-picker"
        aria-label={`Selecionar veículo. Atual: ${selected.model}, placa ${selected.plate}`}
        onClick={() => setOpen(true)}
      >
        <span className="kv-picker-icon">
          <Icon name="car" size={19} />
        </span>
        <span className="kv-picker-text">
          <strong>
            {selected.model} • {selected.plate}
          </strong>
          <small>
            Motorista: {selected.driver || 'sem motorista'} · {selected.battery}% bateria
          </small>
        </span>
        <span className="kv-picker-swap">
          Trocar <Icon name="chevronRight" size={14} />
        </span>
      </button>
      <KSelectModal
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="Selecionar veículo"
        title="Qual veículo você quer consultar?"
        options={options}
        onSelect={(option) => onSelect(option.id)}
      />
    </>
  );
}

function StatePill({
  tone,
  children,
}: {
  readonly tone: 'ok' | 'info' | 'warn';
  readonly children: ReactNode;
}) {
  return <span className={`kv-badge kv-badge-${tone}`}>{children}</span>;
}

/* ==========================================================================
   Quilometragem e Excedente (mockup 12)
   ========================================================================== */

function KM_INCLUDED_LABEL(): string {
  return '1.800 km';
}

function QuilometragemSection() {
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const [selectedId, setSelectedId] = useState(() => defaultVehicleId(state.vehicles));
  const [confirmOpen, setConfirmOpen] = useState(false);

  const vehicle = state.vehicles.find((item) => item.id === selectedId) ?? state.vehicles[0];
  if (!vehicle) {
    return (
      <KEmptyState icon="car" title="Nenhum veículo na frota" subtitle="Cadastre um veículo na aba Frota." />
    );
  }

  const preview = previewExcessInvoice(vehicle);
  const hasExcess = preview.km > 0;
  const included = vehicle.excessInvoiced === true;
  const lastClosingKm = Math.max(0, vehicle.kmWeek - preview.km - 400);

  return (
    <>
      <OperationHeader id="quilometragem" backTo="/app/mais" backLabel="Mais e Configurações" />
      <VehiclePicker
        vehicles={state.vehicles}
        selected={vehicle}
        onSelect={setSelectedId}
      />

      <section className="kv-hero-card" aria-label="Resumo de quilometragem">
        <div className="kv-hero-top">
          <span className="kv-hero-label">Franquia semanal</span>
          <span className="kv-hero-chip">{KM_INCLUDED_LABEL()}</span>
        </div>
        <div className="kv-stat-grid kv-stat-grid-3">
          <div className="kv-stat">
            <small>Franquia semanal</small>
            <strong>{formatKm(1800)}</strong>
          </div>
          <div className="kv-stat">
            <small>Rodado na semana</small>
            <strong>{formatKm(vehicle.kmWeek)}</strong>
          </div>
          <div className={`kv-stat${hasExcess ? ' kv-stat-warn' : ' kv-stat-ok'}`}>
            <small>Excedente</small>
            <strong>{hasExcess ? `+${formatKmNumber(preview.km)} km` : '0 km'}</strong>
          </div>
        </div>
        <KProgress
          value={Math.round((vehicle.kmWeek / 1800) * 100)}
          tone={hasExcess ? 'amber' : 'green'}
          label={`Quilometragem rodada: ${vehicle.kmWeek} de 1.800 km`}
        />
      </section>

      <section className="kv-panel" aria-label="Cálculo do excedente">
        <div className="kv-panel-head">
          <h2>Cálculo de excedente</h2>
          <StatePill tone={hasExcess ? 'warn' : 'ok'}>{hasExcess ? 'Acima da franquia' : 'Dentro da franquia'}</StatePill>
        </div>
        <p className="kv-formula">
          {hasExcess
            ? excessBreakdown(vehicle.kmWeek)
            : `Nenhum km excedente nesta semana (${formatKmNumber(vehicle.kmWeek)} de 1.800 km).`}
        </p>
        <div className="kv-money-row">
          <span>Valor a faturar</span>
          <strong>{formatBRL(preview.cents)}</strong>
        </div>
        {hasExcess ? (
          <p className="kv-note">
            Fatura base de {formatBRL(preview.baseCents)} + excedente de {formatBRL(preview.cents)} ={' '}
            <strong>{formatBRL(preview.totalCents)}</strong> no fechamento de sábado.
          </p>
        ) : null}
        <KButton
          variant="primary"
          full
          icon={included ? 'check' : 'receipt'}
          disabled={!hasExcess || included}
          onClick={() => setConfirmOpen(true)}
        >
          {included
            ? 'Excedente já incluído na fatura de sábado'
            : hasExcess
              ? 'Incluir na fatura de sábado'
              : 'Sem excedente para incluir'}
        </KButton>
      </section>

      <section className="kv-panel" aria-label="Últimos fechamentos">
        <div className="kv-panel-head">
          <h2>Último fechamento</h2>
          <span className="kv-panel-side">semana anterior</span>
        </div>
        <KSheetBlock>
          <KSheetRow
            label="Km no fechamento anterior"
            value={`${formatKmNumber(lastClosingKm)} km`}
            hint="sem excedente"
          />
          <KSheetRow
            label="Média semanal da frota"
            value={formatKm(
              Math.round(
                state.vehicles.reduce((total, item) => total + item.kmWeek, 0) /
                  Math.max(1, state.vehicles.length),
              ),
            )}
            hint="média dos 10 veículos"
          />
          <KSheetRow
            label="Regra vigente"
            value="1.800 km • R$ 0,88/km"
            hint="excedente entra na fatura de sábado"
          />
        </KSheetBlock>
      </section>

      <KConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Incluir excedente na fatura?"
        icon="receipt"
        confirmLabel={`Incluir ${formatBRL(preview.cents)}`}
        message={
          hasExcess
            ? `O excedente de ${preview.km} km (${formatBRL(preview.cents)}) será somado à fatura de ${vehicle.plate}, que passa a ${formatBRL(preview.totalCents)}.`
            : 'Não há excedente para incluir.'
        }
        onConfirm={() => {
          if (!hasExcess || included) return;
          dispatch({ type: 'INCLUDE_EXCESS', id: vehicle.id });
          notify(`Excedente de ${preview.km} km (${formatBRL(preview.cents)}) incluído na fatura de ${vehicle.plate}.`);
        }}
      />
    </>
  );
}

/* ==========================================================================
   Central de Sinistros / Proteção Universo (mockup 12)
   ========================================================================== */

const SUPPORT_CHECKLIST = [
  'GPS e Localização recebidos',
  'Fotos do sinistro anexadas (4)',
  'Boletim de ocorrência (B.O.) iniciado',
] as const;

function SinistrosSection() {
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [incidentDetail, setIncidentDetail] = useState<DemoIncident | null>(null);

  const incidents = state.incidents;
  const latest = incidents[0] ?? null;
  const currentIncident = incidentDetail
    ? (incidents.find((incident) => incident.id === incidentDetail.id) ?? incidentDetail)
    : null;

  return (
    <>
      <OperationHeader id="sinistros" backTo="/app/mais" backLabel="Mais e Configurações" />

      <section className="kv-hero-card kv-hero-danger" aria-label="Proteção Universo">
        <div className="kv-hero-top">
          <span className="kv-hero-label">Protocolo Proteção Universo</span>
          <StatePill tone="warn">Assistência 24h</StatePill>
        </div>
        <div className="kv-support-head">
          <div>
            <small>Assistência 24h Seguradora</small>
            <strong>0800 222 8000</strong>
          </div>
          <span className="kv-support-icon">
            <Icon name="phone" size={20} />
          </span>
        </div>
        <div className="kv-support-meta">
          <div>
            <small>Matrícula Konze</small>
            <strong>1641362</strong>
          </div>
          <div className="kv-support-actions">
            <button
              type="button"
              className="kv-mini-btn"
              onClick={() => {
                void copyToClipboard('08002228000').then((ok) =>
                  notify(ok ? 'Telefone 0800 222 8000 copiado.' : 'Telefone: 0800 222 8000'),
                );
              }}
            >
              <Icon name="copy" size={13} /> Copiar telefone
            </button>
            <button
              type="button"
              className="kv-mini-btn"
              onClick={() => {
                void copyToClipboard('1641362').then((ok) =>
                  notify(ok ? 'Matrícula 1641362 copiada.' : 'Matrícula: 1641362'),
                );
              }}
            >
              <Icon name="copy" size={13} /> Copiar matrícula
            </button>
          </div>
        </div>
      </section>

      <section className="kv-panel" aria-label="Documentação e evidências">
        <div className="kv-panel-head">
          <h2>Documentação &amp; Evidências</h2>
          <span className="kv-panel-side">{latest ? latest.protocol : 'sem ocorrências'}</span>
        </div>
        <ul className="kv-checklist">
          {SUPPORT_CHECKLIST.map((item) => (
            <li key={item}>
              <span className="kv-check-icon">
                <Icon name="check" size={13} />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <KButton
          variant="primary"
          full
          icon="shield"
          onClick={() => setConfirmOpen(true)}
        >
          Acionar Proteção + Notificar Gestor
        </KButton>
      </section>

      <div className="kv-section-head">
        <h2>Ocorrências registradas</h2>
        <span>
          {incidents.length} {incidents.length === 1 ? 'registro' : 'registros'}
        </span>
      </div>

      <div className="kv-list">
        {incidents.map((incident) => (
          <article
            key={incident.id}
            className="kv-case-card"
            role="button"
            tabIndex={0}
            aria-label={`${incident.type === 'sinistro' ? 'Sinistro' : 'Manutenção'} ${incident.plate} ${incident.protocol}. Abrir detalhes`}
            onClick={() => setIncidentDetail(incident)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setIncidentDetail(incident);
              }
            }}
          >
            <span className={`kv-vcard-icon kv-tone-${incident.status === 'concluído' ? 'ok' : 'warn'}`}>
              <Icon name={incident.type === 'sinistro' ? 'alert' : 'wrench'} size={19} />
            </span>
            <div className="kv-case-body">
              <div className="kv-case-top">
                <strong>
                  {incident.type === 'sinistro' ? 'Sinistro' : 'Manutenção'} • {incident.plate}
                </strong>
                <StatePill tone={incident.status === 'concluído' ? 'ok' : incident.status === 'em análise' ? 'info' : 'warn'}>
                  {incident.status}
                </StatePill>
              </div>
              <p>{incident.description}</p>
              <small>
                {incident.driver} · {incident.date} · {incident.protocol}
              </small>
            </div>
            <Icon name="chevronRight" size={16} />
          </article>
        ))}
        {incidents.length === 0 ? (
          <KEmptyState
            icon="shield"
            title="Nenhuma ocorrência registrada"
            subtitle="Registre um sinistro ou manutenção pelo menu de ações do veículo na aba Frota."
          />
        ) : null}
      </div>

      <p className="kv-note">
        <Icon name="shield" size={13} /> O acionamento envia o roteiro da Proteção Universo ao motorista,
        solicita GPS e fotos e notifica o gestor imediatamente.
      </p>

      <KConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        danger
        icon="shield"
        title="Acionar Proteção Universo?"
        confirmLabel="Acionar e notificar gestor"
        message="O motorista recebe o roteiro com o 0800 222 8000 e a matrícula 1641362. GPS e fotos são solicitados e o gestor é notificado no painel."
        onConfirm={() => {
          dispatch({
            type: 'ADD_ACTIVITY',
            text: 'Proteção Universo acionada · 0800 222 8000 · matrícula 1641362 · gestor notificado',
            tone: 'warn',
          });
          notify('Proteção Universo acionada e gestor notificado (demo).');
        }}
      />

      <KDetailSheet
        open={currentIncident !== null}
        onClose={() => setIncidentDetail(null)}
        eyebrow="Central de Sinistros"
        title={currentIncident ? `${currentIncident.protocol} · ${currentIncident.plate}` : 'Ocorrência'}
        footer={
          currentIncident ? (
            <>
              {currentIncident.status !== 'em análise' && currentIncident.status !== 'concluído' ? (
                <KButton
                  variant="outline"
                  icon="clock"
                  onClick={() => {
                    dispatch({ type: 'UPDATE_INCIDENT', id: currentIncident.id, status: 'em análise' });
                    notify(`Ocorrência ${currentIncident.protocol} marcada como em análise.`);
                  }}
                >
                  Em análise
                </KButton>
              ) : null}
              <KButton
                variant="primary"
                icon="check"
                disabled={currentIncident.status === 'concluído'}
                onClick={() => {
                  dispatch({ type: 'UPDATE_INCIDENT', id: currentIncident.id, status: 'concluído' });
                  notify(`Ocorrência ${currentIncident.protocol} concluída.`);
                }}
              >
                {currentIncident.status === 'concluído' ? 'Concluída' : 'Concluir ocorrência'}
              </KButton>
            </>
          ) : (
            <KButton variant="ghost" onClick={() => setIncidentDetail(null)}>
              Fechar
            </KButton>
          )
        }
      >
        {currentIncident ? (
          <>
            <KSheetBlock title="Ocorrência">
              <KSheetRow label="Tipo" value={currentIncident.type === 'sinistro' ? 'Sinistro' : 'Manutenção'} />
              <KSheetRow label="Veículo" value={currentIncident.plate} hint={currentIncident.driver} />
              <KSheetRow label="Status" value={currentIncident.status} hint={currentIncident.date} />
              <KSheetRow label="Descrição" value={currentIncident.description} />
            </KSheetBlock>
            <KSheetBlock title="Evidências">
              <KSheetRow label="GPS e localização" value={currentIncident.gps ? 'recebido' : 'pendente'} />
              <KSheetRow label="Fotos anexadas" value={`${currentIncident.photos}`} hint="fotos do local" />
              <KSheetRow label="Boletim de ocorrência" value={currentIncident.bulletin ? 'iniciado' : 'não iniciado'} />
            </KSheetBlock>
            <p className="kv-note">
              <Icon name="phone" size={13} /> Proteção Universo 24h: 0800 222 8000 · matrícula 1641362.
            </p>
          </>
        ) : null}
      </KDetailSheet>
    </>
  );
}

/* ==========================================================================
   Carregador Portátil 220V (mockup 12)
   ========================================================================== */

function CarregadorSection() {
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const [selectedId, setSelectedId] = useState(() => defaultVehicleId(state.vehicles));
  const [confirmOpen, setConfirmOpen] = useState(false);

  const vehicle = state.vehicles.find((item) => item.id === selectedId) ?? state.vehicles[0];
  if (!vehicle) {
    return (
      <KEmptyState icon="battery" title="Nenhum veículo na frota" subtitle="Cadastre um veículo na aba Frota." />
    );
  }

  const delivered = vehicle.chargerDelivered;

  return (
    <>
      <OperationHeader id="carregador" backTo="/app/mais" backLabel="Mais e Configurações" />
      <VehiclePicker vehicles={state.vehicles} selected={vehicle} onSelect={setSelectedId} />

      <section className="kv-hero-card" aria-label="Carregador portátil 220V">
        <div className="kv-hero-top">
          <span className="kv-hero-label">Carregador 220V • {vehicle.plate}</span>
          <StatePill tone={delivered ? 'ok' : 'info'}>{delivered ? 'Com o motorista' : 'Devolvido'}</StatePill>
        </div>
        <div className="kv-charger-head">
          <span className="kv-charger-icon">
            <Icon name="battery" size={24} />
          </span>
          <div>
            <strong>Carregador Portátil 220V</strong>
            <small>
              {delivered
                ? `Entregue ao motorista ${vehicle.driver || '—'}`
                : 'Devolução registrada e item disponível na base'}
            </small>
          </div>
        </div>
        <div className="kv-data-grid">
          <div>
            <small>Valor de reposição</small>
            <strong>{formatBRL(CHARGER_REPLACEMENT_CENTS)}</strong>
          </div>
          <div>
            <small>Número de série</small>
            <strong>{vehicle.chargerSerial}</strong>
          </div>
          <div>
            <small>Situação</small>
            <strong>{delivered ? 'Entregue' : 'Devolvido'}</strong>
          </div>
        </div>
        <p className="kv-note">
          <Icon name="shield" size={13} /> Em caso de perda ou avaria, o custo de reposição de{' '}
          {formatBRL(CHARGER_REPLACEMENT_CENTS)} é lançado na fatura do motorista.
        </p>
        {delivered ? (
          <KButton variant="primary" full icon="check" onClick={() => setConfirmOpen(true)}>
            Registrar Devolução
          </KButton>
        ) : (
          <KButton
            variant="outline"
            full
            icon="check"
            onClick={() => {
              dispatch({ type: 'SET_CHARGER_DELIVERED', id: vehicle.id, delivered: true });
              notify(`Carregador de ${vehicle.plate} registrado como entregue novamente.`);
            }}
          >
            Registrar Entrega
          </KButton>
        )}
      </section>

      <section className="kv-panel" aria-label="Carregadores da frota">
        <div className="kv-panel-head">
          <h2>Controle de acessórios</h2>
          <span className="kv-panel-side">
            {state.vehicles.filter((item) => item.chargerDelivered).length} em uso
          </span>
        </div>
        <KSheetBlock>
          {state.vehicles.map((item) => (
            <KSheetRow
              key={item.id}
              label={`${item.plate} · ${item.model}`}
              value={item.chargerDelivered ? 'Entregue' : 'Devolvido'}
              hint={`${item.chargerSerial} · ${item.driver || 'sem motorista'}`}
            />
          ))}
        </KSheetBlock>
      </section>

      <KConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Registrar devolução do carregador?"
        icon="battery"
        confirmLabel="Registrar Devolução"
        message={`O carregador ${vehicle.chargerSerial} de ${vehicle.plate} será marcado como devolvido. Se houver avaria ou perda, o valor de reposição é de ${formatBRL(CHARGER_REPLACEMENT_CENTS)}.`}
        onConfirm={() => {
          dispatch({ type: 'SET_CHARGER_DELIVERED', id: vehicle.id, delivered: false });
          notify(`Devolução do carregador de ${vehicle.plate} registrada (demo).`);
        }}
      />
    </>
  );
}

/* ==========================================================================
   Controle de Caução (mockup 13)
   ========================================================================== */

function CaucaoSection() {
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const [selectedId, setSelectedId] = useState(() => defaultVehicleId(state.vehicles));
  const [confirmOpen, setConfirmOpen] = useState(false);

  const vehicle = state.vehicles.find((item) => item.id === selectedId) ?? state.vehicles[0];
  if (!vehicle) {
    return (
      <KEmptyState icon="wallet" title="Nenhum veículo na frota" subtitle="Cadastre um veículo na aba Frota." />
    );
  }

  const installmentCents = depositInstallmentCents(state.settings.depositValueCents);
  const paid = Math.min(DEPOSIT_INSTALLMENTS, Math.max(0, vehicle.depositPaid));
  const remaining = DEPOSIT_INSTALLMENTS - paid;
  const paidCents = paid * installmentCents;
  const remainingCents = remaining * installmentCents;
  const rentCents = vehicle.billingAmountCents || WEEKLY_AMOUNT_CENTS;
  const hasDepositInstallment = remaining > 0;
  const currentClosingCents = rentCents + (hasDepositInstallment ? installmentCents : 0);
  const percent = Math.round((paid / DEPOSIT_INSTALLMENTS) * 100);

  return (
    <>
      <OperationHeader id="caucao" backTo="/app/cobrancas" backLabel="Caução e Fechamento" />
      <VehiclePicker vehicles={state.vehicles} selected={vehicle} onSelect={setSelectedId} />

      <section className="kv-hero-card" aria-label="Resumo da caução">
        <div className="kv-hero-top">
          <span className="kv-hero-label">
            {vehicle.model} • {vehicle.plate}
          </span>
          <StatePill tone={remaining === 0 ? 'ok' : 'info'}>
            {remaining === 0 ? 'Caução quitada' : `${paid}/${DEPOSIT_INSTALLMENTS} parcelas`}
          </StatePill>
        </div>
        <p className="kv-hero-sub">Motorista: {vehicle.driver || '—'}</p>
        <KSheetBlock>
          <KSheetRow label="Aluguel semanal" value={formatBRL(rentCents)} hint="fatura semanal" />
          <KSheetRow
            label="Caução"
            value={`${paid} de ${DEPOSIT_INSTALLMENTS} parcelas pagas`}
            hint={`(${formatBRL(installmentCents)}/semana)`}
          />
        </KSheetBlock>
        <KProgress value={percent} tone={remaining === 0 ? 'green' : 'wine'} label={`Caução ${paid} de ${DEPOSIT_INSTALLMENTS} parcelas`} />
        <div className="kv-money-row">
          <span>
            <strong>{paid}/{DEPOSIT_INSTALLMENTS}</strong> parcelas
          </span>
          <strong>{formatBRL(paidCents)} quitado</strong>
        </div>
        <p className="kv-deposit-balance">
          {remaining === 0
            ? 'Caução integral quitada — depósito de garantia completo.'
            : `${formatBRL(paidCents)} quitado - Falta ${formatBRL(remainingCents)}`}
        </p>
      </section>

      <section className="kv-panel" aria-label="Parcelas da caução">
        <div className="kv-panel-head">
          <h2>Parcelas do depósito</h2>
          <span className="kv-panel-side">{formatPercent(percent)} concluído</span>
        </div>
        <div className="kv-deposit-grid">
          {Array.from({ length: DEPOSIT_INSTALLMENTS }, (_, index) => {
            const number = index + 1;
            const isPaid = number <= paid;
            return (
              <div
                key={number}
                className={`kv-deposit-cell${isPaid ? ' is-paid' : ''}`}
                aria-label={`Parcela ${number} de ${DEPOSIT_INSTALLMENTS}: ${isPaid ? 'paga' : 'pendente'}`}
              >
                <span>{isPaid ? <Icon name="check" size={13} /> : number}</span>
                <small>{formatBRL(installmentCents)}</small>
              </div>
            );
          })}
        </div>
        <p className="kv-note">
          <Icon name="wallet" size={13} /> Caução padrão de {formatBRL(state.settings.depositValueCents)}:{' '}
          adesão de {formatBRL(installmentCents)} + {DEPOSIT_INSTALLMENTS} parcelas semanais de{' '}
          {formatBRL(installmentCents)} ({state.settings.depositMethods}).
        </p>
      </section>

      <section className="kv-panel kv-panel-accent" aria-label="Fechamento atual">
        <div className="kv-panel-head">
          <h2>Valor do fechamento atual</h2>
          <strong className="kv-closing-value">{formatBRL(currentClosingCents)}</strong>
        </div>
        <p className="kv-note">
          {formatBRL(rentCents)} aluguel
          {hasDepositInstallment ? ` + ${formatBRL(installmentCents)} caução` : ' (caução já quitada)'}
        </p>
        <KButton variant="primary" full icon="send" onClick={() => setConfirmOpen(true)}>
          Cobrar Semana + Caução
        </KButton>
      </section>

      <KConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Cobrar semana + caução?"
        icon="wallet"
        confirmLabel={`Registrar ${formatBRL(currentClosingCents)} via PIX`}
        message={
          <>
            {vehicle.driver || vehicle.plate} recebe a cobrança de {formatBRL(currentClosingCents)}:{' '}
            {formatBRL(rentCents)} de aluguel
            {hasDepositInstallment ? ` e ${formatBRL(installmentCents)} da parcela de caução` : ''}. Ao confirmar
            o PIX, a parcela {Math.min(DEPOSIT_INSTALLMENTS, paid + 1)}/{DEPOSIT_INSTALLMENTS} é baixada.
          </>
        }
        onConfirm={() => {
          dispatch({
            type: 'REGISTER_PAYMENT',
            id: vehicle.id,
            method: 'PIX',
            amountCents: currentClosingCents,
          });
          if (hasDepositInstallment) {
            dispatch({
              type: 'UPDATE_VEHICLE',
              id: vehicle.id,
              patch: {
                depositPaid: Math.min(DEPOSIT_INSTALLMENTS, paid + 1),
                loyaltyWeeks: Math.min(state.settings.freeWeekAfterWeeks, vehicle.loyaltyWeeks + 1),
              },
            });
          }
          notify(
            `Semana + caução de ${vehicle.plate} cobradas via PIX (demo). Parcela ${Math.min(DEPOSIT_INSTALLMENTS, paid + (hasDepositInstallment ? 1 : 0))}/${DEPOSIT_INSTALLMENTS}.`,
          );
        }}
      />
    </>
  );
}

/* ==========================================================================
   26ª Semana Grátis (mockup 13)
   ========================================================================== */

function FidelidadeSection() {
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const [selectedId, setSelectedId] = useState(() => defaultVehicleId(state.vehicles));

  const vehicle = state.vehicles.find((item) => item.id === selectedId) ?? state.vehicles[0];
  if (!vehicle) {
    return (
      <KEmptyState icon="sparkle" title="Nenhum veículo na frota" subtitle="Cadastre um veículo na aba Frota." />
    );
  }

  const goal = Math.max(1, state.settings.freeWeekAfterWeeks);
  const weeks = Math.min(goal, Math.max(0, vehicle.loyaltyWeeks));
  const remaining = Math.max(0, goal - weeks);
  const percent = Math.round((weeks / goal) * 100);
  const rentCents = vehicle.billingAmountCents || WEEKLY_AMOUNT_CENTS;
  const eligible = remaining === 0 && state.settings.loyaltyEnabled;

  const sendScoreboard = () => {
    const text = eligible
      ? `Parabéns, ${vehicle.driver || vehicle.plate}! Você completou ${weeks}/${goal} semanas em dia com o veículo ${vehicle.plate}. Sua 26ª semana é grátis!`
      : `Placar de fidelidade Konze: ${vehicle.driver || vehicle.plate}, você está com ${weeks}/${goal} semanas em dia no veículo ${vehicle.plate}. Faltam ${remaining} ${remaining === 1 ? 'semana' : 'semanas'} para a 26ª semana grátis!`;
    const thread = state.threads.find(
      (item) => item.plate === vehicle.plate || item.driver === vehicle.driver,
    );
    if (thread) {
      dispatch({
        type: 'ADD_THREAD_MESSAGE',
        threadId: thread.id,
        from: 'assistant',
        text,
        patch: {
          title: eligible ? 'Aviso 26ª Semana Grátis' : 'Placar de Fidelidade',
          meta: `${weeks}/${goal} semanas em dia`,
          state: eligible ? 'Aviso enviado' : 'Placar enviado',
          tone: 'ok',
          unread: false,
        },
      });
    } else {
      dispatch({
        type: 'ADD_ACTIVITY',
        text: `Placar de fidelidade enviado a ${vehicle.driver || vehicle.plate} · ${weeks}/${goal} semanas`,
        tone: 'ok',
      });
    }
    notify(`Placar de ${weeks}/${goal} enviado no WhatsApp (demo).`);
  };

  return (
    <>
      <OperationHeader id="fidelidade" backTo="/app/cobrancas" backLabel="Placar de Fidelidade" />
      <VehiclePicker vehicles={state.vehicles} selected={vehicle} onSelect={setSelectedId} />

      <section className="kv-hero-card kv-hero-green" aria-label="Placar de fidelidade">
        <div className="kv-hero-top">
          <span className="kv-hero-label">
            {vehicle.driver || vehicle.plate}
          </span>
          <StatePill tone={eligible ? 'ok' : 'info'}>
            {eligible ? '26ª semana liberada' : 'Em andamento'}
          </StatePill>
        </div>
        <p className="kv-hero-sub">
          {vehicle.model} • {vehicle.plate}
        </p>
        <div className="kv-score">
          <strong>
            {weeks}
            <span>/{goal}</span>
          </strong>
          <small>semanas em dia</small>
        </div>
        <KProgress value={percent} tone={eligible ? 'green' : 'wine'} label={`Fidelidade: ${weeks} de ${goal} semanas`} />
        <p className="kv-score-message">
          {eligible
            ? '26ª semana grátis liberada! Benefício válido para o próximo fechamento.'
            : `Faltam ${remaining} ${remaining === 1 ? 'semana' : 'semanas'} para a 26ª grátis`}
        </p>

        <KSheetBlock>
          <KSheetRow
            label="Meta"
            value={`${goal} semanas pagas pontualmente`}
            hint="sem atraso no fechamento de sábado"
          />
          <KSheetRow
            label="Recompensa"
            value={`Isenção total na 26ª semana (${formatBRL(rentCents)})`}
            hint="benefício automático ao completar a meta"
          />
        </KSheetBlock>
      </section>

      <section className="kv-panel" aria-label="Semanas pagas em dia">
        <div className="kv-panel-head">
          <h2>Semanas pagas em dia</h2>
          <span className="kv-panel-side">{formatPercent(percent)}</span>
        </div>
        <div className="kv-week-chips">
          {Array.from({ length: goal }, (_, index) => {
            const number = index + 1;
            const paidWeek = number <= weeks;
            return (
              <span
                key={number}
                className={`kv-week-chip${paidWeek ? ' is-paid' : ''}`}
                aria-label={`Semana ${number}: ${paidWeek ? 'paga em dia' : 'pendente'}`}
              >
                Sem. {number} {paidWeek ? '✓' : ''}
              </span>
            );
          })}
        </div>
        {!state.settings.loyaltyEnabled ? (
          <p className="kv-alert">
            <Icon name="alert" size={15} />
            <span>A regra de fidelidade está pausada nas configurações operacionais.</span>
          </p>
        ) : null}
        <KButton variant="primary" full icon="send" onClick={sendScoreboard}>
          Enviar placar no WhatsApp
        </KButton>
      </section>

      <p className="kv-note">
        <Icon name="sparkle" size={13} /> A cada fechamento semanal pago em dia o placar avança uma
        semana. Ao atingir {goal}/{goal}, a semana seguinte é isenta automaticamente.
      </p>
    </>
  );
}

/* ==========================================================================
   Resumo Gerencial / Lucro por placa (mockup 13)
   ========================================================================== */

function downloadTextFile(filename: string, content: string, mime: string): boolean {
  try {
    const blob = new Blob(['\ufeff', content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

function LucroSection() {
  const navigate = useNavigate();
  const notify = useToast();
  const { state } = useDemoStore();
  const summary = useMemo(() => summarizeFleet(state.vehicles), [state.vehicles]);
  const billable = useMemo(
    () =>
      [...state.vehicles]
        .filter((vehicle) => vehicle.billingAmountCents > 0)
        .sort((a, b) => b.billingAmountCents - a.billingAmountCents),
    [state.vehicles],
  );

  const exportReport = () => {
    const header = ['Placa', 'Modelo', 'Motorista', 'Situacao', 'Valor (R$)', 'Bateria (%)', 'Km semana'];
    const rows = billable.map((vehicle) => [
      vehicle.plate,
      vehicle.model,
      vehicle.driver || '—',
      BILLING_LABEL[vehicle.billing],
      (vehicle.billingAmountCents / 100).toFixed(2).replace('.', ','),
      String(vehicle.battery),
      String(vehicle.kmWeek),
    ]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const ok = downloadTextFile('konze-relatorio-semanal.csv', csv, 'text/csv;charset=utf-8');
    notify(ok ? 'Relatório semanal exportado (CSV).' : 'Não foi possível exportar o relatório neste navegador.');
  };

  return (
    <>
      <OperationHeader
        id="lucro"
        backTo="/app/mais"
        backLabel="Resumo Gerencial"
        aside={
          <button type="button" className="kv-icon-btn" aria-label="Exportar relatório semanal" onClick={exportReport}>
            <Icon name="fileText" size={18} />
          </button>
        }
      />

      <section className="kv-hero-card kv-hero-profit" aria-label="Lucro líquido semanal">
        <span className="kv-hero-label">Lucro líquido semanal (previsto)</span>
        <strong className="kv-profit-value">{formatBRL(summary.netCents)}</strong>
        <p className="kv-hero-sub">
          {summary.paidCount} de {summary.totalVehicles} veículos quitados • {formatBRL(summary.openCents)} pendente
        </p>
        <div className="kv-stat-grid kv-stat-grid-3">
          <div className="kv-stat">
            <small>Recebido</small>
            <strong>{formatBRL(summary.paidCents)}</strong>
          </div>
          <div className="kv-stat">
            <small>Custos</small>
            <strong>{formatBRL(summary.costCents)}</strong>
          </div>
          <div className="kv-stat">
            <small>Em aberto</small>
            <strong>{formatBRL(summary.openCents)}</strong>
          </div>
        </div>
      </section>

      <section className="kv-panel" aria-label="Indicadores da semana">
        <div className="kv-panel-head">
          <h2>Indicadores da semana</h2>
          <span className="kv-panel-side">{summary.paidPercent}% recebido</span>
        </div>
        <KProgress value={summary.paidPercent} tone="green" label={`Recebido ${summary.paidPercent}%`} />
        <div className="kv-kpi-strip">
          <div>
            <small>Bateria média</small>
            <strong>{summary.batteryAverage}%</strong>
          </div>
          <div>
            <small>Fotos do painel</small>
            <strong>{summary.photosReceived}/{summary.totalVehicles}</strong>
          </div>
          <div>
            <small>Caução média</small>
            <strong>{summary.depositPaidAverage}%</strong>
          </div>
          <div>
            <small>Elegíveis 26ª</small>
            <strong>{summary.loyaltyEligible}</strong>
          </div>
        </div>
      </section>

      <div className="kv-section-head">
        <h2>Lucro por placa</h2>
        <span>semana atual</span>
      </div>

      <div className="kv-list">
        {billable.map((vehicle) => {
          const tone = vehicle.billing === 'pago' ? 'ok' : vehicle.billing === 'atrasado' ? 'warn' : 'info';
          return (
            <div key={vehicle.id} className="kv-profit-row">
              <button
                type="button"
                className="kv-profit-main"
                onClick={() => navigate(`/app/cobrancas/${vehicle.id}`)}
                aria-label={`Abrir fatura de ${vehicle.plate}, ${vehicle.model}`}
              >
                <span className="kv-plate">{vehicle.plate}</span>
                <span className="kv-profit-text">
                  <strong>{vehicle.model}</strong>
                  <small>
                    {vehicle.driver || 'Sem motorista'} · {invoiceBadge(vehicle)}
                  </small>
                </span>
              </button>
              <span className={`kv-profit-amount kv-tone-text-${tone}`}>
                + {formatBRL(vehicle.billingAmountCents)}
                <small>{BILLING_LABEL[vehicle.billing]}</small>
              </span>
            </div>
          );
        })}
      </div>

      <KButton variant="primary" full icon="fileText" onClick={exportReport}>
        Exportar Relatório Semanal
      </KButton>

      <p className="kv-note">
        <Icon name="chart" size={13} /> Custos estimados de {formatBRL(WEEKLY_COST_PER_VEHICLE_CENTS)} por veículo ativo (energia,
        rastreio e manutenção). Valores fictícios para demonstração.
      </p>
    </>
  );
}

/* ==========================================================================
   Rota /app/operacao/:section
   ========================================================================== */

const SECTION_COMPONENTS: Record<SectionId, () => ReactNode> = {
  quilometragem: QuilometragemSection,
  sinistros: SinistrosSection,
  carregador: CarregadorSection,
  caucao: CaucaoSection,
  fidelidade: FidelidadeSection,
  lucro: LucroSection,
};

export function MobileOperationsScreen() {
  const { section } = useParams<{ section: string }>();
  const navigate = useNavigate();

  if (!isSectionId(section)) {
    return (
      <div className="m-screen kv-screen">
        <KEmptyState
          icon="search"
          title="Tela operacional não encontrada"
          subtitle="Escolha uma das telas operacionais disponíveis."
          action={
            <KButton variant="primary" size="sm" onClick={() => navigate('/app/mais')}>
              Voltar para Mais
            </KButton>
          }
        />
      </div>
    );
  }

  const Component = SECTION_COMPONENTS[section];
  return (
    <div className="m-screen kv-screen">
      <Component />
    </div>
  );
}
