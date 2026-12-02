import { applyTheme, isTheme, readStoredTheme, resolveInitialTheme } from './theme';

const store = (value: string | null) => ({ getItem: () => value });

describe('theme', () => {
  it('validates values', () => {
    expect(isTheme('dark')).toBe(true);
    expect(isTheme('light')).toBe(true);
    expect(isTheme('sepia')).toBe(false);
  });

  it('a saved choice beats the system preference', () => {
    expect(resolveInitialTheme(store('dark'), true)).toBe('dark');
    expect(resolveInitialTheme(store('light'), false)).toBe('light');
  });

  it('falls back to the system preference', () => {
    expect(resolveInitialTheme(store(null), true)).toBe('light');
    expect(resolveInitialTheme(store(null), false)).toBe('dark');
    expect(readStoredTheme(store('nope'))).toBeNull();
  });

  it('sets data-theme and the browser theme colour', () => {
    document.head.innerHTML = '<meta name="theme-color" content="#000000" />';
    applyTheme(document.documentElement, 'light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content).toBe('#e9ece9');
  });
});
