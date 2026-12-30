import { useEffect, useRef, type MouseEvent } from 'react';
import type { Engine } from '../game/engine';
import { drawMinimap, minimapTransform } from '../game/render';

const W = 224;
const H = 140;

export default function Minimap({ engine }: { engine: Engine }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    let raf = 0;
    const loop = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawMinimap(ctx, engine, W, H);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  const onClick = (ev: MouseEvent<HTMLCanvasElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    const sx = ((ev.clientX - r.left) / r.width) * W;
    const sy = ((ev.clientY - r.top) / r.height) * H;
    const { s, ox, oy } = minimapTransform(W, H, engine.layout);
    engine.moveTo({ x: (sx - ox) / s, y: (sy - oy) / s });
  };

  return (
    <div className="rounded-md border border-sky-900/70 bg-black/70 p-1 shadow-lg shadow-black/50 backdrop-blur">
      <div className="flex items-center justify-between px-1 pb-0.5 text-[9px] uppercase tracking-[0.2em] text-sky-400/80">
        <span>Minimapa</span>
        <span className="text-slate-500">clic = ir</span>
      </div>
      <canvas
        ref={ref}
        onClick={onClick}
        className="block w-[160px] sm:w-[224px] aspect-[224/140] cursor-pointer rounded"
      />
    </div>
  );
}
