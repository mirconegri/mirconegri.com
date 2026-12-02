import { on } from './dom';

/**
 * A plus sign that trails the mouse and turns into an x over links and buttons.
 * Only for a real mouse: touch screens, keyboards and `prefers-reduced-motion` (no trail,
 * the plus sticks to the pointer) are handled, and the system cursor comes back on text fields.
 */
export function initCursor(): void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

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
    el.classList.toggle('is-text', Boolean(over?.closest('input:not([type="checkbox"]), textarea')));

    if (!frame) frame = requestAnimationFrame(tick);
  });

  on(document.documentElement, 'mouseleave', () => el.classList.remove('is-on'));
  on(document.documentElement, 'mouseenter', () => {
    if (shown) el.classList.add('is-on');
  });
}
