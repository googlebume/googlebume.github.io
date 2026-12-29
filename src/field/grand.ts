import { clamp, mix, smooth } from './grid';
import { aim, type Chapter, type View } from './types';

/** A test: the same sculptures as monuments. `?grand` in the address starts it, `?grand=0` stops it. The scenes themselves do not change.
 *  To remove the test: delete this file, its lines in main.ts, and `sun` in stage.ts */
export const isGrand = (): boolean => {
  const q = new URLSearchParams(location.search).get('grand');
  try { if (q !== null) sessionStorage.grand = q === '0' ? '0' : '1'; return sessionStorage.grand === '1'; } catch { return q !== null && q !== '0'; }
};
/** Low light makes long shadows */
export const SUN = [-0.24, 0.2] as const;
interface Size { /** Height of the bed */ height: number; /** Height of the free pins */ rise: number; /** How much lower the camera is */ low: number; /** Share of the screen */ wide: number }
/** Marichka has words and people: too high, and nobody can read them */
const USUAL: Size = { height: 1.75, rise: 1.75, low: 0.2, wide: 0.56 }, CALM: Size = { height: 1.3, rise: 1, low: 0.1, wide: 0.52 }, NEAR = 1.5;
/** The free part of the screen is larger. A phone has no more width */
const wide = (v: View, share: number): View => (v.narrow ? v : Object.assign(Object.create(v) as View, { art: { x: v.w * 0.235, y: -v.h * 0.02, w: v.w * share, h: v.h * 0.96 } }));

/** `rise` is for the free pins: the people of Marichka stay people, and not towers */
function monument({ scene, mount }: Chapter, size: Size): Chapter {
  return {
    mount,
    scene: {
      ...scene,
      prepare: (g, v) => scene.prepare?.(g, wide(v, size.wide)),
      paint(l, g, p, v) { scene.paint(l, g, p, wide(v, size.wide)); for (let i = 0; i < g.n; i++) if (l.h[i]! > 0) l.h[i]! *= size.height; },
      fly: scene.fly && ((p, k, v) => { const f = scene.fly!(p, k, wide(v, size.wide)); if (f) for (let i = 2; i < f.n * 4; i += 4) if (f.at[i]! > 0) f.at[i]! *= size.rise; return f; }),
      pose(p, v) {
        // The camera starts near and low, thus the sculpture is larger than the screen. Then it goes back
        const w = wide(v, size.wide), q = scene.pose(p, w), was = aim(w, q.tilt, q.roll, q.zoom), back = smooth(0, 0.22, p), near = mix(v.narrow ? 1.2 : NEAR, 1, back);
        const to = aim(w, clamp(q.tilt - size.low - (1 - back) * 0.14, -1.02, 0), q.roll * 1.25, q.zoom * near);
        // The near sculpture grows to the right, away from the text
        const aside = v.narrow ? 0 : ((near - 1) * w.art.w * 0.62) / to.zoom;
        return { ...to, x: to.x + q.x - was.x - aside, y: to.y + q.y - was.y };
      },
    },
  };
}
export const grand = (all: Record<string, Chapter>): Record<string, Chapter> =>
  Object.fromEntries(Object.entries(all).map(([id, c]) => [id, ['hero', 'numbers', 'contact'].includes(id) ? c : monument(c, id === 'marichka' ? CALM : USUAL)]));
