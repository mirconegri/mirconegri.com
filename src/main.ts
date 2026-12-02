import { initContact } from './lib/contact';
import { initCursor } from './lib/cursor';
import { select } from './lib/dom';
import { initLanguage } from './lib/i18n';
import { mountMountains } from './lib/mountains';
import { initTheme } from './lib/theme';

/** Theme and language translate the static markup; the rest binds to what the page has. */
function boot(): void {
  initTheme();
  initLanguage();
  initContact();

  const mountains = select<HTMLElement>('[data-mountains]');
  if (mountains) mountMountains(mountains);

  initCursor();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
