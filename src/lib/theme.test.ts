import { describe, expect, it } from 'vitest';
import { isTheme, otherTheme, readStoredTheme, resolveInitialTheme, toggleTheme } from './theme';

const storageWith = (value: string | null) => ({
  getItem: (key: string) => (key === 'mn:theme' ? value : null),
});

describe('theme', () => {
  it('validates supported themes', () => {
    expect(isTheme('dark')).toBe(true);
    expect(isTheme('light')).toBe(true);
    expect(isTheme('auto')).toBe(false);
    expect(isTheme(null)).toBe(false);
  });

  it('reads only valid stored themes', () => {
    expect(readStoredTheme(storageWith('light'))).toBe('light');
    expect(readStoredTheme(storageWith('sepia'))).toBeNull();
    expect(readStoredTheme(storageWith(null))).toBeNull();
  });

  it('prefers the stored choice over the system preference', () => {
    expect(resolveInitialTheme(storageWith('dark'), true)).toBe('dark');
    expect(resolveInitialTheme(storageWith(null), true)).toBe('light');
    expect(resolveInitialTheme(storageWith(null), false)).toBe('dark');
  });

  it('stores an override only when it differs from the system scheme', () => {
    // System is light: toggling to dark pins an override.
    expect(toggleTheme('light', true)).toEqual({ theme: 'dark', stored: 'dark' });
    // Toggling back to light matches the system again: drop the override.
    expect(toggleTheme('dark', true)).toEqual({ theme: 'light', stored: null });
    // System is dark: symmetric behaviour.
    expect(toggleTheme('dark', false)).toEqual({ theme: 'light', stored: 'light' });
    expect(toggleTheme('light', false)).toEqual({ theme: 'dark', stored: null });
  });

  it('flips themes', () => {
    expect(otherTheme('dark')).toBe('light');
    expect(otherTheme('light')).toBe('dark');
  });
});
