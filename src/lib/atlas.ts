import { type Cells, GLYPHS, type Grid } from './field';

/**
 * Canvas 2D drawing for the field. Every glyph in every tone is drawn once into an atlas, then each cell
 * is a single drawImage from it. Nothing is drawn unless the field changed.
 */

export interface CellSize {
  /** Device pixels. */
  w: number;
  h: number;
}

export interface AtlasSpec {
  family: string;
  /** CSS pixels. */
  size: number;
  dpr: number;
  cell: CellSize;
  /** One colour per tone, dim to signal. */
  colors: readonly [string, string, string, string];
}

export function buildAtlas(spec: AtlasSpec): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  const glyphs = [...GLYPHS];
  canvas.width = glyphs.length * spec.cell.w;
  canvas.height = spec.colors.length * spec.cell.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  spec.colors.forEach((color, tone) => {
    ctx.fillStyle = color;
    // The brighter tones are bold so the pattern stands out of the static.
    ctx.font = `${tone >= 2 ? 700 : 400} ${spec.size * spec.dpr}px ${spec.family}`;
    glyphs.forEach((glyph, index) => {
      if (glyph === ' ') return;
      ctx.fillText(glyph, index * spec.cell.w, tone * spec.cell.h + spec.cell.h * 0.78);
    });
  });

  return canvas;
}

/** Fills the canvas from the cells. The caller sizes the canvas to the grid. */
export function drawCells(ctx: CanvasRenderingContext2D, atlas: HTMLCanvasElement, cells: Cells, grid: Grid, cell: CellSize): void {
  ctx.clearRect(0, 0, grid.cols * cell.w, grid.rows * cell.h);
  for (let r = 0; r < grid.rows; r += 1) {
    const y = r * cell.h;
    for (let c = 0; c < grid.cols; c += 1) {
      const i = r * grid.cols + c;
      const glyph = cells.glyph[i] ?? 0;
      if (glyph === 0) continue;
      const tone = cells.tone[i] ?? 0;
      ctx.drawImage(atlas, glyph * cell.w, tone * cell.h, cell.w, cell.h, c * cell.w, y, cell.w, cell.h);
    }
  }
}

/** Measures the advance of one character, in CSS pixels, for a font that may still be loading. */
export function measureChar(family: string, size: number, weight = 400): number {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return size * 0.612;
  ctx.font = `${weight} ${size}px ${family}`;
  const width = ctx.measureText('M').width;
  return width > 0 ? width : size * 0.612;
}
