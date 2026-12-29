import { clamp, Fliers, mix, smooth, type Grid, type RGB } from '../field/grid';
import { C } from '../field/palette';
import { stamp, type Pen } from '../field/stamp';
import { phases } from './phases';
import { aim, type Chapter, type View } from '../field/types';

const blend = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const BED = blend(C.sky, C.blue, 0.1);
/** The texture of the free pins has full rows of 40, thus 32 of them are not used. Messages: the first 16 pass, then the signal goes and 32 wait. A block has 4 rows and 2 layers, 8 messages in each column */
const N = 48, PASSED = 16, ROWS = 4, COLUMN = 8, SPACE = 0.055, fly = new Fliers(80);
for (let i = N; i < fly.n; i++) fly.set(i, 0, 0, -200, 0.01, C.raspberry);
/** The gap in the route, 0..1 of its length */
const GAP = [0.4, 0.6] as const;
/** The airplane on its first place: height and colour of each pin. The route: the place along it, -1 is outside, and the dots of its middle line */
let body = new Float32Array(0), paint_ = new Uint8Array(0), along = new Float32Array(0), dot = new Uint8Array(0);
let size = 0, way = { x: 0, y: 0, w: 0 }, trip = 0;
const TINTS = [C.white, C.blue, C.navy, C.raspberry] as const;

function prepare(g: Grid, v: View): void {
  const { x, y, w, h } = v.art, q = g.pitch, n = v.narrow, L = w * (n ? 0.76 : 0.72), tall = clamp(w / 690, 0.62, 1.15), band = Math.max(5, Math.round((w * 0.15) / q));
  size = w * (n ? 0.034 : 0.031); trip = w * 0.2; way = { x: x - w * (n ? 0.48 : 0.5), y: y - h * (n ? 0.42 : 0.35), w: w * (n ? 0.9 : 0.86) };
  body = new Float32Array(g.n); paint_ = new Uint8Array(g.n); along = new Float32Array(g.n).fill(-1); dot = new Uint8Array(g.n);
  // The airplane flies to the right. One unit is its length, zero is its middle
  const px = x - trip / 2, py = y + h * (n ? 0.16 : 0.13);
  const part = (draw: (c: Pen['ctx']) => void): Float32Array => stamp(g, ({ ctx }) => { ctx.translate(px, py); ctx.scale(L, L); draw(ctx); });
  const both = (c: Pen['ctx'], pts: readonly (readonly [number, number])[]): void => { for (const s of [1, -1]) { c.beginPath(); for (const [a, b] of pts) c.lineTo(a, b * s); c.closePath(); c.fill(); } };
  const wings = part((c) => { both(c, [[0.17, 0.03], [-0.1, 0.48], [-0.19, 0.48], [-0.09, 0.03]]); both(c, [[-0.33, 0.02], [-0.44, 0.19], [-0.5, 0.19], [-0.45, 0.02]]); });
  const engines = part((c) => { for (const s of [1, -1]) { c.beginPath(); c.roundRect(0.02, s * 0.185 - 0.033, 0.15, 0.066, 0.03); c.fill(); } });
  const hull = part((c) => { c.beginPath(); c.moveTo(0.36, 0.065); c.quadraticCurveTo(0.5, 0.05, 0.5, 0); c.quadraticCurveTo(0.5, -0.05, 0.36, -0.065); c.lineTo(-0.3, -0.065); c.lineTo(-0.5, -0.018); c.lineTo(-0.5, 0.018); c.lineTo(-0.3, 0.065); c.fill(); });
  const mid = Math.round(way.y / q + (g.rows - 1) / 2), axis = Math.round(py / q + (g.rows - 1) / 2);
  for (let i = 0; i < g.n; i++) {
    const a = (g.x[i]! - px) / L, b = (g.y[i]! - py) / L, row = Math.floor(i / g.cols);
    if (wings[i]! > 0.5) { body[i] = (30 + Math.abs(b) * 30) * tall; paint_[i] = 1; }
    if (engines[i]! > 0.5) { body[i] = 48 * tall; paint_[i] = 2; }
    if (hull[i]! > 0.5) { // Round from side to side, and lower to the nose
      body[i] = (46 + 38 * Math.sqrt(Math.max(0, 1 - (b / 0.07) ** 2))) * (1 - 0.42 * clamp((a - 0.34) / 0.16) ** 2) * tall; paint_[i] = a > 0.37 && a < 0.43 ? 2 : 0; }
    if (Math.abs(row - axis) < 1 && a > -0.5 && a < -0.27) { body[i] = mix(88, 134, clamp((-0.27 - a) / 0.14)) * tall; paint_[i] = 3; }
    const s = (g.x[i]! - way.x) / way.w; if (s >= 0 && s <= 1 && Math.abs(row - mid) <= band >> 1) { along[i] = s; dot[i] = row === mid && (i % g.cols) % 4 < 2 ? 1 : 0; }
  }
}
export const birdmember: Chapter = {
  scene: {
    ground: C.sky, prepare,
    paint(l, g, p) {
      l.clear(BED);
      const open = smooth(0.15, 0.24, p) * (1 - smooth(0.56, 0.66, p)), half = ((GAP[1] - GAP[0]) / 2) * open, centre = (GAP[0] + GAP[1]) / 2;
      const move = Math.round((trip * (0.25 * smooth(0, 0.4, p) + 0.75 * smooth(0.6, 0.88, p))) / g.pitch);
      for (let i = 0; i < g.n; i++) {
        const s = along[i]!;
        // Without a signal the route falls below the bed
        if (s >= 0) { if (Math.abs(s - centre) < half) { l.h[i] = -g.pitch * 2; l.color(i, C.navy); } else { l.h[i] = 14; l.color(i, dot[i] ? C.navy : C.white); } }
        const from = i - move, z = from >= 0 ? body[from]! : 0; if (z > 0) { l.h[i] = z; l.color(i, TINTS[paint_[from]!]!); }
      }
    },
    fly(p, k) {
      const run = 0.68 + (Math.min(p, 0.42) / 0.42) * 0.88, one = size / way.w, seen = smooth(0.5, 1, k);
      for (let n = 0; n < N; n++) {
        const row = n % ROWS, layer = 1 - (Math.floor(n / ROWS) % 2), late = n >= PASSED, q = Math.floor(n / COLUMN), end = 0.955 - q * one, stop = late ? GAP[0] - 0.03 - (q - PASSED / COLUMN) * one : end;
        // Two lines on the way, four rows in the block
        const free = run - (n >> 1) * SPACE, near = smooth(stop - 0.05, stop, free), go = late ? smooth(0.62 + (q - 2) * 0.03, 0.78 + (q - 2) * 0.03, p) : 0;
        const s = mix(Math.min(free, stop), end, go), y = mix((n % 2 ? 1 : -1) * size * 0.9, (row - 1.5) * size, near), up = 14 + size * mix(1.1, 1 + layer * 1.25, near) + Math.sin(go * Math.PI) * size * 3;
        const born = smooth(0, 0.04, free) * seen; if (born <= 0) fly.set(n, 0, 0, -200, 0.01, C.raspberry); else fly.set(n, way.x + s * way.w, way.y + y, mix(-10, up, born), size * 0.97 * born, C.raspberry);
      }
      return fly;
    },
    pose(p, v) {
      const n = v.narrow, a = smooth(0.1, 0.4, p), e = smooth(0.56, 0.88, p);
      return aim(v, mix(mix(-0.55, -0.7, a), -0.66, e), mix(mix(n ? 0.1 : 0.2, n ? 0.06 : 0.12, a), n ? 0.12 : 0.2, e), n ? 0.97 : mix(1, 0.94, e));
    },
  },
  mount: (s, api) => phases(s, api, [0.2, 0.62]),
};
