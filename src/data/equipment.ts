// ─────────────────────────────────────────────────────────────
//  FICHAS DE EQUIPOS — edita aquí para agregar o cambiar equipos.
//  Aquí va QUÉ es cada equipo y en qué tipo de sala vive.
//  DÓNDE queda en cada partida lo decide layout.ts (CONTENTS).
//
//  Fotos opcionales: coloca /public/images/<id>.png|jpg|webp y se
//  mostrará en lugar de la ilustración SVG.
// ─────────────────────────────────────────────────────────────
import type { Rect, RoomType } from './map';

export type Category = 'electrico' | 'mecanico' | 'control';
export type ChainId = 'electrica' | 'termica' | 'proteccion' | 'seguridad' | 'monitoreo';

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
  | 'water_tank'
  | 'pump'
  | 'crah'
  | 'inrow'
  | 'containment'
  | 'suppression'
  | 'rack'
  | 'console'
  | 'telecom'
  | 'elevator'
  | 'facp'
  | 'vesda'
  | 'smoke'
  | 'heat'
  | 'temp'
  | 'leak'
  | 'h2'
  | 'camera'
  | 'reader';

/** Ficha de un tipo de equipo. */
export interface Spec {
  id: string;
  name: string;
  acronym: string;
  category: Category;
  kind: EquipKind;
  /** Tipos de sala donde es correcto instalarlo. */
  rooms: RoomType[];
  /** Salas vecinas en la cadena que otorgan puntaje parcial. */
  nearRooms: RoomType[];
  purpose: string;
  receivesFrom: string;
  deliversTo: string;
  techFact: string;
  hint: string;
  chain: ChainId;
  chainNode: string;
  /** Solo se puede seleccionar tocando su borde (p. ej. contención). */
  hitBorder?: boolean;
}

/** Un equipo ya colocado en el mapa de la partida. */
export interface Equipment extends Spec, Rect {
  uid: string;
  roomId: string;
  /** Racks: lado del frente (toma de aire frío). */
  front?: 'top' | 'bottom';
}

export const CATEGORY_LABEL: Record<Category, string> = {
  electrico: 'Eléctrico',
  mecanico: 'Mecánico',
  control: 'Monitoreo y seguridad',
};

export interface ChainDef {
  title: string;
  note?: string;
  nodes: { id: string; label: string }[];
}

export const CHAINS: Record<ChainId, ChainDef> = {
  electrica: {
    title: 'Cadena eléctrica',
    note: 'El generador entra al ATS cuando falla la red. El Catcher es la línea de reserva que respalda a las líneas A y B.',
    nodes: [
      { id: 'mvsg', label: 'Switchgear MT' },
      { id: 'tr', label: 'Transformador MT/BT' },
      { id: 'gen', label: 'Generador + Combustible' },
      { id: 'ats', label: 'ATS' },
      { id: 'msb', label: 'TGBT / MSB' },
      { id: 'ups', label: 'UPS + Baterías' },
      { id: 'sts', label: 'STS' },
      { id: 'pdu', label: 'PDU' },
      { id: 'catcher', label: 'Catcher (reserva)' },
      { id: 'dist', label: 'PDC / Ductobarra' },
      { id: 'rack', label: 'Rack' },
    ],
  },
  termica: {
    title: 'Cadena térmica',
    note: 'El calor viaja al revés: del rack hacia la torre y al ambiente.',
    nodes: [
      { id: 'water', label: 'Tanque de agua' },
      { id: 'tower', label: 'Torre de enfriamiento' },
      { id: 'chiller', label: 'Chiller' },
      { id: 'pumps', label: 'Bombas de agua helada' },
      { id: 'crah', label: 'Manejadora / CRAH / In-Row' },
      { id: 'cold', label: 'Pasillo frío (contención)' },
      { id: 'rack', label: 'Rack' },
      { id: 'hot', label: 'Pasillo caliente → retorno' },
    ],
  },
  proteccion: {
    title: 'Cadena de protección contra incendio',
    note: 'El repetidor del panel está en el SOC. VESDA también avisa al BMS en el NOC.',
    nodes: [
      { id: 'det', label: 'Detección (VESDA, humo, térmico)' },
      { id: 'panel', label: 'Panel de incendio + SOC' },
      { id: 'agent', label: 'Cilindros de agente limpio' },
      { id: 'room', label: 'Descarga en sala protegida' },
    ],
  },
  seguridad: {
    title: 'Cadena de seguridad física',
    nodes: [
      { id: 'campo', label: 'Cámaras y lectores' },
      { id: 'red', label: 'Red de seguridad' },
      { id: 'soc', label: 'SOC' },
      { id: 'guardia', label: 'Respuesta de guardias' },
    ],
  },
  monitoreo: {
    title: 'Cadena de monitoreo',
    nodes: [
      { id: 'sensor', label: 'Sensores y equipos' },
      { id: 'red', label: 'Red (MMR / MDF)' },
      { id: 'noc', label: 'BMS / EPMS en el NOC' },
      { id: 'orden', label: 'Orden al operador' },
    ],
  },
};

// ─── Equipos que se preguntan en las rondas ──────────────────
export const SPECS: Spec[] = [

  // ── Eléctricos ─────────────────────────────────────────────
  {
    id: 'transformador',
    name: 'Transformador MT/BT',
    acronym: 'TR',
    category: 'electrico',
    kind: 'transformer',
    rooms: ['yard_gen'],
    nearRooms: ['elec'],
    purpose:
      'Reduce la tensión de la red de media tensión (13.8–34.5 kV) a baja tensión (480/277 V o 220/127 V) para alimentar los tableros del edificio.',
    receivesFrom: 'Switchgear de media tensión (acometida de la compañía)',
    deliversTo: 'ATS / Tablero General de Baja Tensión',
    techFact: '1,500–3,000 kVA típico, en aceite (exterior) o seco; impedancia ≈ 5.75 %.',
    hint: 'Maneja media tensión y casi siempre está a la intemperie, con su propio cerco.',
    chain: 'electrica',
    chainNode: 'tr',
  },
  {
    id: 'generador',
    name: 'Generador de Emergencia Diésel',
    acronym: 'GE',
    category: 'electrico',
    kind: 'generator',
    rooms: ['yard_gen'],
    nearRooms: ['elec', 'yard_mech'],
    purpose:
      'Arranca automáticamente cuando falla la red y alimenta toda la carga crítica y mecánica hasta que la energía de la compañía regresa.',
    receivesFrom: 'Combustible del tanque diario + señal de arranque del ATS',
    deliversTo: 'ATS (fuente de emergencia)',
    techFact: 'Arranque y toma de carga en ≤ 10 s (NFPA 110 Nivel 1); clasificación DCC de 2–3 MW.',
    hint: 'Hace ruido, emite gases de escape y necesita mucho aire: nunca va dentro del edificio de TI.',
    chain: 'electrica',
    chainNode: 'gen',
  },
  {
    id: 'switchgear-mt',
    name: 'Switchgear de Media Tensión',
    acronym: 'SWGR-MT',
    category: 'electrico',
    kind: 'switchgear',
    rooms: ['elec'],
    nearRooms: ['yard_gen', 'catcher'],
    purpose:
      'Recibe la acometida de la compañía y protege/secciona los alimentadores de media tensión que van hacia los transformadores.',
    receivesFrom: 'Acometida de la compañía eléctrica',
    deliversTo: 'Transformadores MT/BT',
    techFact: 'Interruptores en vacío o SF6, 15–38 kV, relés de protección 50/51, 50N/51N y 87.',
    hint: 'Es el primer tablero grande que “ve” la energía de la compañía dentro del edificio.',
    chain: 'electrica',
    chainNode: 'mvsg',
  },
  {
    id: 'ats',
    name: 'Interruptor de Transferencia Automática',
    acronym: 'ATS',
    category: 'electrico',
    kind: 'ats',
    rooms: ['elec'],
    nearRooms: ['yard_gen', 'catcher'],
    purpose:
      'Vigila la red normal: si falla, ordena el arranque del generador y transfiere la carga hacia él. Cuando la red regresa y se estabiliza, retransfiere.',
    receivesFrom: 'Transformador (fuente normal) y Generador (fuente de emergencia)',
    deliversTo: 'Tablero General de Baja Tensión (TGBT / MSB)',
    techFact: 'Transición abierta o cerrada; 800–4,000 A; retransferencia temporizada (≈ 5–30 min).',
    hint: 'Está entre dos fuentes, la red y el generador, junto a los tableros principales.',
    chain: 'electrica',
    chainNode: 'ats',
  },
  {
    id: 'tgbt',
    name: 'Tablero General de Baja Tensión',
    acronym: 'TGBT / MSB',
    category: 'electrico',
    kind: 'msb',
    rooms: ['elec'],
    nearRooms: ['ups', 'catcher', 'yard_gen'],
    purpose:
      'Distribuye la energía en baja tensión hacia los UPS, los tableros mecánicos (chillers, CRAH, bombas) y los servicios generales del edificio.',
    receivesFrom: 'ATS',
    deliversTo: 'UPS, tableros mecánicos y servicios generales',
    techFact: 'Barras de 2,000–6,000 A con interruptores de potencia (ACB) y protección LSIG.',
    hint: 'Viene después del ATS y antes de los UPS. Hay uno en la línea A y otro en la B.',
    chain: 'electrica',
    chainNode: 'msb',
  },
  {
    id: 'ups',
    name: 'Módulo UPS',
    acronym: 'UPS',
    category: 'electrico',
    kind: 'ups',
    rooms: ['ups'],
    nearRooms: ['bat', 'elec', 'pdu'],
    purpose:
      'Convierte AC→DC→AC (doble conversión) para entregar energía limpia y sin cortes. Mientras arranca el generador, sostiene la carga desde las baterías.',
    receivesFrom: 'TGBT (entrada AC) y Banco de Baterías (DC)',
    deliversTo: 'STS / PDU',
    techFact: 'Doble conversión online, eficiencia 95–97 %, autonomía de 5–15 min con baterías.',
    hint: 'Necesita a sus baterías en el cuarto de al lado y un clima controlado.',
    chain: 'electrica',
    chainNode: 'ups',
  },
  {
    id: 'baterias',
    name: 'Banco de Baterías',
    acronym: 'BAT',
    category: 'electrico',
    kind: 'battery',
    rooms: ['bat'],
    nearRooms: ['ups', 'elec'],
    purpose:
      'Almacena energía en DC para que el UPS sostenga la carga durante el hueco entre la falla de la red y la toma del generador.',
    receivesFrom: 'Rectificador / cargador del UPS',
    deliversTo: 'Inversor del UPS',
    techFact: 'VRLA (5–15 min) o ion-litio; temperatura ideal 25 °C; monitoreo por celda.',
    hint: 'Tienen su propio cuarto ventilado, pegado al equipo que alimentan en corriente directa.',
    chain: 'electrica',
    chainNode: 'ups',
  },
  {
    id: 'bypass',
    name: 'Tablero de Bypass de Mantenimiento',
    acronym: 'MBP',
    category: 'electrico',
    kind: 'bypass',
    rooms: ['ups'],
    nearRooms: ['bat', 'elec', 'pdu'],
    purpose:
      'Permite aislar el UPS para darle mantenimiento sin apagar la carga crítica, pasándola directo a la fuente de bypass.',
    receivesFrom: 'TGBT (bypass) y salida del UPS',
    deliversTo: 'STS / PDU',
    techFact: 'Interruptores con enclavamiento (Kirk-key) para transferir sin interrupción.',
    hint: '“Rodea” al UPS, así que está en su mismo cuarto.',
    chain: 'electrica',
    chainNode: 'ups',
  },
  {
    id: 'pdu',
    name: 'Unidad de Distribución de Energía',
    acronym: 'PDU',
    category: 'electrico',
    kind: 'pdu',
    rooms: ['pdu'],
    nearRooms: ['ups', 'catcher', 'hall'],
    purpose:
      'Recibe la energía protegida por el UPS, la transforma/aísla y la reparte en circuitos derivados hacia la sala blanca.',
    receivesFrom: 'UPS / STS',
    deliversTo: 'RPP y ductobarras de la sala blanca',
    techFact: 'Transformador K-13 de 150–300 kVA, 480 → 208/120 V, con monitoreo por circuito.',
    hint: 'Tiene su propio cuarto junto con los STS, entre los UPS y las salas blancas.',
    chain: 'electrica',
    chainNode: 'pdu',
  },
  {
    id: 'sts',
    name: 'Interruptor de Transferencia Estática',
    acronym: 'STS',
    category: 'electrico',
    kind: 'sts',
    rooms: ['pdu'],
    nearRooms: ['ups', 'catcher', 'hall'],
    purpose:
      'Selecciona entre dos fuentes UPS independientes (A y B) y transfiere en milisegundos si una falla, protegiendo cargas de una sola fuente.',
    receivesFrom: 'UPS A y UPS B',
    deliversTo: 'PDU',
    techFact: 'Transferencia con tiristores (SCR) en ≤ 4 ms; 250–800 A.',
    hint: 'Tiene dos entradas y una salida; comparte cuarto con las PDU.',
    chain: 'electrica',
    chainNode: 'sts',
  },
  {
    id: 'ductobarra',
    name: 'Ductobarra con Tap-off Box',
    acronym: 'BUS',
    category: 'electrico',
    kind: 'busway',
    rooms: ['hall'],
    nearRooms: ['pdu'],
    purpose:
      'Barra blindada que corre sobre las filas de racks; se le conectan cajas de derivación (tap-off) para alimentar cada rack sin cablear de nuevo.',
    receivesFrom: 'PDU',
    deliversTo: 'rPDU de cada rack (vía tap-off)',
    techFact: '160–800 A; tap-offs enchufables en caliente con breaker y medición integrada.',
    hint: 'Va por encima de los racks, colgada del techo de la sala.',
    chain: 'electrica',
    chainNode: 'dist',
  },
  {
    id: 'rpp',
    name: 'Gabinete de Distribución (PDC / RPP)',
    acronym: 'PDC / RPP',
    category: 'electrico',
    kind: 'rpp',
    rooms: ['hall'],
    nearRooms: ['pdu'],
    purpose:
      'Gabinete compacto en las puntas de las filas: recibe el alimentador y saca los circuitos derivados hacia los racks. Suele tener doble alimentación.',
    receivesFrom: 'PDU o tablero principal, con respaldo del Catcher',
    deliversTo: 'rPDU de los racks (por circuito)',
    techFact: 'Hasta 4 paneles de 42 polos en la huella de un rack.',
    hint: 'Parece un rack más, pero está en la punta de la fila.',
    chain: 'electrica',
    chainNode: 'dist',
  },

  // ── Mecánicos ──────────────────────────────────────────────
  {
    id: 'tanque-diesel',
    name: 'Tanque de Combustible / Day Tank',
    acronym: 'TK',
    category: 'mecanico',
    kind: 'fuel_tank',
    rooms: ['yard_gen'],
    nearRooms: ['yard_mech'],
    purpose:
      'Almacena el diésel que consume el generador y lo mantiene filtrado (pulido) para que esté listo en una emergencia.',
    receivesFrom: 'Tanque principal / pipa de abastecimiento',
    deliversTo: 'Generador diésel',
    techFact: 'Autonomía típica de 12–72 h a plena carga; Tier III/IV exigen ≥ 12 h en sitio.',
    hint: 'Siempre está pegado a quien lo consume, en el exterior.',
    chain: 'electrica',
    chainNode: 'gen',
  },
  {
    id: 'chiller',
    name: 'Chiller (Enfriador de Agua)',
    acronym: 'CH',
    category: 'mecanico',
    kind: 'chiller',
    rooms: ['chw'],
    nearRooms: ['yard_mech'],
    purpose:
      'Enfría el agua del circuito de agua helada con un ciclo de refrigeración y rechaza el calor hacia las torres de enfriamiento.',
    receivesFrom: 'Agua de retorno caliente de los CRAH + agua de condensación de las torres',
    deliversTo: 'Agua helada (7–12 °C) hacia las bombas y CRAH',
    techFact: 'Centrífugo de 500–1,500 TR, COP 6–7; muchos sitios suman free cooling.',
    hint: 'Es la máquina más grande del cuarto mecánico, con tuberías gruesas de agua.',
    chain: 'termica',
    chainNode: 'chiller',
  },
  {
    id: 'bombas',
    name: 'Bombas de Agua Helada',
    acronym: 'BAH',
    category: 'mecanico',
    kind: 'pump',
    rooms: ['chw'],
    nearRooms: ['yard_mech'],
    purpose:
      'Hacen circular el agua helada entre el chiller y las unidades de aire (CRAH / In-Row) de la sala blanca.',
    receivesFrom: 'Chiller (agua helada)',
    deliversTo: 'CRAH / In-Row',
    techFact: 'Arreglo N+1 con variadores de frecuencia (VFD) y control por presión diferencial.',
    hint: 'Están junto al chiller, sobre bases de inercia.',
    chain: 'termica',
    chainNode: 'pumps',
  },
  {
    id: 'torre',
    name: 'Torre de Enfriamiento',
    acronym: 'CT',
    category: 'mecanico',
    kind: 'tower',
    rooms: ['yard_mech'],
    nearRooms: ['chw'],
    purpose:
      'Expulsa al ambiente el calor del condensador del chiller evaporando una pequeña parte del agua.',
    receivesFrom: 'Agua de condensación caliente del chiller',
    deliversTo: 'Agua de condensación enfriada de regreso al chiller',
    techFact: 'Rango de 5–6 °C; ventilador con VFD; evapora ≈ 1.8 L por kWh térmico.',
    hint: 'Necesita cielo abierto y mucho aire.',
    chain: 'termica',
    chainNode: 'tower',
  },
  {
    id: 'crah',
    name: 'Manejadora de Aire de Sala (CRAH)',
    acronym: 'CRAH',
    category: 'mecanico',
    kind: 'crah',
    rooms: ['hall'],
    nearRooms: ['ahu'],
    purpose:
      'Toma el aire caliente del retorno, lo pasa por un serpentín de agua helada y lo inyecta frío hacia los pasillos fríos.',
    receivesFrom: 'Agua helada de las bombas + aire caliente de los pasillos calientes',
    deliversTo: 'Aire frío (18–27 °C, ASHRAE) al pasillo frío',
    techFact: 'Ventiladores EC; 100–250 kW de enfriamiento por unidad.',
    hint: 'Va en el perímetro de la sala que enfría.',
    chain: 'termica',
    chainNode: 'crah',
  },
  {
    id: 'inrow',
    name: 'Enfriador In-Row',
    acronym: 'IRC',
    category: 'mecanico',
    kind: 'inrow',
    rooms: ['hall'],
    nearRooms: ['ahu'],
    purpose:
      'Unidad de enfriamiento del tamaño de un rack instalada dentro de la fila; captura el calor justo donde se genera.',
    receivesFrom: 'Agua helada + aire caliente del pasillo caliente',
    deliversTo: 'Aire frío directo al pasillo frío',
    techFact: '30–70 kW por unidad; ideal para racks de alta densidad (> 15 kW).',
    hint: 'Se disfraza de rack: búscalo dentro de una fila.',
    chain: 'termica',
    chainNode: 'crah',
  },
  {
    id: 'contencion',
    name: 'Contención de Pasillo Frío',
    acronym: 'CAC',
    category: 'mecanico',
    kind: 'containment',
    rooms: ['hall'],
    nearRooms: ['ahu'],
    purpose:
      'Encierra el pasillo frío con techo y puertas para que el aire frío no se mezcle con el caliente. Mejora la eficiencia (PUE).',
    receivesFrom: 'Aire frío de los CRAH / In-Row',
    deliversTo: 'Aire frío a la entrada de los servidores',
    techFact: 'Puede bajar el PUE 0.1–0.2; se controla por presión diferencial (~0.02 in WC).',
    hint: 'Está entre dos filas de racks que se miran de frente.',
    chain: 'termica',
    chainNode: 'cold',
    hitBorder: true,
  },
  {
    id: 'supresion',
    name: 'Sistema de Supresión por Agente Limpio',
    acronym: 'SAL',
    category: 'mecanico',
    kind: 'suppression',
    rooms: ['fire'],
    nearRooms: ['hall', 'soc'],
    purpose:
      'Cilindros de agente limpio (FM-200 / Novec 1230) que inundan la sala en segundos para apagar un incendio sin dañar los equipos.',
    receivesFrom: 'Señal del panel de detección (VESDA / humo)',
    deliversTo: 'Descarga por toberas en sala blanca y cuartos eléctricos',
    techFact: 'Descarga en ≤ 10 s; concentración de diseño ≈ 7 %; NFPA 2001.',
    hint: 'Tiene su propio cuarto pequeño, cerca de la sala que protege.',
    chain: 'proteccion',
    chainNode: 'agent',
  },

  // ── Eléctricos y mecánicos nuevos ──────────────────────────
  {
    id: 'catcher',
    name: 'Tablero de Reserva (Catcher)',
    acronym: 'CATCHER',
    category: 'electrico',
    kind: 'msb',
    rooms: ['catcher'],
    nearRooms: ['elec', 'ups', 'pdu'],
    purpose:
      'Línea eléctrica de reserva compartida. Si falla cualquiera de las líneas principales, “atrapa” su carga para que los racks no se apaguen.',
    receivesFrom: 'Su propio transformador y generador de reserva',
    deliversTo: 'Segunda alimentación de los gabinetes PDC y tableros mecánicos',
    techFact: 'Arquitectura “catcher” o de bloque redundante: una línea de reserva respalda a varias líneas activas.',
    hint: 'No está con los tableros A ni B: tiene su propio cuarto, esperando una falla.',
    chain: 'electrica',
    chainNode: 'catcher',
  },
  {
    id: 'tablero-mecanico',
    name: 'Tablero de Servicios Mecánicos',
    acronym: 'MSDB',
    category: 'electrico',
    kind: 'switchgear',
    rooms: ['elec'],
    nearRooms: ['chw', 'catcher', 'ahu'],
    purpose: 'Alimenta las cargas mecánicas: manejadoras, chillers, bombas y ventiladores, separadas de la carga de TI.',
    receivesFrom: 'TGBT de su línea y, como segunda fuente, el Catcher',
    deliversTo: 'Manejadoras, chillers, bombas y extractores',
    techFact: 'Suele tener transferencia automática entre dos fuentes: sin enfriamiento, la sala se calienta en minutos.',
    hint: 'Alimenta equipos mecánicos, pero vive con los tableros eléctricos.',
    chain: 'electrica',
    chainNode: 'msb',
  },
  {
    id: 'manejadora',
    name: 'Manejadora de Aire de Galería (DAHU)',
    acronym: 'DAHU',
    category: 'mecanico',
    kind: 'crah',
    rooms: ['ahu'],
    nearRooms: ['hall'],
    purpose: 'Unidad grande de aire que enfría la sala blanca desde una galería contigua, sin ocupar espacio de racks.',
    receivesFrom: 'Aire caliente de retorno de la sala blanca y agua',
    deliversTo: 'Aire frío al plenum de suministro de la sala blanca',
    techFact: 'Trabajan varias en paralelo con redundancia N+1 y velocidad variable según la presión de la sala.',
    hint: 'Está pegada a la sala blanca, pero del otro lado del muro.',
    chain: 'termica',
    chainNode: 'crah',
  },
  {
    id: 'tanque-agua',
    name: 'Tanque de Agua',
    acronym: 'TA',
    category: 'mecanico',
    kind: 'water_tank',
    rooms: ['yard_mech'],
    nearRooms: ['chw'],
    purpose: 'Guarda agua de reserva para el enfriamiento, de modo que el sitio siga operando si se corta el suministro.',
    receivesFrom: 'Red de agua o planta de tratamiento',
    deliversTo: 'Bombas, torres y manejadoras',
    techFact: 'Es común exigir al menos 12 h de agua de reserva para los sitios de mayor disponibilidad.',
    hint: 'Redondo, enorme y a la intemperie, cerca del cuarto de bombas.',
    chain: 'termica',
    chainNode: 'water',
  },

  // ── Monitoreo, seguridad y protección ──────────────────────
  {
    id: 'consola-noc',
    name: 'Consola de Monitoreo BMS / EPMS',
    acronym: 'BMS',
    category: 'control',
    kind: 'console',
    rooms: ['noc'],
    nearRooms: ['soc', 'mmr'],
    purpose: 'Puesto 24/7 desde donde se vigila la operación: energía, temperatura, humedad, fugas y estado de los equipos.',
    receivesFrom: 'Señales de tableros, UPS, generadores, chillers y sensores (Modbus, BACnet, SNMP)',
    deliversTo: 'Alarmas, tendencias y órdenes de trabajo a los operadores',
    techFact: 'BMS vigila lo mecánico y ambiental; EPMS vigila la energía. Aquí también se sigue el PUE.',
    hint: 'Es donde se opera el sitio, no donde se vigila a las personas.',
    chain: 'monitoreo',
    chainNode: 'noc',
  },
  {
    id: 'consola-soc',
    name: 'Consola de Seguridad (CCTV y Accesos)',
    acronym: 'SEG',
    category: 'control',
    kind: 'console',
    rooms: ['soc'],
    nearRooms: ['noc', 'lobby'],
    purpose: 'Puesto 24/7 donde se ven las cámaras, se controlan los accesos y se atienden las alarmas de intrusión y de incendio.',
    receivesFrom: 'Cámaras, lectores, contactos de puerta y panel de incendio',
    deliversTo: 'Despacho de guardias y aviso a emergencias',
    techFact: 'Suele tener muro de pantallas, grabación continua y acceso restringido.',
    hint: 'Es la sala de los guardias y las alarmas.',
    chain: 'seguridad',
    chainNode: 'soc',
  },
  {
    id: 'telecom',
    name: 'Racks de Telecomunicaciones (MMR / MDF)',
    acronym: 'MMR',
    category: 'control',
    kind: 'telecom',
    rooms: ['mmr'],
    nearRooms: ['hall', 'noc'],
    purpose: 'Punto donde entra la fibra de los proveedores y se conecta con la red interna de las salas blancas.',
    receivesFrom: 'Fibra óptica de los proveedores (dos rutas distintas)',
    deliversTo: 'Red de las salas blancas, NOC y SOC',
    techFact: 'MMR = Meet-Me Room. Los sitios críticos usan dos acometidas de fibra por rutas separadas.',
    hint: 'Aquí se “encuentran” los proveedores de fibra.',
    chain: 'monitoreo',
    chainNode: 'red',
  },
  {
    id: 'cctv',
    name: 'Cámara de Seguridad (CCTV)',
    acronym: 'CCTV',
    category: 'control',
    kind: 'camera',
    rooms: ['lobby', 'corr', 'dock', 'hall', 'yard_gen', 'yard_mech'],
    nearRooms: ['soc'],
    purpose: 'Graba y vigila accesos, pasillos, salas y perímetro. Su imagen se ve en el SOC.',
    receivesFrom: 'Alimentación y red por el mismo cable (PoE)',
    deliversTo: 'Grabador y pantallas del SOC',
    techFact: 'La grabación suele guardarse 90 días o más, según la política del sitio.',
    hint: 'Vigila accesos, pasillos y perímetro.',
    chain: 'seguridad',
    chainNode: 'campo',
  },
  {
    id: 'control-acceso',
    name: 'Lector de Control de Acceso',
    acronym: 'ACS',
    category: 'control',
    kind: 'reader',
    rooms: ['corr'],
    nearRooms: ['soc', 'lobby', 'hall', 'elec', 'noc', 'mmr', 'ups'],
    purpose: 'Autoriza la entrada con tarjeta o biometría y registra quién entró y a qué hora.',
    receivesFrom: 'Tarjeta, PIN o huella de la persona',
    deliversTo: 'Cerradura de la puerta y registro en el SOC',
    techFact: 'Las áreas críticas suelen pedir doble factor: tarjeta más biometría.',
    hint: 'Está junto a la puerta de las salas críticas, por fuera.',
    chain: 'seguridad',
    chainNode: 'campo',
  },
  {
    id: 'vesda',
    name: 'Detector de Humo por Aspiración (VESDA)',
    acronym: 'VESDA',
    category: 'control',
    kind: 'vesda',
    rooms: ['hall'],
    nearRooms: ['fire', 'ahu'],
    purpose:
      'Aspira aire por una tubería con orificios en el techo y el retorno, y detecta humo muchísimo antes que un detector normal.',
    receivesFrom: 'Muestras de aire de la sala',
    deliversTo: 'Panel de incendio, y aviso al BMS en el NOC',
    techFact: 'Tiene varios niveles de aviso (alerta, acción, fuego), así se revisa antes de que haya llama.',
    hint: 'Protege la sala más crítica: la de los racks.',
    chain: 'proteccion',
    chainNode: 'det',
  },
  {
    id: 'panel-incendio',
    name: 'Panel de Alarma de Incendio y Repetidor',
    acronym: 'FACP',
    category: 'control',
    kind: 'facp',
    rooms: ['fire', 'soc'],
    nearRooms: ['noc', 'lobby'],
    purpose: 'Recibe las señales de todos los detectores, activa las sirenas y ordena la descarga. Su repetidor está en el SOC.',
    receivesFrom: 'VESDA, detectores de humo y térmicos, estaciones manuales',
    deliversTo: 'Sirenas, supresión, cierre de compuertas y aviso al SOC y al NOC',
    techFact: 'Tiene baterías propias y lazos supervisados: si se corta un cable, avisa.',
    hint: 'El principal está en el cuarto contra incendio; el repetidor, con seguridad.',
    chain: 'proteccion',
    chainNode: 'panel',
  },
  {
    id: 'detector-humo',
    name: 'Detector de Humo',
    acronym: 'DH',
    category: 'control',
    kind: 'smoke',
    rooms: ['lobby', 'corr', 'hall', 'ahu', 'elec', 'catcher', 'ups', 'bat', 'pdu', 'fire', 'noc', 'soc', 'mmr', 'dock'],
    nearRooms: [],
    purpose: 'Detecta partículas de humo en el techo. Va en casi todas las salas interiores.',
    receivesFrom: 'Aire del techo y del retorno (pasillo caliente)',
    deliversTo: 'Panel de alarma de incendio (FACP)',
    techFact: 'No conviene en cuartos de bombas ni elevadores: la humedad y el polvo causan falsas alarmas.',
    hint: 'Va en casi todo el interior, menos donde hay humedad o polvo.',
    chain: 'proteccion',
    chainNode: 'det',
  },
  {
    id: 'detector-termico',
    name: 'Detector Térmico (de Temperatura)',
    acronym: 'DT',
    category: 'control',
    kind: 'heat',
    rooms: ['chw', 'elev'],
    nearRooms: ['yard_mech'],
    purpose: 'Se activa por calor, no por humo. Se usa donde un detector de humo daría falsas alarmas.',
    receivesFrom: 'Temperatura del aire en el techo',
    deliversTo: 'Panel de alarma de incendio (FACP)',
    techFact: 'Los hay de temperatura fija (≈ 57 °C) y de aumento rápido de temperatura.',
    hint: 'Piensa en cuartos con humedad o polvo, donde el de humo se equivocaría.',
    chain: 'proteccion',
    chainNode: 'det',
  },
  {
    id: 'sensor-temperatura',
    name: 'Sensor de Temperatura del Rack',
    acronym: 'TEMP',
    category: 'control',
    kind: 'temp',
    rooms: ['hall'],
    nearRooms: ['ahu'],
    purpose: 'Mide la temperatura del aire que entra a los servidores. Va al frente del rack, del lado del pasillo frío.',
    receivesFrom: 'Aire del pasillo frío',
    deliversTo: 'BMS en el NOC y control de las manejadoras',
    techFact: 'Se ponen a tres alturas: abajo, en medio y arriba. ASHRAE recomienda 18–27 °C a la entrada.',
    hint: 'Importa el aire que ENTRA al servidor, no el que sale.',
    chain: 'monitoreo',
    chainNode: 'sensor',
  },
  {
    id: 'sensor-fugas',
    name: 'Sensor de Fugas de Agua',
    acronym: 'FUGA',
    category: 'control',
    kind: 'leak',
    rooms: ['chw', 'ahu'],
    nearRooms: ['yard_mech', 'hall'],
    purpose: 'Cable o sonda en el piso que avisa si hay agua antes de que llegue a los equipos eléctricos.',
    receivesFrom: 'Contacto con agua en el piso',
    deliversTo: 'BMS en el NOC',
    techFact: 'El cable detector indica a cuántos metros está la fuga.',
    hint: 'Va donde hay tuberías de agua: bombas y manejadoras.',
    chain: 'monitoreo',
    chainNode: 'sensor',
  },
  {
    id: 'sensor-hidrogeno',
    name: 'Sensor de Hidrógeno',
    acronym: 'H2',
    category: 'control',
    kind: 'h2',
    rooms: ['bat'],
    nearRooms: ['ups'],
    purpose: 'Detecta el hidrógeno que sueltan las baterías de plomo-ácido al cargarse y enciende la ventilación.',
    receivesFrom: 'Aire de la parte alta del cuarto',
    deliversTo: 'Extractor de aire y BMS en el NOC',
    techFact: 'El hidrógeno sube y es inflamable desde 4 %; se suele ventilar para no pasar de 1 %.',
    hint: '¿Qué equipo suelta gas cuando se carga?',
    chain: 'monitoreo',
    chainNode: 'sensor',
  },
];

// ─── Elementos visibles con ficha, pero que no se preguntan ──
const DECOR: Spec[] = [
  {
    id: 'rack',
    name: 'Rack de TI',
    acronym: 'RACK',
    category: 'electrico',
    kind: 'rack',
    rooms: ['hall'],
    nearRooms: [],
    purpose:
      'Gabinete de 42–52U donde se montan servidores, almacenamiento y red. Toma aire frío por el frente y expulsa aire caliente por atrás.',
    receivesFrom: 'Ductobarra o gabinete PDC vía rPDU (alimentación A y B)',
    deliversTo: 'Servidores (fuentes redundantes A/B)',
    techFact: 'Densidad típica 5–15 kW por rack; cargas de IA superan los 40 kW.',
    hint: '',
    chain: 'electrica',
    chainNode: 'rack',
  },
  {
    id: 'elevador',
    name: 'Elevador de Carga',
    acronym: 'ELEV',
    category: 'mecanico',
    kind: 'elevator',
    rooms: ['elev'],
    nearRooms: [],
    purpose: 'Sube y baja racks, baterías y equipos entre niveles.',
    receivesFrom: 'Tablero de servicios',
    deliversTo: 'Movimiento de equipos y personas',
    techFact: 'Su cubo lleva detector térmico: el polvo y la grasa darían falsas alarmas a uno de humo.',
    hint: '',
    chain: 'proteccion',
    chainNode: 'det',
  },
];

const BY_ID = new Map([...SPECS, ...DECOR].map((s) => [s.id, s]));

export function specById(id: string): Spec {
  const s = BY_ID.get(id);
  if (!s) throw new Error(`Equipo desconocido: ${id}`);
  return s;
}

/** Desde qué sala se vigila cada equipo. */
export function monitoredAt(s: Spec): string {
  if (s.id === 'vesda') return 'Panel de incendio y SOC, con aviso al NOC';
  if (s.chain === 'proteccion') return 'Panel de incendio y SOC';
  if (s.chain === 'seguridad') return 'SOC';
  return 'NOC';
}

export type Pool = 'mixto' | 'electrico' | 'mecanico';
