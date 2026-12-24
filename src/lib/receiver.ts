import { type CellSize, type Painter, createPainter, measureChar } from './atlas';
import { BAND, CHANNELS, CHANNEL_NAMES, SPAN, STEP, STEP_BIG, WHEEL, type ChannelId, channelById, formatPos, jump, posAtFraction } from './band';
import { on, select, selectAll } from './dom';
import { type Cells, type Grid, type Scratch, makeCells, makeScratch, renderField } from './field';
import { type Mask, fitTitle } from './glyphs';
import { FAMILY, fitGrid } from './grid';
import type { Lang } from './i18n';
import { spectrumRows } from './spectrum';
import { type Band, createTicker, lagBands } from './lag';
import { Tuner, type TunerView } from './tuner';

/**
 * The receiver: the ASCII field on a 2D canvas, the dial, the readout and every way to move the dial.
 *
 * A frame is drawn whenever the dial moves, the window changes size or the language changes. Between those the
 * lag keeps going: a small ticker (`lag.ts`) redoes a band of rows of the static a few times a second, so the
 * screen is never a still picture. It keeps to a small share of the time, stops while a panel is open or the
 * page is hidden, and does not start at all for a visitor who asked for reduced motion.
 */

/** Fewest pixels a channel may take. Below it the whole band no longer fits, so the scale slides under a fixed needle. */
const MIN_PPM = 120;
const SLIDING_PPM = 130;
/** Tallest title, in cells per pixel-row of its letters, on the coarse grid. */
const TITLE_SCALE = 2.5;
/** A preset takes the dial across the whole band in this long, and any preset at least 0.6 of it (see `sweepTime`): over a second. */
const SWEEP_MS = 1800;
const JUMP_MS = 450;
/** The lag: at most this many ticks a second, taking at most this share of the time. */
const LAG_FPS = 9;
const LAG_DUTY = 0.1;

const COPY = {
  en: {
    none: 'no signal',
    weak: 'weak signal',
    locked: 'locked',
    tuning: 'tuning',
    open: '[open]',
    hintMouse: 'Move the mouse across the band to tune.',
    hintTouch: 'Drag the dial sideways to tune.',
    keysMouse: 'click locks, arrows tune, enter opens, i for the index',
    keysTouch: 'drag to tune, tap a channel to open it',
    found: (n: string, name: string) => `Channel ${n}, ${name}. Press enter to open.`,
    lost: 'No signal.',
    value: (f: string, text: string) => `channel ${f}, ${text}`,
  },
  it: {
    none: 'nessun segnale',
    weak: 'segnale debole',
    locked: 'bloccato',
    tuning: 'in ricerca',
    open: '[apri]',
    hintMouse: 'Muovi il mouse lungo la banda per sintonizzare.',
    hintTouch: 'Trascina il quadrante di lato per sintonizzare.',
    keysMouse: 'il clic blocca, le frecce sintonizzano, invio apre, i per l’indice',
    keysTouch: 'trascina per sintonizzare, tocca un canale per aprirlo',
    found: (n: string, name: string) => `Canale ${n}, ${name}. Premi invio per aprire.`,
    lost: 'Nessun segnale.',
    value: (f: string, text: string) => `canale ${f}, ${text}`,
  },
} as const;

export interface ReceiverOptions {
  /** Raw dial position at load, in channel units. */
  start: number;
  reduceMotion: boolean;
  /** True while a panel is open: the dial ignores input. */
  isBlocked: () => boolean;
  onOpen: (id: ChannelId, opener?: HTMLElement | null) => void;
  onIndex: (opener?: HTMLElement | null) => void;
}

export interface Receiver {
  tuner: Tuner;
  /** Slides to a signal through the static, then opens it. */
  sweepAndOpen: (id: ChannelId, opener?: HTMLElement | null) => void;
  /** Stops a sweep that has not opened its panel yet (Back, Esc, a newer move). */
  cancelPending: () => void;
  /** The channel the dial is tuned to, or null between signals. */
  tunedChannel: () => ChannelId | null;
  announce: (text: string) => void;
  /** Redraws what depends on the language. */
  refresh: () => void;
  focus: () => void;
}

interface Layout {
  grid: Grid;
  cell: CellSize;
  ppm: number;
  dialWidth: number;
  sliding: boolean;
}

function currentLang(): Lang {
  return document.documentElement.lang === 'it' ? 'it' : 'en';
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

interface Elements {
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  dial: HTMLElement;
  track: HTMLElement;
  spectrum: HTMLElement;
  scale: HTMLElement;
  needle: HTMLElement;
}

function collect(): Elements | null {
  const stage = select<HTMLElement>('[data-stage]');
  const canvas = select<HTMLCanvasElement>('[data-field]');
  const dial = select<HTMLElement>('[data-dial]');
  const track = select<HTMLElement>('[data-track]');
  const spectrum = select<HTMLElement>('[data-spectrum]');
  const scale = select<HTMLElement>('[data-scale]');
  const needle = select<HTMLElement>('[data-needle]');
  if (!stage || !canvas || !dial || !track || !spectrum || !scale || !needle) return null;
  return { stage, canvas, dial, track, spectrum, scale, needle };
}

/** The width the text of an element is really drawn at, or 0 where the page cannot say (no layout). */
function textWidth(element: HTMLElement): number {
  const range = document.createRange();
  range.selectNodeContents(element);
  return typeof range.getBoundingClientRect === 'function' ? range.getBoundingClientRect().width : 0;
}

export function mountReceiver(options: ReceiverOptions): Receiver | null {
  const elements = collect();
  if (!elements) return null;
  const { stage, canvas, dial, track, spectrum, scale, needle } = elements;
  const posEl = select<HTMLElement>('[data-pos]');
  const meterEl = select<HTMLElement>('[data-meter]');
  const channelEl = select<HTMLElement>('[data-channel]');
  const stateEl = select<HTMLElement>('[data-state]');
  const openBtn = select<HTMLButtonElement>('[data-open]');
  const hintEl = select<HTMLElement>('[data-hint]');
  const announceEl = select<HTMLElement>('[data-announce]');

  const presets = selectAll<HTMLButtonElement>('[data-preset]');
  // The marker that travels under the tuned preset instead of jumping.
  const presetMarker = document.createElement('i');
  presetMarker.className = 'preset-marker';
  presetMarker.setAttribute('aria-hidden', 'true');
  presets[0]?.parentElement?.parentElement?.append(presetMarker);
  const tuner = new Tuner(options.start);
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const ctx = canvas.getContext('2d');

  let layout: Layout | null = null;
  let painter: Painter | null = null;
  let cells: Cells | null = null;
  let scratch: Scratch | null = null;
  let titleKey = '';
  let titleMask: Mask | null = null;
  let layoutDirty = true;
  let queued = false;
  let interacted = false;
  let hintKey = '';
  let announced: ChannelId | null = null;
  let pointerType = 'mouse';
  let lagTick = 0;

  /* ------------------------------------------------------------- scale */

  for (const channel of CHANNELS) {
    const label = document.createElement('span');
    label.textContent = `CH ${pad(channel.n)}`;
    label.style.left = `calc(var(--ppm) * ${channel.pos - BAND.min} * 1px)`;
    scale.append(label);
  }

  /* ------------------------------------------------------------ layout */

  function measure(): void {
    const rect = stage.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    const { fontSize, cell, cols, rows, dpr, res } = fitGrid(width, height, window.devicePixelRatio, (size) => measureChar(FAMILY, size));

    canvas.width = cols * cell.w;
    canvas.height = rows * cell.h;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.style.left = `${Math.max(0, Math.floor((width - w) / 2))}px`;
    canvas.style.top = `${Math.max(0, Math.floor((height - h) / 2))}px`;

    const grid: Grid = { cols, rows, aspect: cell.h / cell.w, res };
    cells = makeCells(grid);
    scratch = makeScratch(grid);

    const styles = getComputedStyle(document.documentElement);
    const tone = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
    painter = ctx
      ? createPainter(ctx, {
          family: FAMILY,
          size: fontSize,
          dpr,
          cell,
          colors: [tone('--tone-0', '#383c3f'), tone('--tone-1', '#6c7175'), tone('--tone-2', '#d9d7cf'), tone('--tone-3', '#ffb02e')],
        })
      : null;

    const dialWidth = Math.max(1, dial.clientWidth);
    const sliding = dialWidth / SPAN < MIN_PPM;
    const ppm = sliding ? SLIDING_PPM : dialWidth / SPAN;
    track.style.setProperty('--ppm', String(ppm));
    track.style.width = `${SPAN * ppm}px`;

    // Spread the spectrum columns over exactly the width of the scale. What the browser really draws is measured and
    // the gap closed: a face other than the one measured, or hinting that rounds each advance, would otherwise put
    // every peak off its channel by the same share of the width.
    const target = SPAN * ppm;
    const specSize = Number.parseFloat(getComputedStyle(spectrum).fontSize) || 11;
    const charWidth = measureChar(FAMILY, specSize);
    const columns = Math.max(10, Math.round(target / charWidth));
    spectrum.textContent = spectrumRows(columns).join('\n');
    let spacing = target / columns - charWidth;
    spectrum.style.letterSpacing = `${spacing}px`;
    const drawn = textWidth(spectrum);
    if (drawn > 0) {
      spacing += (target - drawn) / columns;
      spectrum.style.letterSpacing = `${spacing}px`;
    }
    // The spacing comes after each character, so half of it moves the character's middle to the middle of its column.
    spectrum.style.textIndent = `${spacing / 2}px`;

    layout = { grid, cell, ppm, dialWidth, sliding };
  }

  /* ------------------------------------------------------------- paint */

  function setText(element: HTMLElement | null, text: string): void {
    if (element && element.textContent !== text) element.textContent = text;
  }

  /** Draws the field: all of it, or only the bands of rows given. */
  function paintField(view: TunerView, bands?: readonly Band[]): void {
    if (!ctx || !painter || !cells || !scratch || !layout) return;
    const { grid } = layout;
    const lang = currentLang();
    const channel = view.reading.channel;
    const key = `${channel.id}|${lang}|${grid.cols}x${grid.rows}`;
    if (key !== titleKey) {
      titleKey = key;
      titleMask = fitTitle(channel.title[lang], grid.cols, grid.rows, grid.aspect, Math.round(TITLE_SCALE * grid.res));
    }
    const params = {
      grid,
      f: view.f,
      channel: channel.id,
      delta: view.reading.delta,
      strength: view.reading.strength,
      title: titleMask,
      tick: lagTick,
    };
    if (!bands) {
      renderField(params, cells, scratch);
      painter.draw(cells, grid);
      return;
    }
    for (const band of bands) {
      renderField({ ...params, rows: [band.from, band.to] }, cells, scratch);
      painter.drawRows(cells, grid, band.from, band.to);
    }
  }

  function paintInstrument(view: TunerView): void {
    if (!layout) return;
    const lang = currentLang();
    const t = COPY[lang];
    const { f, reading, tuned, locked } = view;
    const channel = reading.channel;
    const name = CHANNEL_NAMES[channel.id][lang];

    setText(posEl, formatPos(f));
    const filled = Math.round(reading.strength * 10);
    setText(meterEl, `[${'#'.repeat(filled)}${'-'.repeat(10 - filled)}]`);

    const label = tuned ? `${pad(channel.n)} ${name}` : reading.strength >= 0.12 ? t.weak : t.none;
    setText(channelEl, label);
    if (channelEl) channelEl.dataset.state = tuned ? 'found' : 'none';
    setText(stateEl, locked ? t.locked : t.tuning);
    if (stateEl) stateEl.dataset.state = locked ? 'locked' : 'free';

    if (openBtn) {
      openBtn.hidden = !tuned;
      setText(openBtn, t.open);
    }

    dial.setAttribute('aria-valuenow', f.toFixed(2));
    dial.setAttribute('aria-valuetext', t.value(formatPos(f), tuned ? `${name}` : t.none));

    const { ppm, dialWidth, sliding } = layout;
    const at = (f - BAND.min) * ppm;
    needle.style.transform = `translateX(${Math.round(sliding ? dialWidth / 2 : at)}px)`;
    track.style.transform = sliding ? `translateX(${Math.round(dialWidth / 2 - at)}px)` : 'translateX(0)';

    for (const preset of presets) {
      if (tuned && preset.dataset.preset === channel.id) preset.setAttribute('aria-current', 'true');
      else preset.removeAttribute('aria-current');
    }
    const currentPreset = tuned ? presets.find((preset) => preset.dataset.preset === channel.id) : undefined;
    if (currentPreset) {
      presetMarker.style.transform = `translateX(${currentPreset.offsetLeft}px)`;
      presetMarker.style.width = `${currentPreset.offsetWidth}px`;
      presetMarker.style.opacity = '1';
    } else {
      presetMarker.style.opacity = '0';
    }

    const nextHint = `${lang}|${interacted}`;
    if (nextHint !== hintKey) {
      hintKey = nextHint;
      setText(hintEl, interacted ? (coarse ? t.keysTouch : t.keysMouse) : coarse ? t.hintTouch : t.hintMouse);
    }

    const now = tuned ? channel.id : null;
    if (now !== announced) {
      announced = now;
      // While a panel is open the panel announces the place; the receiver stays quiet
      // so the same move is never announced twice.
      if (!blocked()) setText(announceEl, now ? t.found(pad(channel.n), name) : t.lost);
    }
  }

  function frame(): void {
    queued = false;
    if (layoutDirty) {
      measure();
      layoutDirty = false;
    }
    const view = tuner.view;
    paintField(view);
    paintInstrument(view);
  }

  function request(): void {
    if (queued) return;
    queued = true;
    requestAnimationFrame(frame);
  }

  /** One tick of the lag: the next roll of the static, in the rows that are its turn. */
  function lagStep(): void {
    // A whole frame is on its way (the dial moved, the layout changed): it will carry the new roll.
    if (queued || layoutDirty || !layout) return;
    lagTick += 1;
    paintField(tuner.view, lagBands(layout.grid.rows, lagTick));
  }

  function markInteracted(): void {
    if (!interacted) {
      interacted = true;
      request();
    }
  }

  tuner.subscribe(() => request());

  /* ------------------------------------------------------------- input */

  const blocked = () => options.isBlocked();

  function posFromX(clientX: number): number {
    const rect = dial.getBoundingClientRect();
    return posAtFraction((clientX - rect.left) / Math.max(1, rect.width));
  }

  function inInstrument(target: EventTarget | null): boolean {
    return target instanceof Node && (stage.contains(target) || dial.contains(target));
  }

  let pendingOpen = 0;
  function sweepAndOpen(id: ChannelId, opener?: HTMLElement | null): void {
    const channel = channelById(id);
    if (!channel) return;
    markInteracted();
    const token = ++pendingOpen;
    if (options.reduceMotion) {
      tuner.tuneTo(channel.pos);
      options.onOpen(id, opener);
      return;
    }
    tuner.sweepTo(channel.pos, SWEEP_MS, () => {
      if (token === pendingOpen) options.onOpen(id, opener);
    });
  }

  function cancelPending(): void {
    pendingOpen += 1;
    tuner.cancelSweep();
  }

  function jumpTo(dir: 1 | -1): void {
    const next = jump(tuner.view.f, dir);
    if (!next) return;
    markInteracted();
    tuner.sweepTo(next.pos, options.reduceMotion ? 0 : JUMP_MS);
  }

  function openFound(opener?: HTMLElement | null): void {
    const view = tuner.view;
    if (view.tuned) options.onOpen(view.reading.channel.id, opener ?? dial);
  }

  // Mouse: hovering tunes, a click locks (and opens a found signal), a second click lets go.
  on(document, 'pointermove', (event) => {
    const e = event as PointerEvent;
    pointerType = e.pointerType;
    if (blocked() || e.pointerType !== 'mouse' || !inInstrument(e.target)) return;
    markInteracted();
    tuner.set(posFromX(e.clientX));
  });

  const onClick = (event: Event) => {
    if (blocked() || pointerType !== 'mouse') return;
    const e = event as MouseEvent;
    markInteracted();
    if (tuner.view.locked) {
      tuner.setLocked(false);
      tuner.set(posFromX(e.clientX));
    } else {
      tuner.setLocked(true);
      openFound(dial);
    }
  };
  on(stage, 'click', onClick);
  on(dial, 'click', onClick);

  // Touch and pen: dragging turns the dial, a short tap on a found signal opens it.
  let drag: { x: number; moved: number; at: number } | null = null;

  const onDown = (event: Event) => {
    const e = event as PointerEvent;
    pointerType = e.pointerType;
    if (blocked() || e.pointerType === 'mouse') return;
    drag = { x: e.clientX, moved: 0, at: performance.now() };
    (e.currentTarget as Element | null)?.setPointerCapture?.(e.pointerId);
  };
  const onMove = (event: Event) => {
    const e = event as PointerEvent;
    if (!drag || blocked() || e.pointerType === 'mouse' || !layout) return;
    const dx = e.clientX - drag.x;
    drag.x = e.clientX;
    drag.moved += Math.abs(dx);
    if (dx === 0) return;
    markInteracted();
    // Sliding: the finger holds the scale. Full band: the finger holds the needle.
    tuner.nudge(((layout.sliding ? -1 : 1) * dx) / layout.ppm);
  };
  const onUp = () => {
    const gesture = drag;
    drag = null;
    if (!gesture || blocked()) return;
    if (gesture.moved < 10 && performance.now() - gesture.at < 500) openFound(dial);
  };
  for (const target of [stage, dial]) {
    on(target, 'pointerdown', onDown);
    on(target, 'pointermove', onMove);
    on(target, 'pointerup', onUp);
    on(target, 'pointercancel', () => {
      drag = null;
    });
  }

  // Wheel: fine adjustment. Shift makes it coarser.
  const onWheel = (event: Event) => {
    if (blocked()) return;
    const e = event as WheelEvent;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    const delta = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit;
    markInteracted();
    tuner.step(delta * WHEEL * (e.shiftKey ? 5 : 1));
  };
  on(stage, 'wheel', onWheel, { passive: false });
  on(dial, 'wheel', onWheel, { passive: false });

  // Keyboard.
  on(document, 'keydown', (event) => {
    const e = event as KeyboardEvent;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || blocked()) return;
    const target = e.target instanceof HTMLElement ? e.target : null;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    const onControl = !!target && target !== document.body && target !== dial && !!target.closest('button, a, summary');

    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        e.preventDefault();
        markInteracted();
        tuner.step((e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? STEP_BIG : STEP));
        break;
      }
      case 'ArrowUp':
      case 'ArrowDown':
        e.preventDefault();
        jumpTo(e.key === 'ArrowUp' ? -1 : 1);
        break;
      case 'Home':
        e.preventDefault();
        tuner.nudge(BAND.min - tuner.position);
        break;
      case 'End':
        e.preventDefault();
        tuner.nudge(BAND.max - tuner.position);
        break;
      case 'Enter':
        if (!onControl && tuner.view.tuned) {
          e.preventDefault();
          openFound(dial);
        }
        break;
      case 'Escape':
        cancelPending();
        if (tuner.view.locked) tuner.setLocked(false);
        break;
      case 'i':
      case 'I':
        options.onIndex(dial);
        break;
      default: {
        const channel = CHANNELS.find((c) => String(c.n) === e.key);
        if (channel) sweepAndOpen(channel.id, dial);
      }
    }
  });

  for (const preset of presets) {
    on(preset, 'click', () => {
      const id = preset.dataset.preset;
      if (id && channelById(id)) sweepAndOpen(id as ChannelId, preset);
    });
  }
  if (openBtn) on(openBtn, 'click', () => openFound(openBtn));

  /* ------------------------------------------------------------ layout */

  const markLayout = () => {
    layoutDirty = true;
    request();
  };
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(markLayout);
    observer.observe(stage);
    observer.observe(dial);
  }
  on(window, 'resize', markLayout);

  // Wait for the font, so the first picture is already in Space Mono.
  const fonts = document.fonts;
  if (fonts?.load) {
    const ready = Promise.all([fonts.load(`400 14px "Space Mono"`), fonts.load(`700 14px "Space Mono"`)]).catch(() => undefined);
    const timeout = new Promise((resolve) => window.setTimeout(resolve, 1200));
    Promise.race([ready, timeout]).then(markLayout);
    // A face that arrives after the timeout draws the strip again, so the strip is set for the face that stays.
    void fonts.ready?.then(markLayout);
  } else {
    markLayout();
  }

  const blockedNow = () => options.isBlocked();
  const lag = options.reduceMotion || !ctx ? null : createTicker({ run: lagStep, fps: LAG_FPS, duty: LAG_DUTY, paused: blockedNow });
  lag?.start();

  return {
    tuner,
    sweepAndOpen,
    cancelPending,
    tunedChannel: () => (tuner.view.tuned ? tuner.view.reading.channel.id : null),
    announce: (text: string) => setText(announceEl, text),
    refresh: () => {
      titleKey = '';
      hintKey = '';
      announced = null;
      request();
    },
    focus: () => dial.focus({ preventScroll: true }),
  };
}
