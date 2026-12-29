/** From Vidblysk UI by Serhii Duzia. A spring keeps its speed when the target changes, at any frame rate. */
export function springStep(d: number, v: number, t: number, response: number, damping: number): [number, number] {
  const w = (2 * Math.PI) / Math.max(0.001, response), z = Math.max(0, damping);
  if (Math.abs(z - 1) < 1e-5) {
    const b = v + w * d, e = Math.exp(-w * t);
    return [(d + b * t) * e, (b - w * (d + b * t)) * e];
  }
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * t), c = Math.cos(wd * t), s = Math.sin(wd * t), b = (v + z * w * d) / wd;
    return [e * (d * c + b * s), e * (-z * w * (d * c + b * s) + wd * (b * c - d * s))];
  }
  const q = w * Math.sqrt(z * z - 1), r1 = -z * w + q, r2 = -z * w - q, c2 = (v - r1 * d) / (r2 - r1), c1 = d - c2;
  const e1 = Math.exp(r1 * t), e2 = Math.exp(r2 * t);
  return [c1 * e1 + c2 * e2, c1 * r1 * e1 + c2 * r2 * e2];
}
/** The part of `over` that shows past an edge. `size` is the length of the container. */
export function rubberBand(over: number, size: number, c = 0.55): number {
  const a = Math.abs(over);
  return size <= 0 ? 0 : (Math.sign(over) * a * size * c) / (size + c * a);
}
/** A number on a spring */
export class Spring {
  value: number; velocity = 0; target: number;
  constructor(value: number, public response = 0.4, public damping = 0.8) { this.value = this.target = value; }
  step(seconds: number): number {
    const [d, v] = springStep(this.value - this.target, this.velocity, Math.min(seconds, 0.064), this.response, this.damping);
    this.value = this.target + d; this.velocity = v;
    return this.value;
  }
  jump(value: number): void { this.value = this.target = value; this.velocity = 0; }
  get resting(): boolean { return Math.abs(this.value - this.target) < 0.001 && Math.abs(this.velocity) < 0.001; }
}
