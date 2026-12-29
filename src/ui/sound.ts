import type { Cue, Device, Player } from './feel';

/** The pins as an instrument: short wooden bars, as on a marimba. There are no audio files, each sound is calculated.
 *  All notes are from one scale (D major pentatonic), thus any two sounds agree, in any order */
const SCALE = [0, 2, 4, 7, 9];
const note = (step: number): number => 146.83 * 2 ** ((Math.floor(step / 5) * 12 + SCALE[((step % 5) + 5) % 5]!) / 12);
/** One short phrase for each part of the page, in the order of the page. It goes up as the reader goes on */
const PHRASES = [[5, 8, 10], [5, 7], [6, 6, 9], [7, 10, 8], [5, 9, 12], [8, 7, 10], [6, 8, 11], [7, 9, 10, 12], [8, 10], [10, 12, 15]];

export function instrument(ctx: BaseAudioContext, device: Device): Player {
  const phone = device === 'phone', up = phone ? 5 : 0, out = ctx.createGain(), limit = ctx.createDynamicsCompressor(); out.gain.value = phone ? 0.6 : 0.5;
  limit.threshold.value = -14; limit.ratio.value = 6; limit.attack.value = 0.002; limit.release.value = 0.12; out.connect(limit).connect(ctx.destination);
  // A small room, so the pins stand on the page and not in the ear
  const length = Math.round(ctx.sampleRate * (phone ? 0.35 : 0.9)), room = ctx.createBuffer(2, length, ctx.sampleRate), hall = ctx.createConvolver(), wet = ctx.createGain(); wet.gain.value = phone ? 0.1 : 0.22;
  for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let soft = 0; for (let i = 0; i < length; i++) { soft += (Math.random() * 2 - 1 - soft) * 0.35; d[i] = soft * (1 - i / length) ** 3; } }
  hall.buffer = room; hall.connect(wet).connect(out);
  const click = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.012), ctx.sampleRate), grain = click.getChannelData(0); for (let i = 0; i < grain.length; i++) grain[i] = (Math.random() * 2 - 1) * (1 - i / grain.length) ** 4;

  /** One pin: the tone of the bar, its bright partial, and the touch of the stick */
  const pin = (step: number, power: number, x: number, after = 0, ring = 0.34): void => {
    const t = ctx.currentTime + 0.004 + after, f = note(step + up) * (1 + (Math.random() - 0.5) * 0.004), body = ctx.createGain(), side = ctx.createStereoPanner(); side.pan.value = phone ? 0 : (x - 0.5) * 1.1; body.gain.value = power; body.connect(side); side.connect(out); side.connect(hall);
    let last: OscillatorNode | undefined;
    for (const [k, part, time] of [[1, 1, ring], [3.93, 0.22, ring * 0.32], [9.2, 0.06, ring * 0.12]] as const) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(part, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0004, t + time); o.connect(g).connect(body); o.start(t); o.stop(t + time + 0.02); last ??= o;
    }
    const s = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = click; band.type = 'bandpass'; band.frequency.value = Math.min(6000, f * 5); band.Q.value = 0.8; g.gain.value = 0.5; s.connect(band).connect(g).connect(body); s.start(t);
    last!.onended = () => { body.disconnect(); side.disconnect(); };
  };
  const before = new Map<Cue, number>(), gap: Partial<Record<Cue, number>> = { pin: 0.05, step: 0.25, chapter: 0.9, ring: 0.09, select: 0.055 };
  return {
    play(cue, x, n) {
      const now = ctx.currentTime, wait = gap[cue]; if (wait && now - (before.get(cue) ?? -9) < wait) return; before.set(cue, now);
      switch (cue) {
        // A press goes down, the release springs back: a deep short sound, then a higher one
        case 'down': pin(3, 0.9, x, 0, 0.13); break;
        case 'up': pin(8, 0.6, x, 0, 0.18); break;
        case 'open': [5, 7, 8, 10].forEach((s, i) => pin(s, 0.2, x, 0.03 + i * 0.045, 0.26)); break;
        case 'close': [8, 7, 5].forEach((s, i) => pin(s, 0.17, x, 0.03 + i * 0.045, 0.2)); break;
        case 'done': pin(10, 0.3, x, 0, 0.4); pin(13, 0.3, x, 0.1, 0.6); break;
        // The ring runs through the pins to both sides
        case 'ring': pin(5, 0.5, x, 0, 0.3); for (let i = 1; i < 5; i++) pin(5 + i * 2, 0.13 / i, x + (i % 2 ? 0.12 : -0.12) * i, i * 0.055, 0.24); break;
        // The hand goes over the pins: very quiet, higher to the right
        case 'pin': pin(10 + (((n % 8) + 8) % 8), 0.16, x, 0, 0.09); break;
        // Softer and rounder than the hand on the pins
        case 'select': pin(4 + Math.min(9, Math.round(2.4 * Math.log2(1 + n / 6))) + [0, 2, 1][Math.ceil(n / 3) % 3]!, 0.24, x, 0, 0.16); break;
        case 'step': pin(8 + n, 0.2, x, 0, 0.3); pin(10 + n, 0.16, x, 0.08, 0.36); break;
        case 'chapter': PHRASES[n % PHRASES.length]!.forEach((s, i) => pin(s, 0.2, 0.35 + i * 0.12, i * 0.095, 0.62)); break;
      }
    },
  };
}
