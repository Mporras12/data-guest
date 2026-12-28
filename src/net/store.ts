// Contrato mínimo de base de datos en vivo. La app usa Firebase (firebaseStore.ts);
// las pruebas usan una versión en memoria con las mismas reglas de seguridad.

/** Marca que el servidor reemplaza por su propia hora. */
export const SERVER_TIME = { '.sv': 'timestamp' } as const;

export type Unsub = () => void;

export interface Store {
  /** Identidad anónima de esta pestaña. */
  readonly uid: string;
  /** Hora del servidor (ms). */
  now(): number;
  get(path: string): Promise<unknown>;
  set(path: string, value: unknown): Promise<void>;
  update(path: string, values: Record<string, unknown>): Promise<void>;
  remove(path: string): Promise<void>;
  /** Cambia un valor de forma atómica. Devolver undefined cancela el cambio. */
  transaction(path: string, fn: (current: unknown) => unknown): Promise<boolean>;
  onValue(path: string, cb: (value: unknown) => void, onError?: (e: Error) => void): Unsub;
  onConnected(cb: (online: boolean) => void): Unsub;
  /** El servidor escribe este valor si se pierde la conexión. */
  onDisconnectSet(path: string, value: unknown): Promise<void>;
  cancelOnDisconnect(path: string): Promise<void>;
  /** Los `limit` registros con el valor más alto en `child`. */
  top(path: string, child: string, limit: number): Promise<unknown[]>;
}
