import { useEffect, useState } from 'react';
import { getStore, withTimeout } from '../net/client';
import { loadRanking, type ScoreMode, type ScoreRow } from '../net/scores';
import { Segmented } from './common';

const fmt = (n: number) => n.toLocaleString('es-MX');
const POOL = { mixto: 'Mixto', electrico: 'Eléctricos', mecanico: 'Mecánicos' } as const;

export default function Ranking({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<ScoreMode>('multi');
  const [rows, setRows] = useState<ScoreRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setRows(null);
    setError(null);
    withTimeout(
      getStore().then((s) => loadRanking(s, mode)),
      12000,
      'No se pudo conectar. Revisa tu internet e intenta de nuevo.',
    )
      .then((r) => alive && setRows(r))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [mode]);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto bg-[#04070d] text-slate-200">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(250,204,21,0.12),transparent_60%)]" />
      <div className="relative mx-auto max-w-2xl space-y-5 px-4 py-10">
        <button type="button" onClick={onBack} className="text-xs text-slate-400 hover:text-white">
          ← Volver al menú
        </button>
        <header>
          <h1 className="text-3xl font-black text-white">🏆 Ranking</h1>
          <p className="mt-1 text-sm text-slate-400">La mejor partida de cada participante.</p>
        </header>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'multi', label: 'Multijugador' },
            { value: 'solo', label: 'Un jugador' },
          ]}
        />
        {error ? (
          <p className="rounded border border-rose-800 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">{error}</p>
        ) : !rows ? (
          <p className="text-sm text-slate-500">Cargando…</p>
        ) : !rows.length ? (
          <p className="text-sm text-slate-400">Todavía no hay partidas guardadas. ¡Sé el primero!</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/70 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Nombre</th>
                  <th className="hidden px-3 py-2 sm:table-cell">Partida</th>
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2 text-right">Puntos</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-slate-800/80">
                    <td className="px-3 py-2 text-slate-500">{['🥇', '🥈', '🥉'][i] ?? i + 1}</td>
                    <td className="px-3 py-2 font-semibold text-slate-100">{r.name}</td>
                    <td className="hidden px-3 py-2 text-xs text-slate-400 sm:table-cell">
                      {r.difficulty === 'experto' ? 'Experto' : 'Normal'} · {POOL[r.pool]}
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-400">{new Date(r.ts).toLocaleDateString('es-MX')}</td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums text-white">{fmt(r.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
