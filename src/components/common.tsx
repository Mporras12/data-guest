import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { CATEGORY_LABEL, CHAINS, type Category, type ChainId, type Spec } from '../data/equipment';
import EquipmentIcon from './EquipmentIcon';

const EXTS = ['png', 'jpg', 'webp'];

export const CAT_STYLE: Record<string, string> = {
  electrico: 'text-amber-300 border-amber-400/50 bg-amber-400/10',
  mecanico: 'text-teal-300 border-teal-400/50 bg-teal-400/10',
  control: 'text-violet-300 border-violet-400/50 bg-violet-400/10',
};

const ICON_COLOR: Record<string, string> = {
  electrico: 'text-amber-300',
  mecanico: 'text-teal-300',
  control: 'text-violet-300',
};

export function CategoryBadge({ item }: { item: { category: Category } }) {
  return (
    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${CAT_STYLE[item.category]}`}>
      {CATEGORY_LABEL[item.category]}
    </span>
  );
}

/** Foto local de /public/images/<id>.(png|jpg|webp) o, si no existe, la ilustración SVG. */
export function EquipmentImage({ item, className = '' }: { item: Spec; className?: string }) {
  const [ext, setExt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setExt(0);
    setLoaded(false);
  }, [item.id]);

  return (
    <div className={`relative overflow-hidden rounded-md border border-sky-900/60 bg-[radial-gradient(circle_at_50%_40%,#0c1f36,#050a12)] ${className}`}>
      <div className="absolute inset-0 bg-[linear-gradient(rgba(56,189,248,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.06)_1px,transparent_1px)] bg-[size:16px_16px]" />
      {!loaded && <EquipmentIcon kind={item.kind} className={`relative h-full w-full p-4 ${ICON_COLOR[item.category]}`} />}
      {ext < EXTS.length && (
        <img
          key={`${item.id}.${EXTS[ext]}`}
          src={`${import.meta.env.BASE_URL}images/${item.id}.${EXTS[ext]}`}
          alt={item.name}
          onLoad={() => setLoaded(true)}
          onError={() => setExt((e) => e + 1)}
          className={`absolute inset-0 h-full w-full object-cover ${loaded ? '' : 'opacity-0'}`}
        />
      )}
    </div>
  );
}

const CHAIN_ACTIVE: Record<ChainId, string> = {
  electrica: 'border-amber-400 bg-amber-400/15 text-amber-200',
  termica: 'border-teal-400 bg-teal-400/15 text-teal-200',
  proteccion: 'border-rose-400 bg-rose-400/15 text-rose-200',
  seguridad: 'border-pink-400 bg-pink-400/15 text-pink-200',
  monitoreo: 'border-violet-400 bg-violet-400/15 text-violet-200',
};

export function ChainView({ chain, node }: { chain: ChainId; node: string }) {
  const c = CHAINS[chain];
  return (
    <div>
      <div className="mb-1.5 text-[10px] uppercase tracking-[0.2em] text-slate-500">{c.title}</div>
      <div className="flex flex-wrap items-center gap-1">
        {c.nodes.map((n, i) => (
          <Fragment key={n.id}>
            {i > 0 && <span className="text-[10px] text-slate-600">→</span>}
            <span
              className={`rounded border px-1.5 py-0.5 text-[10.5px] leading-tight ${
                n.id === node ? `${CHAIN_ACTIVE[chain]} font-semibold` : 'border-slate-700/80 text-slate-400'
              }`}
            >
              {n.label}
            </span>
          </Fragment>
        ))}
      </div>
      {c.note && <p className="mt-1.5 text-[10.5px] italic text-slate-500">{c.note}</p>}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-slate-600 bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
      {children}
    </kbd>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-md border border-slate-800 bg-slate-950/70 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded px-3 py-1.5 text-xs font-semibold transition ${
            o.value === value ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/60' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
