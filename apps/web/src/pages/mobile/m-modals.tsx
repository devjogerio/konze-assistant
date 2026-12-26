import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { Icon, type IconName } from '../../shared/components/Icon';

/**
 * Sistema de modals do app mobile: folhas de detalhe (bottom sheets) e diálogos
 * centrados de confirmação, formulário e seleção. Todas as ações da demonstração
 * avisam que nada é persistido — nenhum dado real é alterado.
 */

interface ModalLayerProps {
  readonly onClose: () => void;
  readonly z?: number;
  readonly children: ReactNode;
}

/** Camada fixa dentro do aparelho: escurece o fundo, fecha no clique e no Esc. */
function ModalLayer({ onClose, z = 40, children }: ModalLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  // Portal para fora do .mobile-scroll (que cliparia o modal) até a casca do app.
  const [host] = useState<HTMLElement | null>(() =>
    document.querySelector<HTMLElement>('.mobile-app'),
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    ref.current?.focus();
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!host) return null;
  return createPortal(
    <div className="m-modal-layer" style={{ zIndex: z }} ref={ref} tabIndex={-1}>
      <div className="m-modal-backdrop" aria-hidden="true" onClick={onClose} />
      {children}
    </div>,
    host,
  );
}

function ModalHeader({
  eyebrow,
  title,
  onClose,
  pill,
  titleId,
}: {
  readonly eyebrow?: string;
  readonly title: string;
  readonly onClose: () => void;
  readonly pill?: ReactNode;
  readonly titleId: string;
}) {
  return (
    <header className="m-modal-head">
      <div className="m-modal-head-text">
        {eyebrow ? <span className="m-eyebrow">{eyebrow}</span> : null}
        <h2 id={titleId}>{title}</h2>
        {pill}
      </div>
      <button
        type="button"
        className="m-icon-button"
        aria-label="Fechar"
        onClick={onClose}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </header>
  );
}

/** Folha de detalhe completa: sobe de baixo e ocupa a tela do aparelho. */
export function DetailSheet({
  open,
  onClose,
  eyebrow,
  title,
  pill,
  footer,
  z,
  children,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly eyebrow?: string;
  readonly title: string;
  readonly pill?: ReactNode;
  readonly footer?: ReactNode;
  readonly z?: number;
  readonly children: ReactNode;
}) {
  const titleId = useId();
  if (!open) return null;
  return (
    <ModalLayer onClose={onClose} z={z}>
      <section className="m-modal-card m-modal-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <span className="m-modal-handle" aria-hidden="true" />
        <ModalHeader eyebrow={eyebrow} title={title} onClose={onClose} pill={pill} titleId={titleId} />
        <div className="m-modal-body">{children}</div>
        {footer ? <footer className="m-modal-footer">{footer}</footer> : null}
      </section>
    </ModalLayer>
  );
}

/** Linha rotulada usada dentro das folhas de detalhe. */
export function SheetRow({
  label,
  value,
  hint,
}: {
  readonly label: string;
  readonly value: ReactNode;
  readonly hint?: string;
}) {
  return (
    <div className="m-sheet-row">
      <span>{label}</span>
      <div>
        <strong>{value}</strong>
        {hint ? <small>{hint}</small> : null}
      </div>
    </div>
  );
}

/** Bloco de linhas com título curto dentro da folha. */
export function SheetBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="m-sheet-block">
      <p className="m-sheet-block-title">{title}</p>
      <div className="m-sheet-rows">{children}</div>
    </div>
  );
}

interface ConfirmModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly message: ReactNode;
  readonly icon?: IconName;
  readonly confirmLabel: string;
  readonly danger?: boolean;
  readonly z?: number;
  readonly onConfirm: () => void;
}

/** Diálogo centrado de confirmação (ex.: excluir, dar baixa, acionar fluxo). */
export function ConfirmModal({
  open,
  onClose,
  title,
  message,
  icon = 'check',
  confirmLabel,
  danger = false,
  z = 50,
  onConfirm,
}: ConfirmModalProps) {
  const titleId = useId();
  if (!open) return null;
  return (
    <ModalLayer onClose={onClose} z={z}>
      <section
        className={`m-modal-card m-modal-center${danger ? ' m-modal-danger' : ''}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <span className={`m-confirm-icon${danger ? ' danger' : ''}`}>
          <Icon name={icon} size={22} />
        </span>
        <h2 id={titleId}>{title}</h2>
        <div className="m-confirm-message">{message}</div>
        <div className="m-confirm-actions">
          <button type="button" className="m-button m-button-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="button"
            className={`m-button ${danger ? 'm-button-danger' : 'm-button-forest'}`}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </ModalLayer>
  );
}

interface FormModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly eyebrow?: string;
  readonly title: string;
  readonly submitLabel: string;
  readonly z?: number;
  readonly onSubmit: () => void;
  readonly children: ReactNode;
}

/** Diálogo de criação/edição: formulário centrado com botão de salvar. */
export function FormModal({
  open,
  onClose,
  eyebrow,
  title,
  submitLabel,
  z = 50,
  onSubmit,
  children,
}: FormModalProps) {
  const titleId = useId();
  if (!open) return null;
  return (
    <ModalLayer onClose={onClose} z={z}>
      <section className="m-modal-card m-modal-center m-modal-form" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <ModalHeader eyebrow={eyebrow} title={title} onClose={onClose} titleId={titleId} />
        <form
          className="m-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
            onClose();
          }}
        >
          <div className="m-modal-body">{children}</div>
          <footer className="m-modal-footer">
            <button type="button" className="m-button m-button-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="m-button m-button-forest">
              {submitLabel}
            </button>
          </footer>
        </form>
      </section>
    </ModalLayer>
  );
}

/** Campo do formulário com rótulo sempre visível. */
export function FormField({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <label className="m-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export interface SelectOption {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly right?: ReactNode;
}

interface SelectModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly eyebrow?: string;
  readonly title: string;
  readonly options: readonly SelectOption[];
  readonly z?: number;
  readonly onSelect: (option: SelectOption) => void;
}

/** Folha de seleção: escolhe um item de uma lista (ex.: veículo, ação). */
export function SelectModal({
  open,
  onClose,
  eyebrow,
  title,
  options,
  z = 50,
  onSelect,
}: SelectModalProps) {
  const titleId = useId();
  if (!open) return null;
  return (
    <ModalLayer onClose={onClose} z={z}>
      <section className="m-modal-card m-modal-sheet m-modal-select" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <span className="m-modal-handle" aria-hidden="true" />
        <ModalHeader eyebrow={eyebrow} title={title} onClose={onClose} titleId={titleId} />
        <div className="m-modal-body">
          {options.length === 0 ? (
            <p className="m-card-text">Nenhum item disponível para seleção.</p>
          ) : (
            <div className="m-list m-list-tight">
              {options.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  className="m-select-option"
                  onClick={() => {
                    onSelect(option);
                    onClose();
                  }}
                >
                  <span className="m-select-text">
                    <strong>{option.label}</strong>
                    {option.description ? <small>{option.description}</small> : null}
                  </span>
                  {option.right ?? (
                    <span className="m-chevron">
                      <Icon name="chevronRight" size={16} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </ModalLayer>
  );
}
