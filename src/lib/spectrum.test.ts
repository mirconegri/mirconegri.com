import { BAND, CHANNELS, SPAN, TUNED_AT } from './band';
import { SPECTRUM_ROWS, bins, spectrumRows } from './spectrum';
import { must } from './testing';

describe('spectrum', () => {
  it('has three rows of the same length', () => {
    const rows = spectrumRows(150);
    expect(rows).toHaveLength(SPECTRUM_ROWS);
    for (const row of rows) expect(row).toHaveLength(150);
  });

  it('rises above the noise floor at every carrier', () => {
    const cols = 400;
    const data = bins(cols);
    for (const channel of CHANNELS) {
      const i = Math.floor(((channel.pos - BAND.min) / SPAN) * cols);
      expect(must(data[i]).peak).toBeGreaterThan(0.5);
      expect(must(data[i]).level).toBeGreaterThan(0.6);
    }
  });

  it('keeps the top row for the places where a channel comes in', () => {
    const cols = 400;
    const top = must(spectrumRows(cols)[0]);
    const filled = [...top].filter((char) => char !== ' ').length;
    const found = bins(cols).filter((bin) => bin.peak >= TUNED_AT).length;
    // The tall part of each spike is exactly the stretch of dial the receiver counts as tuned.
    expect(filled).toBe(found);
    expect(filled).toBeGreaterThanOrEqual(5);
    expect(filled).toBeLessThan(cols * 0.3);
  });

  it('puts every spike on its own channel, centred', () => {
    const cols = 1000;
    const top = must(spectrumRows(cols)[0]);
    for (const channel of CHANNELS) {
      const at = ((channel.pos - BAND.min) / SPAN) * cols;
      let left = Math.floor(at);
      let right = Math.floor(at);
      while (top[left - 1] !== ' ') left -= 1;
      while (top[right + 1] !== ' ') right += 1;
      expect(Math.abs((left + right) / 2 - at)).toBeLessThan(1.5);
    }
  });

  it('is the same every time', () => {
    expect(spectrumRows(120)).toEqual(spectrumRows(120));
  });
});
