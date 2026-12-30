import { PX_PER_M, type Rect } from '../data/map';
import { roomAt, roomById, type Layout } from '../data/layout';
import type { Challenge } from '../data/challenges';
import type { Pt } from './grid';

export const MAX_POINTS = 5000;
export const HINT_PENALTY = 0.15;
export const ROUNDS_PER_GAME = 5;
const EXACT_RADIUS = 35; // px (≈ 1.75 m)

export type Verdict = 'exacto' | 'cuarto' | 'adyacente' | 'fuera';

export interface RoundResult {
  challenge: Challenge;
  points: number;
  distM: number;
  guess: Pt;
  guessRoom: string;
  /** Sala del lugar correcto que contó (el más cercano). */
  rightRoom: string;
  verdict: Verdict;
  hintUsed: boolean;
  timedOut: boolean;
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  exacto: '¡Ubicación exacta!',
  cuarto: 'Cuarto correcto',
  adyacente: 'Cuarto relacionado',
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

/** De todos los lugares correctos, el que cuenta: el más cercano, primero los de la sala del jugador. */
export function bestSpot(layout: Layout, spots: Challenge['spots'], guess: Pt) {
  const room = roomAt(layout, guess.x, guess.y);
  const here = spots.filter((s) => s.roomId === room?.id);
  return (here.length ? here : spots).reduce((a, b) => (distToRect(guess, b) < distToRect(guess, a) ? b : a));
}

export function scoreGuess(layout: Layout, challenge: Challenge, guess: Pt, hintUsed: boolean, timedOut: boolean): RoundResult {
  const room = roomAt(layout, guess.x, guess.y);
  const spot = bestSpot(layout, challenge.spots, guess);
  const d = distToRect(guess, spot);
  let points = 0;
  let verdict: Verdict = 'fuera';

  if (room && room.id === spot.roomId) {
    if (d <= EXACT_RADIUS) {
      points = MAX_POINTS;
      verdict = 'exacto';
    } else {
      // Si va en casi todos los cuartos (humo, cámaras), acertar el cuarto no basta: hay que acercarse
      const everywhere = new Set(challenge.spots.map((s) => roomById(layout, s.roomId)!.type)).size > 2;
      const [drop, range] = everywhere ? [0.9, 200] : [0.5, 500];
      points = MAX_POINTS * (1 - drop * Math.min(1, (d - EXACT_RADIUS) / range));
      verdict = 'cuarto';
    }
  } else if (room && challenge.near.includes(room.type)) {
    points = 2000 * (1 - 0.6 * Math.min(1, d / 900));
    verdict = 'adyacente';
  }
  if (hintUsed) points *= 1 - HINT_PENALTY;

  return {
    challenge,
    points: Math.round(points),
    distM: d / PX_PER_M,
    guess,
    guessRoom: room?.name ?? 'Exterior',
    rightRoom: roomById(layout, spot.roomId)!.name,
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
    return { title: 'Especialista de Sitio', desc: 'Dominas la energía, el enfriamiento y el monitoreo; afina los detalles.' };
  if (pct >= 0.28)
    return { title: 'Operador', desc: 'Ubicas los cuartos correctos; falta precisión dentro de ellos.' };
  return { title: 'Aprendiz', desc: 'Recorre el Modo Exploración y lee las fichas de cada equipo.' };
}
