import { describe, expect, it } from 'vitest';
import { type Phase, phaseOf, skyAt } from './sky';

/** Highest the sun gets on a UTC day, scanning every five minutes. */
function noonAltitude(day: string): number {
  const start = Date.parse(`${day}T00:00:00Z`);
  let best = -90;
  for (let minute = 0; minute < 1440; minute += 5) {
    best = Math.max(best, skyAt(new Date(start + minute * 60_000)).sun.altitude);
  }
  return best;
}

describe('sun', () => {
  it('climbs about 67 degrees at the June solstice in Trento', () => {
    expect(noonAltitude('2026-06-21')).toBeGreaterThan(66.4);
    expect(noonAltitude('2026-06-21')).toBeLessThan(68.4);
  });

  it('only gets to about 20 degrees at the December solstice', () => {
    expect(noonAltitude('2026-12-21')).toBeGreaterThan(19.5);
    expect(noonAltitude('2026-12-21')).toBeLessThan(21.5);
  });

  it('is in the south at noon and in the east in the morning', () => {
    const noon = skyAt(new Date('2026-03-20T11:10:00Z'));
    expect(Math.abs(noon.sun.azimuth)).toBeLessThan(6);
    const morning = skyAt(new Date('2026-03-20T07:00:00Z'));
    expect(morning.sun.azimuth).toBeLessThan(-40);
    const evening = skyAt(new Date('2026-03-20T16:00:00Z'));
    expect(evening.sun.azimuth).toBeGreaterThan(40);
  });
});

describe('moon', () => {
  it('is dark at the new moon of 6 January 2000', () => {
    const sky = skyAt(new Date('2000-01-06T18:14:00Z'));
    expect(sky.moon.lit).toBeLessThan(0.03);
  });

  it('is full at the full moon of 21 January 2000', () => {
    const sky = skyAt(new Date('2000-01-21T04:40:00Z'));
    expect(sky.moon.lit).toBeGreaterThan(0.97);
    expect(sky.moon.cycle).toBeGreaterThan(0.47);
    expect(sky.moon.cycle).toBeLessThan(0.53);
  });

  it('is waxing a week after the new moon', () => {
    const sky = skyAt(new Date('2000-01-14T00:00:00Z'));
    expect(sky.moon.cycle).toBeGreaterThan(0.2);
    expect(sky.moon.cycle).toBeLessThan(0.3);
    expect(sky.moon.lit).toBeGreaterThan(0.4);
    expect(sky.moon.lit).toBeLessThan(0.6);
  });
});

describe('light', () => {
  it('is bright at noon and dark with stars at midnight', () => {
    const noon = skyAt(new Date('2026-06-21T11:00:00Z'));
    expect(noon.day).toBeGreaterThan(0.95);
    expect(noon.stars).toBe(0);
    expect(noon.phase).toBe('day');

    const midnight = skyAt(new Date('2026-12-21T23:00:00Z'));
    expect(midnight.day).toBe(0);
    expect(midnight.stars).toBe(1);
    expect(midnight.phase).toBe('night');
  });

  it('turns warm at the horizon and not at noon', () => {
    const horizon = skyAt(new Date('2026-12-03T15:25:00Z'));
    expect(horizon.warm).toBeGreaterThan(0.6);
    expect(skyAt(new Date('2026-12-03T11:00:00Z')).warm).toBeLessThan(0.1);
  });

  it('goes through the day in order: night, dawn, glow, day, glow, dusk, night', () => {
    const start = Date.parse('2026-12-03T00:00:00Z');
    const seen: Phase[] = [];
    for (let minute = 0; minute < 1440; minute += 5) {
      const phase = skyAt(new Date(start + minute * 60_000)).phase;
      if (seen[seen.length - 1] !== phase) seen.push(phase);
    }
    expect(seen).toEqual(['night', 'dawn', 'glow', 'day', 'glow', 'dusk', 'night']);
  });

  it('turns the stars through the night', () => {
    const a = skyAt(new Date('2026-12-03T20:00:00Z')).turn;
    const b = skyAt(new Date('2026-12-03T21:00:00Z')).turn;
    expect(b).not.toBe(a);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(1);
  });
});

describe('phaseOf', () => {
  it('splits morning and evening by the side of the sky', () => {
    expect(phaseOf({ altitude: -8, azimuth: -100 })).toBe('dawn');
    expect(phaseOf({ altitude: -8, azimuth: 100 })).toBe('dusk');
    expect(phaseOf({ altitude: 0, azimuth: 100 })).toBe('glow');
    expect(phaseOf({ altitude: 30, azimuth: 0 })).toBe('day');
    expect(phaseOf({ altitude: -20, azimuth: 0 })).toBe('night');
  });
});
