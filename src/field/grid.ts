/** The state of all pins. Scenes write a Layer (targets), the Grid moves the pins there with one spring for each pin */
export class Layer {
  /** Height of the pin in px */ readonly h: Float32Array;
  /** Colour, sRGB 0..1 */ readonly rgb: Float32Array;
  /** 0..1: how much of the photo is on the cap */ readonly photo: Float32Array;
  /** 0..1: light from inside the pin */ readonly glow: Float32Array;
  constructor(readonly n: number) { this.h = new Float32Array(n); this.rgb = new Float32Array(n * 3); this.photo = new Float32Array(n); this.glow = new Float32Array(n); }
  /** The usual start of a scene: a flat bed of one colour */
  clear(c: RGB, h = 0): void { this.h.fill(h); this.photo.fill(0); this.glow.fill(0); for (let i = 0, k = 0; i < this.n; i++) { this.rgb[k++] = c[0]; this.rgb[k++] = c[1]; this.rgb[k++] = c[2]; } }
  color(i: number, c: RGB, a = 1): void { const k = i * 3; for (let j = 0; j < 3; j++) this.rgb[k + j] = this.rgb[k + j]! + (c[j]! - this.rgb[k + j]!) * a; }
}
export type RGB = readonly [number, number, number];
export const hex = (s: string): RGB => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as unknown as RGB;
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** The same number for the same input, 0..1 */
export const noise = (i: number): number => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Pins that leave the bed. Each one has its own place in space */
export class Fliers {
  static readonly COLS = 40;
  /** x, y, height of the cap, width of the pin */ readonly at: Float32Array; /** `at` plus the movement of the bed below the pin: this is what the visitor sees */ readonly seen: Float32Array; readonly color: Uint8Array;
  constructor(readonly n: number) { /* The texture has full rows of 40 */ const size = Math.ceil(n / Fliers.COLS) * Fliers.COLS * 4; this.at = new Float32Array(size); this.seen = new Float32Array(size); this.color = new Uint8Array(size).fill(255); }
  set(i: number, x: number, y: number, z: number, size: number, c: RGB): void { const k = i * 4, a = this.at, q = this.color; a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = size; q[k] = c[0] * 255; q[k + 1] = c[1] * 255; q[k + 2] = c[2] * 255; }
}

export class Grid {
  readonly n: number;
  /** Centre of each pin. The unit is one CSS pixel, zero is the centre of the screen, y goes up */
  readonly x: Float32Array; readonly y: Float32Array;
  readonly h: Float32Array; readonly v: Float32Array;
  readonly state: Float32Array; readonly color: Uint8Array;
  readonly #c: Float32Array; readonly #dark: Float32Array;
  constructor(readonly cols: number, readonly rows: number, readonly pitch: number) {
    this.n = cols * rows; this.x = new Float32Array(this.n); this.y = new Float32Array(this.n); this.h = new Float32Array(this.n); this.v = new Float32Array(this.n);
    this.state = new Float32Array(this.n * 4); this.color = new Uint8Array(this.n * 4); this.#c = new Float32Array(this.n * 5); this.#dark = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) { this.x[i] = ((i % cols) - (cols - 1) / 2) * pitch; this.y[i] = (Math.floor(i / cols) - (rows - 1) / 2) * pitch; }
  }
  /** One step of all springs. `push` is extra height from the pointer. `held` 0..1 makes a spring hard: a pin below the hand follows at once, then it swings back. Returns false when all pins rest */
  step(dt: number, to: Layer, push: Float32Array, held: Float32Array, instant: boolean): boolean {
    const { n, h, v, state, color } = this, c = this.#c, e = instant ? 1 : 1 - Math.exp(-dt * 9); let moving = 0;
    const low = -this.pitch * 2.2, sub = Math.max(1, Math.ceil(dt / 0.0084)), s = dt / sub;
    for (let i = 0; i < n; i++) {
      const goal = Math.max(low, to.h[i]! + push[i]!);
      if (instant) { h[i] = goal; v[i] = 0; }
      else { const q2 = held[i]!, k = 190 + q2 * 760, d = 15 + q2 * 26; let a = h[i]!, b = v[i]!; for (let q = 0; q < sub; q++) { b += ((goal - a) * k - b * d) * s; a += b * s; if (a < low) { a = low; b *= -0.3; } } h[i] = a; v[i] = b; moving = Math.max(moving, Math.abs(b) * 0.2, Math.abs(goal - a)); }
      const j = i * 5, r = i * 3, w = i * 4;
      for (let q = 0; q < 3; q++) { const was = c[j + q]!; c[j + q] = was + (to.rgb[r + q]! - was) * e; }
      c[j + 3] = c[j + 3]! + (to.photo[i]! - c[j + 3]!) * e; c[j + 4] = c[j + 4]! + (to.glow[i]! - c[j + 4]!) * e;
      const left = Math.abs(to.rgb[r]! - c[j]!) + Math.abs(to.rgb[r + 1]! - c[j + 1]!) + Math.abs(to.rgb[r + 2]! - c[j + 2]!) + Math.abs(to.photo[i]! - c[j + 3]!) + Math.abs(to.glow[i]! - c[j + 4]!); if (left > 0.02) moving = Math.max(moving, 1);
      color[w] = c[j]! * 255 + 0.5; color[w + 1] = c[j + 1]! * 255 + 0.5; color[w + 2] = c[j + 2]! * 255 + 0.5; color[w + 3] = clamp(c[j + 3]!) * 255 + 0.5;
      state[w] = h[i]!; state[w + 2] = c[j + 4]!;
    }
    return moving > 0.06;
  }
  /** A free pin stands on the bed: a hill or a ring lifts it together with the bed. A pin high in the air feels less */
  carry(fly: Fliers, to: Layer, order?: Float32Array, gone = 0): void {
    const { cols, rows, pitch, h } = this, { at, seen } = fly; seen.set(at);
    for (let i = 0; i < fly.n; i++) {
      const k = i * 4, z = at[k + 2]!; if (z < -60) continue;
      const cx = at[k]! / pitch + (cols - 1) / 2, cy = at[k + 1]! / pitch + (rows - 1) / 2, a = Math.floor(cx), b = Math.floor(cy); if (a < 0 || b < 0 || a > cols - 2 || b > rows - 2) continue;
      const u = cx - a, w = cy - b, q = b * cols + a, r = q + cols;
      const move = ((h[q]! - to.h[q]!) * (1 - u) + (h[q + 1]! - to.h[q + 1]!) * u) * (1 - w) + ((h[r]! - to.h[r]!) * (1 - u) + (h[r + 1]! - to.h[r + 1]!) * u) * w;
      const out = order ? smooth(0, 1, (gone * 1.24 - order[q]!) / 0.24) : 0;
      seen[k + 2] = mix(z + move * (1 - smooth(110, 320, z)), -pitch * 4, out);
    }
  }
  /** Soft light that is too slow for the shader: dark places between high pins, and the shadows of the pins that fly */
  light(fly: Fliers | undefined): void {
    const { h, state, cols, rows, pitch } = this, dark = this.#dark; dark.fill(0);
    if (fly) for (let i = 0; i < fly.n; i++) {
      const k = i * 4, size = fly.seen[k + 3]!, z = fly.seen[k + 2]! - size * 1.2; if (z < 2) continue;
      // The light comes from the upper left. A high pin has a wide and weak shadow
      const x = fly.seen[k]! + z * 0.79, y = fly.seen[k + 1]! - z * 0.88, r = size * 0.6 + z * 0.14, power = Math.min(0.75, (0.62 * size * size) / (r * r));
      const cx = x / pitch + (cols - 1) / 2, cy = y / pitch + (rows - 1) / 2, q = r / pitch + 0.5;
      for (let b = Math.max(0, Math.ceil(cy - q)); b <= Math.min(rows - 1, cy + q); b++) for (let a = Math.max(0, Math.ceil(cx - q)); a <= Math.min(cols - 1, cx + q); a++) { const d = ((a - cx) ** 2 + (b - cy) ** 2) / (q * q); if (d < 1) dark[b * cols + a]! += power * (1 - d); }
    }
    const f = 3;
    for (let b = 0, i = 0; b < rows; b++) for (let a = 0; a < cols; a++, i++) {
      const l = a ? i - 1 : i, r = a < cols - 1 ? i + 1 : i, u = b ? i - cols : i, d = b < rows - 1 ? i + cols : i, w = i * 4;
      state[w + 3] = (h[l]! + h[r]! + h[u]! + h[d]!) / 4;
      const a0 = Math.max(0, a - f), a1 = Math.min(cols - 1, a + f), b0 = Math.max(0, b - f) * cols, b1 = Math.min(rows - 1, b + f) * cols;
      const far = (h[b0 + a0]! + h[b0 + a1]! + h[b1 + a0]! + h[b1 + a1]!) / 4 - h[i]!;
      state[w + 1] = (far > 0 ? 1 / (1 + (far / pitch) * 0.16) : 1) * (1 - Math.min(0.8, dark[i]!));
    }
  }
}
