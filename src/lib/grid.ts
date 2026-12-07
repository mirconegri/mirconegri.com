import type { CellSize } from './atlas';

/**
 * The field is drawn in 7px type (6px on a phone): four times the cells the first version had at 14px (12px).
 * The cap keeps a very large window from asking for more cells than a frame can fill; past it the type grows a little.
 */
export const BASE_FONT = 14;
export const BASE_FONT_SMALL = 12;
export const FONT = 7;
export const FONT_SMALL = 6;
export const MAX_CELLS = 36000;
/** Narrower than this is a phone. */
export const SMALL_BELOW = 640;

/** The one typeface everything on the grid is drawn in. */
export const FAMILY = "'Space Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";

export interface Geometry {
  fontSize: number;
  /** In device pixels. */
  cell: CellSize;
  cols: number;
  rows: number;
  dpr: number;
  /** How much finer than the coarse grid every shape was first drawn for. */
  res: number;
}

/**
 * How many cells fit in a box of `width` by `height` CSS pixels, and how big each one is.
 * `charWidth(size)` is the advance of one character at that font size, in CSS pixels.
 */
export function fitGrid(width: number, height: number, devicePixelRatio: number, charWidth: (size: number) => number): Geometry {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const small = width < SMALL_BELOW;
  let fontSize = small ? FONT_SMALL : FONT;
  // A cell is 0.61 em wide by 1.2 em tall, so this many fit; if that is too many, the type grows.
  const wanted = (width * height) / (0.734 * fontSize * fontSize);
  if (wanted > MAX_CELLS) fontSize = Math.round(fontSize * Math.sqrt(wanted / MAX_CELLS) * 10) / 10;
  const cssW = charWidth(fontSize);
  const cssH = Math.round(fontSize * 1.2);
  const cell: CellSize = { w: Math.max(1, Math.round(cssW * dpr)), h: Math.max(1, Math.round(cssH * dpr)) };
  return {
    fontSize,
    cell,
    cols: Math.max(8, Math.floor((width * dpr) / cell.w)),
    rows: Math.max(4, Math.floor((height * dpr) / cell.h)),
    dpr,
    res: (small ? BASE_FONT_SMALL : BASE_FONT) / fontSize,
  };
}
