import { CHANNELS } from './band';
import { Tuner } from './tuner';
import { must } from './testing';

describe('Tuner', () => {
  it('starts where it is told, clamped to the band', () => {
    expect(new Tuner(89.5).view.f).toBeCloseTo(89.5, 6);
    // Close to a carrier, the detent pulls the needle toward it.
    expect(new Tuner(90.8).view.f).toBeGreaterThan(90.8);
    expect(new Tuner(10).view.f).toBe(88);
    expect(new Tuner(900).view.f).toBe(108);
  });

  it('reports the nearest signal and whether it is found', () => {
    const tuner = new Tuner(must(CHANNELS[1]).freq);
    expect(tuner.view.reading.channel.id).toBe('projects');
    expect(tuner.view.tuned).toBe(true);
    tuner.set(96.5);
    expect(tuner.view.tuned).toBe(false);
  });

  it('tells listeners about each change, and only real ones', () => {
    const tuner = new Tuner(90);
    const seen: number[] = [];
    const off = tuner.subscribe((view) => seen.push(view.f));
    tuner.set(91);
    tuner.set(91);
    tuner.set(92);
    expect(seen).toHaveLength(2);
    off();
    tuner.set(93);
    expect(seen).toHaveLength(2);
  });

  it('ignores hovering while locked, and a nudge releases the lock', () => {
    const tuner = new Tuner(95);
    tuner.setLocked(true);
    tuner.set(100);
    expect(tuner.view.f).toBeCloseTo(95, 1);
    tuner.nudge(0.5);
    expect(tuner.view.locked).toBe(false);
    expect(tuner.view.f).toBeGreaterThan(95.4);
  });

  it('toggles the lock', () => {
    const tuner = new Tuner(95);
    expect(tuner.toggleLock()).toBe(true);
    expect(tuner.view.locked).toBe(true);
    expect(tuner.toggleLock()).toBe(false);
  });

  it('tuneTo lands on the carrier and locks', () => {
    const tuner = new Tuner(90);
    tuner.tuneTo(must(CHANNELS[3]).freq);
    expect(tuner.view.f).toBeCloseTo(must(CHANNELS[3]).freq, 6);
    expect(tuner.view.locked).toBe(true);
    expect(tuner.view.tuned).toBe(true);
  });

  it('holds the needle on a carrier while the hand moves a little', () => {
    const carrier = must(CHANNELS[2]).freq;
    const tuner = new Tuner(carrier + 0.1);
    expect(tuner.view.tuned).toBe(true);
    expect(Math.abs(tuner.view.f - carrier)).toBeLessThan(0.02);
  });

  it('sweeps to a frequency and calls back once', async () => {
    const tuner = new Tuner(90);
    const done = vi.fn();
    tuner.sweepTo(must(CHANNELS[0]).freq, 0, done);
    expect(done).toHaveBeenCalledTimes(1);
    expect(tuner.view.locked).toBe(true);
    expect(tuner.view.f).toBeCloseTo(must(CHANNELS[0]).freq, 6);
  });

  it('a new sweep cancels the one in progress', () => {
    vi.useFakeTimers();
    try {
      const tuner = new Tuner(90);
      const first = vi.fn();
      const second = vi.fn();
      tuner.sweepTo(100, 400, first);
      expect(tuner.isSweeping).toBe(true);
      tuner.sweepTo(must(CHANNELS[0]).freq, 400, second);
      vi.advanceTimersByTime(2000);
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
      expect(tuner.view.f).toBeCloseTo(must(CHANNELS[0]).freq, 6);
      expect(tuner.isSweeping).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('steps off a carrier one press at a time', () => {
    const carrier = must(CHANNELS[2]).freq;
    const tuner = new Tuner(carrier);
    let last = tuner.view.f;
    for (let i = 0; i < 12; i++) {
      tuner.step(0.05);
      const shown = tuner.view.f;
      expect(shown).toBeGreaterThan(last);
      expect(shown - last).toBeCloseTo(0.05, 6);
      last = shown;
    }
  });

  it('steps release the lock', () => {
    const tuner = new Tuner(98.3);
    tuner.setLocked(true);
    tuner.step(-0.05);
    expect(tuner.view.locked).toBe(false);
    expect(tuner.view.f).toBeLessThan(98.3);
  });
});
