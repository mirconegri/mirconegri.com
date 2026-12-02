import { on } from './dom';

/**
 * ASCII mountains for the hero: two ridge lines drawn from layered noise, lit from the
 * right, fading out towards the bottom. Plain printable ASCII only, so the picture stays
 * on the same character grid as the text. Pure and seeded: same input, same picture.
 */

// Density ramp: the more ink, the brighter the cell on a dark ground.
const RAMP = ' .,:;-=+*#%@';

function hash(i: number, seed: number): number {
  let h = Math.imul(i | 0, 0x27d4eb2d) ^ Math.imul(seed | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i, seed);
  const b = hash(i + 1, seed);
  return a + (b - a) * smooth(f);
}

/** Ridged fractal noise in 0..1: sharp peaks, wide saddles. */
function ridged(x: number, seed: number): number {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let norm = 0;
  for (let octave = 0; octave < 3; octave += 1) {
    const n = 1 - Math.abs(noise(x * freq, seed + octave * 31) * 2 - 1);
    sum += n * n * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.2;
  }
  return sum / norm;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Row index of the ridge top for every column (0 is the top row). */
function ridgeLine(cols: number, rows: number, seed: number, base: number, amp: number, units: number, offset: number): number[] {
  const line: number[] = [];
  for (let c = 0; c < cols; c += 1) {
    const height = clamp(base + amp * ridged((c / cols) * units + offset, seed), 0.06, 0.94);
    line.push(Math.round(rows * (1 - height)));
  }
  return line;
}

function shade(brightness: number, jitter: number): string {
  const b = brightness * (0.82 + 0.36 * jitter);
  if (b < 0.07) return ' ';
  return RAMP[clamp(Math.round(b * (RAMP.length - 1)), 1, RAMP.length - 1)] ?? ' ';
}

export function renderMountains(cols: number, rows: number, seed = 7): string[] {
  const units = Math.max(2, cols / 22);
  const far = ridgeLine(cols, rows, seed, 0.36, 0.7, units * 0.8, 40);
  const near = ridgeLine(cols, rows, seed + 5, 0.1, 1.0, units, 0);

  const lines: string[] = [];

  for (let r = 0; r < rows; r += 1) {
    let line = '';

    for (let c = 0; c < cols; c += 1) {
      const jitter = hash(c * 977 + r * 131, seed + 3);
      const nearTop = near[c] ?? rows;
      const farTop = far[c] ?? rows;

      if (r >= nearTop) {
        const left = near[Math.max(0, c - 1)] ?? nearTop;
        const right = near[Math.min(cols - 1, c + 1)] ?? nearTop;
        const slope = right - left; // > 0: the ground falls to the right, towards the light
        const depth = r - nearTop;

        if (depth === 0) {
          if (left > nearTop && right > nearTop) line += '^';
          else if (slope <= -1) line += '/';
          else if (slope >= 1) line += '\\';
          else line += '-';
        } else {
          const light = clamp(0.5 + slope * 0.18, 0.15, 1);
          // High peaks carry snow: extra brightness just below the ridge.
          const snow = clamp((rows * 0.6 - nearTop) / (rows * 0.3), 0, 1);
          line += shade(light * Math.exp(-depth / (rows * 0.36)) + snow * 0.6 * Math.exp(-depth / 2.6), jitter);
        }
      } else if (r >= farTop) {
        const left = far[Math.max(0, c - 1)] ?? farTop;
        const right = far[Math.min(cols - 1, c + 1)] ?? farTop;
        const slope = right - left;
        const depth = r - farTop;

        if (depth === 0) {
          line += slope <= -1 ? ':' : slope >= 1 ? ',' : '.';
        } else {
          const light = clamp(0.5 + slope * 0.18, 0.15, 1);
          line += shade(0.62 * light * Math.exp(-depth / (rows * 0.24)), jitter);
        }
      } else if (r < rows * 0.45 && hash(c * 7919 + r * 104729, seed + 99) < 0.01) {
        line += hash(c * 31 + r, seed + 7) < 0.2 ? '*' : '.';
      } else {
        line += ' ';
      }
    }

    lines.push(line);
  }

  return lines;
}

function charWidth(layer: HTMLElement): number {
  const probe = document.createElement('span');
  probe.textContent = '0'.repeat(20);
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
  layer.append(probe);
  const width = probe.getBoundingClientRect().width / 20;
  probe.remove();
  return width > 0 ? width : 7.3;
}

function makeLayer(className: string): HTMLPreElement {
  const layer = document.createElement('pre');
  layer.className = className;
  return layer;
}

/** One <span> per row so the rows can rise in one after another (bottom row first). */
function paint(layer: HTMLElement, lines: string[]): void {
  const spans = lines.map((text, index) => {
    const span = document.createElement('span');
    span.className = 'ln';
    span.style.setProperty('--i', String(lines.length - 1 - index));
    span.textContent = text;
    return span;
  });
  layer.replaceChildren(...spans);
}

/**
 * Draws the mountains into `host` and lets a rose glow follow the pointer. With no pointer
 * the glow drifts slowly from side to side. Returns a function that undoes all of it.
 */
export function mountMountains(host: HTMLElement): () => void {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const base = makeLayer('mtn-layer mtn-base');
  const glow = makeLayer('mtn-layer mtn-glow');
  host.replaceChildren(base, glow);

  let cols = 0;
  let drawn = false;

  const draw = () => {
    if (host.clientWidth === 0) return;
    const next = Math.max(24, Math.floor(host.clientWidth / charWidth(base)));
    if (next === cols) return;
    cols = next;
    const rows = cols < 64 ? 12 : cols < 100 ? 16 : 18;
    host.style.setProperty('--rows', String(rows));
    // Only the first picture rises in; a resize redraws without replaying it.
    if (drawn) host.dataset.settled = 'true';
    drawn = true;
    const lines = renderMountains(cols, rows);
    paint(base, lines);
    paint(glow, lines);
  };

  // Glow position, in pixels inside the host.
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  let lastPointer = Number.NEGATIVE_INFINITY;
  let frame = 0;

  const place = (x: number, y: number) => {
    host.style.setProperty('--gx', `${x.toFixed(1)}px`);
    host.style.setProperty('--gy', `${y.toFixed(1)}px`);
  };

  const rest = () => {
    const rect = host.getBoundingClientRect();
    target.x = rect.width * 0.72;
    target.y = rect.height * 0.55;
  };

  const tick = (time: number) => {
    const rect = host.getBoundingClientRect();
    if (time - lastPointer > 2500) {
      target.x = rect.width * (0.5 + 0.38 * Math.sin(time / 6500));
      target.y = rect.height * 0.5;
    }
    current.x += (target.x - current.x) * 0.08;
    current.y += (target.y - current.y) * 0.08;
    place(current.x, current.y);
    frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (frame || reduceMotion.matches) return;
    frame = requestAnimationFrame(tick);
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const removers: Array<() => void> = [];

  removers.push(
    on(window, 'pointermove', (event) => {
      const pointer = event as PointerEvent;
      const rect = host.getBoundingClientRect();
      target.x = pointer.clientX - rect.left;
      target.y = pointer.clientY - rect.top;
      lastPointer = performance.now();
      if (reduceMotion.matches) {
        current.x = target.x;
        current.y = target.y;
        place(current.x, current.y);
      }
    }),
  );

  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) start();
    else stop();
  });
  observer.observe(host);

  const resize = new ResizeObserver(() => draw());
  resize.observe(host);

  removers.push(on(document, 'visibilitychange', () => (document.hidden ? stop() : start())));

  rest();
  current.x = target.x;
  current.y = target.y;
  place(current.x, current.y);

  // Wait for the web font: the column count depends on the real character width.
  const fonts = document.fonts?.ready ?? Promise.resolve();
  void Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1200))]).then(draw);

  return () => {
    stop();
    observer.disconnect();
    resize.disconnect();
    for (const remove of removers) remove();
  };
}
