import type { Pool } from './data/equipment';

export type Difficulty = 'normal' | 'experto';
export type Mode = 'game' | 'explore';

export interface Settings {
  difficulty: Difficulty;
  pool: Pool;
  /** segundos por ronda; 0 = sin límite */
  timer: number;
  mode: Mode;
}
