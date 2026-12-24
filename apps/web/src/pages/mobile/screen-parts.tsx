import type { ReactNode } from 'react';

interface ScreenHeaderProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly children?: ReactNode;
}

/** Cabeçalho padrão das telas do app: sobrancelha, título e ação opcional à direita. */
export function ScreenHeader({ eyebrow, title, children }: ScreenHeaderProps) {
  return (
    <header className="m-head">
      <div>
        <span className="m-eyebrow">{eyebrow}</span>
        <h1 className="m-title">{title}</h1>
      </div>
      {children}
    </header>
  );
}

export type Tone = 'ok' | 'warn' | 'info' | 'muted';

export function StatusPill({
  tone,
  children,
}: {
  readonly tone: Tone;
  readonly children: ReactNode;
}) {
  return <span className={`m-pill m-pill-${tone}`}>{children}</span>;
}

interface ProgressBarProps {
  readonly value: number;
  readonly tone?: 'lime' | 'amber' | 'forest' | 'danger';
  readonly label: string;
}

export function ProgressBar({ value, tone = 'forest', label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className="m-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
    >
      <span className={`m-progress-fill m-progress-${tone}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function SectionTitle({
  children,
  aside,
}: {
  readonly children: ReactNode;
  readonly aside?: ReactNode;
}) {
  return (
    <div className="m-section-title">
      <h2>{children}</h2>
      {aside ? <span>{aside}</span> : null}
    </div>
  );
}
