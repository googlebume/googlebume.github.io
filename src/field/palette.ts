import { hex } from './grid';

/** One palette for the pins. The same values are in src/styles/tokens.css.
 *  Rule: split-complementary on the artist's (RYB) wheel that Adobe Color uses. Base: wine, 336 degrees (348 on that wheel).
 *  The two partners are 30 degrees from its complement: lime (85) and pine or mint (158). Blue (222) is the square partner for one chapter, and violet (308) with its orchids is the neighbour of wine for the first project */
export const C = {
  wall: hex('#abaeb3'), mist: hex('#e4e6ea'), white: hex('#f8f7f8'),
  wine: hex('#4b0f2a'), wineBed: hex('#5f1737'), wineDeep: hex('#2a0817'), rose: hex('#a8557a'), raspberry: hex('#c4185c'), blossom: hex('#f3b4cb'),
  violet: hex('#861a78'), violetBed: hex('#9d288c'), violetDeep: hex('#450a3f'), orchid: hex('#e07fc9'), magenta: hex('#c4188a'), lilac: hex('#f9c5ea'),
  lime: hex('#c3ee62'), pine: hex('#0f3a2d'), pineDeep: hex('#061f17'), mint: hex('#a4efcf'),
  blue: hex('#1d4ed0'), sky: hex('#c9dcf5'), navy: hex('#142a5c'),
} as const;
