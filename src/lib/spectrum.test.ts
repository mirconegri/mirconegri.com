import { BAND, CHANNELS, SPAN } from './band';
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
      const i = Math.floor(((channel.freq - BAND.min) / SPAN) * cols);
      expect(must(data[i]).peak).toBeGreaterThan(0.5);
      expect(must(data[i]).level).toBeGreaterThan(0.6);
    }
  });

  it('keeps the top row for the carriers', () => {
    const cols = 400;
    const top = must(spectrumRows(cols)[0]);
    const peaks = [...top].filter((char) => char !== ' ').length;
    // Five narrow spikes, nothing like a full row.
    expect(peaks).toBeGreaterThanOrEqual(5);
    expect(peaks).toBeLessThan(cols * 0.15);
  });

  it('is the same every time', () => {
    expect(spectrumRows(120)).toEqual(spectrumRows(120));
  });
});
