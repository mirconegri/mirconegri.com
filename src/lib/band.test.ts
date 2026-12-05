import { BAND, CHANNELS, MAGNET, TUNED_AT, channelById, clampFreq, easeInOut, formatFreq, freqAtFraction, isChannelId, isTuned, jump, read, snap, unsnap } from './band';
import { must } from './testing';

describe('band', () => {
  it('keeps the five signals inside the band, in order, with room between them', () => {
    expect(CHANNELS).toHaveLength(5);
    CHANNELS.forEach((channel, index) => {
      expect(channel.n).toBe(index + 1);
      expect(channel.freq).toBeGreaterThan(BAND.min);
      expect(channel.freq).toBeLessThan(BAND.max);
      const next = CHANNELS[index + 1];
      if (next) expect(next.freq - channel.freq).toBeGreaterThan(2);
    });
  });

  it('knows its ids', () => {
    expect(isChannelId('lab')).toBe(true);
    expect(isChannelId('index')).toBe(false);
    expect(channelById('archive')?.n).toBe(4);
    expect(channelById('nope')).toBeUndefined();
  });

  it('clamps and formats', () => {
    expect(clampFreq(50)).toBe(BAND.min);
    expect(clampFreq(500)).toBe(BAND.max);
    expect(formatFreq(91.1)).toBe('91.10');
    expect(freqAtFraction(0)).toBe(BAND.min);
    expect(freqAtFraction(1)).toBe(BAND.max);
    expect(freqAtFraction(2)).toBe(BAND.max);
  });

  it('reads full strength on the carrier and almost none far from it', () => {
    for (const channel of CHANNELS) {
      const on = read(channel.freq);
      expect(on.channel.id).toBe(channel.id);
      expect(on.strength).toBeCloseTo(1, 6);
      expect(isTuned(on)).toBe(true);
    }
    const between = read((must(CHANNELS[0]).freq + must(CHANNELS[1]).freq) / 2);
    expect(between.strength).toBeLessThan(0.001);
    expect(isTuned(between)).toBe(false);
  });

  it('falls off smoothly with distance', () => {
    const carrier = must(CHANNELS[1]).freq;
    const strengths = [0, 0.1, 0.2, 0.4, 0.8].map((d) => read(carrier + d).strength);
    for (let i = 1; i < strengths.length; i += 1) {
      expect(must(strengths[i])).toBeLessThan(must(strengths[i - 1]));
    }
    expect(must(strengths[0])).toBeGreaterThanOrEqual(TUNED_AT);
  });

  it('snaps onto a carrier without moving the rest of the band', () => {
    const carrier = must(CHANNELS[2]).freq;
    expect(snap(carrier)).toBe(carrier);
    // Inside the detent the needle is held close to the carrier.
    expect(Math.abs(snap(carrier + MAGNET * 0.4) - carrier)).toBeLessThan(0.03);
    // At the edge of the detent and outside it, nothing changes.
    expect(snap(carrier + MAGNET)).toBeCloseTo(carrier + MAGNET, 9);
    expect(snap(carrier + 1.5)).toBe(carrier + 1.5);
    expect(snap(88)).toBe(88);
  });

  it('unsnaps to the raw position that snap shows', () => {
    const carrier = must(CHANNELS[1]).freq;
    for (const shown of [carrier, carrier + 0.04, carrier - 0.1, carrier + 0.31, carrier + 0.8, 89.2]) {
      expect(snap(unsnap(shown))).toBeCloseTo(shown, 9);
    }
  });

  it('keeps snap monotonic, so dragging never goes backwards', () => {
    let previous = Number.NEGATIVE_INFINITY;
    for (let f = BAND.min; f <= BAND.max; f += 0.01) {
      const value = snap(f);
      expect(value).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = value;
    }
  });

  it('a snapped position next to a carrier counts as tuned', () => {
    const carrier = must(CHANNELS[3]).freq;
    expect(isTuned(read(snap(carrier + MAGNET * 0.5)))).toBe(true);
  });

  it('jumps to the next signal in either direction', () => {
    expect(jump(88, 1)?.id).toBe('identity');
    expect(jump(must(CHANNELS[0]).freq, 1)?.id).toBe('projects');
    expect(jump(must(CHANNELS[1]).freq, -1)?.id).toBe('identity');
    expect(jump(97, -1)?.id).toBe('projects');
    expect(jump(must(CHANNELS[4]).freq, 1)).toBeUndefined();
    expect(jump(must(CHANNELS[0]).freq, -1)).toBeUndefined();
  });

  it('eases from 0 to 1', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.5)).toBeCloseTo(0.5, 9);
    expect(easeInOut(-1)).toBe(0);
    expect(easeInOut(3)).toBe(1);
  });
});
