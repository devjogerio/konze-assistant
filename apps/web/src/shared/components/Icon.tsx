export type IconName =
  | 'home'
  | 'car'
  | 'receipt'
  | 'chat'
  | 'grid'
  | 'bell'
  | 'search'
  | 'send'
  | 'camera'
  | 'qr'
  | 'alert'
  | 'chevronRight'
  | 'arrowLeft'
  | 'check'
  | 'clock'
  | 'bolt'
  | 'plus'
  | 'shield'
  | 'sparkle'
  | 'external'
  | 'more';

const PATHS: Record<IconName, readonly string[]> = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5'],
  car: [
    'M5 17h14M6.5 17 5 12l1.8-4.2h10.4L19 12l-1.5 5',
    'M4.5 12h15',
    'M7.5 17.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0Z',
    'M13.5 17.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0Z',
  ],
  receipt: ['M6 3h12v18l-3-2-3 2-3-2-3 2V3Z', 'M9 8h6M9 12h6M9 16h4'],
  chat: [
    'M21 11.5a8.4 8.4 0 0 1-8.5 8.5H4l2-4a8.5 8.5 0 1 1 15-4.5Z',
    'M8.5 12h.01M12 12h.01M15.5 12h.01',
  ],
  grid: ['M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],
  bell: ['M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6', 'M10 20a2 2 0 0 0 4 0'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z', 'm16.5 16.5 4.5 4.5'],
  send: ['M22 2 11 13', 'M22 2 15 22l-4-9-9-4Z'],
  camera: ['M4 8h3l2-3h6l2 3h3v11H4V8Z', 'M12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z'],
  qr: [
    'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z',
    'M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z',
  ],
  alert: ['M12 3 2 21h20L12 3Z', 'M12 9v5', 'M12 17.5h.01'],
  chevronRight: ['m9 6 6 6-6 6'],
  arrowLeft: ['M19 12H5', 'm11 6-6 6 6 6'],
  check: ['m5 12 5 5L20 7'],
  clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 7v5l3 2'],
  bolt: ['m13 2-9 12h7l-1 8 9-12h-7l1-8Z'],
  plus: ['M12 5v14M5 12h14'],
  shield: ['M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z', 'm9 12 2 2 4-4'],
  sparkle: [
    'm12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z',
    'M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z',
  ],
  external: [
    'M14 4h6v6',
    'M20 4 11 13',
    'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  ],
  more: [
    'M5 12h.01M12 12h.01M19 12h.01',
  ],
};

interface IconProps {
  readonly name: IconName;
  readonly size?: number;
  readonly className?: string;
}

/** Ícones de linha (24×24) usados no app mobile e no painel. */
export function Icon({ name, size = 20, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}
