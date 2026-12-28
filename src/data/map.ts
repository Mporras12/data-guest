// ─────────────────────────────────────────────────────────────
//  Planta del Data Center (coordenadas en "px de mundo").
//  1 m = 20 px  →  el sitio completo mide 80 m × 50 m.
// ─────────────────────────────────────────────────────────────

export const WORLD = { w: 1600, h: 1000 } as const;
export const CELL = 10; // resolución de la grilla de colisión / pathfinding
export const WALL_T = 10; // espesor de muros
export const PX_PER_M = 20;
export const SPAWN = { x: 1440, y: 905 }; // Acceso / Lobby

export type RoomId =
  | 'lobby'
  | 'yard_gen'
  | 'yard_mech'
  | 'elec'
  | 'ups'
  | 'chw'
  | 'gallery'
  | 'hall'
  | 'fire'
  | 'bms';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Room {
  id: RoomId;
  name: string;
  short: string;
  label: string[];
  labelAt: { x: number; y: number };
  rects: Rect[];
  exterior?: boolean;
  tint: string;
}

export const ROOMS: Room[] = [
  {
    id: 'yard_gen',
    name: 'Patio de Generadores y Subestación',
    short: 'Patio Gen.',
    label: ['PATIO DE GENERADORES', 'Y SUBESTACIÓN'],
    labelAt: { x: 220, y: 192 },
    rects: [{ x: 20, y: 20, w: 400, h: 600 }],
    exterior: true,
    tint: 'rgba(74,222,128,0.035)',
  },
  {
    id: 'yard_mech',
    name: 'Patio Mecánico (Torres de Enfriamiento)',
    short: 'Patio Mec.',
    label: ['PATIO MECÁNICO', 'TORRES DE ENFRIAMIENTO'],
    labelAt: { x: 250, y: 900 },
    rects: [{ x: 20, y: 620, w: 400, h: 360 }],
    exterior: true,
    tint: 'rgba(45,212,191,0.035)',
  },
  {
    id: 'elec',
    name: 'Cuarto Eléctrico Principal',
    short: 'Eléctrico',
    label: ['CUARTO ELÉCTRICO', 'PRINCIPAL'],
    labelAt: { x: 590, y: 192 },
    rects: [{ x: 420, y: 20, w: 340, h: 360 }],
    tint: 'rgba(251,191,36,0.045)',
  },
  {
    id: 'ups',
    name: 'Cuarto de UPS y Baterías',
    short: 'UPS',
    label: ['CUARTO DE UPS', 'Y BATERÍAS'],
    labelAt: { x: 590, y: 510 },
    rects: [{ x: 420, y: 380, w: 340, h: 320 }],
    tint: 'rgba(251,146,60,0.045)',
  },
  {
    id: 'chw',
    name: 'Planta de Agua Helada (Cuarto Mecánico)',
    short: 'Agua Helada',
    label: ['PLANTA DE', 'AGUA HELADA'],
    labelAt: { x: 600, y: 828 },
    rects: [{ x: 420, y: 700, w: 340, h: 280 }],
    tint: 'rgba(45,212,191,0.05)',
  },
  {
    id: 'gallery',
    name: 'Pasillo Técnico / Galería Eléctrica',
    short: 'Galería',
    label: ['PASILLO TÉCNICO / GALERÍA ELÉCTRICA'],
    labelAt: { x: 1400, y: 744 },
    rects: [
      { x: 760, y: 20, w: 120, h: 960 },
      { x: 880, y: 700, w: 700, h: 80 },
    ],
    tint: 'rgba(148,163,184,0.05)',
  },
  {
    id: 'hall',
    name: 'Sala Blanca / Data Hall',
    short: 'Sala Blanca',
    label: ['SALA BLANCA / DATA HALL'],
    labelAt: { x: 1205, y: 612 },
    rects: [{ x: 880, y: 20, w: 700, h: 680 }],
    tint: 'rgba(56,189,248,0.04)',
  },
  {
    id: 'fire',
    name: 'Cuarto de Supresión de Incendios',
    short: 'Supresión',
    label: ['CUARTO DE', 'SUPRESIÓN'],
    labelAt: { x: 970, y: 920 },
    rects: [{ x: 880, y: 780, w: 180, h: 200 }],
    tint: 'rgba(244,63,94,0.045)',
  },
  {
    id: 'bms',
    name: 'Sala de Control / BMS',
    short: 'BMS',
    label: ['SALA DE CONTROL', 'BMS'],
    labelAt: { x: 1180, y: 816 },
    rects: [{ x: 1060, y: 780, w: 240, h: 200 }],
    tint: 'rgba(167,139,250,0.05)',
  },
  {
    id: 'lobby',
    name: 'Acceso / Lobby',
    short: 'Lobby',
    label: ['ACCESO / LOBBY'],
    labelAt: { x: 1440, y: 822 },
    rects: [{ x: 1300, y: 780, w: 280, h: 200 }],
    tint: 'rgba(226,232,240,0.04)',
  },
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r])) as Record<RoomId, Room>;

export function roomAt(x: number, y: number): Room | null {
  for (const room of ROOMS) {
    for (const r of room.rects) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return room;
    }
  }
  return null;
}

// ─── Muros, cercas y puertas ─────────────────────────────────
export type WallKind = 'wall' | 'fence';

export interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: WallKind;
}

export interface Door {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: WallKind | 'entrance';
}

const segs: Seg[] = [];
const doors: Door[] = [];

/** Muro horizontal en `y`, de x1 a x2, con huecos (puertas) [a,b]. */
function hw(y: number, x1: number, x2: number, gaps: [number, number][] = [], kind: WallKind = 'wall') {
  let cur = x1;
  for (const [a, b] of gaps) {
    if (a > cur) segs.push({ x1: cur, y1: y, x2: a, y2: y, kind });
    doors.push({ x1: a, y1: y, x2: b, y2: y, kind });
    cur = b;
  }
  if (cur < x2) segs.push({ x1: cur, y1: y, x2, y2: y, kind });
}

/** Muro vertical en `x`, de y1 a y2, con huecos (puertas) [a,b]. */
function vw(x: number, y1: number, y2: number, gaps: [number, number][] = [], kind: WallKind = 'wall') {
  let cur = y1;
  for (const [a, b] of gaps) {
    if (a > cur) segs.push({ x1: x, y1: cur, x2: x, y2: a, kind });
    doors.push({ x1: x, y1: a, x2: x, y2: b, kind });
    cur = b;
  }
  if (cur < y2) segs.push({ x1: x, y1: cur, x2: x, y2, kind });
}

// Cerca perimetral de patios exteriores
hw(20, 20, 420, [], 'fence');
hw(980, 20, 420, [], 'fence');
vw(20, 20, 980, [], 'fence');
hw(620, 20, 420, [[180, 260]], 'fence'); // portón entre patios

// Envolvente del edificio
hw(20, 420, 1580);
hw(980, 420, 1580);
vw(1580, 20, 980);
vw(420, 20, 980, [
  [180, 240], // Cuarto eléctrico ↔ Patio de generadores
  [820, 880], // Planta de agua helada ↔ Patio mecánico
]);

// Cuartos técnicos del lado oeste
hw(380, 420, 760);
hw(700, 420, 760);
vw(760, 20, 980, [
  [160, 220], // eléctrico ↔ galería
  [520, 580], // UPS ↔ galería
  [800, 860], // agua helada ↔ galería
]);

// Sala blanca
vw(880, 20, 700, [[300, 360]]); // galería ↔ sala blanca (pasillo caliente)
hw(700, 880, 1580, [[1220, 1280]]); // sala blanca ↔ pasillo técnico

// Banda inferior: supresión, BMS, lobby
hw(780, 880, 1580, [
  [940, 1000], // supresión
  [1150, 1210], // BMS
  [1400, 1460], // lobby
]);
vw(880, 780, 980);
vw(1060, 780, 980);
vw(1300, 780, 980);

// Puerta principal (solo visual: el edificio está cerrado hacia afuera)
doors.push({ x1: 1400, y1: 980, x2: 1480, y2: 980, kind: 'entrance' });

export const SEGMENTS: Seg[] = segs;
export const DOORS: Door[] = doors;

export interface WallRect extends Rect {
  kind: WallKind;
}

export const WALL_RECTS: WallRect[] = segs.map((s) => ({
  x: Math.min(s.x1, s.x2) - WALL_T / 2,
  y: Math.min(s.y1, s.y2) - WALL_T / 2,
  w: Math.abs(s.x2 - s.x1) + WALL_T,
  h: Math.abs(s.y2 - s.y1) + WALL_T,
  kind: s.kind,
}));
