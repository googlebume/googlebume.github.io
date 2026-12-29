import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { chapters } from './chapters';
import { photoRect, setDepth } from './chapters/hero';
import { grand, isGrand, SUN } from './field/grand';
import { Stage, TEXT } from './field/stage';
import { feel, journeys, selection, soundSwitch } from './ui/feel';
import { quiet } from './ui/quiet';
import { disclosure, lens, menu, presses } from './ui/liquid';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });
const root = document.documentElement, text = root.lang === 'uk' ? (await import('./content/uk')).uk : (await import('./content/en')).en, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const image = async (src: string): Promise<ImageBitmap> => createImageBitmap(await (await fetch(src)).blob());

try {
  const stage = new Stage({ canvas: document.querySelector<HTMLCanvasElement>('#field')!, text, calm, photoRect, onTouch: feel, sun: isGrand() ? SUN : undefined });
  const small = innerWidth * devicePixelRatio < 900;
  // page.ts starts to load the same two pictures before this script
  const pictures = Promise.all([image(small ? '/field/portrait-s.webp' : '/field/portrait.webp'), image('/field/portrait-depth.webp')]).then(([photo, depth]) => { setDepth(depth); stage.setPhoto(photo); });
  // Only the first screen needs the portrait. After a reload lower on the page the bed does not wait for it
  if (scrollY < innerHeight) await pictures; else pictures.then(() => stage.prepare(), (e: unknown) => console.info('No portrait.', e));
  stage.start(isGrand() ? grand(chapters) : chapters); root.classList.replace('field-wait', 'field-on');
  void document.fonts.ready.then(() => stage.prepare());
  if (import.meta.env.DEV) Object.assign(window, { stage });
} catch (e) { root.classList.remove('field-wait'); root.classList.add('field-off'); ScrollTrigger.refresh(); console.info('The page shows the simple version.', e); }

if (!calm) {
  if (matchMedia('(pointer: fine)').matches) { const lenis = new Lenis({ anchors: true, lerp: 0.12 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  void document.fonts.ready.then(() => {
    // Large sentences come up line by line, one time
    // A sentence that the reader already sees must not move
    [...document.querySelectorAll<HTMLElement>('[data-split]')].filter((el) => el.getBoundingClientRect().top > innerHeight).forEach((el) => SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 0.9, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }) }));
    ScrollTrigger.refresh();
  });
}
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => {
  const say = b.parentElement!.querySelector('[aria-live]')!; let back = 0;
  const copy = async (): Promise<void> => { try { await navigator.clipboard.writeText(b.dataset.copy!); b.dataset.done = ''; feel('done', 0.3); say.textContent = b.dataset.copied!; clearTimeout(back); back = window.setTimeout(() => { delete b.dataset.done; say.textContent = ''; }, 1500); } catch { /* The address is on the page, the reader can select it */ } };
  b.addEventListener('click', () => void copy());
  // Many computers have no mail program, and then the address link opens nothing. Thus a click also copies the address
  document.querySelector(`address a[href^="mailto:"]`)?.addEventListener('click', () => void copy());
});

// A link to a chapter: the text can become longer when the font arrives, thus find the place again if the reader did not move
if (location.hash && performance.getEntriesByType('navigation').some((n) => (n as PerformanceNavigationTiming).type === 'navigate')) {
  let moved = false; for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) addEventListener(k, () => { moved = true; }, { once: true, passive: true });
  const go = (): void => { if (!moved) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); };
  go(); void document.fonts.ready.then(() => requestAnimationFrame(go));
}

// The header has the colours of the chapter below it, and shows the current part
const top_ = document.querySelector<HTMLElement>('.top')!, links = [...top_.querySelectorAll<HTMLElement>('nav > *, .to-contact')], target = (el: HTMLElement): string => el.dataset.to ?? (el as HTMLAnchorElement).hash;
const groups: Record<string, string> = { path: '#path', tools: '#tools', contact: '#contact' };
const all = [...document.querySelectorAll<HTMLElement>('.chapter')], paint = (el: HTMLElement): void => { const c = getComputedStyle(el); for (const k of ['--ground', '--text', '--key', '--on-key', '--pick', '--on-pick']) top_.style.setProperty(k, c.getPropertyValue(k)); };
// The position decides, not the order of the events: after a reload the browser goes to the old place in one jump
let marks: ScrollTrigger[] = [], shown = -1; const head = (): void => { const y = scrollY, at = Math.max(0, marks.findLastIndex((m) => y >= m.start)); if (at !== shown && marks.length) { if (shown >= 0) feel('chapter', 0.5, at); shown = at; paint(all[at]!); } };
// Beside a plate the new scene comes before the plate ends: the header changes together with the scene
marks = all.map((el, i) => ScrollTrigger.create({ trigger: el, start: () => (innerWidth >= 900 && all[i - 1]?.querySelector('.plate') ? 'top 20%' : 'top 32px'), end: 'max', onToggle: head }));
ScrollTrigger.addEventListener('refresh', head); addEventListener('load', head); head();
// After a reload the first colours and lines are not a change: show them without a transition
const settle = (): void => { if (scrollY > 0) for (const a of document.getAnimations()) if (a instanceof CSSTransition) a.finish(); }; settle(); addEventListener('load', () => requestAnimationFrame(settle), { once: true });
presses(); journeys(); selection(); quiet(); soundSwitch(top_.querySelector<HTMLButtonElement>('.sound')!); const mark = lens(top_.querySelector('nav')!), project = menu(top_.querySelector<HTMLElement>('.work')!, top_.querySelector<HTMLElement>('.menu')!);
const here = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { const to = e.target.matches('.hero, .about') ? '' : groups[e.target.id] ?? '#marichka'; project(`#${e.target.id}`); links.forEach((a) => (target(a) === to ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); mark(links.find((a) => target(a) === to)); } }, { rootMargin: '-45% 0px -54% 0px' });
document.querySelectorAll('.hero, #path, #tools, .project, .numbers, .about, .contact').forEach((el) => here.observe(el));

// A browser does not tell if there is a mail program. A phone always has one. A computer gets a draft in Gmail, and this page goes to the contacts for a reader without Gmail
const write = document.querySelector<HTMLAnchorElement>('[data-app]')!;
if (matchMedia('(pointer: coarse)').matches) { write.href = write.dataset.app!; write.removeAttribute('target'); }
else write.addEventListener('click', () => setTimeout(() => document.querySelector('#contact')!.scrollIntoView({ behavior: 'instant' }), 60));

document.querySelector('.lang')!.addEventListener('click', () => {
  const at = [...document.querySelectorAll('.opening,.plate,.sheet>section,.contact')].findIndex((el) => el.getBoundingClientRect().bottom > innerHeight / 2), r = document.querySelectorAll('.opening,.plate,.sheet>section,.contact')[at]?.getBoundingClientRect();
  if (r && scrollY > 80) sessionStorage.at = JSON.stringify([at, (innerHeight / 2 - r.top) / r.height]);
});
// A press on the pins is a play with the pins, and not the start of a text selection
document.addEventListener('mousedown', (e) => { if (e.button === 0 && !(e.target as Element).closest(TEXT)) e.preventDefault(); });

document.querySelectorAll<HTMLDetailsElement>('details.tech').forEach(disclosure);
// The positions of the chapters change with the height of the page
let height = root.scrollHeight, later = 0;
new ResizeObserver(() => { if (root.scrollHeight === height) return; height = root.scrollHeight; clearTimeout(later); later = window.setTimeout(() => ScrollTrigger.refresh(), 150); }).observe(document.body);
