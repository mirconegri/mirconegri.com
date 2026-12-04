import { on } from './dom';

/**
 * Embers: the pointer sheds small glowing characters that rise and fade. One canvas for the
 * whole page, drawn only while there is something to draw.
 */
interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  glyph: string;
}

const GLYPHS = ['.', ':', '*', '+', "'", '`'];

function mountEmbers(): (x: number, y: number) => void {
  const canvas = document.createElement('canvas');
  canvas.className = 'embers';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const embers: Ember[] = [];
  let ratio = 1;
  let frame = 0;
  let last = 0;
  let color = '#f4909c';
  let colorAt = 0;
  let from: { x: number; y: number } | null = null;

  const resizeCanvas = () => {
    ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
  };
  resizeCanvas();
  on(window, 'resize', resizeCanvas, { passive: true });

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = embers.length - 1; i >= 0; i -= 1) {
      const e = embers[i];
      if (!e) continue;
      e.age += dt;
      if (e.age >= e.life) {
        embers.splice(i, 1);
        continue;
      }
      e.vy *= 0.985;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      ctx.globalAlpha = (1 - e.age / e.life) ** 1.2;
      ctx.font = `700 ${e.size}px 'Space Mono', monospace`;
      ctx.fillText(e.glyph, e.x, e.y);
    }
    ctx.globalAlpha = 1;

    frame = embers.length > 0 ? requestAnimationFrame(tick) : 0;
    if (frame === 0) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  };

  return (x, y) => {
    if (performance.now() - colorAt > 400) {
      colorAt = performance.now();
      color = getComputedStyle(document.documentElement).getPropertyValue('--glow').trim() || color;
    }

    // Shed one ember per ~16px travelled, so a fast stroke leaves a longer trail.
    const distance = from ? Math.hypot(x - from.x, y - from.y) : 0;
    const count = from ? Math.min(4, Math.floor(distance / 16)) : 0;
    for (let i = 0; i < count && embers.length < 90; i += 1) {
      const t = (i + 1) / (count + 1);
      embers.push({
        x: from ? from.x + (x - from.x) * t + (Math.random() - 0.5) * 6 : x,
        y: from ? from.y + (y - from.y) * t + (Math.random() - 0.5) * 6 : y,
        vx: (Math.random() - 0.5) * 26,
        vy: -(14 + Math.random() * 34),
        age: 0,
        life: 0.7 + Math.random() * 0.8,
        size: 12 + Math.random() * 7,
        glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? '.',
      });
    }
    if (count > 0 || !from) from = { x, y };
    if (!frame && embers.length > 0) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
}

/**
 * A plus sign that trails the mouse and turns into an x over links and buttons, and sheds
 * embers as it moves. Only for a real mouse: touch screens, keyboards and
 * `prefers-reduced-motion` (no trail, no embers, the plus sticks to the pointer) are
 * handled, and the system cursor comes back on text fields.
 */
export function initCursor(): void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const shed = reduceMotion.matches ? null : mountEmbers();

  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  const glyph = document.createElement('span');
  glyph.className = 'cursor-glyph';
  glyph.textContent = '+';
  el.append(glyph);
  document.body.append(el);

  let x = 0;
  let y = 0;
  let cx = 0;
  let cy = 0;
  let frame = 0;
  let shown = false;

  const render = () => {
    el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
  };

  const tick = () => {
    const ease = reduceMotion.matches ? 1 : 0.3;
    cx += (x - cx) * ease;
    cy += (y - cy) * ease;
    render();
    frame = Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1 ? requestAnimationFrame(tick) : 0;
  };

  on(window, 'pointermove', (event) => {
    const pointer = event as PointerEvent;
    if (pointer.pointerType !== 'mouse') return;

    x = pointer.clientX;
    y = pointer.clientY;

    if (!shown) {
      shown = true;
      cx = x;
      cy = y;
      render();
      root.classList.add('has-cursor');
      el.classList.add('is-on');
    }

    const over = pointer.target instanceof Element ? pointer.target : null;
    el.classList.toggle('is-link', Boolean(over?.closest('a, button, label')));
    const drag = Boolean(over?.closest('[data-world-view]'));
    if (drag !== el.classList.contains('is-drag')) {
      el.classList.toggle('is-drag', drag);
      glyph.textContent = drag ? '<+>' : '+';
    }
    const onText = Boolean(over?.closest('input:not([type="checkbox"]), textarea'));
    el.classList.toggle('is-text', onText);
    if (!onText) shed?.(x, y);

    if (!frame) frame = requestAnimationFrame(tick);
  });

  on(document.documentElement, 'mouseleave', () => el.classList.remove('is-on'));
  on(document.documentElement, 'mouseenter', () => {
    if (shown) el.classList.add('is-on');
  });
}
