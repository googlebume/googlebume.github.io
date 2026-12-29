import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp, Fliers, mix, noise, smooth, type Grid, type RGB } from '../field/grid';
import { C } from '../field/palette';
import { stamp, type Pen } from '../field/stamp';
import { phases } from './phases';
import { aim, type Chapter, type View } from '../field/types';

/** 1,000 people stand around a phone. The same five days pass two times: by hand the phone reaches 68 of them, with Marichka all.
 *  By hand 1,000 calls take 73 working days, the middle of 3 to 4 months */
const PEOPLE = 1000, DAYS = 5, BY_HAND = Math.floor((PEOPLE * DAYS) / 73);
/** The scroll: people wait, five days by hand, back to the first day, five days with Marichka, then the chat */
const HAND = [0.11, 0.31] as const, BACK = [0.38, 0.42] as const, FAST = [0.43, 0.63] as const, CHAT = [0.72, 1] as const;
/** Each person is two free pins: the body and the head */
const fly = new Fliers(PEOPLE * 2), place = new Float32Array(PEOPLE * 2);
const enum Part { None, Stand, Phone, Word }
/** The chat: two questions of a customer, two answers of Marichka. The first answer comes from the website, the second one from the CRM */
const enum Chat { None, Ask, AskInk, Reply, ReplyInk, ReplyCard, Tile, TileBar, TileInk }
interface Trip { from: [number, number]; to: [number, number] }
const ASK = [0.12, 0.56], SEND = [0.22, 0.66], REPLY = [0.38, 0.82], PACKS = 16;
let chat = new Uint8Array(0), turn = new Uint8Array(0), trips: Trip[] = [], pack = 0, details = 0;
let part = new Uint8Array(0), digits: Float32Array[] = [], size = 0, tall = 1;

/** Small signs, one character for one pin: a font is not clear at this size */
const SIGN: Record<string, string> = {
  Д: '.###. .#.#. .#.#. .#.#. .#.#. ##### #...#', Е: '#### #... #... ###. #... #... ####', Н: '#..# #..# #..# #### #..# #..# #..#', Ь: '#... #... #... ###. #..# #..# ###.',
  D: '####. #...# #...# #...# #...# #...# ####.', A: '.###. #...# #...# ##### #...# #...# #...#', Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
  C: '.###. #...# #.... #.... #.... #...# .###.', R: '####. #...# #...# ####. #.#.. #..#. #...#', M: '#...# ##.## #.#.# #.#.# #...# #...# #...#',
  '?': '.###. #...# ....# ..##. ..#.. ..... ..#..', '¿': '.#####. ##...## ##...## ....##. ...##.. ...##.. ....... ...##.. ...##..',
};
function sign(g: Grid, text: string, x: number, y: number, mark: (i: number) => void): void {
  const all = [...text].map((q) => SIGN[q]!.split(' ')), wide = all.reduce((n, q) => n + q[0]!.length + 1, -1), high = all[0]!.length;
  let c = Math.round(x / g.pitch + (g.cols - 1) / 2 - (wide - 1) / 2); const top = Math.round(y / g.pitch + (g.rows - 1) / 2 + (high - 1) / 2);
  for (const q of all) { q.forEach((line, b) => [...line].forEach((dot, a) => { const i = (top - b) * g.cols + c + a; if (dot === '#' && i >= 0 && i < g.n) mark(i); })); c += q[0]!.length + 1; }
}
function prepareChat(g: Grid, v: View): void {
  const { y, w, h } = v.art, n = v.narrow, x = v.art.x - (n ? 0 : w * 0.03), W = w * (n ? 0.9 : 0.76), L = x - W / 2, R = x + W / 2, T = y + h * (n ? 0.5 : 0.47), row = h * 0.145, gap = h * 0.03, base = y - h * 0.47, tile = h * (n ? 0.22 : 0.24), side = W * 0.47;
  chat = new Uint8Array(g.n); turn = new Uint8Array(g.n); trips = []; pack = g.pitch * 1.7;
  const put = (code: Chat, q: number, draw: (pen: Pen) => void): void => { const m = stamp(g, draw); for (let i = 0; i < g.n; i++) if (m[i]! > 0.5) { chat[i] = code; turn[i] = q; } };
  const box = ({ ctx }: Pen, a: number, b: number, wide: number, high: number, r: number): void => { ctx.beginPath(); ctx.roundRect(a, b, wide, high, r); ctx.fill(); };
  for (const q of [0, 1]) {
    const askY = T - row - q * 2 * (row + gap), sayY = askY - row - gap, askW = row * (n ? 1.7 : 1.5), sayW = W * 0.64, sx = R - sayW, line = row * 0.17;
    // The tail shows who speaks: the customer is on the left, Marichka is on the right
    put(Chat.Ask, q, (p) => { box(p, L, askY, askW, row, row * 0.3); const { ctx } = p; ctx.beginPath(); ctx.moveTo(L, askY + row * 0.5); ctx.lineTo(L - row * 0.22, askY - row * 0.12); ctx.lineTo(L + row * 0.6, askY); ctx.fill(); });
    sign(g, row / g.pitch > 11 ? '¿' : '?', L + askW / 2, askY + row * 0.5, (i) => { chat[i] = Chat.AskInk; turn[i] = q; });
    put(Chat.Reply, q, (p) => { box(p, sx, sayY, sayW, row, row * 0.3); const { ctx } = p; ctx.beginPath(); ctx.moveTo(R, sayY + row * 0.5); ctx.lineTo(R + row * 0.22, sayY - row * 0.12); ctx.lineTo(R - row * 0.6, sayY); ctx.fill(); });
    put(Chat.ReplyCard, q, (p) => box(p, sx + row * 0.25, sayY + row * 0.2, row * 0.66, row * 0.6, 0));
    put(Chat.ReplyInk, q, (p) => { box(p, sx + row * 1.15, sayY + row * 0.56, sayW - row * 1.6, line, 0); box(p, sx + row * 1.15, sayY + row * 0.24, (sayW - row * 1.6) * (q ? 0.45 : 0.7), line, 0); });
    const tx = q ? R - side : L; trips.push({ from: [tx + side / 2, base + tile * 0.5], to: [sx + sayW * 0.4, sayY + row * 0.5] });
    put(Chat.Tile, q, (p) => box(p, tx, base, side, tile, row * 0.16));
    // The website is a browser window with products. The CRM is a table with its name
    if (!q) {
      put(Chat.TileBar, q, (p) => box(p, tx, base + tile * 0.76, side, tile * 0.24, 0));
      put(Chat.Tile, q, ({ ctx }) => { for (const d of [0, 1, 2]) { ctx.beginPath(); ctx.arc(tx + side * (0.09 + d * 0.1), base + tile * 0.88, Math.max(g.pitch * 0.55, tile * 0.045), 0, 7); ctx.fill(); } });
      put(Chat.TileInk, q, (p) => { for (const c of [0, 1, 2]) { const cw = side * 0.23, cx = tx + side * (0.09 + c * 0.295); box(p, cx, base + tile * 0.29, cw, tile * 0.36, 0); box(p, cx, base + tile * 0.1, cw, tile * 0.1, 0); } });
    } else {
      put(Chat.TileInk, q, (p) => box(p, tx + side * 0.1, base + tile * 0.1, side * 0.8, tile * 0.1, 0));
      sign(g, 'CRM', tx + side / 2, base + tile * 0.61, (i) => { chat[i] = Chat.TileInk; turn[i] = q; });
    }
  }
}
function prepare(g: Grid, v: View): void {
  prepareChat(g, v);
  const { x, y, w, h } = v.art, n = v.narrow, A = w * (n ? 0.5 : 0.49), B = h * (n ? 0.5 : 0.52), hole = n ? 0.52 : 0.53, a = A * hole, b = B * hole;
  tall = clamp(h / 720, 0.55, 1.2); part = new Uint8Array(g.n);
  const put = (code: Part, draw: (pen: Pen) => void): void => { const m = stamp(g, draw); for (let i = 0; i < g.n; i++) if (m[i]! > 0.5) part[i] = code; };
  put(Part.Stand, ({ ctx }) => { ctx.beginPath(); ctx.ellipse(x, y, a * 0.93, b * 0.93, 0, 0, 7); ctx.fill(); });
  // The handset lies above the number of the day. A small screen has few pins: there the word goes away
  const r = Math.min(a, b) * 0.6, top = y + b * (n ? 0.5 : 0.52), low = y - b * (n ? 0.36 : 0.32), font = b * (n ? 1.02 : 0.8);
  put(Part.Phone, ({ ctx }) => {
    ctx.lineCap = 'butt'; ctx.lineWidth = r * 0.38; ctx.beginPath(); ctx.arc(x, top - r * 1.02, r * 1.16, 0.66, Math.PI - 0.66); ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(x + s * r * 0.86 - r * 0.29, top - r * 0.62, r * 0.58, r * 0.62, r * 0.1); ctx.fill(); }
  });
  if (!n) sign(g, v.text.lang === 'uk' ? 'ДЕНЬ' : 'DAY', x - a * 0.3, low, (i) => { part[i] = Part.Word; });
  digits = Array.from({ length: DAYS }, (_, d) => stamp(g, (p) => p.text(String(d + 1), n ? x : x + a * 0.6, low, font, 800)));
  // Sunflower order: equal space for each person, and the first ones are the nearest to the phone
  size = Math.sqrt((Math.PI * A * B * (1 - hole * hole)) / PEOPLE) * 0.9;
  for (let i = 0; i < PEOPLE; i++) {
    const q = Math.sqrt(mix(hole * hole, 1, (i + 0.5) / PEOPLE)), t = i * 2.399963;
    place[i * 2] = x + Math.cos(t) * q * A + (noise(i) - 0.5) * size * 0.62; place[i * 2 + 1] = y + Math.sin(t) * q * B + (noise(i + 3000) - 0.5) * size * 0.62;
  }
}
const part01 = (p: number, [a, b]: readonly [number, number]): number => clamp((p - a) / (b - a));
const tint = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** How many people the phone reached */
const reached = (p: number): { hand: number; fast: number } => ({ hand: part01(p, HAND) * BY_HAND * (1 - part01(p, BACK)), fast: part01(p, FAST) * (PEOPLE + 70) });

/** The clock of the chat, 0 to 1. On a wide screen the second question comes beside the text with the details */
const clock = (p: number, v: View): number => { const t = part01(p, CHAT); return v.narrow || v.calm ? t : t * 0.5 + details * 0.5; };
const LOOK: Record<Chat, readonly [height: number, color: RGB]> = {
  [Chat.None]: [0, C.violetBed], [Chat.Ask]: [30, C.white], [Chat.AskInk]: [42, C.magenta], [Chat.Reply]: [36, C.lime], [Chat.ReplyInk]: [46, C.violet], [Chat.ReplyCard]: [52, C.white],
  [Chat.Tile]: [26, C.white], [Chat.TileBar]: [34, C.magenta], [Chat.TileInk]: [36, C.violet],
};

export const marichka: Chapter = {
  scene: {
    ground: C.violet, prepare: (g, v) => prepare(g, v),
    paint(l, g, p, v) {
      l.clear(C.violetBed);
      const c = clock(p, v), crowd = 1 - smooth(0.02, 0.09, c);
      const again = p >= (BACK[0] + BACK[1]) / 2, t = part01(p, again ? FAST : HAND), day = digits[Math.min(DAYS - 1, Math.floor(t * DAYS))]!, on = again ? C.lime : C.white;
      const ring = t > 0 && t < 1 ? Math.sin(p * 330) * 5 * tall : 0;
      if (crowd > 0) for (let i = 0; i < g.n; i++) {
        const q = part[i]!; if (!q) continue;
        let h = 16 * tall, look: RGB = C.violetDeep;
        if (q === Part.Phone) { h = 52 * tall + ring; look = on; }
        else if (q === Part.Word) { h = 34 * tall; look = C.lilac; }
        else if (day[i]! > 0.5) { h = 46 * tall; look = on; }
        l.h[i] = h * crowd; l.color(i, look, crowd);
      }
      if (crowd < 1) for (let i = 0; i < g.n; i++) {
        const q = chat[i]! as Chat; if (!q) continue;
        const n = turn[i]!, ask = q <= Chat.AskInk, reply = !ask && q <= Chat.ReplyCard, start = ask ? ASK[n]! : REPLY[n]!, up = reply || ask ? smooth(start, start + 0.07, c) : 1 - crowd; if (up <= 0) continue;
        // The source that gives the data stands up and becomes lime
        const use = ask || reply ? 0 : smooth(SEND[n]! - 0.04, SEND[n]!, c) * (1 - smooth(REPLY[n]! + 0.04, REPLY[n]! + 0.1, c)), [h, look] = LOOK[q];
        l.h[i] = (h + use * 22) * tall * up; l.color(i, q === Chat.Tile && use ? tint(look, C.lime, use) : look, up);
      }
    },
    fly(p, k, v) {
      const c = clock(p, v), gone = smooth(0, 0.08, c);
      const { hand, fast } = reached(p);
      for (let i = 0; i < PEOPLE; i++) {
        const a = clamp(hand - i), b = clamp((fast - i) / 70), on = Math.max(a, b), up = smooth(0, 1, clamp((k - (i / PEOPLE) * 0.6) / 0.4));
        // A person jumps a little when the phone calls
        const s = size * (0.92 + noise(i + 50) * 0.16), z = mix(-s * 4, s * 0.8, up * (1 - gone)) + Math.sin(Math.max(a < 1 ? a : 0, b < 1 ? b : 0) * Math.PI) * s * 1.4, x = place[i * 2]!, y = place[i * 2 + 1]!;
        fly.set(i * 2, x, y, z, s, tint(C.orchid, C.lime, on)); fly.set(i * 2 + 1, x, y, z + s * 0.72, s * 0.52, C.white);
      }
      // Small packs of data go from the source to the answer. They use the pins of the first people, who are below the bed now
      if (gone >= 1) trips.forEach(({ from, to }, n) => {
        for (let i = 0; i < PACKS; i++) {
          const t = clamp((c - SEND[n]! - (i / PACKS) * 0.1) / 0.09); if (t <= 0 || t >= 1) continue;
          const e = smooth(0, 1, t), wide = (1 - e) * 5 + e * 2.4, dx = ((i % 4) - 1.5) * pack * wide * 0.4, dy = (Math.floor(i / 4) - 1.5) * pack * 0.9;
          fly.set(n * PACKS + i, mix(from[0], to[0], e) + dx, mix(from[1], to[1], e) + dy, 60 * tall + Math.sin(t * Math.PI) * 110 * tall, pack, C.lime);
        }
      });
      return fly;
    },
    pose(p, v) {
      const a = smooth(0, 0.2, p), b = smooth(0.38, 0.62, p), c = smooth(0, 0.12, clock(p, v));
      return aim(v, mix(mix(mix(-0.62, -0.52, a), -0.6, b), -0.5, c), mix(mix(mix(0.06, -0.05, a), 0.05, b), v.narrow ? 0.05 : 0.12, c), mix(mix(1, 1.04, a), 1, b));
    },
  },
  mount: (section, api) => {
    phases(section, api, [0.1, 0.4, 0.73]);
    const plate = section.querySelector('.plate'), go = (s: ScrollTrigger): void => { details = s.progress; api.wake(); };
    if (plate) ScrollTrigger.create({ trigger: plate, start: 'top 75%', end: 'top -15%', onUpdate: go, onRefresh: go });
  },
};
