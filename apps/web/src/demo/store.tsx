import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';

import { createInitialState, demoReducer, type DemoAction, type DemoState } from './operations';

const STORAGE_KEY = 'konze-demo-state-v2';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Recupera o estado demo salvo, preenchendo campos ausentes com os dados iniciais. */
export function loadDemoState(): DemoState {
  const initial = createInitialState();
  if (typeof window === 'undefined') return initial;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return initial;
    const vehicles = Array.isArray(parsed.vehicles)
      ? (parsed.vehicles as DemoState['vehicles'])
      : initial.vehicles;
    const threads = Array.isArray(parsed.threads)
      ? (parsed.threads as DemoState['threads'])
      : initial.threads;
    const templates = Array.isArray(parsed.templates)
      ? (parsed.templates as DemoState['templates'])
      : initial.templates;
    const incidents = Array.isArray(parsed.incidents)
      ? (parsed.incidents as DemoState['incidents'])
      : initial.incidents;
    const activities = Array.isArray(parsed.activities)
      ? (parsed.activities as DemoState['activities'])
      : initial.activities;
    const settings =
      isRecord(parsed.settings)
        ? { ...initial.settings, ...(parsed.settings as Partial<DemoState['settings']>) }
        : initial.settings;
    const profile = isRecord(parsed.profile)
      ? { ...initial.profile, ...(parsed.profile as Partial<DemoState['profile']>) }
      : initial.profile;
    return { vehicles, threads, templates, settings, incidents, activities, profile };
  } catch {
    return initial;
  }
}

export interface DemoStoreValue {
  readonly state: DemoState;
  readonly dispatch: (action: DemoAction) => void;
  readonly reset: () => void;
}

const DemoStoreContext = createContext<DemoStoreValue | null>(null);

export function DemoStoreProvider({ children }: { readonly children: ReactNode }) {
  const [state, dispatch] = useReducer(demoReducer, undefined, loadDemoState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Armazenamento indisponível (navegação privada): mantém apenas em memória.
    }
  }, [state]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        dispatch({ type: 'RESET' });
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignora armazenamento indisponível
    }
    dispatch({ type: 'RESET' });
  }, []);

  const value = useMemo<DemoStoreValue>(
    () => ({ state, dispatch, reset }),
    [state, reset],
  );

  return <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>;
}

export function useDemoStore(): DemoStoreValue {
  const context = useContext(DemoStoreContext);
  if (!context) {
    throw new Error('useDemoStore precisa estar dentro de <DemoStoreProvider>.');
  }
  return context;
}
