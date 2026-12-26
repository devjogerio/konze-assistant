import { aiServiceStatusSchema } from '@konze/contracts/ai';
import { whatsAppStatusSchema } from '@konze/contracts/whatsapp';
import { useEffect, useState } from 'react';

import { DEMO_MODE } from '../build';

export type EcoState = 'checking' | 'online' | 'offline' | 'demo';

export interface EcosystemHealth {
  readonly loading: boolean;
  readonly ai: EcoState;
  readonly whatsapp: EcoState;
  readonly whatsappDetail: string | null;
  readonly whatsappSession: string | null;
}

const INITIAL: EcosystemHealth = {
  loading: !DEMO_MODE,
  ai: DEMO_MODE ? 'demo' : 'checking',
  whatsapp: DEMO_MODE ? 'demo' : 'checking',
  whatsappDetail: DEMO_MODE ? 'Sessão konze simulada com QR Code fictício.' : null,
  whatsappSession: DEMO_MODE ? 'konze' : null,
};

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown | null> {
  try {
    const response = await fetch(url, { signal });
    return response.ok ? ((await response.json()) as unknown) : null;
  } catch {
    return null;
  }
}

/**
 * Consulta os status do serviço Python e do provedor de WhatsApp através da API.
 * No build de demonstração (GitHub Pages) não há backend: tudo fica marcado como "demo".
 */
export function useEcosystemHealth(): EcosystemHealth {
  const [health, setHealth] = useState<EcosystemHealth>(INITIAL);

  useEffect(() => {
    if (DEMO_MODE) {
      return;
    }
    const controller = new AbortController();

    async function load(): Promise<void> {
      const [aiRaw, whatsappRaw] = await Promise.all([
        fetchJson('/api/v1/ai/status', controller.signal),
        fetchJson('/api/v1/whatsapp/status', controller.signal),
      ]);
      if (controller.signal.aborted) {
        return;
      }
      const ai = aiServiceStatusSchema.safeParse(aiRaw);
      const whatsapp = whatsAppStatusSchema.safeParse(whatsappRaw);
      setHealth({
        loading: false,
        ai: ai.success && ai.data.status === 'online' ? 'online' : 'offline',
        whatsapp: whatsapp.success && whatsapp.data.state === 'connected' ? 'online' : 'offline',
        whatsappDetail: whatsapp.success
          ? `${whatsapp.data.provider} · ${whatsapp.data.state}${whatsapp.data.detail ? ` — ${whatsapp.data.detail}` : ''}`
          : 'API indisponível para consultar o provedor.',
        whatsappSession: whatsapp.success ? whatsapp.data.session : null,
      });
    }

    void load();
    return () => controller.abort();
  }, []);

  return health;
}
