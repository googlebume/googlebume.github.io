/** The motion of the controls. The formulas and the numbers come from the author's kit, Vidblysk UI: the sets Liquid, Button, SegmentedControl, Menu and DisclosureGroup.
 *  The kit is for React. This page has no framework, thus only the parts that it uses are here */
import { feel } from './feel';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* One frame loop for all springs. It stops when nothing moves */
type Tick = (seconds: number) => boolean;
const members = new Set<Tick>(); let frame = 0, last = 0;
const loop = (now: number): void => { const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; for (const t of [...members]) if (!t(dt)) members.delete(t); frame = members.size ? requestAnimationFrame(loop) : 0; };
const run = (t: Tick): void => { members.add(t); if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); } };

/** A spring keeps its speed when the target changes. `response` in seconds, `damping` 1 has no swing */
export class Spring {
  x: number; #v = 0; #to: number;
  constructor(public response: number, public damping: number, at: number, readonly draw: (x: number, moving: boolean) => void, readonly rest = 0.001) { this.x = this.#to = at; }
  tune(response: number, damping: number): void { this.response = response; this.damping = damping; }
  jump(x: number): void { this.x = this.#to = x; this.#v = 0; members.delete(this.#tick); this.draw(x, false); }
  to(x: number): void { if (calm) { this.jump(x); return; } this.#to = x; run(this.#tick); }
  #tick = (seconds: number): boolean => {
    const w = (2 * Math.PI) / this.response, n = Math.max(1, Math.ceil(seconds / 0.004)), dt = seconds / n;
    for (let i = 0; i < n; i++) { this.#v += (w * w * (this.#to - this.x) - 2 * this.damping * w * this.#v) * dt; this.x += this.#v * dt; }
    const moving = Math.abs(this.#to - this.x) > this.rest || Math.abs(this.#v) > this.rest * 20; if (!moving) { this.x = this.#to; this.#v = 0; }
    this.draw(this.x, moving); return moving;
  };
}

/** The farther it is pulled, the more it resists. It never gets to `limit` */
const rubber = (d: number, limit: number): number => (limit <= 0 ? 0 : (d * limit) / (limit + Math.abs(d)));
interface Hold { move(x: number, y: number): void; show(on: boolean): void }

/** A control with a body: it swells below the finger, stretches after it, gets a light, and springs back */
class Body implements Hold {
  #now = [0, 0, 0, 0, 0]; #speed = [0, 0, 0, 0, 0]; #wave = 0; #held = false; #box = { x: 0, y: 0, w: 1, h: 1 }; #from = [0, 0]; #at = [0, 0]; #room = [0, 0, 0, 0];
  constructor(readonly el: HTMLElement) {}
  grab(x: number, y: number): void {
    const { el } = this, r = el.getBoundingClientRect(), q = (this.#box = { x: r.left + this.#now[0]!, y: r.top + this.#now[2]!, w: el.offsetWidth, h: el.offsetHeight });
    this.#from = this.#at = [x - q.x, y - q.y]; this.#wave = 0;
    // Free space to the edges of the window and to the control beside it
    this.#room = [q.x - 4, innerWidth - q.x - q.w - 4, q.y - 4, innerHeight - q.y - q.h - 4];
    for (const o of el.parentElement!.children) { if (o === el || !o.matches('a, button, nav')) continue; const s = o.getBoundingClientRect(); if (s.bottom < q.y || s.top > q.y + q.h) { if (s.right > q.x && s.left < q.x + q.w) { const i = s.top > q.y ? 3 : 2; this.#room[i] = Math.min(this.#room[i]!, (i === 3 ? s.top - q.y - q.h : q.y - s.bottom) - 3); } continue; } const i = s.left > q.x ? 1 : 0; this.#room[i] = Math.min(this.#room[i]!, (i ? s.left - q.x - q.w : q.x - s.right) - 3); }
    this.show(true);
  }
  move(x: number, y: number): void { this.#at = [x - this.#box.x, y - this.#box.y]; }
  show(on: boolean): void { this.#held = on; this.el.toggleAttribute('data-pressed', on); run(this.#tick); }
  #tick = (seconds: number): boolean => {
    const { w, h } = this.#box, b = this.#now, v = this.#speed, held = this.#held, dx = rubber(this.#at[0]! - this.#from[0]!, Math.min(20, w * 0.3)), dy = rubber(this.#at[1]! - this.#from[1]!, Math.min(16, h * 0.3));
    // After the release it keeps its volume: too long means too thin, so it swings
    const long = (b[0]! + b[1]!) * 0.16, tall = (b[2]! + b[3]!) * 0.16; let goal = [-tall, -tall, -long, -long, held ? 1 : 0];
    // A whole row only lights up
    if (held && !calm && w <= 280) {
      const swell = Math.min(3.5, h * 0.085), thinX = Math.abs(dy) * 0.24, thinY = Math.abs(dx) * 0.24;
      goal = [swell + Math.max(-dx * 1.1, -dx * 0.1) - thinX, swell + Math.max(dx * 1.1, dx * 0.1) - thinX, swell + Math.max(-dy * 1.1, -dy * 0.1) - thinY, swell + Math.max(dy * 1.1, dy * 0.1) - thinY, 1].map((g, i) => (i === 4 ? g : Math.min(g, Math.max(0, this.#room[i]!))));
    }
    const n = Math.max(1, Math.ceil(seconds / 0.006)), dt = seconds / n; let moving = false;
    for (let i = 0; i < 5; i++) {
      const light = i === 4, k = light ? 300 : held ? 620 : 420, c = light ? 35 : held ? 30 : 14;
      for (let s = 0; s < n; s++) { v[i]! += ((goal[i]! - b[i]!) * k - v[i]! * c) * dt; b[i]! += v[i]! * dt; }
      if (Math.abs(goal[i]! - b[i]!) > (light ? 0.004 : 0.03) || Math.abs(v[i]!) > (light ? 0.05 : 0.5)) moving = true;
    }
    if (this.#wave < 400) { this.#wave += seconds * 260; if (held) moving = true; }
    const s = this.el.style, [l, r, t, u] = b as [number, number, number, number], kx = 1 + (l + r) / w, ky = 1 + (t + u) / h;
    if (!moving && !held) { s.scale = s.translate = ''; for (const p of ['--press', '--px', '--py', '--wave']) s.removeProperty(p); b.fill(0); v.fill(0); return false; }
    s.scale = `${kx.toFixed(5)} ${ky.toFixed(5)}`; s.translate = `${((r - l) / 2).toFixed(3)}px ${((u - t) / 2).toFixed(3)}px`;
    s.setProperty('--press', Math.max(0, Math.min(1, b[4]!)).toFixed(3)); s.setProperty('--px', `${((this.#at[0]! + l) / kx).toFixed(1)}px`); s.setProperty('--py', `${((this.#at[1]! + t) / ky).toFixed(1)}px`); s.setProperty('--wave', `${this.#wave.toFixed(0)}px`);
    return true;
  };
}
/** A control without a body, for example a link in the text: it becomes a little smaller */
class Bare implements Hold {
  #size: Spring; constructor(readonly el: HTMLElement) { this.#size = new Spring(0.3, 0.55, 1, (x, moving) => { el.style.scale = moving || x !== 1 ? x.toFixed(4) : ''; }); }
  grab(): void { this.show(true); }
  move(): void { /* It does not follow the hand */ }
  show(on: boolean): void { this.el.toggleAttribute('data-pressed', on); this.#size.to(on ? 0.97 : 1); }
}

/** The press shows at once. A slip outside cancels it, a return restores it. The action itself is the native click */
export function presses(): void {
  const known = new WeakMap<HTMLElement, Body | Bare>(); let hold: Body | Bare | undefined, key = '', id = -1, inside = false;
  const of = (t: EventTarget | null): Body | Bare | undefined => {
    const el = (t as Element | null)?.closest?.<HTMLElement>('a[href], button, summary'); if (!el) return undefined;
    let c = known.get(el); if (!c) known.set(el, (c = el.matches('.liquid') ? new Body(el) : new Bare(el))); return c;
  };
  const side = (el: HTMLElement): number => { const r = el.getBoundingClientRect(); return (r.left + r.width / 2) / innerWidth; };
  const end = (): void => { if (hold && inside) feel('up', side(hold.el)); hold?.show(false); hold = undefined; key = ''; id = -1; };
  document.querySelectorAll<HTMLElement>('a.liquid').forEach((a) => { a.draggable = false; });
  addEventListener('pointerdown', (e) => { if (e.button || hold) return; hold = of(e.target); if (hold) { id = e.pointerId; inside = true; hold.grab(e.clientX, e.clientY); feel('down', side(hold.el)); } }, { passive: true });
  addEventListener('pointermove', (e) => {
    if (!hold || e.pointerId !== id) return; hold.move(e.clientX, e.clientY);
    const r = hold.el.getBoundingClientRect(), now = e.clientX > r.left - 1 && e.clientX < r.right + 1 && e.clientY > r.top - 1 && e.clientY < r.bottom + 1; if (now !== inside) { inside = now; hold.show(now); }
  }, { passive: true });
  for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, (e) => { if (e.pointerId === id) end(); }, { passive: true });
  addEventListener('dragstart', end); addEventListener('blur', end); addEventListener('pagehide', end);
  addEventListener('keydown', (e) => { if (hold || e.repeat || (e.key !== 'Enter' && (e.key !== ' ' || (e.target as Element).matches?.('a')))) return; hold = of(e.target); if (hold) { key = e.key; inside = true; feel('down', side(hold.el)); const r = hold.el.getBoundingClientRect(); hold.grab(r.left + r.width / 2, r.top + r.height / 2); } });
  addEventListener('keyup', (e) => { if (key && e.key === key) end(); }); addEventListener('focusout', () => { if (key) end(); });
}

/** The mark of the current part of the page. Its front edge is faster than its back edge, thus it flows to the next link */
export function lens(nav: HTMLElement): (link: HTMLElement | undefined) => void {
  const el = nav.appendChild(Object.assign(document.createElement('span'), { className: 'lens', ariaHidden: 'true' })); let on: HTMLElement | undefined;
  const draw = (): void => { el.style.translate = `${left.x.toFixed(2)}px`; el.style.width = `${Math.max(8, right.x - left.x).toFixed(2)}px`; };
  const edge = (): Spring => new Spring(0.28, 0.7, 0, () => draw(), 0.05), left = edge(), right = edge();
  const place = (jump: boolean): void => {
    if (!on) return; const a = on.offsetLeft, b = a + on.offsetWidth;
    if (jump) { left.x = a; right.jump(b); left.jump(a); return; }
    const ahead = b > right.x; left.tune(ahead ? 0.41 : 0.28, ahead ? 0.82 : 0.7); right.tune(ahead ? 0.28 : 0.41, ahead ? 0.7 : 0.82); left.to(a); right.to(b);
  };
  new ResizeObserver(() => place(true)).observe(nav);
  return (link) => { const next = link && nav.contains(link) ? link : undefined, was = on; if (next === was) return; on = next; el.classList.toggle('is-on', !!next); place(!was); };
}

/** The list of the projects. It flows out of its button and back into it, and one mark flows between the rows.
 *  The browser opens and closes it (`popover`): a click outside, Esc and the focus work without this script. Returns: show which project is on the screen */
export function menu(button: HTMLElement, box: HTMLElement): (hash: string) => void {
  if (!('popover' in HTMLElement.prototype)) { button.addEventListener('click', () => document.querySelector(button.dataset.to!)?.scrollIntoView()); return () => { /* An old browser has no menu */ }; }
  const panel = box.firstElementChild as HTMLElement, rows = [...panel.querySelectorAll('a')], el = panel.appendChild(Object.assign(document.createElement('li'), { className: 'menu-mark', ariaHidden: 'true' }));
  let open = false, chosen = false, from = 0, now: HTMLElement | undefined, on: HTMLElement | undefined; box.classList.add('is-ready');
  // The drop: each edge has its own spring. 0 is the edge of the button, 1 is the edge of the panel
  let seed = [0, 0], size = [0, 0];
  const draw = (_: number, moving: boolean): void => {
    const rest = !moving && [low, side].every((s) => Math.abs(s.x - (open ? 1 : 0)) < 0.002), [w, h] = size as [number, number], [l, r] = seed as [number, number], a = 1 - side.x;
    if (rest) { panel.style.clipPath = panel.style.scale = ''; box.classList.toggle('is-live', open); panel.style.setProperty('--in', open ? '1' : '0'); return; }
    // Farther than the edge it cannot show more, thus the panel itself stretches
    panel.style.scale = `1 ${Math.max(1, low.x).toFixed(4)}`; panel.style.clipPath = `inset(0 ${Math.max(0, r * a).toFixed(1)}px ${Math.max(0, h * (1 - low.x)).toFixed(1)}px ${Math.max(0, l * a).toFixed(1)}px round ${Math.min(w, 12)}px)`;
    panel.style.setProperty('--in', Math.max(0, Math.min(1, low.x * 1.6 - 0.6)).toFixed(3));
  };
  const low = new Spring(0.22, 0.93, 0, draw), side = new Spring(0.22, 0.95, 0, draw), arrow = new Spring(0.35, 0.7, 0, (x) => { button.style.setProperty('--turn', x.toFixed(3)); });
  box.addEventListener('beforetoggle', (e) => {
    open = (e as ToggleEvent).newState === 'open'; button.classList.toggle('is-open', open); const b = button.getBoundingClientRect(); if (!chosen) feel(open ? 'open' : 'close', (b.left + b.width / 2) / innerWidth);
    if (open) {
      box.style.setProperty('--at', `${b.left.toFixed(1)}px`); box.classList.add('is-live'); from = scrollY; light(now, true);
      const p = box.getBoundingClientRect(); size = [p.width, p.height]; seed = [b.left - p.left, p.right - b.right];
    }
    low.tune(open ? 0.22 : 0.145, open ? 0.93 : 1); side.tune(open ? 0.22 : 0.145, open ? 0.95 : 1); for (const s of [low, side, arrow]) s.to(open ? 1 : 0);
  });

  const flow = (): void => { el.style.translate = `0 ${top.x.toFixed(2)}px`; el.style.height = `${Math.max(8, end.x - top.x).toFixed(2)}px`; }, top = new Spring(0.1622, 0.84, 0, flow, 0.05), end = new Spring(0.1622, 0.84, 0, flow, 0.05);
  const light = (row: HTMLElement | undefined, jump = false): void => {
    const was = on; on = row; el.classList.toggle('is-on', !!row); if (!row) return; const a = row.offsetTop, b = a + row.offsetHeight;
    if (jump || !was) { top.x = a; end.jump(b); top.jump(a); return; }
    const down = b > end.x; top.tune(down ? 0.2655 : 0.1622, 0.84); end.tune(down ? 0.1622 : 0.2655, 0.84); top.to(a); end.to(b);
  };
  rows.forEach((a, i) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; light(a); feel('pin', (e.clientX) / innerWidth, i); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) light(a); }); a.addEventListener('blur', () => light(now)); /* The arrival has its own sound, thus the menu closes silently */ a.addEventListener('click', () => { chosen = true; box.hidePopover(); chosen = false; });
  });
  panel.addEventListener('pointerleave', () => light(now));
  const key = (e: KeyboardEvent): void => {
    const at = rows.indexOf(document.activeElement as HTMLAnchorElement), to = e.key === 'ArrowDown' ? at + 1 : e.key === 'ArrowUp' ? (at < 0 ? -1 : at - 1) : e.key === 'Home' && at >= 0 ? 0 : e.key === 'End' && at >= 0 ? -1 : undefined;
    if (to === undefined) return; e.preventDefault(); if (!open) box.showPopover(); rows.at(to % rows.length)!.focus();
  };
  button.addEventListener('keydown', key); box.addEventListener('keydown', key);
  // The reader goes on with the page: the menu is not in the way
  addEventListener('scroll', () => { if (open && Math.abs(scrollY - from) > 80) box.hidePopover(); }, { passive: true }); addEventListener('resize', () => { if (open && box.getBoundingClientRect().width !== size[0]) box.hidePopover(); });
  return (hash) => { now = rows.find((a) => a.hash === hash); rows.forEach((a) => (a === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); if (open && !on) light(now); };
}

/** The part for engineers. It can turn back at each moment, from its place and with its speed */
export function disclosure(d: HTMLDetailsElement): void {
  const head = d.querySelector('summary')!, body = d.querySelector<HTMLElement>('.tech-body')!, inner = body.firstElementChild as HTMLElement; let open = d.open;
  const arrow = new Spring(0.35, 0.7, 0, (a) => { d.style.setProperty('--turn', a.toFixed(3)); });
  const slide = new Spring(0.35, 1, 0, (o, moving) => {
    const full = !moving && o >= 1; body.style.height = full ? '' : `${Math.max(0, inner.offsetHeight * o).toFixed(1)}px`; inner.style.opacity = full ? '' : Math.max(0, Math.min(1, o * 1.4 - 0.4)).toFixed(3); inner.style.translate = full ? '' : `0 ${((o - 1) * 8).toFixed(1)}px`;
    if (!moving && o <= 0) d.open = false;
  });
  const set = (to: boolean): void => { if (to === open) return; open = to; feel(to ? 'open' : 'close', 0.35); d.classList.toggle('is-open', to); if (to && !d.open) { body.style.height = '0px'; d.open = true; } slide.to(to ? 1 : 0); arrow.to(to ? 1 : 0); };
  head.addEventListener('click', (e) => { e.preventDefault(); set(!open); });
  head.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); set(e.key === 'ArrowRight'); } });
  // The browser opens it by itself when the reader searches for a word in the page
  d.addEventListener('toggle', () => { if (d.open && !open) { open = true; d.classList.add('is-open'); slide.jump(1); arrow.jump(1); } });
}
