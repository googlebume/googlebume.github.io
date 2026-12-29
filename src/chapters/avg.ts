import { clamp, Fliers, mix, noise, smooth, type Grid, type RGB } from '../field/grid';
import { C } from '../field/palette';
import { stamp } from '../field/stamp';
import { phases } from './phases';
import { aim, type Chapter, type View } from '../field/types';

const tint = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** All sizes are in pins, from the centre of the model. A tower is a block with a sign on the roof and a lower terrace in front, where the requests stand */
const HALF = 12, FRONT = -17, STEP = -9, BACK = 13, PLATE = [36, 38] as const, LOW = 9;
const towers = [{ x: -20, y: -18, h: 66 }, { x: 21, y: -13, h: 98 }, { x: -4, y: 23, h: 138 }] as const;
const body = [C.raspberry, C.wine, C.lime] as const, sign = [C.white, C.white, C.wine] as const;
const bed = tint(C.blossom, C.rose, 0.1), plate = tint(C.blossom, C.white, 0.72), idle = tint(C.blossom, C.rose, 0.4), road = tint(C.blossom, C.rose, 0.55), tree = C.rose;
/** The way between the towers: from, to, and the turn */
const WAYS = [[[-8, -28], [9, -28]], [[27, 0], [27, 27], [9, 27]]] as const;

/** The renderer reads full rows of free pins, thus the count is one row and the rest stays below the bed */
const REQ = 12, fly = new Fliers(Fliers.COLS), step = (h: number): number => h * 0.56;
for (let n = REQ; n < fly.n; n++) fly.set(n, 0, 0, -200, 0.01, C.white);
let list = new Uint16Array(0), kind = new Uint8Array(0), level = new Float32Array(0), unit = 8, cx = 0, cy = 0;
function prepare(g: Grid, v: View): void {
  unit = g.pitch; const c0 = Math.round(v.art.x / unit + (g.cols - 1) / 2), r0 = Math.round((g.rows - 1) / 2); cx = (c0 - (g.cols - 1) / 2) * unit; cy = (r0 - (g.rows - 1) / 2) * unit;
  const signs = stamp(g, ({ ctx }) => {
    ctx.translate(cx, cy); ctx.scale(unit, unit); const box = (x: number, y: number, w: number, h: number, a = 1): void => { ctx.globalAlpha = a; ctx.fillRect(x - 0.5, y - 0.5, w, h); };
    const on = (t: number, f: () => void): void => { ctx.save(); ctx.translate(towers[t]!.x, towers[t]!.y + 2); f(); ctx.restore(); };
    // The form: two fields with a title, and a button
    on(0, () => { box(-9, 7, 9, 2); box(-9, 2, 19, 3); box(-9, -3, 19, 3); box(-9, -8, 10, 3); });
    // The contact card: a person and three lines
    on(1, () => { ctx.beginPath(); ctx.arc(-5, 4, 3.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(-5, -7.5, 5.6, 0, Math.PI); ctx.fill(); box(3, 5, 8, 3); box(3, 0, 8, 3); box(3, -7, 8, 3); });
    // The paper plane: two wings and the fold between them
    on(2, () => { const wing = (a: number, ...p: number[]): void => { ctx.globalAlpha = a; ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!); ctx.fill(); }; wing(1, 10.5, 9, -10.5, 1, -4, -2.4); wing(1, 10.5, 9, -0.6, -3.6, 5, -8.5); wing(0.5, 10.5, 9, -4, -2.4, -3.4, -9, -0.6, -3.6); });
  });
  const ids: number[] = [], kinds: number[] = [], levels: number[] = [];
  const add = (i: number, k: number, l: number): void => { ids.push(i); kinds.push(k); levels.push(l); };
  for (let i = 0; i < g.n; i++) {
    const x = (i % g.cols) - c0, y = Math.floor(i / g.cols) - r0; if (Math.abs(x) > PLATE[0] || Math.abs(y) > PLATE[1] || Math.abs(x) + Math.abs(y) > PLATE[0] + PLATE[1] - 3) continue;
    const t = towers.findIndex((q) => Math.abs(x - q.x) <= HALF && y - q.y >= FRONT + 2 && y - q.y <= BACK);
    if (t >= 0) { const roof = y - towers[t]!.y > STEP + 1, s = signs[i]!; add(i, t, roof ? (s > 0.75 ? 3 : s > 0.3 ? 2 : 1) : 0); continue; }
    // The number after the point is the place on the way, 0..1
    let way = -1, at = 0;
    WAYS.forEach((w, q) => { let done = 0; const all = w.slice(1).reduce((s, b, j) => s + Math.hypot(b[0] - w[j]![0], b[1] - w[j]![1]), 0);
      w.slice(1).forEach((b, j) => { const a = w[j]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]), f = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (len * len)); if (Math.max(Math.abs(a[0] + (b[0] - a[0]) * f - x), Math.abs(a[1] + (b[1] - a[1]) * f - y)) <= 2) { way = q; at = (done + len * f) / all; } done += len; }); });
    if (way >= 0) add(i, 3 + way, at);
    else add(i, TREES.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= 1) ? 6 : 5, TREES.some(([a, b]) => a === x && b === y) ? 12 : 0);
  }
  list = new Uint16Array(ids); kind = new Uint8Array(kinds); level = new Float32Array(levels);
}
/** Small trees show the scale of the model */
const TREES = [[-32, 3], [-26, 8], [-32, 13], [-23, 17], [-31, 23], [-24, 29], [32, -33], [24, -35], [33, 28], [27, 34], [17, 35]] as const;
/** The rise of each tower: the first one stands from the start */
const rise = (t: number, p: number): number => (t === 0 ? 1 : t === 1 ? smooth(0.1, 0.32, p) : smooth(0.52, 0.72, p));
/** The height of the terrace, where the requests stand */
const foot = (t: number, p: number): number => LOW + 7 + (step(towers[t]!.h) - 7) * rise(t, p);
const up = [1, 0, 0], reach = [0, 0];
const hop = (p: number, a: number, b: number, n: number): number => { const w = (Math.floor(n / 3) / 3) * 0.5; return smooth(a + (b - a) * w, a + (b - a) * (w + 0.5), p); };

export const avg: Chapter = {
  scene: {
    ground: C.blossom, prepare,
    paint(l, _g, p) {
      l.clear(bed); l.glow.fill(0.32); // Light between the pins: the bed stays pink and quiet
      for (let t = 0; t < 3; t++) up[t] = rise(t, p); reach[0] = smooth(0.14, 0.42, p) * 1.05; reach[1] = smooth(0.56, 0.84, p) * 1.05;
      for (let q = 0; q < list.length; q++) {
        const i = list[q]!, k = kind[q]!, e = level[q]!; l.glow[i] = 0;
        if (k < 3) {
          const u = up[k]!, h = towers[k]!.h; l.h[i] = LOW + 7 + ((e < 1 ? step(h) : h) - 7) * u + (e > 1 ? (e - 1) * 7 * (0.3 + 0.7 * u) : 0);
          l.color(i, idle); l.color(i, e > 1 ? (k === 2 && e < 3 ? C.raspberry : sign[k]!) : body[k]!, e > 1 ? 0.35 + 0.65 * u : u); if (k === 2) l.glow[i] = 0.3 * u;
        } else if (k < 5) { const on = e < reach[k - 3]!; l.h[i] = LOW + (on ? 12 : 4); l.color(i, on ? C.raspberry : road); }
        else { l.h[i] = k === 6 ? LOW + 20 + e : LOW; l.color(i, k === 6 ? tree : plate); }
      }
    },
    fly(p, k) {
      const size = unit * 2.3, s = towers[0], m = towers[1], f = towers[2], z0 = foot(0, p) + size * 2.3, z1 = foot(1, p) + size * 2.3, z2 = foot(2, p) + size * 2.3;
      for (let n = 0; n < REQ; n++) {
        const a = hop(p, 0.14, 0.44, n), b = hop(p, 0.56, 0.86, n), dx = (5 - Math.floor(n / 2) * 2) * 2, dy = STEP - 1.6 - (n % 2) * 3.4;
        const x = mix(mix(s.x, m.x, a), f.x, b), y = mix(mix(s.y, m.y, a), f.y, b), come = smooth(0.45 + noise(n) * 0.25, 0.8 + noise(n) * 0.2, k);
        const arc = Math.sin(a * Math.PI) * 95 + Math.sin(b * Math.PI) * 120 + (1 - come) * 420;
        fly.set(n, cx + (x + dx) * unit, cy + (y + dy) * unit, k < 0.4 ? -200 : mix(mix(z0, z1, a), z2, b) + arc, k < 0.4 ? 0.01 : size, tint(C.white, C.raspberry, b));
      }
      return fly;
    },
    pose(p, v) {
      const n = v.narrow, q = aim(v, mix(-0.68, -0.76, p), mix(0.28, 0.18, p), Math.min((v.art.w * (n ? 1.02 : 1)) / ((n ? 90 : 95) * unit), (v.art.h * (n ? 0.98 : 0.95)) / (72 * unit)));
      // The model stands in the middle of the bed, thus the soft edge of the bed never touches it
      q.x += cx - v.art.x + unit * 1.5; q.y += cy - v.art.y; return q;
    },
  },
  mount: (section, api) => phases(section, api, [0.26, 0.68]),
};
