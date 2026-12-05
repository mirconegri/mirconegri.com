import { CHANNELS } from './band';
import { GLYPHS, type FieldParams, type Grid, fieldToText, glyphIndex, makeCells, makeScratch, renderField } from './field';
import { fitTitle } from './glyphs';
import { must } from './testing';

const grid: Grid = { cols: 120, rows: 36, aspect: 1.9 };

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
    expect(run({ f: 93.2 }).text).toBe(run({ f: 93.2 }).text);
  });

  it('is static noise far from any signal, and the static changes as the dial moves', () => {
    const a = run({ f: 93.0, strength: 0 }).text;
    const b = run({ f: 93.05, strength: 0 }).text;
    expect(filled(a)).toBeGreaterThan(300);
    expect(a).not.toBe(b);
  });

  it('only draws glyphs it knows, with valid tones', () => {
    const { glyph, tone } = run({ f: 94.6, channel: 'projects', delta: -0.1, strength: 0.7 });
    for (const g of glyph) expect(g).toBeLessThan(GLYPHS.length);
    for (const t of tone) expect(t).toBeLessThanOrEqual(3);
  });

  for (const channel of CHANNELS) {
    describe(channel.id, () => {
      const tuned = (strength: number, delta: number) =>
        run({ f: channel.freq + delta, channel: channel.id, delta, strength });

      it('settles into a clean pattern on the carrier', () => {
        const noise = run({ f: channel.freq, channel: channel.id, delta: 0, strength: 0 }).text;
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
    const { tone } = run({ f: 106.4, channel: 'contact', delta: 0, strength: 1 });
    expect(Array.from(tone).filter((t) => t === 3)).toHaveLength(1);
  });

  it('carves the title once the signal is clean, and not before', () => {
    const title = fitTitle('LAB', grid.cols, grid.rows);
    expect(title).not.toBeNull();
    const base = { f: 98.3, channel: 'lab' as const, delta: 0, title };
    const early = run({ ...base, strength: 0.3 }).text;
    const locked = run({ ...base, strength: 1 }).text;
    const bars = (text: string) => [...text].filter((char) => char === '#').length;
    expect(bars(locked)).toBeGreaterThanOrEqual(must(title).on.reduce((sum, cell) => sum + cell, 0));
    expect(bars(early)).toBeLessThan(bars(locked));
  });
});
