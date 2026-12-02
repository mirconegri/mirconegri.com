import { mountClimb } from './lib/climb';
import { initContact } from './lib/contact';
import { initCursor } from './lib/cursor';
import { select } from './lib/dom';
import { initLanguage } from './lib/i18n';
import { mountMountains } from './lib/mountains';
import { initMotion } from './lib/motion';
import { initTheme } from './lib/theme';

/** Theme and language translate the static markup; the rest binds to what the page has. */
function boot(): void {
  initTheme();
  initLanguage();
  initContact();

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  initMotion();

  const mountains = select<HTMLElement>('[data-mountains]');
  if (mountains) mountMountains(mountains);

  const climb = select<HTMLElement>('[data-climb]');
  if (climb) mountClimb(climb, reduceMotion);

  initCursor();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
