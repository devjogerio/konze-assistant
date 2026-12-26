/**
 * Konze Mobile — Tela Frota (mockup 06/09)
 * Lista de veículos com busca, filtros, resumo da frota, menu de ações do veículo,
 * vistoria do painel com leitura IA, bloqueio, sinistro/manutenção e cadastro.
 */

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { useToast } from '../../app/MobileAppShell';
import type { DemoVehicle, VehicleStatus } from '../../demo/data';
import { formatKmNumber, vehicleHeadline, vehicleSubline } from '../../demo/format';
import {
  PLATE_PATTERN,
  validateIncidentDraft,
  validateVehicleDraft,
  type FieldErrors,
} from '../../demo/operations';
import { useDemoStore } from '../../demo/store';
import { Icon } from '../../shared/components/Icon';
import {
  KButton,
  KConfirmModal,
  KDetailSheet,
  KEmptyState,
} from '../../shared/components/mobile-components';
import { ActionSheet, PhotoInspectionModal, VehicleSummary, type ActionItem } from './m-ui';

type FleetFilter = 'todos' | 'em_dia' | 'atrasado' | 'disponivel' | 'revisao';

const FILTERS: readonly { id: FleetFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'em_dia', label: 'Em dia' },
  { id: 'atrasado', label: 'Em atraso' },
  { id: 'disponivel', label: 'Disponíveis' },
  { id: 'revisao', label: 'Revisão' },
];

type FleetModal =
  | { kind: 'actions'; id: string }
  | { kind: 'photo'; id: string }
  | { kind: 'block'; id: string }
  | { kind: 'incident'; id: string }
  | { kind: 'new' }
  | null;

const EMPTY_NEW = {
  plate: '',
  model: '',
  driver: '',
  status: 'locado' as VehicleStatus,
  battery: '80',
  kmWeek: '0',
};

function needsMaintenance(vehicle: DemoVehicle): boolean {
  return vehicle.nextMaintenanceKm - vehicle.odometerKm <= 1_000;
}

function matchesFilter(vehicle: DemoVehicle, filter: FleetFilter): boolean {
  if (filter === 'em_dia') return vehicle.billing === 'pago' && vehicle.status !== 'disponivel';
  if (filter === 'atrasado') return vehicle.billing === 'atrasado' || vehicle.billing === 'pendente';
  if (filter === 'disponivel') return vehicle.status === 'disponivel';
  if (filter === 'revisao') return needsMaintenance(vehicle) || vehicle.blocked;
  return true;
}

function matchesQuery(vehicle: DemoVehicle, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return [vehicle.plate, vehicle.model, vehicle.driver].some((field) =>
    field.toLowerCase().includes(normalized),
  );
}

function statusTone(vehicle: DemoVehicle): 'ok' | 'info' | 'warn' {
  if (vehicle.blocked) return 'warn';
  if (vehicle.billing === 'atrasado') return 'warn';
  if (vehicle.billing === 'pendente') return 'info';
  return 'ok';
}

function validatePlate(plate: string, vehicles: DemoVehicle[]): FieldErrors {
  const errors: FieldErrors = {};
  const normalized = plate.trim().toUpperCase().replace(/\s+/g, '');
  if (!PLATE_PATTERN.test(normalized)) {
    errors.plate = 'Placa inválida. Use o formato ABC-1D23.';
  } else if (
    vehicles.some(
      (vehicle) =>
        vehicle.plate.replace('-', '').toUpperCase() === normalized.replace('-', ''),
    )
  ) {
    errors.plate = 'Já existe um veículo com esta placa.';
  }
  return errors;
}

export function MobileFleetScreen() {
  const navigate = useNavigate();
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const vehicles = state.vehicles;

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FleetFilter>('todos');
  const [modal, setModal] = useState<FleetModal>(null);
  const [form, setForm] = useState({ ...EMPTY_NEW });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [incidentType, setIncidentType] = useState<'sinistro' | 'manutencao'>('sinistro');
  const [incidentText, setIncidentText] = useState('');
  const [incidentErrors, setIncidentErrors] = useState<FieldErrors>({});

  const active =
    modal && modal.kind !== 'new'
      ? (vehicles.find((vehicle) => vehicle.id === modal.id) ?? null)
      : null;

  const filtered = useMemo(
    () =>
      vehicles.filter(
        (vehicle) => matchesFilter(vehicle, filter) && matchesQuery(vehicle, query),
      ),
    [vehicles, filter, query],
  );

  const total = vehicles.length;
  const batteryAverage = total
    ? Math.round(vehicles.reduce((sum, vehicle) => sum + vehicle.battery, 0) / total)
    : 0;

  const closeModal = () => setModal(null);

  const openNew = () => {
    setForm({ ...EMPTY_NEW });
    setErrors({});
    setModal({ kind: 'new' });
  };

  const submitNew = () => {
    const nextErrors = validateVehicleDraft(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    dispatch({
      type: 'ADD_VEHICLE',
      draft: {
        plate: form.plate,
        model: form.model,
        driver: form.status === 'disponivel' ? '' : form.driver,
        status: form.status,
        battery: Number(form.battery),
        kmWeek: Number(form.kmWeek),
      },
    });
    notify(`Veículo ${form.plate.trim().toUpperCase()} cadastrado (demo).`);
    setModal(null);
  };

  const openIncident = (vehicleId: string) => {
    setIncidentType('sinistro');
    setIncidentText('');
    setIncidentErrors({});
    setModal({ kind: 'incident', id: vehicleId });
  };

  const submitIncident = () => {
    if (!active) return;
    const nextErrors = validateIncidentDraft(incidentType, incidentText);
    setIncidentErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    dispatch({
      type: 'REGISTER_INCIDENT',
      draft: { vehicleId: active.id, type: incidentType, description: incidentText },
    });
    notify(
      `${incidentType === 'sinistro' ? 'Sinistro' : 'Manutenção'} registrado para ${active.plate} (demo).`,
    );
    setModal(null);
  };

  const vehicleActions = (vehicle: DemoVehicle): ActionItem[] => [
    {
      id: 'photo',
      icon: 'camera',
      label: 'Solicitar foto do painel',
      description: 'Abre a vistoria com leitura IA de odômetro e bateria',
      onSelect: () => setModal({ kind: 'photo', id: vehicle.id }),
    },
    {
      id: 'block',
      icon: vehicle.blocked ? 'unlock' : 'lock',
      label: vehicle.blocked ? 'Desbloquear veículo' : 'Bloquear / Desbloquear veículo',
      description: vehicle.blocked
        ? 'Liberar o veículo para novas viagens'
        : 'Impedir novas viagens até a regularização',
      tone: vehicle.blocked ? 'danger' : 'ok',
      onSelect: () => setModal({ kind: 'block', id: vehicle.id }),
    },
    {
      id: 'incident',
      icon: 'wrench',
      label: 'Registrar sinistro ou manutenção',
      description: 'Aciona a Central de Sinistros e notifica o gestor',
      onSelect: () => openIncident(vehicle.id),
    },
    {
      id: 'detail',
      icon: 'fileText',
      label: 'Ver ficha completa',
      description: 'Contrato, financeiro, caução e fidelidade',
      tone: 'ok',
      onSelect: () => navigate(`/app/frota/${encodeURIComponent(vehicle.plate)}`),
    },
  ];

  return (
    <div className="m-screen kv-screen">
      <header className="kv-head">
        <div>
          <span className="kv-eyebrow">Operação</span>
          <h1 className="kv-title">
            Frota <small>({total} ativos)</small>
          </h1>
        </div>
        <button
          type="button"
          className="kv-icon-btn"
          aria-label="Cadastrar veículo"
          onClick={openNew}
        >
          <Icon name="plus" size={19} />
        </button>
      </header>

      <label className="kv-search">
        <Icon name="search" size={17} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar veículo..."
          aria-label="Buscar veículo"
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

      <div className="kv-fleet-summary">
        <span>
          <strong>{total} Carros</strong> • {batteryAverage}% média
        </span>
        <span className="kv-fleet-summary-side">{filtered.length} exibidos</span>
      </div>

      <div className="kv-chips" role="tablist" aria-label="Filtrar frota">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`kv-chip${filter === item.id ? ' is-active' : ''}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="kv-list">
        {filtered.map((vehicle) => {
          const tone = statusTone(vehicle);
          const maintenance = needsMaintenance(vehicle);
          const headline = vehicleHeadline(vehicle);
          const subline = vehicleSubline(vehicle);
          return (
            <article
              key={vehicle.id}
              className="kv-vehicle-card"
              role="button"
              tabIndex={0}
              aria-label={`${vehicle.model} ${vehicle.plate}: ${headline}. Abrir ações do veículo`}
              onClick={() => setModal({ kind: 'actions', id: vehicle.id })}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setModal({ kind: 'actions', id: vehicle.id });
                }
              }}
            >
              <span className={`kv-vcard-icon kv-tone-${tone}`}>
                <Icon name={vehicle.blocked ? 'lock' : 'car'} size={20} />
              </span>
              <div className="kv-vcard-body">
                <div className="kv-vcard-top">
                  <strong>{vehicle.model}</strong>
                  <span className="kv-plate">{vehicle.plate}</span>
                </div>
                <span className={`kv-vcard-status kv-tone-text-${tone}`}>
                  <i className="kv-dot" aria-hidden="true" />
                  {headline}
                </span>
                <span className="kv-vcard-sub">{subline}</span>
                {maintenance || !vehicle.panelPhoto ? (
                  <span className="kv-vcard-tags">
                    {!vehicle.panelPhoto ? <em>Foto pendente</em> : null}
                    {maintenance ? <em>Revisão próxima</em> : null}
                  </span>
                ) : null}
              </div>
              <div className="kv-vcard-side">
                <span className="kv-vcard-km">{formatKmNumber(vehicle.kmWeek)} km</span>
                <span className="kv-vcard-more" aria-hidden="true">
                  <Icon name="more" size={17} />
                </span>
              </div>
            </article>
          );
        })}

        {filtered.length === 0 ? (
          <KEmptyState
            icon="search"
            title="Nenhum veículo encontrado"
            subtitle="Ajuste a busca ou selecione outro filtro."
            action={
              <KButton
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setFilter('todos');
                }}
              >
                Limpar filtros
              </KButton>
            }
          />
        ) : null}
      </div>

      {/* ---------- Menu de ações do veículo (mockup 09) ---------- */}
      <ActionSheet
        open={modal?.kind === 'actions' && active !== null}
        onClose={closeModal}
        eyebrow={`Ações do Veículo • ${active?.model ?? ''}`}
        title={active ? `${active.plate}${active.driver ? ` · ${active.driver}` : ''}` : ''}
        header={active ? <VehicleSummary vehicle={active} /> : null}
        actions={active ? vehicleActions(active) : []}
      />

      {/* ---------- Vistoria Foto do Painel (mockup 08) ---------- */}
      <PhotoInspectionModal
        open={modal?.kind === 'photo' && active !== null}
        onClose={closeModal}
        vehicle={active}
      />

      {/* ---------- Bloquear / Desbloquear ---------- */}
      <KConfirmModal
        open={modal?.kind === 'block' && active !== null}
        onClose={closeModal}
        title={
          active?.blocked
            ? `Desbloquear ${active.plate}?`
            : `Bloquear ${active?.plate ?? ''}?`
        }
        icon={active?.blocked ? 'unlock' : 'lock'}
        danger={!active?.blocked}
        confirmLabel={active?.blocked ? 'Desbloquear veículo' : 'Bloquear veículo'}
        message={
          active?.blocked
            ? `${active?.model ?? ''} volta a ficar liberado para locação e o motorista é avisado pelo WhatsApp.`
            : `${active?.model ?? ''} fica indisponível para novas viagens até a regularização. O motorista recebe o aviso pelo WhatsApp.`
        }
        onConfirm={() => {
          if (!active) return;
          dispatch({ type: 'TOGGLE_BLOCK', id: active.id });
          notify(
            active.blocked
              ? `${active.plate} desbloqueado (demo).`
              : `${active.plate} bloqueado (demo).`,
          );
        }}
      />

      {/* ---------- Novo veículo ---------- */}
      <KDetailSheet
        open={modal?.kind === 'new'}
        onClose={closeModal}
        eyebrow="Frota"
        title="Cadastrar veículo"
      >
        <form
          className="kv-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submitNew();
          }}
        >
          <label className="kv-field">
            <span>Placa</span>
            <input
              className="kv-input"
              value={form.plate}
              onChange={(event) => {
                setForm({ ...form, plate: event.target.value.toUpperCase() });
                setErrors(validatePlate(event.target.value, [...vehicles]));
              }}
              placeholder="ABC-1D23"
              autoComplete="off"
              aria-invalid={errors.plate ? true : undefined}
            />
            {errors.plate ? <small className="kv-field-error">{errors.plate}</small> : null}
          </label>
          <label className="kv-field">
            <span>Modelo</span>
            <input
              className="kv-input"
              value={form.model}
              onChange={(event) => setForm({ ...form, model: event.target.value })}
              placeholder="BYD Dolphin Mini"
              aria-invalid={errors.model ? true : undefined}
            />
            {errors.model ? <small className="kv-field-error">{errors.model}</small> : null}
          </label>
          <label className="kv-field">
            <span>Situação</span>
            <select
              className="kv-input"
              value={form.status}
              onChange={(event) =>
                setForm({ ...form, status: event.target.value as VehicleStatus })
              }
            >
              <option value="locado">Em locação</option>
              <option value="devolucao">Devolução hoje</option>
              <option value="disponivel">Disponível (sem motorista)</option>
            </select>
          </label>
          {form.status !== 'disponivel' ? (
            <label className="kv-field">
              <span>Motorista</span>
              <input
                className="kv-input"
                value={form.driver}
                onChange={(event) => setForm({ ...form, driver: event.target.value })}
                placeholder="Nome completo"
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
                value={form.battery}
                onChange={(event) => setForm({ ...form, battery: event.target.value })}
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
                value={form.kmWeek}
                onChange={(event) => setForm({ ...form, kmWeek: event.target.value })}
                aria-invalid={errors.kmWeek ? true : undefined}
              />
              {errors.kmWeek ? <small className="kv-field-error">{errors.kmWeek}</small> : null}
            </label>
          </div>
          <div className="kv-form-actions">
            <KButton variant="ghost" onClick={closeModal}>
              Cancelar
            </KButton>
            <KButton variant="primary" type="submit" icon="plus">
              Cadastrar veículo
            </KButton>
          </div>
        </form>
      </KDetailSheet>

      {/* ---------- Registrar sinistro ou manutenção ---------- */}
      <KDetailSheet
        open={modal?.kind === 'incident' && active !== null}
        onClose={closeModal}
        eyebrow={active ? `${active.plate} · ${active.model}` : 'Ocorrência'}
        title="Registrar sinistro ou manutenção"
      >
        <form
          className="kv-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submitIncident();
          }}
        >
          <div className="kv-segment" role="radiogroup" aria-label="Tipo de ocorrência">
            <button
              type="button"
              role="radio"
              aria-checked={incidentType === 'sinistro'}
              className={incidentType === 'sinistro' ? 'is-active' : ''}
              onClick={() => setIncidentType('sinistro')}
            >
              Sinistro
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={incidentType === 'manutencao'}
              className={incidentType === 'manutencao' ? 'is-active' : ''}
              onClick={() => setIncidentType('manutencao')}
            >
              Manutenção
            </button>
          </div>
          <label className="kv-field">
            <span>Descrição da ocorrência</span>
            <textarea
              className="kv-input kv-textarea"
              rows={4}
              value={incidentText}
              onChange={(event) => setIncidentText(event.target.value)}
              placeholder="Ex.: colisão leve na traseira durante manobra..."
              aria-invalid={incidentErrors.description ? true : undefined}
            />
            {incidentErrors.description ? (
              <small className="kv-field-error">{incidentErrors.description}</small>
            ) : null}
          </label>
          {incidentType === 'sinistro' ? (
            <p className="kv-note">
              <Icon name="shield" size={13} /> A Central de Sinistros orienta acionar a Proteção
              Universo (0800 222 8000) e registrar GPS e fotos.
            </p>
          ) : null}
          <div className="kv-form-actions">
            <KButton variant="ghost" onClick={closeModal}>
              Cancelar
            </KButton>
            <KButton variant="primary" type="submit" icon="wrench">
              Registrar ocorrência
            </KButton>
          </div>
        </form>
      </KDetailSheet>
    </div>
  );
}
