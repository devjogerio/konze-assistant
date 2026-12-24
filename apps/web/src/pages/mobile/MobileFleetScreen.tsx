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
import {
  ConfirmModal,
  DetailSheet,
  FormField,
  FormModal,
  SheetBlock,
  SheetRow,
} from './m-modals';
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

type FleetModal =
  | { kind: 'new' }
  | { kind: 'detail'; vehicle: DemoVehicle }
  | { kind: 'edit'; vehicle: DemoVehicle }
  | { kind: 'delete'; vehicle: DemoVehicle }
  | { kind: 'photo'; vehicle: DemoVehicle }
  | { kind: 'pay'; vehicle: DemoVehicle }
  | null;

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

/** Frota no app: busca, filtros e cartões que abrem detalhe completo com ações. */
export function MobileFleetScreen() {
  const notify = useToast();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FleetFilter>('todos');
  const [modal, setModal] = useState<FleetModal>(null);

  const vehicles = DEMO_VEHICLES.filter(
    (vehicle) => matchesFilter(vehicle, filter) && matchesQuery(vehicle, query),
  );
  const active = modal?.kind === 'detail' || modal?.kind === 'edit' || modal?.kind === 'delete' || modal?.kind === 'photo' || modal?.kind === 'pay'
    ? modal.vehicle
    : null;

  return (
    <div className="m-screen">
      <ScreenHeader eyebrow="Operação" title="Frota">
        <button
          type="button"
          className="m-icon-button"
          aria-label="Cadastrar veículo"
          onClick={() => setModal({ kind: 'new' })}
        >
          <Icon name="plus" size={18} />
        </button>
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
        <span className="m-chip m-chip-count" aria-hidden="true">
          {vehicles.length}/{DEMO_VEHICLES.length}
        </span>
      </div>

      <div className="m-list">
        {vehicles.map((vehicle) => {
          const maintenance = needsMaintenance(vehicle);
          const kmPercent = (vehicle.kmWeek / 1_800) * 100;
          const excess = excessKm(vehicle.kmWeek);
          return (
            <article className="m-card m-vehicle" key={vehicle.id}>
              <button
                type="button"
                className="m-vehicle-head"
                aria-label={`Ver detalhes de ${vehicle.plate}`}
                onClick={() => setModal({ kind: 'detail', vehicle })}
              >
                <span className="m-plate">{vehicle.plate}</span>
                <span className="m-vehicle-title">
                  <strong>{vehicle.model}</strong>
                  <small>{vehicle.driver}</small>
                </span>
                <span className="m-chevron">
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

              <button
                type="button"
                className="m-button m-button-soft"
                onClick={() => setModal({ kind: 'detail', vehicle })}
              >
                Ver detalhes completos
              </button>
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

      {/* ---------- Detalhe completo do veículo ---------- */}
      <DetailSheet
        open={active !== null && (modal?.kind === 'detail' || modal === null)}
        onClose={() => setModal(null)}
        eyebrow={`${active?.driver ?? ''} · ${active?.model ?? ''}`}
        title={active ? `${active.plate}` : ''}
        pill={
          active ? (
            <StatusPill tone={BILLING_TONE[active.billing]}>{BILLING_LABEL[active.billing]}</StatusPill>
          ) : null
        }
        footer={
          active ? (
            <>
              <button
                type="button"
                className="m-button m-button-ghost"
                onClick={() => setModal({ kind: 'edit', vehicle: active })}
              >
                <Icon name="sparkle" size={15} /> Editar
              </button>
              {!active.panelPhoto ? (
                <button
                  type="button"
                  className="m-button m-button-forest"
                  onClick={() => setModal({ kind: 'photo', vehicle: active })}
                >
                  <Icon name="camera" size={15} /> Pedir foto
                </button>
              ) : active.billing !== 'pago' ? (
                <button
                  type="button"
                  className="m-button m-button-forest"
                  onClick={() => setModal({ kind: 'pay', vehicle: active })}
                >
                  <Icon name="check" size={15} /> Dar baixa
                </button>
              ) : (
                <button type="button" className="m-button m-button-forest" disabled>
                  Tudo em dia
                </button>
              )}
              <button
                type="button"
                className="m-button m-button-danger"
                aria-label={`Excluir ${active.plate}`}
                onClick={() => setModal({ kind: 'delete', vehicle: active })}
              >
                <Icon name="alert" size={15} /> Excluir
              </button>
            </>
          ) : null
        }
      >
        {active ? (
          <>
            <SheetBlock title="Quilometragem e painel">
              <SheetRow label="Km na semana" value={`${formatKm(active.kmWeek)} / ${formatKm(1_800)}`} />
              <SheetRow
                label="Excedente"
                value={
                  excessKm(active.kmWeek).km > 0
                    ? `${excessKm(active.kmWeek).km} km · ${formatBRL(excessKm(active.kmWeek).cents)}`
                    : 'dentro da franquia'
                }
                hint="R$ 0,88/km excedente (regra a confirmar)"
              />
              <SheetRow label="Odômetro total" value={formatKm(active.odometerKm)} />
              <SheetRow
                label="Foto do painel"
                value={active.panelPhoto ? 'recebida' : 'pendente'}
                hint={active.panelPhoto ? 'OCR já registrou a leitura' : 'solicite pelo assistente'}
              />
              <ProgressBar
                value={(active.kmWeek / 1_800) * 100}
                tone={excessKm(active.kmWeek).km > 0 ? 'danger' : 'forest'}
                label={`Quilometragem de ${active.plate}`}
              />
            </SheetBlock>

            <SheetBlock title="Financeiro">
              <SheetRow
                label="Fatura semanal"
                value="R$ 1.150,00"
                hint={BILLING_LABEL[active.billing]}
              />
              <SheetRow
                label="Caução"
                value={`${active.depositPaid}/${DEPOSIT_INSTALLMENTS} · ${formatBRL(active.depositPaid * DEPOSIT_INSTALLMENT_CENTS)}`}
                hint={`9 parcelas de ${formatBRL(DEPOSIT_INSTALLMENT_CENTS)}`}
              />
              <ProgressBar
                value={(active.depositPaid / DEPOSIT_INSTALLMENTS) * 100}
                tone="lime"
                label={`Caução de ${active.plate}`}
              />
            </SheetBlock>

            <SheetBlock title="Operação">
              <SheetRow label="Bateria" value={`${active.battery}%`} />
              <SheetRow
                label="Carregador 220V"
                value={active.chargerOk ? 'conferido' : 'conferir entrega'}
                hint="R$ 1.500,00 de reposição em caso de avaria"
              />
              <SheetRow
                label="Próxima revisão"
                value={formatKm(active.nextMaintenanceKm)}
                hint={
                  needsMaintenance(active) ? 'alerta de revisão próxima' : 'dentro do previsto'
                }
              />
              <SheetRow
                label="Fidelidade"
                value={`${Math.min(active.loyaltyWeeks, 25)}/25 semanas`}
                hint={active.loyaltyWeeks >= 25 ? '26ª semana grátis liberada' : 'placar semanal no WhatsApp'}
              />
            </SheetBlock>

            <p className="m-inline-note">
              Em produção, o detalhe traz o contrato com snapshot das regras, histórico de leituras
              e trilha de auditoria (KZ-211 a KZ-213).
            </p>
          </>
        ) : null}
      </DetailSheet>

      {/* ---------- Cadastrar veículo ---------- */}
      <FormModal
        open={modal?.kind === 'new'}
        onClose={() => setModal(null)}
        eyebrow="Frota"
        title="Cadastrar veículo"
        submitLabel="Cadastrar"
        onSubmit={() => notify('Demonstração: veículo cadastrado (nada é persistido).')}
      >
        <FormField label="Placa">
          <input name="plate" placeholder="KZA0C11" required />
        </FormField>
        <FormField label="Modelo">
          <input name="model" placeholder="Onix 1.0 LT" required />
        </FormField>
        <FormField label="Motorista">
          <input name="driver" placeholder="Nome completo" required />
        </FormField>
        <FormField label="Plano">
          <select name="plan" defaultValue="semanal">
            <option value="semanal">Semanal · R$ 1.150,00</option>
            <option value="mensal">Mensal (a definir)</option>
          </select>
        </FormField>
      </FormModal>

      {/* ---------- Editar veículo ---------- */}
      <FormModal
        open={modal?.kind === 'edit' && active !== null}
        onClose={() => setModal(null)}
        eyebrow={`${active?.plate ?? ''} · edição`}
        title="Editar veículo"
        submitLabel="Salvar alterações"
        onSubmit={() => notify('Demonstração: alterações salvas (nada é persistido).')}
      >
        <FormField label="Modelo">
          <input name="model" defaultValue={active?.model ?? ''} required />
        </FormField>
        <FormField label="Motorista">
          <input name="driver" defaultValue={active?.driver ?? ''} required />
        </FormField>
        <FormField label="Situação da fatura">
          <select name="billing" defaultValue={active?.billing ?? 'pago'}>
            <option value="pago">Em dia</option>
            <option value="pendente">Pendente</option>
            <option value="atrasado">Atrasado</option>
          </select>
        </FormField>
        <FormField label="Bateria (%)">
          <input name="battery" type="number" min={0} max={100} defaultValue={active?.battery ?? 0} />
        </FormField>
      </FormModal>

      {/* ---------- Excluir veículo ---------- */}
      <ConfirmModal
        open={modal?.kind === 'delete' && active !== null}
        onClose={() => setModal(null)}
        title={`Excluir ${active?.plate ?? ''}?`}
        icon="alert"
        danger
        confirmLabel="Excluir veículo"
        message={`O veículo ${active?.model ?? ''} (${active?.driver ?? ''}) sairia da frota com registro auditado. Contratos ativos exigem quitação antes da remoção.`}
        onConfirm={() => notify('Demonstração: exclusão registrada com auditoria (fictícia).')}
      />

      {/* ---------- Pedir foto do painel ---------- */}
      <ConfirmModal
        open={modal?.kind === 'photo' && active !== null}
        onClose={() => setModal(null)}
        title="Pedir foto do painel"
        icon="camera"
        confirmLabel="Enviar pedido"
        message={`${active?.driver ?? ''} receberá o pedido de foto do painel com o carro ligado (km total e bateria).`}
        onConfirm={() => notify('Demonstração: pedido de foto enviado (fictício).')}
      />

      {/* ---------- Registrar pagamento ---------- */}
      <ConfirmModal
        open={modal?.kind === 'pay' && active !== null}
        onClose={() => setModal(null)}
        title="Dar baixa na fatura"
        icon="check"
        confirmLabel="Confirmar baixa"
        message={`Fatura semanal de R$ 1.150,00 de ${active?.driver ?? ''} (${active?.plate ?? ''}) marcada como paga com trilha de auditoria.`}
        onConfirm={() => notify('Demonstração: baixa registrada com auditoria (fictícia).')}
      />
    </div>
  );
}
