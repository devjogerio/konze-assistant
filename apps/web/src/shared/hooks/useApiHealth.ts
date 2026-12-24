import { useEffect, useState } from 'react';

import { DEMO_MODE } from '../../shared/build';

export type ApiHealthState = 'checking' | 'online' | 'offline' | 'demo';

const HEALTH_URL = '/api/v1/health';

/**
 * Consulta o healthcheck da API uma vez ao abrir o painel; no build de demonstração
 * (GitHub Pages) não há API pública, então o estado fica explicitamente "demo".
 */
export function useApiHealth(): ApiHealthState {
  const [state, setState] = useState<ApiHealthState>(DEMO_MODE ? 'demo' : 'checking');

  useEffect(() => {
    if (DEMO_MODE) {
      return;
    }
    const controller = new AbortController();

    async function check(): Promise<void> {
      try {
        const response = await fetch(HEALTH_URL, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setState(response.ok ? 'online' : 'offline');
        }
      } catch {
        if (!controller.signal.aborted) {
          setState('offline');
        }
      }
    }

    void check();
    return () => controller.abort();
  }, []);

  return state;
}
