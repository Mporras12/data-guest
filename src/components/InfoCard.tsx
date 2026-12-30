import { monitoredAt, type Spec } from '../data/equipment';
import { CategoryBadge, ChainView, EquipmentImage } from './common';

interface Props {
  item: Spec;
  /** Nombre de la sala; vacío en modo Experto mientras se busca. */
  room?: string;
  onClose: () => void;
}

export default function InfoCard({ item, room, onClose }: Props) {
  return (
    <div className="pointer-events-auto absolute right-3 top-16 z-20 max-h-[calc(100%-5rem)] w-[min(360px,calc(100%-1.5rem))] overflow-y-auto rounded-lg border border-sky-800/70 bg-[#060b14]/95 shadow-2xl shadow-black/60 backdrop-blur animate-[fadeIn_.15s_ease-out]">
      <div className="flex items-start justify-between gap-2 border-b border-slate-800 px-4 py-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-sky-400/80">Ficha técnica</div>
          <h3 className="mt-0.5 text-sm font-bold leading-snug text-slate-100">{item.name}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-bold text-slate-200">{item.acronym}</span>
            <CategoryBadge item={item} />
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          aria-label="Cerrar ficha"
        >
          ✕
        </button>
      </div>

      <div className="space-y-3 px-4 py-3 text-[12.5px] leading-relaxed">
        <EquipmentImage item={item} className="h-28 w-full" />

        <section>
          <h4 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Para qué sirve</h4>
          <p className="mt-0.5 text-slate-200">{item.purpose}</p>
        </section>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <section className="rounded border border-slate-800 bg-slate-900/50 p-2">
            <h4 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-400/80">⬅ Recibe de</h4>
            <p className="mt-0.5 text-slate-300">{item.receivesFrom}</p>
          </section>
          <section className="rounded border border-slate-800 bg-slate-900/50 p-2">
            <h4 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-400/80">Entrega a ➡</h4>
            <p className="mt-0.5 text-slate-300">{item.deliversTo}</p>
          </section>
        </div>

        <section className="rounded border border-emerald-900/60 bg-emerald-950/30 p-2">
          <h4 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-400/90">Dato técnico</h4>
          <p className="mt-0.5 text-emerald-100/90">{item.techFact}</p>
        </section>

        <ChainView chain={item.chain} node={item.chainNode} />

        <p className="text-[11px] text-slate-500">
          Se monitorea en: <span className="text-slate-300">{monitoredAt(item)}</span>
          {room && (
            <>
              <br />
              Ubicación: <span className="text-slate-300">{room}</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
