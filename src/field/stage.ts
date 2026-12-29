import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Content } from '../content/types';
import { clamp, Grid, Layer, mix, noise, smooth } from './grid';
import { Renderer, type Pose } from './renderer';
import type { Api, Chapter, View } from './types';

interface Part { el: HTMLElement; chapter: Chapter; p: number; k: number; /** 0..1 through the plate with the details */ q: number; /** The masks agree with the grid, the fonts and the pictures */ ready: boolean }
interface Ring { x: number; y: number; at: number; power: number }
const KEYS = ['tilt', 'turn', 'roll', 'zoom', 'x', 'y'] as const;
/** The text that the reader can select. A press here is for the text, and the pins do not answer */
export const TEXT = '.say > *, .plate, .sheet, .top, .reading > *';
export interface StageOptions { canvas: HTMLCanvasElement; text: Content; calm: boolean; photoRect: (v: View) => [number, number, number, number]; /** The hand touches the pins. `x` 0..1 */ onTouch?: (kind: 'pin' | 'ring', x: number, n: number) => void; /** Moves the light, only for the test in grand.ts */ sun?: readonly [number, number] | undefined }

/** One bed of pins behind the whole page. The scroll selects the scene, the springs do the rest. Without a change nothing is drawn */
export class Stage implements Api {
  readonly view: View; readonly calm: boolean; readonly renderer: Renderer;
  #grid!: Grid; #a!: Layer; #b!: Layer; #push!: Float32Array; #held!: Float32Array; #sun: [number, number] = [0, 0]; #order!: Float32Array; #parts: Part[] = []; #pose: Pose = { tilt: 0, turn: 0, roll: 0, zoom: 1, x: 0, y: 0 };
  #rings: Ring[] = []; #hand = { x: 0, y: 0, lx: 0, ly: 0, on: false, was: false, nx: 0, ny: 0 }; #frame = 0; #last = 0; #first = true; #dpr = 1; #ratio = 0; #idle = 0; #born = 0; #at = 0; #slow: number[] = []; #pitch = 0; #dead = false; #reach = 1; #text = false; #print = 0; #sum = 0; #down = 0;
  constructor(readonly o: StageOptions) {
    this.calm = o.calm; this.renderer = new Renderer(o.canvas);
    this.view = { w: 0, h: 0, narrow: false, art: { x: 0, y: 0, w: 0, h: 0 }, time: 0, calm: o.calm, text: o.text };
  }
  start(chapters: Record<string, Chapter>): void {
    document.querySelectorAll<HTMLElement>('[data-scene]').forEach((el) => {
      const chapter = chapters[el.dataset.scene!]; if (!chapter) return;
      const part: Part = { el, chapter, p: 0, k: this.#parts.length ? 0 : 1, q: 0, ready: false }, open = el.querySelector('.opening') ?? el; this.#parts.push(part);
      // The sculpture is ready before the opening ends, then it stands still: the reader has time to see the result
      const hold = el.dataset.scene === 'hero' ? 0 : el.dataset.scene === 'numbers' ? 0.8 : 0.55, go = (s: ScrollTrigger): void => { const way = s.end - s.start, rest = Math.min(hold * innerHeight, way * 0.45); part.p = way > 0 ? clamp((s.progress * way) / (way - rest)) : s.progress; el.dispatchEvent(new CustomEvent('chapter', { detail: part.p })); };
      ScrollTrigger.create({ trigger: open, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { go(s); this.wake(); }, onRefresh: go });
      if (part.k === 0) {
        // Beside a plate the old sculpture stays until the reader comes to the end of the text. Below a full sheet the new one is ready at once
        const before = this.#parts[this.#parts.length - 2]!.el, late = (): boolean => !this.view.narrow && el.previousElementSibling === before && !!before.querySelector('.plate');
        ScrollTrigger.create({ trigger: el, start: () => (this.view.narrow ? 'top 120%' : late() ? 'top 58%' : 'top 98%'), end: () => (this.view.narrow ? 'top 102%' : late() ? 'top 4%' : 'top 25%'), onUpdate: (s) => { part.k = s.progress; this.wake(); }, onRefresh: (s) => { part.k = s.progress; } });
      }
      // One column: the text before this chapter covers the top of the screen, and the sculpture stands there. Thus the sculpture comes together with its chapter
      if (part.k === 0) ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'top top', onUpdate: () => { if (this.view.narrow) this.wake(); } });
      const plate = el.querySelector('.plate'); if (plate) ScrollTrigger.create({ trigger: plate, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { part.q = s.progress; this.wake(); }, onRefresh: (s) => { part.q = s.progress; } });
      chapter.mount?.(el, this); el.dispatchEvent(new CustomEvent('chapter', { detail: part.p }));
    });
    this.#born = performance.now(); this.#resize();
    const fit = (): void => { if (this.o.canvas.clientWidth !== this.view.w || this.o.canvas.clientHeight !== this.view.h || devicePixelRatio !== this.#ratio) this.#resize(); };
    new ResizeObserver(fit).observe(this.o.canvas); addEventListener('resize', fit);
    // After a new measurement another scene can be the current one
    ScrollTrigger.addEventListener('refresh', () => this.wake());
    document.addEventListener('visibilitychange', () => this.wake());
    // The graphics device can stop. Then the page shows the usual photo and flat grounds
    this.o.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.#dead = true; document.documentElement.classList.remove('field-on'); document.documentElement.classList.add('field-off'); ScrollTrigger.refresh(); });
    if (!this.calm) this.#listen();
  }
  #listen(): void {
    const move = (e: PointerEvent): void => {
      if (!e.buttons) this.#text = false; if (this.#text) return;
      // Only a mouse turns the camera. A finger scrolls the page, and after it the camera must not stay turned
      if (e.pointerType === 'mouse') { this.#hand.nx = e.clientX / this.view.w - 0.5; this.#hand.ny = e.clientY / this.view.h - 0.5; }
      this.#hand.on = !(e.target as Element).closest?.('.plate, .sheet, .top, a, button'); [this.#hand.x, this.#hand.y] = this.#ground(e.clientX, e.clientY); this.wake();
      const n = Math.round(e.clientX / 34) + Math.round(e.clientY / 34); if (this.#hand.on && e.pointerType === 'mouse' && n !== at) this.o.onTouch?.('pin', e.clientX / this.view.w, n); at = n;
    }; let at = 0;
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', (e) => { this.#text = !!(e.target as Element).closest?.(TEXT); if (this.#text) return; move(e); if (this.#hand.on) { this.ripple(this.#hand.x, this.#hand.y); if (e.pointerType === 'mouse') this.o.onTouch?.('ring', e.clientX / this.view.w, 0); } }, { passive: true });
    addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t && !(e.target as Element).closest?.('.plate, .sheet') && getSelection()?.isCollapsed !== false) { this.#hand.on = true; [this.#hand.x, this.#hand.y] = this.#ground(t.clientX, t.clientY); this.wake(); } }, { passive: true });
    // The start of a scroll is not a tap: a finger makes the sound only when it goes up in the same place
    addEventListener('click', (e) => { if ((e as PointerEvent).pointerType !== 'mouse' && e.detail && !(e.target as Element).closest?.(`${TEXT}, a, button`)) this.o.onTouch?.('ring', e.clientX / this.view.w, 0); }, { passive: true });
    for (const t of ['pointerleave', 'pointerup', 'pointercancel', 'touchend'] as const) document.addEventListener(t, (e) => { if (e.type !== 'pointerleave') this.#text = false; if (e.type !== 'pointerup' || (e as PointerEvent).pointerType !== 'mouse') this.#hand.on = false; }, { passive: true });
  }
  /** The point of the bed below a point of the screen */
  #ground(cx: number, cy: number): [number, number] {
    cy -= this.#down;
    const p = this.#pose, F = 1 / Math.tan(0.24), D = ((this.view.h / 2) * F) / p.zoom, X = (cx - this.view.w / 2) / (this.view.h / 2) / F, Y = -(cy - this.view.h / 2) / (this.view.h / 2) / F;
    // Turn the ray back: tilt, turn, roll. The matrix is the same as in the renderer
    const [cz, sz, cY, sY, cX, sX] = [Math.cos(p.roll), Math.sin(p.roll), Math.cos(p.turn), Math.sin(p.turn), Math.cos(p.tilt), Math.sin(p.tilt)];
    const back = (x: number, y: number, z: number): [number, number, number] => [cY * cz * x + (cX * sz + sX * sY * cz) * y + (sX * sz - cX * sY * cz) * z, -cY * sz * x + (cX * cz - sX * sY * sz) * y + (sX * cz + cX * sY * sz) * z, sY * x - sX * cY * y + cX * cY * z];
    const d = back(X, Y, -1), e = back(0, 0, D), t = -e[2] / d[2]; return [p.x + e[0] + d[0] * t, p.y + e[1] + d[1] * t];
  }
  setPhoto(img: TexImageSource): void { this.renderer.setPhoto(img); this.wake(); }
  #resize(): void {
    if (this.#dead) return;
    const v = this.view, c = this.o.canvas, was = v.w ? v.narrow : undefined; v.w = c.clientWidth; v.h = c.clientHeight; v.narrow = v.w < 900;
    if (this.#ratio !== devicePixelRatio) { this.#ratio = devicePixelRatio; this.#dpr = Math.min(this.#ratio || 1, matchMedia('(pointer: coarse)').matches ? 1.75 : 1.5); this.#slow = []; }
    // Another layout moves all chapters: measure them now, and not after the usual delay
    if (was !== undefined && was !== v.narrow) ScrollTrigger.refresh();
    v.art = v.narrow ? { x: 0, y: v.h * 0.2, w: v.w * 0.94, h: v.h * 0.46 } : { x: v.w * 0.235, y: 0, w: v.w * 0.48, h: v.h * 0.8 };
    this.#pitch = v.narrow ? 7.5 : Math.max(8, Math.sqrt((v.w * v.h) / 17500)); this.#build();
    // A canvas with a new size is empty: draw before the browser shows it
    cancelAnimationFrame(this.#frame); this.#tick(performance.now());
  }
  #build(): void {
    const v = this.view, g = (this.#grid = new Grid(Math.ceil((v.w * (v.narrow ? 1.7 : 1.4)) / this.#pitch), Math.ceil((v.h * 1.4) / this.#pitch), this.#pitch));
    this.#a = new Layer(g.n); this.#b = new Layer(g.n); this.#push = new Float32Array(g.n); this.#held = new Float32Array(g.n); this.#first = true;
    // The order in which a new scene comes: from below, a little uneven
    this.#order = new Float32Array(g.n); for (let i = 0; i < g.n; i++) this.#order[i] = clamp((g.y[i]! / v.h + 0.5) * 0.72 + (g.x[i]! / v.w + 0.5) * 0.18 + noise(i) * 0.1);
    this.renderer.resize(v.w, v.h, this.#dpr); this.prepare();
  }
  /** The size, the fonts and the pictures change the masks. The scene on the screen gets new masks at once, the others when the browser has time */
  prepare(): void {
    for (const p of this.#parts) p.ready = false; this.wake(); clearTimeout(this.#idle);
    const next = (): void => { const p = this.#parts.find((x) => !x.ready); if (p) { this.#ready(p); this.#idle = window.setTimeout(next, 30); } };
    this.#idle = window.setTimeout(next, 400);
  }
  #ready(p: Part): Chapter['scene'] { if (!p.ready) { p.chapter.scene.prepare?.(this.#grid, this.view); p.ready = true; } return p.chapter.scene; }
  ripple(x: number, y: number, power = 1): void { if (this.calm) return; this.#rings.push({ x, y, at: this.view.time, power }); if (this.#rings.length > 5) this.#rings.shift(); this.wake(); }
  wake(): void { if (!this.#frame && !this.#dead && !document.hidden && this.#grid) { this.#last = performance.now(); this.#frame = requestAnimationFrame(this.#tick); } }
  #tick = (now: number): void => {
    const real = now - this.#last, dt = clamp(real / 1000, 0.001, 0.05); this.#last = now; this.#frame = 0; this.#watch(real);
    const v = this.view, g = this.#grid; v.time += dt;
    let at = 0; this.#parts.forEach((p, i) => { if (p.k > 0) at = i; });
    // After a reload the browser jumps to the old place: show that scene at once, without the way to it
    if (at !== this.#at) { if (now - this.#born < 1500) this.#first = true; this.#at = at; }
    const now_ = this.#parts[at]!, was = this.#parts[at - 1], k = this.calm ? (now_.k > 0.5 ? 1 : 0) : now_.k, a = this.#a, b = this.#b;
    // Without motion each sculpture is complete, but the portrait looks at the reader
    const p = (x: Part): number => (this.calm ? (x === this.#parts[0] ? 0 : 1) : x.p);
    let to = b, pose: Pose, ground = now_.chapter.scene.ground;
    if (k >= 1 || !was) { this.#ready(now_).paint(b, g, p(now_), v); pose = now_.chapter.scene.pose(p(now_), v); }
    else {
      this.#ready(was).paint(a, g, p(was), v); const q = was.chapter.scene.pose(p(was), v), e = smooth(0, 1, k); pose = { ...q };
      if (k > 0) {
        this.#ready(now_).paint(b, g, p(now_), v); const z = now_.chapter.scene.pose(p(now_), v); for (const key of KEYS) pose[key] = mix(q[key], z[key], e);
        for (let i = 0; i < g.n; i++) {
          const f = (k * 1.24 - this.#order[i]!) / 0.24, m = clamp(f);
          if (m >= 1) { a.h[i] = b.h[i]!; a.photo[i] = b.photo[i]!; a.glow[i] = b.glow[i]!; a.rgb[i * 3] = b.rgb[i * 3]!; a.rgb[i * 3 + 1] = b.rgb[i * 3 + 1]!; a.rgb[i * 3 + 2] = b.rgb[i * 3 + 2]!; }
          else if (m > 0) { a.h[i] = mix(a.h[i]!, b.h[i]!, m) + Math.sin(m * Math.PI) * 64; for (let j = i * 3; j < i * 3 + 3; j++) a.rgb[j] = mix(a.rgb[j]!, b.rgb[j]!, smooth(0.35, 0.65, m)); a.photo[i] = mix(a.photo[i]!, b.photo[i]!, m); a.glow[i] = mix(a.glow[i]!, b.glow[i]!, m); }
        }
        // The haze is at the top, and the wave comes there last: the colour of the haze changes in the second half
        const w = was.chapter.scene.ground, z2 = smooth(0.5, 0.95, k); ground = [mix(w[0], ground[0], z2), mix(w[1], ground[1], z2), mix(w[2], ground[2], z2)];
      } else ground = was.chapter.scene.ground;
      to = a;
    }
    // On the portrait the hand is more gentle, thus the face stays a face
    const gi = Math.round(this.#hand.y / g.pitch + (g.rows - 1) / 2) * g.cols + Math.round(this.#hand.x / g.pitch + (g.cols - 1) / 2); this.#reach = (to.photo[gi] ?? 0) > 0.5 && (to.h[gi] ?? 0) > 30 ? 0.42 : 1;
    const pushing = this.#pushStep(dt);
    if (!this.calm) {
      // The sculpture turns slowly while the details pass
      const q = k < 1 && was ? was.q * (1 - k) : now_.q; pose.turn += q * 0.16; if (!v.narrow) pose.x -= smooth(0, 0.3, q) * v.w * 0.03;
      pose.turn += this.#hand.nx * 0.12; pose.tilt += this.#hand.ny * 0.08;
      const f = 1 - Math.exp(-dt * 8); this.#sun[0] += (this.#hand.nx * 0.75 - this.#sun[0]) * f; this.#sun[1] += (-this.#hand.ny * 0.6 - this.#sun[1]) * f;
    }
    const e = this.calm || this.#first ? 1 : 1 - Math.exp(-dt * 7); let drift = this.calm ? 0 : 200 * Math.max(Math.abs(this.#hand.nx * 0.75 - this.#sun[0]), Math.abs(-this.#hand.ny * 0.6 - this.#sun[1])); for (const key of KEYS) { const d = pose[key] - this.#pose[key]; drift = Math.max(drift, Math.abs(d) * (key === 'x' || key === 'y' ? 1 : 400)); this.#pose[key] += d * e; }
    const moving = g.step(dt, to, this.#push, this.#held, this.calm || this.#first); this.#first = false;
    this.#print = now_.el.dataset.scene === 'hero' ? 1 : was?.el.dataset.scene === 'hero' ? 1 - smooth(0.2, 0.7, k) : 0;
    // In the first half of a change the free pins of the old scene go down with the wave, in the second half the new ones come
    const old = k < 0.5 && was, free = old ? was.chapter.scene.fly?.(p(was), 1, v) : now_.chapter.scene.fly?.(p(now_), was ? clamp(k * 2 - 1) : 1, v);
    if (free) g.carry(free, to, old ? this.#order : undefined, k * 2); g.light(free);
    const down = v.narrow && was ? clamp(now_.el.getBoundingClientRect().top, 0, v.h) : 0; this.#down = down;
    const slide = down ? { down, size: mix(1, 0.7, smooth(0, 0.8, down / v.h)), y: v.art.y } : undefined;
    this.renderer.draw(g, { slide, pose: this.#pose, ground, photo: this.o.photoRect(v), light: 1, sun: this.o.sun ? [this.#sun[0] + this.o.sun[0], this.#sun[1] + this.o.sun[1]] : this.#sun, print: this.#print }, free);
    const live = !this.calm && (now_.chapter.scene.live?.(v) || (k < 1 && was?.chapter.scene.live?.(v)));
    if (moving || pushing || live || drift > 0.4) this.wake();
  };
  /** The hand of the visitor and the rings. Pins rise to the hand as to a magnet, and lower pins make a valley around it */
  #pushStep(dt: number): boolean {
    const g = this.#grid, push = this.#push, held = this.#held, h = this.#hand, fade = Math.exp(-dt * 22), R = this.view.narrow ? 44 : 62; let any = false;
    for (let i = 0; i < g.n; i++) { const a = push[i]! * fade, b = held[i]! * fade; push[i] = Math.abs(a) < 0.2 ? 0 : a; held[i] = b < 0.01 ? 0 : b; if (push[i]) any = true; }
    const stampAt = (x: number, y: number, r: number, hold: boolean, f: (d: number) => number): void => {
      const c0 = Math.max(0, Math.floor((x - r) / g.pitch + (g.cols - 1) / 2)), c1 = Math.min(g.cols - 1, Math.ceil((x + r) / g.pitch + (g.cols - 1) / 2)), r0 = Math.max(0, Math.floor((y - r) / g.pitch + (g.rows - 1) / 2)), r1 = Math.min(g.rows - 1, Math.ceil((y + r) / g.pitch + (g.rows - 1) / 2));
      for (let q = r0; q <= r1; q++) for (let c = c0; c <= c1; c++) {
        const i = q * g.cols + c, d = Math.hypot(g.x[i]! - x, g.y[i]! - y); if (d > r) continue; const z = f(d);
        if (Math.abs(z) > Math.abs(push[i]!)) push[i] = z; if (hold) held[i] = Math.max(held[i]!, 1 - d / r);
      }
    };
    if (h.on) {
      // A quick hand jumps between two frames: fill the way
      if (!h.was) { h.lx = h.x; h.ly = h.y; }
      const way = Math.hypot(h.x - h.lx, h.y - h.ly), steps = Math.min(8, Math.max(1, Math.ceil(way / (R * 0.5)))), top = (this.view.narrow ? 62 : 96) * this.#reach;
      for (let s = 1; s <= steps; s++) stampAt(h.lx + ((h.x - h.lx) * s) / steps, h.ly + ((h.y - h.ly) * s) / steps, R * 2.3, true, (d) => { const z = d / R; return top * (Math.exp(-z * z * 1.5) - 0.3 * Math.exp(-((z - 1.6) ** 2) * 5)); });
      h.lx = h.x; h.ly = h.y;
    }
    h.was = h.on;
    this.#rings = this.#rings.filter((r) => this.view.time - r.at < 1.3);
    for (const r of this.#rings) { const t = this.view.time - r.at, at = t * 1050; any = true; stampAt(r.x, r.y, at + 110, true, (d) => { const z = (d - at) / 42; return z * z > 6 ? 0 : 92 * r.power * Math.exp(-z * z) * (1 - t / 1.3) ** 1.5; }); }
    // A hand that does not move keeps the same hill: then there is nothing to draw
    let sum = 0; for (let i = 0; i < g.n; i++) sum += push[i]! * (1 + (i % 7)); const same = Math.abs(sum - this.#sum) < 1; this.#sum = sum;
    return any && !(same && !this.#rings.length);
  }
  /** On a slow computer: fewer pixels first, then fewer pins */
  #watch(ms: number): void {
    if (ms > 120) return; this.#slow.push(ms); if (this.#slow.length < 45) return;
    const mid = [...this.#slow].sort((a, b) => a - b)[22]!; this.#slow = [];
    if (mid < 21) return;
    if (this.#dpr > 1) { this.#dpr = Math.max(1, this.#dpr - 0.25); this.renderer.resize(this.view.w, this.view.h, this.#dpr); }
    else if (this.#pitch < (this.view.narrow ? 9 : 13)) { this.#pitch *= 1.16; this.#build(); }
  }
}
gsap.registerPlugin(ScrollTrigger);
