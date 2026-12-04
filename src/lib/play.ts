import { clamp } from './ascii';
import { on } from './dom';

/**
 * The name in the hero is made of loose letters. They drop in on load, and the pointer
 * pushes them away like a finger in water: each letter is a spring that is pulled back to
 * where it belongs. Only for a real mouse (the drop-in plays for everyone); with reduced
 * motion the name is left alone.
 */

export interface Spring {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const RADIUS = 120;
const PUSH = 46;
const STIFFNESS = 170;
const DAMPING = 13;

/** How far a letter at `distance` from the pointer is pushed: nothing outside the radius. */
export function push(dx: number, dy: number, radius = RADIUS, strength = PUSH): { x: number; y: number } {
  const distance = Math.hypot(dx, dy);
  if (distance >= radius) return { x: 0, y: 0 };
  const away = distance < 0.001 ? { x: 0, y: -1 } : { x: dx / distance, y: dy / distance };
  const amount = (1 - distance / radius) ** 2 * strength;
  return { x: away.x * amount, y: away.y * amount };
}

/** One step of a damped spring towards `goal`. Semi-implicit Euler, so it stays stable. */
export function step(spring: Spring, goalX: number, goalY: number, dt: number): void {
  spring.vx += (STIFFNESS * (goalX - spring.x) - DAMPING * spring.vx) * dt;
  spring.vy += (STIFFNESS * (goalY - spring.y) - DAMPING * spring.vy) * dt;
  spring.x += spring.vx * dt;
  spring.y += spring.vy * dt;
}

const settled = (spring: Spring): boolean =>
  Math.abs(spring.x) < 0.05 && Math.abs(spring.y) < 0.05 && Math.abs(spring.vx) < 0.05 && Math.abs(spring.vy) < 0.05;

interface Letter {
  el: HTMLElement;
  spring: Spring;
  /** Centre of the letter at rest, in page coordinates. */
  cx: number;
  cy: number;
  /** Seconds until the drop-in starts for this letter. */
  delay: number;
  shown: boolean;
}

export function mountLetters(heading: HTMLElement, reduceMotion: boolean): () => void {
  const text = heading.textContent ?? '';
  heading.classList.add('is-ready');
  if (reduceMotion || text.length === 0) return () => {};

  heading.setAttribute('aria-label', text);
  const letters: Letter[] = [];
  const words = text.split(' ');
  const parts: Node[] = [];

  words.forEach((word, index) => {
    const wrap = document.createElement('span');
    wrap.className = 'word';
    wrap.setAttribute('aria-hidden', 'true');
    for (const ch of word) {
      const el = document.createElement('span');
      el.className = 'ch';
      el.textContent = ch;
      wrap.append(el);
      letters.push({ el, spring: { x: 0, y: 0, vx: 0, vy: 0 }, cx: 0, cy: 0, delay: letters.length * 0.055, shown: false });
    }
    parts.push(wrap);
    if (index < words.length - 1) parts.push(document.createTextNode(' '));
  });
  heading.replaceChildren(...parts);

  const measure = () => {
    for (const letter of letters) {
      const rect = letter.el.getBoundingClientRect();
      // The transform moves the box, so take the offset back out.
      letter.cx = rect.left + rect.width / 2 + window.scrollX - letter.spring.x;
      letter.cy = rect.top + rect.height / 2 + window.scrollY - letter.spring.y;
    }
  };

  const pointer = { x: -9999, y: -9999, near: false };
  const canPush = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let frame = 0;
  let last = 0;
  let clock = 0;
  const removers: Array<() => void> = [];

  const render = (letter: Letter) => {
    const { x, y, vx } = letter.spring;
    letter.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${clamp(vx * 0.04, -18, 18).toFixed(2)}deg)`;
  };

  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    clock += dt;

    let busy = false;
    for (const letter of letters) {
      if (!letter.shown) {
        if (clock < letter.delay) {
          busy = true;
          continue;
        }
        // Drop in: start above and let the spring bring it down.
        letter.shown = true;
        letter.spring.y = -70 - (letter.delay % 0.3) * 120;
        letter.el.style.opacity = '1';
      }

      let goalX = 0;
      let goalY = 0;
      if (canPush && pointer.near) {
        const p = push(letter.cx - window.scrollX - pointer.x, letter.cy - window.scrollY - pointer.y);
        goalX = p.x;
        goalY = p.y;
      }
      // Two half steps keep the spring stable on a slow frame.
      step(letter.spring, goalX, goalY, dt / 2);
      step(letter.spring, goalX, goalY, dt / 2);
      render(letter);
      if (!settled(letter.spring) || goalX !== 0 || goalY !== 0) busy = true;
    }

    if (busy) frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  for (const letter of letters) letter.el.style.opacity = '0';

  // The font changes the letter widths, so measure once it is in, and again on resize.
  const ready = document.fonts?.ready ?? Promise.resolve();
  void Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 1200))]).then(() => {
    measure();
    wake();
  });
  removers.push(on(window, 'resize', measure, { passive: true }));

  if (canPush) {
    removers.push(
      on(window, 'pointermove', (event) => {
        const e = event as PointerEvent;
        if (e.pointerType !== 'mouse') return;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        const rect = heading.getBoundingClientRect();
        const near =
          e.clientX > rect.left - RADIUS && e.clientX < rect.right + RADIUS && e.clientY > rect.top - RADIUS && e.clientY < rect.bottom + RADIUS;
        if (near || pointer.near) {
          pointer.near = near;
          wake();
        }
      }),
    );
  }

  return () => {
    cancelAnimationFrame(frame);
    for (const remove of removers) remove();
  };
}
