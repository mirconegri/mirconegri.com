import { afterEach, beforeEach, vi } from 'vitest';
import { decode, initMotion } from './motion';

function heading(en: string, it: string): HTMLElement {
  const el = document.createElement('h2');
  el.dataset.en = en;
  el.dataset.it = it;
  el.textContent = en;
  document.body.append(el);
  return el;
}

beforeEach(() => {
  vi.useFakeTimers();
  document.documentElement.lang = 'en';
  document.documentElement.className = '';
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('decode', () => {
  it('scrambles first, keeps the length, and settles on the real text', () => {
    const el = heading('projects', 'progetti');
    decode(el, 200);

    vi.advanceTimersByTime(80);
    expect(el.textContent).toHaveLength('projects'.length);
    expect(el.textContent).not.toBe('projects');
    expect(el.getAttribute('aria-label')).toBe('projects');

    vi.advanceTimersByTime(400);
    expect(el.textContent).toBe('projects');
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  it('only ever shows printable ASCII while it runs', () => {
    const el = heading('volunteering', 'volontariato');
    decode(el, 400);
    for (let i = 0; i < 10; i += 1) {
      vi.advanceTimersByTime(40);
      expect(el.textContent).toMatch(/^[\x20-\x7e]*$/);
    }
  });

  it('keeps spaces in place', () => {
    const el = heading('two words', 'due parole');
    decode(el, 400);
    vi.advanceTimersByTime(40);
    expect(el.textContent?.[3]).toBe(' ');
  });

  it('leaves the new text alone when the language changes mid-way', () => {
    const el = heading('education', 'formazione');
    decode(el, 400);
    vi.advanceTimersByTime(80);

    // What the language switch does: new language on <html>, new text on the node.
    document.documentElement.lang = 'it';
    el.textContent = 'formazione';
    vi.advanceTimersByTime(600);

    expect(el.textContent).toBe('formazione');
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  it('does nothing for an empty element', () => {
    const el = document.createElement('h2');
    decode(el);
    expect(el.hasAttribute('aria-label')).toBe(false);
  });
});

describe('initMotion', () => {
  const stubObservers = () => {
    class Observer {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', Observer);
  };

  it('turns the motion class off for visitors who ask for reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    document.documentElement.classList.add('js-anim');
    initMotion();
    expect(document.documentElement.classList.contains('js-anim')).toBe(false);
  });

  it('turns it on otherwise, and cleans up', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    stubObservers();
    const stop = initMotion();
    expect(document.documentElement.classList.contains('js-anim')).toBe(true);
    expect(document.documentElement.style.getPropertyValue('--p')).not.toBe('');
    stop();
  });
});
