/**
 * Konze Mobile — Design System de Componentes
 * Componentes base reutilizáveis baseados nos Design Tokens Oficiais.
 */

import {
  useEffect,
  useId,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from './Icon';

/* ==========================================================================
   KCard
   ========================================================================== */
interface KCardProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly interactive?: boolean;
  readonly elevated?: boolean;
  readonly onClick?: () => void;
  readonly 'aria-label'?: string;
}

export function KCard({
  children,
  className,
  interactive = false,
  elevated = false,
  onClick,
  'aria-label': ariaLabel,
}: KCardProps) {
  return (
    <div
      className={`k-card${interactive ? ' k-card-interactive' : ''}${elevated ? ' k-card-elevated' : ''}${className ? ' ' + className : ''}`}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
    >
      {children}
    </div>
  );
}

/* ==========================================================================
   KButton
   ========================================================================== */
type KButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';

interface KButtonProps {
  readonly children: ReactNode;
  readonly variant?: KButtonVariant;
  readonly size?: 'sm' | 'md' | 'lg';
  readonly full?: boolean;
  readonly icon?: IconName;
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly type?: 'button' | 'submit' | 'reset';
}

export function KButton({
  children,
  variant = 'primary',
  size = 'md',
  full = false,
  icon,
  onClick,
  disabled = false,
  className,
  type = 'button',
}: KButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`k-btn k-btn-${variant} k-btn-${size}${full ? ' k-btn-full' : ''}${icon ? ' k-btn-icon' : ''}${disabled ? ' opacity-50 cursor-not-allowed' : ''}${className ? ' ' + className : ''}`}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}

/* ==========================================================================
   KField / KInput / KSelect / KTextarea
   ========================================================================== */
interface KFieldProps {
  readonly label: string;
  readonly children: ReactNode;
  readonly className?: string;
}

export function KField({ label, children, className }: KFieldProps) {
  return (
    <div className={`k-field${className ? ' ' + className : ''}`}>
      <span className="k-field-label">{label}</span>
      {children}
    </div>
  );
}

interface KInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  readonly label?: string;
}

export function KInput({ label, className, ...props }: KInputProps) {
  return (
    <div className="k-field">
      {label && <span className="k-field-label">{label}</span>}
      <input className={`k-input${className ? ' ' + className : ''}`} {...props} />
    </div>
  );
}

interface KSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  readonly label?: string;
}

export function KSelect({ label, className, children, ...props }: KSelectProps) {
  return (
    <div className="k-field">
      {label && <span className="k-field-label">{label}</span>}
      <select className={`k-select${className ? ' ' + className : ''}`} {...props}>
        {children}
      </select>
    </div>
  );
}

interface KTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  readonly label?: string;
}

export function KTextarea({ label, className, ...props }: KTextareaProps) {
  return (
    <div className="k-field">
      {label && <span className="k-field-label">{label}</span>}
      <textarea className={`k-textarea${className ? ' ' + className : ''}`} {...props} />
    </div>
  );
}

/* ==========================================================================
   KBadge
   ========================================================================== */
type KBadgeTone = 'ok' | 'warn' | 'info' | 'muted' | 'danger';

interface KBadgeProps {
  readonly children: ReactNode;
  readonly tone?: KBadgeTone;
  readonly className?: string;
}

export function KBadge({ children, tone = 'muted', className }: KBadgeProps) {
  return (
    <span className={`k-badge k-badge-${tone}${className ? ' ' + className : ''}`}>
      {children}
    </span>
  );
}

/* ==========================================================================
   KProgress
   ========================================================================== */
type KProgressTone = 'wine' | 'green' | 'amber' | 'rose';

interface KProgressProps {
  readonly value: number;
  readonly tone?: KProgressTone;
  readonly label?: string;
  readonly className?: string;
}

export function KProgress({ value, tone = 'wine', label, className }: KProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      className={`k-progress${className ? ' ' + className : ''}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
    >
      <div className={`k-progress-fill ${tone}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

/* ==========================================================================
   KModal Layer (base para sheets e dialogs centrais)
   ========================================================================== */
interface ModalLayerProps {
  readonly onClose: () => void;
  readonly children: ReactNode;
}

function ModalLayer({ onClose, children }: ModalLayerProps) {
  const [host] = useState<HTMLElement | null>(() =>
    document.querySelector<HTMLElement>('.mobile-app') ?? document.body,
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!host) return null;
  return createPortal(
    <div className="k-modal-overlay" onClick={onClose}>
      <div className="k-modal-backdrop" onClick={onClose} />
      <div className="k-modal-container" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    host,
  );
}

/* ==========================================================================
   KDetailSheet — Folha de detalhe completa (sobe de baixo)
   ========================================================================== */
interface KDetailSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly eyebrow?: string;
  readonly title: string;
  readonly footer?: ReactNode;
  readonly children: ReactNode;
  readonly role?: 'dialog';
  readonly 'aria-modal'?: boolean | 'true' | 'false';
  readonly 'aria-description'?: string;
  readonly onKeyDown?: (event: ReactKeyboardEvent<HTMLElement>) => void;
}

export function KDetailSheet({
  open,
  onClose,
  eyebrow,
  title,
  footer,
  children,
  role,
  'aria-modal': ariaModal,
  'aria-description': ariaDescription,
  onKeyDown,
}: KDetailSheetProps) {
  const titleId = useId();
  if (!open) return null;
  return (
    <ModalLayer onClose={onClose}>
      <section
        className="k-modal-sheet"
        role={role ?? 'dialog'}
        aria-modal={ariaModal ?? true}
        aria-description={ariaDescription}
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
      >
        <header className="k-modal-header">
          <div className="k-modal-header-text">
            {eyebrow ? <span className="k-modal-eyebrow">{eyebrow}</span> : null}
            <h2 className="k-modal-title" id={titleId}>{title}</h2>
          </div>
          <button
            type="button"
            className="k-modal-close"
            aria-label="Fechar"
            autoFocus
            onClick={onClose}
          >
            <Icon name="x" size={18} />
          </button>
        </header>
        <div className="k-modal-body">{children}</div>
        {footer ? <footer className="k-modal-footer">{footer}</footer> : null}
      </section>
    </ModalLayer>
  );
}

/* ==========================================================================
   KConfirmModal — Diálogo centrado de confirmação
   ========================================================================== */
interface KConfirmModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly message?: ReactNode;
  readonly icon?: IconName;
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  readonly danger?: boolean;
  readonly onConfirm: () => void;
}

export function KConfirmModal({
  open,
  onClose,
  title,
  message,
  icon = 'check',
  confirmLabel,
  cancelLabel = 'Cancelar',
  danger = false,
  onConfirm,
}: KConfirmModalProps) {
  const titleId = useId();
  if (!open) return null;
  return (
    <ModalLayer onClose={onClose}>
      <section className="k-modal-center" role="alertdialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="k-modal-header" style={{ borderBottom: 0, paddingBottom: 12 }}>
          <div className="k-modal-header-text">
            <h2 className="k-modal-title" id={titleId}>{title}</h2>
          </div>
          <button
            type="button"
            className="k-modal-close"
            aria-label="Fechar"
            onClick={onClose}
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="k-modal-body" style={{ gap: 16, paddingTop: 0 }}>
          {icon && (
            <div
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 48,
                height: 48,
                margin: '0 auto',
                borderRadius: '50%',
                background: danger ? 'rgba(153, 27, 27, 0.1)' : 'rgba(122, 28, 36, 0.1)',
                color: danger ? 'var(--rose)' : 'var(--brand-wine)',
              }}
            >
              <Icon name={icon} size={22} />
            </div>
          )}
          {message && <div style={{ textAlign: 'center', color: 'var(--ink-soft)', fontSize: '0.76rem', lineHeight: 1.55 }}>{message}</div>}
        </div>
        <footer className="k-modal-footer">
          <KButton variant="ghost" onClick={onClose}>
            {cancelLabel}
          </KButton>
          <KButton variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose(); }}>
            {confirmLabel}
          </KButton>
        </footer>
      </section>
    </ModalLayer>
  );
}

/* ==========================================================================
   KFormModal — Diálogo de criação/edição com formulário
   ========================================================================== */
interface KFormModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly eyebrow?: string;
  readonly title: string;
  readonly submitLabel: string;
  readonly cancelLabel?: string;
  readonly children: ReactNode;
  readonly onSubmit: () => void;
}

export function KFormModal({
  open,
  onClose,
  eyebrow,
  title,
  submitLabel,
  cancelLabel = 'Cancelar',
  children,
  onSubmit,
}: KFormModalProps) {
  const titleId = useId();
  if (!open) return null;
  return (
    <ModalLayer onClose={onClose}>
      <section className="k-modal-center" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="k-modal-header">
          <div className="k-modal-header-text">
            {eyebrow ? <span className="k-modal-eyebrow">{eyebrow}</span> : null}
            <h2 className="k-modal-title" id={titleId}>{title}</h2>
          </div>
          <button
            type="button"
            className="k-modal-close"
            aria-label="Fechar"
            onClick={onClose}
          >
            <Icon name="x" size={18} />
          </button>
        </header>
        <form className="k-modal-body" onSubmit={(e) => { e.preventDefault(); onSubmit(); }} style={{ gap: 12 }}>
          {children}
        </form>
        <footer className="k-modal-footer">
          <KButton variant="ghost" onClick={onClose}>
            {cancelLabel}
          </KButton>
          <KButton variant="primary" type="submit">
            {submitLabel}
          </KButton>
        </footer>
      </section>
    </ModalLayer>
  );
}

/* ==========================================================================
   KSelectModal — Folha de seleção de lista
   ========================================================================== */
export interface KSelectOption {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly right?: ReactNode;
}

interface KSelectModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly eyebrow?: string;
  readonly title: string;
  readonly options: readonly KSelectOption[];
  readonly onSelect: (option: KSelectOption) => void;
}

export function KSelectModal({
  open,
  onClose,
  eyebrow,
  title,
  options,
  onSelect,
}: KSelectModalProps) {
  if (!open) return null;
  return (
    <KDetailSheet open={open} onClose={onClose} eyebrow={eyebrow} title={title}>
      {options.length === 0 ? (
        <p style={{ color: 'var(--ink-soft)', fontSize: '0.76rem', textAlign: 'center' }}>
          Nenhum item disponível para seleção.
        </p>
      ) : (
        <div className="k-list">
          {options.map((option) => (
            <div
              key={option.id}
              className="k-list-item k-list-item-selected"
              onClick={() => { onSelect(option); onClose(); }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(option);
                  onClose();
                }
              }}
              role="button"
              tabIndex={0}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink)' }}>{option.label}</strong>
                {option.description && (
                  <small style={{ color: 'var(--ink-soft)', fontSize: '0.64rem', lineHeight: 1.4 }}>
                    {option.description}
                  </small>
                )}
              </div>
              {option.right ?? <Icon name="chevronRight" size={16} style={{ color: 'var(--muted)' }} />}
            </div>
          ))}
        </div>
      )}
    </KDetailSheet>
  );
}

/* ==========================================================================
   KSheetRow / KSheetBlock
   ========================================================================== */
interface KSheetRowProps {
  readonly label: string;
  readonly value: ReactNode;
  readonly hint?: string;
}

export function KSheetRow({ label, value, hint }: KSheetRowProps) {
  return (
    <div className="k-sheet-row">
      <span>{label}</span>
      <div>
        <strong>{value}</strong>
        {hint ? <small>{hint}</small> : null}
      </div>
    </div>
  );
}

interface KSheetBlockProps {
  readonly title?: string;
  readonly children: ReactNode;
}

export function KSheetBlock({ title, children }: KSheetBlockProps) {
  return (
    <div className="k-sheet-block">
      {title ? <p className="k-sheet-block-title">{title}</p> : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>{children}</div>
    </div>
  );
}

/* ==========================================================================
   KHeader
   ========================================================================== */
interface KHeaderProps {
  readonly eyebrow?: string;
  readonly title: string;
  readonly actions?: ReactNode;
}

export function KHeader({ eyebrow, title, actions }: KHeaderProps) {
  return (
    <div className="k-header">
      <div>
        {eyebrow ? <span className="k-header-eyebrow">{eyebrow}</span> : null}
        <h1 className="k-header-title">{title}</h1>
      </div>
      {actions}
    </div>
  );
}

/* ==========================================================================
   KSection
   ========================================================================== */
interface KSectionProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly children: ReactNode;
  readonly className?: string;
}

export function KSection({ title, subtitle, children, className }: KSectionProps) {
  return (
    <section className={`k-section${className ? ' ' + className : ''}`}>
      <div>
        <h2 className="k-section-title">{title}</h2>
        {subtitle && <span className="k-section-subtitle">{subtitle}</span>}
      </div>
      {children}
    </section>
  );
}

/* ==========================================================================
   KAvatar
   ========================================================================== */
interface KAvatarProps {
  readonly label: string;
  readonly size?: number;
  readonly className?: string;
}

export function KAvatar({ label, size = 40, className }: KAvatarProps) {
  return (
    <span
      className={`k-avatar${className ? ' ' + className : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.35 }}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}

/* ==========================================================================
   KToast
   ========================================================================== */
export function KToast({ message }: { readonly message: string }) {
  return (
    <div className="k-toast" role="status">
      {message}
    </div>
  );
}

/* ==========================================================================
   KDemoBanner — Aviso fixo no topo
   ========================================================================== */
interface KDemoBannerProps {
  readonly onDismiss: () => void;
  readonly dismissed?: boolean;
}

export function KDemoBanner({ onDismiss, dismissed = false }: KDemoBannerProps) {
  if (dismissed) return null;
  return (
    <div className="k-demo-banner" role="status">
      <Icon name="sparkle" size={14} />
      <p>
        <strong>Demo funcional</strong> · interaja e teste à vontade — dados fictícios, nenhuma
        cobrança ou mensagem real é enviada.
      </p>
      <button type="button" aria-label="Fechar aviso" onClick={onDismiss}>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  );
}

/* ==========================================================================
   KEmptyState
   ========================================================================== */
interface KEmptyStateProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly icon?: IconName;
  readonly action?: ReactNode;
}

export function KEmptyState({ title, subtitle, icon, action }: KEmptyStateProps) {
  return (
    <div className="k-empty-state">
      {icon && <Icon name={icon} size={32} style={{ marginBottom: 12, color: 'var(--muted)' }} />}
      <strong>{title}</strong>
      {subtitle && <p>{subtitle}</p>}
      {action}
    </div>
  );
}
