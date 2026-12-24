import { Icon, type IconName } from '../../shared/components/Icon';
import { useToast } from '../../app/MobileAppShell';
import { DEMO_VEHICLES, RECENT_ACTIVITY, summarizeFleet } from '../../demo/data';
import { formatBRL } from '../../demo/format';
import { ProgressBar, SectionTitle, StatusPill } from './screen-parts';

const QUICK_ACTIONS: readonly { label: string; icon: IconName; message: string }[] = [
  {
    label: 'Cobrar',
    icon: 'send',
    message: 'Demonstração: lembrete seria enviado aos 3 veículos em aberto.',
  },
  {
    label: 'Foto painel',
    icon: 'camera',
    message: 'Demonstração: pedido de foto enviado aos 2 veículos sem leitura.',
  },
  {
    label: 'PIX',
    icon: 'qr',
    message: 'Demonstração: 1 comprovante PIX aguarda conferência humana.',
  },
  {
    label: 'Sinistro',
    icon: 'alert',
    message: 'Demonstração: urgência aciona 0800 222 8000 e alerta o gestor.',
  },
];

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Tela inicial do app: resumo do fechamento, ações rápidas, saúde da operação e atividades. */
export function MobileHomeScreen() {
  const notify = useToast();
  const summary = summarizeFleet();
  const photoPercent = Math.round((summary.photosReceived / DEMO_VEHICLES.length) * 100);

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
          onClick={() => notify('Demonstração: 3 avisos — 2 cobranças e 1 foto sem leitura.')}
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
        <button
          type="button"
          className="m-hero-button"
          onClick={() =>
            notify('Demonstração: lembrete de quinta seria enviado aos motoristas em aberto.')
          }
        >
          <Icon name="send" size={16} /> Enviar lembretes
        </button>
      </section>

      <div className="m-quick-grid">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.label}
            type="button"
            className="m-quick"
            onClick={() => notify(action.message)}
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
        <article className="m-kpi">
          <span className="m-kpi-icon">
            <Icon name="car" size={17} />
          </span>
          <strong>{DEMO_VEHICLES.length}</strong>
          <small>veículos ativos</small>
        </article>
        <article className="m-kpi">
          <span className="m-kpi-icon m-kpi-icon-ok">
            <Icon name="check" size={17} />
          </span>
          <strong>{summary.paidCount}</strong>
          <small>faturas em dia</small>
        </article>
        <article className="m-kpi">
          <span className="m-kpi-icon m-kpi-icon-info">
            <Icon name="camera" size={17} />
          </span>
          <strong>
            {summary.photosReceived}/{DEMO_VEHICLES.length}
          </strong>
          <small>fotos do painel</small>
        </article>
        <article className="m-kpi">
          <span className="m-kpi-icon m-kpi-icon-warn">
            <Icon name="sparkle" size={17} />
          </span>
          <strong>{summary.loyaltyEligible}</strong>
          <small>na 26ª semana grátis</small>
        </article>
      </div>

      <SectionTitle>Saúde da operação</SectionTitle>
      <article className="m-card">
        <div className="m-meter">
          <div className="m-meter-head">
            <span>Fechamento semanal</span>
            <strong>{summary.paidPercent}%</strong>
          </div>
          <ProgressBar value={summary.paidPercent} label="Fechamento semanal" />
        </div>
        <div className="m-meter">
          <div className="m-meter-head">
            <span>Fotos do painel recebidas</span>
            <strong>{photoPercent}%</strong>
          </div>
          <ProgressBar value={photoPercent} tone="amber" label="Fotos do painel recebidas" />
        </div>
        <div className="m-meter">
          <div className="m-meter-head">
            <span>Caução acumulada da frota</span>
            <strong>{summary.depositPaidAverage}%</strong>
          </div>
          <ProgressBar value={summary.depositPaidAverage} tone="lime" label="Caução acumulada" />
        </div>
      </article>

      <SectionTitle aside="tempo real">Atividade recente</SectionTitle>
      <article className="m-card m-activity">
        {RECENT_ACTIVITY.map((item) => (
          <div className="m-activity-row" key={item.id}>
            <span className={`m-activity-dot m-tone-${item.tone}`} aria-hidden="true" />
            <p>{item.text}</p>
            <small>{item.time}</small>
          </div>
        ))}
      </article>

      <p className="m-disclaimer">
        Prévia com dados fictícios · nenhuma cobrança ou mensagem real é enviada.
      </p>
    </div>
  );
}
