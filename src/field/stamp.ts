import type { Grid } from './grid';

/** Draws with Canvas 2D in the units of the field (centre is zero, y goes up for shapes) and gives one number 0..1 for each pin.
 *  Use it in `prepare`, and not on each frame. `text` writes upright text */
export interface Pen { ctx: OffscreenCanvasRenderingContext2D; text(s: string, x: number, y: number, size: number, weight?: number, align?: CanvasTextAlign): void }
let sheet: OffscreenCanvasRenderingContext2D | undefined;
export function stamp(g: Grid, draw: (pen: Pen) => void): Float32Array {
  const k = 3, w = g.cols * k, h = g.rows * k, s = k / g.pitch;
  // One canvas for all masks of the same size
  if (sheet?.canvas.width !== w || sheet.canvas.height !== h) sheet = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
  const ctx = sheet; ctx.save(); ctx.clearRect(0, 0, w, h);
  ctx.setTransform(s, 0, 0, -s, w / 2, h / 2); ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineCap = ctx.lineJoin = 'round';
  draw({ ctx, text: (t, x, y, size, weight = 800, align = 'center') => { ctx.save(); ctx.translate(x, y); ctx.scale(1, -1); ctx.font = `${weight} ${size}px Geologica, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(t, 0, 0); ctx.restore(); } });
  ctx.restore();
  const d = ctx.getImageData(0, 0, w, h).data, out = new Float32Array(g.n);
  for (let i = 0; i < g.n; i++) { const x = (i % g.cols) * k, y = (g.rows - 1 - Math.floor(i / g.cols)) * k; let sum = 0; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) sum += d[((y + b) * w + x + a) * 4 + 3]!; out[i] = sum / (255 * k * k); }
  return out;
}
