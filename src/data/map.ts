// ─────────────────────────────────────────────────────────────
//  Tipos de sala y constantes del mapa. 1 m = 20 px.
//  Las plantas están en plans.ts y se arman en layout.ts.
// ─────────────────────────────────────────────────────────────

export const CELL = 10; // resolución de la grilla de colisión / pathfinding
export const WALL_T = 10; // espesor de muros
export const PX_PER_M = 20;

export type RoomType =
  | 'lobby'
  | 'corr'
  | 'hall'
  | 'ahu'
  | 'elec'
  | 'catcher'
  | 'ups'
  | 'bat'
  | 'pdu'
  | 'chw'
  | 'fire'
  | 'noc'
  | 'soc'
  | 'mmr'
  | 'elev'
  | 'dock'
  | 'yard_gen'
  | 'yard_mech';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoomInfo {
  name: string;
  short: string;
  label: string[];
  tint: string;
  exterior?: boolean;
}

export const ROOM_INFO: Record<RoomType, RoomInfo> = {
  lobby: { name: 'Acceso / Lobby', short: 'Lobby', label: ['ACCESO / LOBBY'], tint: 'rgba(226,232,240,0.04)' },
  corr: { name: 'Pasillo Técnico', short: 'Pasillo', label: ['PASILLO TÉCNICO'], tint: 'rgba(148,163,184,0.05)' },
  hall: { name: 'Sala Blanca / Data Hall', short: 'Data Hall', label: ['SALA BLANCA / DATA HALL'], tint: 'rgba(56,189,248,0.04)' },
  ahu: { name: 'Galería de Manejadoras', short: 'Manejadoras', label: ['GALERÍA DE', 'MANEJADORAS'], tint: 'rgba(45,212,191,0.04)' },
  elec: { name: 'Cuarto Eléctrico', short: 'Eléctrico', label: ['CUARTO', 'ELÉCTRICO'], tint: 'rgba(251,191,36,0.045)' },
  catcher: { name: 'Cuarto Catcher (reserva)', short: 'Catcher', label: ['CUARTO', 'CATCHER'], tint: 'rgba(251,191,36,0.06)' },
  ups: { name: 'Cuarto de UPS', short: 'UPS', label: ['CUARTO', 'DE UPS'], tint: 'rgba(251,146,60,0.045)' },
  bat: { name: 'Cuarto de Baterías', short: 'Baterías', label: ['CUARTO DE', 'BATERÍAS'], tint: 'rgba(251,146,60,0.07)' },
  pdu: { name: 'Cuarto de STS y PDU', short: 'STS/PDU', label: ['CUARTO DE', 'STS Y PDU'], tint: 'rgba(250,204,21,0.05)' },
  chw: { name: 'Cuarto de Bombas y Agua Helada', short: 'Bombas', label: ['CUARTO DE BOMBAS', 'Y AGUA HELADA'], tint: 'rgba(45,212,191,0.06)' },
  fire: { name: 'Cuarto Contra Incendio', short: 'Incendio', label: ['CUARTO CONTRA', 'INCENDIO'], tint: 'rgba(244,63,94,0.05)' },
  noc: { name: 'NOC · Monitoreo de la Operación (BMS)', short: 'NOC', label: ['NOC', 'MONITOREO BMS'], tint: 'rgba(167,139,250,0.07)' },
  soc: { name: 'SOC · Seguridad y Alarmas', short: 'SOC', label: ['SOC', 'SEGURIDAD Y ALARMAS'], tint: 'rgba(244,114,182,0.06)' },
  mmr: { name: 'Cuarto de Telecomunicaciones (MMR / MDF)', short: 'Telecom', label: ['TELECOM', 'MMR / MDF'], tint: 'rgba(96,165,250,0.06)' },
  elev: { name: 'Elevadores', short: 'Elevador', label: ['ELEVADORES'], tint: 'rgba(148,163,184,0.07)' },
  dock: { name: 'Andén de Carga y Almacén', short: 'Andén', label: ['ANDÉN DE CARGA'], tint: 'rgba(148,163,184,0.04)' },
  yard_gen: {
    name: 'Patio de Generadores y Subestación',
    short: 'Generadores',
    label: ['PATIO DE GENERADORES'],
    tint: 'rgba(74,222,128,0.035)',
    exterior: true,
  },
  yard_mech: {
    name: 'Patio Mecánico (Torres y Tanques de Agua)',
    short: 'Patio Mec.',
    label: ['PATIO MECÁNICO'],
    tint: 'rgba(45,212,191,0.035)',
    exterior: true,
  },
};
