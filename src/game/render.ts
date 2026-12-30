import { PX_PER_M } from '../data/map';
import { roomAt, type Layout } from '../data/layout';
import type { EquipKind, Equipment } from '../data/equipment';
import type { Engine } from './engine';
import { PLAYER_R } from './engine';
import { bestSpot, closestPointOnRect } from './scoring';

export const COLORS = {
  bg: '#04070d',
  grid: 'rgba(56,189,248,0.045)',
  grid2: 'rgba(56,189,248,0.09)',
  wallFill: '#10294a',
  wallEdge: '#5aa9f5',
  fence: '#4ade80',
  elec: '#fbbf24',
  mech: '#2dd4bf',
  ctrl: '#a78bfa',
  rack: '#64748b',
  label: '#93c5fd',
  ok: '#22c55e',
  bad: '#f43f5e',
};

export function itemColor(it: Equipment) {
  if (it.kind === 'rack') return COLORS.rack;
  if (it.category === 'mecanico') return COLORS.mech;
  if (it.category === 'control') return COLORS.ctrl;
  return COLORS.elec;
}

function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill = false) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) ctx.fill();
  ctx.stroke();
}

/** Dispositivos de techo o muro: se dibujan como un símbolo con su letra. */
const DEVICE_MARK: Partial<Record<EquipKind, [letter: string, color: string]>> = {
  smoke: ['H', '#fb7185'],
  heat: ['T', '#fb923c'],
  leak: ['F', '#38bdf8'],
  h2: ['H2', '#facc15'],
};

// ─── Equipos en vista superior ───────────────────────────────
export function drawItem(ctx: CanvasRenderingContext2D, it: Equipment, t: number, mini = false) {
  const col = itemColor(it);
  let { x, y, w, h } = it;
  ctx.save();
  if (h > w && it.kind !== 'rack' && it.kind !== 'inrow' && it.kind !== 'rpp') {
    // Equipo contra un muro lateral: mismo dibujo, girado 90°
    ctx.translate(x + w, y);
    ctx.rotate(Math.PI / 2);
    [x, y, w, h] = [0, 0, h, w];
  }
  ctx.lineWidth = mini ? 1 : 1.4;
  ctx.strokeStyle = col;
  ctx.fillStyle = rgba(col, 0.1);

  switch (it.kind) {
    case 'rack': {
      ctx.fillStyle = '#111a28';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#3b4a60';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      if (!mini) {
        ctx.strokeStyle = 'rgba(56,189,248,0.6)';
        const fy = it.front === 'top' ? y + 2.5 : y + h - 2.5;
        line(ctx, x + 3, fy, x + w - 3, fy);
        ctx.strokeStyle = 'rgba(244,63,94,0.35)';
        const by = it.front === 'top' ? y + h - 2.5 : y + 2.5;
        line(ctx, x + 3, by, x + w - 3, by);
      }
      break;
    }
    case 'containment': {
      ctx.fillStyle = rgba(col, 0.07);
      ctx.fillRect(x, y, w, h);
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      line(ctx, x, y + 8, x, y + h - 8);
      line(ctx, x + w, y + 8, x + w, y + h - 8);
      if (!mini) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(col, 0.5);
        for (let ax = x + 40; ax < x + w - 20; ax += 80) {
          line(ctx, ax - 6, y + h / 2 - 5, ax, y + h / 2);
          line(ctx, ax - 6, y + h / 2 + 5, ax, y + h / 2);
        }
      }
      break;
    }
    case 'busway': {
      ctx.fillStyle = rgba(col, 0.35);
      ctx.fillRect(x, y + h / 2 - 3, w, 6);
      ctx.strokeRect(x, y + h / 2 - 3, w, 6);
      for (let bx = x + 30; bx < x + w - 10; bx += 60) {
        ctx.fillStyle = '#0b1220';
        ctx.fillRect(bx - 6, y, 12, h);
        ctx.strokeRect(bx - 6, y, 12, h);
      }
      break;
    }
    case 'tower': {
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      const cx = x + w / 2;
      const cy = y + h / 2;
      const r = Math.min(w, h) / 2 - 10;
      circle(ctx, cx, cy, r);
      if (!mini) {
        circle(ctx, cx, cy, 6);
        const a0 = t * 4;
        for (let i = 0; i < 5; i++) {
          const a = a0 + (i * Math.PI * 2) / 5;
          line(ctx, cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
        }
      }
      break;
    }
    case 'generator': {
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (!mini) {
        for (let gx = x + w - 26; gx < x + w - 3; gx += 4) line(ctx, gx, y + 6, gx, y + h - 6);
        ctx.strokeRect(x + 8, y + 8, w - 44, h - 16);
        circle(ctx, x + 22, y + h / 2, 6);
      }
      break;
    }
    case 'transformer': {
      ctx.fillRect(x + 12, y + 8, w - 24, h - 16);
      ctx.strokeRect(x + 12, y + 8, w - 24, h - 16);
      if (!mini) {
        for (let fy = y + 14; fy < y + h - 10; fy += 6) {
          line(ctx, x + 2, fy, x + 12, fy);
          line(ctx, x + w - 12, fy, x + w - 2, fy);
        }
        for (let i = 0; i < 3; i++) circle(ctx, x + w / 2 - 18 + i * 18, y + 20, 3);
      }
      break;
    }
    case 'fuel_tank': {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, h / 2);
      ctx.fill();
      ctx.stroke();
      if (!mini) {
        ctx.setLineDash([3, 3]);
        line(ctx, x + h / 2, y + h / 2, x + w - h / 2, y + h / 2);
        ctx.setLineDash([]);
        circle(ctx, x + w / 2, y + 8, 3);
      }
      break;
    }
    case 'battery': {
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (!mini) {
        ctx.lineWidth = 0.8;
        for (let by = y + 4; by + 10 <= y + h - 2; by += 13)
          for (let bx = x + 4; bx + 12 <= x + w - 2; bx += 15) ctx.strokeRect(bx, by, 12, 10);
      }
      break;
    }
    case 'chiller': {
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (!mini) {
        ctx.beginPath();
        ctx.roundRect(x + 8, y + 8, w - 60, 20, 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(x + 8, y + h - 28, w - 60, 20, 10);
        ctx.stroke();
        ctx.strokeRect(x + w - 44, y + 14, 34, h - 28);
        circle(ctx, x + w - 27, y + h / 2, 9);
      }
      break;
    }
    case 'pump': {
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (!mini) {
        for (let i = 0; i < 2; i++) {
          const px = x + 10 + i * (w / 2);
          ctx.strokeRect(px, y + h / 2 - 8, 22, 16);
          circle(ctx, px + 31, y + h / 2, 9);
        }
      }
      break;
    }
    case 'crah': {
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (!mini) {
        const n = Math.max(2, Math.floor(Math.max(w, h) / 36));
        for (let i = 0; i < n; i++) {
          const along = (i + 0.5) / n;
          const cx = w >= h ? x + w * along : x + w / 2;
          const cy = w >= h ? y + h / 2 : y + h * along;
          circle(ctx, cx, cy, Math.min(w, h) / 2 - 6);
        }
      }
      break;
    }
    case 'inrow': {
      ctx.fillStyle = rgba(col, 0.28);
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      if (!mini) for (let ly = y + 7; ly < y + h - 4; ly += 6) line(ctx, x + 5, ly, x + w - 5, ly);
      break;
    }
    case 'suppression': {
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      const r = Math.min(h / 2 - 5, 11);
      for (let cx = x + r + 6; cx + r <= x + w - 4; cx += r * 2 + 6) {
        ctx.fillStyle = rgba(COLORS.bad, 0.3);
        circle(ctx, cx, y + h / 2, r, true);
      }
      break;
    }
    case 'console': {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();
      ctx.stroke();
      if (!mini) {
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = rgba(col, 0.5);
          ctx.fillRect(x + (w * (i + 0.5)) / 4 - 11, y + 6, 22, 5);
        }
        for (const k of [0.25, 0.75]) circle(ctx, x + w * k, y + h - 10, 5); // sillas
      }
      break;
    }
    case 'water_tank': {
      const r = Math.min(w, h) / 2;
      circle(ctx, x + r, y + r, r, true);
      if (!mini) {
        ctx.strokeStyle = rgba(col, 0.4);
        circle(ctx, x + r, y + r, r - 8);
      }
      break;
    }
    case 'elevator': {
      ctx.strokeStyle = '#94a3b8';
      ctx.fillStyle = 'rgba(148,163,184,0.12)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (!mini) {
        ctx.lineWidth = 0.8;
        line(ctx, x, y, x + w, y + h);
        line(ctx, x + w, y, x, y + h);
      }
      break;
    }
    case 'smoke':
    case 'heat':
    case 'leak':
    case 'h2': {
      const [letter, c] = DEVICE_MARK[it.kind]!;
      ctx.strokeStyle = c;
      ctx.fillStyle = '#0b1220';
      circle(ctx, x + w / 2, y + h / 2, w / 2, true);
      if (!mini) {
        ctx.fillStyle = c;
        ctx.font = '700 9px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(letter, x + w / 2, y + h / 2 + 0.5);
      }
      break;
    }
    case 'temp': {
      // Sensores al frente de los racks (pasillo frío)
      ctx.fillStyle = '#38bdf8';
      if (mini) break;
      for (let sx = x + 15; sx < x + w; sx += 60) {
        ctx.beginPath();
        ctx.arc(sx, y + h / 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'camera': {
      ctx.fillStyle = '#0b1220';
      circle(ctx, x + w / 2, y + h / 2, w / 2, true);
      if (!mini) {
        ctx.fillStyle = col;
        ctx.fillRect(x + 4, y + 6, 7, 6);
        ctx.beginPath();
        ctx.moveTo(x + 11, y + 9);
        ctx.lineTo(x + 15, y + 6);
        ctx.lineTo(x + 15, y + 12);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'reader': {
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(x + 1, y, w - 2, h);
      ctx.strokeRect(x + 1, y, w - 2, h);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x + w / 2 - 1.5, y + h / 2 - 1.5, 3, 3);
      break;
    }
    case 'vesda':
    case 'facp': {
      const c = '#fb7185';
      ctx.strokeStyle = c;
      ctx.fillStyle = '#1a0d16';
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (!mini) {
        ctx.fillStyle = c;
        ctx.font = `700 ${it.kind === 'vesda' ? 8 : 10}px ui-monospace, Consolas, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.acronym, x + w / 2, y + h / 2 + 0.5);
      }
      break;
    }
    default: {
      // Gabinetes eléctricos: switchgear, TGBT, ATS, UPS, bypass, PDU, STS, RPP
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (!mini) {
        ctx.lineWidth = 0.8;
        if (w >= h) {
          const n = Math.max(1, Math.round(w / 22));
          for (let i = 1; i < n; i++) line(ctx, x + (w * i) / n, y + 2, x + (w * i) / n, y + h - 2);
          ctx.fillStyle = '#22c55e';
          for (let i = 0; i < n; i++) ctx.fillRect(x + (w * (i + 0.5)) / n - 1.5, y + h - 6, 3, 3);
        } else {
          const n = Math.max(1, Math.round(h / 22));
          for (let i = 1; i < n; i++) line(ctx, x + 2, y + (h * i) / n, x + w - 2, y + (h * i) / n);
          ctx.fillStyle = '#22c55e';
          for (let i = 0; i < n; i++) ctx.fillRect(x + w - 6, y + (h * (i + 0.5)) / n - 1.5, 3, 3);
        }
      }
    }
  }

  if (!mini && it.kind !== 'rack' && it.kind !== 'busway' && it.kind !== 'containment' && it.kind !== 'vesda' && it.kind !== 'facp' && w >= 34 && h >= 22) {
    ctx.font = '600 9px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = it.acronym.length > 7 ? it.acronym.split(' ')[0] : it.acronym;
    const tw = ctx.measureText(label).width + 6;
    ctx.fillStyle = 'rgba(6,11,20,0.8)';
    ctx.fillRect(x + w / 2 - tw / 2, y + h / 2 - 6, tw, 12);
    ctx.fillStyle = col;
    ctx.fillText(label, x + w / 2, y + h / 2);
  }
  ctx.restore();
}

// ─── Escena principal ────────────────────────────────────────
function drawGrid(ctx: CanvasRenderingContext2D, { world: WORLD }: Layout) {
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= WORLD.w; gx += 20) {
    ctx.strokeStyle = gx % 100 === 0 ? COLORS.grid2 : COLORS.grid;
    line(ctx, gx, 0, gx, WORLD.h);
  }
  for (let gy = 0; gy <= WORLD.h; gy += 20) {
    ctx.strokeStyle = gy % 100 === 0 ? COLORS.grid2 : COLORS.grid;
    line(ctx, 0, gy, WORLD.w, gy);
  }
}

function drawRooms(ctx: CanvasRenderingContext2D, layout: Layout) {
  for (const room of layout.rooms) {
    for (const r of room.rects) {
      ctx.fillStyle = room.tint;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (room.exterior) {
        ctx.fillStyle = 'rgba(148,163,184,0.10)';
        for (let dy = r.y + 8; dy < r.y + r.h; dy += 16)
          for (let dx = r.x + 8 + ((dy / 16) % 2) * 8; dx < r.x + r.w; dx += 16) ctx.fillRect(dx, dy, 1.5, 1.5);
      }
    }
  }
}

function drawWalls(ctx: CanvasRenderingContext2D, layout: Layout) {
  for (const r of layout.walls) {
    if (r.kind === 'fence') {
      ctx.strokeStyle = rgba(COLORS.fence, 0.55);
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 5]);
      const horiz = r.w > r.h;
      if (horiz) line(ctx, r.x + 5, r.y + r.h / 2, r.x + r.w - 5, r.y + r.h / 2);
      else line(ctx, r.x + r.w / 2, r.y + 5, r.x + r.w / 2, r.y + r.h - 5);
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = COLORS.wallFill;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = COLORS.wallEdge;
      ctx.lineWidth = 1;
      ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    }
  }
  for (const d of layout.doors) {
    const horiz = d.y1 === d.y2;
    if (d.kind === 'entrance') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      const top = d.y1 < layout.world.h / 2; // la entrada puede quedar arriba o abajo
      line(ctx, d.x1, d.y1 + (top ? 3 : -3), d.x2, d.y2 + (top ? 3 : -3));
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 9px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = top ? 'top' : 'bottom';
      ctx.fillText(top ? '▼ ENTRADA' : '▲ ENTRADA', (d.x1 + d.x2) / 2, d.y1 + (top ? 10 : -8));
      continue;
    }
    ctx.strokeStyle = d.kind === 'fence' ? rgba(COLORS.fence, 0.8) : 'rgba(125,211,252,0.85)';
    ctx.lineWidth = 2;
    if (horiz) {
      line(ctx, d.x1, d.y1 - 6, d.x1, d.y1 + 6);
      line(ctx, d.x2, d.y1 - 6, d.x2, d.y1 + 6);
    } else {
      line(ctx, d.x1 - 6, d.y1, d.x1 + 6, d.y1);
      line(ctx, d.x1 - 6, d.y2, d.x1 + 6, d.y2);
    }
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    line(ctx, d.x1, d.y1, d.x2, d.y2);
    ctx.setLineDash([]);
  }
}

function drawLabels(ctx: CanvasRenderingContext2D, layout: Layout) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 12px ui-monospace, Consolas, monospace';
  for (const room of layout.rooms) {
    room.label.forEach((ln, i) => {
      ctx.fillStyle = 'rgba(4,7,13,0.75)';
      const wTxt = ctx.measureText(ln).width;
      const ly = room.labelAt.y + i * 16;
      ctx.fillRect(room.labelAt.x - wTxt / 2 - 4, ly - 8, wTxt + 8, 16);
      ctx.fillStyle = COLORS.label;
      ctx.fillText(ln, room.labelAt.x, ly);
    });
  }
}

function drawAvatar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  color: string,
  time: number,
  moving: boolean,
  self: boolean,
) {
  const bob = moving ? Math.sin(time * 18) * 0.8 : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  if (self) {
    ctx.fillStyle = rgba(color, 0.15);
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_R + 8 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(PLAYER_R + 7, 0);
  ctx.lineTo(PLAYER_R + 1, -4);
  ctx.lineTo(PLAYER_R + 1, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = self ? '#f8fafc' : rgba(color, 0.35);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = self ? '#facc15' : color;
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function nameTag(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string) {
  ctx.font = '700 10px ui-monospace, Consolas, monospace';
  const w = ctx.measureText(text).width + 8;
  ctx.fillStyle = 'rgba(4,7,13,0.85)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 7, w, 14, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawPlayer(ctx: CanvasRenderingContext2D, e: Engine) {
  const p = e.player;
  drawAvatar(ctx, p.x, p.y, p.angle, e.selfColor, e.time, p.moving, true);
  if (e.phase === 'locked') {
    const r = 14 + Math.sin(e.time * 4) * 2;
    ctx.strokeStyle = e.selfColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    circle(ctx, p.x, p.y, r);
    ctx.setLineDash([]);
    nameTag(ctx, p.x, p.y - 26, '📍 UBICADO', e.selfColor);
  } else if (e.selfName) {
    nameTag(ctx, p.x, p.y - 20, e.selfName, e.selfColor);
  }
}

function drawOthers(ctx: CanvasRenderingContext2D, e: Engine) {
  for (const o of e.others) {
    const moving = Math.hypot(o.tx - o.x, o.ty - o.y) > 1;
    drawAvatar(ctx, o.x, o.y, o.a, o.color, e.time, moving, false);
    nameTag(ctx, o.x, o.y - 20, o.name, o.color);
  }
}

function drawReveal(ctx: CanvasRenderingContext2D, e: Engine) {
  const target = e.revealed;
  if (!target) return;
  const t = e.time - e.revealAt;
  const prog = Math.min(1, t / 0.9);

  // Todos los lugares correctos; resalta más el que contó para alguien
  const pulse = 4 + Math.sin(e.time * 5) * 3;
  const chosen = new Set(e.guesses.map((g) => bestSpot(e.layout, target.spots, g)));
  for (const it of target.spots) {
    ctx.strokeStyle = COLORS.ok;
    ctx.lineWidth = chosen.has(it) ? 3 : 1.8;
    const p = chosen.has(it) ? pulse : 3;
    ctx.strokeRect(it.x - p, it.y - p, it.w + p * 2, it.h + p * 2);
    ctx.fillStyle = 'rgba(34,197,94,0.18)';
    ctx.fillRect(it.x, it.y, it.w, it.h);
  }

  const multi = e.guesses.length > 1 || e.guesses.some((g) => g.label);
  for (const g of e.guesses) {
    const c = closestPointOnRect(g, bestSpot(e.layout, target.spots, g));
    const ex = g.x + (c.x - g.x) * prog;
    const ey = g.y + (c.y - g.y) * prog;
    ctx.strokeStyle = multi ? g.color : '#f8fafc';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -e.time * 20;
    line(ctx, g.x, g.y, ex, ey);
    ctx.setLineDash([]);

    ctx.strokeStyle = g.color;
    ctx.lineWidth = 3;
    line(ctx, g.x - 8, g.y - 8, g.x + 8, g.y + 8);
    line(ctx, g.x + 8, g.y - 8, g.x - 8, g.y + 8);
    ctx.lineWidth = 1.5;
    circle(ctx, g.x, g.y, 13);
    if (g.label && prog >= 1) nameTag(ctx, g.x, g.y - 24, g.label, g.color);
  }

  // Distancia (solo en partida individual)
  const g = e.guesses[0];
  if (!multi && g && prog >= 1) {
    const c = closestPointOnRect(g, bestSpot(e.layout, target.spots, g));
    const d = Math.hypot(c.x - g.x, c.y - g.y) / PX_PER_M;
    const txt = d < 0.05 ? '¡En el blanco!' : `${d.toFixed(1)} m`;
    const mx = (g.x + c.x) / 2;
    const my = (g.y + c.y) / 2 - 14;
    ctx.font = '700 14px ui-monospace, Consolas, monospace';
    const w = ctx.measureText(txt).width + 14;
    ctx.fillStyle = 'rgba(4,7,13,0.9)';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx - w / 2, my - 11, w, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, mx, my);
  }
}

export function renderScene(ctx: CanvasRenderingContext2D, e: Engine, cw: number, ch: number) {
  const cam = e.camera;
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, cw, ch);

  ctx.save();
  ctx.translate(cw / 2, ch / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);

  drawGrid(ctx, e.layout);
  drawRooms(ctx, e.layout);
  for (const it of e.visibleItems()) drawItem(ctx, it, e.time);
  drawWalls(ctx, e.layout);
  if (e.showLabels) drawLabels(ctx, e.layout);

  // Ruta y marcador de clic
  if (e.path.length && e.phase !== 'reveal') {
    ctx.strokeStyle = 'rgba(34,197,94,0.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.moveTo(e.player.x, e.player.y);
    for (const p of e.path) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (e.marker && e.time - e.marker.t < 0.6) {
    const k = (e.time - e.marker.t) / 0.6;
    ctx.strokeStyle = `rgba(34,197,94,${1 - k})`;
    ctx.lineWidth = 2;
    circle(ctx, e.marker.x, e.marker.y, 4 + k * 16);
  }

  // Hover
  const hov = e.hover;
  if (hov) {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hov.x - 3, hov.y - 3, hov.w + 6, hov.h + 6);
  }

  if (e.phase === 'reveal') drawReveal(ctx, e);
  else {
    drawOthers(ctx, e);
    drawPlayer(ctx, e);
  }

  ctx.restore();

  // Tooltip (espacio de pantalla)
  if (hov) {
    const s = e.worldToScreen(hov.x + hov.w / 2, hov.y);
    const txt = `${hov.name}  ·  ${hov.acronym}`;
    ctx.font = '600 12px ui-monospace, Consolas, monospace';
    const w = ctx.measureText(txt).width + 16;
    const x = Math.max(4, Math.min(cw - w - 4, s.x - w / 2));
    const y = Math.max(4, s.y - 34);
    ctx.fillStyle = 'rgba(4,7,13,0.92)';
    ctx.strokeStyle = itemColor(hov);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f1f5f9';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, x + 8, y + 12);
  }
}

// ─── Minimapa ────────────────────────────────────────────────
export function minimapTransform(w: number, h: number, { world: WORLD }: Layout) {
  const s = Math.min(w / WORLD.w, h / WORLD.h);
  const ox = (w - WORLD.w * s) / 2;
  const oy = (h - WORLD.h * s) / 2;
  return { s, ox, oy };
}

export function drawMinimap(ctx: CanvasRenderingContext2D, e: Engine, w: number, h: number) {
  const { s, ox, oy } = minimapTransform(w, h, e.layout);
  ctx.fillStyle = 'rgba(4,7,13,0.92)';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);

  const here = e.showLabels ? roomAt(e.layout, e.player.x, e.player.y) : null;
  for (const room of e.layout.rooms) {
    for (const r of room.rects) {
      ctx.fillStyle = room === here && e.phase !== 'reveal' ? 'rgba(34,197,94,0.18)' : room.tint.replace(/[\d.]+\)$/, '0.12)');
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
  }
  for (const it of e.visibleItems()) {
    ctx.fillStyle = it.kind === 'rack' ? '#334155' : rgba(itemColor(it), 0.75);
    ctx.fillRect(it.x, it.y, it.w, it.h);
  }
  for (const r of e.layout.walls) {
    ctx.fillStyle = r.kind === 'fence' ? rgba(COLORS.fence, 0.5) : '#5aa9f5';
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }

  if (e.showLabels) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(191,219,254,0.85)';
    const size = Math.round(8 / s);
    for (const room of e.layout.rooms) {
      if (room.type === 'corr') continue;
      const r = room.rects[0];
      ctx.save();
      ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
      // Sala angosta: texto vertical, un poco más chico si hace falta
      const vertical = r.h > r.w * 1.3;
      if (vertical) ctx.rotate(-Math.PI / 2);
      ctx.font = `700 ${size}px ui-monospace, Consolas, monospace`;
      const fit = Math.min(1, (vertical ? r.h : r.w) / (ctx.measureText(room.short).width + 10));
      ctx.scale(fit, fit);
      if (fit > 0.75) ctx.fillText(room.short, 0, 0); // las salas chicas van sin nombre
      ctx.restore();
    }
  }

  if (e.phase === 'reveal') {
    const target = e.revealed;
    if (target) {
      ctx.strokeStyle = COLORS.ok;
      ctx.lineWidth = 3 / s;
      for (const it of target.spots) ctx.strokeRect(it.x - 6, it.y - 6, it.w + 12, it.h + 12);
      for (const g of e.guesses) {
        ctx.strokeStyle = g.color;
        ctx.lineWidth = 1 / s;
        ctx.setLineDash([6 / s, 4 / s]);
        const c = closestPointOnRect(g, bestSpot(e.layout, target.spots, g));
        line(ctx, g.x, g.y, c.x, c.y);
        ctx.setLineDash([]);
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(g.x, g.y, 4 / s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    for (const o of e.others) {
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.arc(o.x, o.y, 3.5 / s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rectángulo de vista
    const c = e.camera;
    const vw = e.view.w / c.scale;
    const vh = e.view.h / c.scale;
    ctx.strokeStyle = 'rgba(248,250,252,0.5)';
    ctx.lineWidth = 1 / s;
    ctx.strokeRect(c.x - vw / 2, c.y - vh / 2, vw, vh);
    // Jugador
    ctx.fillStyle = e.selfColor;
    ctx.beginPath();
    ctx.arc(e.player.x, e.player.y, 4.5 / s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5 / s;
    ctx.stroke();
  }
  ctx.restore();
}
