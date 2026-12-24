import { useState } from 'react';
import { Link } from 'react-router';

import { NAV_GROUPS } from '../../app/navigation';
import { DEMO_MODE, REPO_URL, formatBuildTime } from '../../shared/build';
import { Icon } from '../../shared/components/Icon';
import { DetailSheet, SheetBlock, SheetRow } from './m-modals';
import { ScreenHeader, SectionTitle, StatusPill } from './screen-parts';

type MoreModal =
  | { kind: 'profile' }
  | { kind: 'demo' }
  | { kind: 'build' }
  | null;

/** Aba "Mais": perfil da locadora, catálogo de módulos e detalhes da prévia. */
export function MobileMoreScreen() {
  const [modal, setModal] = useState<MoreModal>(null);

  return (
    <div className="m-screen">
      <ScreenHeader eyebrow="Gestão" title="Mais" />

      <button
        type="button"
        className="m-profile m-profile-card"
        aria-label="Ver detalhes da locadora"
        onClick={() => setModal({ kind: 'profile' })}
      >
        <span className="m-profile-mark">K</span>
        <div>
          <strong>Konze Locação e Comércio</strong>
          <small>Plano Gestão Web · prévia do produto</small>
          <div className="m-tags m-tags-spaced">
            <StatusPill tone="ok">Opção 3</StatusPill>
            <StatusPill tone="muted">até 50 veículos</StatusPill>
          </div>
        </div>
      </button>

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
          onClick={() => setModal({ kind: 'demo' })}
        >
          <span>
            <strong>Modo demonstração</strong>
            <small>
              {DEMO_MODE ? 'Publicado automaticamente no GitHub Pages' : 'Execução local'}
            </small>
          </span>
          <StatusPill tone="info">fictício</StatusPill>
        </button>
        <button type="button" className="m-about-row" onClick={() => setModal({ kind: 'build' })}>
          <span>
            <strong>Última publicação</strong>
            <small>{formatBuildTime()}</small>
          </span>
          <Icon name="chevronRight" size={17} />
        </button>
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

      {/* ---------- Perfil da locadora ---------- */}
      <DetailSheet
        open={modal?.kind === 'profile'}
        onClose={() => setModal(null)}
        eyebrow="Gestão"
        title="Konze Locação e Comércio"
        pill={<StatusPill tone="ok">Opção 3 · Gestão Web</StatusPill>}
        footer={
          <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
            Fechar
          </button>
        }
      >
        <SheetBlock title="Plano contratado">
          <SheetRow label="Opção" value="3 · Gestão Web" hint="proposta comercial de 22/12/2026" />
          <SheetRow label="Capacidade" value="até 50 veículos" />
          <SheetRow label="Canal" value="WhatsApp Cloud API oficial" hint="WPPConnect apenas em homologação" />
          <SheetRow label="IA e OCR" value="incluso (Opção 1)" hint="FAQ rastreável e OCR assistido" />
        </SheetBlock>
        <SheetBlock title="Regras do contrato">
          <SheetRow label="Fechamento" value="sábado · R$ 1.150,00/semana" />
          <SheetRow label="Caução" value="9 × R$ 150,00" />
          <SheetRow label="Franquia km" value="1.800 km/semana" hint="excedente R$ 0,88/km" />
          <SheetRow label="Fidelidade" value="26ª semana grátis" hint="25 semanas consecutivas em dia" />
          <SheetRow label="Sinistros" value="Universo · 0800 222 8000" hint="matrícula 1641362" />
        </SheetBlock>
        <p className="m-inline-note">
          Toque em “Modo demonstração” para entender o que é fictício nesta prévia.
        </p>
      </DetailSheet>

      {/* ---------- Modo demonstração ---------- */}
      <DetailSheet
        open={modal?.kind === 'demo'}
        onClose={() => setModal(null)}
        eyebrow="Sobre esta prévia"
        title="Modo demonstração"
        pill={<StatusPill tone="info">dados fictícios</StatusPill>}
        footer={
          <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
            Fechar
          </button>
        }
      >
        <SheetBlock title="O que você pode fazer aqui">
          <SheetRow label="Interagir" value="todos os cartões abrem detalhes" hint="toque em qualquer card" />
          <SheetRow label="Testar ações" value="criar, editar, isentar, excluir" hint="modals de demonstração" />
          <SheetRow label="Navegar" value="5 abas do app mobile" hint="PWA instalável no celular" />
        </SheetBlock>
        <SheetBlock title="O que NÃO acontece nesta demo">
          <SheetRow label="Cobranças" value="nenhuma cobrança real é feita" />
          <SheetRow label="Mensagens" value="nenhum WhatsApp real é enviado" />
          <SheetRow label="Dados" value="motoristas e veículos são fictícios" hint="nada é persistido" />
        </SheetBlock>
        <p className="m-inline-note">
          A versão de produção conecta a API real, o banco Postgres e o WhatsApp oficial —
          cada ação passa por autenticação e auditoria (Fase 1 em diante).
        </p>
      </DetailSheet>

      {/* ---------- Build e publicação ---------- */}
      <DetailSheet
        open={modal?.kind === 'build'}
        onClose={() => setModal(null)}
        eyebrow="Entrega contínua"
        title="Última publicação"
        pill={<StatusPill tone="muted">{formatBuildTime()}</StatusPill>}
        footer={
          <>
            <button type="button" className="m-button m-button-ghost" onClick={() => setModal(null)}>
              Fechar
            </button>
            <a className="m-button m-button-forest" href={REPO_URL} target="_blank" rel="noreferrer">
              <Icon name="external" size={15} /> Ver repositório
            </a>
          </>
        }
      >
        <SheetBlock title="Como esta prévia é publicada">
          <SheetRow label="Build" value={formatBuildTime()} hint="VITE_DEMO_MODE · dados fictícios" />
          <SheetRow
            label="Deploy"
            value="GitHub Actions → Pages"
            hint="a cada push na main, automaticamente"
          />
          <SheetRow label="CI" value="Node 24 + Postgres 17 + Python 3.13" hint="lint, tipos, testes e build" />
          <SheetRow label="Serviço Python" value="FastAPI · OCR + FAQ" hint="20 testes · mypy --strict" />
        </SheetBlock>
        <p className="m-inline-note">
          {DEMO_MODE
            ? 'Você está na demonstração pública publicada no GitHub Pages.'
            : 'Você está na execução local com a API e o banco ligados.'}
        </p>
      </DetailSheet>
    </div>
  );
}
