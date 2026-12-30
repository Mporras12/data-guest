import { CELL } from '../data/map';
import { solidRects, type Layout } from '../data/layout';
import type { Equipment } from '../data/equipment';
import type { Challenge } from '../data/challenges';
import { Grid, type Pt } from './grid';

export type EnginePhase = 'search' | 'locked' | 'reveal' | 'explore';

export interface OtherPlayer {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  a: number;
  tx: number;
  ty: number;
  ta: number;
}

export interface RevealGuess {
  x: number;
  y: number;
  color: string;
  label: string;
}

const SPEED = 260; // px/s ≈ 13 m/s (ritmo de juego)
export const PLAYER_R = 7;

const KEYMAP: Record<string, [number, number]> = {
  w: [0, -1],
  arrowup: [0, -1],
  s: [0, 1],
  arrowdown: [0, 1],
  a: [-1, 0],
  arrowleft: [-1, 0],
  d: [1, 0],
  arrowright: [1, 0],
};

export class Engine {
  readonly grid: Grid;
  player: { x: number; y: number; angle: number; moving: boolean };
  path: Pt[] = [];
  keys = new Set<string>();
  phase: EnginePhase = 'search';
  /** Equipo que no se dibuja mientras se busca. */
  hiddenId: string | null = null;
  revealed: Challenge | null = null;
  guesses: RevealGuess[] = [];
  others: OtherPlayer[] = [];
  selfColor = '#22c55e';
  selfName = '';
  hover: Equipment | null = null;
  showLabels = true;
  elapsed = 0;
  time = 0;
  revealAt = 0;
  marker: { x: number; y: number; t: number } | null = null;
  camera: { x: number; y: number; scale: number };
  view = { w: 1, h: 1 };
  private stuck = 0;
  private snap = true;

  constructor(readonly layout: Layout) {
    const { world, spawn } = layout;
    this.grid = new Grid(world.w, world.h, CELL, solidRects(layout));
    this.player = { ...spawn, angle: -Math.PI / 2, moving: false };
    this.camera = { ...spawn, scale: 1 };
  }

  startRound(challenge: Challenge | null, explore = false) {
    this.player = { ...this.layout.spawn, angle: -Math.PI / 2, moving: false };
    this.path = [];
    this.keys.clear();
    this.phase = explore ? 'explore' : 'search';
    this.hiddenId = challenge?.hide ?? null;
    this.revealed = null;
    this.guesses = [];
    this.others = [];
    this.hover = null;
    this.elapsed = 0;
    this.marker = null;
    this.snap = true;
  }

  /** Multijugador: el jugador ya ubicó; queda fijo esperando al resto. */
  lock() {
    if (this.phase !== 'search') return;
    this.phase = 'locked';
    this.path = [];
    this.keys.clear();
  }

  reveal(challenge: Challenge, guesses: RevealGuess[]) {
    this.phase = 'reveal';
    this.revealed = challenge;
    this.hover = null;
    this.guesses = guesses;
    this.others = [];
    this.path = [];
    this.keys.clear();
    this.revealAt = this.time;
  }

  /** Posiciones de red de los demás jugadores (se interpolan en update). */
  setOthers(list: { id: string; x: number; y: number; a: number; name: string; color: string }[]) {
    const prev = new Map(this.others.map((o) => [o.id, o]));
    this.others = list.map((m) => {
      const o = prev.get(m.id);
      if (o) return { ...o, name: m.name, color: m.color, tx: m.x, ty: m.y, ta: m.a };
      return { ...m, tx: m.x, ty: m.y, ta: m.a };
    });
  }

  visibleItems(): Equipment[] {
    if ((this.phase !== 'search' && this.phase !== 'locked') || !this.hiddenId) return this.layout.items;
    return this.layout.items.filter((i) => i.id !== this.hiddenId);
  }

  itemAt(p: Pt): Equipment | null {
    const items = this.visibleItems();
    for (let k = items.length - 1; k >= 0; k--) {
      const it = items[k];
      const pad = 3;
      const inOuter = p.x >= it.x - pad && p.x <= it.x + it.w + pad && p.y >= it.y - pad && p.y <= it.y + it.h + pad;
      if (!inOuter) continue;
      if (it.hitBorder) {
        const b = 8;
        const inInner = p.x > it.x + b && p.x < it.x + it.w - b && p.y > it.y + b && p.y < it.y + it.h - b;
        if (inInner) continue;
      }
      return it;
    }
    return null;
  }

  moveTo(p: Pt) {
    if (this.phase === 'reveal' || this.phase === 'locked') return;
    const path = this.grid.findPath({ x: this.player.x, y: this.player.y }, p);
    this.marker = { x: p.x, y: p.y, t: this.time };
    if (path) {
      this.path = path;
      this.stuck = 0;
    }
  }

  keyDown(key: string) {
    const k = key.toLowerCase();
    if (KEYMAP[k]) this.keys.add(k);
  }

  keyUp(key: string) {
    this.keys.delete(key.toLowerCase());
  }

  private step(mx: number, my: number) {
    const p = this.player;
    let moved = false;
    if (mx !== 0) {
      const nx = p.x + mx;
      if (!this.grid.collides(nx, p.y, PLAYER_R)) {
        p.x = nx;
        moved = true;
      }
    }
    if (my !== 0) {
      const ny = p.y + my;
      if (!this.grid.collides(p.x, ny, PLAYER_R)) {
        p.y = ny;
        moved = true;
      }
    }
    if (mx !== 0 || my !== 0) p.angle = Math.atan2(my, mx);
    return moved;
  }

  update(dt: number) {
    this.time += dt;
    if (this.phase === 'search') this.elapsed += dt;
    const p = this.player;
    p.moving = false;

    // Interpolación de los demás jugadores
    const k = 1 - Math.exp(-dt * 12);
    for (const o of this.others) {
      o.x += (o.tx - o.x) * k;
      o.y += (o.ty - o.y) * k;
      o.a = o.ta;
    }

    if (this.phase === 'reveal' || this.phase === 'locked') return;

    let dx = 0;
    let dy = 0;
    for (const k of this.keys) {
      const v = KEYMAP[k];
      if (v) {
        dx += v[0];
        dy += v[1];
      }
    }
    if (dx !== 0 || dy !== 0) {
      this.path = [];
      const len = Math.hypot(dx, dy);
      p.moving = this.step((dx / len) * SPEED * dt, (dy / len) * SPEED * dt);
      return;
    }

    if (this.path.length) {
      const wp = this.path[0];
      const vx = wp.x - p.x;
      const vy = wp.y - p.y;
      const dist = Math.hypot(vx, vy);
      if (dist < 2) {
        this.path.shift();
        return;
      }
      const s = Math.min(dist, SPEED * dt);
      const moved = this.step((vx / dist) * s, (vy / dist) * s);
      p.moving = moved;
      if (!moved) {
        if (++this.stuck > 12) this.path = [];
      } else this.stuck = 0;
    }
  }

  fitScale(cw: number, ch: number) {
    const { world } = this.layout;
    return Math.min(cw / (world.w + 40), ch / (world.h + 40));
  }

  updateCamera(cw: number, ch: number, dt: number) {
    const { world } = this.layout;
    this.view = { w: cw, h: ch };
    const fit = this.fitScale(cw, ch);
    let ts: number;
    let tx: number;
    let ty: number;
    if (this.phase === 'reveal') {
      ts = fit;
      tx = world.w / 2;
      ty = world.h / 2;
    } else {
      ts = Math.max(fit, Math.min(cw / 820, ch / 560));
      const halfW = cw / 2 / ts;
      const halfH = ch / 2 / ts;
      tx = world.w * ts <= cw ? world.w / 2 : Math.max(halfW - 20, Math.min(this.player.x, world.w - halfW + 20));
      ty = world.h * ts <= ch ? world.h / 2 : Math.max(halfH - 20, Math.min(this.player.y, world.h - halfH + 20));
    }
    const c = this.camera;
    if (this.snap) {
      c.x = tx;
      c.y = ty;
      c.scale = ts;
      this.snap = false;
    } else {
      const k = 1 - Math.exp(-dt * 6);
      c.x += (tx - c.x) * k;
      c.y += (ty - c.y) * k;
      c.scale += (ts - c.scale) * k;
    }
  }

  screenToWorld(sx: number, sy: number): Pt {
    const c = this.camera;
    return { x: (sx - this.view.w / 2) / c.scale + c.x, y: (sy - this.view.h / 2) / c.scale + c.y };
  }

  worldToScreen(wx: number, wy: number): Pt {
    const c = this.camera;
    return { x: (wx - c.x) * c.scale + this.view.w / 2, y: (wy - c.y) * c.scale + this.view.h / 2 };
  }
}
