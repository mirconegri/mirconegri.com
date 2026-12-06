import { CHANNELS } from './band';
import { LETTER_H, LETTER_W, fitTitle, hasGlyph, rasterText } from './glyphs';
import { must } from './testing';

describe('block font', () => {
  it('has every letter the titles need, in both languages', () => {
    for (const channel of CHANNELS) {
      for (const title of Object.values(channel.title)) {
        for (const letter of title) expect(hasGlyph(letter)).toBe(true);
      }
    }
  });

  it('draws a letter on a 5 by 5 grid and scales it', () => {
    const one = rasterText('T');
    expect(one.w).toBe(LETTER_W);
    expect(one.h).toBe(LETTER_H);
    // The top bar of the T is solid.
    expect(Array.from(one.on.slice(0, 5))).toEqual([1, 1, 1, 1, 1]);
    // The stem is the middle column below it.
    expect(one.on[1 * 5 + 2]).toBe(1);
    expect(one.on[1 * 5 + 0]).toBe(0);

    const big = rasterText('T', 2, 3);
    expect(big.w).toBe(10);
    expect(big.h).toBe(15);
    const lit = (mask: { on: Uint8Array }) => mask.on.reduce((sum, cell) => sum + cell, 0);
    expect(lit(big)).toBe(lit(one) * 6);
  });

  it('separates letters by one blank column', () => {
    const mask = rasterText('II');
    expect(mask.w).toBe(LETTER_W * 2 + 1);
    // Column 5 is the gap between the letters.
    for (let y = 0; y < mask.h; y += 1) expect(mask.on[y * mask.w + LETTER_W]).toBe(0);
  });

  it('fits the title as large as the field allows, and gives up when it cannot', () => {
    const wide = fitTitle('LAB', 160, 40);
    const small = fitTitle('LAB', 60, 20);
    expect(wide).not.toBeNull();
    expect(small).not.toBeNull();
    expect(must(wide).w).toBeGreaterThan(must(small).w);
    expect(must(wide).w).toBeLessThanOrEqual(160 * 0.72);
    expect(fitTitle('PROJECTS', 30, 30)).toBeNull();
    expect(fitTitle('', 100, 40)).toBeNull();
  });

  it('never draws a letter taller than the cap, however much room there is', () => {
    const capped = must(fitTitle('LAB', 600, 200, 2, 4));
    expect(capped.h).toBe(LETTER_H * 4);
    const free = must(fitTitle('LAB', 600, 200, 2, 16));
    expect(free.h).toBeGreaterThan(capped.h);
  });
});
