import { Ambient } from './ambient';
import { charWidth, clamp } from './ascii';
import { on, select, selectAll } from './dom';
import { type Cell, createHorizon, type Frame, type Horizon, merge } from './horizon';
import { type Phase, type Sky, skyAt } from './sky';

/**
 * The hero: the sky over Trento as it is right now, drawn in characters. Drag it sideways to
 * move the clock, flick it, or press play and watch a day go by in half a minute. The sun
 * and the moon (with its real phase) are where they really are; the peaks blush at sunrise
 * and sunset. Tap and a ring spreads. Nothing is loaded, nothing is a canvas: it is text.
 */

const HOUR = 3_600_000;
/** One viewport width of dragging is this much time. */
const DRAG_SPAN = 12 * HOUR;
/** While playing, time runs at this many milliseconds per second (an hour in 0.9 s). */
const PLAY_RATE = HOUR / 0.9;
const INTRO_FROM = -5 * HOUR;
const IDLE_GAP = 80; // ms between pictures when nothing is moving but the clouds

/** How far the picture is from real time, and everything that moves it. Pure, no DOM. */
export class Dial {
  /** Milliseconds away from now. */
  offset = 0;
  /** Left over from a flick, milliseconds per second. Fades out by itself. */
  momentum = 0;
  playing = false;
  private held = false;
  private tween: { from: number; to: number; start: number; length: number } | null = null;

  get moving(): boolean {
    return this.tween !== null || this.held || this.playing || Math.abs(this.momentum) > 0;
  }

  /** Eases to `to` over `length` ms. A length of zero jumps. */
  goTo(to: number, length: number, now: number): void {
    this.momentum = 0;
    if (length <= 0) {
      this.offset = to;
      this.tween = null;
      return;
    }
    this.tween = { from: this.offset, to, start: now, length };
  }

  hold(): void {
    this.held = true;
    this.tween = null;
    this.momentum = 0;
  }

  dragBy(ms: number): void {
    this.offset += ms;
  }

  release(velocity: number): void {
    this.held = false;
    this.momentum = velocity;
  }

  advance(dt: number, now: number): void {
    if (this.tween) {
      const { from, to, start, length } = this.tween;
      const progress = clamp((now - start) / length, 0, 1);
      this.offset = from + (to - from) * (1 - (1 - progress) ** 3);
      if (progress >= 1) this.tween = null;
      return;
    }
    if (this.held) return;

    this.offset += (this.momentum + (this.playing ? PLAY_RATE : 0)) * dt;
    this.momentum *= Math.exp(-dt * 3.2);
    if (Math.abs(this.momentum) < 200_000) this.momentum = 0;
  }
}

type Lang = 'en' | 'it';

const PHASE_NAMES: Record<Lang, Record<Phase, string>> = {
  en: { night: 'night', dawn: 'dawn', glow: 'alpenglow', day: 'day', dusk: 'dusk' },
  it: { night: 'notte', dawn: 'alba', glow: 'enrosadira', day: 'giorno', dusk: 'tramonto' },
};

/** "Trento · Thu 11:07 · day · moon 28%": the line under the picture. Always Trento's clock. */
export function describe(date: Date, sky: Sky, lang: Lang): string {
  const clock = new Intl.DateTimeFormat(lang === 'it' ? 'it-IT' : 'en-GB', {
    timeZone: 'Europe/Rome',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);

  const parts = ['Trento', clock.replace(',', ''), PHASE_NAMES[lang][sky.phase]];
  if (sky.moon.altitude > 0) parts.push(`${lang === 'it' ? 'luna' : 'moon'} ${Math.round(sky.moon.lit * 100)}%`);
  return parts.join(' · ');
}

function currentLang(): Lang {
  return document.documentElement.lang === 'it' ? 'it' : 'en';
}

export function mountWorld(root: HTMLElement, reduceMotion: boolean): () => void {
  const view = select<HTMLElement>('[data-world-view]', root);
  const ground = select<HTMLElement>('[data-world-ground]', root);
  const air = select<HTMLElement>('[data-world-air]', root);
  const glow = select<HTMLElement>('[data-world-glow]', root);
  const clock = select<HTMLElement>('[data-world-clock]', root);
  const hud = select<HTMLElement>('.world-hud', root);
  if (!view || !ground || !air || !glow) return () => {};

  const nowButton = select<HTMLButtonElement>('[data-world-now]', root);
  const playButton = select<HTMLButtonElement>('[data-world-play]', root);
  const stepButtons = selectAll<HTMLButtonElement>('[data-world-step]', root);

  const dial = new Dial();
  const removers: Array<() => void> = [];

  let horizon: Horizon | null = null;
  let ambient: Ambient | null = null;
  let sky: Sky = skyAt(new Date());
  let frameData: Frame | null = null;

  let cw = 8;
  let lh = 14;
  let cols = 0;
  let rows = 0;

  let raf = 0;
  let visible = false;
  let last = 0;
  let lastDraw = 0;
  let lastHud = '';
  let lastWarm = -1;
  let lastNowDisabled: boolean | null = null;
  let ready = false;

  // The glow follows the pointer, and drifts to the sun (or the moon) when the pointer rests.
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  let lastPointer = Number.NEGATIVE_INFINITY;

  const date = () => new Date(Date.now() + dial.offset);

  const pixelOf = (cell: Cell | null): { x: number; y: number } | null =>
    cell ? { x: (cell.col + 0.5) * cw, y: (cell.row + 0.5) * lh } : null;

  const paintHud = () => {
    if (clock) {
      const text = describe(date(), sky, currentLang());
      if (text !== lastHud) {
        lastHud = text;
        clock.textContent = text;
      }
    }
    if (nowButton) {
      const away = Math.abs(dial.offset) > 30_000 || dial.playing;
      if (away !== lastNowDisabled) {
        lastNowDisabled = away;
        nowButton.disabled = !away;
      }
    }
  };

  const draw = (now: number) => {
    if (!horizon) return;
    sky = skyAt(date());
    const picture = horizon.render(sky, now);
    ambient?.apply(picture);
    frameData = picture;

    ground.textContent = picture.ground.join('\n');
    air.textContent = picture.air.join('\n');
    glow.textContent = merge(picture).join('\n');

    if (Math.abs(sky.warm - lastWarm) > 0.01) {
      lastWarm = sky.warm;
      root.style.setProperty('--warm', sky.warm.toFixed(2));
    }
    paintHud();
  };

  const place = () => {
    root.style.setProperty('--gx', `${current.x.toFixed(1)}px`);
    root.style.setProperty('--gy', `${current.y.toFixed(1)}px`);
  };

  /** True while the glow is still settling, so the loop knows it has work. */
  const glide = (now: number): boolean => {
    if (now - lastPointer > 2500) {
      const home = pixelOf(frameData?.sun ?? frameData?.moon ?? null);
      target.x = home?.x ?? cols * cw * 0.5;
      target.y = home?.y ?? rows * lh * 0.4;
    }
    const dx = target.x - current.x;
    const dy = target.y - current.y;
    current.x += dx * 0.08;
    current.y += dy * 0.08;
    place();
    return Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5;
  };

  const loop = (now: number) => {
    raf = 0;
    if (!ready || !visible || document.hidden) return;

    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = now;

    dial.advance(dt, now);
    ambient?.update(dt, sky);
    const settling = glide(now);

    const lively = dial.moving || Boolean(ambient?.busy) || settling;
    if (lively || now - lastDraw >= IDLE_GAP) {
      lastDraw = now;
      draw(now);
    }

    raf = requestAnimationFrame(loop);
  };

  /** Starts the loop, or with reduced motion draws once. */
  const wake = () => {
    if (!ready) return;
    if (reduceMotion) {
      if (!raf)
        raf = requestAnimationFrame((now) => {
          raf = 0;
          dial.advance(0, now);
          draw(now);
        });
      return;
    }
    if (raf || !visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };

  const sleep = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const layout = () => {
    const width = view.clientWidth;
    if (width === 0) return;
    cw = charWidth(ground);
    const size = Number.parseFloat(getComputedStyle(ground).fontSize) || 12;
    lh = size * 1.1;

    const nextCols = clamp(Math.floor(width / cw), 24, 220);
    const top = view.getBoundingClientRect().top + window.scrollY;
    const room = window.innerHeight - top - (hud?.offsetHeight ?? 72) - 12;
    const nextRows = clamp(Math.floor(room / lh), 16, nextCols < 64 ? 22 : 30);

    if (nextCols === cols && nextRows === rows) return;
    cols = nextCols;
    rows = nextRows;
    horizon = createHorizon(cols, rows);
    ambient = new Ambient(cols, rows, horizon.line);
    view.style.setProperty('--rows', String(rows));
    draw(performance.now());
  };

  // Pointer: drag to move the clock, tap for a ring, hover for the glow.
  const press: { id: number; x: number; lastX: number; lastT: number; moved: boolean } = { id: -1, x: 0, lastX: 0, lastT: 0, moved: false };
  let velocity = 0;

  const msPerPx = () => DRAG_SPAN / Math.max(1, view.clientWidth);
  const touched = () => root.setAttribute('data-touched', 'true');

  removers.push(
    on(view, 'pointerdown', (event) => {
      const e = event as PointerEvent;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      press.id = e.pointerId;
      press.x = e.clientX;
      press.lastX = e.clientX;
      press.lastT = e.timeStamp;
      press.moved = false;
      velocity = 0;
      view.setPointerCapture(e.pointerId);
    }),
    on(view, 'pointermove', (event) => {
      const e = event as PointerEvent;
      if (e.pointerId !== press.id) return;
      if (!press.moved && Math.abs(e.clientX - press.x) > 5) {
        press.moved = true;
        dial.hold();
        view.classList.add('is-dragging');
        touched();
      }
      if (!press.moved) return;

      const dx = e.clientX - press.lastX;
      const dt = Math.max(1, e.timeStamp - press.lastT) / 1000;
      velocity = velocity * 0.6 + ((dx / dt) * msPerPx()) * 0.4;
      dial.dragBy(dx * msPerPx());
      press.lastX = e.clientX;
      press.lastT = e.timeStamp;
      wake();
    }),
  );

  const end = (event: Event) => {
    const e = event as PointerEvent;
    if (e.pointerId !== press.id) return;
    press.id = -1;
    view.classList.remove('is-dragging');
    if (press.moved) {
      // A pause before letting go means no flick.
      dial.release(e.timeStamp - press.lastT > 90 || e.type === 'pointercancel' ? 0 : clamp(velocity, -12 * HOUR, 12 * HOUR));
    } else if (e.type === 'pointerup' && ambient && !reduceMotion) {
      const rect = view.getBoundingClientRect();
      ambient.ripple(Math.round((e.clientX - rect.left) / cw), Math.round((e.clientY - rect.top) / lh));
      touched();
    }
    wake();
  };
  removers.push(on(view, 'pointerup', end), on(view, 'pointercancel', end));

  removers.push(
    on(window, 'pointermove', (event) => {
      const e = event as PointerEvent;
      if (e.pointerType === 'touch') return;
      const rect = view.getBoundingClientRect();
      target.x = e.clientX - rect.left;
      target.y = e.clientY - rect.top;
      lastPointer = performance.now();
      if (reduceMotion) {
        current.x = target.x;
        current.y = target.y;
        place();
      } else {
        wake();
      }
    }),
  );

  // Buttons.
  for (const button of stepButtons) {
    removers.push(
      on(button, 'click', () => {
        const hours = Number(button.dataset.worldStep) || 0;
        dial.goTo(dial.offset + hours * HOUR, reduceMotion ? 0 : 520, performance.now());
        touched();
        wake();
      }),
    );
  }

  if (nowButton) {
    removers.push(
      on(nowButton, 'click', () => {
        dial.playing = false;
        syncPlay();
        dial.goTo(0, reduceMotion ? 0 : 900, performance.now());
        wake();
      }),
    );
  }

  const syncPlay = () => {
    if (!playButton) return;
    playButton.setAttribute('aria-pressed', String(dial.playing));
    const en = dial.playing ? 'pause' : 'play';
    const it = dial.playing ? 'pausa' : 'avvia';
    playButton.dataset.en = en;
    playButton.dataset.it = it;
    playButton.textContent = currentLang() === 'it' ? it : en;
  };

  if (playButton) {
    if (reduceMotion) {
      playButton.hidden = true;
    } else {
      removers.push(
        on(playButton, 'click', () => {
          dial.playing = !dial.playing;
          syncPlay();
          touched();
          wake();
        }),
      );
    }
  }

  removers.push(
    on(document, 'mn:languagechange', () => {
      lastHud = '';
      syncPlay();
      paintHud();
    }),
    on(document, 'visibilitychange', () => (document.hidden ? sleep() : wake())),
  );

  const observer = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) wake();
    else sleep();
  });
  observer.observe(root);

  let lastWidth = 0;
  let lastHeight = 0;
  const resize = new ResizeObserver(() => {
    if (view.clientWidth === lastWidth && window.innerHeight === lastHeight) return;
    lastWidth = view.clientWidth;
    lastHeight = window.innerHeight;
    layout();
    wake();
  });
  resize.observe(view);

  // The column count depends on the real character width, so wait for the web font.
  const fonts = document.fonts?.ready ?? Promise.resolve();
  void Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1200))]).then(() => {
    ready = true;
    root.classList.add('is-live');
    layout();
    syncPlay();

    const home = pixelOf(frameData?.sun ?? frameData?.moon ?? null);
    current.x = target.x = home?.x ?? cols * cw * 0.5;
    current.y = target.y = home?.y ?? rows * lh * 0.4;
    place();

    // The picture dawns in: the clock runs the last few hours, then settles on now.
    if (!reduceMotion) {
      dial.offset = INTRO_FROM;
      dial.goTo(0, 2600, performance.now());
    }
    draw(performance.now());
    wake();
  });

  return () => {
    sleep();
    observer.disconnect();
    resize.disconnect();
    for (const remove of removers) remove();
  };
}
