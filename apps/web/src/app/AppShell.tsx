import { NavLink, Outlet } from 'react-router';

import { Icon } from '../shared/components/Icon';
import { NAV_GROUPS, moduleHref } from './navigation';

/** Casca responsiva do painel: marca, navegação por módulos e área de conteúdo. */
export function AppShell() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand" aria-label="Konze, voltar para a visão geral">
          <span className="brand-mark">K</span>
          <span className="brand-text">
            <strong>Konze</strong>
            <small>Assistente Inteligente</small>
          </span>
        </NavLink>

        <nav className="nav" aria-label="Navegação principal">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link nav-home${isActive ? ' active' : ''}`}
          >
            <span>Visão geral</span>
            <span className="nav-dot" aria-hidden="true" />
          </NavLink>

          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-group-label">{group.label}</p>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={moduleHref(item)}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  <span>{item.label}</span>
                  <span className="nav-phase">{item.phase.replace('Fase ', 'F')}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <NavLink to="/app" className="sidebar-mobile-link">
          <span>
            <small>Experiência de bolso</small>
            Abrir app mobile
          </span>
          <Icon name="chevronRight" size={17} />
        </NavLink>

        <div className="sidebar-foot">
          <p>Base técnica v0.1</p>
          <small>Opção 3 como alvo · módulos habilitados por plano</small>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
