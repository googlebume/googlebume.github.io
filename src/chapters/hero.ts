import { clamp, hex, smooth, type Grid } from '../field/grid';
import type { Chapter, View } from '../field/types';

const ground = hex('#abaeb3');
let depth: { w: number; h: number; d: Uint8ClampedArray } | undefined, relief = new Float32Array(0), reach = new Float32Array(0);
/** The place of the photo on the bed: left, bottom, width, height. The face stands in the free part of the screen */
export function photoRect(v: View): [number, number, number, number] {
  const h = v.narrow ? Math.min(v.h * 0.86, v.w * 1.9) : v.h * 1.3, w = h * 0.7467, face = v.narrow ? [0, v.h * 0.27] : [v.w * 0.22, v.h * 0.09];
  // The centre of the face is at 47.5 % of the width and 49 % of the height of the photo
  return [face[0]! - w * 0.475, face[1]! - h * 0.51, w, h];
}
export function setDepth(img: ImageBitmap): void { const c = new OffscreenCanvas(img.width, img.height).getContext('2d')!; c.drawImage(img, 0, 0); depth = { w: img.width, h: img.height, d: c.getImageData(0, 0, img.width, img.height).data }; }
function prepare(g: Grid, v: View): void {
  relief = new Float32Array(g.n); reach = new Float32Array(g.n); const [x0, y0, w, h] = photoRect(v), top = v.h * 0.2;
  for (let i = 0; i < g.n; i++) {
    const u = clamp((g.x[i]! - x0) / w), t = 1 - clamp((g.y[i]! - y0) / h); reach[i] = Math.hypot(g.x[i]! - x0 - w * 0.475, g.y[i]! - y0 - h * 0.44);
    if (depth) relief[i] = Math.pow(depth.d[(Math.round(t * (depth.h - 1)) * depth.w + Math.round(u * (depth.w - 1))) * 4]! / 255, 1.25) * top;
  }
}
export const hero: Chapter = {
  scene: {
    ground, prepare,
    paint(l, g, _p, v) {
      l.clear(ground);
      for (let i = 0; i < g.n; i++) {
        const d = reach[i]!, up = v.calm ? 1 : smooth(0, 0.4, v.time - d / 2600);
        l.photo[i] = depth ? 1 : 0; l.h[i] = relief[i]! * up;
      }
    },
    // A phone shows the face for longer: the camera goes down less, and the face keeps its form
    pose: (p, v) => ({ tilt: -0.1 - p * (v.narrow ? 0.3 : 0.72), turn: (v.narrow ? -0.12 : -0.2) + p * (v.narrow ? 0.3 : 0.62), roll: 0, zoom: 1.02 + p * (v.narrow ? 0.12 : 0.28), x: p * v.w * 0.08, y: p * v.h * (v.narrow ? 0.03 : 0.1) }),
    live: (v) => v.time < 1.2,
  },
};
