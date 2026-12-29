import { clamp, mix, smooth, type Grid, type RGB } from '../field/grid';
import { C } from '../field/palette';
import { stamp, type Pen } from '../field/stamp';
import { phases } from './phases';
import { aim, type Chapter, type View } from '../field/types';

const blend = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const BED = blend(C.pine, C.mint, 0.07), SCREEN = C.pineDeep, DIM = blend(C.pineDeep, C.mint, 0.3);
/** The example score, 0 to 100 as in the product. The voice: how loud each bar of the wave is */
const SCORE = 84, VOICE = [0.38, 0.7, 0.5, 1, 0.62, 0.9, 0.44, 0.78, 0.34];
/** A large phone. During the call: the picture of the customer, the wave of the voice, the buttons. After the call: the score */
const enum Call { None, Disc, Person, Wave, Side, End, Handset }
const enum End { None, Ring, Digits, Ok, Check }
let body = new Uint8Array(0), call = new Uint8Array(0), end = new Uint8Array(0), bar = new Uint8Array(0), off = new Float32Array(0), turn = new Float32Array(0), sound = new Uint8Array(0);
let tall = 1; const loud = new Float32Array(VOICE.length);

function prepare(g: Grid, v: View): void {
  body = new Uint8Array(g.n); call = new Uint8Array(g.n); end = new Uint8Array(g.n); bar = new Uint8Array(g.n); off = new Float32Array(g.n); turn = new Float32Array(g.n); sound = new Uint8Array(g.n);
  const n = v.narrow, H = v.art.h * (n ? 1 : 0.94), W = H * 0.53, x = v.art.x, y = v.art.y; tall = clamp(H / 680, 0.6, 1.2);
  const disc = ({ ctx }: Pen, cx: number, cy: number, r: number): void => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); };
  const put = (to: Uint8Array, code: number, draw: (pen: Pen) => void): void => { const m = stamp(g, draw); for (let i = 0; i < g.n; i++) if (m[i]! > 0.5) to[i] = code; };
  const slab = (code: number, inset: number): void => put(body, code, ({ ctx }) => { ctx.beginPath(); ctx.roundRect(x - W / 2 + inset, y - H / 2 + inset, W - inset * 2, H - inset * 2, W * 0.15 - inset * 0.5); ctx.fill(); });
  slab(1, 0); slab(2, Math.max(g.pitch * 2, W * 0.055));
  const face = y + H * 0.25, low = y - H * 0.32, r = W * 0.23, key = W * 0.15;
  put(call, Call.Disc, (p) => disc(p, x, face, r));
  put(call, Call.Person, (p) => { disc(p, x, face + r * 0.26, r * 0.36); const { ctx } = p; ctx.beginPath(); ctx.ellipse(x, face - r * 0.72, r * 0.62, r * 0.56, 0, 0, Math.PI); ctx.fill(); });
  put(call, Call.Side, (p) => { disc(p, x - W * 0.31, low, key * 0.62); disc(p, x + W * 0.31, low, key * 0.62); });
  put(call, Call.End, (p) => disc(p, x, low, key));
  put(call, Call.Handset, ({ ctx }) => { ctx.lineCap = 'butt'; ctx.lineWidth = key * 0.36; ctx.beginPath(); ctx.arc(x, low - key * 0.5, key * 0.66, 0.5, Math.PI - 0.5); ctx.stroke(); for (const s of [-1, 1]) ctx.fillRect(x + s * key * 0.56 - key * 0.2, low - key * 0.4, key * 0.4, key * 0.42); });
  const mid = y + H * 0.1, R = W * 0.35;
  // A small screen has few pins: there the number is larger, and a straight bar replaces the ring
  const line = y - H * 0.1;
  put(end, End.Ring, ({ ctx }) => { if (n) { ctx.fillRect(x - W * 0.37, line - W * 0.07, W * 0.74, W * 0.14); return; } ctx.lineWidth = W * 0.085; ctx.beginPath(); ctx.arc(x, mid, R * 1.04, 0, 7); ctx.stroke(); });
  put(end, End.Digits, (p) => p.text(String(SCORE), x, n ? y + H * 0.17 : mid - W * 0.01, W * (n ? 0.66 : 0.43), n ? 700 : 750));
  put(end, End.Ok, (p) => disc(p, x, low, key * 1.15));
  put(end, End.Check, ({ ctx }) => { ctx.lineWidth = key * 0.36; ctx.beginPath(); ctx.moveTo(x - key * 0.55, low + key * 0.02); ctx.lineTo(x - key * 0.14, low - key * 0.4); ctx.lineTo(x + key * 0.58, low + key * 0.42); ctx.stroke(); });
  // Whole pins for the bars of the wave, thus their edges are straight
  const step = Math.max(2, Math.floor((W * 0.78) / g.pitch / VOICE.length)), wide = step * VOICE.length - 1, c0 = Math.round(x / g.pitch + (g.cols - 1) / 2 - (wide - 1) / 2), wy = y - H * 0.055;
  const near = W * 0.66, gap = W * (n ? 0.15 : 0.165);
  for (let i = 0; i < g.n; i++) {
    const c = (i % g.cols) - c0, dx = g.x[i]! - x, dy = g.y[i]! - y;
    if (c >= 0 && c < wide && c % step < Math.max(1, step - 1)) { const d = Math.abs(g.y[i]! - wy) / (H * 0.1); if (d < 1) { call[i] = Call.Wave; bar[i] = Math.floor(c / step); off[i] = d; } }
    turn[i] = n ? clamp(dx / (W * 0.74) + 0.5) : ((Math.atan2(dx, g.y[i]! - mid) / (Math.PI * 2)) + 1) % 1;
    // Three waves of sound on each side of the phone
    if (!body[i]) { const d = Math.hypot(dx, dy) - near, k = Math.floor(d / gap); if (k >= 0 && k < 3 && d - k * gap < W * 0.075 && Math.abs(Math.atan2(dy, Math.abs(dx))) < 0.62) sound[i] = k + 1; }
  }
}
export const perekonai: Chapter = {
  scene: {
    ground: C.pine, prepare,
    paint(l, g, p) {
      l.clear(BED);
      // First the customer speaks (raspberry), then the salesperson (lime), then the call ends and the score comes
      const reply = smooth(0.25, 0.36, p), done = smooth(0.58, 0.68, p), fill = smooth(0.64, 0.84, p) * (SCORE / 100), pause = 1 - 0.75 * Math.sin(reply * Math.PI), voice = reply < 0.5 ? C.raspberry : C.lime;
      for (let j = 0; j < VOICE.length; j++) loud[j] = VOICE[reply < 0.5 ? j : (j * 4 + 3) % VOICE.length]! * (0.75 + 0.25 * Math.sin(p * 70 + j * 2.1)) * pause;
      const frame = 58 * tall, glass = 44 * tall;
      for (let i = 0; i < g.n; i++) {
        const b = body[i]!;
        if (!b) {
          const s = sound[i]!; if (!s || done >= 1) continue;
          const a = pause * (1 - done) * (0.62 + 0.38 * Math.sin(p * 60 - s * 1.7)); l.h[i] = (56 - s * 9) * a * tall; l.color(i, voice, clamp(a * 1.5) * (1 - s * 0.1)); continue;
        }
        if (b === 1) { l.h[i] = frame; l.color(i, C.white); continue; }
        l.h[i] = glass; l.color(i, SCREEN);
        if (done < 0.5) {
          const q = call[i]!, up = (1 - done * 2) * tall;
          if (q === Call.Disc) { l.h[i]! += 12 * up; l.color(i, reply < 0.5 ? C.raspberry : DIM); }
          else if (q === Call.Person) { l.h[i]! += 30 * up; l.color(i, C.white); }
          else if (q === Call.Wave) { if (off[i]! < Math.max(0.14, loud[bar[i]!]!)) { l.h[i]! += mix(10, 40, loud[bar[i]!]!) * up; l.color(i, reply < 0.5 ? C.white : C.lime); } }
          else if (q === Call.Side) { l.h[i]! += 10 * up; l.color(i, DIM); }
          else if (q === Call.End) { l.h[i]! += 18 * up; l.color(i, C.raspberry); }
          else if (q === Call.Handset) { l.h[i]! += 32 * up; l.color(i, C.white); }
        } else {
          const q = end[i]!, up = (done * 2 - 1) * tall;
          if (q === End.Ring) { const on = turn[i]! < fill; l.h[i]! += (on ? 36 : 8) * up; l.color(i, on ? C.lime : DIM); }
          else if (q === End.Digits) { l.h[i]! += 20 * up; l.color(i, C.white); }
          else if (q === End.Ok) { l.h[i]! += 16 * up; l.color(i, C.lime); }
          else if (q === End.Check) { l.h[i]! += 34 * up; l.color(i, C.pineDeep); }
        }
      }
    },
    pose(p, v) {
      const a = smooth(0.15, 0.42, p), e = smooth(0.54, 0.82, p), n = v.narrow;
      return aim(v, mix(mix(-0.5, -0.56, a), -0.46, e), mix(mix(n ? 0.1 : 0.2, n ? -0.08 : -0.16, a), n ? 0.08 : 0.14, e), mix(1, 1.05, e));
    },
  },
  mount: (s, api) => phases(s, api, [0.3, 0.63]),
};
