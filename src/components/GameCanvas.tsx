import { useEffect, useRef } from 'react';
import type { Engine } from '../game/engine';
import type { Equipment } from '../data/equipment';
import { renderScene } from '../game/render';

interface Props {
  engine: Engine;
  onItemClick: (it: Equipment) => void;
}

export default function GameCanvas({ engine, onItemClick }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clickRef = useRef(onItemClick);
  clickRef.current = onItemClick;

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let cw = 1;
    let ch = 1;
    let dpr = 1;

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;
      cw = Math.max(1, r.width);
      ch = Math.max(1, r.height);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      engine.update(dt);
      engine.updateCamera(cw, ch, dt);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderScene(ctx, engine, cw, ch);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // Teclado
    const isTyping = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    const onKeyDown = (ev: KeyboardEvent) => {
      if (isTyping(ev.target)) return;
      if (ev.key.startsWith('Arrow')) ev.preventDefault();
      engine.keyDown(ev.key);
    };
    const onKeyUp = (ev: KeyboardEvent) => engine.keyUp(ev.key);
    const onBlur = () => engine.keys.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Puntero: clic en equipo = ficha, clic en piso = caminar
    let down: { x: number; y: number } | null = null;
    const local = (ev: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top };
    };
    const onDown = (ev: PointerEvent) => {
      down = local(ev);
    };
    const onUp = (ev: PointerEvent) => {
      const p = local(ev);
      if (!down || Math.hypot(p.x - down.x, p.y - down.y) > 10) {
        down = null;
        return;
      }
      down = null;
      const w = engine.screenToWorld(p.x, p.y);
      const it = engine.itemAt(w);
      if (it) clickRef.current(it);
      else engine.moveTo(w);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return;
      const p = local(ev);
      const it = engine.itemAt(engine.screenToWorld(p.x, p.y));
      engine.hoverId = it?.id ?? null;
      canvas.style.cursor = it ? 'pointer' : engine.phase === 'reveal' ? 'default' : 'crosshair';
    };
    const onLeave = () => {
      engine.hoverId = null;
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, [engine]);

  return (
    <div ref={wrapRef} className="absolute inset-0">
      <canvas ref={canvasRef} className="block touch-none select-none" />
    </div>
  );
}
