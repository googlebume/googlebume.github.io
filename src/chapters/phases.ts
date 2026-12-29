import type { Api } from '../field/types';
import { feel } from '../ui/feel';

/** Selects the line of text that agrees with the sculpture. `at` has the scroll values where the next line starts. CSS and the lines use `data-phase` */
export function phases(section: HTMLElement, api: Api, at: readonly number[], still = at.length): void {
  const lines = section.querySelectorAll<HTMLElement>('.phases li, .reading li');
  const show = (p: number): void => { const now = at.filter((x) => p >= x).length; if (section.dataset.phase === String(now)) return; const r = section.getBoundingClientRect(); if (section.dataset.phase && r.top <= 0 && r.bottom > innerHeight) feel('step', 0.6, now); section.dataset.phase = String(now); lines.forEach((l, i) => l.classList.toggle('is-on', i === now)); };
  // With reduced motion the sculpture shows one state, and `still` is its line
  if (api.calm) { show(still ? at[still - 1]! : 0); return; }
  section.addEventListener('chapter', (e) => show((e as CustomEvent<number>).detail)); show(0);
}
