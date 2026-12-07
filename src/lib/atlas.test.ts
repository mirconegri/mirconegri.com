import { clampRows, rowStrings } from './atlas';
import { glyphIndex, makeCells } from './field';
import { must } from './testing';

describe('rowStrings', () => {
  const grid = { cols: 8, rows: 2, aspect: 2, res: 1 };

  it('keeps every character in its own column, one string per tone', () => {
    const cells = makeCells(grid);
    const put = (c: number, r: number, char: string, tone: number) => {
      cells.glyph[r * grid.cols + c] = glyphIndex(char);
      cells.tone[r * grid.cols + c] = tone;
    };
    put(0, 0, '#', 2);
    put(3, 0, '.', 0);
    put(4, 0, '@', 3);
    put(7, 0, '|', 0);

    const row = rowStrings(cells, grid.cols, 0, 4);
    expect(row[0]).toBe('   .   |');
    expect(row[1]).toBeNull();
    expect(row[2]).toBe('#       ');
    expect(row[3]).toBe('    @   ');
    // Layered on top of each other, the tones give back the row.
    const layers = [row[0], row[2], row[3]].map((text) => must(text));
    const merged = Array.from({ length: grid.cols }, (_, i) => layers.map((text) => text[i]).find((char) => char !== ' ') ?? ' ').join('');
    expect(merged).toBe('#  .@  |');
  });

  it('returns nothing for an empty row, and a fresh string every time', () => {
    const cells = makeCells(grid);
    expect(rowStrings(cells, grid.cols, 1, 4)).toEqual([null, null, null, null]);
    cells.glyph[0] = glyphIndex('#');
    cells.tone[0] = 1;
    const first = rowStrings(cells, grid.cols, 0, 4)[1];
    cells.glyph[0] = glyphIndex('=');
    const second = rowStrings(cells, grid.cols, 0, 4)[1];
    expect(first).toBe('#       ');
    expect(second).toBe('=       ');
  });
});

describe('clampRows', () => {
  const grid = { cols: 4, rows: 10, aspect: 2, res: 1 };

  it('keeps a band inside the grid and in order', () => {
    expect(clampRows(grid, 2, 5)).toEqual([2, 5]);
    expect(clampRows(grid, -4, 3)).toEqual([0, 3]);
    expect(clampRows(grid, 7, 40)).toEqual([7, 10]);
    expect(clampRows(grid, 8.4, 9.2)).toEqual([8, 10]);
    expect(clampRows(grid, 6, 2)).toEqual([6, 6]);
  });
});
