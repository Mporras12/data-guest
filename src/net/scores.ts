// Ranking guardado: una fila por partida terminada; la tabla muestra la mejor de cada nombre.
import type { Pool } from '../data/equipment';
import type { Difficulty } from '../types';
import { SERVER_TIME, type Store } from './store';

export type ScoreMode = 'solo' | 'multi';

export interface ScoreRow {
  name: string;
  total: number;
  difficulty: Difficulty;
  pool: Pool;
  ts: number;
}

/** `gameId` evita guardar dos veces la misma partida. */
export async function saveScore(store: Store, mode: ScoreMode, gameId: string, row: Omit<ScoreRow, 'ts'>) {
  const path = `scores/${mode}/${gameId}_${store.uid}`;
  if (await store.get(path)) return;
  await store.set(path, {
    name: row.name.trim().slice(0, 18),
    total: row.total,
    difficulty: row.difficulty,
    pool: row.pool,
    uid: store.uid,
    ts: SERVER_TIME,
  });
}

const nameKey = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

export async function loadRanking(store: Store, mode: ScoreMode): Promise<ScoreRow[]> {
  const rows = (await store.top(`scores/${mode}`, 'total', 300)) as ScoreRow[];
  const best = new Map<string, ScoreRow>();
  for (const r of rows) {
    const k = nameKey(r.name);
    const cur = best.get(k);
    if (!cur || r.total > cur.total) best.set(k, r);
  }
  return [...best.values()].sort((a, b) => b.total - a.total).slice(0, 50);
}
