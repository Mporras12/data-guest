import type { FirebaseOptions } from 'firebase/app';
import { PLAYER_COLORS, type Identity } from './protocol';
import type { Store } from './store';

// Lo define public/config-firebase.js (se pega tal cual sale de la consola de Firebase).
declare const firebaseConfig: FirebaseOptions | undefined;

export const isConfigured = () => typeof firebaseConfig !== 'undefined' && !!firebaseConfig?.databaseURL;

let pending: Promise<Store> | null = null;

/** Una sola conexión por pestaña; Firebase se descarga solo cuando hace falta. */
export function getStore(): Promise<Store> {
  if (!isConfigured()) return Promise.reject(new Error('La base de datos en línea todavía no está configurada.'));
  if (!pending) {
    pending = import('./firebaseStore').then((m) => m.connectFirebase(firebaseConfig as FirebaseOptions));
    pending.catch(() => {
      pending = null;
    });
  }
  return pending;
}

export function withTimeout<T>(p: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(message)), ms);
    p.then(resolve, reject).finally(() => clearTimeout(t));
  });
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* almacenamiento no disponible */
  }
}

/** clientId queda vacío hasta entrar a una sala (lo asigna la base de datos). */
export function loadIdentity(): Identity {
  return {
    clientId: '',
    name: safeGet('dg:name') ?? '',
    color: safeGet('dg:color') ?? PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)],
  };
}

export function saveIdentity(id: Pick<Identity, 'name' | 'color'>) {
  safeSet('dg:name', id.name);
  safeSet('dg:color', id.color);
}

export function roomFromUrl(): string {
  try {
    return (new URLSearchParams(window.location.search).get('sala') ?? '').toUpperCase().slice(0, 8);
  } catch {
    return '';
  }
}
