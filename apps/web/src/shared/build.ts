export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

export const REPO_URL =
  import.meta.env.VITE_REPO_URL ?? 'https://github.com/devjogerio/konze-assistant';

export const BUILD_TIME = typeof __BUILD_TIME__ === 'string' ? __BUILD_TIME__ : '';

/** Data/hora do build atual; no GitHub Pages mostra quando o site foi republicado. */
export function formatBuildTime(): string {
  if (!BUILD_TIME) {
    return 'agora';
  }
  const parsed = new Date(BUILD_TIME);
  if (Number.isNaN(parsed.getTime())) {
    return BUILD_TIME;
  }
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(
    parsed,
  );
}
