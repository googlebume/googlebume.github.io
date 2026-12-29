import { clamp, Fliers, mix, noise, smooth, type Grid, type RGB } from '../field/grid';
import { C } from '../field/palette';
import { stamp } from '../field/stamp';
import { phases } from './phases';
import { aim, type Chapter, type View } from '../field/types';

/** One machine that becomes simpler with each number. The count of the free pins is real:
 *  201 queries go around the machine, then 2. Two equal wheels give two scores with 16 points between their hands, then the hands agree and one wheel is sufficient.
 *  25 blocks are the pause, 0.05 s each: 1.25 s, then 6 blocks: 0.3 s */
const QUERIES = 201, POINTS = 16, BLOCKS = 25, SHORT = 6, NEXT = [0.34, 0.67] as const, TAU = Math.PI * 2, UP = Math.PI / 2;
/** The angle between two points on a wheel. It is larger than on a real scale, thus each point is visible */
const POINT = (10.5 * Math.PI) / 180, APART = (POINTS / 2) * POINT;
const fly = new Fliers(Math.ceil((QUERIES + POINTS + BLOCKS) / Fliers.COLS) * Fliers.COLS), wait = Float32Array.from({ length: QUERIES }, (_, i) => noise(i + 800));
for (let i = 0; i < fly.n; i++) fly.set(i, 0, 0, -200, 0.01, C.wine);
const tint = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const BED = tint(C.wall, C.mist, 0.3), GROOVE = tint(C.mist, C.wall, 0.45), PALE = tint(C.rose, C.blossom, 0.6);

/** A gear. `x`, `y` and `r` are in px, `phase` puts a tooth of one gear into a gap of the other gear */
interface Gear { x: number; y: number; r: number; teeth: number; phase: number; ratio: number }
/** Numbers of the scene that change with the screen. `m` is the module: the height of a tooth above the wheel */
const s = { view: undefined as unknown as View, x: 0, y: 0, m: 1, tray: 14, rise: 1, small: 0.7 };
let gears: Gear[] = [], tray: Float32Array = new Float32Array(0), rail: Float32Array = new Float32Array(0);
/** The way of the queries: points with equal distances */
const WAY = 804, way = new Float32Array(WAY * 2);

/** A gear that `from` turns. It stands at the angle `at` */
const driven = (from: Gear, teeth: number, at: number): Gear => {
  const r = (from.r * teeth) / from.teeth, d = from.r + r;
  return { x: from.x + Math.cos(at) * d, y: from.y + Math.sin(at) * d, r, teeth, phase: at + Math.PI - (Math.PI - from.teeth * (at - from.phase)) / teeth, ratio: (-from.ratio * from.teeth) / teeth };
};
/** A closed belt around all gears */
function belt(gap: number): void {
  const dots: [number, number][] = gears.flatMap((g) => Array.from({ length: 180 }, (_, i): [number, number] => [g.x + Math.cos((i / 180) * TAU) * (g.r + gap), g.y + Math.sin((i / 180) * TAU) * (g.r + gap)])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]): [number, number][] => { const o: [number, number][] = []; for (const q of list) { while (o.length > 1) { const a = o[o.length - 2]!, b = o[o.length - 1]!; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break; o.pop(); } o.push(q); } o.pop(); return o; };
  const hull = [...half(dots), ...half([...dots].reverse())], long = hull.map((a, i) => { const b = hull[(i + 1) % hull.length]!; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), all = long.reduce((a, b) => a + b, 0);
  for (let i = 0, k = 0, done = 0; i < WAY; i++) { const at = (i / WAY) * all; while (done + long[k]! < at) done += long[k++]!; const a = hull[k]!, b = hull[(k + 1) % hull.length]!, t = (at - done) / long[k]!; way[i * 2] = mix(a[0], b[0], t); way[i * 2 + 1] = mix(a[1], b[1], t); }
}
function prepare(g: Grid, v: View): void {
  const n = v.narrow, w = v.art.w * (n ? 0.92 : 0.85), h = v.h * (n ? 0.4 : 0.7), teeth = n ? 12 : 16;
  // The title is above and the text is below: the machine stands between them
  s.view = { ...v, art: n ? { x: 0, y: -v.h * 0.105, w, h } : { x: v.w * 0.215, y: -v.h * 0.07, w, h } };
  const { x, y } = s.view.art, R = teeth / 2, side = Math.min(w, h * (n ? 1.1 : 1)), m = side / 2 / (R * (1 + Math.SQRT1_2) + 3.7), d = R * m * Math.SQRT1_2;
  Object.assign(s, { x, y, m, tray: n ? 10 : 14, rise: n ? 0.62 : 1, small: n ? 0.86 : 0.78 });
  const a: Gear = { x: x - d, y: y - d, r: R * m, teeth, phase: Math.PI / 4, ratio: 1 }, b = driven(a, teeth, Math.PI / 4), lean = (104 * Math.PI) / 180;
  gears = [a, b, driven(a, teeth / 2, lean), driven(b, teeth / 2, lean + Math.PI)]; belt(m * 2.2);
  tray = stamp(g, ({ ctx }) => { ctx.beginPath(); ctx.roundRect(x - side / 2, y - side / 2, side, side, m * 7); ctx.fill(); });
  rail = stamp(g, ({ ctx }) => { ctx.lineWidth = m * 1.5; ctx.beginPath(); for (let i = 0; i < WAY; i++) ctx.lineTo(way[i * 2]!, way[i * 2 + 1]!); ctx.closePath(); ctx.stroke(); });
}
/** How far the first wheel is turned. Its hand points up at zero. The machine is quick at the start and slow at the end */
const spin = (p: number): number => -APART * (1 - smooth(0.44, 0.58, p)) - 4.2 * (1 - clamp(p / 0.4)) ** 1.6 - 1.1 * smooth(0.68, 1, p);
/** The first wheel moves to the centre when it is alone, then it becomes small */
const first = (p: number): { x: number; y: number; k: number } => { const g = gears[0]!, t = smooth(0.66, 0.74, p); return { x: mix(g.x, s.x, t), y: mix(g.y, s.y, t), k: mix(1, s.small, smooth(0.88, 0.97, p)) }; };
const hide = (i: number): void => fly.set(i, 0, 0, -200, 0.01, C.wine);

export const numbers: Chapter = {
  scene: {
    ground: C.wall, prepare,
    paint(l, g, p) {
      l.clear(BED); const { m, rise } = s, turn = spin(p), one = first(p), equal = smooth(0.56, 0.6, p), calm = smooth(0.86, 0.96, p);
      for (let i = 0; i < g.n; i++) if (tray[i]! > 0.5) { const r = rail[i]! > 0.5; l.h[i] = s.tray - (r ? 8 : 0); l.color(i, r ? GROOVE : C.white); }
      for (let q = gears.length - 1; q >= 0; q--) {
        const gear = gears[q]!, main = q === 0, big = q < 2, gone = main ? 0 : q === 1 ? smooth(0.61, 0.68, p) : smooth(0.17, 0.27, p);
        const cx = main ? one.x : gear.x, cy = main ? one.y : gear.y, k = main ? one.k : 1, R = gear.r * k, M = m * k, far = R + M, a = turn * gear.ratio;
        const body = main ? tint(C.wine, C.lime, calm) : big ? C.raspberry : PALE, inner = main ? tint(C.wineDeep, C.pine, calm) : big ? C.wine : C.rose, high = (big ? 46 : 34) * rise * (main ? 1 - calm * 0.35 : 1);
        const hand = big ? tint(C.white, main ? tint(C.lime, C.white, calm) : C.lime, equal) : body;
        const edge = (list: number, limit: number): number => clamp(Math.floor((list / g.pitch) + (limit - 1) / 2), 0, limit - 1);
        for (let row = edge(cy - far, g.rows); row <= edge(cy + far + g.pitch, g.rows); row++) for (let c = edge(cx - far, g.cols); c <= edge(cx + far + g.pitch, g.cols); c++) {
          const i = row * g.cols + c, dx = g.x[i]! - cx, dy = g.y[i]! - cy, d = Math.hypot(dx, dy); if (d > far) continue;
          // An empty place stays where a gear was
          if (gone > 0.92) { if (d < R) { l.h[i] = s.tray - 8; l.color(i, GROOVE); } continue; }
          const at = Math.atan2(dy, dx) - a; if (d > R + M * clamp(Math.cos(gear.teeth * (at - gear.phase)) * 2 - 0.25, -1, 1)) continue;
          const f = d / R, u = at - UP, along = Math.cos(u) * d, side = Math.abs(Math.sin(u) * d); let z = high, col = body;
          if (big && along > 0 && side < R * 0.085 && f < 0.97) { z = high * 1.4; col = hand; }
          else if (f < 0.25) { z = high * 1.25; }
          else if (f < 0.68 && Math.min(side, Math.abs(along)) > R * 0.1) { z = high * 0.35; col = inner; }
          l.h[i] = s.tray + z * (1 - gone); l.color(i, col);
        }
      }
    },
    fly(p, k) {
      const { m, rise } = s, up = smooth(0.35, 0.9, k), one = first(p), turn = spin(p), step = WAY / QUERIES, run = (1 - (1 - clamp(p / 0.4)) ** 1.6) * WAY * 0.4, deck = s.tray + 46 * rise * (1 - smooth(0.86, 0.96, p) * 0.35);
      for (let i = 0; i < QUERIES; i++) {
        // The two queries that stay are on opposite sides of the belt
        const kept = i === 0 || i === 100, t = kept ? 0 : clamp((p - 0.1 - wait[i]! * 0.07) / 0.08); if (up <= 0 || t >= 1) { hide(i); continue; }
        const at = (((i * step + run) % WAY) + WAY) % WAY, a = Math.floor(at) * 2, b = (a + 2) % (WAY * 2), f = at % 1, X = mix(way[a]!, way[b]!, f), Y = mix(way[a + 1]!, way[b + 1]!, f), d = Math.hypot(X - s.x, Y - s.y), ox = (X - s.x) / d, oy = (Y - s.y) / d;
        if (kept) {
          // Then they become a part of the wheel
          const grow = smooth(0.13, 0.25, p), j = smooth(0.32, 0.4, p), angle = UP + turn + (i ? 1 : -1) * (TAU / 3), r = gears[0]!.r * one.k * 0.85, size = m * mix(1.05, mix(2.6, 2.1 * one.k, j), grow);
          fly.set(i, mix(X, one.x + Math.cos(angle) * r, j), mix(Y, one.y + Math.sin(angle) * r, j), mix(-30, mix(s.tray, deck, j) + size * 1.1, up) + Math.sin(j * Math.PI) * m * 5, size, tint(C.wine, p > 0.86 ? tint(C.lime, C.pine, smooth(0.86, 0.96, p)) : C.lime, grow)); continue;
        }
        const row = (i % 2 ? 0.42 : -0.42) * m, out = t * m * (6 + noise(i + 400) * 8);
        fly.set(i, X + ox * (row + out), Y + oy * (row + out), mix(-30, s.tray + m * 0.9, up) + Math.sin(t * Math.PI) * m * 4 - t * t * m * 5, m * 0.95, i % 2 ? C.wine : C.raspberry);
      }
      // The points between "up" and the hand, 8 on each wheel. A hand that moves takes them away
      const open = Math.abs(turn), show = smooth(0.35, 0.41, p);
      for (let j = 0; j < POINTS; j++) {
        const id = QUERIES + j, wheel = gears[j % 2]!, no = Math.floor(j / 2) + 0.5, left = clamp((open - no * POINT) / POINT + 0.5); if (show <= 0 || p > 0.6 || left <= 0) { hide(id); continue; }
        const a = UP - wheel.ratio * no * POINT, size = m * 1.12 * left * show; fly.set(id, wheel.x + Math.cos(a) * wheel.r * 0.84, wheel.y + Math.sin(a) * wheel.r * 0.84, deck + size * mix(-1, 1.3, show), size, C.blossom);
      }
      // The pause: blocks in a ring. They go one after the other, the last ones stay
      const rest = mix(BLOCKS, SHORT - 1, smooth(0.77, 0.88, p)), ring = (gears[0]!.r + m * 3.4) * one.k, late = smooth(0.86, 0.96, p);
      for (let j = 0; j < BLOCKS; j++) {
        const id = QUERIES + POINTS + j, come = smooth(0, 1, (p - 0.7 - (j / BLOCKS) * 0.04) / 0.03), t = j < SHORT ? 0 : clamp((j + 1 - rest) / 2); if (come <= 0 || t >= 1) { hide(id); continue; }
        const a = UP - (j / BLOCKS) * TAU, r = ring + t * m * 5, size = m * 1.9 * one.k; fly.set(id, s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, mix(-30, s.tray + size * 1.1, come) + Math.sin(t * Math.PI) * m * 4 - t * t * m * 6, size, j < SHORT ? tint(C.raspberry, C.wine, late) : C.raspberry);
      }
      return fly;
    },
    pose(p, v) {
      const a = smooth(NEXT[0] - 0.03, NEXT[0] + 0.07, p), b = smooth(NEXT[1] - 0.03, NEXT[1] + 0.07, p), n = v.narrow;
      return aim(s.view, mix(mix(-0.7, -0.5, a), -0.66, b), mix(mix(n ? 0.1 : 0.22, n ? 0.04 : 0.08, a), n ? -0.06 : -0.14, b), n ? 0.98 : 1);
    },
  },
  mount: (section, api) => phases(section, api, NEXT),
};
