import { on, select, selectAll } from './dom';
import { getStorage, save, type StorageLike } from './storage';

export type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'mn:theme';

const THEME_COLOR: Record<Theme, string> = { dark: '#0e1317', light: '#e9ece9' };

export function isTheme(value: unknown): value is Theme {
  return value === 'dark' || value === 'light';
}

export function readStoredTheme(storage: Pick<StorageLike, 'getItem'> | null): Theme | null {
  try {
    const raw = storage?.getItem(THEME_STORAGE_KEY);
    return isTheme(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** A saved choice wins; otherwise the operating system preference decides. */
export function resolveInitialTheme(storage: Pick<StorageLike, 'getItem'> | null, prefersLight: boolean): Theme {
  return readStoredTheme(storage) ?? (prefersLight ? 'light' : 'dark');
}

export function applyTheme(root: HTMLElement, theme: Theme): void {
  root.dataset.theme = theme;
  const meta = select<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = THEME_COLOR[theme];
}

/** Picks up the theme the inline script in <head> already applied, then wires the switch. */
export function initTheme(): Theme {
  const storage = getStorage();
  const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  const current = document.documentElement.dataset.theme;
  const initial: Theme = isTheme(current) ? current : resolveInitialTheme(storage, prefersLight);

  const buttons = selectAll<HTMLButtonElement>('[data-set-theme]');

  const set = (theme: Theme) => {
    applyTheme(document.documentElement, theme);
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.setTheme === theme));
    }
  };

  set(initial);

  for (const button of buttons) {
    on(button, 'click', () => {
      const next = button.dataset.setTheme;
      if (!isTheme(next)) return;
      save(storage, THEME_STORAGE_KEY, next);
      set(next);
      document.dispatchEvent(new CustomEvent('mn:themechange', { detail: next }));
    });
  }

  return initial;
}
