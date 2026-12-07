import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTicker, lagBands, lapTicks } from './lag';

describe('lagBands', () => {
  it.each([4, 24, 60, 133, 200])('stays inside %i rows and never makes an empty band', (rows) => {
    for (let tick = 0; tick < 200; tick += 1) {
      const bands = lagBands(rows, tick);
      expect(bands.length).toBeGreaterThanOrEqual(2);
      for (const band of bands) {
        expect(band.from).toBeGreaterThanOrEqual(0);
        expect(band.to).toBeLessThanOrEqual(rows);
        expect(band.to).toBeGreaterThan(band.from);
      }
    }
  });

  it.each([12, 60, 133, 240])('goes over every one of %i rows within a lap', (rows) => {
    const seen = new Set<number>();
    for (let tick = 0; tick < lapTicks(rows); tick += 1) {
      // The last band is the tear, a bonus; only the rolling band (one piece, or two where it wraps) counts.
      for (const band of lagBands(rows, tick).slice(0, -1)) {
        for (let r = band.from; r < band.to; r += 1) seen.add(r);
      }
    }
    expect(seen.size).toBe(rows);
  });

  it('costs a good deal less than the whole picture', () => {
    const rows = 200;
    let redone = 0;
    for (let tick = 0; tick < 100; tick += 1) {
      for (const band of lagBands(rows, tick)) redone += band.to - band.from;
    }
    expect(redone / 100 / rows).toBeLessThan(0.45);
  });

  it('is the same for the same tick, and different from one tick to the next', () => {
    expect(lagBands(120, 7)).toEqual(lagBands(120, 7));
    expect(lagBands(120, 7)).not.toEqual(lagBands(120, 8));
    expect(lagBands(0, 3)).toEqual([]);
  });
});

describe('createTicker', () => {
  let clock = 0;
  let queue: Array<() => void> = [];
  const raf = (callback: () => void) => queue.push(callback);
  const caf = () => {
    queue = [];
  };

  /** One frame of the browser: timers that came due fire, everything that asked for a frame runs, the clock moves on. */
  function frame(ms = 16) {
    clock += ms;
    vi.advanceTimersByTime(ms);
    const due = queue;
    queue = [];
    for (const callback of due) callback();
  }

  beforeEach(() => {
    clock = 0;
    queue = [];
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs at the rate it was given, and counts its ticks from zero', () => {
    const seen: number[] = [];
    const ticker = createTicker({ run: (n) => seen.push(n), fps: 10, duty: 1, now: () => clock, raf, caf });
    ticker.start();
    for (let i = 0; i < 60; i += 1) frame(16.6);
    // A second of frames at 10 a second.
    expect(seen.length).toBeGreaterThanOrEqual(9);
    expect(seen.length).toBeLessThanOrEqual(11);
    expect(seen.slice(0, 3)).toEqual([0, 1, 2]);
  });

  it('asks for no frames between ticks: the page is left alone until the next picture is due', () => {
    let count = 0;
    const ticker = createTicker({ run: () => (count += 1), fps: 5, duty: 1, now: () => clock, raf, caf });
    ticker.start();
    frame(); // the tick
    frame(); // the frame that shows what it cost
    expect(count).toBe(1);
    expect(queue.length).toBe(0);
    // A tick every 200 ms: nothing is asked for before then, and a frame is asked for when it is due.
    clock += 100;
    vi.advanceTimersByTime(100);
    expect(queue.length).toBe(0);
    clock += 120;
    vi.advanceTimersByTime(120);
    expect(queue.length).toBe(1);
  });

  it('slows down when the work costs more than its share of the time', () => {
    let count = 0;
    const ticker = createTicker({
      run: () => {
        count += 1;
        clock += 20; // each tick takes 20 ms
      },
      fps: 30,
      duty: 0.1, // so it may only run once every 200 ms
      now: () => clock,
      raf,
      caf,
    });
    ticker.start();
    for (let i = 0; i < 120; i += 1) frame(16.6); // about two seconds
    expect(count).toBeLessThanOrEqual(12);
    expect(count).toBeGreaterThanOrEqual(5);
    expect(ticker.stats.interval).toBeGreaterThan(150);
  });

  it('counts the time the screen waited for its drawing, not only the time its code took', () => {
    let ran = 0;
    const ticker = createTicker({ run: () => (ran += 1), fps: 30, duty: 0.1, now: () => clock, raf, caf });
    ticker.start();
    // The code costs nothing, but once it has run the frames arrive 60 ms apart: something is busy drawing.
    for (let i = 0; i < 40; i += 1) frame(ran > 0 ? 60 : 16.6);
    expect(ticker.stats.cost).toBeGreaterThan(15);
    expect(ticker.stats.interval).toBeGreaterThan(150);
  });

  it('never goes slower than four ticks a second', () => {
    const ticker = createTicker({
      run: () => {
        clock += 500;
      },
      fps: 30,
      duty: 0.05,
      now: () => clock,
      raf,
      caf,
    });
    ticker.start();
    for (let i = 0; i < 5; i += 1) frame(16.6);
    expect(ticker.stats.interval).toBeLessThanOrEqual(250);
  });

  it('does no work while paused, looks again, and carries on', () => {
    let paused = true;
    let count = 0;
    const ticker = createTicker({ run: () => (count += 1), fps: 30, duty: 1, paused: () => paused, now: () => clock, raf, caf });
    ticker.start();
    frame();
    expect(count).toBe(0);
    // While paused it asks for no frames at all, only a timer.
    expect(queue.length).toBe(0);
    paused = false;
    vi.advanceTimersByTime(300);
    expect(queue.length).toBe(1);
    for (let i = 0; i < 10; i += 1) frame(40);
    expect(count).toBeGreaterThan(0);
  });

  it('stops for good, and starts again from zero', () => {
    const seen: number[] = [];
    const ticker = createTicker({ run: (n) => seen.push(n), fps: 30, duty: 1, now: () => clock, raf, caf });
    ticker.start();
    for (let i = 0; i < 6; i += 1) frame(40);
    ticker.stop();
    const after = seen.length;
    expect(ticker.running).toBe(false);
    for (let i = 0; i < 6; i += 1) frame(40);
    expect(seen.length).toBe(after);
    ticker.start();
    for (let i = 0; i < 3; i += 1) frame(40);
    expect(seen.at(after)).toBe(0);
  });
});
