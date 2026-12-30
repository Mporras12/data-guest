// ─────────────────────────────────────────────────────────────
//  Arma el mapa de una partida a partir de un código (semilla).
//  El mismo código da siempre el mismo mapa: en multijugador se usa el
//  id de la partida, así todos ven lo mismo sin enviar el mapa.
// ─────────────────────────────────────────────────────────────
import { ROOM_INFO, WALL_T, type Rect, type RoomInfo, type RoomType } from './map';
import { PLANS, type Plan } from './plans';
import { specById, type Equipment } from './equipment';

export type WallKind = 'wall' | 'fence';

export interface Room extends RoomInfo {
  id: string;
  type: RoomType;
  rects: Rect[];
  labelAt: { x: number; y: number };
}
export interface Door {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: WallKind | 'entrance';
}
export interface WallRect extends Rect {
  kind: WallKind;
}
export interface Layout {
  seed: string;
  planName: string;
  world: { w: number; h: number };
  rooms: Room[];
  walls: WallRect[];
  doors: Door[];
  /** Orden de dibujo: racks → equipos → dispositivos pequeños. */
  items: Equipment[];
  spawn: { x: number; y: number };
  /** Avisos del generador; vacío si todo cupo (lo revisa la prueba). */
  problems: string[];
}

type Rng = () => number;

/** Aleatorio con semilla (mulberry32): mismo resultado en cualquier navegador. */
function rngFrom(seed: string): Rng {
  let a = 2166136261;
  for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(rng: Rng, list: T[]): T => list[Math.floor(rng() * list.length)];

const overlaps = (a: Rect, b: Rect, pad = 0) =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
const area = (r: Rect) => r.w * r.h;

// ─── Qué va en cada sala: [equipo, ancho, alto, cantidad] ─────
type Need = [spec: string, w: number, h: number, n: number];
const CONTENTS: Partial<Record<RoomType, Need[]>> = {
  elec: [['tgbt', 180, 40, 1], ['switchgear-mt', 150, 40, 1], ['tablero-mecanico', 100, 34, 1], ['ats', 66, 50, 1]],
  catcher: [['catcher', 120, 40, 2]],
  ups: [['ups', 130, 46, 2], ['bypass', 66, 50, 1]],
  bat: [['baterias', 104, 58, 2]],
  pdu: [['pdu', 58, 50, 2], ['sts', 56, 40, 2]],
  chw: [['chiller', 150, 56, 1], ['bombas', 104, 46, 1]],
  yard_gen: [['generador', 160, 64, 1], ['tanque-diesel', 120, 42, 1], ['transformador', 90, 70, 1]],
  yard_mech: [['torre', 110, 110, 1], ['tanque-agua', 90, 90, 2]],
  ahu: [['manejadora', 116, 54, 3]],
  fire: [['supresion', 104, 42, 1], ['panel-incendio', 46, 26, 1]],
  noc: [['consola-noc', 130, 36, 1]],
  soc: [['consola-soc', 130, 36, 1], ['panel-incendio', 46, 26, 1]],
  mmr: [['telecom', 120, 40, 1]],
  elev: [['elevador', 50, 50, 2]],
};
const SMOKE_ROOMS: RoomType[] = [
  'lobby', 'corr', 'ahu', 'elec', 'catcher', 'ups', 'bat', 'pdu', 'fire', 'noc', 'soc', 'mmr', 'dock',
];
const HEAT_ROOMS: RoomType[] = ['chw', 'elev'];

/** Acomoda todo; si algo no cupo, vuelve a intentar con otro acomodo (siempre en el mismo orden). */
export function buildLayout(seed: string): Layout {
  const plan = pick(rngFrom(seed), PLANS);
  let best = arrange(seed, plan, 0);
  for (let i = 1; i < 60 && best.problems.length; i++) {
    const other = arrange(seed, plan, i);
    if (other.problems.length < best.problems.length) best = other;
  }
  return best;
}

function arrange(seed: string, plan: Plan, attempt: number): Layout {
  const rng = rngFrom(`${seed}/${attempt}`);
  const flipX = rng() < 0.5;
  const flipY = rng() < 0.5;
  const { w: W, h: H } = plan;
  const problems: string[] = [];

  // ── Salas ──
  const rooms: Room[] = [];
  for (const [id, x1, y1, x2, y2] of plan.rooms) {
    const r: Rect = { x: flipX ? W - x2 : x1, y: flipY ? H - y2 : y1, w: x2 - x1, h: y2 - y1 };
    const known = rooms.find((q) => q.id === id);
    if (known) {
      known.rects.push(r);
      continue;
    }
    const suffix = /_([ab])$/.exec(id)?.[1]?.toUpperCase();
    const type = id.replace(/_[ab]$/, '') as RoomType;
    const info = ROOM_INFO[type];
    rooms.push({
      ...info,
      id,
      type,
      rects: [r],
      name: suffix ? `${info.name} ${suffix}` : info.name,
      short: suffix ? `${info.short} ${suffix}` : info.short,
      label: suffix ? info.label.map((l, i) => (i === info.label.length - 1 ? `${l} ${suffix}` : l)) : info.label,
      labelAt: { x: 0, y: 0 },
    });
  }

  // ── Muros y puertas: se deducen de los límites entre salas ──
  const U = 20;
  const cols = W / U;
  const rows = H / U;
  const cell = new Int16Array(cols * rows).fill(-1);
  rooms.forEach((room, i) => {
    for (const r of room.rects)
      for (let cy = r.y / U; cy < (r.y + r.h) / U; cy++)
        for (let cx = r.x / U; cx < (r.x + r.w) / U; cx++) {
          if (cell[cy * cols + cx] !== -1) problems.push(`salas encimadas: ${room.id}`);
          cell[cy * cols + cx] = i;
        }
  });
  const at = (cx: number, cy: number) => (cx < 0 || cy < 0 || cx >= cols || cy >= rows ? -1 : cell[cy * cols + cx]);
  const outside = (i: number) => i < 0 || !!rooms[i].exterior;

  interface Run {
    a: number;
    b: number;
    vertical: boolean;
    at: number;
    from: number;
    to: number;
  }
  const runs: Run[] = [];
  const scan = (vertical: boolean) => {
    const lines = vertical ? cols : rows;
    const len = vertical ? rows : cols;
    for (let l = 0; l <= lines; l++) {
      let cur: Run | null = null;
      for (let k = 0; k <= len; k++) {
        const a = k === len ? -1 : vertical ? at(l - 1, k) : at(k, l - 1);
        const b = k === len ? -1 : vertical ? at(l, k) : at(k, l);
        if (cur && (a !== cur.a || b !== cur.b)) {
          runs.push(cur);
          cur = null;
        }
        if (a === b) continue;
        if (cur) cur.to = (k + 1) * U;
        else cur = { a, b, vertical, at: l * U, from: k * U, to: (k + 1) * U };
      }
    }
  };
  scan(true);
  scan(false);

  const walls: WallRect[] = [];
  const doors: Door[] = [];
  const doorZones: Rect[] = [];
  const doorOf: { a: string; b: string; x: number; y: number; vertical: boolean }[] = [];
  const DOOR = 60;
  const gaps = new Map<Run, number>();
  for (const [ida, idb] of plan.doors) {
    const ia = rooms.findIndex((r) => r.id === ida);
    const ib = rooms.findIndex((r) => r.id === idb);
    const shared = runs.filter((r) => ((r.a === ia && r.b === ib) || (r.a === ib && r.b === ia)) && r.to - r.from >= DOOR + 40 && !gaps.has(r));
    if (!shared.length) {
      problems.push(`sin puerta: ${ida}-${idb}`);
      continue;
    }
    const run = pick(rng, shared);
    const free = (run.to - run.from - DOOR - 40) / U;
    gaps.set(run, run.from + 20 + Math.floor(rng() * (free + 1)) * U);
  }
  const addWall = (r: Run, from: number, to: number) => {
    if (to <= from) return;
    const kind: WallKind = outside(r.a) && outside(r.b) ? 'fence' : 'wall';
    const t = WALL_T / 2;
    walls.push(
      r.vertical
        ? { x: r.at - t, y: from - t, w: WALL_T, h: to - from + WALL_T, kind }
        : { x: from - t, y: r.at - t, w: to - from + WALL_T, h: WALL_T, kind },
    );
  };
  for (const r of runs) {
    const g = gaps.get(r);
    if (g === undefined) {
      addWall(r, r.from, r.to);
      continue;
    }
    addWall(r, r.from, g);
    addWall(r, g + DOOR, r.to);
    const kind: WallKind = outside(r.a) && outside(r.b) ? 'fence' : 'wall';
    doors.push(r.vertical ? { x1: r.at, y1: g, x2: r.at, y2: g + DOOR, kind } : { x1: g, y1: r.at, x2: g + DOOR, y2: r.at, kind });
    doorZones.push(r.vertical ? { x: r.at - 46, y: g - 4, w: 92, h: DOOR + 8 } : { x: g - 4, y: r.at - 46, w: DOOR + 8, h: 92 });
    doorOf.push({ a: rooms[r.a].id, b: rooms[r.b].id, x: r.vertical ? r.at : g + DOOR, y: r.vertical ? g + DOOR : r.at, vertical: r.vertical });
  }

  // Entrada principal: solo visual, el edificio está cerrado hacia afuera
  const lobby = rooms.find((r) => r.type === 'lobby')!;
  const lr = lobby.rects[0];
  const ey = lr.y <= U ? lr.y : lr.y + lr.h;
  doors.push({ x1: lr.x + lr.w / 2 - 40, y1: ey, x2: lr.x + lr.w / 2 + 40, y2: ey, kind: 'entrance' });
  const spawn = { x: lr.x + lr.w / 2, y: ey === lr.y ? lr.y + 60 : lr.y + lr.h - 60 };

  // ── Equipos ──
  const racks: Equipment[] = [];
  const big: Equipment[] = [];
  const small: Equipment[] = [];
  const used: Rect[] = [];
  let n = 0;
  const make = (spec: string, room: Room, r: Rect, front?: 'top' | 'bottom'): Equipment => ({
    ...specById(spec),
    x: r.x,
    y: r.y,
    w: r.w,
    h: r.h,
    uid: `${spec}#${n++}`,
    roomId: room.id,
    front,
  });
  const free = (r: Rect, pad: number) => !used.some((u) => overlaps(r, u, pad)) && !doorZones.some((d) => overlaps(r, d));

  /** Busca un lugar libre junto a un muro (o en medio, si no cabe). */
  const place = (room: Room, spec: string, w: number, h: number, list: Equipment[]) => {
    const M = 12;
    for (const pad of [14, 6]) {
      const opts: Rect[] = [];
      for (const q of room.rects) {
        for (let x = q.x + M; x + w <= q.x + q.w - M; x += 10) {
          opts.push({ x, y: q.y + M, w, h }, { x, y: q.y + q.h - M - h, w, h });
        }
        for (let y = q.y + M; y + w <= q.y + q.h - M; y += 10) {
          opts.push({ x: q.x + M, y, w: h, h: w }, { x: q.x + q.w - M - h, y, w: h, h: w });
        }
      }
      const inside = (r: Rect) =>
        room.rects.some((q) => r.x >= q.x + M && r.y >= q.y + M && r.x + r.w <= q.x + q.w - M && r.y + r.h <= q.y + q.h - M);
      let good = opts.filter((r) => inside(r) && free(r, pad));
      if (!good.length) {
        for (const q of room.rects)
          for (let y = q.y + M; y + h <= q.y + q.h - M; y += 10)
            for (let x = q.x + M; x + w <= q.x + q.w - M; x += 10) good.push({ x, y, w, h });
        good = good.filter((r) => free(r, pad));
      }
      if (good.length) {
        const r = pick(rng, good);
        used.push(r);
        list.push(make(spec, room, r));
        return;
      }
    }
    problems.push(`no cabe ${spec} en ${room.id}`);
  };

  /** Dispositivo de techo o muro: puede quedar sobre el piso libre. */
  const device = (room: Room, spec: string, w: number, h: number, near?: Rect) => {
    const q = near ?? pick(rng, room.rects);
    const opts: Rect[] = [];
    for (let y = q.y + 20; y + h <= q.y + q.h - 20; y += 10)
      for (let x = q.x + 20; x + w <= q.x + q.w - 20; x += 10) opts.push({ x, y, w, h });
    let good = opts.filter((r) => free(r, 8));
    if (!good.length) good = opts.filter((r) => free(r, 2));
    if (!good.length) {
      problems.push(`no cabe ${spec} en ${room.id}`);
      return;
    }
    const r = pick(rng, good);
    used.push(r);
    small.push(make(spec, room, r));
  };

  // Salas blancas: 4 filas de racks con pasillos fríos (A-B, C-D) y caliente (B-C)
  for (const room of rooms.filter((r) => r.type === 'hall')) {
    const q = room.rects[0];
    const count = Math.floor((q.w - 230) / 30);
    const x0 = q.x + Math.round((q.w - count * 30) / 20) * 10;
    const rowsY = [50, 150, 250, 350].map((d) => q.y + d);
    const inRow = [Math.floor(rng() * 4), 3 + Math.floor(rng() * (count - 6))];
    const busRow = Math.floor(rng() * 4);
    const cacAisle = rng() < 0.5 ? 0 : 2;
    rowsY.forEach((y, i) => {
      const front = i % 2 === 0 ? 'bottom' : 'top';
      for (let k = 0; k < count; k++) {
        const r = { x: x0 + k * 30 + 1, y, w: 28, h: 40 };
        if (i === inRow[0] && k === inRow[1]) big.push(make('inrow', room, r));
        else racks.push(make('rack', room, r, front));
      }
      // Gabinetes de distribución en las dos puntas de la fila
      big.push(make('rpp', room, { x: x0 - 32, y, w: 28, h: 40 }), make('rpp', room, { x: x0 + count * 30 + 4, y, w: 28, h: 40 }));
      used.push({ x: x0 - 34, y, w: count * 30 + 68, h: 40 });
      small.push(make('sensor-temperatura', room, { x: x0, y: front === 'bottom' ? y + 42 : y - 8, w: count * 30, h: 6 }));
    });
    big.push(make('contencion', room, { x: x0, y: rowsY[cacAisle] + 42, w: count * 30, h: 56 }));
    big.push(make('ductobarra', room, { x: x0, y: rowsY[busRow] + 10, w: count * 30, h: 20 }));
    used.push({ x: x0, y: rowsY[0], w: count * 30, h: 340 });
    // Humo: en el pasillo caliente, camino del aire de retorno
    small.push(make('detector-humo', room, { x: x0 + 60 + Math.floor(rng() * (count * 3 - 14)) * 10, y: rowsY[1] + 62, w: 16, h: 16 }));
    // CRAH en el perímetro, frente a la punta de las filas
    const left = rng() < 0.5;
    const cx = left ? q.x + 10 : q.x + q.w - 48;
    const ys = Array.from({ length: 31 }, (_, i) => ({ x: cx, y: q.y + 20 + i * 10, w: 38, h: 100 })).filter((r) => free(r, 4));
    const other = Array.from({ length: 31 }, (_, i) => ({ x: left ? q.x + q.w - 48 : q.x + 10, y: q.y + 20 + i * 10, w: 38, h: 100 })).filter((r) => free(r, 4));
    const spot = ys.length ? pick(rng, ys) : other.length ? pick(rng, other) : null;
    if (spot) {
      used.push(spot);
      big.push(make('crah', room, spot));
    } else problems.push(`no cabe crah en ${room.id}`);
  }

  const single = !rooms.some((r) => r.id === 'yard_gen_b');
  for (const room of rooms) {
    for (const [spec, w, h, count] of CONTENTS[room.type] ?? []) {
      const times = room.type === 'yard_gen' && single ? count * 2 : count;
      for (let i = 0; i < times; i++) place(room, spec, w, h, big);
    }
  }

  // ── Etiqueta de cada sala, donde menos estorbe ──
  for (const room of rooms) {
    const lw = Math.max(...room.label.map((l) => l.length)) * 7.4 + 10;
    const fits = room.rects.filter((r) => r.w >= lw + 20);
    const q = [...(fits.length ? fits : room.rects)].sort((a, b) => area(b) - area(a))[0];
    const lh = room.label.length * 16 + 4;
    const c = { x: q.x + q.w / 2, y: q.y + q.h / 2 };
    let best = { x: c.x - lw / 2, y: c.y - lh / 2, s: Infinity };
    for (let y = q.y + 10; y + lh <= q.y + q.h - 10; y += 10)
      for (let x = q.x + 10; x + lw <= q.x + q.w - 10; x += 10) {
        const r = { x, y, w: lw, h: lh };
        const s = used.filter((u) => overlaps(r, u, 2)).length * 5000 + Math.abs(x + lw / 2 - c.x) + Math.abs(y + lh / 2 - c.y);
        if (s < best.s) best = { x, y, s };
      }
    room.labelAt = { x: best.x + lw / 2, y: best.y + 10 };
    used.push({ x: best.x, y: best.y, w: lw, h: lh });
  }

  // ── Dispositivos: humo, térmicos, VESDA, fugas, hidrógeno, cámaras y lectores ──
  for (const room of rooms) {
    if (SMOKE_ROOMS.includes(room.type)) for (const q of room.type === 'corr' ? room.rects : [room.rects[0]]) device(room, 'detector-humo', 16, 16, q);
    if (HEAT_ROOMS.includes(room.type)) device(room, 'detector-termico', 16, 16);
    if (room.type === 'hall') device(room, 'vesda', 34, 22);
    if (room.type === 'chw' || room.type === 'ahu') device(room, 'sensor-fugas', 16, 16);
    if (room.type === 'bat') device(room, 'sensor-hidrogeno', 16, 16);
    if (room.type === 'corr') for (const q of room.rects.slice(0, 2)) device(room, 'cctv', 18, 18, q);
    if (['lobby', 'dock', 'yard_gen', 'yard_mech', 'hall'].includes(room.type)) device(room, 'cctv', 18, 18);
  }
  // Lector de acceso junto a la puerta, del lado del pasillo
  const corridor = rooms.find((q) => q.id === 'corr')!;
  for (const d of doorOf) {
    const inner = d.a === 'corr' ? d.b : d.b === 'corr' ? d.a : null;
    if (!inner || !/^(hall|elec|noc|soc|mmr|ups)/.test(inner)) continue;
    const corrFirst = d.a === 'corr'; // el pasillo queda a la izquierda / arriba
    const off = corrFirst ? -18 : 6;
    // A un lado u otro del hueco, donde no estorbe un muro
    const r = [6, -DOOR - 18]
      .map((s) => (d.vertical ? { x: d.x + off, y: d.y + s, w: 12, h: 12 } : { x: d.x + s, y: d.y + off, w: 12, h: 12 }))
      .find((c) => !walls.some((q) => overlaps(c, q)) && corridor.rects.some((q) => overlaps(c, q)));
    if (!r) {
      problems.push('no cabe control-acceso');
      continue;
    }
    small.push(make('control-acceso', corridor, r));
  }

  return { seed, planName: plan.name, world: { w: W, h: H }, rooms, walls, doors, items: [...racks, ...big, ...small], spawn, problems };
}

// Memoria del último mapa: varias pantallas piden el mismo.
let last: Layout | null = null;
export function layoutFor(seed: string): Layout {
  if (last?.seed !== seed) last = buildLayout(seed);
  return last;
}

export const randomSeed = () => Math.random().toString(36).slice(2, 12);

export function roomAt(l: Layout, x: number, y: number): Room | null {
  for (const room of l.rooms) for (const r of room.rects) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return room;
  return null;
}
export const roomById = (l: Layout, id: string | null | undefined) => l.rooms.find((r) => r.id === id) ?? null;
export const solidRects = (l: Layout): Rect[] => [...l.walls, ...l.items.filter((i) => i.kind === 'rack')];
