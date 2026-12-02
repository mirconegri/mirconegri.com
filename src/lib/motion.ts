import { on, selectAll } from './dom';

/**
 * The small motion layer: headings that decode out of noise, rows that type in, a thin
 * progress line in the nav. Everything is opt-in through the `js-anim` class on <html>
 * (set before first paint, and only when the visitor has not asked for reduced motion),
 * so with no script, or with reduced motion, the page is plainly there.
 */

// Printable ASCII only, so the noise stays on the same grid as the text.
const NOISE = '#%&*+-/<=>?@[]^_{|}~0123456789';

type Lang = 'en' | 'it';

function currentLang(): Lang {
  return document.documentElement.lang === 'it' ? 'it' : 'en';
}

/** Letters resolve from left to right out of random characters. Aborts if the language changes. */
export function decode(el: HTMLElement, duration = 640): void {
  const lang = currentLang();
  const finalText = el.dataset[lang] ?? el.textContent ?? '';
  if (finalText.length === 0) return;

  el.setAttribute('aria-label', finalText);
  const started = performance.now();
  let timer = 0;

  const finish = () => {
    window.clearInterval(timer);
    el.removeAttribute('aria-label');
    el.classList.add('is-decoded');
    if (currentLang() === lang) el.textContent = finalText;
  };

  const step = () => {
    if (currentLang() !== lang) {
      finish();
      return;
    }
    const progress = Math.min(1, (performance.now() - started) / duration);
    if (progress >= 1) {
      finish();
      return;
    }
    const resolved = Math.floor(progress * finalText.length);
    let out = '';
    for (let i = 0; i < finalText.length; i += 1) {
      const ch = finalText[i] ?? '';
      out += i < resolved || ch === ' ' ? ch : (NOISE[Math.floor(Math.random() * NOISE.length)] ?? '#');
    }
    el.textContent = out;
    el.classList.add('is-decoded');
  };

  step();
  timer = window.setInterval(step, 40);
}

export function initMotion(): () => void {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) {
    root.classList.remove('js-anim');
    return () => {};
  }
  root.classList.add('js-anim');

  const removers: Array<() => void> = [];

  // Reveal on first sight: decode headings, let rows type in.
  const seen = new IntersectionObserver(
    (entries, observer) => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        observer.unobserve(el);
        // Rows that arrive together type in one after another.
        el.style.setProperty('--d', `${Math.min(order, 8) * 70}ms`);
        order += 1;
        el.classList.add('in');
        if (el.hasAttribute('data-decode')) decode(el);
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.01 },
  );
  for (const el of selectAll<HTMLElement>('[data-reveal], [data-decode]')) seen.observe(el);

  // Progress line in the nav: how much of the page has been climbed.
  let queued = false;
  const progress = () => {
    queued = false;
    const max = root.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    root.style.setProperty('--p', ratio.toFixed(4));
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(progress);
  };
  removers.push(on(window, 'scroll', onScroll, { passive: true }));
  removers.push(on(window, 'resize', onScroll, { passive: true }));
  progress();

  return () => {
    seen.disconnect();
    for (const remove of removers) remove();
  };
}
