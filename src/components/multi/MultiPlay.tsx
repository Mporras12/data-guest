import { useEffect, useMemo, useRef, useState } from 'react';
import { Engine } from '../../game/engine';
import { ROOM_BY_ID, roomAt, type RoomId } from '../../data/map';
import { itemById, type Equipment } from '../../data/equipment';
import { HINT_PENALTY, MAX_POINTS, VERDICT_LABEL, type Verdict } from '../../game/scoring';
import { SPEED_BONUS_MAX, type Identity, type RoomState } from '../../net/protocol';
import type { RoomSession } from '../../net/room';
import GameCanvas from '../GameCanvas';
import Minimap from '../Minimap';
import InfoCard from '../InfoCard';
import { CategoryBadge, ChainView, EquipmentImage, Kbd } from '../common';

interface Props {
  state: RoomState;
  me: Identity;
  session: RoomSession;
  onLeave: () => void;
}

const VERDICT_COLOR: Record<Verdict, string> = {
  exacto: 'text-emerald-300',
  cuarto: 'text-sky-300',
  adyacente: 'text-amber-300',
  fuera: 'text-rose-300',
};

const fmt = (n: number) => n.toLocaleString('es-MX');

export default function MultiPlay({ state, me, session, onLeave }: Props) {
  const engine = useMemo(() => new Engine(), []);
  const isHost = state.hostId === me.clientId;
  const offset = state.serverNow - state.receivedAt;
  const expert = state.settings.difficulty === 'experto';
  const target = itemById(state.targetId);
  const meP = state.players.find((p) => p.id === me.clientId);
  const myResult = state.results.find((r) => r.playerId === me.clientId);

  const [info, setInfo] = useState<Equipment | null>(null);
  const [roomId, setRoomId] = useState<RoomId | null>(null);
  const [now, setNow] = useState(Date.now());
  const [hintShown, setHintShown] = useState(false);
  const [locked, setLocked] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string; color: string }[]>([]);

  const stateRef = useRef(state);
  stateRef.current = state;

  engine.selfColor = meP?.color ?? me.color;
  engine.selfName = me.name;
  engine.showLabels = !expert;

  // Transiciones de ronda dictadas por la sala
  const handled = useRef('');
  useEffect(() => {
    const key = `${state.roundId}:${state.phase}`;
    if (handled.current === key || !state.targetId) return;
    handled.current = key;
    if (state.phase === 'search') {
      engine.startRound(state.targetId);
      const alreadyLocked = !!stateRef.current.players.find((p) => p.id === me.clientId)?.locked;
      if (alreadyLocked) engine.lock();
      setLocked(alreadyLocked);
      setHintShown(!!stateRef.current.players.find((p) => p.id === me.clientId)?.hintUsed);
      setInfo(null);
    } else if (state.phase === 'reveal') {
      engine.hiddenId = state.targetId;
      engine.reveal(
        state.targetId,
        state.results
          .filter((r) => r.guess)
          .map((r) => ({
            x: r.guess!.x,
            y: r.guess!.y,
            color: r.color,
            label: r.playerId === me.clientId ? `${r.name} (tú)` : r.name,
          })),
      );
      setInfo(null);
    }
  }, [engine, state.roundId, state.phase, state.targetId, state.results, me.clientId]);

  // Avisos "X ya ubicó"
  const prevLocked = useRef<Set<string>>(new Set());
  useEffect(() => {
    const nowLocked = new Set(state.players.filter((p) => p.locked).map((p) => p.id));
    if (state.phase === 'search') {
      for (const p of state.players) {
        if (p.locked && !prevLocked.current.has(p.id) && p.id !== me.clientId) {
          const id = Date.now() + Math.random();
          setToasts((t) => [...t.slice(-3), { id, text: `✓ ${p.name} ya ubicó`, color: p.color }]);
          window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
        }
      }
    }
    prevLocked.current = nowLocked;
  }, [state.players, state.phase, me.clientId]);

  // Red: recibir posiciones y enviar la mía (cada 150 ms, solo si me muevo)
  useEffect(() => {
    const off = session.onPositions((list) => {
      if (engine.phase === 'reveal') return;
      const byId = new Map(stateRef.current.players.map((p) => [p.id, p]));
      engine.setOthers(
        list
          .filter((m) => m.id !== me.clientId)
          .map((m) => ({ ...m, name: byId.get(m.id)?.name ?? '?', color: byId.get(m.id)?.color ?? '#94a3b8' })),
      );
    });
    const iv = window.setInterval(() => {
      if (engine.phase === 'search') session.sendPosition(engine.player.x, engine.player.y, engine.player.angle);
    }, 150);
    return () => {
      off();
      window.clearInterval(iv);
    };
  }, [engine, session, me.clientId]);

  const lock = () => {
    if (engine.phase !== 'search') return;
    engine.lock();
    setLocked(true);
    session.lock(engine.player.x, engine.player.y);
  };
  const takeHint = () => {
    setHintShown(true);
    session.hint();
  };
  const next = () => {
    session.next();
  };

  const actions = useRef({ lock, next });
  actions.current = { lock, next };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (e.repeat) return;
        if (engine.phase === 'search') actions.current.lock();
        else if (engine.phase === 'reveal') actions.current.next();
      } else if (e.key === 'Escape') setInfo(null);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [engine]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
      const r = roomAt(engine.player.x, engine.player.y);
      setRoomId(r ? r.id : null);
    }, 200);
    return () => window.clearInterval(id);
  }, [engine]);

  const timeLeft =
    state.phase === 'search' && state.roundEndsAt ? Math.max(0, (state.roundEndsAt - (now + offset)) / 1000) : null;
  const lowTime = timeLeft !== null && timeLeft <= 10;
  const roomLabel = expert ? 'Ubicación oculta' : roomId ? ROOM_BY_ID[roomId].name : 'Exterior';
  const ranking = [...state.players].sort((a, b) => b.total - a.total);
  const lockedCount = state.players.filter((p) => p.connected && p.locked).length;
  const activeCount = state.players.filter((p) => p.connected).length;
  const lastRound = state.roundIdx + 1 >= state.totalRounds;

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#04070d] text-slate-200 lg:flex-row">
      <div className="relative min-h-[52dvh] flex-1 overflow-hidden">
        <GameCanvas engine={engine} onItemClick={setInfo} />
        <div className="pointer-events-none absolute inset-0 scanlines" />

        {/* HUD */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3">
          <div className="pointer-events-auto flex items-center gap-3 rounded-md border border-sky-900/70 bg-black/70 px-3 py-1.5 backdrop-blur">
            <span className="text-sm font-black tracking-[0.2em] text-sky-300">
              DATA<span className="text-emerald-400">GUEST</span>
            </span>
            <span className="h-4 w-px bg-slate-700" />
            <span className="text-xs text-slate-400">
              Sala <b className="text-emerald-300">{state.code}</b>
            </span>
            <span className="text-xs text-slate-400">
              Ronda <b className="text-slate-100">{state.roundIdx + 1}</b>/{state.totalRounds}
            </span>
            <span className="hidden text-xs text-slate-400 sm:inline">
              Pts <b className="text-emerald-300">{fmt(meP?.total ?? 0)}</b>
            </span>
          </div>

          <div className="hidden items-center gap-2 rounded-md border border-sky-900/70 bg-black/70 px-3 py-1.5 backdrop-blur md:flex">
            <span className={`h-2 w-2 rounded-full ${expert ? 'bg-slate-500' : 'animate-pulse bg-emerald-400'}`} />
            <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Estás en</span>
            <span className={`text-xs font-semibold ${expert ? 'italic text-slate-500' : 'text-slate-100'}`}>{roomLabel}</span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {timeLeft !== null && (
              <div
                className={`rounded-md border px-3 py-1.5 font-bold tabular-nums backdrop-blur ${
                  lowTime ? 'animate-pulse border-rose-500 bg-rose-950/70 text-rose-200' : 'border-sky-900/70 bg-black/70 text-slate-100'
                }`}
              >
                ⏱ {Math.ceil(timeLeft)}s
              </div>
            )}
            <button
              type="button"
              onClick={onLeave}
              className="rounded-md border border-slate-700 bg-black/70 px-3 py-1.5 text-xs font-semibold text-slate-300 backdrop-blur hover:text-white"
            >
              Salir
            </button>
          </div>
        </div>

        {/* Avisos */}
        <div className="pointer-events-none absolute left-1/2 top-16 z-20 flex -translate-x-1/2 flex-col items-center gap-1">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="animate-[fadeIn_.2s_ease-out] rounded-full border bg-black/80 px-3 py-1 text-xs font-bold"
              style={{ borderColor: t.color, color: t.color }}
            >
              {t.text}
            </div>
          ))}
        </div>

        <div className={`absolute bottom-3 left-3 z-10 ${state.phase === 'reveal' ? 'hidden' : ''}`}>
          <Minimap engine={engine} />
        </div>

        <div className="pointer-events-none absolute bottom-3 right-3 z-10 hidden text-[10.5px] text-slate-400 sm:block">
          <div className="rounded border border-slate-800 bg-black/70 px-2 py-1">
            <Kbd>WASD</Kbd> / <Kbd>↑↓←→</Kbd> mover · clic en piso = caminar · clic en equipo = ficha · <Kbd>Espacio</Kbd>{' '}
            {state.phase === 'search' ? 'ubicar' : isHost ? 'siguiente' : ''}
          </div>
        </div>

        {info && <InfoCard item={info} showRoom={state.phase === 'reveal' || !expert} onClose={() => setInfo(null)} />}
      </div>

      {/* Panel lateral */}
      <aside className="max-h-[48dvh] w-full shrink-0 overflow-y-auto border-t border-sky-950 bg-[#060b14] lg:max-h-none lg:w-[370px] lg:border-l lg:border-t-0">
        {state.phase === 'search' && target ? (
          <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.3em] text-sky-400/80">
                Objetivo · Ronda {state.roundIdx + 1}/{state.totalRounds}
              </span>
              <CategoryBadge item={target} />
            </div>
            <EquipmentImage item={target} className="h-36 w-full" />
            <div>
              <h2 className="text-lg font-bold leading-snug text-white">{target.name}</h2>
              <span className="mt-1 inline-block rounded bg-slate-800 px-2 py-0.5 text-xs font-bold text-slate-200">
                {target.acronym}
              </span>
            </div>

            {hintShown ? (
              <div className="rounded-md border border-amber-700/60 bg-amber-950/30 p-3 text-[12.5px] text-amber-100">
                <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-400">Pista</div>
                {target.hint}
              </div>
            ) : (
              !locked && (
                <button
                  type="button"
                  onClick={takeHint}
                  className="w-full rounded-md border border-amber-700/60 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-950/40"
                >
                  💡 Usar pista (−{Math.round(HINT_PENALTY * 100)} % de puntos)
                </button>
              )
            )}

            {locked ? (
              <div className="rounded-md border border-emerald-700 bg-emerald-950/40 px-4 py-3 text-center text-sm font-bold text-emerald-200">
                📍 ¡Ubicado! Esperando a los demás… ({lockedCount}/{activeCount})
              </div>
            ) : (
              <button
                type="button"
                onClick={lock}
                className="w-full rounded-md bg-emerald-500 px-4 py-3 text-sm font-black uppercase tracking-wider text-emerald-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
              >
                📍 Ubicar equipo aquí
              </button>
            )}
            <p className="text-[11px] text-slate-500">
              Bono por rapidez: hasta +{SPEED_BONUS_MAX} pts si ubicas pronto y en el cuarto correcto.
            </p>

            <div>
              <div className="mb-1 text-[10px] uppercase tracking-[0.2em] text-slate-500">Jugadores</div>
              <ul className="space-y-1">
                {state.players.map((p) => (
                  <li key={p.id} className="flex items-center gap-2 rounded border border-slate-800/80 px-2 py-1 text-[12px]">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                    <span className={`truncate ${p.connected ? 'text-slate-200' : 'text-slate-500 line-through'}`}>{p.name}</span>
                    <span className="ml-auto text-[10.5px]">
                      {!p.connected ? (
                        <span className="text-slate-500">desconectado</span>
                      ) : p.locked ? (
                        <span className="font-bold text-emerald-300">✓ ubicó</span>
                      ) : (
                        <span className="text-slate-500">buscando…</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              {isHost && (
                <button
                  type="button"
                  onClick={() => session.forceEnd()}
                  className="mt-2 w-full rounded border border-slate-700 px-3 py-1.5 text-[11px] text-slate-400 hover:border-rose-700 hover:text-rose-200"
                >
                  Terminar ronda ahora (anfitrión)
                </button>
              )}
            </div>
          </div>
        ) : state.phase === 'reveal' && target ? (
          <div className="space-y-4 p-4">
            <div className="text-[10px] uppercase tracking-[0.3em] text-sky-400/80">
              Resultado · Ronda {state.roundIdx + 1}/{state.totalRounds}
            </div>

            {myResult && (
              <div>
                <div className={`text-lg font-black ${VERDICT_COLOR[myResult.verdict]}`}>
                  {myResult.timedOut ? '⏱ Tiempo · ' : ''}
                  {VERDICT_LABEL[myResult.verdict]}
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-4xl font-black tabular-nums text-white">+{fmt(myResult.points)}</span>
                  {myResult.bonus > 0 && <span className="text-xs font-bold text-amber-300">incl. ⚡+{myResult.bonus}</span>}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded bg-slate-800">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${Math.min(100, (myResult.points / (MAX_POINTS + SPEED_BONUS_MAX)) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            <div>
              <div className="mb-1 text-[10px] uppercase tracking-[0.2em] text-slate-500">Esta ronda</div>
              <ul className="space-y-1">
                {state.results.map((r, i) => (
                  <li
                    key={r.playerId}
                    className={`flex items-center gap-2 rounded border px-2 py-1.5 text-[12px] ${
                      r.playerId === me.clientId ? 'border-sky-700 bg-sky-950/40' : 'border-slate-800'
                    }`}
                  >
                    <span className="w-4 text-slate-500">{i + 1}</span>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
                    <span className="truncate text-slate-200">{r.name}</span>
                    <span className="ml-auto text-right">
                      <span className="font-bold tabular-nums text-white">{fmt(r.points)}</span>
                      <span className="block text-[10px] text-slate-500">
                        {r.distM.toFixed(1)} m{r.bonus > 0 ? ` · ⚡+${r.bonus}` : ''}
                        {r.hintUsed ? ' · pista' : ''}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-md border border-slate-800 bg-slate-900/40 p-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">{target.name}</span>
                <span className="rounded bg-slate-800 px-1.5 text-[10px] font-bold">{target.acronym}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-emerald-300">{ROOM_BY_ID[target.room].name}</div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-slate-300">{target.purpose}</p>
              <div className="mt-3">
                <ChainView chain={target.chain} node={target.chainNode} />
              </div>
            </div>

            <div>
              <div className="mb-1 text-[10px] uppercase tracking-[0.2em] text-slate-500">Marcador general</div>
              <ul className="space-y-0.5 text-[12px]">
                {ranking.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-2">
                    <span className="w-4 text-slate-500">{i + 1}</span>
                    <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                    <span className="truncate text-slate-300">{p.name}</span>
                    <span className="ml-auto font-bold tabular-nums text-slate-100">{fmt(p.total)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setInfo(target)}
                className="flex-1 rounded-md border border-sky-700 px-3 py-2.5 text-xs font-semibold text-sky-200 hover:bg-sky-950/50"
              >
                Ver ficha
              </button>
              {isHost ? (
                <button
                  type="button"
                  onClick={next}
                  className="flex-[1.4] rounded-md bg-sky-500 px-3 py-2.5 text-xs font-black uppercase tracking-wider text-sky-950 hover:bg-sky-400"
                >
                  {lastRound ? 'Ver podio →' : 'Siguiente ronda →'}
                </button>
              ) : (
                <div className="flex-[1.4] rounded-md border border-slate-700 px-3 py-2.5 text-center text-[11px] text-slate-400">
                  Esperando al anfitrión…
                </div>
              )}
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
