import { useEffect, useMemo, useRef, useState } from 'react';
import { Engine } from '../game/engine';
import { layoutFor, randomSeed, roomAt, roomById } from '../data/layout';
import { challengeById, pickRounds, type Challenge } from '../data/challenges';
import { CATEGORY_LABEL, SPECS, type Category, type Equipment, type Spec } from '../data/equipment';
import {
  HINT_PENALTY,
  MAX_POINTS,
  ROUNDS_PER_GAME,
  scoreGuess,
  VERDICT_LABEL,
  type RoundResult,
  type Verdict,
} from '../game/scoring';
import type { Settings } from '../types';
import GameCanvas from './GameCanvas';
import Minimap from './Minimap';
import InfoCard from './InfoCard';
import { actionLabel, ChallengeAnswer, ChallengePrompt } from './ChallengeView';
import { Kbd } from './common';

interface Props {
  settings: Settings;
  onExit: () => void;
  onFinish: (results: RoundResult[]) => void;
}

const VERDICT_COLOR: Record<Verdict, string> = {
  exacto: 'text-emerald-300',
  cuarto: 'text-sky-300',
  adyacente: 'text-amber-300',
  fuera: 'text-rose-300',
};

const CAT_TEXT: Record<Category, string> = { electrico: 'text-amber-300', mecanico: 'text-teal-300', control: 'text-violet-300' };

const fmt = (n: number) => n.toLocaleString('es-MX');

export default function Play({ settings, onExit, onFinish }: Props) {
  const [layout] = useState(() => layoutFor(randomSeed())); // planta nueva en cada partida
  const engine = useMemo(() => new Engine(layout), [layout]);
  const explore = settings.mode === 'explore';
  const expert = settings.difficulty === 'experto';

  const [rounds] = useState(() =>
    pickRounds(settings.pool, ROUNDS_PER_GAME)
      .map((id) => challengeById(layout, id))
      .filter((c): c is Challenge => !!c),
  );
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<'search' | 'reveal'>('search');
  const [results, setResults] = useState<RoundResult[]>([]);
  const [hintUsed, setHintUsed] = useState(false);
  const [info, setInfo] = useState<Spec | Equipment | null>(null);
  const [roomName, setRoomName] = useState('');
  const [timeLeft, setTimeLeft] = useState<number | null>(settings.timer > 0 ? settings.timer : null);

  const target = explore ? null : rounds[idx];
  const total = results.reduce((s, r) => s + r.points, 0);
  const last = results[results.length - 1];

  useEffect(() => {
    engine.showLabels = !expert;
  }, [engine, expert]);

  // Estado síncrono (refs) para que pulsaciones rápidas de Espacio nunca lean estado viejo.
  const idxRef = useRef(0);
  const hintRef = useRef(false);
  const resultsRef = useRef<RoundResult[]>([]);

  const beginRound = (i: number) => {
    idxRef.current = i;
    hintRef.current = false;
    engine.startRound(explore ? null : rounds[i], explore);
    setIdx(i);
    setHintUsed(false);
    setInfo(null);
    setPhase('search');
    if (settings.timer > 0) setTimeLeft(settings.timer);
  };

  useEffect(() => {
    beginRound(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  const takeHint = () => {
    hintRef.current = true;
    setHintUsed(true);
  };

  const submit = (timedOut: boolean) => {
    if (explore || engine.phase !== 'search') return;
    const challenge = rounds[idxRef.current];
    const g = { x: engine.player.x, y: engine.player.y };
    const res = scoreGuess(layout, challenge, g, hintRef.current, timedOut);
    engine.reveal(challenge, [{ ...g, color: '#f43f5e', label: '' }]);
    resultsRef.current = [...resultsRef.current, res];
    setResults(resultsRef.current);
    setPhase('reveal');
    setInfo(null);
  };

  const next = () => {
    if (explore || engine.phase !== 'reveal') return;
    const i = idxRef.current;
    if (i + 1 >= rounds.length) onFinish(resultsRef.current);
    else beginRound(i + 1);
  };

  const actions = useRef({ submit, next });
  actions.current = { submit, next };

  // Espacio = ubicar / siguiente; Esc = cerrar ficha
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (e.repeat) return;
        if (engine.phase === 'search') actions.current.submit(false);
        else actions.current.next();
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

  // Indicador de cuarto + temporizador
  useEffect(() => {
    const id = window.setInterval(() => {
      setRoomName(roomAt(layout, engine.player.x, engine.player.y)?.name ?? 'Exterior');
      if (!explore && settings.timer > 0 && engine.phase === 'search') {
        const left = Math.max(0, settings.timer - engine.elapsed);
        setTimeLeft(left);
        if (left <= 0) actions.current.submit(true);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [engine, layout, explore, settings.timer]);

  // Camina al más cercano de ese tipo
  const goToSpec = (s: Spec) => {
    const { x, y } = engine.player;
    const d = (i: Equipment) => Math.hypot(i.x + i.w / 2 - x, i.y + i.h / 2 - y);
    const it = layout.items.filter((i) => i.id === s.id).reduce((a, b) => (d(b) < d(a) ? b : a));
    setInfo(it);
    engine.moveTo({ x: it.x + it.w / 2, y: it.y + it.h / 2 });
  };

  const roomLabel = expert ? 'Ubicación oculta' : roomName;
  const lowTime = timeLeft !== null && timeLeft <= 10 && phase === 'search';

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#04070d] text-slate-200 lg:flex-row">
      {/* ── Mapa ── */}
      <div className="relative min-h-[52dvh] flex-1 overflow-hidden">
        <GameCanvas engine={engine} onItemClick={setInfo} />
        <div className="pointer-events-none absolute inset-0 scanlines" />

        {/* HUD superior */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3">
          <div className="pointer-events-auto flex items-center gap-3 rounded-md border border-sky-900/70 bg-black/70 px-3 py-1.5 backdrop-blur">
            <span className="text-sm font-black tracking-[0.2em] text-sky-300">
              DATA<span className="text-emerald-400">GUEST</span>
            </span>
            {!explore && (
              <>
                <span className="h-4 w-px bg-slate-700" />
                <span className="text-xs text-slate-400">
                  Ronda <b className="text-slate-100">{idx + 1}</b>/{rounds.length}
                </span>
                <span className="text-xs text-slate-400">
                  Pts <b className="text-emerald-300">{fmt(total)}</b>
                </span>
              </>
            )}
            {explore && <span className="text-xs font-semibold text-violet-300">MODO EXPLORACIÓN</span>}
          </div>

          <div className="hidden items-center gap-2 rounded-md border border-sky-900/70 bg-black/70 px-3 py-1.5 backdrop-blur md:flex">
            <span className={`h-2 w-2 rounded-full ${expert ? 'bg-slate-500' : 'bg-emerald-400 animate-pulse'}`} />
            <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Estás en</span>
            <span className={`text-xs font-semibold ${expert ? 'text-slate-500 italic' : 'text-slate-100'}`}>{roomLabel}</span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {timeLeft !== null && !explore && (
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
              onClick={onExit}
              className="rounded-md border border-slate-700 bg-black/70 px-3 py-1.5 text-xs font-semibold text-slate-300 backdrop-blur hover:border-slate-500 hover:text-white"
            >
              Menú
            </button>
          </div>
        </div>

        {/* Indicador de cuarto (móvil) */}
        <div className="pointer-events-none absolute left-3 top-14 z-10 rounded border border-sky-900/70 bg-black/70 px-2 py-1 text-[11px] md:hidden">
          <span className="text-slate-500">Estás en: </span>
          <span className={expert ? 'italic text-slate-500' : 'text-slate-100'}>{roomLabel}</span>
        </div>

        {/* Minimapa (oculto en la revelación: el mapa completo ya está a la vista) */}
        <div className={`absolute bottom-3 left-3 z-10 ${phase === 'reveal' && !explore ? 'hidden' : ''}`}>
          <Minimap engine={engine} />
        </div>

        {/* Ayuda de controles */}
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 hidden flex-col items-end gap-1 text-[10.5px] text-slate-400 sm:flex">
          <div className="rounded border border-slate-800 bg-black/70 px-2 py-1">
            <Kbd>WASD</Kbd> / <Kbd>↑↓←→</Kbd> mover · clic en piso = caminar · clic en equipo = ficha
            {!explore && (
              <>
                {' '}
                · <Kbd>Espacio</Kbd> {phase === 'search' ? 'ubicar' : 'siguiente'}
              </>
            )}
          </div>
        </div>

        {info && (
          <InfoCard
            item={info}
            room={(explore || phase === 'reveal' || !expert) && 'roomId' in info ? roomById(layout, info.roomId)?.name : undefined}
            onClose={() => setInfo(null)}
          />
        )}
      </div>

      {/* ── Panel lateral ── */}
      <aside className="max-h-[48dvh] w-full shrink-0 overflow-y-auto border-t border-sky-950 bg-[#060b14] lg:max-h-none lg:w-[370px] lg:border-l lg:border-t-0">
        {explore ? (
          <ExplorePanel onPick={goToSpec} />
        ) : phase === 'search' && target ? (
          <div className="space-y-4 p-4">
            <ChallengePrompt challenge={target} />

            {hintUsed ? (
              <div className="rounded-md border border-amber-700/60 bg-amber-950/30 p-3 text-[12.5px] text-amber-100">
                <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-400">Pista</div>
                {target.hint}
              </div>
            ) : (
              <button
                type="button"
                onClick={takeHint}
                className="w-full rounded-md border border-amber-700/60 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-950/40"
              >
                💡 Usar pista (−{Math.round(HINT_PENALTY * 100)} % de puntos)
              </button>
            )}

            <button
              type="button"
              onClick={() => submit(false)}
              className="w-full rounded-md bg-emerald-500 px-4 py-3 text-sm font-black uppercase tracking-wider text-emerald-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
            >
              {actionLabel(target)}
            </button>

            <RoundHistory results={results} />
          </div>
        ) : last ? (
          <div className="space-y-4 p-4">
            <div className="text-[10px] uppercase tracking-[0.3em] text-sky-400/80">
              Resultado · Ronda {idx + 1}/{rounds.length}
            </div>
            <div>
              <div className={`text-lg font-black ${VERDICT_COLOR[last.verdict]}`}>
                {last.timedOut ? '⏱ ¡Se acabó el tiempo! · ' : ''}
                {VERDICT_LABEL[last.verdict]}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-black tabular-nums text-white">+{fmt(last.points)}</span>
                <span className="text-xs text-slate-500">/ {fmt(MAX_POINTS)}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded bg-slate-800">
                <div className="h-full bg-emerald-400 transition-all" style={{ width: `${(last.points / MAX_POINTS) * 100}%` }} />
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-2 text-[11.5px]">
              <div className="rounded border border-slate-800 p-2">
                <dt className="text-slate-500">Distancia</dt>
                <dd className="font-bold text-slate-100">{last.distM.toFixed(1)} m</dd>
              </div>
              <div className="rounded border border-slate-800 p-2">
                <dt className="text-slate-500">Pista</dt>
                <dd className="font-bold text-slate-100">{last.hintUsed ? 'Usada (−15 %)' : 'No'}</dd>
              </div>
              <div className="col-span-2 rounded border border-slate-800 p-2">
                <dt className="text-slate-500">Tu ubicación → Correcta</dt>
                <dd className="font-semibold text-slate-100">
                  {last.guessRoom} → <span className="text-emerald-300">{last.rightRoom}</span>
                </dd>
              </div>
            </dl>

            <ChallengeAnswer challenge={last.challenge} />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setInfo(last.challenge.spec)}
                className="flex-1 rounded-md border border-sky-700 px-3 py-2.5 text-xs font-semibold text-sky-200 hover:bg-sky-950/50"
              >
                Ver ficha completa
              </button>
              <button
                type="button"
                onClick={next}
                className="flex-[1.4] rounded-md bg-sky-500 px-3 py-2.5 text-xs font-black uppercase tracking-wider text-sky-950 hover:bg-sky-400"
              >
                {idx + 1 >= rounds.length ? 'Ver resultados →' : 'Siguiente ronda →'}
              </button>
            </div>

            <RoundHistory results={results} />
          </div>
        ) : null}
      </aside>
    </div>
  );
}

function RoundHistory({ results }: { results: RoundResult[] }) {
  if (!results.length) return null;
  return (
    <div>
      <div className="mb-1 text-[10px] uppercase tracking-[0.2em] text-slate-500">Historial</div>
      <ul className="space-y-1">
        {results.map((r, i) => (
          <li key={i} className="flex items-center justify-between rounded border border-slate-800/80 px-2 py-1 text-[11.5px]">
            <span className="truncate text-slate-300">
              {i + 1}. {r.challenge.kind === 'equipo' ? r.challenge.acronym : r.challenge.title}
            </span>
            <span className={`font-bold tabular-nums ${VERDICT_COLOR[r.verdict]}`}>{fmt(r.points)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ExplorePanel({ onPick }: { onPick: (s: Spec) => void }) {
  const groups = (['electrico', 'mecanico', 'control'] as const).map((cat) => ({
    cat,
    items: SPECS.filter((t) => t.category === cat),
  }));
  return (
    <div className="space-y-4 p-4">
      <div>
        <div className="text-[10px] uppercase tracking-[0.3em] text-violet-300/90">Modo Exploración</div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
          Sin puntaje ni tiempo. Recorre la planta, haz clic en cualquier equipo para leer su ficha, o elige uno de la lista
          para caminar hasta él.
        </p>
      </div>
      {groups.map((g) => (
        <div key={g.cat}>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            {CATEGORY_LABEL[g.cat]} ({g.items.length})
          </div>
          <ul className="space-y-1">
            {g.items.map((it) => (
              <li key={it.id}>
                <button
                  type="button"
                  onClick={() => onPick(it)}
                  className="flex w-full items-center justify-between gap-2 rounded border border-slate-800 px-2.5 py-1.5 text-left text-[12px] text-slate-300 transition hover:border-sky-700 hover:bg-sky-950/40 hover:text-white"
                >
                  <span className="truncate">{it.name}</span>
                  <span
                    className={`shrink-0 text-[10px] font-bold ${CAT_TEXT[g.cat]}`}
                  >
                    {it.acronym}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
