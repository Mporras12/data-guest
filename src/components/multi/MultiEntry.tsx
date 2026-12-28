import { useState } from 'react';
import { getStore, loadIdentity, roomFromUrl, saveIdentity, withTimeout } from '../../net/client';
import { PLAYER_COLORS, type Identity } from '../../net/protocol';
import { createRoom, joinRoom, type RoomSession } from '../../net/room';

interface Props {
  onEnter: (session: RoomSession) => void;
  onBack: () => void;
}

export default function MultiEntry({ onEnter, onBack }: Props) {
  const [me, setMe] = useState<Identity>(loadIdentity);
  const [code, setCode] = useState(roomFromUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = me.name.trim().length >= 2;

  const go = async (action: 'create' | 'join') => {
    if (!valid) return setError('Escribe tu nombre (mínimo 2 letras).');
    if (action === 'join' && code.trim().length < 4) return setError('Escribe el código de 4 letras de la sala.');
    const id = { ...me, name: me.name.trim() };
    saveIdentity(id);
    setBusy(true);
    setError(null);
    try {
      const entering = getStore().then((s) => (action === 'create' ? createRoom(s, id) : joinRoom(s, code, id)));
      onEnter(await withTimeout(entering, 15000, 'No se pudo conectar. Revisa tu internet e intenta de nuevo.'));
    } catch (e) {
      setBusy(false);
      setError((e as Error).message);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto bg-[#04070d] text-slate-200">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(56,189,248,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.05)_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="relative mx-auto flex max-w-lg flex-col gap-5 px-4 py-10 sm:py-16">
        <button type="button" onClick={onBack} className="self-start text-xs text-slate-400 hover:text-white">
          ← Volver al menú
        </button>
        <header>
          <div className="text-[10px] uppercase tracking-[0.4em] text-sky-400/80">Multijugador en vivo</div>
          <h1 className="mt-1 text-3xl font-black tracking-[0.12em] text-sky-300">
            DATA<span className="text-emerald-400">GUEST</span>
          </h1>
          <p className="mt-2 text-sm text-slate-400">Crea una sala y comparte el código, o entra a la sala de un amigo.</p>
        </header>

        <section className="space-y-4 rounded-xl border border-sky-900/60 bg-[#060b14]/90 p-5">
          <div>
            <label htmlFor="dg-name" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
              Tu nombre
            </label>
            <input
              id="dg-name"
              value={me.name}
              maxLength={18}
              onChange={(e) => setMe({ ...me, name: e.target.value })}
              placeholder="Ej. Mario"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">Tu color</div>
            <div className="flex flex-wrap gap-2">
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => setMe({ ...me, color: c })}
                  className={`h-8 w-8 rounded-full border-2 transition ${me.color === c ? 'scale-110 border-white' : 'border-transparent opacity-70 hover:opacity-100'}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => go('create')}
            className="w-full rounded-md bg-emerald-500 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-emerald-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            ＋ Crear sala nueva
          </button>

          <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.3em] text-slate-600">
            <span className="h-px flex-1 bg-slate-800" />o<span className="h-px flex-1 bg-slate-800" />
          </div>

          <div className="flex gap-2">
            <input
              value={code}
              maxLength={4}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && go('join')}
              placeholder="CÓDIGO"
              aria-label="Código de sala"
              className="w-32 rounded-md border border-slate-700 bg-slate-950 px-3 py-2.5 text-center text-lg font-black tracking-[0.3em] text-white outline-none focus:border-sky-500"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => go('join')}
              className="flex-1 rounded-md border border-sky-600 px-4 py-2.5 text-sm font-bold uppercase tracking-[0.15em] text-sky-200 hover:bg-sky-950/50 disabled:opacity-50"
            >
              Unirse a sala
            </button>
          </div>

          {error && <p className="rounded border border-rose-800 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">{error}</p>}
          {busy && <p className="text-xs text-slate-500">Conectando…</p>}
        </section>
      </div>
    </div>
  );
}
