/**
 * Small pure helpers shared by the ASCII pictures (hero mountains, the climb).
 * Everything is seeded and deterministic: same input, same picture.
 */

// Density ramp: the more ink, the brighter the cell on a dark ground.
export const RAMP = ' .,:;-=+*#%@';

export function hash(i: number, seed: number): number {
  let h = Math.imul(i | 0, 0x27d4eb2d) ^ Math.imul(seed | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function noise(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i, seed);
  const b = hash(i + 1, seed);
  return a + (b - a) * smooth(f);
}

/** Ridged fractal noise in 0..1: sharp peaks, wide saddles. */
export function ridged(x: number, seed: number): number {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let norm = 0;
  for (let octave = 0; octave < 3; octave += 1) {
    const n = 1 - Math.abs(noise(x * freq, seed + octave * 31) * 2 - 1);
    sum += n * n * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.2;
  }
  return sum / norm;
}

/** Picks a ramp character for a brightness in 0..1, with a little per-cell jitter. */
export function shade(brightness: number, jitter: number): string {
  const b = brightness * (0.82 + 0.36 * jitter);
  if (b < 0.07) return ' ';
  return RAMP[clamp(Math.round(b * (RAMP.length - 1)), 1, RAMP.length - 1)] ?? ' ';
}

/** Width of one character of the element's font, in pixels. */
export function charWidth(layer: HTMLElement): number {
  const probe = document.createElement('span');
  probe.textContent = '0'.repeat(20);
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
  layer.append(probe);
  const width = probe.getBoundingClientRect().width / 20;
  probe.remove();
  return width > 0 ? width : 7.3;
}
