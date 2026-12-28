import type { Rect } from '../data/map';

export interface Pt {
  x: number;
  y: number;
}

class MinHeap {
  private idx: number[] = [];
  private pri: number[] = [];
  get size() {
    return this.idx.length;
  }
  push(i: number, p: number) {
    this.idx.push(i);
    this.pri.push(p);
    let c = this.idx.length - 1;
    while (c > 0) {
      const parent = (c - 1) >> 1;
      if (this.pri[parent] <= this.pri[c]) break;
      this.swap(c, parent);
      c = parent;
    }
  }
  pop(): number | undefined {
    if (!this.idx.length) return undefined;
    const top = this.idx[0];
    const lastI = this.idx.pop()!;
    const lastP = this.pri.pop()!;
    if (this.idx.length) {
      this.idx[0] = lastI;
      this.pri[0] = lastP;
      let c = 0;
      for (;;) {
        const l = c * 2 + 1;
        const r = l + 1;
        let m = c;
        if (l < this.pri.length && this.pri[l] < this.pri[m]) m = l;
        if (r < this.pri.length && this.pri[r] < this.pri[m]) m = r;
        if (m === c) break;
        this.swap(c, m);
        c = m;
      }
    }
    return top;
  }
  private swap(a: number, b: number) {
    [this.idx[a], this.idx[b]] = [this.idx[b], this.idx[a]];
    [this.pri[a], this.pri[b]] = [this.pri[b], this.pri[a]];
  }
}

const DIRS: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

/** Grilla de ocupación: colisión exacta + A* sobre grilla inflada. */
export class Grid {
  readonly cols: number;
  readonly rows: number;
  readonly cell: number;
  readonly blocked: Uint8Array;
  readonly walk: Uint8Array;

  constructor(w: number, h: number, cell: number, solids: Rect[], inflate = 1) {
    this.cell = cell;
    this.cols = Math.ceil(w / cell);
    this.rows = Math.ceil(h / cell);
    this.blocked = new Uint8Array(this.cols * this.rows);
    this.walk = new Uint8Array(this.cols * this.rows);

    for (const r of solids) {
      const c0 = Math.max(0, Math.floor(r.x / cell));
      const c1 = Math.min(this.cols - 1, Math.ceil((r.x + r.w) / cell) - 1);
      const r0 = Math.max(0, Math.floor(r.y / cell));
      const r1 = Math.min(this.rows - 1, Math.ceil((r.y + r.h) / cell) - 1);
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) this.blocked[cy * this.cols + cx] = 1;
    }

    for (let cy = 0; cy < this.rows; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        let ok = 1;
        for (let dy = -inflate; dy <= inflate && ok; dy++)
          for (let dx = -inflate; dx <= inflate; dx++)
            if (this.isBlocked(cx + dx, cy + dy)) {
              ok = 0;
              break;
            }
        this.walk[cy * this.cols + cx] = ok;
      }
    }
  }

  isBlocked(cx: number, cy: number) {
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return true;
    return this.blocked[cy * this.cols + cx] === 1;
  }

  isWalk(cx: number, cy: number) {
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return false;
    return this.walk[cy * this.cols + cx] === 1;
  }

  walkPoint(x: number, y: number) {
    return this.isWalk(Math.floor(x / this.cell), Math.floor(y / this.cell));
  }

  /** ¿Un círculo (x,y,r) toca alguna celda bloqueada? */
  collides(x: number, y: number, r: number) {
    const c = this.cell;
    const c0 = Math.floor((x - r) / c);
    const c1 = Math.floor((x + r) / c);
    const r0 = Math.floor((y - r) / c);
    const r1 = Math.floor((y + r) / c);
    for (let cy = r0; cy <= r1; cy++) {
      for (let cx = c0; cx <= c1; cx++) {
        if (!this.isBlocked(cx, cy)) continue;
        const nx = Math.max(cx * c, Math.min(x, cx * c + c));
        const ny = Math.max(cy * c, Math.min(y, cy * c + c));
        if ((x - nx) ** 2 + (y - ny) ** 2 < r * r) return true;
      }
    }
    return false;
  }

  nearestWalk(cx: number, cy: number, maxR = 20): [number, number] | null {
    if (this.isWalk(cx, cy)) return [cx, cy];
    for (let rad = 1; rad <= maxR; rad++) {
      let best: [number, number] | null = null;
      let bestD = Infinity;
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
          if (!this.isWalk(cx + dx, cy + dy)) continue;
          const d = dx * dx + dy * dy;
          if (d < bestD) {
            bestD = d;
            best = [cx + dx, cy + dy];
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  los(a: Pt, b: Pt) {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(d / 3));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (!this.walkPoint(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
    }
    return true;
  }

  /** A* (8 direcciones, sin cortar esquinas) + suavizado por línea de vista. */
  findPath(from: Pt, to: Pt): Pt[] | null {
    const C = this.cell;
    const s = this.nearestWalk(Math.floor(from.x / C), Math.floor(from.y / C));
    const t = this.nearestWalk(Math.floor(to.x / C), Math.floor(to.y / C));
    if (!s || !t) return null;

    const cols = this.cols;
    const N = cols * this.rows;
    const sI = s[1] * cols + s[0];
    const tI = t[1] * cols + t[0];
    const [tx, ty] = t;

    const g = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const hf = (i: number) => {
      const x = i % cols;
      const y = (i - x) / cols;
      const dx = Math.abs(x - tx);
      const dy = Math.abs(y - ty);
      return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
    };

    const heap = new MinHeap();
    g[sI] = 0;
    heap.push(sI, hf(sI));
    let found = sI === tI;

    while (heap.size && !found) {
      const cur = heap.pop()!;
      if (closed[cur]) continue;
      if (cur === tI) {
        found = true;
        break;
      }
      closed[cur] = 1;
      const cx = cur % cols;
      const cy = (cur - cx) / cols;
      for (const [dx, dy, cost] of DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (!this.isWalk(nx, ny)) continue;
        if (dx !== 0 && dy !== 0 && (!this.isWalk(cx + dx, cy) || !this.isWalk(cx, cy + dy))) continue;
        const ni = ny * cols + nx;
        if (closed[ni]) continue;
        const ng = g[cur] + cost;
        if (ng < g[ni]) {
          g[ni] = ng;
          came[ni] = cur;
          heap.push(ni, ng + hf(ni));
        }
      }
    }
    if (!found) return null;

    const cells: Pt[] = [];
    for (let i = tI; i !== -1 && i !== sI; i = came[i]) {
      const x = i % cols;
      const y = (i - x) / cols;
      cells.push({ x: x * C + C / 2, y: y * C + C / 2 });
    }
    cells.reverse();
    if (this.walkPoint(to.x, to.y)) {
      if (cells.length) cells[cells.length - 1] = { ...to };
      else cells.push({ ...to });
    }
    if (!cells.length) return [];

    const pts: Pt[] = [from, ...cells];
    const out: Pt[] = [];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !this.los(pts[i], pts[j])) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }
}
