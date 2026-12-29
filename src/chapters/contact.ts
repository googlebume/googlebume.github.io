import { mix, type Grid, type RGB } from '../field/grid';
import { C } from '../field/palette';
import { stamp } from '../field/stamp';
import { aim, type Chapter, type View } from '../field/types';

/** An envelope: "write to me". The footer has almost no scroll of its own, thus the scene has one state and does not use `p` */
const tint = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const BED = tint(C.lime, C.pine, 0.1), SHADE = tint(C.white, C.wall, 0.45);
let height = new Float32Array(0), tone = new Uint8Array(0), art: View;
const tones: readonly RGB[] = [BED, C.white, SHADE, C.wine, C.raspberry];

function prepare(g: Grid, v: View): void {
  const n = v.narrow, w = n ? v.w * 0.84 : v.w * 0.385, h = w * 0.66, u = n ? 0.62 : 1;
  art = { ...v, art: { x: n ? 0 : v.w * 0.232, y: n ? v.h * 0.25 : 0, w, h } };
  const { x, y } = art.art, L = x - w / 2, R = x + w / 2, B = y - h / 2, T = y + h / 2, tip = y - h * 0.06, line = g.pitch * 2.3, r = h * (n ? 0.29 : 0.28);
  const body = stamp(g, ({ ctx }) => { ctx.beginPath(); ctx.roundRect(L, B, w, h, w * 0.035); ctx.fill(); });
  const flap = stamp(g, ({ ctx }) => { ctx.beginPath(); ctx.moveTo(L + line, T); ctx.lineTo(x, tip); ctx.lineTo(R - line, T); ctx.fill(); });
  const edge = stamp(g, ({ ctx }) => { ctx.lineWidth = line; ctx.beginPath(); ctx.moveTo(L + line, T - line / 2); ctx.lineTo(x, tip); ctx.lineTo(R - line, T - line / 2); ctx.stroke(); });
  const folds = stamp(g, ({ ctx }) => { ctx.lineWidth = g.pitch * 1.5; ctx.beginPath(); ctx.moveTo(L, B); ctx.lineTo(x, y); ctx.lineTo(R, B); ctx.stroke(); });
  const seal = stamp(g, ({ ctx }) => { ctx.beginPath(); ctx.arc(x, tip, r, 0, 7); ctx.fill(); });
  // The sign needs about 14 pins. A seal that is too small stays plain
  const sign = stamp(g, ({ text }) => { if (r / g.pitch > 7) text('@', x, tip, r * (n ? 1.6 : 1.68), n ? 600 : 560); });
  height = new Float32Array(g.n); tone = new Uint8Array(g.n);
  for (let i = 0; i < g.n; i++) {
    const put = (z: number, t: number): void => { height[i] = z * u; tone[i] = t; };
    if (body[i]! > 0.5) put(44, 1);
    if (body[i]! > 0.5 && folds[i]! > 0.4) put(30, 2);
    if (flap[i]! > 0.5) put(66, 1);
    if (edge[i]! > 0.45 && body[i]! > 0.5) put(88, 3);
    if (seal[i]! > 0.5) put(116, 4);
    if (sign[i]! > 0.42) put(126, 1);
  }
}
export const contact: Chapter = {
  scene: {
    ground: C.lime, prepare,
    paint(l, g) { l.clear(BED); for (let i = 0; i < g.n; i++) if (tone[i]) { l.h[i] = height[i]!; l.color(i, tones[tone[i]!]!); } },
    pose: (_p, v) => aim(art, v.narrow ? -0.55 : -0.62, v.narrow ? 0.08 : 0.16, 1),
  },
};
