import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { browserSessionPersistence, inMemoryPersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import {
  get,
  getDatabase,
  limitToLast,
  onDisconnect,
  onValue,
  orderByChild,
  query,
  ref,
  remove,
  runTransaction,
  set,
  update,
} from 'firebase/database';
import type { Store } from './store';

export async function connectFirebase(config: FirebaseOptions): Promise<Store> {
  const app = initializeApp(config);
  // Identidad por pestaña: sobrevive a recargar y permite jugar en varias pestañas.
  const auth = initializeAuth(app, { persistence: [browserSessionPersistence, inMemoryPersistence] });
  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;

  const db = getDatabase(app);
  const at = (path: string) => ref(db, path);
  let offset = 0;
  onValue(at('.info/serverTimeOffset'), (s) => {
    offset = Number(s.val()) || 0;
  });

  return {
    uid: user.uid,
    now: () => Date.now() + offset,
    get: async (path) => (await get(at(path))).val(),
    set: (path, value) => set(at(path), value),
    update: (path, values) => update(at(path), values),
    remove: (path) => remove(at(path)),
    transaction: async (path, fn) => (await runTransaction(at(path), fn, { applyLocally: false })).committed,
    onValue: (path, cb, onError) => onValue(at(path), (s) => cb(s.val()), onError),
    onConnected: (cb) => onValue(at('.info/connected'), (s) => cb(s.val() === true)),
    onDisconnectSet: (path, value) => onDisconnect(at(path)).set(value),
    cancelOnDisconnect: (path) => onDisconnect(at(path)).cancel(),
    top: async (path, child, limit) => {
      const snap = await get(query(at(path), orderByChild(child), limitToLast(limit)));
      const rows: unknown[] = [];
      snap.forEach((s) => {
        rows.push(s.val());
      });
      return rows.reverse();
    },
  };
}
