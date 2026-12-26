import { Link, useParams } from 'react-router';

import { MODULE_ROUTES } from '../../app/navigation';
import { Icon } from '../../shared/components/Icon';
import { ScreenHeader, StatusPill } from './screen-parts';

/** Detalhe de um módulo dentro do app, com escopo, fase, plano e histórias do backlog. */
export function MobileModuleDetailScreen() {
  const { path = '' } = useParams<{ path: string }>();
  const item = MODULE_ROUTES.find((route) => route.path === path);

  if (!item) {
    return (
      <div className="m-screen">
        <ScreenHeader eyebrow="Módulos" title="Não encontrado" />
        <article className="m-card m-empty">
          <Icon name="search" size={22} />
          <strong>Este módulo não existe no catálogo</strong>
          <p>Volte ao mapa de funcionalidades e escolha outro item.</p>
        </article>
        <Link className="m-button m-button-soft" to="/app/mais">
          <Icon name="arrowLeft" size={15} /> Voltar para Mais
        </Link>
      </div>
    );
  }

  return (
    <div className="m-screen">
      <Link className="m-back" to="/app/mais">
        <Icon name="arrowLeft" size={16} /> Mapa de funcionalidades
      </Link>

      <ScreenHeader eyebrow={`${item.group} · ${item.phase}`} title={item.label} />

      <article className="m-card">
        <p className="m-card-text">{item.summary}</p>
        <div className="m-tags m-tags-spaced">
          <StatusPill tone="ok">{item.plan}</StatusPill>
          {item.backlogIds.map((id) => (
            <StatusPill key={id} tone="muted">
              {id}
            </StatusPill>
          ))}
        </div>
      </article>

      <article className="m-card">
        <p className="m-group-label">O que entra aqui</p>
        <ul className="m-check-list">
          {item.deliverables.map((deliverable) => (
            <li key={deliverable}>
              <span className="m-check-dot">
                <Icon name="check" size={12} />
              </span>
              {deliverable}
            </li>
          ))}
        </ul>
      </article>

      <article className="m-card m-card-muted">
        <p className="m-group-label">Status de desenvolvimento</p>
        <p className="m-card-text">
          Módulo roteirizado no backlog e na arquitetura. A implementação segue o plano em{' '}
          <code>docs/09-plano-de-implementacao.md</code> e os critérios de aceite das histórias{' '}
          {item.backlogIds.join(', ')}.
        </p>
      </article>

      <Link className="m-button m-button-forest" to={`/${item.path}`}>
        Abrir versão desktop do módulo <Icon name="chevronRight" size={15} />
      </Link>
    </div>
  );
}
