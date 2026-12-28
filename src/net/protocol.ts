// Tipos compartidos del modo multijugador.
import type { Pool } from '../data/equipment';
import type { Verdict } from '../game/scoring';
import type { Difficulty } from '../types';

export const PLAYER_COLORS = ['#22c55e', '#38bdf8', '#f472b6', '#facc15', '#a78bfa', '#fb923c', '#2dd4bf', '#f87171'];
export const MAX_PLAYERS = 8;
export const SPEED_BONUS_MAX = 500;
export const NO_LIMIT_BONUS_WINDOW = 90; // s, ventana del bono cuando no hay temporizador

export type RoomPhase = 'lobby' | 'search' | 'reveal' | 'final';

export interface MultiSettings {
  difficulty: Difficulty;
  pool: Pool;
  /** segundos por ronda; 0 = sin límite */
  timer: number;
}

export interface PublicPlayer {
  id: string;
  name: string;
  color: string;
  connected: boolean;
  total: number;
  locked: boolean;
  hintUsed: boolean;
}

export interface PlayerRoundResult {
  playerId: string;
  name: string;
  color: string;
  guess: { x: number; y: number } | null;
  points: number;
  bonus: number;
  verdict: Verdict;
  distM: number;
  hintUsed: boolean;
  timedOut: boolean;
}

export interface RoomState {
  code: string;
  /** identifica la partida (para guardar el resultado una sola vez) */
  gameId: string;
  phase: RoomPhase;
  hostId: string;
  players: PublicPlayer[];
  settings: MultiSettings;
  /** cambia en cada ronda nueva (también en revanchas) */
  roundId: number;
  roundIdx: number;
  totalRounds: number;
  targetId: string | null;
  roundEndsAt: number | null;
  serverNow: number;
  /** hora local en que se armó este estado */
  receivedAt: number;
  results: PlayerRoundResult[];
}

export interface PosMsg {
  id: string;
  x: number;
  y: number;
  a: number;
}

export interface Identity {
  clientId: string;
  name: string;
  color: string;
}
