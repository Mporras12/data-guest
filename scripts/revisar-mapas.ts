// Revisa muchos mapas al azar: que todo quepa, no se encime y se pueda llegar
// caminando desde el lobby. Se corre con:  npm run revisar
import { buildLayout, roomAt, solidRects } from '../src/data/layout';
import { allChallengeIds, challengeById, pickRounds } from '../src/data/challenges';
import { SPECS } from '../src/data/equipment';
import { CELL } from '../src/data/map';
import { PLANS } from '../src/data/plans';
import { Grid } from '../src/game/grid';
import { distToRect, scoreGuess } from '../src/game/scoring';

const N = Number(process.argv[2] ?? 400);
const errors = new Map<string, number>();
const fail = (msg: string) => errors.set(msg, (errors.get(msg) ?? 0) + 1);
const plans = new Map<string, number>();
const OVERLAY = ['contencion', 'ductobarra', 'sensor-temperatura', 'detector-humo'];

for (let s = 0; s < N; s++) {
  const l = buildLayout(`prueba-${s}`);
  plans.set(l.planName, (plans.get(l.planName) ?? 0) + 1);
  l.problems.forEach((p) => fail(`[${l.planName}] ${p}`));
  if (JSON.stringify(l) !== JSON.stringify(buildLayout(l.seed))) fail('el mismo código dio dos mapas distintos');

  const grid = new Grid(l.world.w, l.world.h, CELL, solidRects(l));
  // Celdas alcanzables caminando desde el lobby
  const seen = new Uint8Array(grid.cols * grid.rows);
  const start = grid.nearestWalk(Math.floor(l.spawn.x / CELL), Math.floor(l.spawn.y / CELL), 1);
  if (!start) fail(`[${l.planName}] el punto de inicio está bloqueado`);
  const queue = start ? [start] : [];
  if (start) seen[start[1] * grid.cols + start[0]] = 1;
  while (queue.length) {
    const [cx, cy] = queue.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = (cy + dy) * grid.cols + cx + dx;
      if (!grid.isWalk(cx + dx, cy + dy) || seen[i]) continue;
      seen[i] = 1;
      queue.push([cx + dx, cy + dy]);
    }
  }
  /** ¿Hay un punto alcanzable donde este lugar valga el puntaje máximo? */
  const reach = (r: { x: number; y: number; w: number; h: number; roomId: string }) => {
    for (let y = r.y - 30; y <= r.y + r.h + 30; y += 5)
      for (let x = r.x - 30; x <= r.x + r.w + 30; x += 5) {
        const i = Math.floor(y / CELL) * grid.cols + Math.floor(x / CELL);
        if (seen[i] && distToRect({ x, y }, r) <= 35 && roomAt(l, x, y)?.id === r.roomId) return { x, y };
      }
    return null;
  };

  for (const it of l.items) {
    const room = l.rooms.find((r) => r.id === it.roomId)!;
    if (!it.rooms.includes(room.type)) fail(`${it.id} en sala equivocada: ${room.type}`);
    if (!room.rects.some((q) => it.x >= q.x && it.y >= q.y && it.x + it.w <= q.x + q.w && it.y + it.h <= q.y + q.h))
      fail(`[${l.planName}] ${it.id} se sale de ${room.id}`);
    if (l.walls.some((w) => it.x < w.x + w.w && w.x < it.x + it.w && it.y < w.y + w.h && w.y < it.y + it.h))
      fail(`[${l.planName}] ${it.id} toca un muro en ${room.id}`);
  }
  const solid = l.items.filter((i) => !OVERLAY.includes(i.id));
  solid.forEach((a, i) => {
    for (const b of solid.slice(i + 1))
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) fail(`[${l.planName}] encimados: ${a.id} y ${b.id} (${a.roomId})`);
  });

  for (const sp of SPECS) if (!l.items.some((i) => i.id === sp.id)) fail(`[${l.planName}] falta ${sp.id}`);
  for (const id of allChallengeIds()) {
    const c = challengeById(l, id)!;
    if (!c.spots.length) fail(`[${l.planName}] ${id} sin lugar correcto`);
    for (const spot of c.spots) {
      const p = reach(spot);
      if (!p) fail(`[${l.planName}] no se llega a ${id} en ${spot.roomId}`);
      else if (scoreGuess(l, c, p, false, false).points !== 5000) fail(`${id}: el lugar correcto no da 5000`);
    }
  }
}

for (const pool of ['mixto', 'electrico', 'mecanico'] as const)
  for (let i = 0; i < 500; i++) {
    const r = pickRounds(pool, 5);
    if (new Set(r).size !== 5) fail(`${pool}: rondas repetidas o faltantes`);
  }

console.log(`${N} mapas de ${PLANS.length} plantas:`, Object.fromEntries(plans));
if (errors.size) {
  [...errors].sort((a, b) => b[1] - a[1]).forEach(([m, c]) => console.log(`✗ ${c}×  ${m}`));
  process.exitCode = 1;
} else console.log('✓ Todo cabe, nada se encima y a todo se llega caminando.');
