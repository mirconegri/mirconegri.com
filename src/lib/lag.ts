/**
 * The lag: static that never settles. The grain is a new roll every tick, but redoing every cell of a screen
 * of tens of thousands of them several times a second is too much to ask of a page that is only sitting there.
 * So each tick redoes a band of rows that rolls down the picture (the way a hum bar crosses a real set) and one
 * thin tear somewhere else, and a ticker keeps the whole thing to a small share of the time.
 */

export interface Band {
  /** First row, and one past the last. */
  from: number;
  to: number;
}

function hash(n: number, salt: number): number {
  let h = Math.imul(n | 0, 0x27d4eb2d) ^ Math.imul(salt | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Share of the rows the rolling band covers. */
const ROLL = 0.24;

/**
 * The rows to redo on tick `tick`: a band as tall as ROLL of the picture, moving down by most of its own height
 * each tick and wrapping at the bottom, and a tear a few rows thick at a place that changes every tick.
 * Over any run of `ceil(rows / step)` ticks every row is redone.
 */
export function lagBands(rows: number, tick: number): Band[] {
  if (rows <= 0) return [];
  const height = Math.max(1, Math.min(rows, Math.round(rows * ROLL)));
  const step = Math.max(1, Math.round(height * 0.8));
  const from = (((tick * step) % rows) + rows) % rows;
  const bands: Band[] = [];
  if (from + height <= rows) {
    bands.push({ from, to: from + height });
  } else {
    bands.push({ from, to: rows }, { from: 0, to: from + height - rows });
  }
  const tear = Math.min(rows, 2 + Math.floor(hash(tick, 3) * 4));
  const at = Math.floor(hash(tick, 5) * (rows - tear + 1));
  bands.push({ from: at, to: at + tear });
  return bands;
}

/** How many ticks it takes for the rolling band to have passed over every row. */
export function lapTicks(rows: number): number {
  const height = Math.max(1, Math.min(rows, Math.round(rows * ROLL)));
  const step = Math.max(1, Math.round(height * 0.8));
  return Math.ceil(rows / step);
}

/* ----------------------------------------------------------------- ticker */

export interface TickerOptions {
  /** Does one tick of the work. `n` counts up from 0 each time the ticker starts. */
  run(n: number): void;
  /** The fastest it may go, in ticks a second. May change from one tick to the next. */
  fps: number | (() => number);
  /** The largest share of the time the work may take, 0 to 1. The ticker slows down to stay inside it. */
  duty: number;
  /** While this is true no work is done, and the ticker looks again now and then. */
  paused?: () => boolean;
  /** For tests. */
  now?: () => number;
  raf?: (callback: () => void) => number;
  caf?: (handle: number) => void;
}

export interface Ticker {
  start(): void;
  stop(): void;
  readonly running: boolean;
  /** How long a tick takes at the moment, in milliseconds, and the gap the ticker is keeping. */
  readonly stats: { cost: number; interval: number };
}

/** The slowest the ticker will go, whatever the work costs: the lag should stay alive on a poor machine. */
const SLOWEST = 1000 / 4;
/** How often a paused ticker looks again. */
const POLL_MS = 250;
/** One frame of a 60 Hz screen. A frame that comes later than this after a tick was held up by it. */
const FRAME_MS = 1000 / 60;

export function createTicker(options: TickerOptions): Ticker {
  const now = options.now ?? (() => performance.now());
  const raf = options.raf ?? ((callback: () => void) => requestAnimationFrame(callback));
  const caf = options.caf ?? ((handle: number) => cancelAnimationFrame(handle));
  let on = false;
  let handle = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let cost = 0;
  let n = 0;
  /** When the last tick began and how long its own code took, until the next frame says how long it really held things up. */
  let ranAt: number | null = null;
  let took = 0;

  const fastest = () => 1000 / Math.max(1, typeof options.fps === 'function' ? options.fps() : options.fps);
  const interval = () => Math.min(SLOWEST, Math.max(fastest(), cost / Math.max(0.01, options.duty)));

  /** Asks for the next frame, but not before the picture is due: between ticks the page is left alone, with no frames at all. */
  function wake(delay: number): void {
    if (delay <= FRAME_MS / 2) {
      handle = raf(loop);
      return;
    }
    timer = setTimeout(() => {
      timer = null;
      if (on) handle = raf(loop);
    }, delay - FRAME_MS / 2);
  }

  /** While paused, only a timer looks again now and then: no frame is asked for until there is work to do. */
  function poll(): void {
    timer = setTimeout(() => {
      timer = null;
      if (!on) return;
      if (options.paused?.()) poll();
      else handle = raf(loop);
    }, POLL_MS);
  }

  function loop(): void {
    handle = 0;
    if (!on) return;
    if (options.paused?.()) {
      poll();
      return;
    }
    const started = now();
    if (ranAt !== null) {
      // This is the frame right after a tick. The code of a tick is only part of its price: drawing a big canvas is
      // paid for after it returns, and shows as this frame coming late. Count whichever is bigger.
      const gap = started - ranAt;
      const late = gap < 150 ? Math.max(0, gap - FRAME_MS) : 0;
      const spent = Math.max(took, late);
      cost = cost === 0 ? spent : cost * 0.8 + spent * 0.2;
      const due = ranAt;
      ranAt = null;
      wake(interval() - (started - due));
      return;
    }
    ranAt = started;
    options.run(n);
    n += 1;
    took = now() - started;
    // One frame to see what the tick cost, then nothing until the next one is due.
    handle = raf(loop);
  }

  return {
    start() {
      if (on) return;
      on = true;
      n = 0;
      ranAt = null;
      handle = raf(loop);
    },
    stop() {
      on = false;
      if (handle) caf(handle);
      handle = 0;
      if (timer !== null) clearTimeout(timer);
      timer = null;
    },
    get running() {
      return on;
    },
    get stats() {
      return { cost, interval: interval() };
    },
  };
}
