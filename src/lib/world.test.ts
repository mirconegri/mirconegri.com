import { describe, expect, it } from 'vitest';
import { skyAt } from './sky';
import { describe as caption, Dial } from './world';

const HOUR = 3_600_000;

describe('Dial', () => {
  it('jumps when the length is zero and eases otherwise', () => {
    const dial = new Dial();
    dial.goTo(2 * HOUR, 0, 0);
    expect(dial.offset).toBe(2 * HOUR);

    const slow = new Dial();
    slow.goTo(HOUR, 1000, 0);
    slow.advance(0.016, 500);
    expect(slow.offset).toBeGreaterThan(0.5 * HOUR);
    expect(slow.offset).toBeLessThan(HOUR);
    slow.advance(0.016, 1000);
    expect(slow.offset).toBe(HOUR);
    expect(slow.moving).toBe(false);
  });

  it('stays still while held and glides on after a flick, then stops', () => {
    const dial = new Dial();
    dial.hold();
    dial.dragBy(HOUR);
    dial.advance(1, 0);
    expect(dial.offset).toBe(HOUR);

    dial.release(4 * HOUR);
    let steps = 0;
    while (dial.moving && steps < 2000) {
      dial.advance(1 / 60, steps * 16);
      steps += 1;
    }
    expect(dial.offset).toBeGreaterThan(2 * HOUR);
    expect(dial.moving).toBe(false);
  });

  it('runs a day in about half a minute when playing', () => {
    const dial = new Dial();
    dial.playing = true;
    for (let i = 0; i < 60 * 22; i += 1) dial.advance(1 / 60, i * 16);
    expect(dial.offset).toBeGreaterThan(23 * HOUR);
    expect(dial.offset).toBeLessThan(27 * HOUR);
  });

  it('goTo cancels a flick', () => {
    const dial = new Dial();
    dial.release(5 * HOUR);
    dial.goTo(0, 0, 0);
    expect(dial.momentum).toBe(0);
  });
});

describe('describe', () => {
  const date = new Date('2026-12-03T10:07:00Z'); // 11:07 in Trento

  it('shows Trento time, the phase and the moon when it is up', () => {
    const sky = skyAt(date);
    const english = caption(date, sky, 'en');
    expect(english).toContain('Trento');
    expect(english).toContain('11:07');
    expect(english).toContain('day');
    expect(english).toContain('moon');

    const italian = caption(date, sky, 'it');
    expect(italian).toContain('11:07');
    expect(italian).toContain('giorno');
    expect(italian).toContain('luna');
  });

  it('leaves the moon out when it is below the horizon', () => {
    const late = new Date('2026-12-03T14:30:00Z');
    expect(caption(late, skyAt(late), 'en')).not.toContain('moon');
  });

  it('uses Trento time whatever the visitor clock says, summer included', () => {
    const summer = new Date('2026-06-21T10:00:00Z'); // 12:00 in Trento
    expect(caption(summer, skyAt(summer), 'en')).toContain('12:00');
  });
});
