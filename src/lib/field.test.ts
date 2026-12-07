import { CHANNELS } from './band';
import { GLYPHS, type FieldParams, type Grid, fieldToText, glyphIndex, makeCells, makeScratch, renderField } from './field';
import { fitTitle } from './glyphs';
import { must } from './testing';

const grid: Grid = { cols: 120, rows: 36, aspect: 1.9, res: 1 };

function run(overrides: Partial<FieldParams> = {}): { text: string; glyph: Uint8Array; tone: Uint8Array } {
  const cells = makeCells(grid);
  const scratch = makeScratch(grid);
  renderField({ grid, f: 90, channel: 'identity', delta: -1.1, strength: 0, title: null, ...overrides }, cells, scratch);
  return { text: fieldToText(cells, grid), glyph: cells.glyph, tone: cells.tone };
}

const filled = (text: string) => [...text].filter((char) => char !== ' ' && char !== '\n').length;

describe('glyph set', () => {
  it('starts with the twelve-step ramp', () => {
    expect(GLYPHS.slice(0, 12)).toBe(' .,:;-=+*#%@');
    expect(glyphIndex('@')).toBe(11);
    expect(glyphIndex('€')).toBe(0);
  });

  it('fits in one byte per cell', () => {
    expect(GLYPHS.length).toBeLessThan(255);
  });
});

describe('renderField', () => {
  it('is deterministic', () => {
    expect(run({ f: 2.5 }).text).toBe(run({ f: 2.5 }).text);
  });

  it('is static noise far from any signal, and the static changes as the dial moves', () => {
    const a = run({ f: 2.5, strength: 0 }).text;
    const b = run({ f: 2.55, strength: 0 }).text;
    expect(filled(a)).toBeGreaterThan(300);
    expect(a).not.toBe(b);
  });

  it('only draws glyphs it knows, with valid tones', () => {
    const { glyph, tone } = run({ f: 1.9, channel: 'projects', delta: -0.1, strength: 0.7 });
    for (const g of glyph) expect(g).toBeLessThan(GLYPHS.length);
    for (const t of tone) expect(t).toBeLessThanOrEqual(3);
  });

  for (const channel of CHANNELS) {
    describe(channel.id, () => {
      const tuned = (strength: number, delta: number) =>
        run({ f: channel.pos + delta, channel: channel.id, delta, strength });

      it('settles into a clean pattern on the carrier', () => {
        const noise = run({ f: channel.pos, channel: channel.id, delta: 0, strength: 0 }).text;
        const clean = tuned(1, 0).text;
        // A locked signal is calmer than static: far fewer cells carry anything.
        expect(filled(clean)).toBeLessThan(filled(noise));
        expect(filled(clean)).toBeGreaterThan(60);
        // Every cell of the settled picture is the same on a second run.
        expect(tuned(1, 0).text).toBe(clean);
      });

      it('forms gradually: more of the pattern shows as strength grows', () => {
        const clean = tuned(1, 0).text.split('\n');
        const match = (text: string) => {
          const lines = text.split('\n');
          let same = 0;
          for (let r = 0; r < lines.length; r += 1) {
            for (let c = 0; c < (lines[r]?.length ?? 0); c += 1) {
              if (lines[r]?.[c] === clean[r]?.[c] && lines[r]?.[c] !== ' ') same += 1;
            }
          }
          return same;
        };
        const weak = match(tuned(0.15, 0).text);
        const medium = match(tuned(0.5, 0).text);
        const strong = match(tuned(0.9, 0).text);
        expect(medium).toBeGreaterThan(weak);
        expect(strong).toBeGreaterThan(medium);
      });

      it('slips sideways when detuned', () => {
        const on = tuned(0.95, 0).text;
        const off = tuned(0.95, 0.12).text;
        expect(off).not.toBe(on);
      });
    });
  }

  it('the contact signal has exactly one signal-coloured cell: the emitter', () => {
    const { tone } = run({ f: 5, channel: 'contact', delta: 0, strength: 1 });
    expect(Array.from(tone).filter((t) => t === 3)).toHaveLength(1);
  });

  it('carves the title once the signal is clean, and not before', () => {
    const title = fitTitle('LAB', grid.cols, grid.rows);
    expect(title).not.toBeNull();
    const base = { f: 3, channel: 'lab' as const, delta: 0, title };
    const early = run({ ...base, strength: 0.3 }).text;
    const locked = run({ ...base, strength: 1 }).text;
    const bars = (text: string) => [...text].filter((char) => char === '#').length;
    expect(bars(locked)).toBeGreaterThanOrEqual(must(title).on.reduce((sum, cell) => sum + cell, 0));
    expect(bars(early)).toBeLessThan(bars(locked));
  });
});

describe('the lag', () => {
  it('is the same picture as before when there is no tick, and a new roll for every tick', () => {
    const still = run({ f: 2.5 }).text;
    expect(run({ f: 2.5, tick: 0 }).text).toBe(still);
    const a = run({ f: 2.5, tick: 1 }).text;
    const b = run({ f: 2.5, tick: 2 }).text;
    expect(a).not.toBe(still);
    expect(a).not.toBe(b);
    expect(run({ f: 2.5, tick: 2 }).text).toBe(b);
    expect(filled(a)).toBeGreaterThan(300);
  });

  it('keeps a signal where it is while the static around it moves on', () => {
    const params = { f: 2.97, channel: 'lab', delta: -0.03, strength: 0.96 } as const;
    const a = run({ ...params, tick: 1 }).glyph;
    const b = run({ ...params, tick: 2 }).glyph;
    let same = 0;
    let signal = 0;
    for (let i = 0; i < a.length; i += 1) {
      if ((a[i] ?? 0) > 0 || (b[i] ?? 0) > 0) signal += 1;
      if ((a[i] ?? 0) > 0 && a[i] === b[i]) same += 1;
    }
    // Most of what is drawn is the pattern itself, which is the same whatever the roll.
    expect(same / signal).toBeGreaterThan(0.6);
  });

  it('writes only the rows it is asked for, and writes them as the whole picture would', () => {
    const params = { f: 2.5, tick: 5 } as const;
    const whole = run(params);
    const cells = makeCells(grid);
    cells.glyph.fill(77);
    cells.tone.fill(2);
    renderField({ grid, f: 2.5, channel: 'identity', delta: -1.1, strength: 0, title: null, tick: 5, rows: [10, 20] }, cells, makeScratch(grid));
    for (let r = 0; r < grid.rows; r += 1) {
      for (let c = 0; c < grid.cols; c += 1) {
        const i = r * grid.cols + c;
        if (r >= 10 && r < 20) {
          expect(cells.glyph[i]).toBe(whole.glyph[i]);
          expect(cells.tone[i]).toBe(whole.tone[i]);
        } else {
          expect(cells.glyph[i]).toBe(77);
          expect(cells.tone[i]).toBe(2);
        }
      }
    }
  });

  it('gives bands of a signal the same pattern as the whole picture', () => {
    const base = { grid, f: 1.94, channel: 'projects', delta: -0.06, strength: 0.8, title: null, tick: 3 } as const;
    const whole = makeCells(grid);
    renderField(base, whole, makeScratch(grid));
    // One scratch used for two bands in a row, as the receiver does: the pattern is kept between them.
    const scratch = makeScratch(grid);
    const parts = makeCells(grid);
    renderField({ ...base, rows: [0, 18] }, parts, scratch);
    renderField({ ...base, rows: [18, 36] }, parts, scratch);
    expect(fieldToText(parts, grid)).toBe(fieldToText(whole, grid));
  });

  it('keeps nothing once a different signal is asked for', () => {
    const scratch = makeScratch(grid);
    const a = makeCells(grid);
    const b = makeCells(grid);
    renderField({ grid, f: 1, channel: 'identity', delta: 0, strength: 1, title: null }, a, scratch);
    renderField({ grid, f: 3, channel: 'lab', delta: 0, strength: 1, title: null }, b, scratch);
    const fresh = makeCells(grid);
    renderField({ grid, f: 3, channel: 'lab', delta: 0, strength: 1, title: null }, fresh, makeScratch(grid));
    expect(fieldToText(b, grid)).toBe(fieldToText(fresh, grid));
  });
});
