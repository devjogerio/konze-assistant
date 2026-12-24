import { Link } from 'react-router';

import type { NavItem } from '../app/navigation';

interface ModulePlaceholderPageProps {
  readonly item: NavItem;
}

/** Página de módulo ainda não implementado: mostra escopo, fase, plano e backlog. */
export function ModulePlaceholderPage({ item }: ModulePlaceholderPageProps) {
  return (
    <div className="page module-page">
      <header className="module-head">
        <span className="eyebrow eyebrow-dark">
          {item.group} · {item.phase}
        </span>
        <h1>{item.label}</h1>
        <p>{item.summary}</p>
        <div className="tag-row">
          <span className="pill pill-dark">{item.plan}</span>
          {item.backlogIds.map((id) => (
            <span className="pill pill-mono" key={id}>
              {id}
            </span>
          ))}
        </div>
      </header>

      <div className="module-panels">
        <article className="panel">
          <span className="panel-index">01</span>
          <h2>O que entra aqui</h2>
          <ul className="check-list">
            {item.deliverables.map((deliverable) => (
              <li key={deliverable}>{deliverable}</li>
            ))}
          </ul>
        </article>

        <article className="panel panel-muted">
          <span className="panel-index">02</span>
          <h2>Status de desenvolvimento</h2>
          <p>
            Módulo mapeado e roteirizado, ainda sem implementação funcional. A construção começa
            pela história de maior prioridade em <code>docs/05-backlog-essencial.md</code> ou{' '}
            <code>docs/06-backlog-frota-e-web.md</code>, seguindo os critérios de aceite e o
            Definition of Done de <code>docs/08-qualidade-e-operacao.md</code>.
          </p>
          <p className="panel-note">
            Antes de codar, confirme as regras marcadas como “a validar” em{' '}
            <code>docs/04-modulos-e-regras.md</code>.
          </p>
        </article>
      </div>

      <Link className="back-link" to="/">
        ← Voltar para a visão geral
      </Link>
    </div>
  );
}
