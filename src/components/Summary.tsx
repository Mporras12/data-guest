import { KIND_LABEL } from '../data/challenges';
import { MAX_POINTS, rankFor, VERDICT_LABEL, type RoundResult } from '../game/scoring';
import type { Settings } from '../types';
import SaveScore from './SaveScore';

interface Props {
  results: RoundResult[];
  settings: Settings;
  onReplay: () => void;
  onMenu: () => void;
}

const fmt = (n: number) => n.toLocaleString('es-MX');

export default function Summary({ results, settings, onReplay, onMenu }: Props) {
  const total = results.reduce((s, r) => s + r.points, 0);
  const max = results.length * MAX_POINTS;
  const rank = rankFor(total, max || 1);
  const exact = results.filter((r) => r.verdict === 'exacto').length;
  const rightRoom = results.filter((r) => r.verdict === 'exacto' || r.verdict === 'cuarto').length;

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto bg-[#04070d] text-slate-200">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,197,94,0.12),transparent_60%)]" />
      <div className="relative mx-auto max-w-2xl space-y-6 px-4 py-10 sm:py-16">
        <header className="text-center">
          <div className="text-[10px] uppercase tracking-[0.4em] text-sky-400/80">Partida terminada</div>
          <div className="mt-3 text-6xl font-black tabular-nums text-white">{fmt(total)}</div>
          <div className="text-sm text-slate-500">de {fmt(max)} puntos posibles</div>
          <div className="mx-auto mt-4 h-2 max-w-md overflow-hidden rounded bg-slate-800">
            <div className="h-full bg-gradient-to-r from-sky-400 to-emerald-400" style={{ width: `${(total / (max || 1)) * 100}%` }} />
          </div>
          <div className="mt-6 inline-block rounded-lg border border-emerald-500/50 bg-emerald-950/30 px-5 py-3">
            <div className="text-[10px] uppercase tracking-[0.3em] text-emerald-400/90">Rango obtenido</div>
            <div className="text-2xl font-black text-emerald-200">{rank.title}</div>
            <div className="mt-1 max-w-sm text-xs text-emerald-100/70">{rank.desc}</div>
          </div>
        </header>

        <SaveScore total={total} settings={settings} />

        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-lg border border-slate-800 bg-[#060b14] p-3">
            <div className="text-2xl font-black text-emerald-300">{exact}</div>
            <div className="text-[11px] text-slate-500">ubicaciones exactas</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#060b14] p-3">
            <div className="text-2xl font-black text-sky-300">
              {rightRoom}/{results.length}
            </div>
            <div className="text-[11px] text-slate-500">cuartos correctos</div>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-800">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-slate-900/70 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Pregunta</th>
                <th className="hidden px-3 py-2 sm:table-cell">Cuarto correcto</th>
                <th className="px-3 py-2">Resultado</th>
                <th className="px-3 py-2 text-right">Pts</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => (
                <tr key={i} className="border-t border-slate-800/80">
                  <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                  <td className="px-3 py-2">
                    <div className="font-semibold text-slate-100">{r.challenge.title}</div>
                    <div className="text-[10.5px] text-slate-500">
                      {r.challenge.kind === 'equipo' ? r.challenge.acronym : KIND_LABEL[r.challenge.kind]} · {r.distM.toFixed(1)} m{r.hintUsed ? ' · pista' : ''}
                      {r.timedOut ? ' · tiempo' : ''}
                    </div>
                  </td>
                  <td className="hidden px-3 py-2 text-slate-400 sm:table-cell">{r.rightRoom}</td>
                  <td className="px-3 py-2 text-slate-300">{VERDICT_LABEL[r.verdict]}</td>
                  <td className="px-3 py-2 text-right font-bold tabular-nums text-white">{fmt(r.points)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onReplay}
            className="flex-1 rounded-md bg-emerald-500 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-emerald-950 hover:bg-emerald-400"
          >
            ↻ Jugar de nuevo
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="flex-1 rounded-md border border-slate-700 px-5 py-3 text-sm font-bold uppercase tracking-[0.15em] text-slate-300 hover:bg-slate-900"
          >
            Menú principal
          </button>
        </div>
      </div>
    </div>
  );
}
