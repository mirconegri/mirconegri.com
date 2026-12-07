import type { ChannelId } from './band';
import type { Mask } from './glyphs';

/**
 * The ASCII field: a pure function from the dial position to a grid of glyphs and tones.
 *
 * Off a signal it is analog static (grain, horizontal streaks, vertical bursts). Near a signal, cells
 * progressively stop showing static and show the channel's pattern instead, slipping sideways and tearing
 * like a badly held picture until the carrier is found. Nothing here moves on its own: the same inputs
 * always give the same field.
 */

/** Every glyph the field can draw. The first twelve are the brightness ramp, dark to bright. */
export const GLYPHS = ' .,:;-=+*#%@|()^<>[]{}/\\_?$&~!01';
export const RAMP_LEN = 12;

const INDEX = new Map<string, number>([...GLYPHS].map((char, i) => [char, i]));

export function glyphIndex(char: string): number {
  return INDEX.get(char) ?? 0;
}

const GLITCH = [...'#%&@$?/\\<>[]{}|~!'].map(glyphIndex);

export interface Grid {
  cols: number;
  rows: number;
  /** Cell height over cell width. */
  aspect: number;
  /**
   * How much finer the cells are than the ones every shape was first drawn for: 1 is a coarse grid, 2 has
   * four times the cells on the same screen. Shapes keep their size on screen; their detail grows with it.
   */
  res: number;
}

/** Tone 0 is the dimmest, 3 is the one signal colour. */
export interface Cells {
  glyph: Uint8Array;
  tone: Uint8Array;
}

export function makeCells(grid: Grid): Cells {
  const size = grid.cols * grid.rows;
  return { glyph: new Uint8Array(size), tone: new Uint8Array(size) };
}

/** Working memory for the pattern of the current channel, and for the static. */
export interface Scratch {
  /** Brightness 0 to 1. A value above 1.5 asks for the signal colour. */
  b: Float32Array;
  /** Glyph index, or -1 to pick one from the brightness. */
  g: Int8Array;
  /** Value noise sampled once per frame on a coarse lattice, then interpolated per cell. */
  streak: Lattice;
  burst: Lattice;
  /** Per-column and per-row positions on those lattices, and the hum of each row. */
  rowHum: Float32Array;
  /** What `b` and `g` were last filled for, so a picture that has not moved is not worked out again. */
  patternKey: string;
}

export function makeScratch(grid: Grid): Scratch {
  const size = grid.cols * grid.rows;
  const res = Math.max(1, grid.res);
  return {
    b: new Float32Array(size),
    g: new Int8Array(size),
    streak: makeLattice(grid, STREAK_X / res, STREAK_Y / res),
    burst: makeLattice(grid, BURST_X / res, BURST_Y / res),
    rowHum: new Float32Array(grid.rows),
    patternKey: '',
  };
}

export interface FieldParams {
  grid: Grid;
  /** Dial position, in channel units. */
  f: number;
  /** The nearest signal and how far the dial is from its carrier. */
  channel: ChannelId;
  delta: number;
  /** 0 to 1. */
  strength: number;
  /** The carved title, or null when the field is too small for it. */
  title: Mask | null;
  /**
   * Which roll of the static this is. 0 is the one a still picture has; counting up gives a picture that never
   * repeats, the grain and the tears of the interference moving on with every step.
   */
  tick?: number;
  /** Only these rows (from, up to but not including) are written; the others are left as they were. */
  rows?: readonly [number, number];
}

/* ---------------------------------------------------------------- noise */

function hash3(a: number, b: number, c: number): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function fade(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function vnoise(x: number, y: number, z: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const tx = fade(x - x0);
  const ty = fade(y - y0);
  const tz = fade(z - z0);
  const a = lerp(hash3(x0, y0, z0), hash3(x0 + 1, y0, z0), tx);
  const b = lerp(hash3(x0, y0 + 1, z0), hash3(x0 + 1, y0 + 1, z0), tx);
  const c = lerp(hash3(x0, y0, z0 + 1), hash3(x0 + 1, y0, z0 + 1), tx);
  const d = lerp(hash3(x0, y0 + 1, z0 + 1), hash3(x0 + 1, y0 + 1, z0 + 1), tx);
  return lerp(lerp(a, b, ty), lerp(c, d, ty), tz);
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smooth(edge0: number, edge1: number, x: number): number {
  return fade(clamp01((x - edge0) / (edge1 - edge0)));
}

function rampGlyph(b: number): number {
  return Math.min(RAMP_LEN - 1, Math.max(0, Math.floor(b * RAMP_LEN)));
}

function toneFor(b: number, lift: number): number {
  if (b > 1.5) return 3;
  const base = b < 0.3 ? 0 : b < 0.62 ? 1 : 2;
  return Math.min(2, base + lift);
}

/** Static below this brightness is left blank. */
const STATIC_FLOOR = 0.08;

/* Noise per cell on the coarse grid: how fast it changes along a row and down a column. */
const STREAK_X = 0.028;
const STREAK_Y = 1.15;
const BURST_X = 0.8;
const BURST_Y = 0.035;

/**
 * Value noise that is sampled once per frame at its lattice points and interpolated per cell.
 * The noise changes slowly from one cell to the next, so hashing eight corners for every cell is waste:
 * this does it for the few hundred lattice points a frame touches, then each cell is a few multiplications.
 */
interface Lattice {
  /** Lattice cells per grid cell, on each axis. */
  sx: number;
  sy: number;
  w: number;
  h: number;
  v: Float32Array;
  /** For every column and row: the lattice cell it falls in and how far across it. */
  x0: Int32Array;
  fx: Float32Array;
  y0: Int32Array;
  fy: Float32Array;
}

function makeLattice(grid: Grid, sx: number, sy: number): Lattice {
  const w = Math.floor((grid.cols - 1) * sx) + 3;
  const h = Math.floor((grid.rows - 1) * sy) + 3;
  const x0 = new Int32Array(grid.cols);
  const fx = new Float32Array(grid.cols);
  const y0 = new Int32Array(grid.rows);
  const fy = new Float32Array(grid.rows);
  for (let c = 0; c < grid.cols; c += 1) {
    const x = c * sx;
    x0[c] = Math.floor(x);
    fx[c] = fade(x - Math.floor(x));
  }
  for (let r = 0; r < grid.rows; r += 1) {
    const y = r * sy;
    y0[r] = Math.floor(y);
    fy[r] = fade(y - Math.floor(y));
  }
  return { sx, sy, w, h, v: new Float32Array(w * h), x0, fx, y0, fy };
}

/** Fills the lattice for one point in the third dimension. */
function sampleLattice(lat: Lattice, z: number, seed: number): void {
  const z0 = Math.floor(z);
  const tz = fade(z - z0);
  for (let y = 0; y < lat.h; y += 1) {
    for (let x = 0; x < lat.w; x += 1) {
      lat.v[y * lat.w + x] = lerp(hash3(x, y + seed, z0), hash3(x, y + seed, z0 + 1), tz);
    }
  }
}

function lattice(lat: Lattice, c: number, r: number): number {
  const x0 = lat.x0[c] ?? 0;
  const y0 = (lat.y0[r] ?? 0) * lat.w;
  const fx = lat.fx[c] ?? 0;
  const fy = lat.fy[r] ?? 0;
  const v = lat.v;
  const top = (v[y0 + x0] ?? 0) + ((v[y0 + x0 + 1] ?? 0) - (v[y0 + x0] ?? 0)) * fx;
  const below = y0 + lat.w + x0;
  const bottom = (v[below] ?? 0) + ((v[below + 1] ?? 0) - (v[below] ?? 0)) * fx;
  return top + (bottom - top) * fy;
}

/**
 * Static: grain that reshuffles with the dial, tonal streaks, short bursts, a slow hum.
 * The streaks, bursts and hum are sampled on lattices scaled by the grid's resolution, so they keep their size
 * on screen when the cells shrink; the grain is per cell, so it just gets finer.
 */
function staticAt(sc: Scratch, c: number, r: number, bucket: number): number {
  const grain = hash3(c, r, bucket) ** 4;
  // Tonal sweeps: long and thin along a row, like the ridges of a spectrogram.
  const streak = Math.max(0, lattice(sc.streak, c, r) - 0.42) * 1.5;
  // Broadband bursts: short and tall across many rows.
  const burst = Math.max(0, lattice(sc.burst, c, r) - 0.6) * 1.8;
  return grain * 0.7 + streak * 0.85 + burst * 0.7 + (sc.rowHum[r] ?? 0);
}

/* ------------------------------------------------------------- patterns */

interface Frame {
  cols: number;
  rows: number;
  cx: number;
  cy: number;
  /** Cells that make one unit horizontally and vertically, so shapes stay round whatever the cell aspect. */
  hx: number;
  hy: number;
  delta: number;
  /** The grid's resolution, and the same rounded to whole cells for things drawn a cell at a time. */
  res: number;
  unit: number;
}

function frameOf(grid: Grid, delta: number): Frame {
  const hy = grid.rows / 2;
  const res = Math.max(1, grid.res);
  return {
    cols: grid.cols,
    rows: grid.rows,
    cx: grid.cols / 2,
    cy: grid.rows / 2,
    hx: hy * grid.aspect,
    hy,
    delta,
    res,
    unit: Math.round(res),
  };
}

function put(sc: Scratch, fr: Frame, x: number, y: number, b: number, g = -1): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= fr.cols || yi >= fr.rows) return;
  const i = yi * fr.cols + xi;
  if (b >= (sc.b[i] ?? 0)) {
    sc.b[i] = b;
    sc.g[i] = g;
  }
}

/** identity: the whorl of a fingerprint, ridges around a core. */
function whorl(sc: Scratch, fr: Frame): void {
  for (let y = 0; y < fr.rows; y += 1) {
    for (let x = 0; x < fr.cols; x += 1) {
      const X = (x - fr.cx) / fr.hx;
      const Y = (y - fr.cy) / fr.hy;
      const r = Math.hypot(X, Y * 1.06);
      if (r > 1.05) continue;
      const th = Math.atan2(Y, X);
      const phase = r * 11 + Math.min(r, 0.7) * 1.15 * Math.sin(2 * th + r * 3.2) + 0.25 * Math.sin(5 * th - r * 4) * r;
      const ridge = (0.5 + 0.5 * Math.cos(phase * Math.PI * 2)) ** 3;
      const edge = clamp01((1.02 - r) / 0.14);
      const b = r < 0.045 ? 1 : ridge * edge;
      if (b > 0.04) {
        const i = y * fr.cols + x;
        sc.b[i] = b;
        sc.g[i] = -1;
      }
    }
  }
}

/** projects: a lattice of intercepted packets, each with a header bar and a payload. */
function packets(sc: Scratch, fr: Frame): void {
  const u = fr.unit;
  const bw = 13 * u;
  const bh = 4 * u;
  for (let y = 0; y < fr.rows; y += 1) {
    const gy = Math.floor(y / (bh + 1));
    const ly = y - gy * (bh + 1);
    if (ly === bh) continue;
    const off = (gy & 1) === 1 ? Math.floor((bw + 1) / 2) : 0;
    for (let x = 0; x < fr.cols; x += 1) {
      const xx = x + off;
      const gx = Math.floor(xx / (bw + 1));
      const lx = xx - gx * (bw + 1);
      if (lx === bw) continue;
      const i = y * fr.cols + x;
      const loud = hash3(gx, gy, 9) > 0.92;
      const edgeX = lx === 0 || lx === bw - 1;
      const edgeY = ly === 0 || ly === bh - 1;
      if (edgeX && edgeY) {
        sc.b[i] = 0.9;
        sc.g[i] = glyphIndex('+');
      } else if (edgeY) {
        sc.b[i] = 0.8;
        sc.g[i] = glyphIndex('-');
      } else if (edgeX) {
        sc.b[i] = 0.8;
        sc.g[i] = glyphIndex('|');
      } else if (ly <= u) {
        const len = (2 + Math.floor(hash3(gx, gy, 1) * 7)) * u;
        if (lx <= len) {
          sc.b[i] = loud ? 0.95 : 0.66;
          sc.g[i] = glyphIndex('=');
        }
      } else if (hash3(gx * 31 + lx, gy * 17 + ly, 5) < (loud ? 0.7 : 0.34)) {
        sc.b[i] = 0.18 + hash3(gx * 7 + lx, gy * 3 + ly, 6) * (loud ? 0.7 : 0.3);
      }
    }
  }
}

/** lab: an oscilloscope. Graticule, frame, and a Lissajous trace that collapses when detuned. */
function scope(sc: Scratch, fr: Frame): void {
  const halfW = 1.34 * fr.hx;
  const halfH = 0.9 * fr.hy;
  const left = Math.round(fr.cx - halfW);
  const right = Math.round(fr.cx + halfW);
  const top = Math.round(fr.cy - halfH);
  const bottom = Math.round(fr.cy + halfH);
  const stepX = 0.3 * fr.hx;
  const stepY = 0.3 * fr.hy;

  const vLines = new Set<number>();
  const hLines = new Set<number>();
  for (let k = -4; k <= 4; k += 1) vLines.add(Math.round(fr.cx + k * stepX));
  for (let k = -3; k <= 3; k += 1) hLines.add(Math.round(fr.cy + k * stepY));

  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const edgeX = x === left || x === right;
      const edgeY = y === top || y === bottom;
      if (edgeX && edgeY) put(sc, fr, x, y, 0.7, glyphIndex('+'));
      else if (edgeY) put(sc, fr, x, y, 0.55, glyphIndex('-'));
      else if (edgeX) put(sc, fr, x, y, 0.55, glyphIndex('|'));
      else if (vLines.has(x) && hLines.has(y)) put(sc, fr, x, y, 0.4, glyphIndex('+'));
      else if (vLines.has(x) || hLines.has(y)) put(sc, fr, x, y, 0.2, glyphIndex('.'));
    }
  }

  // Detuning rotates the figure out of its 3:2 shape.
  const phase = fr.delta * 5;
  const counts = new Map<number, number>();
  const points = 1600 * fr.unit;
  for (let n = 0; n < points; n += 1) {
    const t = (n / points) * Math.PI * 2;
    const X = 1.18 * Math.sin(3 * t + phase);
    const Y = 0.8 * Math.sin(2 * t);
    const xi = Math.round(fr.cx + X * fr.hx);
    const yi = Math.round(fr.cy + Y * fr.hy);
    const key = yi * fr.cols + xi;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const [key, count] of counts) {
    const xi = key % fr.cols;
    const yi = Math.floor(key / fr.cols);
    sc.b[key] = 0;
    sc.g[key] = -1;
    put(sc, fr, xi, yi, Math.min(1, 0.45 + count * 0.12));
  }
}

/** archive: a recovered page, lines of text-like strokes, another page behind it. */
function page(sc: Scratch, fr: Frame): void {
  const x0 = Math.round(fr.cx - 0.64 * fr.hx);
  const x1 = Math.round(fr.cx + 0.64 * fr.hx);
  const y0 = Math.round(fr.cy - 0.94 * fr.hy);
  const y1 = Math.round(fr.cy + 0.94 * fr.hy);

  // The page behind, offset, only where it shows.
  const back = 3 * fr.unit;
  for (let y = y0 + 1; y <= y1 + 1; y += 1) put(sc, fr, x1 + back, y, 0.3, glyphIndex('|'));
  for (let x = x0 + back; x <= x1 + back; x += 1) put(sc, fr, x, y1 + 1, 0.3, glyphIndex('-'));

  for (let x = x0; x <= x1; x += 1) {
    put(sc, fr, x, y0, 0.62, glyphIndex('-'));
    put(sc, fr, x, y1, 0.62, glyphIndex('-'));
  }
  for (let y = y0; y <= y1; y += 1) {
    put(sc, fr, x0, y, 0.62, glyphIndex('|'));
    put(sc, fr, x1, y, 0.62, glyphIndex('|'));
  }
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]] as const) put(sc, fr, x, y, 0.8, glyphIndex('+'));

  const left = x0 + 3 * fr.unit;
  const right = x1 - 3 * fr.unit;
  let line = 0;
  const u = fr.unit;
  for (let y = y0 + 2 * u; y < y1 - u; y += 2) {
    if (line === 0) {
      // The heading is as thick as a unit of the old grid.
      for (let t = 0; t < u; t += 1) {
        for (let x = left; x < left + (right - left) * 0.58; x += 1) put(sc, fr, x, y + t, 0.9, glyphIndex('#'));
      }
      y += u - 1;
      line += 1;
      continue;
    }
    if (line > 1 && hash3(line, 3, 21) < 0.16) {
      line += 1;
      continue; // paragraph break
    }
    const endsParagraph = hash3(line + 1, 3, 21) < 0.16;
    const limit = endsParagraph ? left + (right - left) * (0.25 + hash3(line, 4, 5) * 0.5) : right;
    let x = left;
    let word = 0;
    while (x < limit) {
      const length = Math.min(limit - x, (2 + Math.floor(hash3(line, word, 22) * 7)) * u);
      const glyph = glyphIndex(hash3(line, word, 23) < 0.5 ? '=' : '-');
      for (let k = 0; k < length; k += 1) put(sc, fr, x + k, y, 0.52, glyph);
      x += length + u;
      word += 1;
    }
    line += 1;
  }
}

/** contact: wavefronts spreading from an emitter. Detuning makes them drift in or out. */
function rings(sc: Scratch, fr: Frame): void {
  const spacing = 0.17;
  const cy = fr.cy + 0.12 * fr.hy;
  for (let y = 0; y < fr.rows; y += 1) {
    for (let x = 0; x < fr.cols; x += 1) {
      const X = (x - fr.cx) / fr.hx;
      const Y = (y - cy) / fr.hy;
      const r = Math.hypot(X, Y);
      if (r > 2.4) continue;
      const wave = 0.5 + 0.5 * Math.cos((r / spacing - fr.delta * 2.4) * Math.PI * 2);
      if (wave < 0.88) continue;
      const a = Math.atan2(Y, X);
      const side = Math.abs(Math.cos(a));
      let glyph: string;
      if (side > 0.87) glyph = X > 0 ? ')' : '(';
      else if (side < 0.5) glyph = Y > 0 ? '_' : '-';
      else glyph = X * Y > 0 ? '\\' : '/';
      const i = y * fr.cols + x;
      sc.b[i] = wave * clamp01(1.25 - r * 0.45);
      sc.g[i] = glyphIndex(glyph);
    }
  }
  const ex = Math.round(fr.cx);
  const ey = Math.round(cy);
  const i = ey * fr.cols + ex;
  sc.b[i] = 2;
  sc.g[i] = glyphIndex('@');
}

function preparePattern(channel: ChannelId, sc: Scratch, fr: Frame): void {
  sc.b.fill(0);
  sc.g.fill(-1);
  switch (channel) {
    case 'identity':
      whorl(sc, fr);
      break;
    case 'projects':
      packets(sc, fr);
      break;
    case 'lab':
      scope(sc, fr);
      break;
    case 'archive':
      page(sc, fr);
      break;
    case 'contact':
      rings(sc, fr);
      break;
  }
}

/* ------------------------------------------------------------ composition */

/** How far the picture slips sideways per channel of detuning, in cells of the coarse grid. */
const SLIP = 14;

export function renderField(params: FieldParams, out: Cells, scratch: Scratch): void {
  const { grid, f, strength: s, delta, title } = params;
  const { cols, rows } = grid;
  const tick = params.tick ?? 0;
  const bucket = Math.floor(f * 40) + tick * 13;
  const z = f * 3.1 + tick * 0.33;
  const rowFrom = Math.max(0, Math.min(rows, Math.floor(params.rows?.[0] ?? 0)));
  const rowTo = Math.max(rowFrom, Math.min(rows, Math.ceil(params.rows?.[1] ?? rows)));
  const locked = s >= 0.995;
  const active = s > 0.02;
  const reveal = smooth(0.06, 0.9, s);

  const fr = frameOf(grid, delta);
  if (active) {
    const key = `${params.channel}|${delta}`;
    if (scratch.patternKey !== key) {
      preparePattern(params.channel, scratch, fr);
      scratch.patternKey = key;
    }
  }
  const k = 1 / fr.res;
  const u = fr.unit;

  sampleLattice(scratch.streak, z, 0);
  sampleLattice(scratch.burst, z * 1.7 + 9, 1000);
  for (let r = 0; r < rows; r += 1) {
    // A slow band of hum rolling through the rows.
    scratch.rowHum[r] = Math.max(0, Math.sin(r * 0.31 * k + z * 2.3) - 0.55) * 0.35;
  }

  const titleX = title ? Math.floor((cols - title.w) / 2) : 0;
  const titleY = title ? Math.floor((rows - title.h) / 2) : 0;
  const titleReveal = smooth(0.5, 0.97, s);

  for (let r = rowFrom; r < rowTo; r += 1) {
    let slip = 0;
    if (active && !locked) {
      const wobble = 0.6 + vnoise(0, r * 0.25 * k, z) * 0.8;
      slip = delta * SLIP * fr.res * wobble;
      // Tears are a band of rows as tall as they were on the coarse grid.
      const band = Math.floor(r / u);
      if (hash3(band, bucket >> 1, 91) < 0.05 + 0.12 * (1 - s)) slip += (hash3(band, bucket >> 1, 92) - 0.5) * 40 * fr.res * (1 - s);
    }
    const shift = Math.round(slip);

    for (let c = 0; c < cols; c += 1) {
      const i = r * cols + c;
      const shows = active && (locked || hash3(c, r, 7) < reveal);

      if (!shows) {
        const b = staticAt(scratch, c, r, bucket);
        if (b < STATIC_FLOOR) {
          out.glyph[i] = 0;
          out.tone[i] = 0;
        } else {
          out.glyph[i] = rampGlyph(b);
          out.tone[i] = toneFor(b, 0);
        }
        continue;
      }

      const sx = c - shift;
      let b = 0;
      let g = -1;
      if (sx >= 0 && sx < cols) {
        const j = r * cols + sx;
        b = scratch.b[j] ?? 0;
        g = scratch.g[j] ?? -1;
      }

      if (title && c >= titleX - 2 * u && c < titleX + title.w + 2 * u && r >= titleY - u && r <= titleY + title.h + u - 1) {
        if (locked || hash3(c, r, 11) < titleReveal) {
          const mx = c - titleX;
          const my = r - titleY;
          const inside = mx >= 0 && mx < title.w && my >= 0 && my < title.h;
          if (inside && title.on[my * title.w + mx] === 1) {
            out.glyph[i] = glyphIndex('#');
            out.tone[i] = 2;
          } else {
            out.glyph[i] = 0;
            out.tone[i] = 0;
          }
          continue;
        }
      }

      if (b < 0.05) {
        // Settled background: almost empty, with a little dust so it is not dead.
        out.glyph[i] = hash3(c, r, 13 + tick * 7) < 0.012 ? 1 : 0;
        out.tone[i] = 0;
        continue;
      }

      let glyph = g >= 0 ? g : rampGlyph(b);
      if (!locked && hash3(c, r, bucket + 5) < (1 - s) * 0.2) {
        glyph = GLITCH[Math.floor(hash3(c, r, bucket + 6) * GLITCH.length)] ?? glyph;
      }
      out.glyph[i] = glyph;
      out.tone[i] = toneFor(b, 1);
    }
  }
}

/** A text rendering of the field, handy for tests and for debugging without a canvas. */
export function fieldToText(cells: Cells, grid: Grid): string {
  const lines: string[] = [];
  for (let r = 0; r < grid.rows; r += 1) {
    let line = '';
    for (let c = 0; c < grid.cols; c += 1) line += GLYPHS[cells.glyph[r * grid.cols + c] ?? 0] ?? ' ';
    lines.push(line);
  }
  return lines.join('\n');
}
