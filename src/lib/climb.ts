import { charWidth, clamp } from './ascii';
import { on, select, selectAll } from './dom';
import { createScene, Snow, type Scene } from './scene';

/**
 * The education section as a climb. The section is tall and its stage is pinned (CSS
 * `position: sticky`); scrolling through it moves `p` from 0 to 1. `p` drives the ASCII
 * picture, a marker (@) up the trail, which station is reached, and the year shown.
 *
 * Without motion (reduced motion, or no pinning in CSS) nothing runs: one still picture and
 * every station is shown as reached.
 */

const STILL_P = 0.58;

interface Station {
  item: HTMLElement;
  year: number;
  /** Position along the climb, 0 at the bottom row, 1 at the top row. */
  at: number;
}

export function mountClimb(section: HTMLElement, reduceMotion: boolean): () => void {
  const stage = select<HTMLElement>('[data-climb-stage]', section);
  const view = select<HTMLElement>('[data-climb-view]', section);
  const base = select<HTMLElement>('[data-scene-base]', section);
  const glow = select<HTMLElement>('[data-scene-glow]', section);
  const yearEl = select<HTMLElement>('[data-climb-year]', section);
  const trail = select<HTMLElement>('[data-path]', section);
  const climber = select<HTMLElement>('[data-climber]', section);
  if (!stage || !view || !base || !glow || !trail) return () => {};

  const items = selectAll<HTMLElement>(':scope > li', trail);
  // The list reads newest first (the top of the mountain first); the climb starts at the bottom.
  const stations: Station[] = items.map((item, index) => ({
    item,
    year: Number(item.dataset.year) || 0,
    at: items.length > 1 ? (items.length - 1 - index) / (items.length - 1) : 0,
  }));
  const bottomUp = stations.slice().sort((a, b) => a.at - b.at);

  let scene: Scene | null = null;
  let snow: Snow | null = null;
  let cell = { w: 8, h: 15 };
  let centres: number[] = [];

  const pinned = () => !reduceMotion && getComputedStyle(stage).position === 'sticky';

  const measure = () => {
    const fontSize = parseFloat(getComputedStyle(base).fontSize) || 14;
    const lineHeight = parseFloat(getComputedStyle(base).lineHeight) || fontSize * 1.1;
    cell = { w: charWidth(base), h: lineHeight };
    const cols = Math.max(20, Math.floor(view.clientWidth / cell.w));
    const rows = Math.max(10, Math.floor(view.clientHeight / cell.h));
    if (!scene || scene.cols !== cols || scene.rows !== rows) {
      scene = createScene(cols, rows);
      snow = new Snow(cols, rows);
    }
    // Where the marker stops: the first line of each row, measured from the top of the trail.
    centres = items.map((item) => item.offsetTop + (parseFloat(getComputedStyle(item).paddingTop) || 0));
  };

  /** How far through the climb the page is: 0 when the stage pins, 1 when it lets go. */
  const readProgress = (): number => {
    const travel = section.offsetHeight - stage.offsetHeight;
    if (travel <= 0) return STILL_P;
    const top = parseFloat(getComputedStyle(stage).top) || 0;
    return clamp((top - section.getBoundingClientRect().top) / travel, 0, 1);
  };

  const yearAt = (p: number): number => {
    if (bottomUp.length === 0) return 0;
    const f = p * (bottomUp.length - 1);
    const lower = Math.floor(f);
    const a = bottomUp[lower]?.year ?? 0;
    const b = bottomUp[Math.min(bottomUp.length - 1, lower + 1)]?.year ?? a;
    return Math.round(a + (b - a) * (f - lower));
  };

  let lastText = '';
  let lastYear = -1;
  let lastAt = -2;

  const paintText = (lines: string[]) => {
    const text = lines.join('\n');
    if (text === lastText) return;
    lastText = text;
    base.textContent = text;
    glow.textContent = text;
    view.classList.add('has-art');
  };

  const place = (p: number) => {
    if (!scene) return;
    const sun = scene.sun(p);
    view.style.setProperty('--gx', `${((sun.col + 0.5) * cell.w).toFixed(1)}px`);
    view.style.setProperty('--gy', `${((sun.row + 0.5) * cell.h).toFixed(1)}px`);

    if (yearEl) {
      const year = yearAt(p);
      if (year !== lastYear) {
        lastYear = year;
        yearEl.textContent = String(year);
      }
    }

    // Stations: reached once the marker has passed them; the nearest one is the current one.
    const f = p * (bottomUp.length - 1);
    const nearest = Math.round(f);
    const reached = bottomUp.filter((station) => p >= station.at - 0.03).length;
    const state = nearest * 100 + reached;
    if (state !== lastAt || !pinned()) {
      lastAt = state;
      bottomUp.forEach((station, index) => {
        station.item.classList.toggle('on', pinned() ? p >= station.at - 0.03 : true);
        station.item.classList.toggle('at', pinned() && index === nearest);
      });
    }

    if (climber && centres.length === items.length && centres.length > 0) {
      const lower = Math.floor(f);
      const upper = Math.min(bottomUp.length - 1, lower + 1);
      const yOf = (k: number) => centres[items.length - 1 - k] ?? 0;
      const y = yOf(lower) + (yOf(upper) - yOf(lower)) * (f - lower);
      climber.style.transform = `translateY(${y.toFixed(1)}px)`;
    }
  };

  const drawStill = () => {
    measure();
    if (!scene) return;
    paintText(scene.render(STILL_P, 0));
    place(STILL_P);
    for (const station of stations) station.item.classList.add('on');
    stage.classList.remove('is-live');
  };

  const removers: Array<() => void> = [];
  const resize = new ResizeObserver(() => {
    if (!live) {
      drawStill();
      return;
    }
    measure();
    lastText = '';
  });
  resize.observe(view);

  let live = false;
  let frame = 0;
  let p = readProgress();
  let last = performance.now();
  let lastDraw = 0;

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!pinned()) {
      // The page changed (a resize turned pinning off): fall back to the still picture.
      live = false;
      cancelAnimationFrame(frame);
      frame = 0;
      drawStill();
      return;
    }

    const target = readProgress();
    const previous = p;
    p += (target - p) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - p) < 0.0004) p = target;
    const velocity = dt > 0 ? Math.abs(p - previous) / dt : 0;
    const energy = clamp(velocity * 1.6, 0, 1);

    // Idle: redraw about 15 times a second (stars twinkle, snow drifts). Scrolling: every frame.
    if (energy < 0.01 && now - lastDraw < 66) return;
    lastDraw = now;

    if (!scene || !snow) return;
    snow.update(dt, energy);
    paintText(snow.apply(scene.render(p, now), p));
    place(p);
  };

  const start = () => {
    if (frame || !live) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const boot = () => {
    measure();
    if (!pinned()) {
      drawStill();
      return;
    }
    live = true;
    stage.classList.add('is-live');
    p = readProgress();
    lastText = '';
    lastAt = -2;
    start();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      if (!live) return;
      if (entries.some((entry) => entry.isIntersecting)) start();
      else stop();
    },
    { rootMargin: '200px 0px' },
  );
  observer.observe(section);

  removers.push(on(document, 'visibilitychange', () => (document.hidden ? stop() : start())));
  removers.push(on(document, 'mn:languagechange', () => scene && measure()));

  // The column count depends on the real width of the web font.
  const fonts = document.fonts?.ready ?? Promise.resolve();
  void Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1200))]).then(boot);

  return () => {
    stop();
    observer.disconnect();
    resize.disconnect();
    for (const remove of removers) remove();
  };
}
