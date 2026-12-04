import { clamp, hash, noise, ridged, shade } from './ascii';
import type { Position, Sky } from './sky';

/**
 * The view south from Trento, drawn in characters: three ridges, and over them whatever the
 * sky holds at that moment (sun, moon with its real phase, stars that turn, drifting cloud).
 * Two separate pictures come out, `ground` and `air`, and they never put a character in the
 * same cell, so they can be stacked and coloured on their own. Pure and seeded.
 */

export interface Cell {
  col: number;
  row: number;
}

export interface Frame {
  ground: string[];
  air: string[];
  sun: Cell | null;
  moon: Cell | null;
}

export interface Horizon {
  readonly cols: number;
  readonly rows: number;
  /** Row where the horizon would be if the mountains were not there (altitude 0). */
  readonly line: number;
  /** Where a body at this height and bearing lands on the picture. */
  cellOf(body: Position): Cell;
  render(sky: Sky, t?: number): Frame;
}

/** Degrees of bearing across the picture, and degrees of height that fill the sky. */
export const FIELD = 200;
const REACH = 70;
// A cell is taller than it is wide.
const CELL_ASPECT = 1.8;

interface Ridge {
  height: number[];
  top: number[];
  gain: number;
  fall: number;
  edge: readonly [string, string, string, string];
}

export function createHorizon(cols: number, rows: number, seed = 7): Horizon {
  const line = Math.round(rows * 0.62);
  const units = Math.max(2, cols / 30);
  const wrap = Math.max(1, Math.round((cols * 360) / FIELD));

  const ridge = (shift: number, scale: number, base: number, amp: number, offset: number, gain: number, fall: number, edge: Ridge['edge']): Ridge => {
    const height = Array.from({ length: cols }, (_, c) => rows * (base + amp * ridged((c / cols) * units * scale + offset, seed + shift)));
    return { height, top: height.map((h) => Math.round(rows - 1 - h)), gain, fall, edge };
  };

  const far = ridge(40, 0.8, 0.26, 0.5, 40, 0.62, 0.16, ['.', ':', ',', '.']);
  const mid = ridge(17, 1.0, 0.12, 0.5, 11, 0.82, 0.2, ['^', '/', '\\', '-']);
  const near = ridge(5, 1.15, 0.04, 0.4, 0, 1, 0.24, ['^', '/', '\\', '-']);

  const cellOf = (body: Position): Cell => ({
    col: Math.round(cols * (0.5 + body.azimuth / FIELD)),
    row: Math.round(line - (body.altitude / REACH) * line * 0.8),
  });

  const sunR = Math.max(3, cols * 0.032);
  const moonR = Math.max(2.4, cols * 0.034);

  const render = (sky: Sky, t = 0): Frame => {
    const sun = cellOf(sky.sun);
    const moon = cellOf(sky.moon);
    const sunUp = sky.sun.altitude > -2.5;
    const moonUp = sky.moon.altitude > -2.5;

    // The side the light comes from decides which slopes catch it.
    const lightCol = sky.day > 0.05 || sky.warm > 0.1 ? sun.col : moonUp ? moon.col : Math.round(cols * 0.72);
    const light = clamp(sky.day + (moonUp ? 0.28 * sky.moon.lit * (1 - sky.day) : 0), 0, 1);
    const shift = Math.round(sky.turn * (360 / FIELD) * cols);
    const starDensity = 0.03 * sky.stars;
    const cloudMin = 0.5 + 0.14 * (1 - sky.day);
    const phaseAngle = 2 * Math.PI * sky.moon.cycle;
    const moonSin = Math.sin(phaseAngle);
    const moonCos = Math.cos(phaseAngle);
    const twinkle = Math.floor(t / 650);
    const drift = t * 0.0009;

    const bands = [
      { row: line * 0.3, thick: Math.max(2.5, rows * 0.08), seed: 301, speed: 1 },
      { row: line * 0.58, thick: Math.max(2.5, rows * 0.07), seed: 311, speed: 1.7 },
    ];

    const groundCell = (r: Ridge, c: number, row: number, jitter: number): string => {
      const top = r.top[c] ?? rows;
      const left = r.top[Math.max(0, c - 1)] ?? top;
      const right = r.top[Math.min(cols - 1, c + 1)] ?? top;
      const slope = right - left; // > 0: the ground falls to the right
      const depth = row - top;

      if (depth === 0) {
        if (left > top && right > top) return r.edge[0];
        if (slope <= -1) return r.edge[1];
        if (slope >= 1) return r.edge[2];
        return r.edge[3];
      }

      const face = slope * (lightCol >= c ? 1 : -1);
      const lit = clamp(0.5 + face * 0.2, 0.12, 1);
      const snow = clamp(((r.height[c] ?? 0) - rows * 0.3) / (rows * 0.16), 0, 1);
      const glow = sky.warm * (face > 0 ? 0.24 : 0.05);
      const base = r.gain * (0.17 + 0.83 * lit * light + glow) * Math.exp(-depth / (rows * r.fall));
      const caps = snow * (0.3 + 0.5 * light) * 0.6 * Math.exp(-depth / 2.6);
      return shade(base + caps * r.gain, jitter);
    };

    const skyCell = (c: number, row: number, jitter: number): string => {
      if (sunUp) {
        const d = Math.hypot((c - sun.col) / sunR, ((row - sun.row) * CELL_ASPECT) / sunR);
        if (d < 1) return shade(1.15 - d * 0.9, 0.5);
      }

      if (moonUp) {
        const u = (c - moon.col) / moonR;
        const v = ((row - moon.row) * CELL_ASPECT) / moonR;
        const q = u * u + v * v;
        if (q < 1) {
          const dot = u * moonSin - Math.sqrt(1 - q) * moonCos;
          if (dot > 0) return shade((0.4 + 0.75 * dot) * (1 - 0.55 * sky.day), 0.5);
          return q > 0.55 && sky.day < 0.6 ? '.' : ' ';
        }
      }

      for (const band of bands) {
        const gap = Math.abs(row - band.row);
        if (gap >= band.thick) continue;
        const envelope = 1 - gap / band.thick;
        const x = drift * band.speed * 40;
        const v = 0.62 * noise(c * 0.085 + x + row * 0.9, seed + band.seed) + 0.38 * noise(c * 0.21 - x * 1.6 + row * 2.3, seed + band.seed + 1);
        const value = v * (0.55 + 0.45 * envelope);
        if (value > cloudMin) return value > cloudMin + 0.2 ? '=' : value > cloudMin + 0.1 ? '~' : value > cloudMin + 0.04 ? '-' : '.';
      }

      if (sunUp) {
        const d = Math.hypot((c - sun.col) / sunR, ((row - sun.row) * CELL_ASPECT) / sunR);
        if (d < 2.6) {
          const halo = shade(0.3 * (1 - (d - 1) / 1.6), jitter);
          if (halo !== ' ') return halo;
        }
      }

      if (starDensity > 0 && row < line) {
        const sc = (((c - shift) % wrap) + wrap) % wrap;
        // A faint band of denser stars that turns with the rest.
        const band = line * (0.5 + 0.34 * Math.sin((sc / wrap) * Math.PI * 2));
        const boost = 1 + 2.2 * Math.exp(-(((row - band) / (rows * 0.1)) ** 2));
        if (hash(sc * 7919 + row * 104729, seed + 99) < starDensity * boost * (1 - 0.5 * (row / line))) {
          const roll = hash(sc * 31 + row * 17, seed + 7);
          if ((twinkle + Math.floor(roll * 7)) % 7 === 0) return '.';
          return roll < 0.16 ? '*' : roll < 0.5 ? '+' : '.';
        }
      }

      return ' ';
    };

    const ground: string[] = [];
    const air: string[] = [];

    for (let row = 0; row < rows; row += 1) {
      let g = '';
      let a = '';
      for (let c = 0; c < cols; c += 1) {
        const jitter = hash(c * 977 + row * 131, seed + 3);
        const ch =
          row >= (near.top[c] ?? rows)
            ? groundCell(near, c, row, jitter)
            : row >= (mid.top[c] ?? rows)
              ? groundCell(mid, c, row, jitter)
              : row >= (far.top[c] ?? rows)
                ? groundCell(far, c, row, jitter)
                : null;

        if (ch === null) {
          g += ' ';
          a += skyCell(c, row, jitter);
        } else {
          g += ch;
          a += ' ';
        }
      }
      ground.push(g);
      air.push(a);
    }

    return { ground, air, sun: sunUp ? sun : null, moon: moonUp ? moon : null };
  };

  return { cols, rows, line, cellOf, render };
}

/** The two layers as one picture, for the pointer glow. The ground wins where both have a character. */
export function merge(frame: Frame): string[] {
  return frame.ground.map((row, index) => {
    const above = frame.air[index] ?? '';
    let out = '';
    for (let c = 0; c < row.length; c += 1) {
      const g = row[c] ?? ' ';
      out += g !== ' ' ? g : (above[c] ?? ' ');
    }
    return out;
  });
}
