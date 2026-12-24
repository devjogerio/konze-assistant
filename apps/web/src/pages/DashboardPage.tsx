import { Link } from 'react-router';

import { NAV_GROUPS, ROADMAP_PHASES, moduleHref } from '../app/navigation';
import { BUILD_TIME, DEMO_MODE, REPO_URL, formatBuildTime } from '../shared/build';
import { Icon, type IconName } from '../shared/components/Icon';
import {
  useEcosystemHealth,
  type EcoState,
  type EcosystemHealth,
} from '../shared/hooks/useEcosystemHealth';
import { useApiHealth, type ApiHealthState } from '../shared/hooks/useApiHealth';

const HEALTH_LABEL: Record<ApiHealthState, string> = {
  checking: 'verificando',
  online: 'online',
  offline: 'offline',
  demo: 'em modo demonstração',
};

const ECO_LABEL: Record<EcoState, string> = {
  checking: 'verificando',
  online: 'online',
  offline: 'offline',
  demo: 'simulado na demo',
};

const HERO_METRICS = [
  { value: '03 planos', label: 'Essencial · Frota · Gestão Web' },
  { value: '50 veículos', label: 'capacidade máxima prevista' },
  { value: '26ª semana', label: 'grátis após 25 semanas em dia' },
] as const;

interface EcoCard {
  readonly id: 'api' | 'worker' | 'ai' | 'whatsapp';
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
  readonly pills: readonly string[];
}

const ECO_CARDS: readonly EcoCard[] = [
  {
    id: 'api',
    icon: 'shield',
    title: 'API Node.js + PostgreSQL',
    text: 'Fastify 5 com contratos Zod, Drizzle ORM e a migração 0000_init aplicada no Postgres 17 via Docker — 18 tabelas prontas para os módulos.',
    pills: ['Node 24', 'Fastify 5', 'PostgreSQL 17'],
  },
  {
    id: 'worker',
    icon: 'clock',
    title: 'Automação em segundo plano',
    text: 'BullMQ sobre Redis 7 para o lembrete de quinta, o fechamento de sábado, a foto do painel, o placar de fidelidade e os gatilhos de revisão.',
    pills: ['BullMQ', 'Redis 7', 'Fase 2'],
  },
  {
    id: 'ai',
    icon: 'sparkle',
    title: 'IA e OCR em Python',
    text: 'Serviço FastAPI em services/ai com OCR assistido de painel e comprovante PIX, além de FAQ rastreável com fonte e handoff. Nenhuma cobrança ocorre sem revisão humana.',
    pills: ['Python 3.13', 'FastAPI', 'OCR + FAQ'],
  },
  {
    id: 'whatsapp',
    icon: 'chat',
    title: 'WhatsApp em dois provedores',
    text: 'Porta WhatsAppProvider com a Cloud API oficial como padrão de produção e o WPPConnect (sessão por QR) experimental em homologação. Grupos seguem na API oficial.',
    pills: ['Cloud API', 'WPPConnect', 'ADR 0003'],
  },
];

function cardState(card: EcoCard, api: ApiHealthState, health: EcosystemHealth): EcoState {
  if (card.id === 'worker') return 'checking';
  if (card.id === 'api') return api === 'demo' ? 'demo' : api;
  return card.id === 'ai' ? health.ai : health.whatsapp;
}

function cardStateLabel(card: EcoCard, state: EcoState): string {
  if (card.id === 'worker') return 'planejado · Fase 2';
  return ECO_LABEL[state];
}

/** Visão geral da estrutura: status do ecossistema, fases do roadmap e mapa de módulos. */
export function DashboardPage() {
  const apiHealth = useApiHealth();
  const ecoHealth = useEcosystemHealth();

  return (
    <div className="page dashboard">
      {DEMO_MODE ? (
        <div className="demo-banner" role="note">
          <span className="demo-banner-tag">Demonstração pública</span>
          <p>
            Esta prévia no GitHub Pages usa dados fictícios e não conversa com o WhatsApp nem com o
            banco. O código, o plano de implementação e o roadmap estão no{' '}
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              repositório do projeto
            </a>
            .
          </p>
        </div>
      ) : null}

      <header className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Projeto Konze · estrutura + ecossistema</span>
          <h1>Uma locação que fecha o sábado sem planilha.</h1>
          <p>
            Base modular para automatizar cobrança semanal, caução, quilometragem, fidelidade e
            sinistros pelo WhatsApp — com painel web, app mobile e serviços de IA para acompanhar
            lucro, atrasos e revisões.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/app">
              <Icon name="sparkle" size={16} /> Abrir app mobile
            </Link>
            <a className="button button-ghost" href="#roadmap">
              Ver roadmap
            </a>
            <a className="button button-ghost" href="#modulos">
              Explorar módulos
            </a>
          </div>
        </div>

        <div className="hero-panel" aria-label="Resumo do projeto">
          <div className="status-line">
            <span className={`status-dot ${apiHealth}`} aria-hidden="true" />
            <span>API {HEALTH_LABEL[apiHealth]}</span>
            <code>{DEMO_MODE ? 'sem backend' : '/api/v1/health'}</code>
          </div>
          <div className="metric-grid">
            {HERO_METRICS.map((metric) => (
              <div className="metric" key={metric.value}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </div>
            ))}
          </div>
        </div>
      </header>

      <section className="section" id="ecossistema">
        <div className="section-head">
          <div>
            <span className="eyebrow eyebrow-dark">Ecossistema em execução</span>
            <h2>Node, Python e WhatsApp no mesmo fluxo</h2>
          </div>
          <p>
            Quatro peças conversam por contratos tipados. O status é consultado ao vivo na API
            local; na demonstração pública tudo aparece como simulado.
          </p>
        </div>

        <div className="eco-grid">
          {ECO_CARDS.map((card) => {
            const state = cardState(card, apiHealth, ecoHealth);
            const detail =
              card.id === 'whatsapp' && ecoHealth.whatsappDetail
                ? ecoHealth.whatsappDetail
                : card.id === 'ai' && !ecoHealth.loading && state === 'offline'
                  ? 'Defina AI_SERVICE_URL e rode npm run ai:dev para ativar.'
                  : null;
            return (
              <article className="eco-card" key={card.id}>
                <div className="eco-card-top">
                  <span className="eco-icon">
                    <Icon name={card.icon} size={19} />
                  </span>
                  <span
                    className={`eco-state eco-state-${card.id === 'worker' ? 'planned' : state}`}
                  >
                    <span
                      className={`status-dot ${card.id === 'worker' ? 'planned' : state}`}
                      aria-hidden="true"
                    />
                    {cardStateLabel(card, state)}
                  </span>
                </div>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
                {detail ? <p className="eco-detail">{detail}</p> : null}
                <div className="eco-pills">
                  {card.pills.map((pill) => (
                    <span className="pill pill-mono" key={pill}>
                      {pill}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="section" id="roadmap">
        <div className="section-head">
          <div>
            <span className="eyebrow eyebrow-dark">Plano de ação</span>
            <h2>Da fundação ao go-live em 8 semanas</h2>
          </div>
          <p>
            Cada fase tem entregáveis e critérios de aceite próprios, detalhados em{' '}
            <code>docs/01-plano-de-acao.md</code>, <code>docs/09-plano-de-implementacao.md</code> e{' '}
            <code>docs/10-roadmap-de-desenvolvimento.md</code>.
          </p>
        </div>

        <div className="phase-grid">
          {ROADMAP_PHASES.map((phase) => (
            <article className="phase-card" key={phase.phase}>
              <div className="phase-top">
                <span className="phase-badge">{phase.phase}</span>
                <span className="phase-window">{phase.window}</span>
              </div>
              <h3>{phase.title}</h3>
              <p>{phase.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="modulos">
        <div className="section-head">
          <div>
            <span className="eyebrow eyebrow-dark">Mapa funcional</span>
            <h2>Módulos prontos para evoluir</h2>
          </div>
          <p>
            Quinze frentes organizadas por domínio. Cada card aponta para a fase, o plano comercial
            e as histórias correspondentes no backlog.
          </p>
        </div>

        {NAV_GROUPS.map((group) => (
          <div className="module-group" key={group.label}>
            <h3 className="group-title">{group.label}</h3>
            <div className="module-grid">
              {group.items.map((item) => (
                <Link className="module-card" key={item.path} to={moduleHref(item)}>
                  <div className="card-badges">
                    <span className="pill pill-dark">{item.phase}</span>
                    <span className="pill">{item.plan}</span>
                  </div>
                  <h4>{item.label}</h4>
                  <p>{item.summary}</p>
                  <div className="module-card-foot">
                    <span>Abrir módulo</span>
                    <span aria-hidden="true">→</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>

      <footer className="page-foot">
        <span>
          Konze · Assistente Inteligente {DEMO_MODE ? `· demonstração pública` : '· ambiente local'}
          {BUILD_TIME ? ` · build ${formatBuildTime()}` : ''}
        </span>
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          github.com/devjogerio/konze-assistant
        </a>
      </footer>
    </div>
  );
}
