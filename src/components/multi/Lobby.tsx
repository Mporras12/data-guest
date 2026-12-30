import { useState } from 'react';
import type { Identity, MultiSettings, RoomState } from '../../net/protocol';
import type { RoomSession } from '../../net/room';
import { Segmented } from '../common';

interface Props {
  state: RoomState;
  me: Identity;
  session: RoomSession;
  onLeave: () => void;
}

export default function Lobby({ state, me, session, onLeave }: Props) {
  const isHost = state.hostId === me.clientId;
  const link = `${window.location.origin}${window.location.pathname}?sala=${state.code}`;
  const [copied, setCopied] = useState(false);
  const set = (patch: Partial<MultiSettings>) => session.setSettings(patch);
  const s = state.settings;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt('Copia este enlace:', link);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto bg-[#04070d] text-slate-200">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.15),transparent_60%)]" />
      <div className="relative mx-auto grid max-w-4xl gap-5 px-4 py-8 sm:py-12 md:grid-cols-[1fr_1.1fr]">
        <section className="space-y-4">
          <button type="button" onClick={onLeave} className="text-xs text-slate-400 hover:text-white">
            ← Salir de la sala
          </button>
          <div className="rounded-xl border border-sky-900/60 bg-[#060b14]/90 p-5 text-center">
            <div className="text-[10px] uppercase tracking-[0.35em] text-slate-500">Código de sala</div>
            <div className="mt-1 text-6xl font-black tracking-[0.25em] text-emerald-300">{state.code}</div>
            <p className="mt-2 text-xs text-slate-400">Tus amigos entran a “Multijugador” y escriben este código, o abren el enlace:</p>
            <div className="mt-3 flex gap-2">
              <input
                readOnly
                value={link}
                aria-label="Enlace de la sala"
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-300"
              />
              <button
                type="button"
                onClick={copy}
                className="rounded border border-sky-600 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-950/50"
              >
                {copied ? '¡Copiado!' : 'Copiar'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#060b14]/90 p-4">
            <div className="mb-2 text-[10px] uppercase tracking-[0.25em] text-slate-500">
              Jugadores ({state.players.length})
            </div>
            <ul className="space-y-1.5">
              {state.players.map((p) => (
                <li key={p.id} className="flex items-center gap-2 rounded border border-slate-800 px-2.5 py-1.5 text-sm">
                  <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                  <span className={p.connected ? 'text-slate-100' : 'text-slate-500 line-through'}>{p.name}</span>
                  {p.id === me.clientId && <span className="text-[10px] text-slate-500">(tú)</span>}
                  {p.id === state.hostId && (
                    <span className="ml-auto rounded bg-amber-400/15 px-1.5 text-[10px] font-bold text-amber-300">ANFITRIÓN</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-sky-900/60 bg-[#060b14]/90 p-5 md:mt-8">
          <div className="text-[10px] uppercase tracking-[0.3em] text-sky-400/80">
            Configuración {isHost ? '' : '(la elige el anfitrión)'}
          </div>
          <fieldset disabled={!isHost} className={`space-y-4 ${isHost ? '' : 'pointer-events-none opacity-70'}`}>
            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">Dificultad</div>
              <Segmented
                value={s.difficulty}
                onChange={(difficulty) => set({ difficulty })}
                options={[
                  { value: 'normal', label: 'Normal' },
                  { value: 'experto', label: 'Experto' },
                ]}
              />
            </div>
            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">Preguntas</div>
              <Segmented
                value={s.pool}
                onChange={(pool) => set({ pool })}
                options={[
                  { value: 'mixto', label: 'Mixto' },
                  { value: 'electrico', label: 'Eléctricos' },
                  { value: 'mecanico', label: 'Mecánicos' },
                ]}
              />
            </div>
            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">Tiempo por ronda</div>
              <Segmented
                value={s.timer}
                onChange={(timer) => set({ timer })}
                options={[
                  { value: 90, label: '90 s' },
                  { value: 60, label: '60 s' },
                  { value: 45, label: '45 s' },
                  { value: 0, label: 'Sin límite' },
                ]}
              />
            </div>
          </fieldset>

          <ul className="space-y-1 rounded-md border border-slate-800 bg-slate-950/50 p-3 text-[11.5px] text-slate-400">
            <li>• Todos buscan el mismo equipo al mismo tiempo y se ven caminando.</li>
            <li>
              • Al presionar <b className="text-slate-200">Espacio</b> quedas ubicado y <b className="text-slate-200">desapareces</b> para los
              demás.
            </li>
            <li>
              • <b className="text-slate-200">Bono por rapidez:</b> hasta +500 pts si ubicas rápido en el cuarto correcto.
            </li>
          </ul>

          {isHost ? (
            <button
              type="button"
              onClick={() => session.start()}
              className="w-full rounded-md bg-emerald-500 px-5 py-3.5 text-sm font-black uppercase tracking-[0.2em] text-emerald-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
            >
              ▶ Iniciar partida ({state.players.filter((p) => p.connected).length} jugadores)
            </button>
          ) : (
            <div className="rounded-md border border-slate-700 px-4 py-3 text-center text-sm text-slate-400">
              Esperando a que el anfitrión inicie la partida…
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
