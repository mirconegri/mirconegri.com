import { initContact } from './lib/contact';
import { initLanguage } from './lib/i18n';
import { initTheme } from './lib/theme';

/** Theme and language translate the static markup; contact binds to the form. */
function boot(): void {
  initTheme();
  initLanguage();
  initContact();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
