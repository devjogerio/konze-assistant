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
  | 'chevronLeft'
  | 'arrowLeft'
  | 'x'
  | 'check'
  | 'clock'
  | 'bolt'
  | 'plus'
  | 'shield'
  | 'sparkle'
  | 'external'
  | 'more'
  | 'sun'
  | 'moon'
  | 'lock'
  | 'unlock'
  | 'wrench'
  | 'chart'
  | 'copy'
  | 'fileText'
  | 'edit'
  | 'trash'
  | 'user'
  | 'sliders'
  | 'template'
  | 'phone'
  | 'refresh'
  | 'battery'
  | 'wallet';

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
  x: ['M6 6l12 12', 'M18 6 6 18'],
  chevronLeft: ['m15 6-6 6 6 6'],
  sun: [
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
    'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  ],
  moon: ['M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z'],
  lock: ['M6 11h12v10H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  unlock: ['M6 11h12v10H6z', 'M8.5 11V8a3.5 3.5 0 0 1 6.6-1.6'],
  wrench: ['M14.5 6.5a4 4 0 0 0-5.4 5.4L3 18l3 3 6.1-6.1a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.4-.6-.6-2.4 2.4-2.4Z'],
  chart: ['M4 20V10M10 20V4M16 20v-7M22 20H2'],
  copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  fileText: ['M6 3h8l4 4v14H6z', 'M14 3v4h4M9 12h6M9 16h6'],
  edit: ['M4 20h4l11-11-4-4L4 16v4Z', 'm13.5 6.5 4 4'],
  trash: ['M4 7h16', 'M9 7V4h6v3M6 7l1 14h10l1-14', 'M10 11v6M14 11v6'],
  user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4 21a8 8 0 0 1 16 0'],
  sliders: ['M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0', 'M14 4v4M8 10v4M16 16v4'],
  template: ['M4 4h16v16H4z', 'M4 9h16M9 9v11'],
  phone: ['M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z'],
  refresh: ['M20 11A8 8 0 0 0 6.3 6.3L4 8.5', 'M4 4v4.5h4.5', 'M4 13a8 8 0 0 0 13.7 4.7L20 15.5', 'M20 20v-4.5h-4.5'],
  battery: ['M3 8h15v8H3z', 'M21 11v2', 'M6 11v2M9 11v2M12 11v2'],
  wallet: ['M3 7h18v13H3z', 'M3 7V5h14v2', 'M16 12h5v4h-5a2 2 0 0 1 0-4Z'],
};

interface IconProps {
  readonly name: IconName;
  readonly size?: number;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

/** Ícones de linha (24×24) usados no app mobile e no painel. */
export function Icon({ name, size = 20, className, style }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      style={style}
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
