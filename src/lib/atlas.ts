import { type Cells, GLYPHS, type Grid } from './field';

/**
 * Canvas 2D drawing for the field. Nothing is drawn unless the field changed.
 *
 * With tens of thousands of cells, one call per cell is what costs: a frame took several times longer than
 * a frame lasts. So the normal path draws one string per row and tone (a few hundred calls), with the
 * letter spacing set so every character lands in its own cell. Where the browser cannot do that exactly,
 * the fallback draws each cell from an atlas of pre-drawn glyphs, which is slower but always right.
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
    ctx.font = fontFor(spec, tone);
    glyphs.forEach((glyph, index) => {
      if (glyph === ' ') return;
      ctx.fillText(glyph, index * spec.cell.w, tone * spec.cell.h + spec.cell.h * BASELINE);
    });
  });

  return canvas;
}

/** Fills the rows from `from` up to `to` of the canvas from the cells. The caller sizes the canvas to the grid. */
export function drawCells(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLCanvasElement,
  cells: Cells,
  grid: Grid,
  cell: CellSize,
  from = 0,
  to = grid.rows,
): void {
  ctx.clearRect(0, from * cell.h, grid.cols * cell.w, (to - from) * cell.h);
  for (let r = from; r < to; r += 1) {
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

const ASCII = new TextDecoder('utf-8');
/** One scratch line per tone, reused between rows and frames; the strings made from them are copies. */
let lines: Uint8Array[] = [];

/**
 * One string per tone for one row: the cell's character where it has that tone, a space elsewhere, so a
 * row drawn tone by tone lines up. Returns null for a tone with nothing to draw.
 */
export function rowStrings(cells: Cells, cols: number, row: number, tones = 4): (string | null)[] {
  if (lines.length !== tones || lines[0]?.length !== cols) lines = Array.from({ length: tones }, () => new Uint8Array(cols));
  const used = new Array<boolean>(tones).fill(false);
  for (const line of lines) line.fill(32);
  const base = row * cols;
  for (let c = 0; c < cols; c += 1) {
    const glyph = cells.glyph[base + c] ?? 0;
    if (glyph === 0) continue;
    const tone = Math.min(tones - 1, cells.tone[base + c] ?? 0);
    const line = lines[tone];
    if (!line) continue;
    line[c] = GLYPHS.charCodeAt(glyph);
    used[tone] = true;
  }
  return lines.map((line, tone) => (used[tone] ? ASCII.decode(line) : null));
}

export interface Painter {
  mode: 'text' | 'atlas';
  /** Fills the canvas from the cells. The caller sizes the canvas to the grid. */
  draw(cells: Cells, grid: Grid): void;
  /** Redraws only the rows from `from` up to `to`, leaving the rest of the canvas as it is. */
  drawRows(cells: Cells, grid: Grid, from: number, to: number): void;
}

/** The rows a call is really about: whole numbers, inside the grid. */
export function clampRows(grid: Grid, from: number, to: number): [number, number] {
  const a = Math.max(0, Math.min(grid.rows, Math.floor(from)));
  const b = Math.max(a, Math.min(grid.rows, Math.ceil(to)));
  return [a, b];
}

const BASELINE = 0.78;

function fontFor(spec: AtlasSpec, tone: number): string {
  // The brighter tones are bold so the pattern stands out of the static.
  return `${tone >= 2 ? 700 : 400} ${spec.size * spec.dpr}px ${spec.family}`;
}

/** True when a run of text in this canvas advances by exactly one cell per character. */
function runsOnTheGrid(ctx: CanvasRenderingContext2D, spec: AtlasSpec): boolean {
  if (!('letterSpacing' in ctx)) return false;
  for (let tone = 0; tone < spec.colors.length; tone += 1) {
    ctx.font = fontFor(spec, tone);
    ctx.letterSpacing = '0px';
    const advance = ctx.measureText('M').width;
    if (!(advance > 0)) return false;
    ctx.letterSpacing = `${spec.cell.w - advance}px`;
    const run = ctx.measureText('M'.repeat(48)).width;
    if (Math.abs(run - 48 * spec.cell.w) > 0.5) return false;
  }
  return true;
}

export function createPainter(ctx: CanvasRenderingContext2D, spec: AtlasSpec): Painter | null {
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  if (runsOnTheGrid(ctx, spec)) {
    const spacing = spec.colors.map((_, tone) => {
      ctx.font = fontFor(spec, tone);
      ctx.letterSpacing = '0px';
      return `${spec.cell.w - ctx.measureText('M').width}px`;
    });
    return {
      mode: 'text',
      draw(cells, grid) {
        paintRows(cells, grid, 0, grid.rows, false);
      },
      drawRows(cells, grid, from, to) {
        const [a, b] = clampRows(grid, from, to);
        if (b > a) paintRows(cells, grid, a, b, a > 0 || b < grid.rows);
      },
    };

    function paintRows(cells: Cells, grid: Grid, from: number, to: number, clip: boolean): void {
      const top = from * spec.cell.h;
      const height = (to - from) * spec.cell.h;
      if (clip) {
        // A band is drawn inside its own rows, so a tall glyph never leaves marks on the rows next to it.
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, top, grid.cols * spec.cell.w, height);
        ctx.clip();
      }
      ctx.clearRect(0, top, grid.cols * spec.cell.w, height);
      const fonts = spec.colors.map((_, tone) => fontFor(spec, tone));
      // Tone by tone over the rows, so the font and colour change four times a frame, not per row.
      const rows = Array.from({ length: to - from }, (_, i) => rowStrings(cells, grid.cols, from + i, spec.colors.length));
      spec.colors.forEach((color, tone) => {
        ctx.font = fonts[tone] ?? fonts[0] ?? '';
        ctx.letterSpacing = spacing[tone] ?? '0px';
        ctx.fillStyle = color;
        rows.forEach((strings, i) => {
          const text = strings[tone];
          if (text) ctx.fillText(text, 0, (from + i) * spec.cell.h + spec.cell.h * BASELINE);
        });
      });
      if (clip) ctx.restore();
    }
  }

  const atlas = buildAtlas(spec);
  if (!atlas) return null;
  return {
    mode: 'atlas',
    draw(cells, grid) {
      drawCells(ctx, atlas, cells, grid, spec.cell);
    },
    drawRows(cells, grid, from, to) {
      const [a, b] = clampRows(grid, from, to);
      if (b > a) drawCells(ctx, atlas, cells, grid, spec.cell, a, b);
    },
  };
}

/** Measures the advance of one character, in CSS pixels, for a font that may still be loading. */
export function measureChar(family: string, size: number, weight = 400): number {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return size * 0.612;
  ctx.font = `${weight} ${size}px ${family}`;
  const width = ctx.measureText('M').width;
  return width > 0 ? width : size * 0.612;
}
