import { Link } from 'react-router';

import { useToast } from '../../app/MobileAppShell';
import { NAV_GROUPS } from '../../app/navigation';
import { DEMO_MODE, REPO_URL, formatBuildTime } from '../../shared/build';
import { Icon } from '../../shared/components/Icon';
import { ScreenHeader, SectionTitle, StatusPill } from './screen-parts';

/** Aba "Mais": perfil da locadora, catálogo de módulos e informações da prévia. */
export function MobileMoreScreen() {
  const notify = useToast();

  return (
    <div className="m-screen">
      <ScreenHeader eyebrow="Gestão" title="Mais" />

      <section className="m-profile" aria-label="Perfil da locadora">
        <span className="m-profile-mark">K</span>
        <div>
          <strong>Konze Locação e Comércio</strong>
          <small>Plano Gestão Web · prévia do produto</small>
          <div className="m-tags m-tags-spaced">
            <StatusPill tone="ok">Opção 3</StatusPill>
            <StatusPill tone="muted">até 50 veículos</StatusPill>
          </div>
        </div>
      </section>

      <SectionTitle aside="15 módulos">Mapa de funcionalidades</SectionTitle>
      <div className="m-module-groups">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="m-group-label">{group.label}</p>
            <div className="m-list m-list-tight">
              {group.items.map((item) => (
                <Link
                  key={item.path}
                  to={`/app/mais/modulos/${item.path}`}
                  className="m-card m-module-link"
                >
                  <span className="m-module-link-text">
                    <strong>{item.label}</strong>
                    <small>{item.summary}</small>
                  </span>
                  <span className="m-module-link-side">
                    <small>{item.phase.replace('Fase ', 'F')}</small>
                    <Icon name="chevronRight" size={16} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      <SectionTitle>Sobre esta prévia</SectionTitle>
      <article className="m-card m-about">
        <button
          type="button"
          className="m-about-row"
          onClick={() =>
            notify('Dados fictícios: nenhuma informação real de motorista ou veículo.')
          }
        >
          <span>
            <strong>Modo demonstração</strong>
            <small>
              {DEMO_MODE ? 'Publicado automaticamente no GitHub Pages' : 'Execução local'}
            </small>
          </span>
          <StatusPill tone="info">fictício</StatusPill>
        </button>
        <div className="m-about-row">
          <span>
            <strong>Última publicação</strong>
            <small>{formatBuildTime()}</small>
          </span>
        </div>
        <a className="m-about-row" href={REPO_URL} target="_blank" rel="noreferrer">
          <span>
            <strong>Repositório do projeto</strong>
            <small>código, backlog e documentação</small>
          </span>
          <Icon name="external" size={17} />
        </a>
        <Link className="m-about-row" to="/">
          <span>
            <strong>Abrir painel web</strong>
            <small>roadmap, módulos e arquitetura</small>
          </span>
          <Icon name="chevronRight" size={17} />
        </Link>
      </article>

      <p className="m-disclaimer">
        Konze · Assistente Inteligente · versão mobile 0.1. Valores e regras seguem a proposta
        comercial e estão sujeitos à validação do contrato.
      </p>
    </div>
  );
}
