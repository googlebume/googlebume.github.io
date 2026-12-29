import type { Content } from '../content/types';
import type { Fliers, Grid, Layer, RGB } from './grid';
import type { Pose } from './renderer';

/** What a scene knows about the screen. One unit of the field is one CSS pixel, the centre of the screen is zero, y goes up */
export interface View {
  w: number; h: number;
  /** True for one-column screens */ narrow: boolean;
  /** The free part of the screen, where the sculpture stands: centre and size */ art: { x: number; y: number; w: number; h: number };
  /** Seconds on the clock of the stage */ time: number;
  /** True with reduced motion: show the final state, without movement */ calm: boolean;
  text: Content;
}
export interface Scene {
  ground: RGB;
  /** Runs after each change of size. Make masks here */
  prepare?(g: Grid, view: View): void;
  /** Writes all targets. The layer is not clean: start with `l.clear(ground)`. `p` is the scroll 0..1 through the opening of the chapter.
   *  The pins move to the targets on springs, thus a hard change of a target is already a smooth movement */
  paint(l: Layer, g: Grid, p: number, view: View): void;
  /** The camera. All zeros look from above. Usual: tilt -0.3..-0.95, turn -0.6..0.6, zoom 0.9..1.8, x and y are the point in the centre of the screen */
  pose(p: number, view: View): Pose;
  /** Pins that leave the bed: a pure function of the scroll. `k` is the arrival of the chapter, 0..1 */
  fly?(p: number, k: number, view: View): Fliers | undefined;
  /** True while the scene moves by itself, without scroll. Keep such movements short: the page must rest */
  live?(view: View): boolean;
}
export interface Api { view: View; calm: boolean;
  /** Call after each change that the scene must show */ wake(): void;
  /** A ring that runs through the pins from a point */ ripple(x: number, y: number, power?: number): void }
export interface Chapter { scene: Scene;
  /** Buttons and counters in the text of the chapter */ mount?(section: HTMLElement, api: Api): void }
/** The camera that keeps the centre of the sculpture in the centre of the free part of the screen */
export function aim(v: View, tilt: number, roll: number, zoom: number): Pose {
  const { x, y } = v.art, up = y / Math.cos(tilt), c = Math.cos(roll), s = Math.sin(roll);
  return { tilt, turn: 0, roll, zoom, x: x - (c * x + s * up) / zoom, y: y - (c * up - s * x) / zoom };
}
