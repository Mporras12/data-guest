import { useState } from 'react';
import { getStore, isConfigured, loadIdentity, saveIdentity, withTimeout } from '../net/client';
import { saveScore } from '../net/scores';
import type { Settings } from '../types';

/** Guarda en el ranking la partida de un jugador. */
export default function SaveScore({ total, settings }: { total: number; settings: Settings }) {
  const [id] = useState(loadIdentity);
  const [gameId] = useState(() => Math.random().toString(36).slice(2, 12));
  const [name, setName] = useState(id.name);
  const [status, setStatus] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);

  if (!isConfigured()) return null;

  const save = async () => {
    const clean = name.trim();
    if (clean.length < 2) return setError('Escribe tu nombre (mínimo 2 letras).');
    setError(null);
    setStatus('busy');
    try {
      saveIdentity({ ...id, name: clean });
      await withTimeout(
        getStore().then((s) => saveScore(s, 'solo', gameId, { name: clean, total, difficulty: settings.difficulty, pool: settings.pool })),
        12000,
        'No se pudo guardar. Revisa tu internet e intenta de nuevo.',
      );
      setStatus('done');
    } catch (e) {
      setStatus('idle');
      setError((e as Error).message);
    }
  };

  if (status === 'done')
    return (
      <p className="rounded-lg border border-emerald-700 bg-emerald-950/40 px-4 py-3 text-center text-sm font-bold text-emerald-200">
        ✓ Resultado guardado en el ranking
      </p>
    );

  return (
    <div className="rounded-lg border border-amber-600/50 bg-amber-950/20 p-4">
      <label htmlFor="dg-save" className="mb-1.5 block text-xs font-semibold text-amber-200">
        🏆 Guarda tu resultado en el ranking
      </label>
      <div className="flex gap-2">
        <input
          id="dg-save"
          value={name}
          maxLength={18}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
          placeholder="Nombre y apellido"
          className="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
        />
        <button
          type="button"
          onClick={save}
          disabled={status === 'busy'}
          className="rounded-md bg-amber-400 px-4 py-2 text-sm font-black text-amber-950 hover:bg-amber-300 disabled:opacity-50"
        >
          {status === 'busy' ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
    </div>
  );
}
