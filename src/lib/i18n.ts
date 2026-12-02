import { on, selectAll } from './dom';
import { getStorage, save, type StorageLike } from './storage';

export type Lang = 'en' | 'it';

export const LANG_STORAGE_KEY = 'mn:lang';
export const DEFAULT_LANG: Lang = 'en';

export function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'it';
}

export function readStoredLang(storage: Pick<StorageLike, 'getItem'> | null): Lang | null {
  try {
    const raw = storage?.getItem(LANG_STORAGE_KEY);
    return isLang(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** `?lang=it` makes a link open in Italian. Anything else is ignored. */
export function langFromSearch(search: string): Lang | null {
  const value = new URLSearchParams(search).get('lang');
  return isLang(value) ? value : null;
}

/** The link wins, then the saved choice, then English whatever the browser locale is. */
export function resolveInitialLang(search: string, storage: Pick<StorageLike, 'getItem'> | null): Lang {
  return langFromSearch(search) ?? readStoredLang(storage) ?? DEFAULT_LANG;
}

/**
 * Swaps every translated node under root and returns how many were applied.
 *   data-en / data-it                  inner HTML (the markup is authored in this repo, so it is trusted)
 *   data-content-en / data-content-it  `content` of a <meta>
 *   data-label-en / data-label-it      aria-label
 *   data-ph-en / data-ph-it            placeholder
 */
export function applyLanguage(root: ParentNode, lang: Lang): number {
  let applied = 0;

  for (const element of selectAll<HTMLElement>('[data-en], [data-it]', root)) {
    const markup = element.getAttribute(`data-${lang}`);
    if (markup === null) continue;
    // <title> only holds text.
    if (element.tagName === 'TITLE') element.textContent = markup;
    else element.innerHTML = markup;
    applied += 1;
  }

  const attributes: Array<[string, string]> = [
    ['content', 'data-content'],
    ['aria-label', 'data-label'],
    ['placeholder', 'data-ph'],
  ];

  for (const [target, prefix] of attributes) {
    for (const element of selectAll<HTMLElement>(`[${prefix}-en], [${prefix}-it]`, root)) {
      const value = element.getAttribute(`${prefix}-${lang}`);
      if (value === null) continue;
      element.setAttribute(target, value);
      applied += 1;
    }
  }

  return applied;
}

export function initLanguage(): Lang {
  const storage = getStorage();
  const fromLink = langFromSearch(window.location.search);
  const initial = resolveInitialLang(window.location.search, storage);

  // A shared Italian link also carries over to the other pages.
  if (fromLink) save(storage, LANG_STORAGE_KEY, fromLink);

  const buttons = selectAll<HTMLButtonElement>('[data-set-lang]');

  const set = (lang: Lang) => {
    document.documentElement.lang = lang;
    applyLanguage(document, lang);
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.setLang === lang));
    }
  };

  set(initial);

  for (const button of buttons) {
    on(button, 'click', () => {
      const next = button.dataset.setLang;
      if (!isLang(next) || next === document.documentElement.lang) return;
      save(storage, LANG_STORAGE_KEY, next);
      set(next);
      document.dispatchEvent(new CustomEvent('mn:languagechange', { detail: next }));
    });
  }

  return initial;
}
