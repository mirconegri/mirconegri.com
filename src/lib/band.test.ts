import { BAND, CHANNELS, MAGNET, TUNED_AT, channelById, clampPos, easeInOut, easeInOutSine, formatPos, posAtFraction, isChannelId, isTuned, jump, read, snap, unsnap } from './band';
import { must } from './testing';

describe('band', () => {
  it('keeps the five channels inside the band, in order, with room between them', () => {
    expect(CHANNELS).toHaveLength(5);
    CHANNELS.forEach((channel, index) => {
      expect(channel.n).toBe(index + 1);
      expect(channel.pos).toBeGreaterThan(BAND.min);
      expect(channel.pos).toBeLessThan(BAND.max);
      const next = CHANNELS[index + 1];
      if (next) expect(next.pos - channel.pos).toBeGreaterThan(0.9);
    });
  });

  it('knows its ids', () => {
    expect(isChannelId('lab')).toBe(true);
    expect(isChannelId('index')).toBe(false);
    expect(channelById('archive')?.n).toBe(4);
    expect(channelById('nope')).toBeUndefined();
  });

  it('clamps and formats', () => {
    expect(clampPos(-50)).toBe(BAND.min);
    expect(clampPos(500)).toBe(BAND.max);
    expect(formatPos(2.5)).toBe('2.50');
    expect(formatPos(1)).toBe('1.00');
    expect(posAtFraction(0)).toBe(BAND.min);
    expect(posAtFraction(1)).toBe(BAND.max);
    expect(posAtFraction(2)).toBe(BAND.max);
  });

  it('reads full strength on the carrier and almost none far from it', () => {
    for (const channel of CHANNELS) {
      const on = read(channel.pos);
      expect(on.channel.id).toBe(channel.id);
      expect(on.strength).toBeCloseTo(1, 6);
      expect(isTuned(on)).toBe(true);
    }
    const between = read((must(CHANNELS[0]).pos + must(CHANNELS[1]).pos) / 2);
    expect(between.strength).toBeLessThan(0.05);
    expect(isTuned(between)).toBe(false);
  });

  it('falls off smoothly with distance', () => {
    const carrier = must(CHANNELS[1]).pos;
    const strengths = [0, 0.05, 0.1, 0.2, 0.4].map((d) => read(carrier + d).strength);
    for (let i = 1; i < strengths.length; i += 1) {
      expect(must(strengths[i])).toBeLessThan(must(strengths[i - 1]));
    }
    expect(must(strengths[0])).toBeGreaterThanOrEqual(TUNED_AT);
  });

  it('snaps onto a carrier without moving the rest of the band', () => {
    const carrier = must(CHANNELS[2]).pos;
    expect(snap(carrier)).toBe(carrier);
    // Inside the detent the needle is held close to the carrier.
    expect(Math.abs(snap(carrier + MAGNET * 0.4) - carrier)).toBeLessThan(0.03);
    // At the edge of the detent and outside it, nothing changes.
    expect(snap(carrier + MAGNET)).toBeCloseTo(carrier + MAGNET, 9);
    expect(snap(carrier + 0.45)).toBe(carrier + 0.45);
    expect(snap(BAND.min)).toBe(BAND.min);
  });

  it('unsnaps to the raw position that snap shows', () => {
    const carrier = must(CHANNELS[1]).pos;
    for (const shown of [carrier, carrier + 0.04, carrier - 0.1, carrier + 0.31, carrier + 0.45, 0.7]) {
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
    const carrier = must(CHANNELS[3]).pos;
    expect(isTuned(read(snap(carrier + MAGNET * 0.5)))).toBe(true);
  });

  it('jumps to the next channel in either direction', () => {
    expect(jump(BAND.min, 1)?.id).toBe('identity');
    expect(jump(must(CHANNELS[0]).pos, 1)?.id).toBe('projects');
    expect(jump(must(CHANNELS[1]).pos, -1)?.id).toBe('identity');
    expect(jump(2.5, -1)?.id).toBe('projects');
    expect(jump(must(CHANNELS[4]).pos, 1)).toBeUndefined();
    expect(jump(must(CHANNELS[0]).pos, -1)).toBeUndefined();
  });

  it('eases from 0 to 1', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.5)).toBeCloseTo(0.5, 9);
    expect(easeInOut(-1)).toBe(0);
    expect(easeInOut(3)).toBe(1);
  });
});

describe('easeInOutSine', () => {
  it('runs from 0 to 1, symmetric, and is clamped', () => {
    expect(easeInOutSine(0)).toBe(0);
    expect(easeInOutSine(1)).toBe(1);
    expect(easeInOutSine(0.5)).toBeCloseTo(0.5, 9);
    expect(easeInOutSine(0.2) + easeInOutSine(0.8)).toBeCloseTo(1, 9);
    expect(easeInOutSine(-1)).toBe(0);
    expect(easeInOutSine(3)).toBe(1);
  });

  it('is gentler than the cubic: its fastest moment is less than twice the average speed', () => {
    const h = 1e-4;
    const peak = (easeInOutSine(0.5 + h) - easeInOutSine(0.5 - h)) / (2 * h);
    const cubic = (easeInOut(0.5 + h) - easeInOut(0.5 - h)) / (2 * h);
    expect(peak).toBeLessThan(2);
    expect(peak).toBeLessThan(cubic);
  });
});
