// ─────────────────────────────────────────────────────────────
//  PREGUNTAS del juego. Hay tres tipos:
//   · equipo:     "ubica este equipo"            → id "eq:<equipo>"
//   · monitoreo:  "¿a qué sala vas a revisarlo?" → la respuesta es una sala
//   · emergencia: "pasó esto, ¿a dónde vas?"     → un equipo o una sala
//  Para agregar una pregunta basta con sumarla a SCENARIOS.
// ─────────────────────────────────────────────────────────────
import type { Rect, RoomType } from './map';
import { SPECS, specById, type Category, type Pool, type Spec } from './equipment';
import type { Layout } from './layout';

export type ChallengeKind = 'equipo' | 'monitoreo' | 'emergencia';

export const KIND_LABEL: Record<ChallengeKind, string> = {
  equipo: '¿Dónde va?',
  monitoreo: '¿Dónde se monitorea?',
  emergencia: '🚨 Emergencia',
};

interface Scenario {
  id: string;
  kind: 'monitoreo' | 'emergencia';
  category: Category;
  title: string;
  prompt: string;
  hint: string;
  /** Equipos que son la respuesta (su ubicación exacta da el máximo). */
  specs: string[];
  near: RoomType[];
  explain: string;
}

const SCENARIOS: Scenario[] = [
  // ── ¿Dónde se monitorea? ──
  {
    id: 'mo:camara', kind: 'monitoreo', category: 'control', title: 'Se activó una cámara en el andén',
    prompt: 'Una cámara detectó movimiento fuera de horario. ¿A qué sala vas a ver la imagen?',
    hint: 'Es la sala de los guardias.', specs: ['consola-soc'], near: ['noc', 'dock'],
    explain: 'El CCTV se monitorea en el SOC, junto con accesos e intrusión.',
  },
  {
    id: 'mo:puerta', kind: 'monitoreo', category: 'control', title: 'Puerta forzada en la sala blanca',
    prompt: 'El control de acceso reporta una puerta forzada. ¿Dónde se atiende la alarma?',
    hint: 'No es un problema de equipos, es de seguridad.', specs: ['consola-soc'], near: ['noc', 'lobby'],
    explain: 'El control de acceso y las alarmas de intrusión llegan al SOC, que manda a los guardias.',
  },
  {
    id: 'mo:estacion', kind: 'monitoreo', category: 'control', title: 'Alguien jaló una estación manual de incendio',
    prompt: 'Suenan las sirenas. ¿Dónde ves qué estación manual se activó?',
    hint: 'Hay un panel principal y un repetidor.', specs: ['panel-incendio'], near: ['noc', 'lobby'],
    explain: 'El panel de incendio indica la zona. Se ve en el cuarto contra incendio o en su repetidor del SOC.',
  },
  {
    id: 'mo:temperatura', kind: 'monitoreo', category: 'mecanico', title: 'Alarma de temperatura alta en un rack',
    prompt: 'Un sensor marca 32 °C a la entrada de un rack. ¿Dónde se recibe esa alarma?',
    hint: 'Es una alarma de la operación, no de seguridad.', specs: ['consola-noc'], near: ['soc', 'hall'],
    explain: 'Temperatura, humedad y fugas llegan al BMS, que se vigila en el NOC.',
  },
  {
    id: 'mo:bateria', kind: 'monitoreo', category: 'electrico', title: 'Un UPS pasó a baterías',
    prompt: 'El UPS avisa que está operando con baterías. ¿Dónde se ve esa alarma?',
    hint: 'Ahí se vigila la energía con el EPMS.', specs: ['consola-noc'], near: ['soc', 'ups'],
    explain: 'El estado de UPS, generadores y tableros se vigila con el EPMS en el NOC.',
  },
  {
    id: 'mo:generador', kind: 'monitoreo', category: 'electrico', title: 'Arrancó un generador',
    prompt: 'Falló la red y arrancó un generador. ¿Desde dónde confirmas que tomó la carga?',
    hint: 'La energía se vigila en la sala de operación.', specs: ['consola-noc'], near: ['soc', 'elec'],
    explain: 'El EPMS del NOC muestra la transferencia y la carga de cada generador.',
  },
  {
    id: 'mo:fuga', kind: 'monitoreo', category: 'mecanico', title: 'Sensor de fuga de agua activado',
    prompt: 'Hay agua en el piso del cuarto de bombas. ¿A qué sala llega el aviso?',
    hint: 'Llega al mismo lugar que la temperatura y la humedad.', specs: ['consola-noc'], near: ['soc', 'chw'],
    explain: 'Las fugas son una señal del BMS y se atienden desde el NOC.',
  },
  {
    id: 'mo:hidrogeno', kind: 'monitoreo', category: 'electrico', title: 'Hidrógeno en el cuarto de baterías',
    prompt: 'El sensor de hidrógeno encendió el extractor. ¿Dónde se registra la alarma?',
    hint: 'La sala que tiene el BMS.', specs: ['consola-noc'], near: ['soc', 'bat'],
    explain: 'El sensor de hidrógeno reporta al BMS, en el NOC.',
  },
  // ── Emergencias ──
  {
    id: 'em:vesda', kind: 'emergencia', category: 'control', title: 'VESDA detectó humo en la sala blanca',
    prompt: 'Todavía no hay llama. ¿Dónde revisas la alarma?',
    hint: 'VESDA reporta al panel de incendio, que tiene un repetidor.', specs: ['panel-incendio'], near: ['noc', 'hall'],
    explain: 'VESDA reporta al panel de incendio y a su repetidor en el SOC. Al NOC llega un aviso por el BMS.',
  },
  {
    id: 'em:apagon', kind: 'emergencia', category: 'electrico', title: 'Se fue la luz de la compañía',
    prompt: 'El generador todavía no arranca. ¿Qué equipo guarda la energía que sostiene la carga en estos segundos? Ve hacia él.',
    hint: 'Almacena energía en corriente directa.', specs: ['baterias'], near: ['ups', 'elec'],
    explain: 'Las baterías alimentan al UPS mientras arranca el generador y toma la carga.',
  },
  {
    id: 'em:mantenimiento', kind: 'emergencia', category: 'electrico', title: 'Hay que sacar un UPS sin apagar la carga',
    prompt: 'El UPS necesita reparación urgente. ¿Desde qué tablero lo aíslas?',
    hint: 'Le da la vuelta al UPS.', specs: ['bypass'], near: ['bat', 'elec', 'pdu'],
    explain: 'El tablero de bypass de mantenimiento pasa la carga por otro camino y deja el UPS aislado.',
  },
  {
    id: 'em:fuente', kind: 'emergencia', category: 'electrico', title: 'Se perdió la fuente A',
    prompt: 'Hay cargas con una sola fuente. ¿Qué equipo las pasa a la fuente B en milisegundos?',
    hint: 'Dos entradas, una salida, sin partes móviles.', specs: ['sts'], near: ['ups', 'catcher'],
    explain: 'El STS transfiere entre dos fuentes en unos 4 ms o menos, sin que el servidor lo note.',
  },
  {
    id: 'em:linea', kind: 'emergencia', category: 'electrico', title: 'Falló completa la línea eléctrica B',
    prompt: 'Hay una línea de reserva que “atrapa” esa carga. ¿Dónde está su tablero?',
    hint: 'Tiene su propio cuarto.', specs: ['catcher'], near: ['elec', 'pdu'],
    explain: 'El Catcher es la línea de reserva compartida: toma la carga de la línea que falló.',
  },
  {
    id: 'em:combustible', kind: 'emergencia', category: 'electrico', title: 'El apagón va a durar horas',
    prompt: 'Los generadores ya tomaron la carga. ¿Qué nivel revisas para saber cuánto tiempo aguantan?',
    hint: 'Está al lado de lo que alimenta.', specs: ['tanque-diesel'], near: ['yard_mech', 'elec'],
    explain: 'La autonomía depende del diésel almacenado; por eso se vigila el nivel del tanque.',
  },
  {
    id: 'em:flujo', kind: 'emergencia', category: 'mecanico', title: 'No circula el agua helada',
    prompt: 'El chiller funciona, pero las manejadoras no reciben agua. ¿Qué equipo revisas?',
    hint: 'Empuja el agua.', specs: ['bombas'], near: ['yard_mech', 'ahu'],
    explain: 'Las bombas hacen circular el agua helada entre el chiller y las manejadoras.',
  },
  {
    id: 'em:calor', kind: 'emergencia', category: 'mecanico', title: 'Una sala blanca se está calentando',
    prompt: 'Los racks funcionan, pero no les llega suficiente aire frío. ¿Qué equipo revisas en la galería?',
    hint: 'Está del otro lado del muro de la sala.', specs: ['manejadora'], near: ['hall', 'chw'],
    explain: 'Las manejadoras de la galería enfrían y mueven el aire de la sala blanca.',
  },
  {
    id: 'em:agua', kind: 'emergencia', category: 'mecanico', title: 'Cortaron el suministro de agua',
    prompt: 'El enfriamiento consume agua. ¿De dónde sale la reserva?',
    hint: 'Es enorme y está a la intemperie.', specs: ['tanque-agua'], near: ['chw'],
    explain: 'Los tanques guardan horas de agua de reserva para no detener el enfriamiento.',
  },
  {
    id: 'em:fuego', kind: 'emergencia', category: 'mecanico', title: 'Fuego confirmado en la sala blanca',
    prompt: 'El panel ordenó la descarga. ¿Dónde está el agente limpio que apaga el fuego?',
    hint: 'Son cilindros en su propio cuarto.', specs: ['supresion'], near: ['soc', 'hall'],
    explain: 'Los cilindros de agente limpio están en el cuarto contra incendio y descargan por tubería en la sala.',
  },
];

/** Pregunta lista para jugarse en un mapa concreto. */
export interface Challenge {
  id: string;
  kind: ChallengeKind;
  category: Category;
  title: string;
  acronym: string;
  prompt: string;
  hint: string;
  explain: string;
  /** Ficha del equipo relacionado con la respuesta. */
  spec: Spec;
  /** Lugares correctos: cuenta el más cercano al jugador. */
  spots: (Rect & { roomId: string })[];
  near: RoomType[];
  /** Equipo que se oculta mientras se busca (solo en "¿Dónde va?"). */
  hide: string | null;
}

export function challengeById(layout: Layout, id: string | null | undefined): Challenge | null {
  if (!id) return null;
  const spotsOf = (specs: string[]) =>
    layout.items.filter((i) => specs.includes(i.id)).map(({ x, y, w, h, roomId }) => ({ x, y, w, h, roomId }));

  if (id.startsWith('eq:')) {
    const spec = SPECS.find((s) => s.id === id.slice(3));
    if (!spec) return null;
    return {
      id,
      kind: 'equipo',
      category: spec.category,
      title: spec.name,
      acronym: spec.acronym,
      prompt: 'Camina por la planta y colócate donde creas que va instalado.',
      hint: spec.hint,
      explain: spec.purpose,
      spec,
      spots: spotsOf([spec.id]),
      near: spec.nearRooms,
      hide: spec.id,
    };
  }
  const s = SCENARIOS.find((q) => q.id === id);
  if (!s) return null;
  const spec = specById(s.specs[0]);
  return {
    id,
    kind: s.kind,
    category: s.category,
    title: s.title,
    acronym: s.kind === 'monitoreo' ? 'MONITOREO' : 'EMERGENCIA',
    prompt: s.prompt,
    hint: s.hint,
    explain: s.explain,
    spec,
    spots: spotsOf(s.specs),
    near: s.near,
    hide: null,
  };
}

export const allChallengeIds = () => [...SPECS.map((s) => `eq:${s.id}`), ...SCENARIOS.map((s) => s.id)];

export function poolSize(pool: Pool): number {
  const ok = (c: Category) => pool === 'mixto' || c === pool;
  return SPECS.filter((s) => ok(s.category)).length + SCENARIOS.filter((s) => ok(s.category)).length;
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Elige las preguntas: 3 de equipos, 1 de monitoreo y 1 de emergencia. */
export function pickRounds(pool: Pool, n: number): string[] {
  const ok = (c: Category) => pool === 'mixto' || c === pool;
  const specs = shuffle(SPECS.filter((s) => ok(s.category)));
  const scenes = shuffle(SCENARIOS.filter((s) => ok(s.category)));
  const mon = scenes.find((s) => s.kind === 'monitoreo');
  // Que la emergencia no repita el equipo de otra ronda
  const eme = scenes.find((s) => s.kind === 'emergencia');
  const extra = [mon, eme].filter((s): s is Scenario => !!s);
  const taken = new Set(extra.flatMap((s) => s.specs));
  let equip = specs.filter((s) => !taken.has(s.id));
  if (pool === 'mixto') {
    // Siempre al menos un sensor o dispositivo de seguridad
    const dev = equip.find((s) => s.category === 'control');
    if (dev) equip = [dev, ...equip.filter((s) => s !== dev)];
  }
  return shuffle([...extra.map((s) => s.id), ...equip.slice(0, n - extra.length).map((s) => `eq:${s.id}`)]).slice(0, n);
}
