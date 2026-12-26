/**
 * Konze Mobile — Detalhe completo do veículo
 * Tela em tela cheia acessível a partir da frota, com todos os dados do veículo
 * e ações funcionais (vistoria do painel com IA, baixa, editar, excluir).
 */

import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { useToast } from '../../app/MobileAppShell';
import {
  DEPOSIT_INSTALLMENTS,
  WEEKLY_AMOUNT_CENTS,
  depositInstallmentCents,
  type DemoVehicle,
  type VehicleStatus,
} from '../../demo/data';
import {
  BILLING_LABEL,
  INVOICE_LABEL,
  STATUS_LABEL,
  excessKm,
  formatBRL,
  formatKm,
  formatKmNumber,
  invoiceBadge,
  vehicleHeadline,
} from '../../demo/format';
import { validateVehicleDraft, type FieldErrors } from '../../demo/operations';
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
import { PhotoInspectionModal } from './m-ui';

const BILLING_TONE: Record<DemoVehicle['billing'], 'ok' | 'warn' | 'info'> = {
  pago: 'ok',
  pendente: 'info',
  atrasado: 'warn',
};

function needsMaintenance(vehicle: DemoVehicle): boolean {
  return vehicle.nextMaintenanceKm - vehicle.odometerKm <= 1_000;
}

interface EditDraft {
  readonly model: string;
  readonly driver: string;
  readonly status: VehicleStatus;
  readonly battery: string;
  readonly kmWeek: string;
}

/** Tela de detalhe completo de um veículo (tela cheia dentro da aba Frota). */
export function MobileVehicleDetailScreen() {
  const notify = useToast();
  const navigate = useNavigate();
  const { plate } = useParams<{ plate: string }>();
  const { state, dispatch } = useDemoStore();
  const [photoOpen, setPhotoOpen] = useState(false);
  const [confirm, setConfirm] = useState<'pay' | 'delete' | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<EditDraft>({
    model: '',
    driver: '',
    status: 'locado',
    battery: '0',
    kmWeek: '0',
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  const decodedPlate = plate ? decodeURIComponent(plate) : '';
  const vehicle = state.vehicles.find(
    (item) => item.plate === decodedPlate || item.plate === plate,
  );

  if (!vehicle) {
    return (
      <div className="m-screen kv-screen">
        <Link to="/app/frota" className="kv-back">
          <Icon name="arrowLeft" size={16} /> Frota
        </Link>
        <KEmptyState
          icon="search"
          title="Veículo não encontrado"
          subtitle="Verifique a placa ou volte para a frota."
          action={
            <KButton variant="primary" size="sm" onClick={() => navigate('/app/frota')}>
              Voltar para Frota
            </KButton>
          }
        />
      </div>
    );
  }

  const maintenance = needsMaintenance(vehicle);
  const kmPercent = Math.round((vehicle.kmWeek / 1_800) * 100);
  const excess = excessKm(vehicle.kmWeek);
  const depositPercent = Math.round((vehicle.depositPaid / DEPOSIT_INSTALLMENTS) * 100);
  const rentCents = vehicle.billingAmountCents || WEEKLY_AMOUNT_CENTS;

  const openEdit = () => {
    setDraft({
      model: vehicle.model,
      driver: vehicle.driver,
      status: vehicle.status,
      battery: String(vehicle.battery),
      kmWeek: String(vehicle.kmWeek),
    });
    setErrors({});
    setEditing(true);
  };

  const saveEdit = () => {
    const nextErrors = validateVehicleDraft({ ...draft, plate: vehicle.plate });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    dispatch({
      type: 'UPDATE_VEHICLE',
      id: vehicle.id,
      patch: {
        model: draft.model.trim(),
        driver: draft.status === 'disponivel' ? '' : draft.driver.trim(),
        status: draft.status,
        battery: Number(draft.battery),
        kmWeek: Number(draft.kmWeek),
        odometerKm: Math.max(vehicle.odometerKm, Number(draft.kmWeek)),
      },
    });
    notify(`Cadastro de ${vehicle.plate} atualizado (demo).`);
    setEditing(false);
  };

  return (
    <div className="m-screen kv-screen">
      <Link to="/app/frota" className="kv-back">
        <Icon name="arrowLeft" size={16} /> Frota
      </Link>

      <header className="kv-head">
        <div>
          <span className="kv-eyebrow">Ficha completa do veículo</span>
          <h1 className="kv-title">
            {vehicle.model} <small>• {vehicle.plate}</small>
          </h1>
          <p className="kv-subtitle">
            {vehicle.driver ? `Motorista: ${vehicle.driver}` : STATUS_LABEL[vehicle.status]}
          </p>
        </div>
        <span className={`kv-badge kv-badge-${BILLING_TONE[vehicle.billing]}`}>
          {invoiceBadge(vehicle)}
        </span>
      </header>

      <section className="kv-hero-card" aria-label="Resumo do veículo">
        <div className="kv-hero-top">
          <span className="kv-hero-label">{vehicle.plate}</span>
          <span className="kv-hero-chip">{vehicle.battery}% bateria</span>
        </div>
        <div className="kv-vehicle-summary">
          <span className="kv-vcard-icon kv-tone-ok">
            <Icon name={vehicle.blocked ? 'lock' : 'car'} size={20} />
          </span>
          <div>
            <strong>{vehicle.model}</strong>
            <small>{vehicleHeadline(vehicle)}</small>
          </div>
        </div>
        <div className="kv-tag-row">
          <span className={`kv-badge kv-badge-${BILLING_TONE[vehicle.billing]}`}>
            {BILLING_LABEL[vehicle.billing]}
          </span>
          <span className="kv-badge kv-badge-muted">{STATUS_LABEL[vehicle.status]}</span>
          {vehicle.blocked ? <span className="kv-badge kv-badge-danger">Bloqueado</span> : null}
          {maintenance ? <span className="kv-badge kv-badge-warn">Revisão próxima</span> : null}
          {!vehicle.panelPhoto ? <span className="kv-badge kv-badge-info">Foto pendente</span> : null}
          {vehicle.loyaltyWeeks >= state.settings.freeWeekAfterWeeks ? (
            <span className="kv-badge kv-badge-ok">26ª semana grátis</span>
          ) : null}
        </div>

        <div className="kv-meter-block">
          <div className="kv-meter-head">
            <span>Km na semana</span>
            <strong>
              {formatKm(vehicle.kmWeek)} / {formatKm(1_800)}
            </strong>
          </div>
          <KProgress
            value={vehicle.panelPhoto ? Math.min(100, kmPercent) : 0}
            tone={excess.km > 0 ? 'amber' : 'green'}
            label={`Quilometragem de ${vehicle.plate}`}
          />
          {excess.km > 0 ? (
            <p className="kv-note">
              Excedente: {excess.km} km · {formatBRL(excess.cents)}
              {vehicle.excessInvoiced ? ' (já incluído na fatura)' : ' (pode ser incluído na fatura)'}
            </p>
          ) : null}
        </div>
      </section>

      <section className="kv-panel" aria-label="Quilometragem e painel">
        <div className="kv-panel-head">
          <h2>Quilometragem e painel</h2>
          <span className="kv-panel-side">{vehicle.panelPhoto ? 'vistoria em dia' : 'foto pendente'}</span>
        </div>
        <KSheetBlock>
          <KSheetRow label="Odômetro total" value={formatKm(vehicle.odometerKm)} />
          <KSheetRow
            label="Excedente da semana"
            value={excess.km > 0 ? `${excess.km} km · ${formatBRL(excess.cents)}` : 'dentro da franquia'}
            hint="R$ 0,88/km acima de 1.800 km"
          />
          <KSheetRow
            label="Foto do painel"
            value={vehicle.panelPhoto ? 'recebida' : 'pendente'}
            hint={vehicle.panelPhoto ? 'leitura IA registrada' : 'solicite pelo assistente'}
          />
          <KSheetRow
            label="Próxima revisão"
            value={formatKmNumber(vehicle.nextMaintenanceKm) + ' km'}
            hint={maintenance ? 'alerta de revisão próxima' : 'dentro do previsto'}
          />
        </KSheetBlock>
      </section>

      <section className="kv-panel" aria-label="Financeiro">
        <div className="kv-panel-head">
          <h2>Financeiro</h2>
          <span className="kv-panel-side">{formatBRL(rentCents)}/semana</span>
        </div>
        <KSheetBlock>
          <KSheetRow
            label="Fatura semanal"
            value={formatBRL(rentCents)}
            hint={vehicle.billingNote || 'fechamento de sábado'}
          />
          <KSheetRow
            label="Situação"
            value={INVOICE_LABEL[vehicle.billing]}
            hint={vehicle.billing === 'pago' ? 'paga na competência' : 'pendente de baixa'}
          />
          <KSheetRow
            label="Caução"
            value={`${vehicle.depositPaid}/${DEPOSIT_INSTALLMENTS} parcelas`}
            hint={`${formatBRL(depositInstallmentCents(state.settings.depositValueCents))}/semana`}
          />
        </KSheetBlock>
        <KProgress
          value={depositPercent}
          tone="green"
          label={`Caução de ${vehicle.plate} · ${formatBRL(vehicle.depositPaid * depositInstallmentCents(state.settings.depositValueCents))}`}
        />
      </section>

      <section className="kv-panel" aria-label="Operação">
        <div className="kv-panel-head">
          <h2>Operação</h2>
          <span className="kv-panel-side">fidelidade e acessórios</span>
        </div>
        <KSheetBlock>
          <KSheetRow label="Bateria" value={`${vehicle.battery}%`} hint="última leitura do painel" />
          <KSheetRow
            label="Carregador 220V"
            value={vehicle.chargerDelivered ? 'com o motorista' : 'devolvido'}
            hint={`${vehicle.chargerSerial} · reposição ${formatBRL(150_000)}`}
          />
          <KSheetRow
            label="Fidelidade"
            value={`${Math.min(vehicle.loyaltyWeeks, state.settings.freeWeekAfterWeeks)}/${state.settings.freeWeekAfterWeeks} semanas`}
            hint={
              vehicle.loyaltyWeeks >= state.settings.freeWeekAfterWeeks
                ? '26ª semana grátis liberada'
                : 'placar semanal no WhatsApp'
            }
          />
        </KSheetBlock>
        <KProgress
          value={Math.round((Math.min(vehicle.loyaltyWeeks, state.settings.freeWeekAfterWeeks) / Math.max(1, state.settings.freeWeekAfterWeeks)) * 100)}
          tone="wine"
          label={`Fidelidade de ${vehicle.plate}`}
        />
      </section>

      <div className="kv-form-actions kv-form-actions-wrap">
        <KButton variant="outline" size="sm" icon="camera" onClick={() => setPhotoOpen(true)}>
          {vehicle.panelPhoto ? 'Nova vistoria do painel' : 'Pedir foto / vistoriar'}
        </KButton>
        {vehicle.billing !== 'pago' ? (
          <KButton variant="outline" size="sm" icon="check" onClick={() => setConfirm('pay')}>
            Dar baixa na fatura
          </KButton>
        ) : (
          <KButton variant="ghost" size="sm" disabled>
            Fatura em dia
          </KButton>
        )}
        <KButton variant="ghost" size="sm" icon="edit" onClick={openEdit}>
          Editar
        </KButton>
        <KButton variant="danger" size="sm" icon="trash" onClick={() => setConfirm('delete')}>
          Excluir
        </KButton>
      </div>

      <div className="kv-sheet-links">
        <Link className="kv-link-row" to="/app/operacao/caucao">
          <Icon name="wallet" size={16} /> Controle de Caução <Icon name="chevronRight" size={15} />
        </Link>
        <Link className="kv-link-row" to="/app/operacao/fidelidade">
          <Icon name="sparkle" size={16} /> Placar 26ª Semana Grátis <Icon name="chevronRight" size={15} />
        </Link>
        <Link className="kv-link-row" to="/app/operacao/quilometragem">
          <Icon name="car" size={16} /> Quilometragem e Excedente <Icon name="chevronRight" size={15} />
        </Link>
      </div>

      <p className="kv-footnote">
        Em produção, o detalhe traz o contrato com snapshot das regras, histórico de leituras e
        trilha de auditoria. Dados fictícios da demonstração.
      </p>

      <PhotoInspectionModal open={photoOpen} onClose={() => setPhotoOpen(false)} vehicle={vehicle} />

      <KConfirmModal
        open={confirm === 'pay'}
        onClose={() => setConfirm(null)}
        title="Dar baixa na fatura"
        icon="check"
        confirmLabel="Confirmar baixa"
        message={`Fatura semanal de ${formatBRL(rentCents)} de ${vehicle.driver || vehicle.model} (${vehicle.plate}) será marcada como paga via PIX.`}
        onConfirm={() => {
          dispatch({ type: 'REGISTER_PAYMENT', id: vehicle.id, method: 'PIX' });
          notify(`Baixa registrada para ${vehicle.plate} (demo).`);
        }}
      />

      <KConfirmModal
        open={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        title={`Excluir ${vehicle.plate}?`}
        icon="trash"
        danger
        confirmLabel="Excluir veículo"
        message={`O veículo ${vehicle.model} (${vehicle.driver || 'sem motorista'}) sai da frota com registro auditado. Contratos ativos exigem quitação antes da remoção.`}
        onConfirm={() => {
          dispatch({ type: 'DELETE_VEHICLE', id: vehicle.id });
          notify(`Veículo ${vehicle.plate} removido da frota (demo).`);
          navigate('/app/frota');
        }}
      />

      <KDetailSheet
        open={editing}
        onClose={() => setEditing(false)}
        eyebrow={vehicle.plate}
        title="Editar veículo"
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
            <span>Modelo</span>
            <input
              className="kv-input"
              value={draft.model}
              onChange={(event) => setDraft({ ...draft, model: event.target.value })}
              aria-invalid={errors.model ? true : undefined}
            />
            {errors.model ? <small className="kv-field-error">{errors.model}</small> : null}
          </label>
          <label className="kv-field">
            <span>Situação</span>
            <select
              className="kv-input"
              value={draft.status}
              onChange={(event) =>
                setDraft({ ...draft, status: event.target.value as VehicleStatus })
              }
            >
              <option value="locado">Em locação</option>
              <option value="devolucao">Devolução hoje</option>
              <option value="disponivel">Disponível</option>
            </select>
          </label>
          {draft.status !== 'disponivel' ? (
            <label className="kv-field">
              <span>Motorista</span>
              <input
                className="kv-input"
                value={draft.driver}
                onChange={(event) => setDraft({ ...draft, driver: event.target.value })}
                aria-invalid={errors.driver ? true : undefined}
              />
              {errors.driver ? <small className="kv-field-error">{errors.driver}</small> : null}
            </label>
          ) : null}
          <div className="kv-field-row">
            <label className="kv-field">
              <span>Bateria (%)</span>
              <input
                className="kv-input"
                type="number"
                min={0}
                max={100}
                value={draft.battery}
                onChange={(event) => setDraft({ ...draft, battery: event.target.value })}
                aria-invalid={errors.battery ? true : undefined}
              />
              {errors.battery ? <small className="kv-field-error">{errors.battery}</small> : null}
            </label>
            <label className="kv-field">
              <span>Km na semana</span>
              <input
                className="kv-input"
                type="number"
                min={0}
                value={draft.kmWeek}
                onChange={(event) => setDraft({ ...draft, kmWeek: event.target.value })}
                aria-invalid={errors.kmWeek ? true : undefined}
              />
              {errors.kmWeek ? <small className="kv-field-error">{errors.kmWeek}</small> : null}
            </label>
          </div>
          <div className="kv-form-actions">
            <KButton variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </KButton>
            <KButton variant="primary" type="submit" icon="check">
              Salvar alterações
            </KButton>
          </div>
        </form>
      </KDetailSheet>
    </div>
  );
}
