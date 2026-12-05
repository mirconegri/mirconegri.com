/**
 * A short decode for a title: letters settle from left to right out of noise.
 * It runs once, when a panel opens, and ends by itself. Reduced motion skips it.
 */

const NOISE = '#%&@$?/<>[]{}|~!+=*';

/** The text at a point in the decode, 0 to 1. Spaces and punctuation that already read are kept. */
export function frameText(final: string, progress: number, random: () => number = Math.random): string {
  const chars = [...final];
  const settled = Math.floor(chars.length * Math.min(1, Math.max(0, progress)));
  return chars
    .map((char, index) => {
      if (index < settled || char === ' ') return char;
      return NOISE[Math.floor(random() * NOISE.length)] ?? char;
    })
    .join('');
}

export interface DecodeOptions {
  duration?: number;
  reduceMotion?: boolean;
}

/** Returns a function that stops the effect and leaves the final text in place. */
export function decode(element: HTMLElement, final: string, options: DecodeOptions = {}): () => void {
  const duration = options.duration ?? 320;
  if (options.reduceMotion || duration <= 0 || typeof requestAnimationFrame !== 'function') {
    element.textContent = final;
    return () => {};
  }

  let frame = 0;
  let cancelled = false;
  const start = performance.now();

  const step = (now: number) => {
    if (cancelled) return;
    const progress = (now - start) / duration;
    if (progress >= 1) {
      element.textContent = final;
      return;
    }
    element.textContent = frameText(final, progress);
    frame = requestAnimationFrame(step);
  };

  element.textContent = frameText(final, 0);
  frame = requestAnimationFrame(step);

  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
    element.textContent = final;
  };
}
