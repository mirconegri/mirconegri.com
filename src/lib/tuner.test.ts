import { BAND, CHANNELS, MAGNET, STEP } from './band';
import { SWEEP_FLOOR, Tuner, sweepTime } from './tuner';
import { must } from './testing';

describe('Tuner', () => {
  it('starts where it is told, clamped to the band', () => {
    expect(new Tuner(1.5).view.f).toBeCloseTo(1.5, 6);
    // Close to a carrier, the detent pulls the needle toward it.
    expect(new Tuner(0.9).view.f).toBeGreaterThan(0.9);
    expect(new Tuner(-10).view.f).toBe(BAND.min);
    expect(new Tuner(900).view.f).toBe(BAND.max);
  });

  it('reports the nearest signal and whether it is found', () => {
    const tuner = new Tuner(must(CHANNELS[1]).pos);
    expect(tuner.view.reading.channel.id).toBe('projects');
    expect(tuner.view.tuned).toBe(true);
    tuner.set(3.5);
    expect(tuner.view.tuned).toBe(false);
  });

  it('tells listeners about each change, and only real ones', () => {
    const tuner = new Tuner(1.4);
    const seen: number[] = [];
    const off = tuner.subscribe((view) => seen.push(view.f));
    tuner.set(1.5);
    tuner.set(1.5);
    tuner.set(1.6);
    expect(seen).toHaveLength(2);
    off();
    tuner.set(1.7);
    expect(seen).toHaveLength(2);
  });

  it('ignores hovering while locked, and a nudge releases the lock', () => {
    const tuner = new Tuner(2.5);
    tuner.setLocked(true);
    tuner.set(4.8);
    expect(tuner.view.f).toBeCloseTo(2.5, 1);
    tuner.nudge(0.5);
    expect(tuner.view.locked).toBe(false);
    expect(tuner.view.f).toBeGreaterThan(2.9);
  });

  it('toggles the lock', () => {
    const tuner = new Tuner(2.5);
    expect(tuner.toggleLock()).toBe(true);
    expect(tuner.view.locked).toBe(true);
    expect(tuner.toggleLock()).toBe(false);
  });

  it('tuneTo lands on the carrier and locks', () => {
    const tuner = new Tuner(1.5);
    tuner.tuneTo(must(CHANNELS[3]).pos);
    expect(tuner.view.f).toBeCloseTo(must(CHANNELS[3]).pos, 6);
    expect(tuner.view.locked).toBe(true);
    expect(tuner.view.tuned).toBe(true);
  });

  it('holds the needle on a carrier while the hand moves a little', () => {
    const carrier = must(CHANNELS[2]).pos;
    const tuner = new Tuner(carrier + MAGNET * 0.3);
    expect(tuner.view.tuned).toBe(true);
    expect(Math.abs(tuner.view.f - carrier)).toBeLessThan(0.01);
  });

  it('sweeps to a channel and calls back once', async () => {
    const tuner = new Tuner(1.5);
    const done = vi.fn();
    tuner.sweepTo(must(CHANNELS[0]).pos, 0, done);
    expect(done).toHaveBeenCalledTimes(1);
    expect(tuner.view.locked).toBe(true);
    expect(tuner.view.f).toBeCloseTo(must(CHANNELS[0]).pos, 6);
  });

  it('a new sweep cancels the one in progress', () => {
    vi.useFakeTimers();
    try {
      const tuner = new Tuner(1.5);
      const first = vi.fn();
      const second = vi.fn();
      tuner.sweepTo(4.5, 400, first);
      expect(tuner.isSweeping).toBe(true);
      tuner.sweepTo(must(CHANNELS[0]).pos, 400, second);
      vi.advanceTimersByTime(2000);
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
      expect(tuner.view.f).toBeCloseTo(must(CHANNELS[0]).pos, 6);
      expect(tuner.isSweeping).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('steps off a carrier one press at a time', () => {
    const carrier = must(CHANNELS[2]).pos;
    const tuner = new Tuner(carrier);
    let last = tuner.view.f;
    for (let i = 0; i < 12; i++) {
      tuner.step(STEP);
      const shown = tuner.view.f;
      expect(shown).toBeGreaterThan(last);
      expect(shown - last).toBeCloseTo(STEP, 6);
      last = shown;
    }
  });

  it('steps release the lock', () => {
    const tuner = new Tuner(3);
    tuner.setLocked(true);
    tuner.step(-STEP);
    expect(tuner.view.locked).toBe(false);
    expect(tuner.view.f).toBeLessThan(3);
  });
});

describe('sweepTime', () => {
  const SWEEP_MS = 1800;
  const gap = must(CHANNELS[1]).pos - must(CHANNELS[0]).pos;

  it('never takes less than the floor, even for the next channel along or none at all', () => {
    expect(sweepTime(0, SWEEP_MS)).toBeCloseTo(SWEEP_MS * SWEEP_FLOOR, 9);
    expect(sweepTime(gap, SWEEP_MS)).toBeGreaterThan(SWEEP_MS * SWEEP_FLOOR);
  });

  it('takes over a second for a press of any preset at the length the receiver uses', () => {
    for (const from of CHANNELS) for (const to of CHANNELS) expect(sweepTime(to.pos - from.pos, SWEEP_MS)).toBeGreaterThanOrEqual(1000);
  });

  it('grows with the distance and ends at the whole duration for the whole band', () => {
    expect(sweepTime(2, SWEEP_MS)).toBeGreaterThan(sweepTime(1, SWEEP_MS));
    expect(sweepTime(BAND.max - BAND.min, SWEEP_MS)).toBeCloseTo(SWEEP_MS, 9);
    expect(sweepTime(-(BAND.max - BAND.min), SWEEP_MS)).toBeCloseTo(SWEEP_MS, 9);
    expect(sweepTime(50, SWEEP_MS)).toBeCloseTo(SWEEP_MS, 9);
  });
});

describe('a sweep in time', () => {
  it('takes as long as sweepTime says: not done at 95% of it, done just after', () => {
    vi.useFakeTimers();
    try {
      const tuner = new Tuner(1);
      const done = vi.fn();
      const to = must(CHANNELS[3]).pos;
      const total = sweepTime(to - 1, 1800);
      tuner.sweepTo(to, 1800, done);
      vi.advanceTimersByTime(total * 0.95);
      expect(done).not.toHaveBeenCalled();
      vi.advanceTimersByTime(total * 0.05 + 100);
      expect(done).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
