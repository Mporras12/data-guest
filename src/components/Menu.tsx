import type { Settings } from '../types';
import { TARGETS } from '../data/equipment';
import { Kbd, Segmented } from './common';

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onStart: (mode: Settings['mode']) => void;
  onMulti: () => void;
  onRanking: () => void;
}

export default function Menu({ settings, onChange, onStart, onMulti, onRanking }: Props) {
  const nElec = TARGETS.filter((t) => t.category === 'electrico').length;
  const nMech = TARGETS.filter((t) => t.category === 'mecanico').length;

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto bg-[#04070d] text-slate-200">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(56,189,248,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.05)_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.15),transparent_60%)]" />

      <div className="relative mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10 sm:py-16">
        <header className="text-center">
          <div className="text-[10px] uppercase tracking-[0.4em] text-sky-400/80">Simulador de misión crítica</div>
          <h1 className="mt-2 text-5xl font-black tracking-[0.15em] text-sky-300 sm:text-6xl">
            DATA<span className="text-emerald-400">GUEST</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
            Recorre la planta de un Data Center y ubica cada equipo eléctrico y mecánico en su lugar real. Mientras más
            cerca quedes, más puntos ganas: hasta <b className="text-slate-200">5,000 por ronda</b>.
          </p>
        </header>

        <button
          type="button"
          onClick={onMulti}
          className="group flex items-center justify-between gap-4 rounded-xl border border-sky-500/60 bg-gradient-to-r from-sky-950/80 to-emerald-950/60 p-5 text-left shadow-2xl shadow-sky-900/30 transition hover:border-sky-300"
        >
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-sky-300/90">Nuevo</div>
            <div className="text-xl font-black tracking-wide text-white">👥 Multijugador en vivo</div>
            <div className="mt-1 text-xs text-slate-300">Crea una sala, comparte el código y compitan al mismo tiempo.</div>
          </div>
          <span className="text-2xl text-sky-300 transition group-hover:translate-x-1">→</span>
        </button>

        <button
          type="button"
          onClick={onRanking}
          className="-mt-3 rounded-lg border border-amber-600/50 bg-amber-950/20 px-5 py-3 text-sm font-bold text-amber-200 transition hover:border-amber-400"
        >
          🏆 Ver ranking
        </button>

        <section className="space-y-4 rounded-xl border border-sky-900/60 bg-[#060b14]/90 p-5 shadow-2xl shadow-black/50">
          <div className="text-[10px] uppercase tracking-[0.3em] text-slate-500">Un jugador</div>
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
              Dificultad
            </label>
            <Segmented
              value={settings.difficulty}
              onChange={(difficulty) => onChange({ ...settings, difficulty })}
              options={[
                { value: 'normal', label: 'Normal · con nombres' },
                { value: 'experto', label: 'Experto · sin nombres' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
              Equipos
            </label>
            <Segmented
              value={settings.pool}
              onChange={(pool) => onChange({ ...settings, pool })}
              options={[
                { value: 'mixto', label: `Mixto (${nElec + nMech})` },
                { value: 'electrico', label: `Eléctricos (${nElec})` },
                { value: 'mecanico', label: `Mecánicos (${nMech})` },
              ]}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
              Temporizador por ronda
            </label>
            <Segmented
              value={settings.timer}
              onChange={(timer) => onChange({ ...settings, timer })}
              options={[
                { value: 0, label: 'Sin límite' },
                { value: 90, label: '90 s' },
                { value: 60, label: '60 s' },
                { value: 45, label: '45 s' },
              ]}
            />
          </div>

          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={() => onStart('game')}
              className="flex-[2] rounded-md bg-emerald-500 px-5 py-3.5 text-sm font-black uppercase tracking-[0.2em] text-emerald-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
            >
              ▶ Iniciar partida
            </button>
            <button
              type="button"
              onClick={() => onStart('explore')}
              className="flex-1 rounded-md border border-violet-500/60 px-5 py-3.5 text-sm font-bold uppercase tracking-[0.15em] text-violet-200 transition hover:bg-violet-950/50"
            >
              🧭 Modo Exploración
            </button>
          </div>
        </section>

        <section className="grid gap-3 text-[12.5px] text-slate-400 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-[#060b14]/80 p-4">
            <div className="mb-1 font-bold text-slate-200">1 · Lee el objetivo</div>
            El panel lateral muestra el equipo a ubicar. Puedes pedir una pista a cambio de 15 % de los puntos.
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#060b14]/80 p-4">
            <div className="mb-1 font-bold text-slate-200">2 · Camina la planta</div>
            <Kbd>WASD</Kbd> o flechas, o clic en el piso. Clic sobre un equipo visible abre su ficha técnica.
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#060b14]/80 p-4">
            <div className="mb-1 font-bold text-slate-200">3 · Ubícalo</div>
            Pulsa <Kbd>Espacio</Kbd>. Cuarto correcto = hasta 5,000 pts; cuarto vecino en la cadena = puntaje parcial.
          </div>
        </section>
      </div>
    </div>
  );
}
