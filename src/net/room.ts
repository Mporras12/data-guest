// Sala multijugador sin servidor propio: el anfitrión hace de árbitro (inicia y cierra
// rondas, calcula puntos) y la base de datos sincroniza a todos.
//
// rooms/{código}/
//   meta      {createdAt}
//   host      uid del anfitrión
//   settings  dificultad, equipos, tiempo          (escribe el anfitrión)
//   game      fase, ronda, resultados, totales     (escribe el anfitrión)
//   players/{uid}  nombre, color, online           (cada quien lo suyo)
//   locks/{uid}    dónde y cuándo ubicó, con su ronda
//   hints/{uid}    ronda en la que pidió pista
//   pos/{uid}      posición en vivo
import { challengeById, pickRounds, type Challenge } from '../data/challenges';
import { layoutFor } from '../data/layout';
import { ROUNDS_PER_GAME, scoreGuess } from '../game/scoring';
import {
  MAX_PLAYERS,
  NO_LIMIT_BONUS_WINDOW,
  PLAYER_COLORS,
  SPEED_BONUS_MAX,
  type Identity,
  type MultiSettings,
  type PlayerRoundResult,
  type PosMsg,
  type RoomPhase,
  type RoomState,
} from './protocol';
import { SERVER_TIME, type Store, type Unsub } from './store';

interface DbPlayer {
  name: string;
  color: string;
  joinedAt: number;
  online: boolean;
}
interface DbGame {
  /** También es la semilla del mapa: con el mismo id, todos arman la misma planta. */
  id: string;
  phase: RoomPhase;
  rounds?: string[];
  roundId: number;
  roundIdx: number;
  startedAt: number;
  timer: number;
  results?: PlayerRoundResult[];
  totals?: Record<string, number>;
}
interface DbLock {
  r: number;
  x: number;
  y: number;
  t: number;
}
interface DbPos {
  r: number;
  x: number;
  y: number;
  a: number;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_TTL_MS = 12 * 60 * 60 * 1000;
/** Margen para que lleguen las ubicaciones de último segundo. */
const HOST_GRACE_MS = 600;
/** Si el anfitrión no cierra la ronda (pestaña dormida), la cierra otro jugador. */
const BACKUP_GRACE_MS = 4000;
const DEFAULT_SETTINGS: MultiSettings = { difficulty: 'normal', pool: 'mixto', timer: 60 };

const cleanName = (s: string) =>
  s
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, 18) || 'Jugador';
const randomCode = (n: number) => {
  let c = '';
  for (let i = 0; i < n; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return c;
};

const isExpired = (store: Store, meta: { createdAt?: number }) => store.now() - (meta.createdAt ?? 0) > ROOM_TTL_MS;

export async function createRoom(store: Store, me: Identity): Promise<RoomSession> {
  for (let i = 0; i < 20; i++) {
    const code = randomCode(4);
    const meta = (await store.get(`rooms/${code}/meta`)) as { createdAt?: number } | null;
    if (meta) {
      if (!isExpired(store, meta)) continue;
      await store.remove(`rooms/${code}`);
    }
    await store.set(`rooms/${code}/meta`, { createdAt: SERVER_TIME });
    await store.set(`rooms/${code}/host`, store.uid);
    await store.set(`rooms/${code}/settings`, DEFAULT_SETTINGS);
    return enter(store, code, me);
  }
  throw new Error('No se pudo crear la sala. Intenta de nuevo.');
}

export async function joinRoom(store: Store, rawCode: string, me: Identity): Promise<RoomSession> {
  const code = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const meta = code ? ((await store.get(`rooms/${code}/meta`)) as { createdAt?: number } | null) : null;
  if (!meta || isExpired(store, meta)) throw new Error(`No existe la sala ${code || '(vacía)'}.`);
  return enter(store, code, me);
}

async function enter(store: Store, code: string, me: Identity): Promise<RoomSession> {
  const players = ((await store.get(`rooms/${code}/players`)) ?? {}) as Record<string, DbPlayer>;
  const others = Object.entries(players).filter(([id]) => id !== store.uid);
  if (others.filter(([, p]) => p.online).length >= MAX_PLAYERS) throw new Error(`La sala está llena (máx. ${MAX_PLAYERS}).`);
  const taken = new Set(others.map(([, p]) => p.color));
  const color = !taken.has(me.color) ? me.color : PLAYER_COLORS.find((c) => !taken.has(c)) ?? me.color;
  const identity: Identity = { clientId: store.uid, name: cleanName(me.name), color };
  const session = new RoomSession(store, code, identity);
  await session.goOnline(players[store.uid]?.joinedAt);
  session.listen();
  return session;
}

export class RoomSession {
  state: RoomState | null = null;
  online = true;

  private host: string | null = null;
  private settings: MultiSettings = DEFAULT_SETTINGS;
  private game: DbGame | null = null;
  private players: Record<string, DbPlayer> = {};
  private locks: Record<string, DbLock> = {};
  private hints: Record<string, number> = {};
  private pos: Record<string, DbPos> = {};

  private loaded = new Set<string>();
  private unsubs: Unsub[] = [];
  private stateSubs = new Set<() => void>();
  private posSubs = new Set<(list: PosMsg[]) => void>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  private closing = -1; // ronda que ya se está cerrando
  private lastPos = '';

  constructor(
    private store: Store,
    readonly code: string,
    readonly me: Identity,
  ) {}

  private path(p: string) {
    return `rooms/${this.code}/${p}`;
  }

  get isHost() {
    return this.host === this.me.clientId;
  }

  // ─── Conexión ───────────────────────────────────────────────
  async goOnline(joinedAt?: number) {
    const mine = this.path(`players/${this.me.clientId}`);
    await this.store.onDisconnectSet(`${mine}/online`, false);
    await this.store.set(mine, {
      name: this.me.name,
      color: this.me.color,
      joinedAt: joinedAt ?? SERVER_TIME,
      online: true,
    });
  }

  listen() {
    const watch = (key: string, apply: (v: unknown) => void) => {
      this.unsubs.push(
        this.store.onValue(this.path(key), (v) => {
          apply(v);
          this.loaded.add(key);
          if (key === 'pos') this.emitPos();
          else this.refresh();
        }),
      );
    };
    watch('host', (v) => (this.host = (v as string) ?? null));
    watch('settings', (v) => (this.settings = (v as MultiSettings) ?? DEFAULT_SETTINGS));
    watch('game', (v) => (this.game = (v as DbGame) ?? null));
    watch('players', (v) => (this.players = (v as Record<string, DbPlayer>) ?? {}));
    watch('locks', (v) => (this.locks = (v as Record<string, DbLock>) ?? {}));
    watch('hints', (v) => (this.hints = (v as Record<string, number>) ?? {}));
    watch('pos', (v) => (this.pos = (v as Record<string, DbPos>) ?? {}));

    this.unsubs.push(
      this.store.onConnected((on) => {
        const back = on && !this.online;
        this.online = on;
        if (back && !this.closed) this.goOnline(this.players[this.me.clientId]?.joinedAt).catch(warn);
        this.stateSubs.forEach((f) => f());
      }),
    );
  }

  subscribe(cb: () => void): Unsub {
    this.stateSubs.add(cb);
    return () => this.stateSubs.delete(cb);
  }

  onPositions(cb: (list: PosMsg[]) => void): Unsub {
    this.posSubs.add(cb);
    return () => this.posSubs.delete(cb);
  }

  async leave() {
    if (this.closed) return;
    this.closed = true;
    this.unsubs.forEach((f) => f());
    if (this.timer) clearTimeout(this.timer);
    const id = this.me.clientId;
    const alone = !Object.entries(this.players).some(([k, p]) => k !== id && p.online);
    try {
      // Primero borrar y solo después cancelar el aviso de desconexión, todo de una vez: si la
      // pestaña se cierra justo aquí, no queda un jugador fantasma "conectado" en la sala.
      const removals =
        alone && this.isHost
          ? [this.store.remove(`rooms/${this.code}`)]
          : ['players', 'pos', 'locks', 'hints'].map((k) => this.store.remove(this.path(`${k}/${id}`)));
      await Promise.all([...removals, this.store.cancelOnDisconnect(this.path(`players/${id}/online`))]);
    } catch (e) {
      warn(e);
    }
  }

  // ─── Acciones del jugador ───────────────────────────────────
  sendPosition(x: number, y: number, a: number) {
    if (!this.game || this.game.phase !== 'search') return;
    const p: DbPos = { r: this.game.roundId, x: Math.round(x), y: Math.round(y), a: +a.toFixed(2) };
    const key = JSON.stringify(p);
    if (key === this.lastPos) return;
    this.lastPos = key;
    this.store.set(this.path(`pos/${this.me.clientId}`), p).catch(warn);
  }

  hint() {
    if (this.game?.phase !== 'search') return;
    this.store.set(this.path(`hints/${this.me.clientId}`), this.game.roundId).catch(warn);
  }

  lock(x: number, y: number) {
    if (this.game?.phase !== 'search') return;
    this.store
      .set(this.path(`locks/${this.me.clientId}`), { r: this.game.roundId, x: Math.round(x), y: Math.round(y), t: SERVER_TIME })
      .catch(warn);
  }

  // ─── Acciones del anfitrión ─────────────────────────────────
  setSettings(patch: Partial<MultiSettings>) {
    if (!this.isHost || this.isPlaying()) return;
    this.store.set(this.path('settings'), { ...this.settings, ...patch }).catch(warn);
  }

  start() {
    if (!this.isHost || this.isPlaying()) return;
    this.writeGame({
      id: randomCode(10),
      phase: 'search',
      rounds: pickRounds(this.settings.pool, ROUNDS_PER_GAME),
      roundIdx: 0,
      roundId: (this.game?.roundId ?? 0) + 1,
      timer: this.settings.timer,
      totals: {},
    });
  }

  next() {
    const g = this.game;
    if (!this.isHost || g?.phase !== 'reveal') return;
    if (g.roundIdx + 1 >= (g.rounds?.length ?? 0)) this.store.set(this.path('game/phase'), 'final').catch(warn);
    else this.writeGame({ ...g, phase: 'search', roundIdx: g.roundIdx + 1, roundId: g.roundId + 1, results: undefined });
  }

  backToLobby() {
    if (this.isHost && this.game) this.store.set(this.path('game/phase'), 'lobby').catch(warn);
  }

  forceEnd() {
    if (this.isHost) this.endRound();
  }

  private writeGame(g: Omit<DbGame, 'startedAt'>) {
    const { results: _drop, ...rest } = g;
    this.store.set(this.path('game'), { ...rest, startedAt: SERVER_TIME }).catch(warn);
  }

  private isPlaying() {
    return this.game?.phase === 'search' || this.game?.phase === 'reveal';
  }

  // ─── Árbitro ────────────────────────────────────────────────
  private lockOf(id: string) {
    const l = this.locks[id];
    return l && l.r === this.game?.roundId ? l : null;
  }

  private onlineIds() {
    return Object.keys(this.players)
      .filter((id) => this.players[id].online)
      .sort((a, b) => this.players[a].joinedAt - this.players[b].joinedAt);
  }

  private refresh() {
    if (this.closed || ['host', 'settings', 'game', 'players', 'locks', 'hints'].some((k) => !this.loaded.has(k))) return;
    this.claimHostIfNeeded();
    this.scheduleEnd();
    const online = this.onlineIds();
    if (this.isHost && this.game?.phase === 'search' && online.length && online.every((id) => this.lockOf(id))) this.endRound();
    this.state = this.snapshot();
    this.stateSubs.forEach((f) => f());
  }

  private claimHostIfNeeded() {
    if (this.host && this.players[this.host]?.online) return;
    if (this.onlineIds()[0] !== this.me.clientId) return;
    const old = this.host;
    this.store
      .transaction(this.path('host'), (cur) => (cur === null || cur === old ? this.me.clientId : undefined))
      .catch(warn);
  }

  private scheduleEnd() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const g = this.game;
    if (g?.phase !== 'search' || !g.timer) return;
    const grace = this.isHost ? HOST_GRACE_MS : BACKUP_GRACE_MS;
    const wait = g.startedAt + g.timer * 1000 + grace - this.store.now();
    this.timer = setTimeout(() => this.endRound(), Math.max(0, wait));
  }

  private endRound() {
    const g = this.game;
    if (g?.phase !== 'search' || this.closing === g.roundId) return;
    const challenge = challengeById(layoutFor(g.id), g.rounds?.[g.roundIdx]);
    if (!challenge) return;
    this.closing = g.roundId;
    const results = this.scoreRound(g, challenge);
    const totals = { ...(g.totals ?? {}) };
    for (const r of results) totals[r.playerId] = (totals[r.playerId] ?? 0) + r.points;
    const roundId = g.roundId;
    this.store
      .transaction(this.path('game'), (cur) => {
        if (cur === null) return null; // copia local aún vacía: Firebase reintenta con el valor real
        const c = cur as DbGame;
        return c.phase === 'search' && c.roundId === roundId ? { ...c, phase: 'reveal', results, totals } : undefined;
      })
      .catch((e) => {
        warn(e);
        this.closing = -1;
      });
  }

  private scoreRound(g: DbGame, challenge: Challenge): PlayerRoundResult[] {
    const windowMs = (g.timer || NO_LIMIT_BONUS_WINDOW) * 1000;
    const results: PlayerRoundResult[] = [];
    for (const [id, p] of Object.entries(this.players)) {
      const lock = this.lockOf(id);
      if (!lock && !p.online) continue;
      const last = this.pos[id]?.r === g.roundId ? this.pos[id] : null;
      const guess = lock ?? last ?? SPAWN_GUESS;
      const hintUsed = this.hints[id] === g.roundId;
      const r = scoreGuess(layoutFor(g.id), challenge, { x: guess.x, y: guess.y }, hintUsed, !lock);
      const inRoom = r.verdict === 'exacto' || r.verdict === 'cuarto';
      const elapsed = lock ? Math.max(0, lock.t - g.startedAt) : windowMs;
      const bonus = lock && inRoom ? Math.round(SPEED_BONUS_MAX * Math.max(0, 1 - elapsed / windowMs)) : 0;
      results.push({
        playerId: id,
        name: p.name,
        color: p.color,
        guess: { x: guess.x, y: guess.y },
        points: r.points + bonus,
        bonus,
        verdict: r.verdict,
        distM: r.distM,
        hintUsed,
        timedOut: r.timedOut,
      });
    }
    return results.sort((a, b) => b.points - a.points);
  }

  // ─── Vista para la interfaz ─────────────────────────────────
  private snapshot(): RoomState {
    const g = this.game;
    const phase = g?.phase ?? 'lobby';
    const playing = phase === 'search' || phase === 'reveal';
    return {
      code: this.code,
      gameId: g?.id ?? '',
      phase,
      hostId: this.host ?? '',
      players: Object.entries(this.players)
        .sort(([, a], [, b]) => a.joinedAt - b.joinedAt)
        .map(([id, p]) => ({
          id,
          name: p.name,
          color: p.color,
          connected: p.online,
          total: g?.totals?.[id] ?? 0,
          locked: !!this.lockOf(id),
          hintUsed: this.hints[id] === g?.roundId,
        })),
      settings: this.settings,
      roundId: g?.roundId ?? 0,
      roundIdx: g?.roundIdx ?? 0,
      totalRounds: g?.rounds?.length ?? ROUNDS_PER_GAME,
      targetId: playing ? g?.rounds?.[g.roundIdx] ?? null : null,
      roundEndsAt: g && phase === 'search' && g.timer ? g.startedAt + g.timer * 1000 : null,
      serverNow: this.store.now(),
      receivedAt: Date.now(),
      results: phase === 'reveal' ? g?.results ?? [] : [],
    };
  }

  /** Solo quienes siguen buscando en esta ronda (quien ya ubicó desaparece). */
  private emitPos() {
    const g = this.game;
    if (g?.phase !== 'search') return;
    const list = Object.entries(this.pos)
      .filter(([id, p]) => p.r === g.roundId && this.players[id]?.online && !this.lockOf(id))
      .map(([id, p]) => ({ id, x: p.x, y: p.y, a: p.a }));
    this.posSubs.forEach((f) => f(list));
  }
}

const SPAWN_GUESS = { x: -1000, y: -1000 }; // nunca envió posición: no puntúa

function warn(e: unknown) {
  console.warn('[sala]', e);
}
