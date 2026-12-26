/**
 * Konze Mobile — Tela Mais e Configurações (mockups 10, 12 e 13)
 * Perfil da locadora, regras de locação (caução, 26ª semana grátis e fechamento),
 * automação WhatsApp, atalhos operacionais, aparência (tema claro/escuro),
 * gerenciamento de motoristas e restauração dos dados demo.
 */

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { useToast } from '../../app/MobileAppShell';
import { useTheme } from '../../app/theme';
import { REPO_URL, formatBuildTime } from '../../shared/build';
import { DEPOSIT_INSTALLMENTS, depositInstallmentCents } from '../../demo/data';
import { formatBRL, parseBRLToCents } from '../../demo/format';
import {
  ruleDraftFromSettings,
  validateRuleDraft,
  type FieldErrors,
  type RuleDraft,
} from '../../demo/operations';
import { useDemoStore } from '../../demo/store';
import { Icon, type IconName } from '../../shared/components/Icon';
import {
  KButton,
  KConfirmModal,
  KDetailSheet,
  KSheetBlock,
  KSheetRow,
  type KSelectOption,
} from '../../shared/components/mobile-components';

type MoreModal = 'rules' | 'drivers' | 'about' | 'reset' | null;

const OPERATION_LINKS: readonly {
  readonly to: string;
  readonly icon: IconName;
  readonly title: string;
  readonly subtitle: string;
}[] = [
  {
    to: '/app/operacao/quilometragem',
    icon: 'car',
    title: 'Quilometragem e Excedente',
    subtitle: 'Franquia de 1.800 km • R$ 0,88/km',
  },
  {
    to: '/app/operacao/sinistros',
    icon: 'shield',
    title: 'Central de Sinistros',
    subtitle: 'Proteção Universo • 0800 222 8000',
  },
  {
    to: '/app/operacao/carregador',
    icon: 'battery',
    title: 'Carregador Portátil 220V',
    subtitle: 'Controle de acessórios • reposição R$ 1.500,00',
  },
  {
    to: '/app/operacao/caucao',
    icon: 'wallet',
    title: 'Controle de Caução',
    subtitle: '9 parcelas • PIX ou Cartão',
  },
];

export function MobileMoreScreen() {
  const navigate = useNavigate();
  const notify = useToast();
  const { theme, toggleTheme } = useTheme();
  const { state, dispatch, reset } = useDemoStore();
  const [modal, setModal] = useState<MoreModal>(null);
  const [draft, setDraft] = useState<RuleDraft>(() => ruleDraftFromSettings(state.settings));
  const [errors, setErrors] = useState<FieldErrors>({});

  const settings = state.settings;
  const eligible = useMemo(
    () =>
      state.vehicles.filter(
        (vehicle) => vehicle.driver && vehicle.loyaltyWeeks >= settings.freeWeekAfterWeeks,
      ),
    [state.vehicles, settings.freeWeekAfterWeeks],
  );

  const driverOptions: readonly KSelectOption[] = state.vehicles
    .filter((vehicle) => vehicle.driver)
    .map((vehicle) => ({
      id: vehicle.id,
      label: `${vehicle.driver} · ${vehicle.plate}`,
      description: `${vehicle.model} — ${vehicle.loyaltyWeeks} semanas em dia • caução ${vehicle.depositPaid}/${DEPOSIT_INSTALLMENTS}`,
      right: (
        <span className="kv-plate">{vehicle.depositPaid}/{DEPOSIT_INSTALLMENTS}</span>
      ),
    }));

  const openRules = () => {
    setDraft(ruleDraftFromSettings(settings));
    setErrors({});
    setModal('rules');
  };

  const saveRules = () => {
    const nextErrors = validateRuleDraft(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    const cents = parseBRLToCents(draft.depositValue);
    dispatch({
      type: 'UPDATE_SETTINGS',
      settings: {
        ...settings,
        depositValueCents: cents,
        depositMethods: draft.depositMethods.trim(),
        freeWeekAfterWeeks: Number(draft.freeWeekAfterWeeks),
        loyaltyEnabled: draft.loyaltyEnabled,
      },
    });
    notify('Regras operacionais salvas (demo).');
    setModal(null);
  };

  return (
    <div className="m-screen kv-screen">
      <header className="kv-head">
        <div>
          <span className="kv-eyebrow">Gestão</span>
          <h1 className="kv-title">Mais e Configurações</h1>
        </div>
        <button
          type="button"
          className="kv-icon-btn"
          aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
          onClick={toggleTheme}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
        </button>
      </header>

      {/* ---------- Perfil da locadora ---------- */}
      <section className="kv-profile-card">
        <span className="kv-profile-mark">K</span>
        <div className="kv-profile-text">
          <strong>Konze Locação</strong>
          <small>Gestão de frota elétrica e locação semanal</small>
        </div>
        <span className="kv-badge kv-badge-ok">
          <i className="kv-dot" aria-hidden="true" /> Sistema Ativo
        </span>
      </section>

      {/* ---------- Regras de locação ---------- */}
      <p className="kv-group-label">Regras de Locação</p>
      <div className="kv-group-card">
        <button type="button" className="kv-row-link" onClick={openRules}>
          <span className="kv-row-icon">
            <Icon name="shield" size={18} />
          </span>
          <span className="kv-row-text">
            <strong>Regras de Caução</strong>
            <small>
              {formatBRL(settings.depositValueCents)} padrão • {settings.depositMethods}
            </small>
          </span>
          <Icon name="chevronRight" size={16} />
        </button>
        <button type="button" className="kv-row-link" onClick={openRules}>
          <span className="kv-row-icon kv-row-icon-green">
            <Icon name="sparkle" size={18} />
          </span>
          <span className="kv-row-text">
            <strong>26ª Semana Grátis</strong>
            <small>
              {settings.loyaltyEnabled
                ? `Fidelidade automática após ${settings.freeWeekAfterWeeks} semanas em dia`
                : 'Fidelidade automática desativada'}
            </small>
          </span>
          <Icon name="chevronRight" size={16} />
        </button>
        <button
          type="button"
          className="kv-row-link"
          onClick={() => navigate('/app/cobrancas')}
        >
          <span className="kv-row-icon kv-row-icon-amber">
            <Icon name="clock" size={18} />
          </span>
          <span className="kv-row-text">
            <strong>Fechamento Semanal</strong>
            <small>
              Todo {settings.closingDay} às {settings.closingTime}
            </small>
          </span>
          <Icon name="chevronRight" size={16} />
        </button>
      </div>

      {/* ---------- Automação WhatsApp ---------- */}
      <p className="kv-group-label">Automação WhatsApp</p>
      <div className="kv-group-card">
        <button type="button" className="kv-row-link" onClick={() => navigate('/app/modelos')}>
          <span className="kv-row-icon kv-row-icon-green">
            <Icon name="template" size={18} />
          </span>
          <span className="kv-row-text">
            <strong>Modelos de Mensagem</strong>
            <small>
              {state.templates.length} templates ativos • Cobrança, Vistoria e Fidelidade
            </small>
          </span>
          <Icon name="chevronRight" size={16} />
        </button>
        <div className="kv-row-link kv-row-static">
          <span className="kv-row-icon kv-row-icon-blue">
            <Icon name="bell" size={18} />
          </span>
          <span className="kv-row-text">
            <strong>Lembretes Automáticos</strong>
            <small>Quinta-feira: lembrete • Sábado: cobrança e fechamento</small>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.weeklyReminder}
            aria-label="Lembretes automáticos"
            className={`kv-switch${settings.weeklyReminder ? ' is-on' : ''}`}
            onClick={() => {
              dispatch({
                type: 'UPDATE_SETTINGS',
                settings: { ...settings, weeklyReminder: !settings.weeklyReminder },
              });
              notify(
                !settings.weeklyReminder
                  ? 'Lembretes automáticos ativados (demo).'
                  : 'Lembretes automáticos pausados (demo).',
              );
            }}
          >
            <span />
          </button>
        </div>
      </div>

      {/* ---------- Operação e proteção (mockups 12/13) ---------- */}
      <p className="kv-group-label">Operação e Proteção</p>
      <div className="kv-group-card">
        {OPERATION_LINKS.map((link) => (
          <button
            key={link.to}
            type="button"
            className="kv-row-link"
            onClick={() => navigate(link.to)}
          >
            <span className="kv-row-icon">
              <Icon name={link.icon} size={18} />
            </span>
            <span className="kv-row-text">
              <strong>{link.title}</strong>
              <small>{link.subtitle}</small>
            </span>
            <Icon name="chevronRight" size={16} />
          </button>
        ))}
      </div>

      {/* ---------- Conta, aparência e suporte ---------- */}
      <p className="kv-group-label">Conta, Aparência e Suporte</p>
      <div className="kv-group-card">
        <button
          type="button"
          className="kv-row-link"
          onClick={() => setModal('drivers')}
        >
          <span className="kv-row-icon">
            <Icon name="user" size={18} />
          </span>
          <span className="kv-row-text">
            <strong>Gerenciar Motoristas</strong>
            <small>
              {state.vehicles.filter((vehicle) => vehicle.driver).length} motoristas ativos •{' '}
              {state.vehicles.length} veículos
            </small>
          </span>
          <Icon name="chevronRight" size={16} />
        </button>
        <div className="kv-row-link kv-row-static">
          <span className="kv-row-icon">
            <Icon name={theme === 'dark' ? 'moon' : 'sun'} size={18} />
          </span>
          <span className="kv-row-text">
            <strong>Aparência do app</strong>
            <small>
              Tema {theme === 'dark' ? 'escuro (azul-noturno)' : 'claro (branco-gelo)'} ativo
            </small>
          </span>
          <div className="kv-theme-switch" role="group" aria-label="Escolher tema">
            <button
              type="button"
              className={theme === 'dark' ? 'is-active' : ''}
              aria-pressed={theme === 'dark'}
              onClick={() => theme !== 'dark' && toggleTheme()}
            >
              Escuro
            </button>
            <button
              type="button"
              className={theme === 'light' ? 'is-active' : ''}
              aria-pressed={theme === 'light'}
              onClick={() => theme !== 'light' && toggleTheme()}
            >
              Claro
            </button>
          </div>
        </div>
        <button type="button" className="kv-row-link" onClick={() => setModal('about')}>
          <span className="kv-row-icon">
            <Icon name="sparkle" size={18} />
          </span>
          <span className="kv-row-text">
            <strong>Sobre a demonstração</strong>
            <small>Versão pública, build {formatBuildTime()}</small>
          </span>
          <Icon name="chevronRight" size={16} />
        </button>
        <button
          type="button"
          className="kv-row-link kv-row-danger"
          onClick={() => setModal('reset')}
        >
          <span className="kv-row-icon">
            <Icon name="refresh" size={18} />
          </span>
          <span className="kv-row-text">
            <strong>Restaurar dados da demonstração</strong>
            <small>Desfaz alterações salvas neste navegador</small>
          </span>
          <Icon name="chevronRight" size={16} />
        </button>
      </div>

      <p className="kv-footnote">
        Konze Locação • dados fictícios para interação e testes. Nenhuma cobrança, mensagem ou
        pagamento real é realizado.
      </p>

      {/* ---------- Configurar Regras Operacionais (mockup 10) ---------- */}
      <KDetailSheet
        open={modal === 'rules'}
        onClose={() => setModal(null)}
        eyebrow="Caução & 26ª Semana"
        title="Configurar Regras Operacionais"
      >
        <form
          className="kv-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            saveRules();
          }}
        >
          <p className="kv-body-text">Ajuste caução e fidelidade da frota.</p>
          <label className="kv-field">
            <span>Valor da caução (R$)</span>
            <input
              className="kv-input"
              inputMode="decimal"
              value={draft.depositValue}
              onChange={(event) => setDraft({ ...draft, depositValue: event.target.value })}
              aria-invalid={errors.depositValue ? true : undefined}
              placeholder="1.500,00"
            />
            {errors.depositValue ? (
              <small className="kv-field-error">{errors.depositValue}</small>
            ) : null}
          </label>
          <label className="kv-field">
            <span>Formas aceitas</span>
            <input
              className="kv-input"
              value={draft.depositMethods}
              onChange={(event) => setDraft({ ...draft, depositMethods: event.target.value })}
              aria-invalid={errors.depositMethods ? true : undefined}
              placeholder="PIX ou Cartão de crédito"
            />
            {errors.depositMethods ? (
              <small className="kv-field-error">{errors.depositMethods}</small>
            ) : null}
            <small className="kv-field-hint">
              Ex.: PIX ou Cartão de crédito. Adesão + {DEPOSIT_INSTALLMENTS} parcelas de{' '}
              {formatBRL(
                depositInstallmentCents(parseBRLToCents(draft.depositValue) || 0) || 0,
              )}
              .
            </small>
          </label>
          <label className="kv-field">
            <span>Meta da 26ª semana grátis (semanas pagas em dia)</span>
            <input
              className="kv-input"
              type="number"
              min={1}
              max={52}
              value={draft.freeWeekAfterWeeks}
              onChange={(event) =>
                setDraft({ ...draft, freeWeekAfterWeeks: event.target.value })
              }
              aria-invalid={errors.freeWeekAfterWeeks ? true : undefined}
            />
            {errors.freeWeekAfterWeeks ? (
              <small className="kv-field-error">{errors.freeWeekAfterWeeks}</small>
            ) : null}
          </label>
          <label className="kv-toggle-row">
            <input
              type="checkbox"
              checked={draft.loyaltyEnabled}
              onChange={(event) =>
                setDraft({ ...draft, loyaltyEnabled: event.target.checked })
              }
            />
            <span>
              <strong>Regra de fidelidade ativa para todos os veículos</strong>
              <small>Elegibilidade recalculada automaticamente todo sábado</small>
            </span>
          </label>
          <div className="kv-callout kv-callout-green">
            <Icon name="sparkle" size={16} />
            <span>
              <strong>
                {eligible.length} {eligible.length === 1 ? 'motorista elegível' : 'motoristas elegíveis'} este mês
              </strong>
              <small>Regra atualizada automaticamente a cada fechamento semanal</small>
            </span>
          </div>
          <div className="kv-form-actions">
            <KButton variant="ghost" onClick={() => setModal(null)}>
              Cancelar
            </KButton>
            <KButton variant="primary" type="submit" icon="check">
              Salvar Alterações
            </KButton>
          </div>
        </form>
      </KDetailSheet>

      {/* ---------- Gerenciar motoristas ---------- */}
      <KDetailSheet
        open={modal === 'drivers'}
        onClose={() => setModal(null)}
        eyebrow="Conta & Suporte"
        title="Gerenciar Motoristas"
        footer={
          <KButton variant="ghost" onClick={() => setModal(null)}>
            Fechar
          </KButton>
        }
      >
        <KSheetBlock title="Motoristas e vínculos">
          {driverOptions.map((option) => (
            <KSheetRow
              key={option.id}
              label={option.label}
              value={option.description?.split(' — ')[0] ?? ''}
              hint={option.description?.split(' — ')[1]}
            />
          ))}
        </KSheetBlock>
        <p className="kv-note">
          <Icon name="user" size={13} /> Em produção, o cadastro completo de motoristas, contratos
          e permissões fica neste módulo (KZ-211 a KZ-213).
        </p>
      </KDetailSheet>

      {/* ---------- Sobre a demo ---------- */}
      <KDetailSheet
        open={modal === 'about'}
        onClose={() => setModal(null)}
        eyebrow="Konze Mobile"
        title="Sobre a demonstração"
        footer={
          <KButton variant="ghost" onClick={() => setModal(null)}>
            Fechar
          </KButton>
        }
      >
        <KSheetBlock title="Build público">
          <KSheetRow label="Modo" value="Demonstração funcional" hint="nenhum dado real é gravado em servidor" />
          <KSheetRow label="Build" value={formatBuildTime()} hint="publicado via GitHub Pages" />
          <KSheetRow label="Tema atual" value={theme === 'dark' ? 'Escuro' : 'Claro'} hint="preferência salva neste navegador" />
        </KSheetBlock>
        <KSheetBlock title="O que está nesta prévia">
          <KSheetRow label="Frota" value="10 veículos" hint="busca, filtros, ações e vistoria IA" />
          <KSheetRow label="Cobranças" value="PIX, baixa, prorrogação" hint="fechamento semanal de sábado" />
          <KSheetRow label="Operação" value="Caução, 26ª semana, KM, sinistros e carregador" hint="mockups 08 a 13" />
        </KSheetBlock>
        <a className="kv-link-out" href={REPO_URL} target="_blank" rel="noreferrer">
          Abrir repositório no GitHub <Icon name="external" size={14} />
        </a>
      </KDetailSheet>

      {/* ---------- Restaurar demo ---------- */}
      <KConfirmModal
        open={modal === 'reset'}
        onClose={() => setModal(null)}
        danger
        icon="refresh"
        title="Restaurar dados da demonstração?"
        confirmLabel="Restaurar dados"
        message="Todas as alterações feitas nesta sessão (pagamentos, vistorias, regras e templates) voltam ao estado inicial."
        onConfirm={() => {
          reset();
          notify('Dados da demonstração restaurados.');
        }}
      />
    </div>
  );
}
