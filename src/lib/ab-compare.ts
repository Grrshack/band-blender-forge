/** A/B take compare: level matching and shared playhead maths. Pure, so it can be tested. */

/** Root-mean-square level of one or more channels of samples. */
export function rms(channels: Float32Array[]): number {
  let sum = 0;
  let n = 0;
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i++) {
      const v = ch[i] ?? 0;
      sum += v * v;
    }
    n += ch.length;
  }
  return n ? Math.sqrt(sum / n) : 0;
}

/**
 * Gains that make two takes equally loud, so the louder one doesn't win by volume alone.
 * Only turns the louder take down (never boosts, which could clip). Silent input stays at 1.
 */
export function matchGains(rmsA: number, rmsB: number): { a: number; b: number } {
  if (rmsA <= 0 || rmsB <= 0) return { a: 1, b: 1 };
  if (rmsA > rmsB) return { a: rmsB / rmsA, b: 1 };
  return { a: 1, b: rmsA / rmsB };
}

/** Where to start the other take when switching: same position, clamped inside its length. */
export function switchOffset(position: number, otherDuration: number): number {
  if (!(otherDuration > 0)) return 0;
  return Math.min(Math.max(0, position), Math.max(0, otherDuration - 0.05));
}

/** Gain in decibels, for the label ("-3.2 dB"). */
export const toDb = (g: number) => (g > 0 ? 20 * Math.log10(g) : -Infinity);
