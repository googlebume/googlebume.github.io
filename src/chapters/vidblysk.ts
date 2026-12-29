import { mix, smooth, type Grid, type Layer, type RGB } from '../field/grid';
import { C } from '../field/palette';
import { phases } from './phases';
import { aim, type Chapter, type View } from '../field/types';

const tint = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const bed = tint(C.sky, C.blue, 0.06), desk = tint(C.sky, C.blue, 0.3), frame = tint(C.blue, C.navy, 0.55), soft = tint(C.sky, C.blue, 0.72), pale = tint(C.sky, C.white, 0.5);
/** All sizes are in pins, from the lower left corner of the screen: 78 to 64 with the frame */
const W = 78, H = 64, EDGE = 2, BAR = 5, DESK = 14;

interface Look { body: RGB; head: RGB; ink: RGB; dot: RGB; kind: 'text' | 'chart' | 'photo' }
const looks: readonly Look[] = [
  { body: C.white, head: C.blue, ink: tint(C.sky, C.blue, 0.45), dot: C.white, kind: 'text' },
  { body: C.blue, head: C.white, ink: C.navy, dot: C.navy, kind: 'photo' },
  { body: C.lime, head: C.white, ink: C.navy, dot: C.navy, kind: 'chart' },
  { body: soft, head: C.sky, ink: C.white, dot: C.navy, kind: 'text' },
  { body: pale, head: frame, ink: soft, dot: C.white, kind: 'text' },
];
/** Left, bottom, right, top and height of each window in the three states. A window without size waits on the line where it opens */
const states: readonly (readonly (readonly [number, number, number, number, number])[])[] = [
  [[8, 13, 70, 53, 54], [73, 35, 73, 53, 20], [73, 13, 73, 32, 20], [5, 12, 38, 12, 20], [73, 13, 73, 35, 20]],
  [[5, 13, 41, 53, 50], [44, 35, 73, 53, 62], [44, 13, 73, 32, 40], [5, 12, 38, 12, 20], [73, 13, 73, 32, 20]],
  [[5, 31, 38, 53, 50], [41, 38, 73, 53, 36], [41, 13, 58, 35, 74], [5, 13, 38, 28, 34], [61, 13, 73, 35, 50]],
];
let c0 = 0, r0 = 0, cx = 0, cy = 0, unit = 8;
function prepare(g: Grid, v: View): void {
  unit = g.pitch; c0 = Math.round(v.art.x / unit + (g.cols - 1) / 2 - (W - 1) / 2); r0 = Math.round((g.rows - H) / 2);
  cx = (c0 + (W - 1) / 2 - (g.cols - 1) / 2) * unit; cy = (r0 + (H - 1) / 2 - (g.rows - 1) / 2) * unit;
}
function box(l: Layer, g: Grid, x0: number, y0: number, x1: number, y1: number, h: number, c: RGB): void {
  for (let y = Math.max(0, r0 + y0); y < Math.min(g.rows, r0 + y1); y++) for (let x = Math.max(0, c0 + x0); x < Math.min(g.cols, c0 + x1); x++) { const i = y * g.cols + x; l.h[i] = h; l.color(i, c); }
}
const LINES = [0.9, 0.62, 0.78, 0.45, 0.84, 0.56, 0.7, 0.4], BARS = [0.4, 0.65, 0.5, 0.95, 0.75];
function windowAt(l: Layer, g: Grid, k: Look, x0: number, y0: number, x1: number, y1: number, h: number): void {
  const w = x1 - x0, t = y1 - y0; if (w < 3 || t < 3) return;
  box(l, g, x0, y0, x1, y1, h, k.body); box(l, g, x0, Math.max(y0, y1 - 4), x1, y1, h + 7, k.head);
  // Round corners
  for (let q = 0; q < 4; q++) { const x = q % 2 ? x1 - 1 : x0, y = q > 1 ? y1 - 1 : y0; box(l, g, x, y, x + 1, y + 1, DESK, desk); }
  if (w < 10 || t < 9) return;
  for (let d = 0; d < 3; d++) box(l, g, x0 + 2 + d * 3, y1 - 3, x0 + 4 + d * 3, y1 - 1, h + 13, k.dot);
  const a = x0 + 2, b = x1 - 2, top = y1 - 6, low = y0 + 2;
  if (k.kind === 'chart') { const n = Math.max(1, Math.floor((b - a + 1) / 3)); for (let q = 0; q < n; q++) box(l, g, a + q * 3, low, a + q * 3 + 2, low + Math.max(2, Math.round((top - low) * BARS[q % 5]!)), h + 14, k.ink); return; }
  if (k.kind === 'photo') {
    // A picture: two hills and the sun
    for (let x = a; x < b; x++) { const u = (x - a) / (b - a), hill = Math.max(1 - Math.abs(u - 0.34) * 2.7, 0.66 - Math.abs(u - 0.74) * 2.2, 0.12); box(l, g, x, low, x + 1, low + Math.round((top - low) * hill * 0.85), h + 12, k.ink); }
    if (top - low > 5) box(l, g, b - 5, top - 3, b - 2, top, h + 12, C.white); return;
  }
  for (let q = 0, y = top; y - 2 >= low; q++, y -= 4) box(l, g, a, y - 2, a + Math.max(2, Math.round((b - a) * LINES[q % 8]!)), y, h + 9, k.ink);
}
export const vidblysk: Chapter = {
  scene: {
    ground: C.sky, prepare,
    paint(l, g, p) {
      l.clear(bed); box(l, g, 0, 0, W, H, 34, frame); box(l, g, EDGE, EDGE, W - EDGE, H - EDGE, DESK, desk);
      // The top bar: workspaces, clock, indicators
      const y = H - EDGE - BAR, n = Math.round(p * 2); box(l, g, EDGE, y, W - EDGE, H - EDGE, 30, C.navy);
      for (let q = 0; q < 3; q++) box(l, g, 5 + q * 4, y + 1, 8 + q * 4, y + 4, 40, q === n ? C.lime : soft);
      box(l, g, 32, y + 1, 46, y + 4, 40, C.white); for (let q = 0; q < 3; q++) box(l, g, W - 8 - q * 4, y + 1, W - 5 - q * 4, y + 4, 40, C.sky);
      // The dock
      box(l, g, 22, 4, 56, 10, 26, frame); for (let q = 0; q < 6; q++) box(l, g, 24 + q * 5 + (q > 2 ? 1 : 0), 5, 27 + q * 5 + (q > 2 ? 1 : 0), 9, 38, q === 2 ? C.lime : q % 2 ? C.white : C.sky);
      const a = smooth(0.12, 0.4, p), b = smooth(0.54, 0.84, p), from = states[b > 0 ? 1 : 0]!, to = states[b > 0 ? 2 : 1]!, t = b > 0 ? b : a;
      for (let q = 0; q < looks.length; q++) { const s = from[q]!, e = to[q]!; windowAt(l, g, looks[q]!, Math.round(mix(s[0], e[0], t)), Math.round(mix(s[1], e[1], t)), Math.round(mix(s[2], e[2], t)), Math.round(mix(s[3], e[3], t)), mix(s[4], e[4], t)); }
    },
    pose(p, v) {
      const n = v.narrow, q = aim(v, mix(-0.5, -0.66, p), mix(0.1, n ? 0.16 : 0.22, p), (v.art.w * (n ? 1 : 1.02)) / (mix(n ? 85 : 93, n ? 88 : 97, p) * unit));
      // The screen stands in the middle of the bed, thus the soft edge of the bed never touches it
      q.x += cx - v.art.x + unit * 1.5; q.y += cy - v.art.y; return q;
    },
  },
  mount: (section, api) => phases(section, api, [0.24, 0.68]),
};
