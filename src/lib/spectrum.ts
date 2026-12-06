import { BAND, CHANNELS, SIGMA, SPAN, TUNED_AT } from './band';

/**
 * The strip of spectrum above the scale: three rows of text showing where the carriers are.
 * Drawn once per layout. It is the clue that there is something to find, and a rough "warmer, colder".
 */

export const SPECTRUM_ROWS = 3;

function hash(i: number, seed: number): number {
  let h = Math.imul(i | 0, 0x27d4eb2d) ^ Math.imul(seed | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export interface Bin {
  /** 0 to 1. */
  level: number;
  /** How much of the level is a carrier rather than the noise floor. */
  peak: number;
}

export function bins(cols: number): Bin[] {
  const out: Bin[] = [];
  for (let i = 0; i < cols; i += 1) {
    const f = BAND.min + ((i + 0.5) / cols) * SPAN;
    let peak = 0;
    let skirt = 0;
    for (const channel of CHANNELS) {
      const d = f - channel.pos;
      // The peak is the receiver's own strength curve, so a spike stands exactly where the signal comes in.
      peak = Math.max(peak, Math.exp(-((d / SIGMA) ** 2)));
      skirt = Math.max(skirt, 0.5 * Math.exp(-((d / (SIGMA * 1.8)) ** 2)));
    }
    const floor = 0.06 + 0.26 * hash(i, 3) + (hash(i, 8) > 0.94 ? 0.3 : 0);
    // Full height exactly where the receiver says a signal is found; below that, never taller than the shoulder.
    const level = peak >= TUNED_AT ? 1 : Math.max(floor, skirt, Math.min(0.66, peak));
    out.push({ level, peak });
  }
  return out;
}

/** Top row first. */
export function spectrumRows(cols: number): string[] {
  const data = bins(cols);
  const rows: string[] = [];
  for (let r = 0; r < SPECTRUM_ROWS; r += 1) {
    const need = SPECTRUM_ROWS - r;
    let line = '';
    for (const bin of data) {
      const height = Math.min(SPECTRUM_ROWS, Math.max(1, Math.ceil(bin.level * SPECTRUM_ROWS)));
      if (height < need) line += ' ';
      else if (height === need) line += bin.peak > 0.5 ? '^' : '.';
      else line += bin.peak > 0.4 ? '|' : ':';
    }
    rows.push(line);
  }
  return rows;
}
