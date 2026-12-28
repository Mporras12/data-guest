import { PX_PER_M, roomAt, type Rect, type RoomId } from '../data/map';
import type { Equipment } from '../data/equipment';
import type { Pt } from './grid';

export const MAX_POINTS = 5000;
export const HINT_PENALTY = 0.15;
export const ROUNDS_PER_GAME = 5;
const EXACT_RADIUS = 35; // px (≈ 1.75 m)

export type Verdict = 'exacto' | 'cuarto' | 'adyacente' | 'fuera';

export interface RoundResult {
  item: Equipment;
  points: number;
  distM: number;
  guess: Pt;
  guessRoom: RoomId | null;
  verdict: Verdict;
  hintUsed: boolean;
  timedOut: boolean;
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  exacto: '¡Ubicación exacta!',
  cuarto: 'Cuarto correcto',
  adyacente: 'Cuarto vecino en la cadena',
  fuera: 'Fuera de zona',
};

export function closestPointOnRect(p: Pt, r: Rect): Pt {
  return {
    x: Math.max(r.x, Math.min(p.x, r.x + r.w)),
    y: Math.max(r.y, Math.min(p.y, r.y + r.h)),
  };
}

export function distToRect(p: Pt, r: Rect) {
  const c = closestPointOnRect(p, r);
  return Math.hypot(p.x - c.x, p.y - c.y);
}

export function scoreGuess(item: Equipment, guess: Pt, hintUsed: boolean, timedOut: boolean): RoundResult {
  const room = roomAt(guess.x, guess.y);
  const d = distToRect(guess, item);
  let points = 0;
  let verdict: Verdict = 'fuera';

  if (room?.id === item.room) {
    if (d <= EXACT_RADIUS) {
      points = MAX_POINTS;
      verdict = 'exacto';
    } else {
      points = MAX_POINTS * (1 - 0.5 * Math.min(1, (d - EXACT_RADIUS) / 500));
      verdict = 'cuarto';
    }
  } else if (room && item.nearRooms.includes(room.id)) {
    points = 2000 * (1 - 0.6 * Math.min(1, d / 900));
    verdict = 'adyacente';
  }
  if (hintUsed) points *= 1 - HINT_PENALTY;

  return {
    item,
    points: Math.round(points),
    distM: d / PX_PER_M,
    guess,
    guessRoom: room?.id ?? null,
    verdict,
    hintUsed,
    timedOut,
  };
}

export interface Rank {
  title: string;
  desc: string;
}

export function rankFor(total: number, max: number): Rank {
  const pct = total / max;
  if (pct >= 0.84)
    return { title: 'Ingeniero de Misión Crítica', desc: 'Conoces la planta como la palma de tu mano. Listo para operar un Tier IV.' };
  if (pct >= 0.56)
    return { title: 'Especialista de Sitio', desc: 'Dominas la cadena eléctrica y térmica; afina los detalles finos.' };
  if (pct >= 0.28)
    return { title: 'Operador', desc: 'Ubicas los cuartos correctos; falta precisión dentro de ellos.' };
  return { title: 'Aprendiz', desc: 'Recorre el Modo Exploración y lee las fichas de cada equipo.' };
}
