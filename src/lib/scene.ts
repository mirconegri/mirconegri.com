import { FAMILY } from './grid';

/**
 * The room of the opening, as data: a picture cut into a lattice of cells, each with a colour and a level of ink.
 * `tools/room-image.py` makes the file from a reference picture; this module reads it, places it in a window,
 * paints it with characters, and works out where the glass of the television is on the screen so the live picture
 * can be fitted to it. There are two pictures: a tall one for windows that are taller than wide, and a wide one.
 */

export interface Point {
  x: number;
  y: number;
}

/** Top left, top right, bottom right, bottom left. */
export type Quad = [Point, Point, Point, Point];

export interface Scene {
  cols: number;
  rows: number;
  /** The size of the picture the cells were cut from, in its own pixels. */
  width: number;
  height: number;
  /** The glass of the television, in the picture's pixels. */
  quad: Quad;
  /** Where the window is centred when the picture is cropped, as shares of the picture (0 to 1). */
  focus: Point;
  /** CSS colours. */
  palette: string[];
  /** One byte per cell: level (0 to 7) << 5 | palette index. Zero is an empty cell. */
  cells: Uint8Array;
}

/** The characters of the ramp, one per level of ink from 1 to 7. */
export const RAMP = ['.', ':', '-', '=', '+', '*', '#'] as const;
export const LEVELS = RAMP.length;

const MAGIC = [0x52, 0x4d, 0x32]; // "RM2"
const MAX_CELLS = 400_000;
const HEADER = 3 + 8 + 16 + 4 + 1;

/** Pure: reads the data file. Returns null for anything that is not one, rather than half a room. */
export function parseScene(buffer: ArrayBuffer): Scene | null {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < HEADER || MAGIC.some((value, i) => bytes[i] !== value)) return null;
  const view = new DataView(buffer);
  const cols = view.getUint16(3, true);
  const rows = view.getUint16(5, true);
  const width = view.getUint16(7, true);
  const height = view.getUint16(9, true);
  if (!cols || !rows || !width || !height || cols * rows > MAX_CELLS) return null;
  const q = Array.from({ length: 8 }, (_, i) => view.getUint16(11 + i * 2, true));
  const quad: Quad = [
    { x: q[0] ?? 0, y: q[1] ?? 0 },
    { x: q[2] ?? 0, y: q[3] ?? 0 },
    { x: q[4] ?? 0, y: q[5] ?? 0 },
    { x: q[6] ?? 0, y: q[7] ?? 0 },
  ];
  const focus: Point = { x: Math.min(1000, view.getUint16(27, true)) / 1000, y: Math.min(1000, view.getUint16(29, true)) / 1000 };
  const count = bytes[31] ?? 0;
  if (count < 1 || count > 32 || bytes.length < HEADER + count * 3) return null;
  const palette: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const at = HEADER + i * 3;
    const hex = (n: number) => (bytes[at + n] ?? 0).toString(16).padStart(2, '0');
    palette.push(`#${hex(0)}${hex(1)}${hex(2)}`);
  }
  const total = cols * rows;
  const cells = new Uint8Array(total);
  let at = 0;
  for (let i = HEADER + count * 3; i < bytes.length; ) {
    const byte = bytes[i] ?? 0;
    if (byte === 0) {
      const run = bytes[i + 1] ?? 0;
      if (run === 0 || at + run > total) return null;
      at += run; // the array is already zero
      i += 2;
    } else {
      if (at >= total) return null;
      if ((byte & 31) >= count) return null;
      cells[at] = byte;
      at += 1;
      i += 1;
    }
  }
  if (at !== total) return null;
  return { cols, rows, width, height, quad, focus, palette, cells };
}

export interface View {
  /** CSS pixels per pixel of the picture. */
  scale: number;
  /** Where the picture's top left corner is in the window, in CSS pixels (negative when it is cropped). */
  x: number;
  y: number;
}

/** Which picture a window gets: the wide one unless the window is taller than wide. */
export type SceneKind = 'wide' | 'tall';

export function pickScene(vw: number, vh: number): SceneKind {
  return vw >= vh ? 'wide' : 'tall';
}

/** The glass may take at most this share of the window in either direction, so the set is never bigger than the window. */
export const GLASS_ROOM = 0.86;

/**
 * Pure: where the picture goes in a window. It covers the window, so there is never a band of dark at the sides (or
 * above and below): what does not fit is cropped, around the point the picture names as its focus. The one exception
 * is a window so wide or so tall that covering it would put the glass out of it; then the picture is kept at the size
 * that lets the glass fit, and the dark closes in at its edges.
 */
export function fitScene(
  scene: Pick<Scene, 'width' | 'height' | 'quad' | 'focus'>,
  vw: number,
  vh: number,
): View {
  const { width, height, quad, focus } = scene;
  const xs = quad.map((p) => p.x);
  const ys = quad.map((p) => p.y);
  const glassW = Math.max(1, Math.max(...xs) - Math.min(...xs));
  const glassH = Math.max(1, Math.max(...ys) - Math.min(...ys));
  const cover = Math.max(vw / width, vh / height);
  const scale = Math.min(cover, (vw * GLASS_ROOM) / glassW, (vh * GLASS_ROOM) / glassH);
  // Along one axis: centred on the focus, then moved only as far as it takes to keep the glass in the window, with the
  // margin the share leaves it.
  const place = (size: number, window: number, at: number, from: number, to: number) => {
    if (size <= window) return (window - size) / 2;
    const margin = (window * (1 - GLASS_ROOM)) / 2;
    const free = Math.max(margin - from * scale, Math.min(window / 2 - at * size, window - margin - to * scale));
    return Math.min(0, Math.max(window - size, free));
  };
  return {
    scale,
    x: place(width * scale, vw, focus.x, Math.min(...xs), Math.max(...xs)),
    y: place(height * scale, vh, focus.y, Math.min(...ys), Math.max(...ys)),
  };
}

/** A 3 x 3 matrix, row by row. */
export type Matrix = [number, number, number, number, number, number, number, number, number];

/** Pure: the matrix that takes a rectangle `w` by `h` at the origin onto `quad` (a projective map, so the glass can sit in perspective). */
export function rectToQuad(w: number, h: number, quad: Quad): Matrix {
  const [p0, p1, p2, p3] = quad;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const dy3 = p0.y - p1.y + p2.y - p3.y;
  let g = 0;
  let k = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
    const det = dx1 * dy2 - dy1 * dx2;
    g = (dx3 * dy2 - dy3 * dx2) / det;
    k = (dx1 * dy3 - dy1 * dx3) / det;
  }
  const a = p1.x - p0.x + g * p1.x;
  const b = p3.x - p0.x + k * p3.x;
  const d = p1.y - p0.y + g * p1.y;
  const e = p3.y - p0.y + k * p3.y;
  return [a / w, b / h, p0.x, d / w, e / h, p0.y, g / w, k / h, 1];
}

export function applyMatrix(m: Matrix, x: number, y: number): Point {
  const s = m[6] * x + m[7] * y + m[8];
  return { x: (m[0] * x + m[1] * y + m[2]) / s, y: (m[3] * x + m[4] * y + m[5]) / s };
}

export function invertMatrix(m: Matrix): Matrix {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = c * h - b * i;
  const C = b * f - c * e;
  const D = f * g - d * i;
  const E = a * i - c * g;
  const F = c * d - a * f;
  const G = d * h - e * g;
  const H = b * g - a * h;
  const I = a * e - b * d;
  const det = a * A + b * D + c * G;
  return [A / det, B / det, C / det, D / det, E / det, F / det, G / det, H / det, I / det];
}

/** The same map as a CSS `matrix3d()` argument list (column major, the z axis left alone). */
export function cssMatrix(m: Matrix): string {
  const n = (v: number) => String(Math.round(v * 1e9) / 1e9);
  return [m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, m[8]].map(n).join(',');
}

export interface Dive {
  /** Moving the middle of the glass to the middle of the window. */
  dx: number;
  dy: number;
  /** The scale that makes the glass cover the whole window, with a little to spare. */
  z: number;
  /** Scales a quarter, a half and three quarters of the way, so the move reads as steady speed and not as a late rush. */
  stops: [number, number, number];
}

function centroid(quad: Quad): Point {
  return {
    x: (quad[0].x + quad[1].x + quad[2].x + quad[3].x) / 4,
    y: (quad[0].y + quad[1].y + quad[2].y + quad[3].y) / 4,
  };
}

/** Pure: how the world moves so that `quad` (a convex four-sided glass) fills a window of `vw` by `vh`. */
export function diveTo(quad: Quad, vw: number, vh: number): Dive {
  const c = centroid(quad);
  let z = 1;
  for (let k = 0; k < 4; k += 1) {
    const a = quad[k] as Point;
    const b = quad[(k + 1) % 4] as Point;
    // The outward normal of the edge (the glass runs clockwise on the page) and how far the edge is from the middle.
    const nx = b.y - a.y;
    const ny = a.x - b.x;
    const len = Math.hypot(nx, ny) || 1;
    const dist = (nx * (a.x - c.x) + ny * (a.y - c.y)) / len;
    if (dist <= 0) continue;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        z = Math.max(z, ((nx * sx * vw) / 2 + (ny * sy * vh) / 2) / len / dist);
      }
    }
  }
  z *= 1.04;
  return { dx: vw / 2 - c.x, dy: vh / 2 - c.y, z, stops: [z ** 0.22, z ** 0.5, z ** 0.78] };
}

/** Everything the page needs to place the room and the live glass in a window. */
export interface Layout {
  view: View;
  /** The glass in the window, in CSS pixels. */
  quad: Quad;
  /** The live glass is an element of this size, mapped onto `quad` by `matrix`. */
  glassW: number;
  glassH: number;
  matrix: Matrix;
  inverse: Matrix;
  centre: Point;
  dive: Dive;
}

export function sceneLayout(scene: Scene, vw: number, vh: number): Layout {
  const view = fitScene(scene, vw, vh);
  const place = (p: Point): Point => ({ x: view.x + p.x * view.scale, y: view.y + p.y * view.scale });
  const q = scene.quad.map(place) as Quad;
  const glassW = (Math.hypot(q[1].x - q[0].x, q[1].y - q[0].y) + Math.hypot(q[2].x - q[3].x, q[2].y - q[3].y)) / 2;
  const glassH = (Math.hypot(q[3].x - q[0].x, q[3].y - q[0].y) + Math.hypot(q[2].x - q[1].x, q[2].y - q[1].y)) / 2;
  const matrix = rectToQuad(glassW, glassH, q);
  return { view, quad: q, glassW, glassH, matrix, inverse: invertMatrix(matrix), centre: centroid(q), dive: diveTo(q, vw, vh) };
}

/** Where along the glass (0 at its left edge, 1 at its right) a point of the window falls, or null when the map is degenerate. */
export function glassFraction(layout: Layout, x: number, y: number): number | null {
  const p = applyMatrix(layout.inverse, x, y);
  return Number.isFinite(p.x) ? p.x / layout.glassW : null;
}

/** How many cells in from the picture's edge the dark closes in, where the picture ends inside the window. */
export const FADE_CELLS = 24;

function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function hash(i: number, j: number): number {
  let h = Math.imul(i + 1, 73856093) ^ Math.imul(j + 1, 19349663);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Pure: whether the cell is drawn. Where an edge of the picture is inside the window the cells thin out towards it. */
export function keepCell(i: number, j: number, scene: Scene, view: View, vw: number, vh: number): boolean {
  const open = {
    left: view.x > 2,
    right: vw - (view.x + scene.width * view.scale) > 2,
    top: view.y > 2,
    bottom: vh - (view.y + scene.height * view.scale) > 2,
  };
  let t = 1;
  if (open.left) t = Math.min(t, i / FADE_CELLS);
  if (open.right) t = Math.min(t, (scene.cols - 1 - i) / FADE_CELLS);
  if (open.top) t = Math.min(t, j / FADE_CELLS);
  if (open.bottom) t = Math.min(t, (scene.rows - 1 - j) / FADE_CELLS);
  return t >= 1 || hash(i, j) < smooth(t);
}

/**
 * The marks are a character's strokes, a pixel or two wide, and a stroke that is not on the pixel grid is spread over
 * two and loses a third of its light. The colours are lifted by this much to put it back, so the room is as bright
 * as the picture it was made from.
 */
export const GAIN = 1.3;

function lift(colour: string): string {
  const v = Number.parseInt(colour.slice(1), 16);
  const r = (v >> 16) & 255;
  const g = (v >> 8) & 255;
  const b = v & 255;
  // The same factor for the three channels, as far as the brightest one allows: clipping one of them alone turns
  // the orange of the bulb yellow.
  const k = Math.min(GAIN, 255 / Math.max(r, g, b, 1));
  return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
}

/** The sprites: every level of the ramp in every colour of the palette, drawn once with the real typeface. */
function makeAtlas(scene: Scene, sw: number, sh: number): HTMLCanvasElement | null {
  const atlas = document.createElement('canvas');
  atlas.width = scene.palette.length * sw;
  atlas.height = LEVELS * sh;
  const ctx = atlas.getContext('2d');
  if (!ctx) return null;
  // The densest mark just fills the cell's height; the others are centred on their own ink.
  const size = Math.max(3, sh / 0.74);
  ctx.font = `700 ${size}px ${FAMILY}`;
  ctx.textBaseline = 'alphabetic';
  RAMP.forEach((glyph, level) => {
    const m = ctx.measureText(glyph);
    const left = m.actualBoundingBoxLeft ?? 0;
    const inkW = left + (m.actualBoundingBoxRight ?? m.width);
    const ascent = m.actualBoundingBoxAscent ?? size * 0.7;
    const inkH = ascent + (m.actualBoundingBoxDescent ?? 0);
    scene.palette.forEach((colour, k) => {
      ctx.fillStyle = lift(colour);
      ctx.fillText(glyph, k * sw + (sw - inkW) / 2 + left, level * sh + (sh - inkH) / 2 + ascent);
    });
  });
  return atlas;
}

/** Paints the room into a canvas of the window's size (in device pixels). Returns false when it could not. */
export function paintScene(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  view: View,
  dpr: number,
  vw: number,
  vh: number,
): boolean {
  const cw = (scene.width / scene.cols) * view.scale * dpr;
  const ch = (scene.height / scene.rows) * view.scale * dpr;
  const sw = Math.max(2, Math.ceil(cw));
  const sh = Math.max(2, Math.ceil(ch));
  const atlas = makeAtlas(scene, sw, sh);
  if (!atlas) return false;
  const x0 = view.x * dpr + (cw - sw) / 2;
  const y0 = view.y * dpr + (ch - sh) / 2;
  const W = vw * dpr;
  const H = vh * dpr;
  ctx.clearRect(0, 0, W, H);
  for (let j = 0; j < scene.rows; j += 1) {
    const dy = Math.round(y0 + j * ch);
    if (dy + sh < 0 || dy > H) continue;
    for (let i = 0; i < scene.cols; i += 1) {
      const code = scene.cells[j * scene.cols + i] ?? 0;
      if (code === 0) continue;
      const dx = Math.round(x0 + i * cw);
      if (dx + sw < 0 || dx > W) continue;
      if (!keepCell(i, j, scene, view, vw, vh)) continue;
      ctx.drawImage(atlas, (code & 31) * sw, ((code >> 5) - 1) * sh, sw, sh, dx, dy, sw, sh);
    }
  }
  return true;
}
