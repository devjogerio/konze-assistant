import { useState } from 'react';

import { useToast } from '../../app/MobileAppShell';
import {
  DEMO_VEHICLES,
  DEPOSIT_INSTALLMENT_CENTS,
  DEPOSIT_INSTALLMENTS,
  type DemoVehicle,
} from '../../demo/data';
import { BILLING_LABEL, excessKm, formatBRL, formatKm } from '../../demo/format';
import { Icon } from '../../shared/components/Icon';
import { ProgressBar, ScreenHeader, StatusPill, type Tone } from './screen-parts';

type FleetFilter = 'todos' | 'em_dia' | 'atrasado' | 'revisao';

const FILTERS: readonly { id: FleetFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'em_dia', label: 'Em dia' },
  { id: 'atrasado', label: 'Atrasado' },
  { id: 'revisao', label: 'Revisão' },
];

const BILLING_TONE: Record<DemoVehicle['billing'], Tone> = {
  pago: 'ok',
  pendente: 'info',
  atrasado: 'warn',
};

function needsMaintenance(vehicle: DemoVehicle): boolean {
  return vehicle.nextMaintenanceKm - vehicle.odometerKm <= 1_000;
}

function matchesFilter(vehicle: DemoVehicle, filter: FleetFilter): boolean {
  if (filter === 'em_dia') return vehicle.billing === 'pago';
  if (filter === 'atrasado') return vehicle.billing === 'atrasado';
  if (filter === 'revisao') return needsMaintenance(vehicle);
  return true;
}

function matchesQuery(vehicle: DemoVehicle, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return [vehicle.plate, vehicle.model, vehicle.driver].some((field) =>
    field.toLowerCase().includes(normalized),
  );
}

/** Frota no app: busca, filtros por situação e cartões expansíveis com km, bateria e caução. */
export function MobileFleetScreen() {
  const notify = useToast();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FleetFilter>('todos');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const vehicles = DEMO_VEHICLES.filter(
    (vehicle) => matchesFilter(vehicle, filter) && matchesQuery(vehicle, query),
  );

  return (
    <div className="m-screen">
      <ScreenHeader eyebrow="Operação" title="Frota">
        <StatusPill tone="muted">
          {vehicles.length} de {DEMO_VEHICLES.length}
        </StatusPill>
      </ScreenHeader>

      <label className="m-search">
        <Icon name="search" size={17} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar placa, modelo ou motorista"
          aria-label="Buscar veículo"
        />
      </label>

      <div className="m-chips" role="tablist" aria-label="Filtrar frota">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`m-chip${filter === item.id ? ' active' : ''}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="m-list">
        {vehicles.map((vehicle) => {
          const expanded = expandedId === vehicle.id;
          const maintenance = needsMaintenance(vehicle);
          const kmPercent = (vehicle.kmWeek / 1_800) * 100;
          const excess = excessKm(vehicle.kmWeek);
          const depositCents = vehicle.depositPaid * DEPOSIT_INSTALLMENT_CENTS;
          return (
            <article className="m-card m-vehicle" key={vehicle.id}>
              <button
                type="button"
                className="m-vehicle-head"
                aria-expanded={expanded}
                onClick={() => setExpandedId(expanded ? null : vehicle.id)}
              >
                <span className="m-plate">{vehicle.plate}</span>
                <span className="m-vehicle-title">
                  <strong>{vehicle.model}</strong>
                  <small>{vehicle.driver}</small>
                </span>
                <span className={`m-chevron${expanded ? ' open' : ''}`}>
                  <Icon name="chevronRight" size={17} />
                </span>
              </button>

              <div className="m-tags">
                <StatusPill tone={BILLING_TONE[vehicle.billing]}>
                  {BILLING_LABEL[vehicle.billing]}
                </StatusPill>
                {maintenance ? <StatusPill tone="warn">Revisão próxima</StatusPill> : null}
                {!vehicle.chargerOk ? (
                  <StatusPill tone="warn">Carregador: conferir</StatusPill>
                ) : null}
              </div>

              <div className="m-meter">
                <div className="m-meter-head">
                  <span>Km na semana</span>
                  <strong>
                    {formatKm(vehicle.kmWeek)}{' '}
                    <small className="m-meter-limit">/ {formatKm(1_800)}</small>
                  </strong>
                </div>
                <ProgressBar
                  value={vehicle.panelPhoto ? kmPercent : 0}
                  tone={excess.km > 0 ? 'danger' : 'forest'}
                  label={`Quilometragem de ${vehicle.plate}`}
                />
                {excess.km > 0 ? (
                  <p className="m-inline-note">
                    Excedente estimado: {excess.km} km · {formatBRL(excess.cents)} (revisão humana)
                  </p>
                ) : null}
              </div>

              <div className="m-vehicle-meta">
                <span>
                  <Icon name="bolt" size={14} /> {vehicle.battery}% bateria
                </span>
                <span>
                  <Icon name="camera" size={14} />{' '}
                  {vehicle.panelPhoto ? 'Foto do painel ok' : 'Foto pendente'}
                </span>
              </div>

              {expanded ? (
                <div className="m-vehicle-details">
                  <div className="m-detail-grid">
                    <div>
                      <small>Odômetro</small>
                      <strong>{formatKm(vehicle.odometerKm)}</strong>
                    </div>
                    <div>
                      <small>Próx. revisão</small>
                      <strong>{formatKm(vehicle.nextMaintenanceKm)}</strong>
                    </div>
                    <div>
                      <small>Caução</small>
                      <strong>
                        {vehicle.depositPaid}/{DEPOSIT_INSTALLMENTS} · {formatBRL(depositCents)}
                      </strong>
                    </div>
                    <div>
                      <small>Fidelidade</small>
                      <strong>{Math.min(vehicle.loyaltyWeeks, 25)}/25 semanas</strong>
                    </div>
                  </div>
                  <ProgressBar
                    value={(vehicle.depositPaid / DEPOSIT_INSTALLMENTS) * 100}
                    tone="lime"
                    label={`Caução de ${vehicle.plate}`}
                  />
                  {!vehicle.panelPhoto ? (
                    <button
                      type="button"
                      className="m-button m-button-soft"
                      onClick={() =>
                        notify(
                          `Demonstração: pedido de foto do painel enviado para ${vehicle.driver}.`,
                        )
                      }
                    >
                      <Icon name="camera" size={15} /> Pedir foto do painel
                    </button>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}

        {vehicles.length === 0 ? (
          <article className="m-card m-empty">
            <Icon name="search" size={22} />
            <strong>Nenhum veículo encontrado</strong>
            <p>Ajuste a busca ou selecione outro filtro.</p>
          </article>
        ) : null}
      </div>
    </div>
  );
}
