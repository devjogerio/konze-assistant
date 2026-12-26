import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link, NavLink, Outlet } from 'react-router';

import { DemoStoreProvider } from '../demo/store';
import { Icon, type IconName } from '../shared/components/Icon';
import { DEMO_MODE, formatBuildTime } from '../shared/build';
import { ThemeProvider, useTheme } from './theme';

const TABS: readonly { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/app', label: 'Início', icon: 'home', end: true },
  { to: '/app/frota', label: 'Frota', icon: 'car' },
  { to: '/app/cobrancas', label: 'Cobranças', icon: 'receipt' },
  { to: '/app/whatsapp', label: 'WhatsApp', icon: 'chat' },
  { to: '/app/mais', label: 'Mais', icon: 'grid' },
];

type Notify = (message: string) => void;
const ToastContext = createContext<Notify>(() => undefined);

/** Mostra uma confirmação breve dentro do app (ações da demonstração não persistem dados reais). */
export function useToast(): Notify {
  return useContext(ToastContext);
}

function formatClock(): string {
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(
    new Date(),
  );
}

function StatusBar() {
  const [time, setTime] = useState(formatClock);

  useEffect(() => {
    const timer = window.setInterval(() => setTime(formatClock()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="phone-status" aria-hidden="true">
      <span className="phone-time">{time}</span>
      <span className="phone-status-icons">
        <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="0.8" />
          <rect x="4.5" y="5.5" width="3" height="6.5" rx="0.8" />
          <rect x="9" y="3" width="3" height="9" rx="0.8" />
          <rect x="13.5" y="0" width="3" height="12" rx="0.8" />
        </svg>
        <svg
          width="16"
          height="12"
          viewBox="0 0 16 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <path d="M1.5 4.2a9.4 9.4 0 0 1 13 0" />
          <path d="M4 6.7a5.9 5.9 0 0 1 8 0" />
          <circle cx="8" cy="9.7" r="1.1" fill="currentColor" stroke="none" />
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
          <rect x="1" y="1" width="20" height="10" rx="3" stroke="currentColor" strokeWidth="1.2" />
          <rect x="3" y="3" width="14" height="6" rx="1.5" fill="currentColor" />
          <path d="M22.5 4.2v3.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
    </div>
  );
}

/** Tela de abertura do app com a marca; some sozinha após a apresentação. */
function SplashScreen() {
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const hideTimer = window.setTimeout(() => setLeaving(true), 1_700);
    const removeTimer = window.setTimeout(() => setGone(true), 2_300);
    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (gone) return null;
  return (
    <div className={`m-splash${leaving ? ' leaving' : ''}`} aria-hidden={leaving || undefined}>
      <div className="m-splash-inner">
        <img
          className="m-splash-logo"
          src={`${import.meta.env.BASE_URL}logo.svg`}
          alt="Konze — Locação de Veículos"
          draggable={false}
        />
        <p className="m-splash-word">KONZE</p>
        <p className="m-splash-sub">Locação de Veículos</p>
        <span className="m-splash-bar" />
      </div>
    </div>
  );
}

/** Aviso fixo no topo: demonstração funcional + alternador de tema claro/escuro. */
function DemoBanner() {
  const [dismissed, setDismissed] = useState(false);
  const { theme, toggleTheme } = useTheme();
  if (dismissed) return null;

  return (
    <div className="m-demo-banner" role="status">
      <Icon name="sparkle" size={14} />
      <p>
        <strong>Demo funcional</strong> · interaja e teste à vontade — dados fictícios, nenhuma
        cobrança ou mensagem real é enviada.
      </p>
      <button
        type="button"
        className="m-demo-icon-btn"
        aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
        title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
        onClick={toggleTheme}
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={13} />
      </button>
      <button
        type="button"
        className="m-demo-icon-btn"
        aria-label="Fechar aviso"
        onClick={() => setDismissed(true)}
      >
        <Icon name="x" size={12} />
      </button>
    </div>
  );
}

function MobileShellContent() {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const { theme, toggleTheme } = useTheme();

  const notify = useCallback<Notify>((message) => {
    setToast(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleToolbarButtonClick = () => {
    notify('Ações do toolbar acionadas (demo).');
    // TODO: Implementar ação específica do toolbar
    // Ex: abrir menu lateral, navegar para determinada seção, etc.
  };

  const toastValue = useMemo(() => notify, [notify]);

  return (
    <div className="mobile-stage">
      <aside className="mobile-intro">
        <span className="mobile-intro-tag">
          <Icon name="sparkle" size={14} /> Versão mobile · prévia interativa
        </span>
        <h1>O Assistente Konze no bolso do gestor.</h1>
        <p>
          Fechamento de sábado, cobrança PIX, foto do painel com leitura IA, caução, 26ª semana
          grátis, quilometragem excedente, sinistros e carregador 220V em uma experiência de
          aplicativo com temas escuro e claro.
        </p>
        <ul className="mobile-intro-list">
          <li>
            <Icon name="check" size={15} /> Visual de app instalável (PWA) com moldura de celular
          </li>
          <li>
            <Icon name="check" size={15} /> Todos os cartões abrem ações e detalhes completos
          </li>
          <li>
            <Icon name="check" size={15} /> Dados fictícios — nenhuma cobrança real é feita aqui
          </li>
          <li>
            <Icon name="check" size={15} /> Tema {theme === 'dark' ? 'escuro' : 'claro'} ativo ·
            alternável no topo do app
          </li>
        </ul>
        <div className="mobile-intro-actions">
          <button type="button" className="button button-primary" onClick={toggleTheme}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={15} />{' '}
            {theme === 'dark' ? 'Ver no tema claro' : 'Ver no tema escuro'}
          </button>
          <Link className="button button-ghost" to="/">
            Ver painel web
          </Link>
        </div>
        <p className="mobile-intro-stamp">
          {DEMO_MODE ? 'Demonstração pública' : 'Ambiente local'} · build {formatBuildTime()}
        </p>
      </aside>

      <div className="phone">
        <div className="phone-screen">
          <div className="phone-island" aria-hidden="true" />
          <StatusBar />
          <ToastContext.Provider value={toastValue}>
            <div className="mobile-app">
              <DemoBanner />
              <main className="mobile-scroll" id="mobile-scroll">
                <div className="mobile-toolbar">
                  <header className="mobile-toolbar-header">
                    <button className="mobile-toolbar-button" onClick={handleToolbarButtonClick}>
                      Ações
                    </button>
                  </header>
                </div>
                <Outlet />
              </main>
              {toast ? (
                <div className="m-toast" role="status">
                  {toast}
                </div>
              ) : null}
              <nav className="tab-bar" aria-label="Navegação do aplicativo">
                {TABS.map((tab) => (
                  <NavLink
                    key={tab.to}
                    to={tab.to}
                    end={tab.end}
                    className={({ isActive }) => `tab-link${isActive ? ' active' : ''}`}
                  >
                    <span className="tab-icon">
                      <Icon name={tab.icon} size={21} />
                    </span>
                    <span>{tab.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
            <SplashScreen />
          </ToastContext.Provider>
        </div>
      </div>
    </div>
  );
}

/** Casca do app mobile: tema, estado demo, splash e navegação por abas. */
export function MobileAppShell() {
  return (
    <ThemeProvider>
      <DemoStoreProvider>
        <MobileShellContent />
      </DemoStoreProvider>
    </ThemeProvider>
  );
}
