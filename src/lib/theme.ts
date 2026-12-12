import { on, select } from './dom';

export type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'mn:theme';

export interface StorageLike {
  getItem(key: string): string | null;
}

export function isTheme(value: unknown): value is Theme {
  return value === 'dark' || value === 'light';
}

export function readStoredTheme(storage: StorageLike): Theme | null {
  const raw = storage.getItem(THEME_STORAGE_KEY);
  return isTheme(raw) ? raw : null;
}

// Stored choice takes priority over system preference.
export function resolveInitialTheme(storage: StorageLike, prefersLight: boolean): Theme {
  return readStoredTheme(storage) ?? (prefersLight ? 'light' : 'dark');
}

export function otherTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}

export interface ThemeToggleResult {
  theme: Theme;
  stored: Theme | null;
}

// Toggling selects the opposite of the rendered scheme. When that target is
// the system preference, the stored override is dropped instead of pinning
// the scheme against future system changes.
export function toggleTheme(current: Theme, prefersLight: boolean): ThemeToggleResult {
  const theme = otherTheme(current);
  const system: Theme = prefersLight ? 'light' : 'dark';
  return { theme, stored: theme === system ? null : theme };
}

// Applies theme attribute and matches the color-scheme and theme-color metas,
// so browser UI (scrollbars, form controls, mobile chrome) follows the theme.
export function applyTheme(root: HTMLElement, theme: Theme): void {
  root.dataset.theme = theme;
  const scheme = select<HTMLMetaElement>('meta[name="color-scheme"]');
  if (scheme) scheme.content = theme;
  const meta = select<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#08090b' : '#f3f1ec';
}

// Resolves current theme and binds the dark/light toggle control.
export function initTheme(): Theme {
  const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  const initial = isTheme(document.documentElement.dataset.theme)
    ? (document.documentElement.dataset.theme as Theme)
    : resolveInitialTheme(localStorage, prefersLight);

  applyTheme(document.documentElement, initial);

  const button = select<HTMLButtonElement>('[data-theme-toggle]');
  const sync = () =>
    button?.setAttribute('aria-label', `Switch to ${otherTheme(document.documentElement.dataset.theme as Theme)} theme`);
  const announce = (theme: Theme) => {
    applyTheme(document.documentElement, theme);
    sync();
    document.dispatchEvent(new CustomEvent('mn:themechange', { detail: theme }));
  };

  sync();
  if (button) {
    on(button, 'click', () => {
      const current = document.documentElement.dataset.theme as Theme;
      const { theme: next, stored } = toggleTheme(current, window.matchMedia('(prefers-color-scheme: light)').matches);
      if (stored) localStorage.setItem(THEME_STORAGE_KEY, stored);
      else localStorage.removeItem(THEME_STORAGE_KEY);
      announce(next);
    });
  }

  // Keep open tabs in step when the override changes in another tab.
  on(window, 'storage', (event) => {
    const storageEvent = event as StorageEvent;
    if (storageEvent.key !== THEME_STORAGE_KEY) return;
    const next = isTheme(storageEvent.newValue)
      ? storageEvent.newValue
      : window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark';
    if (next !== document.documentElement.dataset.theme) announce(next);
  });

  return initial;
}
