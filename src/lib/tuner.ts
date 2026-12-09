import { BAND, type Reading, clampPos, easeInOutSine, isTuned, read, snap, unsnap } from './band';

/**
 * The state of the receiver: where the dial is, and whether it is locked.
 * `raw` is where the hand put the dial. What the receiver actually shows is `snap(raw)`,
 * so the needle is pulled onto a carrier and held there a little.
 */

export interface TunerView {
  f: number;
  reading: Reading;
  tuned: boolean;
  locked: boolean;
}

/** The share of a sweep's time that even the shortest trip takes: pressing the next channel is not a blink. */
export const SWEEP_FLOOR = 0.6;

/** Pure: how long a sweep over `distance` takes, out of `duration` for the whole band. Never under `SWEEP_FLOOR` of it. */
export function sweepTime(distance: number, duration: number): number {
  const share = Math.min(1, Math.max(0, Math.abs(distance) / (BAND.max - BAND.min)));
  return duration * (SWEEP_FLOOR + (1 - SWEEP_FLOOR) * share);
}

export type Cause = 'input' | 'lock' | 'sweep' | 'init';
export type Listener = (view: TunerView, cause: Cause) => void;

export class Tuner {
  private raw: number;
  private locked = false;
  private readonly listeners = new Set<Listener>();
  private sweeping = 0;

  constructor(start: number) {
    this.raw = clampPos(start);
  }

  get view(): TunerView {
    const f = snap(this.raw);
    const reading = read(f);
    return { f, reading, tuned: isTuned(reading), locked: this.locked };
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(cause: Cause): void {
    const view = this.view;
    for (const listener of this.listeners) listener(view, cause);
  }

  /** Puts the dial at a raw position. Ignored while locked, unless forced. */
  set(raw: number, cause: Cause = 'input', force = false): void {
    if (this.locked && !force) return;
    const next = clampPos(raw);
    if (next === this.raw) return;
    this.raw = next;
    this.emit(cause);
  }

  /** A deliberate move (keys, wheel, drag) releases the lock first. */
  nudge(delta: number): void {
    this.cancelSweep();
    this.locked = false;
    this.set(this.raw + delta);
    this.emit('lock');
  }

  /** Moves the needle by `delta` channels as it is shown, so keys and the wheel never stick on a carrier. */
  step(delta: number): void {
    this.cancelSweep();
    this.locked = false;
    this.set(unsnap(this.view.f + delta));
    this.emit('lock');
  }

  /** Where the hand is on the dial, as a raw dial value, whatever the lock. */
  get position(): number {
    return this.raw;
  }

  setLocked(locked: boolean): void {
    if (this.locked === locked) return;
    this.locked = locked;
    this.emit('lock');
  }

  toggleLock(): boolean {
    this.setLocked(!this.locked);
    return this.locked;
  }

  /** Jumps to a position and locks, as a preset does. */
  tuneTo(f: number): void {
    this.cancelSweep();
    this.locked = false;
    this.set(f, 'input', true);
    this.setLocked(true);
  }

  /** Slides the dial to a position, through the noise in between, then locks. */
  sweepTo(f: number, duration: number, done?: () => void): void {
    this.cancelSweep();
    const target = clampPos(f);
    const from = this.raw;
    this.locked = false;

    if (duration <= 0 || typeof requestAnimationFrame !== 'function') {
      this.tuneTo(target);
      done?.();
      return;
    }

    const token = this.sweeping + 1;
    this.sweeping = token;
    const started = performance.now();
    // A longer trip takes a little longer, but never more than `duration`.
    const time = sweepTime(target - from, duration);

    const step = (now: number) => {
      if (this.sweeping !== token) return;
      const t = (now - started) / time;
      if (t >= 1) {
        this.sweeping = 0;
        this.set(target, 'sweep', true);
        this.setLocked(true);
        done?.();
        return;
      }
      this.set(from + (target - from) * easeInOutSine(t), 'sweep', true);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  get isSweeping(): boolean {
    return this.sweeping !== 0;
  }

  cancelSweep(): void {
    this.sweeping = 0;
  }
}
