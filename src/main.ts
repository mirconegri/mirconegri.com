import { mountClimb } from './lib/climb';
import { initContact } from './lib/contact';
import { initCursor } from './lib/cursor';
import { select } from './lib/dom';
import { initLanguage } from './lib/i18n';
import { initMotion } from './lib/motion';
import { mountLetters } from './lib/play';
import { initTheme } from './lib/theme';
import { mountWorld } from './lib/world';

/** Theme and language translate the static markup; the rest binds to what the page has. */
function boot(): void {
  initTheme();
  initLanguage();
  initContact();

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  initMotion();

  const name = select<HTMLElement>('.name');
  if (name) mountLetters(name, reduceMotion);

  const world = select<HTMLElement>('[data-world]');
  if (world) mountWorld(world, reduceMotion);

  const climb = select<HTMLElement>('[data-climb]');
  if (climb) mountClimb(climb, reduceMotion);

  initCursor();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
