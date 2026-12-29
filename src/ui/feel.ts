/** Sound and vibration. This small part is always on the page. The instrument (sound.ts) loads later, when the page is ready and idle */
export type Cue = 'down' | 'up' | 'open' | 'close' | 'done' | 'ring' | 'pin' | 'step' | 'chapter' | 'select';
/** `phone`: a small mono speaker without low tones. `tablet`: stereo. `desk`: the full sound */
export type Device = 'phone' | 'tablet' | 'desk';
export interface Player { play(cue: Cue, x: number, n: number): void }

const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const device: Device = !touch ? 'desk' : Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet';
/** Only an action of the finger, and never the scroll. Milliseconds: on, off, on. An iPhone has no vibration for pages */
const buzz: Partial<Record<Cue, number[]>> = { down: [8], open: [6, 30, 10], close: [10], done: [10, 45, 16], ring: [5] };
const load = (): Promise<typeof import('./sound')> => import('./sound');
let on = true, ctx: AudioContext | undefined, player: Player | undefined, rest = 0;
try { on = localStorage.sound !== '0'; } catch { /* Private mode: the choice is lost after a reload */ }

const wake = (): void => { if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {}); };
/** A browser permits sound only in an action of the reader. Thus the context starts here, and the instrument comes later */
async function start(): Promise<void> {
  if (!ctx) { try { ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; } } wake();
  try { player ??= (await load()).instrument(ctx, device); } catch { /* No network: the page stays silent */ }
}
/** A link to a part of the page goes past the other parts. They stay silent, and only the last one sounds, when the page stops */
let going = false, stop = 0, arrived: [x: number, n: number] | undefined;
const settle = (wait: number): void => { clearTimeout(stop); stop = window.setTimeout(() => { going = false; if (arrived) feel('chapter', ...arrived); arrived = undefined; }, wait); };
export function journeys(): void {
  addEventListener('click', (e) => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || !(e.target as Element).closest?.('a[href^="#"]')) return; going = true; arrived = undefined; settle(400); }, { capture: true });
  addEventListener('scroll', () => { if (going) settle(160); }, { passive: true });
}
/** `x`: 0 left, 1 right. `n`: the number of the chapter, the step or the pin */
export function feel(cue: Cue, x = 0.5, n = 0): void {
  if (going && (cue === 'chapter' || cue === 'step')) { if (cue === 'chapter') arrived = [x, n]; return; }
  if (touch && !calm && buzz[cue]) navigator.vibrate?.(buzz[cue]);
  if (!on || !player || !ctx || document.hidden || navigator.userActivation?.hasBeenActive === false) return;
  wake(); player.play(cue, Math.min(1, Math.max(0, x)), n);
  // A silent context uses power: stop it when nothing sounds
  clearTimeout(rest); rest = window.setTimeout(() => void ctx?.suspend(), 5000);
}
/** The selection of text sounds like a stick that goes along the bars: a longer selection is higher, a shorter one is lower. `n`: the number of the letters */
export function selection(): void {
  let x = 0.5, was = 0; addEventListener('pointermove', (e) => { x = e.clientX / innerWidth; }, { passive: true });
  document.addEventListener('selectionchange', () => { const s = getSelection(), n = !s || s.isCollapsed ? 0 : s.toString().trim().length, step = Math.ceil(n / 3); if (step !== was && n) feel('select', x, n); was = step; });
}
export function soundSwitch(b: HTMLButtonElement): void {
  const show = (): void => { b.ariaPressed = String(on); };
  b.addEventListener('pointerenter', () => void load().catch(() => {}), { once: true });
  b.addEventListener('click', async () => {
    on = !on; show(); try { localStorage.sound = on ? '1' : '0'; } catch { /* Private mode */ }
    if (on) { await start(); feel('done'); } else void ctx?.suspend();
  });
  show(); b.hidden = !('AudioContext' in window);
  // Early enough for the first press, and never before the page itself
  const early = (): void => { if (on) setTimeout(() => void load().catch(() => {}), 1500); }; if (document.readyState === 'complete') early(); else addEventListener('load', early, { once: true });
  const first = (): void => { if (on) void start(); }; for (const t of ['pointerup', 'keydown'] as const) addEventListener(t, first, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) void ctx?.suspend(); });
}
