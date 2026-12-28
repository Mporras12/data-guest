import { useEffect, useState } from 'react';
import { getStore } from '../../net/client';
import type { Identity, RoomState } from '../../net/protocol';
import type { RoomSession } from '../../net/room';
import { saveScore } from '../../net/scores';
import { MAX_POINTS, rankFor } from '../../game/scoring';

interface Props {
  state: RoomState;
  me: Identity;
  session: RoomSession;
  onLeave: () => void;
}

const fmt = (n: number) => n.toLocaleString('es-MX');
const MEDAL = ['🥇', '🥈', '🥉'];

export default function Podium({ state, me, session, onLeave }: Props) {
  const isHost = state.hostId === me.clientId;
  const ranking = [...state.players].sort((a, b) => b.total - a.total);
  const top = ranking.slice(0, 3);
  // Orden visual del podio: 2° · 1° · 3°
  const podium = [top[1], top[0], top[2]].filter(Boolean);
  const heights: Record<number, string> = { 0: 'h-36', 1: 'h-28', 2: 'h-20' };
  const maxPts = state.totalRounds * MAX_POINTS;

  // Cada jugador guarda su propio resultado; gameId evita duplicados al recargar.
  const mine = state.players.find((p) => p.id === me.clientId)?.total;
  const { difficulty, pool } = state.settings;
  const [saved, setSaved] = useState<'busy' | 'ok' | 'error'>('busy');
  useEffect(() => {
    if (mine === undefined || !state.gameId) return;
    let alive = true;
    getStore()
      .then((s) => saveScore(s, 'multi', state.gameId, { name: me.name, total: mine, difficulty, pool }))
      .then(() => alive && setSaved('ok'))
      .catch((e) => {
        console.warn('[ranking]', e);
        if (alive) setSaved('error');
      });
    return () => {
      alive = false;
    };
  }, [state.gameId, mine, difficulty, pool, me.name]);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto bg-[#04070d] text-slate-200">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(250,204,21,0.12),transparent_60%)]" />
      <div className="relative mx-auto max-w-2xl space-y-6 px-4 py-10">
        <header className="text-center">
          <div className="text-[10px] uppercase tracking-[0.4em] text-sky-400/80">Sala {state.code} · Partida terminada</div>
          <h1 className="mt-2 text-3xl font-black text-white">Podio</h1>
          <p className={`mt-2 text-xs ${saved === 'error' ? 'text-rose-300' : 'text-slate-400'}`}>
            {saved === 'ok'
              ? '✓ Tu resultado quedó guardado en el ranking'
              : saved === 'busy'
                ? 'Guardando tu resultado…'
                : 'No se pudo guardar tu resultado en el ranking'}
          </p>
        </header>

        <div className="flex items-end justify-center gap-3">
          {podium.map((p) => {
            const place = ranking.indexOf(p);
            return (
              <div key={p.id} className="flex w-28 flex-col items-center">
                <div className="text-3xl">{MEDAL[place]}</div>
                <div className="mt-1 max-w-full truncate text-sm font-bold" style={{ color: p.color }}>
                  {p.name}
                </div>
                <div className="text-xs tabular-nums text-slate-300">{fmt(p.total)}</div>
                <div
                  className={`mt-2 w-full rounded-t-md border-x border-t ${heights[place]} flex items-start justify-center pt-2 text-2xl font-black`}
                  style={{ borderColor: p.color, background: `${p.color}22`, color: p.color }}
                >
                  {place + 1}
                </div>
              </div>
            );
          })}
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-800">
          <table className="w-full text-left text-sm">
            <tbody>
              {ranking.map((p, i) => (
                <tr key={p.id} className={`border-t border-slate-800/80 first:border-t-0 ${p.id === me.clientId ? 'bg-sky-950/40' : ''}`}>
                  <td className="w-10 px-3 py-2 text-slate-500">{i + 1}</td>
                  <td className="px-3 py-2">
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                    <span className="font-semibold text-slate-100">{p.name}</span>
                    {p.id === me.clientId && <span className="ml-1 text-[10px] text-slate-500">(tú)</span>}
                    <div className="text-[10.5px] text-slate-500">{rankFor(p.total, maxPts).title}</div>
                  </td>
                  <td className="px-3 py-2 text-right font-bold tabular-nums text-white">{fmt(p.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {isHost ? (
            <>
              <button
                type="button"
                onClick={() => session.start()}
                className="flex-1 rounded-md bg-emerald-500 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-emerald-950 hover:bg-emerald-400"
              >
                ↻ Revancha
              </button>
              <button
                type="button"
                onClick={() => session.backToLobby()}
                className="flex-1 rounded-md border border-sky-700 px-5 py-3 text-sm font-bold uppercase tracking-[0.15em] text-sky-200 hover:bg-sky-950/50"
              >
                Volver a la sala
              </button>
            </>
          ) : (
            <div className="flex-1 rounded-md border border-slate-700 px-4 py-3 text-center text-sm text-slate-400">
              El anfitrión puede iniciar la revancha…
            </div>
          )}
          <button
            type="button"
            onClick={onLeave}
            className="rounded-md border border-slate-700 px-5 py-3 text-sm font-bold uppercase tracking-[0.15em] text-slate-300 hover:bg-slate-900"
          >
            Salir
          </button>
        </div>
      </div>
    </div>
  );
}
