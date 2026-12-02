import { clamp, hash, noise, ridged, shade, smooth } from './ascii';

/**
 * The climb: a tall ASCII landscape seen through a camera that rises with `p` (0 at the
 * valley, 1 at the summit). Three ridge layers sink at different speeds (parallax), a band
 * of cloud sweeps through the middle, the sun climbs the sky and stars come out with
 * altitude. Pure and seeded: the same (cols, rows, p, t) always gives the same picture.
 * Printable ASCII only, so it sits on the same character grid as the text.
 */

export interface Scene {
  readonly cols: number;
  readonly rows: number;
  /** One string of `cols` characters per row, top row first. `t` is time in ms (twinkle, drift). */
  render(p: number, t?: number): string[];
  /** Cell of the sun's centre, for placing the glow. */
  sun(p: number): { col: number; row: number };
}

interface Body {
  /** Height of the ridge above the valley floor, in rows, per column. */
  height: number[];
  /** How much of the camera's rise this layer shows: 1 is the nearest, small is far away. */
  factor: number;
  /** Overall brightness of the layer. */
  gain: number;
  /** How quickly the layer fades with depth, as a fraction of the picture height. */
  fall: number;
  /** Characters of the ridge line: peak, rising, falling, flat. */
  edge: readonly [string, string, string, string];
  top: number[];
}

// Of the cell's height over its width: a cell is taller than it is wide.
const CELL_ASPECT = 1.8;

export function createScene(cols: number, rows: number, seed = 7): Scene {
  const units = Math.max(2, cols / 20);
  const span = rows * 1.4; // how far the camera rises, in rows

  const heights = (shift: number, scale: number, base: number, amp: number, offset: number): number[] =>
    Array.from({ length: cols }, (_, c) => rows * (base + amp * ridged((c / cols) * units * scale + offset, seed + shift)));

  const far: Body = { height: heights(40, 0.9, 0.34, 0.6, 40), factor: 0.22, gain: 0.55, fall: 0.22, edge: ['.', ':', ',', '.'], top: [] };
  const mid: Body = { height: heights(17, 1.0, 0.16, 0.85, 11), factor: 0.55, gain: 0.78, fall: 0.3, edge: ['^', '/', '\\', '-'], top: [] };
  const near: Body = { height: heights(5, 1.15, 0.08, 0.75, 0), factor: 1, gain: 1, fall: 0.36, edge: ['^', '/', '\\', '-'], top: [] };
  const bodies = [far, mid, near];

  const sunCol = Math.round(cols * 0.72);
  const sunRx = Math.max(3, Math.round(cols * 0.045));
  const sunRy = sunRx / CELL_ASPECT;
  const sun = (p: number) => ({ col: sunCol, row: Math.round(rows * (0.58 - 0.38 * smooth(clamp(p, 0, 1)))) });

  const bodyCell = (b: Body, c: number, r: number, jitter: number): string => {
    const top = b.top[c] ?? rows;
    const left = b.top[Math.max(0, c - 1)] ?? top;
    const right = b.top[Math.min(cols - 1, c + 1)] ?? top;
    const slope = right - left; // > 0: the ground falls to the right, towards the light
    const depth = r - top;

    if (depth === 0) {
      if (left > top && right > top) return b.edge[0];
      if (slope <= -1) return b.edge[1];
      if (slope >= 1) return b.edge[2];
      return b.edge[3];
    }

    const light = clamp(0.5 + slope * 0.18, 0.15, 1);
    // High peaks carry snow: extra brightness just below the ridge.
    const snow = clamp(((b.height[c] ?? 0) - rows * 0.55) / (rows * 0.3), 0, 1);
    return shade(b.gain * (light * Math.exp(-depth / (rows * b.fall)) + snow * 0.6 * Math.exp(-depth / 2.6)), jitter);
  };

  const render = (pRaw: number, t = 0): string[] => {
    const p = clamp(pRaw, 0, 1);
    const camera = p * span;
    for (const b of bodies) {
      for (let c = 0; c < cols; c += 1) {
        b.top[c] = Math.round(rows - 1 - (b.height[c] ?? 0) + camera * b.factor);
      }
    }

    // The cloud band crosses the picture between p = 0.05 and p = 0.75.
    const cloudRow = rows * 0.05 - 1 + 1.36 * rows * p;
    const cloudThick = Math.max(3, rows * 0.13);
    const drift = t * 0.0011 + p * cols * 0.35;

    const centre = sun(p);
    const twinkle = Math.floor(t / 600);
    const starDensity = 0.004 + 0.024 * smooth(clamp(p * 1.2, 0, 1));

    const lines: string[] = [];

    for (let r = 0; r < rows; r += 1) {
      let line = '';
      const inCloud = Math.abs(r - cloudRow) < cloudThick;
      const envelope = inCloud ? 1 - Math.abs(r - cloudRow) / cloudThick : 0;

      for (let c = 0; c < cols; c += 1) {
        const jitter = hash(c * 977 + r * 131, seed + 3);

        if (r >= (near.top[c] ?? rows)) {
          line += bodyCell(near, c, r, jitter);
          continue;
        }

        if (inCloud) {
          const v = 0.62 * noise(c * 0.085 + drift + r * 0.9, seed + 301) + 0.38 * noise(c * 0.21 - drift * 1.6 + r * 2.3, seed + 302);
          const value = v * (0.55 + 0.45 * envelope);
          if (value > 0.45) {
            line += value > 0.66 ? '=' : value > 0.56 ? '~' : value > 0.5 ? '-' : '.';
            continue;
          }
        }

        if (r >= (mid.top[c] ?? rows)) {
          line += bodyCell(mid, c, r, jitter);
          continue;
        }

        if (r >= (far.top[c] ?? rows)) {
          line += bodyCell(far, c, r, jitter);
          continue;
        }

        // Sky: the sun and its halo first, then stars.
        const d = Math.hypot((c - centre.col) / sunRx, (r - centre.row) / sunRy);
        if (d < 1) {
          line += shade(1.15 - d * 0.9, 0.5);
          continue;
        }
        if (d < 2.6) {
          const halo = shade(0.3 * (1 - (d - 1) / 1.6), jitter);
          if (halo !== ' ') {
            line += halo;
            continue;
          }
        }

        const starRoll = hash(c * 7919 + r * 104729, seed + 99);
        if (starRoll < starDensity * (1 - r / rows)) {
          const phase = Math.floor(hash(c * 31 + r, seed + 7) * 7);
          line += (twinkle + phase) % 5 === 0 ? '.' : '*';
        } else {
          line += ' ';
        }
      }

      lines.push(line);
    }

    return lines;
  };

  return { cols, rows, render, sun };
}

export function renderClimb(cols: number, rows: number, p: number, t = 0, seed = 7): string[] {
  return createScene(cols, rows, seed).render(p, t);
}

/** Falling snow on top of the picture. It falls slowly when idle and fast while you scroll. */
export class Snow {
  private readonly x: Float32Array;
  private readonly y: Float32Array;
  private readonly speed: Float32Array;
  private readonly phase: Float32Array;
  private time = 0;

  constructor(
    private readonly cols: number,
    private readonly rows: number,
    seed = 7,
  ) {
    const count = Math.max(12, Math.round((cols * rows) / 90));
    this.x = new Float32Array(count);
    this.y = new Float32Array(count);
    this.speed = new Float32Array(count);
    this.phase = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      this.x[i] = hash(i, seed + 11) * cols;
      this.y[i] = hash(i, seed + 12) * rows;
      this.speed[i] = 0.6 + hash(i, seed + 13) * 0.9;
      this.phase[i] = hash(i, seed + 14) * Math.PI * 2;
    }
  }

  /** `dt` in seconds, `energy` from 0 (idle) to 1 (fast scrolling). */
  update(dt: number, energy: number): void {
    this.time += dt;
    const fall = 1.2 + 28 * clamp(energy, 0, 1);
    for (let i = 0; i < this.x.length; i += 1) {
      this.y[i] = (this.y[i] ?? 0) + fall * (this.speed[i] ?? 1) * dt;
      this.x[i] = (this.x[i] ?? 0) + (Math.sin(this.time * 1.3 + (this.phase[i] ?? 0)) * 1.1 + energy * 2.5) * dt;
      if ((this.y[i] ?? 0) >= this.rows) {
        this.y[i] = 0;
        this.x[i] = hash(i + Math.floor(this.time * 10), 21) * this.cols;
      }
      if ((this.x[i] ?? 0) >= this.cols) this.x[i] = (this.x[i] ?? 0) - this.cols;
      if ((this.x[i] ?? 0) < 0) this.x[i] = (this.x[i] ?? 0) + this.cols;
    }
  }

  /** Writes the flakes into the rows. Higher up there is more snow. */
  apply(lines: string[], p: number): string[] {
    const active = Math.floor(this.x.length * smooth(clamp(p * 1.4, 0, 1)));
    const out = lines.slice();
    for (let i = 0; i < active; i += 1) {
      const row = Math.floor(this.y[i] ?? 0);
      const col = Math.floor(this.x[i] ?? 0);
      const text = out[row];
      if (text === undefined || col < 0 || col >= text.length) continue;
      out[row] = text.slice(0, col) + ((this.speed[i] ?? 1) > 1.15 ? '*' : '.') + text.slice(col + 1);
    }
    return out;
  }
}
