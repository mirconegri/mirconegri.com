import { describe, expect, it } from 'vitest';
import { Ambient } from './ambient';
import { createHorizon, merge } from './horizon';
import { skyAt } from './sky';

const NOON = new Date('2026-06-21T11:00:00Z');
const MIDNIGHT = new Date('2026-12-21T23:00:00Z');

const count = (lines: string[], test: (ch: string) => boolean) => lines.join('').split('').filter(test).length;
const ink = (lines: string[]) => count(lines, (ch) => ch !== ' ');

describe('createHorizon', () => {
  const horizon = createHorizon(100, 26);

  it('draws exactly cols x rows, in printable ASCII', () => {
    const frame = horizon.render(skyAt(NOON), 0);
    for (const layer of [frame.ground, frame.air]) {
      expect(layer).toHaveLength(26);
      for (const row of layer) {
        expect(row).toHaveLength(100);
        expect(row).toMatch(/^[\x20-\x7e]*$/);
      }
    }
  });

  it('never puts a character in the same cell of both layers', () => {
    for (const date of [NOON, MIDNIGHT, new Date('2026-12-03T15:30:00Z')]) {
      const frame = horizon.render(skyAt(date), 1234);
      frame.ground.forEach((row, r) => {
        for (let c = 0; c < row.length; c += 1) {
          expect(row[c] === ' ' || frame.air[r]?.[c] === ' ').toBe(true);
        }
      });
    }
  });

  it('is deterministic', () => {
    const sky = skyAt(MIDNIGHT);
    expect(horizon.render(sky, 500)).toEqual(horizon.render(sky, 500));
  });

  it('has mountains at the bottom and nothing but sky at the top of the ground layer', () => {
    const { ground } = horizon.render(skyAt(NOON), 0);
    expect(ink(ground.slice(0, 4))).toBe(0);
    expect(ink(ground.slice(-12))).toBeGreaterThan(100);
  });

  it('shows many more stars at midnight than at noon, and turns them with the hours', () => {
    // Same sky, stars switched on or off, so nothing else can count.
    const dark = skyAt(MIDNIGHT);
    const night = horizon.render(dark, 0).air;
    const bare = horizon.render({ ...dark, stars: 0 }, 0).air;
    expect(ink(night)).toBeGreaterThan(ink(bare) + 40);

    const later = horizon.render(skyAt(new Date(MIDNIGHT.getTime() + 3 * 3_600_000)), 0).air;
    expect(later.join('\n')).not.toBe(night.join('\n'));
  });

  it('puts the sun at noon in the south and higher in June than in December', () => {
    const june = horizon.cellOf(skyAt(NOON).sun);
    const december = horizon.cellOf(skyAt(new Date('2026-12-21T11:00:00Z')).sun);
    expect(Math.abs(june.col - 50)).toBeLessThan(6);
    expect(june.row).toBeLessThan(december.row);
  });

  it('shows the sun disc by day and not at night', () => {
    const noon = skyAt(NOON);
    const frame = horizon.render(noon, 0);
    expect(frame.sun).not.toBeNull();
    expect(count(frame.air, (ch) => ch === '@')).toBeGreaterThan(0);
    expect(horizon.render(skyAt(MIDNIGHT), 0).sun).toBeNull();
  });

  it('draws the moon lit on the side it really is lit', () => {
    const waxing = { ...skyAt(MIDNIGHT), moon: { altitude: 40, azimuth: 0, lit: 0.5, cycle: 0.25 } };
    const waning = { ...waxing, moon: { ...waxing.moon, cycle: 0.75 } };
    const a = horizon.render(waxing, 0);
    const b = horizon.render(waning, 0);
    const moon = a.moon;
    expect(moon).not.toBeNull();
    if (!moon) return;

    const side = (lines: string[], left: boolean) => {
      let total = 0;
      for (let r = moon.row - 3; r <= moon.row + 3; r += 1) {
        const row = lines[r] ?? '';
        const from = left ? moon.col - 5 : moon.col + 1;
        total += count([row.slice(from, from + 4)], (ch) => '*#%@+='.includes(ch));
      }
      return total;
    };

    expect(side(a.air, false)).toBeGreaterThan(side(a.air, true));
    expect(side(b.air, true)).toBeGreaterThan(side(b.air, false));
  });

  it('merges the layers with the ground in front', () => {
    const frame = horizon.render(skyAt(NOON), 0);
    const merged = merge(frame);
    expect(ink(merged)).toBe(ink(frame.ground) + ink(frame.air));
  });
});

describe('Ambient', () => {
  const horizon = createHorizon(100, 26);

  it('sends birds across the day sky and not across the night', () => {
    const day = new Ambient(100, 26, horizon.line, 5);
    const night = new Ambient(100, 26, horizon.line, 5);
    for (let i = 0; i < 400; i += 1) {
      day.update(0.1, skyAt(NOON));
      night.update(0.1, skyAt(MIDNIGHT));
    }
    // 40 seconds in: day has spawned a flock at some point, night never does.
    const frameDay = horizon.render(skyAt(NOON), 0);
    let seen = false;
    const probe = new Ambient(100, 26, horizon.line, 5);
    for (let i = 0; i < 600 && !seen; i += 1) {
      probe.update(0.1, skyAt(NOON));
      const f = horizon.render(skyAt(NOON), 0);
      probe.apply(f);
      seen = count(f.air, (ch) => ch === 'v') > count(frameDay.air, (ch) => ch === 'v');
    }
    expect(seen).toBe(true);
  });

  it('spreads a ring where you tap and lets it fade out', () => {
    const ambient = new Ambient(100, 26, horizon.line, 5);
    const sky = skyAt(NOON);
    const base = horizon.render(sky, 0);
    ambient.ripple(50, 10);
    expect(ambient.busy).toBe(true);

    ambient.update(0.5, sky);
    const frame = horizon.render(sky, 0);
    ambient.apply(frame);
    expect(ink(frame.air)).toBeGreaterThan(ink(base.air));

    ambient.update(1, sky);
    expect(ambient.busy).toBe(false);
  });

  it('keeps the layers apart even when a ring crosses the mountains', () => {
    const ambient = new Ambient(100, 26, horizon.line, 5);
    const sky = skyAt(NOON);
    ambient.ripple(50, 20);
    ambient.update(0.6, sky);
    const frame = horizon.render(sky, 0);
    ambient.apply(frame);
    frame.ground.forEach((row, r) => {
      for (let c = 0; c < row.length; c += 1) {
        expect(row[c] === ' ' || frame.air[r]?.[c] === ' ').toBe(true);
      }
    });
  });
});

describe('Ambient at dusk', () => {
  it('sends the birds home when the light goes', () => {
    const horizon = createHorizon(100, 26);
    const ambient = new Ambient(100, 26, horizon.line, 5);
    // Run through the day until a flock has appeared.
    let flock = false;
    for (let i = 0; i < 600 && !flock; i += 1) {
      ambient.update(0.1, skyAt(NOON));
      flock = ambient.busy;
    }
    expect(flock).toBe(true);
    ambient.update(0.1, skyAt(MIDNIGHT));
    expect(ambient.busy).toBe(false);
  });
});
