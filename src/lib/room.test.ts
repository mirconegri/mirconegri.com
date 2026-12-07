import { makeCells } from './field';
import { fitGrid } from './grid';
import { layoutRoom, type Rect, renderRoom, roomToText } from './room';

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

const inside = (r: Rect, w: number, h: number, slack = 0) =>
  r.x >= -slack && r.y >= -slack && r.x + r.w <= w + slack && r.y + r.h <= h + slack;

describe('layoutRoom', () => {
  it.each(SIZES)('keeps the television, the table and the lamp on a %i by %i screen', (w, h) => {
    const { tw, body, bezel, hole, slab, floorY, lamp } = layoutRoom(w, h);
    expect(inside(body, w, h)).toBe(true);
    expect(inside(slab, w, h)).toBe(true);
    // Antenna tips (a fifth of the width above the cabinet) and the floor stay on screen, above the hint.
    expect(body.y - tw * 0.22).toBeGreaterThanOrEqual(0);
    expect(floorY).toBeLessThanOrEqual(h - 40);
    // The glass sits inside the bezel, which sits inside the cabinet.
    expect(bezel.x).toBeLessThan(hole.x);
    expect(bezel.y).toBeLessThan(hole.y);
    expect(bezel.x + bezel.w).toBeGreaterThan(hole.x + hole.w);
    expect(hole.x + hole.w).toBeLessThan(body.x + body.w);
    expect(hole.y + hole.h).toBeLessThan(body.y + body.h);
    // The lamp hangs above the set, inside the picture.
    expect(lamp.rimY + lamp.shadeH).toBeLessThan(body.y);
    expect(lamp.x).toBeGreaterThan(0);
    expect(lamp.x).toBeLessThan(w);
  });

  it.each(SIZES)('gives the glass the shape of a tube screen on %i by %i', (w, h) => {
    const { hole } = layoutRoom(w, h);
    expect(hole.w / hole.h).toBeCloseTo(4 / 3, 5);
    expect(hole.r).toBeGreaterThan(0);
    expect(hole.w).toBeGreaterThan(40);
  });

  it.each(SIZES)('puts the television in a corner, never in the middle, on %i by %i', (w, h) => {
    const { body } = layoutRoom(w, h);
    const centre = body.x + body.w / 2;
    expect(centre).toBeLessThan(w * 0.42);
    // And low: its centre is in the lower half of the picture.
    expect(body.y + body.h / 2).toBeGreaterThan(h * 0.5);
  });

  it('keeps the camera well back: the set is a small part of a wide window', () => {
    const wide = layoutRoom(1920, 1080);
    expect(wide.tw).toBeLessThanOrEqual(1920 * 0.23);
    expect(wide.hole.w * wide.hole.h).toBeLessThan(1920 * 1080 * 0.05);
  });

  it('makes the set larger on a big window than on a phone, but a phone still gets a glass to tap', () => {
    const wide = layoutRoom(1440, 900);
    const phone = layoutRoom(390, 844);
    expect(wide.tw).toBeGreaterThan(phone.tw);
    expect(phone.hole.w).toBeGreaterThanOrEqual(120);
    expect(phone.tw).toBeLessThanOrEqual(390 * 0.62);
  });

  it.each(SIZES)('keeps the posters on the wall, clear of the lamp and above the set, on %i by %i', (w, h) => {
    const { posters, lamp, body } = layoutRoom(w, h);
    for (const poster of posters) {
      expect(inside(poster, w, h)).toBe(true);
      expect(poster.x + poster.w).toBeLessThan(lamp.x);
      expect(poster.y + poster.h).toBeLessThan(body.y);
    }
  });

  it('has no chair in a portrait picture, where there is no room for one', () => {
    expect(layoutRoom(390, 844).chair.w).toBe(0);
    expect(layoutRoom(1440, 900).chair.w).toBeGreaterThan(0);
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
    expect(share).toBeLessThan(0.6);
  });

  it('keeps the amber to the lamp and what it lights, not the whole room', () => {
    const { cells, grid, css, layout } = room(1440, 900);
    let amber = 0;
    let stray = 0;
    for (let r = 0; r < grid.rows; r += 1) {
      for (let c = 0; c < grid.cols; c += 1) {
        const i = r * grid.cols + c;
        if (!cells.glyph[i] || cells.tone[i] !== 3) continue;
        amber += 1;
        const x = (c + 0.5) * css.w;
        // The cone widens down to the floor; anything beyond it (but the knob pointers on the set) is a stray.
        if (Math.abs(x - layout.lamp.x) > layout.lamp.reach * 1.25 && (x < layout.body.x || x > layout.body.x + layout.body.w)) stray += 1;
      }
    }
    expect(amber).toBeGreaterThan(0);
    expect(stray).toBe(0);
    expect(amber / (grid.cols * grid.rows)).toBeLessThan(0.25);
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
    expect(total).toBeGreaterThan(400);
    expect(bright).toBe(0);
  });

  it('never writes outside the grid', () => {
    const { cells, grid } = room(320, 568, 1);
    expect(cells.glyph).toHaveLength(grid.cols * grid.rows);
    for (const tone of cells.tone) expect(tone).toBeLessThanOrEqual(3);
  });
});
