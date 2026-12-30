import { KIND_LABEL, type Challenge } from '../data/challenges';
import { monitoredAt } from '../data/equipment';
import { CategoryBadge, ChainView, EquipmentImage } from './common';

const KIND_STYLE: Record<Challenge['kind'], string> = {
  equipo: 'border-sky-500/60 bg-sky-500/10 text-sky-200',
  monitoreo: 'border-violet-500/60 bg-violet-500/10 text-violet-200',
  emergencia: 'border-rose-500/70 bg-rose-500/15 text-rose-200',
};

/** Botón de "ubicar" según el tipo de pregunta. */
export const actionLabel = (c: Challenge) => (c.kind === 'equipo' ? '📍 Ubicar equipo aquí' : '📍 Voy aquí');

/** Enunciado mientras se busca. No revela la respuesta en monitoreo ni emergencia. */
export function ChallengePrompt({ challenge: c }: { challenge: Challenge }) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded border px-2 py-1 text-xs font-bold ${KIND_STYLE[c.kind]}`}>{KIND_LABEL[c.kind]}</span>
        <CategoryBadge item={c} />
      </div>
      {c.kind === 'equipo' ? (
        <EquipmentImage item={c.spec} className="h-36 w-full" />
      ) : (
        <div className={`flex h-24 items-center justify-center rounded-md border text-5xl ${KIND_STYLE[c.kind]}`}>
          {c.kind === 'monitoreo' ? '🖥️' : '🚨'}
        </div>
      )}
      <div>
        <h2 className="text-lg font-bold leading-snug text-white">{c.title}</h2>
        {c.kind === 'equipo' && (
          <span className="mt-1 inline-block rounded bg-slate-800 px-2 py-0.5 text-xs font-bold text-slate-200">{c.acronym}</span>
        )}
      </div>
      <p className="text-[13px] leading-relaxed text-slate-300">{c.prompt}</p>
    </>
  );
}

/** Respuesta explicada: por qué va ahí y desde dónde se vigila. */
export function ChallengeAnswer({ challenge: c, room }: { challenge: Challenge; room?: string }) {
  const n = c.spots.length;
  return (
    <div className="rounded-md border border-slate-800 bg-slate-900/40 p-3">
      <div className="flex items-center gap-2">
        <span className="font-bold text-white">{c.spec.name}</span>
        <span className="shrink-0 rounded bg-slate-800 px-1.5 text-[10px] font-bold">{c.spec.acronym}</span>
      </div>
      {room && <div className="mt-0.5 text-[11px] text-emerald-300">{room}</div>}
      <p className="mt-1 text-[12.5px] leading-relaxed text-slate-300">{c.explain}</p>
      {c.kind === 'equipo' && <p className="mt-2 text-[12px] leading-relaxed text-emerald-100/90">💡 {c.spec.techFact}</p>}
      <p className="mt-2 text-[11px] text-slate-500">
        {n > 1 && `Había ${n} lugares correctos; cuenta el más cercano a ti. `}
        {c.kind === 'equipo' && `Se monitorea en: ${monitoredAt(c.spec)}.`}
      </p>
      <div className="mt-3">
        <ChainView chain={c.spec.chain} node={c.spec.chainNode} />
      </div>
    </div>
  );
}
