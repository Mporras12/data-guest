// ─────────────────────────────────────────────────────────────
//  BASE DE DATOS DE EQUIPOS — edita aquí para agregar o cambiar
//  equipos. Cada equipo con `target: true` puede salir en las
//  rondas. Coordenadas en px de mundo (ver src/data/map.ts).
//
//  Fotos opcionales: coloca /public/images/<id>.png|jpg|webp y se
//  mostrará en lugar de la ilustración SVG.
// ─────────────────────────────────────────────────────────────
import type { Rect, RoomId } from './map';

export type Category = 'electrico' | 'mecanico' | 'control';
export type ChainId = 'electrica' | 'termica' | 'proteccion';

export type EquipKind =
  | 'transformer'
  | 'generator'
  | 'fuel_tank'
  | 'switchgear'
  | 'ats'
  | 'msb'
  | 'ups'
  | 'battery'
  | 'bypass'
  | 'pdu'
  | 'sts'
  | 'busway'
  | 'rpp'
  | 'chiller'
  | 'tower'
  | 'pump'
  | 'crah'
  | 'inrow'
  | 'containment'
  | 'suppression'
  | 'rack'
  | 'console';

export interface Equipment extends Rect {
  id: string;
  name: string;
  acronym: string;
  category: Category;
  kind: EquipKind;
  room: RoomId;
  /** Cuartos vecinos en la cadena que otorgan puntaje parcial. */
  nearRooms: RoomId[];
  purpose: string;
  receivesFrom: string;
  deliversTo: string;
  techFact: string;
  hint: string;
  chain: ChainId;
  chainNode: string;
  /** true = puede ser objetivo de una ronda */
  target: boolean;
  /** Racks: lado del frente (toma de aire frío). */
  front?: 'top' | 'bottom';
  /** Solo se puede seleccionar tocando su borde (p. ej. contención). */
  hitBorder?: boolean;
}

export const CATEGORY_LABEL: Record<Category, string> = {
  electrico: 'Eléctrico',
  mecanico: 'Mecánico',
  control: 'Control',
};

export interface ChainDef {
  title: string;
  note?: string;
  nodes: { id: string; label: string }[];
}

export const CHAINS: Record<ChainId, ChainDef> = {
  electrica: {
    title: 'Cadena eléctrica',
    note: 'El generador entra al ATS como fuente alterna cuando falla la red.',
    nodes: [
      { id: 'mvsg', label: 'Switchgear MT' },
      { id: 'tr', label: 'Transformador MT/BT' },
      { id: 'gen', label: 'Generador + Combustible' },
      { id: 'ats', label: 'ATS' },
      { id: 'msb', label: 'TGBT / MSB' },
      { id: 'ups', label: 'UPS + Baterías' },
      { id: 'sts', label: 'STS' },
      { id: 'pdu', label: 'PDU' },
      { id: 'dist', label: 'RPP / Ductobarra' },
      { id: 'rack', label: 'Rack' },
    ],
  },
  termica: {
    title: 'Cadena térmica',
    note: 'El calor viaja al revés: del rack hacia la torre y al ambiente.',
    nodes: [
      { id: 'tower', label: 'Torre de enfriamiento' },
      { id: 'chiller', label: 'Chiller' },
      { id: 'pumps', label: 'Bombas de agua helada' },
      { id: 'crah', label: 'CRAH / In-Row' },
      { id: 'cold', label: 'Pasillo frío (contención)' },
      { id: 'rack', label: 'Rack' },
      { id: 'hot', label: 'Pasillo caliente → retorno' },
    ],
  },
  proteccion: {
    title: 'Cadena de protección contra incendio',
    nodes: [
      { id: 'det', label: 'Detección temprana (VESDA)' },
      { id: 'panel', label: 'Panel de alarma / BMS' },
      { id: 'agent', label: 'Cilindros de agente limpio' },
      { id: 'room', label: 'Descarga en sala protegida' },
    ],
  },
};

// ─── Equipos objetivo (20) ───────────────────────────────────
export const TARGETS: Equipment[] = [
  // ── Eléctricos ─────────────────────────────────────────────
  {
    id: 'transformador',
    name: 'Transformador MT/BT',
    acronym: 'TR',
    category: 'electrico',
    kind: 'transformer',
    room: 'yard_gen',
    nearRooms: ['elec'],
    x: 60, y: 50, w: 100, h: 80,
    purpose:
      'Reduce la tensión de la red de media tensión (13.8–34.5 kV) a baja tensión (480/277 V o 220/127 V) para alimentar los tableros del edificio.',
    receivesFrom: 'Switchgear de media tensión (acometida de la compañía)',
    deliversTo: 'ATS / Tablero General de Baja Tensión',
    techFact: '1,500–3,000 kVA típico, en aceite (exterior) o seco; impedancia ≈ 5.75 %.',
    hint: 'Maneja media tensión y casi siempre está a la intemperie, con su propio cerco.',
    chain: 'electrica',
    chainNode: 'tr',
    target: true,
  },
  {
    id: 'generador',
    name: 'Generador de Emergencia Diésel',
    acronym: 'GE',
    category: 'electrico',
    kind: 'generator',
    room: 'yard_gen',
    nearRooms: ['elec', 'yard_mech'],
    x: 200, y: 260, w: 170, h: 70,
    purpose:
      'Arranca automáticamente cuando falla la red y alimenta toda la carga crítica y mecánica hasta que la energía de la compañía regresa.',
    receivesFrom: 'Combustible del tanque diario + señal de arranque del ATS',
    deliversTo: 'ATS (fuente de emergencia)',
    techFact: 'Arranque y toma de carga en ≤ 10 s (NFPA 110 Nivel 1); clasificación DCC de 2–3 MW.',
    hint: 'Hace ruido, emite gases de escape y necesita mucho aire: nunca va dentro del edificio de TI.',
    chain: 'electrica',
    chainNode: 'gen',
    target: true,
  },
  {
    id: 'switchgear-mt',
    name: 'Switchgear de Media Tensión',
    acronym: 'SWGR-MT',
    category: 'electrico',
    kind: 'switchgear',
    room: 'elec',
    nearRooms: ['yard_gen', 'ups'],
    x: 440, y: 40, w: 200, h: 40,
    purpose:
      'Recibe la acometida de la compañía y protege/secciona los alimentadores de media tensión que van hacia los transformadores.',
    receivesFrom: 'Acometida de la compañía eléctrica',
    deliversTo: 'Transformadores MT/BT',
    techFact: 'Interruptores en vacío o SF6, 15–38 kV, relés de protección 50/51, 50N/51N y 87.',
    hint: 'Es el primer tablero grande que “ve” la energía de la compañía dentro del edificio.',
    chain: 'electrica',
    chainNode: 'mvsg',
    target: true,
  },
  {
    id: 'ats',
    name: 'Interruptor de Transferencia Automática',
    acronym: 'ATS',
    category: 'electrico',
    kind: 'ats',
    room: 'elec',
    nearRooms: ['yard_gen', 'ups'],
    x: 670, y: 40, w: 70, h: 54,
    purpose:
      'Vigila la red normal: si falla, ordena el arranque del generador y transfiere la carga hacia él. Cuando la red regresa y se estabiliza, retransfiere.',
    receivesFrom: 'Transformador (fuente normal) y Generador (fuente de emergencia)',
    deliversTo: 'Tablero General de Baja Tensión (TGBT / MSB)',
    techFact: 'Transición abierta o cerrada; 800–4,000 A; retransferencia temporizada (≈ 5–30 min).',
    hint: 'Está entre dos fuentes, la red y el generador, junto a los tableros principales.',
    chain: 'electrica',
    chainNode: 'ats',
    target: true,
  },
  {
    id: 'tgbt',
    name: 'Tablero General de Baja Tensión',
    acronym: 'TGBT / MSB',
    category: 'electrico',
    kind: 'msb',
    room: 'elec',
    nearRooms: ['ups', 'yard_gen'],
    x: 450, y: 300, w: 220, h: 40,
    purpose:
      'Distribuye la energía en baja tensión hacia los UPS, los tableros mecánicos (chillers, CRAH, bombas) y los servicios generales del edificio.',
    receivesFrom: 'ATS',
    deliversTo: 'UPS, tableros mecánicos y servicios generales',
    techFact: 'Barras de 2,000–6,000 A con interruptores de potencia (ACB) y protección LSIG.',
    hint: 'Viene después del ATS y antes de los UPS.',
    chain: 'electrica',
    chainNode: 'msb',
    target: true,
  },
  {
    id: 'ups',
    name: 'Módulo UPS',
    acronym: 'UPS',
    category: 'electrico',
    kind: 'ups',
    room: 'ups',
    nearRooms: ['elec', 'gallery'],
    x: 440, y: 400, w: 180, h: 50,
    purpose:
      'Convierte AC→DC→AC (doble conversión) para entregar energía limpia y sin cortes. Mientras arranca el generador, sostiene la carga desde las baterías.',
    receivesFrom: 'TGBT (entrada AC) y Banco de Baterías (DC)',
    deliversTo: 'STS / PDU',
    techFact: 'Doble conversión online, eficiencia 95–97 %, autonomía de 5–15 min con baterías.',
    hint: 'Necesita a sus baterías muy cerca y un cuarto con clima controlado.',
    chain: 'electrica',
    chainNode: 'ups',
    target: true,
  },
  {
    id: 'baterias',
    name: 'Banco de Baterías',
    acronym: 'BAT',
    category: 'electrico',
    kind: 'battery',
    room: 'ups',
    nearRooms: ['elec', 'gallery'],
    x: 440, y: 580, w: 220, h: 80,
    purpose:
      'Almacena energía en DC para que el UPS sostenga la carga durante el hueco entre la falla de la red y la toma del generador.',
    receivesFrom: 'Rectificador / cargador del UPS',
    deliversTo: 'Inversor del UPS',
    techFact: 'VRLA (5–15 min) o ion-litio; temperatura ideal 25 °C; monitoreo por celda.',
    hint: 'Viven pegadas al equipo al que alimentan en corriente directa.',
    chain: 'electrica',
    chainNode: 'ups',
    target: true,
  },
  {
    id: 'bypass',
    name: 'Tablero de Bypass de Mantenimiento',
    acronym: 'MBP',
    category: 'electrico',
    kind: 'bypass',
    room: 'ups',
    nearRooms: ['elec', 'gallery'],
    x: 650, y: 400, w: 80, h: 60,
    purpose:
      'Permite aislar el UPS para darle mantenimiento sin apagar la carga crítica, pasándola directo a la fuente de bypass.',
    receivesFrom: 'TGBT (bypass) y salida del UPS',
    deliversTo: 'STS / PDU',
    techFact: 'Interruptores con enclavamiento (Kirk-key) para transferir sin interrupción.',
    hint: '“Rodea” al UPS, así que siempre está en su mismo cuarto.',
    chain: 'electrica',
    chainNode: 'ups',
    target: true,
  },
  {
    id: 'pdu',
    name: 'Unidad de Distribución de Energía',
    acronym: 'PDU',
    category: 'electrico',
    kind: 'pdu',
    room: 'gallery',
    nearRooms: ['ups', 'hall'],
    x: 790, y: 410, w: 60, h: 64,
    purpose:
      'Recibe la energía protegida por el UPS, la transforma/aísla y la reparte en circuitos derivados hacia la sala blanca.',
    receivesFrom: 'UPS / STS',
    deliversTo: 'RPP y ductobarras de la sala blanca',
    techFact: 'Transformador K-13 de 150–300 kVA, 480 → 208/120 V, con monitoreo por circuito.',
    hint: 'Queda a medio camino entre los UPS y los racks, fuera de la sala blanca.',
    chain: 'electrica',
    chainNode: 'pdu',
    target: true,
  },
  {
    id: 'sts',
    name: 'Interruptor de Transferencia Estática',
    acronym: 'STS',
    category: 'electrico',
    kind: 'sts',
    room: 'gallery',
    nearRooms: ['ups', 'hall'],
    x: 790, y: 620, w: 60, h: 44,
    purpose:
      'Selecciona entre dos fuentes UPS independientes (A y B) y transfiere en milisegundos si una falla, protegiendo cargas de una sola fuente.',
    receivesFrom: 'UPS A y UPS B',
    deliversTo: 'PDU',
    techFact: 'Transferencia con tiristores (SCR) en ≤ 4 ms; 250–800 A.',
    hint: 'Tiene dos entradas y una salida; trabaja codo a codo con las PDU.',
    chain: 'electrica',
    chainNode: 'sts',
    target: true,
  },
  {
    id: 'ductobarra',
    name: 'Ductobarra con Tap-off Box',
    acronym: 'BUS',
    category: 'electrico',
    kind: 'busway',
    room: 'hall',
    nearRooms: ['gallery'],
    x: 980, y: 150, w: 450, h: 20,
    purpose:
      'Barra blindada que corre sobre las filas de racks; se le conectan cajas de derivación (tap-off) para alimentar cada rack sin cablear de nuevo.',
    receivesFrom: 'PDU',
    deliversTo: 'rPDU de cada rack (vía tap-off)',
    techFact: '160–800 A; tap-offs enchufables en caliente con breaker y medición integrada.',
    hint: 'Va por encima de los racks, colgada del techo de la sala.',
    chain: 'electrica',
    chainNode: 'dist',
    target: true,
  },
  {
    id: 'rpp',
    name: 'Remote Power Panel',
    acronym: 'RPP',
    category: 'electrico',
    kind: 'rpp',
    room: 'hall',
    nearRooms: ['gallery'],
    x: 1475, y: 470, w: 40, h: 56,
    purpose:
      'Tablero compacto al final de las filas: recibe un alimentador de la PDU y saca circuitos derivados hacia los racks cercanos.',
    receivesFrom: 'PDU',
    deliversTo: 'rPDU de los racks (por circuito)',
    techFact: 'Hasta 4 paneles de 42 polos en la huella de un rack.',
    hint: 'Parece un gabinete más, al final de una fila de racks.',
    chain: 'electrica',
    chainNode: 'dist',
    target: true,
  },

  // ── Mecánicos ──────────────────────────────────────────────
  {
    id: 'tanque-diesel',
    name: 'Tanque de Combustible / Day Tank',
    acronym: 'TK',
    category: 'mecanico',
    kind: 'fuel_tank',
    room: 'yard_gen',
    nearRooms: ['yard_mech'],
    x: 220, y: 400, w: 140, h: 46,
    purpose:
      'Almacena el diésel que consume el generador y lo mantiene filtrado (pulido) para que esté listo en una emergencia.',
    receivesFrom: 'Tanque principal / pipa de abastecimiento',
    deliversTo: 'Generador diésel',
    techFact: 'Autonomía típica de 12–72 h a plena carga; Tier III/IV exigen ≥ 12 h en sitio.',
    hint: 'Siempre está pegado a quien lo consume, en el exterior.',
    chain: 'electrica',
    chainNode: 'gen',
    target: true,
  },
  {
    id: 'chiller',
    name: 'Chiller (Enfriador de Agua)',
    acronym: 'CH',
    category: 'mecanico',
    kind: 'chiller',
    room: 'chw',
    nearRooms: ['yard_mech', 'gallery'],
    x: 440, y: 720, w: 200, h: 70,
    purpose:
      'Enfría el agua del circuito de agua helada con un ciclo de refrigeración y rechaza el calor hacia las torres de enfriamiento.',
    receivesFrom: 'Agua de retorno caliente de los CRAH + agua de condensación de las torres',
    deliversTo: 'Agua helada (7–12 °C) hacia las bombas y CRAH',
    techFact: 'Centrífugo de 500–1,500 TR, COP 6–7; muchos sitios suman free cooling.',
    hint: 'Es la máquina más grande del cuarto mecánico, con tuberías gruesas de agua.',
    chain: 'termica',
    chainNode: 'chiller',
    target: true,
  },
  {
    id: 'bombas',
    name: 'Bombas de Agua Helada',
    acronym: 'BAH',
    category: 'mecanico',
    kind: 'pump',
    room: 'chw',
    nearRooms: ['yard_mech', 'gallery'],
    x: 450, y: 880, w: 130, h: 60,
    purpose:
      'Hacen circular el agua helada entre el chiller y las unidades de aire (CRAH / In-Row) de la sala blanca.',
    receivesFrom: 'Chiller (agua helada)',
    deliversTo: 'CRAH / In-Row',
    techFact: 'Arreglo N+1 con variadores de frecuencia (VFD) y control por presión diferencial.',
    hint: 'Están junto al chiller, sobre bases de inercia.',
    chain: 'termica',
    chainNode: 'pumps',
    target: true,
  },
  {
    id: 'torre',
    name: 'Torre de Enfriamiento',
    acronym: 'CT',
    category: 'mecanico',
    kind: 'tower',
    room: 'yard_mech',
    nearRooms: ['chw'],
    x: 60, y: 670, w: 150, h: 150,
    purpose:
      'Expulsa al ambiente el calor del condensador del chiller evaporando una pequeña parte del agua.',
    receivesFrom: 'Agua de condensación caliente del chiller',
    deliversTo: 'Agua de condensación enfriada de regreso al chiller',
    techFact: 'Rango de 5–6 °C; ventilador con VFD; evapora ≈ 1.8 L por kWh térmico.',
    hint: 'Necesita cielo abierto y mucho aire.',
    chain: 'termica',
    chainNode: 'tower',
    target: true,
  },
  {
    id: 'crah',
    name: 'Manejadora de Aire de Sala (CRAH)',
    acronym: 'CRAH',
    category: 'mecanico',
    kind: 'crah',
    room: 'hall',
    nearRooms: ['gallery', 'chw'],
    x: 1530, y: 70, w: 40, h: 110,
    purpose:
      'Toma el aire caliente del retorno, lo pasa por un serpentín de agua helada y lo inyecta frío hacia los pasillos fríos.',
    receivesFrom: 'Agua helada de las bombas + aire caliente de los pasillos calientes',
    deliversTo: 'Aire frío (18–27 °C, ASHRAE) al pasillo frío',
    techFact: 'Ventiladores EC; 100–250 kW de enfriamiento por unidad.',
    hint: 'Va en el perímetro de la sala que enfría.',
    chain: 'termica',
    chainNode: 'crah',
    target: true,
  },
  {
    id: 'inrow',
    name: 'Enfriador In-Row',
    acronym: 'IRC',
    category: 'mecanico',
    kind: 'inrow',
    room: 'hall',
    nearRooms: ['gallery'],
    x: 1191, y: 380, w: 28, h: 40,
    purpose:
      'Unidad de enfriamiento del tamaño de un rack instalada dentro de la fila; captura el calor justo donde se genera.',
    receivesFrom: 'Agua helada + aire caliente del pasillo caliente',
    deliversTo: 'Aire frío directo al pasillo frío',
    techFact: '30–70 kW por unidad; ideal para racks de alta densidad (> 15 kW).',
    hint: 'Se disfraza de rack: búscalo dentro de una fila.',
    chain: 'termica',
    chainNode: 'crah',
    target: true,
  },
  {
    id: 'contencion',
    name: 'Contención de Pasillo Frío',
    acronym: 'CAC',
    category: 'mecanico',
    kind: 'containment',
    room: 'hall',
    nearRooms: ['gallery'],
    x: 980, y: 182, w: 450, h: 56,
    purpose:
      'Encierra el pasillo frío con techo y puertas para que el aire frío no se mezcle con el caliente. Mejora la eficiencia (PUE).',
    receivesFrom: 'Aire frío de los CRAH / In-Row',
    deliversTo: 'Aire frío a la entrada de los servidores',
    techFact: 'Puede bajar el PUE 0.1–0.2; se controla por presión diferencial (~0.02 in WC).',
    hint: 'Está entre dos filas de racks que se miran de frente.',
    chain: 'termica',
    chainNode: 'cold',
    target: true,
    hitBorder: true,
  },
  {
    id: 'supresion',
    name: 'Sistema de Supresión por Agente Limpio',
    acronym: 'SAL',
    category: 'mecanico',
    kind: 'suppression',
    room: 'fire',
    nearRooms: ['hall', 'bms'],
    x: 900, y: 806, w: 110, h: 48,
    purpose:
      'Cilindros de agente limpio (FM-200 / Novec 1230) que inundan la sala en segundos para apagar un incendio sin dañar los equipos.',
    receivesFrom: 'Señal del panel de detección (VESDA / humo)',
    deliversTo: 'Descarga por toberas en sala blanca y cuartos eléctricos',
    techFact: 'Descarga en ≤ 10 s; concentración de diseño ≈ 7 %; NFPA 2001.',
    hint: 'Tiene su propio cuarto pequeño, cerca de la sala que protege.',
    chain: 'proteccion',
    chainNode: 'agent',
    target: true,
  },
];

// ─── Elementos decorativos (siempre visibles, con ficha) ─────
const RACK_INFO: Omit<Equipment, 'id' | 'x' | 'y' | 'w' | 'h' | 'front'> = {
  name: 'Rack de TI',
  acronym: 'RACK',
  category: 'electrico',
  kind: 'rack',
  room: 'hall',
  nearRooms: [],
  purpose:
    'Gabinete de 42–52U donde se montan servidores, almacenamiento y red. Toma aire frío por el frente y expulsa aire caliente por atrás.',
  receivesFrom: 'Ductobarra / RPP vía rPDU (alimentación A y B)',
  deliversTo: 'Servidores (fuentes redundantes A/B)',
  techFact: 'Densidad típica 5–15 kW por rack; cargas de IA superan los 40 kW.',
  hint: '',
  chain: 'electrica',
  chainNode: 'rack',
  target: false,
};

const RACK_ROWS: { row: string; y: number; front: 'top' | 'bottom' }[] = [
  { row: 'A', y: 140, front: 'bottom' },
  { row: 'B', y: 240, front: 'top' },
  { row: 'C', y: 380, front: 'bottom' },
  { row: 'D', y: 480, front: 'top' },
];

export const RACKS: Equipment[] = RACK_ROWS.flatMap((r) =>
  Array.from({ length: 15 }, (_, i) => i)
    .filter((i) => !(r.row === 'C' && i === 7)) // hueco del In-Row
    .map((i) => ({
      ...RACK_INFO,
      id: `rack-${r.row}${i + 1}`,
      x: 980 + i * 30 + 1,
      y: r.y,
      w: 28,
      h: 40,
      front: r.front,
    })),
);

export const DECOR: Equipment[] = [
  {
    id: 'consola-bms',
    name: 'Consola de Monitoreo BMS / EPMS',
    acronym: 'BMS',
    category: 'control',
    kind: 'console',
    room: 'bms',
    nearRooms: [],
    x: 1100, y: 870, w: 160, h: 40,
    purpose:
      'Puesto de operación 24/7 que monitorea alarmas eléctricas, mecánicas y de incendio de todo el sitio.',
    receivesFrom: 'Señales de todos los equipos (Modbus, BACnet, SNMP)',
    deliversTo: 'Alarmas, tendencias y órdenes a los operadores',
    techFact: 'Supervisa PUE, kW por rack, temperatura de pasillos y estado de UPS/generadores.',
    hint: '',
    chain: 'proteccion',
    chainNode: 'panel',
    target: false,
  },
];

/** Orden de dibujo: racks → decor → equipos. */
export const ALL_ITEMS: Equipment[] = [...RACKS, ...DECOR, ...TARGETS];

const BY_ID = new Map(ALL_ITEMS.map((i) => [i.id, i]));
export function itemById(id: string | null | undefined): Equipment | null {
  return id ? BY_ID.get(id) ?? null : null;
}

/** Obstáculos sólidos (bloquean al jugador). */
export const SOLID_RECTS: Rect[] = RACKS.map(({ x, y, w, h }) => ({ x, y, w, h }));

export type Pool = 'mixto' | 'electrico' | 'mecanico';

export function pickRounds(pool: Pool, n: number): Equipment[] {
  const list = TARGETS.filter((t) => pool === 'mixto' || t.category === pool);
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, Math.min(n, shuffled.length));
}
