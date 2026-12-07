import { makeCells } from './field';
import { fitGrid } from './grid';
import { layoutRoom, renderRoom, roomToText } from './room';

const mono = (size: number) => size * 0.612;

function room(w: number, h: number, dpr = 2) {
  const g = fitGrid(w, h, dpr, mono);
  const grid = { cols: g.cols, rows: g.rows, aspect: g.cell.h / g.cell.w, res: g.res };
  const css = { w: g.cell.w / g.dpr, h: g.cell.h / g.dpr };
  const layout = layoutRoom(w, h);
  const cells = makeCells(grid);
  renderRoom(grid, css, layout, cells);
  return { grid, css, layout, cells };
}

const SIZES: [number, number][] = [
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [1024, 768],
  [390, 844],
  [320, 568],
  [844, 390],
];

describe('layoutRoom', () => {
  it.each(SIZES)('keeps the whole television and the table on a %i by %i screen', (w, h) => {
    const { tw, body, hole, slab, floorY, bezel } = layoutRoom(w, h);
    expect(body.x).toBeGreaterThanOrEqual(0);
    expect(body.x + body.w).toBeLessThanOrEqual(w);
    expect(slab.x).toBeGreaterThanOrEqual(0);
    expect(slab.x + slab.w).toBeLessThanOrEqual(w);
    // Antenna tips (a fifth of the width above the cabinet) and the floor stay on screen, above the hint.
    expect(body.y - tw * 0.22).toBeGreaterThanOrEqual(0);
    expect(floorY).toBeLessThanOrEqual(h - 60);
    expect(bezel.x).toBeLessThan(hole.x);
    expect(hole.x + hole.w).toBeLessThan(body.x + body.w);
    expect(hole.y + hole.h).toBeLessThan(body.y + body.h);
  });

  it.each(SIZES)('gives the glass the shape of a tube screen on %i by %i', (w, h) => {
    const { hole } = layoutRoom(w, h);
    expect(hole.w / hole.h).toBeCloseTo(4 / 3, 5);
    expect(hole.r).toBeGreaterThan(0);
  });

  it('centres the television', () => {
    const { body } = layoutRoom(1440, 900);
    expect(body.x + body.w / 2).toBeCloseTo(720, 5);
  });

  it('makes the television as large as the screen allows, and not larger', () => {
    const wide = layoutRoom(1440, 900);
    const phone = layoutRoom(390, 844);
    expect(wide.tw).toBeGreaterThan(phone.tw);
    expect(phone.tw).toBeLessThanOrEqual(390 * 0.74 + 0.001);
  });
});

describe('renderRoom', () => {
  it('is the same room every time', () => {
    const a = room(1440, 900);
    const b = room(1440, 900);
    expect(roomToText(a.cells, a.grid)).toBe(roomToText(b.cells, b.grid));
  });

  it.each(SIZES)('draws something at every size, and leaves most of the room dark (%i by %i)', (w, h) => {
    const { cells, grid } = room(w, h);
    let filled = 0;
    for (const glyph of cells.glyph) if (glyph) filled += 1;
    const share = filled / (grid.cols * grid.rows);
    expect(share).toBeGreaterThan(0.04);
    expect(share).toBeLessThan(0.5);
  });

  it('lights one amber lamp and nothing else in the signal colour but the knob pointers', () => {
    const { cells } = room(1440, 900);
    let amber = 0;
    for (let i = 0; i < cells.glyph.length; i += 1) if (cells.glyph[i] && cells.tone[i] === 3) amber += 1;
    expect(amber).toBeGreaterThan(0);
    expect(amber).toBeLessThan(120);
  });

  it('leaves the glass free of anything bright, because the picture goes there', () => {
    const { cells, grid, css, layout } = room(1440, 900);
    const { hole } = layout;
    let bright = 0;
    let total = 0;
    for (let r = 0; r < grid.rows; r += 1) {
      for (let c = 0; c < grid.cols; c += 1) {
        const x = (c + 0.5) * css.w;
        const y = (r + 0.5) * css.h;
        // Well inside the glass, clear of its outline.
        if (x < hole.x + css.w * 3 || x > hole.x + hole.w - css.w * 3 || y < hole.y + css.h * 3 || y > hole.y + hole.h - css.h * 3) continue;
        total += 1;
        if ((cells.glyph[r * grid.cols + c] ?? 0) !== 0 && (cells.tone[r * grid.cols + c] ?? 0) > 0) bright += 1;
      }
    }
    expect(total).toBeGreaterThan(1000);
    expect(bright).toBe(0);
  });

  it('never writes outside the grid', () => {
    const { cells, grid } = room(320, 568, 1);
    expect(cells.glyph).toHaveLength(grid.cols * grid.rows);
    for (const tone of cells.tone) expect(tone).toBeLessThanOrEqual(3);
  });
});
