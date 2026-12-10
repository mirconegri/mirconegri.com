import { createPainter, measureChar, type Painter } from './atlas';
import { CHANNELS, posAtFraction, read, snap } from './band';
import { on, select } from './dom';
import { type Cells, type Grid, makeCells, makeScratch, renderField, type Scratch } from './field';
import { FAMILY } from './grid';
import { createTicker, lagBands, type Ticker } from './lag';
import { cssMatrix, glassFraction, type Layout, paintScene, parseScene, pickScene, type Scene, type SceneKind, sceneLayout } from './scene';

/**
 * The opening: a television in a dark room, seen from well back. The room is a picture (`assets/room.bin`, made
 * from the reference image by `tools/room-image.py`) painted in characters at the picture's own definition.
 * Its screen is the lag, the same interference the site is made of, and it never settles: a signal drifts
 * across it, comes close to forming and is lost. The glass sits on the picture in perspective, as the set stands
 * in it. Moving the pointer over the glass turns the dial, so the static resolves into each channel in turn.
 * Clicking the glass overloads the set, the camera dives into it until the glass fills the window, and then the
 * site is there. There is no way back until the page is reloaded.
 *
 * The room is painted once. Only the glass is alive, and it is small, so a ticker redrawing all of it a dozen
 * times a second costs next to nothing. The dive is one CSS animation.
 */

export interface Intro {
  active(): boolean;
}

/** Where the pictures of the room are kept, next to the page: one for windows taller than wide, one for the rest. */
export const SCENE_URLS: Record<SceneKind, string> = { tall: 'assets/room.bin', wide: 'assets/room-wide.bin' };
/** How long the room may take to arrive before the visitor is let through to the site instead. */
export const LOAD_MS = 5000;
/** The most pixels the room's canvas takes; a big window on a sharp screen is drawn a little softer rather than heavier. */
export const MAX_ROOM_PIXELS = 8_000_000;

export type LoadScene = (kind: SceneKind) => Promise<Scene | null>;

/** Fetches and reads a room. Anything that goes wrong is the same answer: there is no room. */
export async function fetchScene(kind: SceneKind, urls: Record<SceneKind, string> = SCENE_URLS): Promise<Scene | null> {
  try {
    const response = await fetch(urls[kind]);
    if (!response.ok) return null;
    return parseScene(await response.arrayBuffer());
  } catch {
    return null;
  }
}

/** Pure: the pixel ratio the room is drawn at. */
export function roomDpr(vw: number, vh: number, device: number): number {
  const want = Math.min(2, Math.max(1, device || 1));
  return Math.max(1, Math.min(want, Math.sqrt(MAX_ROOM_PIXELS / Math.max(1, vw * vh))));
}

export interface IntroOptions {
  /** For tests; the page fetches `assets/room.bin` or `assets/room-wide.bin`. */
  loadScene?: LoadScene;
  reduceMotion: boolean;
  /** Called once the room is gone. `byKeyboard` is true when the screen was "clicked" with Enter or Space. */
  onEnter: (byKeyboard: boolean) => void;
}

/** The set overloading: the channels flicker past, brighter and faster. `--intro-surge` in the style sheet is the same length. */
export const SURGE_MS = 560;
/** The camera going into the glass; `--intro-dive` is the same length. */
export const DIVE_MS = 950;
/** The glass leaving over the site, which is already there underneath. */
export const FADE_MS = 420;
/** The fade starts this long before the dive ends, so the glass is still filling the window as the site comes through. */
export const OVERLAP_MS = 140;

/** Type size of the characters on the glass, in CSS pixels: finer than the room, so the lag reads as grain. */
export const GLASS_FONT = 5;
/** Cold light, dim to bright: the glass is the only thing in the room that is not warm. */
export const GLASS_COLORS = ['#2b3944', '#587386', '#c6dae6', '#a9ddff'] as const;
/** How fast the glass redraws when nothing is happening, and while the set is overloading. */
const IDLE_FPS = 14;
const SURGE_FPS = 24;
/** The share of its time the glass may take. */
const GLASS_DUTY = 0.2;

/** Seconds the dial takes to go once across the band while nobody touches it. */
export const WANDER_S = 26;
/** The channel the glass lands on as the camera goes in. */
export const LANDING = CHANNELS[0]?.pos ?? 1;

/** Where the dial is after `seconds` of being left alone: a slow sweep across the band, pausing a little at each carrier. */
export function dialAt(seconds: number): number {
  const phase = (Math.max(0, seconds) / WANDER_S + 0.02) % 2;
  return snap(posAtFraction(phase < 1 ? phase : 2 - phase));
}

/** The dial for a pointer at `u` (0 to 1) across the glass: the whole band, left to right, with the carriers catching. */
export function hoverDial(u: number): number {
  return snap(posAtFraction(u));
}

const ZAP = [0, 2, 4, 1, 3] as const;
/** How many pictures the overload shows before it lands. */
const ZAPS = 15;
/** The share of the overload spent flickering through channels; after it the dial stays on the landing. */
const ZAPPING = 0.85;

/** The dial `p` (0 to 1) of the way through the overload: channels in a scrambled order, some of them half formed. */
export function surgeDial(p: number): number {
  const q = Math.min(1, Math.max(0, p));
  if (q >= ZAPPING) return LANDING;
  const i = Math.floor((q / ZAPPING) * ZAPS);
  const channel = CHANNELS[ZAP[i % ZAP.length] ?? 0] ?? CHANNELS[0];
  return (channel?.pos ?? LANDING) + ((i % 3) - 1) * 0.12;
}

/**
 * How much of a channel the glass shows. Even tuned, the picture stays stippled and flutters, so the lag is always
 * there between the strokes; only the dive, at the end, shows the signal whole.
 */
export function glassStrength(strength: number, phase: 'idle' | 'surge' | 'dive' | 'leaving' | 'gone', tick: number): number {
  if (phase === 'dive' || phase === 'leaving') return 1;
  const cap = phase === 'surge' ? 0.9 : 0.64;
  const flutter = 0.86 + 0.14 * Math.sin(tick * 1.3) * Math.sin(tick * 0.37 + 1);
  return Math.min(cap, strength) * flutter;
}

/** What the dial reading says about the channel under the pointer, for the line under the television. */
export function channelLabel(f: number, lang: 'en' | 'it'): string {
  const { channel, strength } = read(f);
  if (strength < 0.45) return '';
  return `CH ${String(channel.n).padStart(2, '0')} · ${channel.title[lang]}`;
}

interface Glass {
  canvas: HTMLCanvasElement;
  painter: Painter;
  grid: Grid;
  cells: Cells;
  scratch: Scratch;
}

function prepareGlass(canvas: HTMLCanvasElement, width: number, height: number): Glass | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cell = {
    w: Math.max(1, Math.round(measureChar(FAMILY, GLASS_FONT) * dpr)),
    h: Math.max(1, Math.round(GLASS_FONT * 1.2 * dpr)),
  };
  const cols = Math.max(8, Math.floor((width * dpr) / cell.w));
  const rows = Math.max(4, Math.floor((height * dpr) / cell.h));
  canvas.width = cols * cell.w;
  canvas.height = rows * cell.h;
  const painter = createPainter(ctx, { family: FAMILY, size: GLASS_FONT, dpr, cell, colors: GLASS_COLORS });
  if (!painter) return null;
  const grid: Grid = { cols, rows, aspect: cell.h / cell.w, res: 14 / GLASS_FONT };
  return { canvas, painter, grid, cells: makeCells(grid), scratch: makeScratch(grid) };
}

/** Paints the room into the canvas, at the window's size. */
function prepareRoom(canvas: HTMLCanvasElement, scene: Scene, layout: Layout, vw: number, vh: number): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const dpr = roomDpr(vw, vh, window.devicePixelRatio);
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  return paintScene(ctx, scene, layout.view, dpr, vw, vh);
}

type Phase = 'idle' | 'surge' | 'dive' | 'leaving' | 'gone';

export function mountIntro(options: IntroOptions): Intro | null {
  const root = select<HTMLElement>('[data-intro]');
  const roomCanvas = select<HTMLCanvasElement>('[data-intro-room]');
  const glassCanvas = select<HTMLCanvasElement>('[data-intro-static]');
  const enter = select<HTMLButtonElement>('[data-intro-enter]');
  const label = select<HTMLElement>('[data-intro-ch]');
  const html = document.documentElement;
  if (!root || !roomCanvas || !glassCanvas || !enter) {
    html.classList.remove('intro-on');
    return null;
  }

  const button: HTMLButtonElement = enter;
  let phase: Phase = 'idle';
  let phaseStart = performance.now();
  const born = phaseStart;
  let scene: Scene | null = null;
  let kind: SceneKind = pickScene(window.innerWidth, window.innerHeight);
  const rooms: Partial<Record<SceneKind, Scene>> = {};
  const asked = new Set<SceneKind>();
  const load: LoadScene = (which) => (options.loadScene ?? fetchScene)(which).catch(() => null);
  let glass: Glass | null = null;
  let layout: Layout | null = null;
  let hover: number | null = null;
  let tick = 0;
  let shown = '';
  let queued = false;
  let timer = 0;
  let watchdog = 0;
  let byKeyboard = false;
  let ticker: Ticker | null = null;
  const offs: Array<() => void> = [];

  // The rest of the page cannot be reached while the room is up.
  const parked = Array.from(document.body.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el !== root && !el.hasAttribute('inert'),
  );
  for (const el of parked) el.setAttribute('inert', '');

  function lang(): 'en' | 'it' {
    return document.documentElement.lang === 'it' ? 'it' : 'en';
  }

  function dial(): number {
    const now = performance.now();
    if (phase === 'surge') return surgeDial((now - phaseStart) / SURGE_MS);
    if (phase === 'dive' || phase === 'leaving') return LANDING;
    if (hover !== null) return hover;
    return dialAt((now - born) / 1000);
  }

  /**
   * One picture of the lag on the glass. While the set sits there only a rolling band of rows is redone each tick
   * (the way a hum bar crosses a real set), which is a quarter of the work; whenever something has changed (the
   * pointer, the overload, the dive, the layout) the whole glass is.
   */
  function frame(whole = true): void {
    if (!glass) return;
    tick += 1;
    const f = dial();
    const reading = read(f);
    const params = {
      grid: glass.grid,
      f,
      channel: reading.channel.id,
      delta: reading.delta,
      strength: glassStrength(reading.strength, phase, tick),
      title: null,
      tick,
    };
    if (whole) {
      renderField(params, glass.cells, glass.scratch);
      glass.painter.draw(glass.cells, glass.grid);
    } else {
      for (const band of lagBands(glass.grid.rows, tick)) {
        renderField({ ...params, rows: [band.from, band.to] }, glass.cells, glass.scratch);
        glass.painter.drawRows(glass.cells, glass.grid, band.from, band.to);
      }
    }
    if (label) {
      const text = phase === 'idle' && hover !== null ? channelLabel(f, lang()) : '';
      if (text !== shown) {
        shown = text;
        label.textContent = text;
      }
    }
  }

  /** Hands the style sheet what it cannot work out itself: where the glass is, in what perspective, and how the camera goes in. */
  function setVars(l: Layout, vw: number): void {
    const style = root?.style;
    if (!style) return;
    const px = (name: string, value: number) => style.setProperty(name, `${Math.round(value * 100) / 100}px`);
    const num = (name: string, value: number) => style.setProperty(name, String(Math.round(value * 1000) / 1000));
    px('--gw', l.glassW);
    px('--gh', l.glassH);
    style.setProperty('--m', cssMatrix(l.matrix));
    px('--hx', l.centre.x);
    px('--hy', l.centre.y);
    px('--tv-x', Math.min(vw - 80, Math.max(80, l.centre.x)));
    px('--dx', l.dive.dx);
    px('--dy', l.dive.dy);
    num('--z', l.dive.z);
    l.dive.stops.forEach((stop, i) => {
      num(`--z${i + 1}`, stop);
    });
  }

  function paintAll(): boolean {
    if (!scene) return false;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const next = sceneLayout(scene, vw, vh);
    const painted = prepareRoom(roomCanvas as HTMLCanvasElement, scene, next, vw, vh);
    const live = prepareGlass(glassCanvas as HTMLCanvasElement, next.glassW, next.glassH);
    if (!painted || !live) return false;
    layout = next;
    glass = live;
    setVars(next, vw);
    frame();
    return true;
  }

  function repaintSoon(): void {
    if (queued || phase !== 'idle') return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (phase === 'idle') frame();
    });
  }

  function finish(): void {
    if (phase === 'gone') return;
    phase = 'gone';
    window.clearTimeout(timer);
    window.clearTimeout(watchdog);
    ticker?.stop();
    for (const off of offs) off();
    html.classList.remove('intro-on', 'intro-ready');
    root?.remove();
    for (const el of parked) el.removeAttribute('inert');
    scene = null;
    glass = null;
    layout = null;
    options.onEnter(byKeyboard);
  }

  function step(to: Phase, className: string, after: number, then: () => void): void {
    phase = to;
    phaseStart = performance.now();
    root?.classList.add(className);
    timer = window.setTimeout(then, after);
  }

  function begin(event: Event): void {
    if (phase !== 'idle') return;
    byKeyboard = (event as MouseEvent).detail === 0;
    if (options.reduceMotion) {
      finish();
      return;
    }
    hover = null;
    // The set overloads, then the camera goes in, then the glass gives way to the site.
    step('surge', 'intro--surge', SURGE_MS, () => {
      step('dive', 'intro--dive', DIVE_MS - OVERLAP_MS, () => {
        step('leaving', 'intro--leaving', FADE_MS + 60, finish);
      });
    });
  }

  function onPointer(event: Event): void {
    if (!layout || phase !== 'idle') return;
    const e = event as PointerEvent;
    // A finger has no hover; the tap itself is the whole gesture.
    if (e.pointerType === 'touch') return;
    const u = glassFraction(layout, e.clientX, e.clientY);
    if (u === null) return;
    hover = hoverDial(u);
    repaintSoon();
  }

  /** The window may have turned (a phone on its side): the room that suits its shape is used, fetched if it has not been yet. */
  function useRoomFor(vw: number, vh: number): void {
    const want = pickScene(vw, vh);
    if (want === kind) return;
    const have = rooms[want];
    if (have) {
      kind = want;
      scene = have;
      return;
    }
    // Until it arrives the room in use stays, covering the window as well as it can.
    if (asked.has(want)) return;
    asked.add(want);
    void load(want).then((loaded) => {
      if (!loaded || phase !== 'idle') return;
      rooms[want] = loaded;
      if (pickScene(window.innerWidth, window.innerHeight) !== want) return;
      kind = want;
      scene = loaded;
      paintAll();
    });
  }

  /** The room has arrived: draw it and start listening. */
  function raise(): void {
    offs.push(on(button, 'click', begin));
    offs.push(on(button, 'pointermove', onPointer));
    offs.push(on(button, 'pointerenter', onPointer));
    offs.push(
      on(button, 'pointerleave', () => {
        if (phase !== 'idle') return;
        hover = null;
        repaintSoon();
      }),
    );
    let resizeQueued = false;
    offs.push(
      on(window, 'resize', () => {
        if (resizeQueued || phase !== 'idle') return;
        resizeQueued = true;
        requestAnimationFrame(() => {
          resizeQueued = false;
          if (phase !== 'idle') return;
          useRoomFor(window.innerWidth, window.innerHeight);
          paintAll();
        });
      }),
    );

    // The first picture may have been drawn in a fallback face; once Space Mono is in, draw it again.
    const fonts = document.fonts;
    if (fonts?.load) {
      void Promise.all([fonts.load('400 14px "Space Mono"'), fonts.load('700 14px "Space Mono"')])
        .catch(() => undefined)
        .then(() => {
          if (phase === 'idle') paintAll();
        });
    }

    // The glass never settles. With reduced motion it is a still picture that only answers the pointer.
    if (!options.reduceMotion) {
      ticker = createTicker({
        run: () => frame(phase !== 'idle' || hover !== null),
        fps: () => (phase === 'surge' ? SURGE_FPS : IDLE_FPS),
        duty: GLASS_DUTY,
        paused: () => phase === 'gone',
      });
      ticker.start();
    }

    // No focus is moved here: the screen is the first thing a Tab reaches, and a ring on it would spoil the picture.
    html.classList.add('intro-ready');
  }

  // Until the picture is in, the room is dark and nothing in it can be reached. If it never comes, or cannot be
  // read or drawn, there is no room to show: the visitor goes straight to the site.
  watchdog = window.setTimeout(finish, LOAD_MS);
  asked.add(kind);
  const other: SceneKind = kind === 'wide' ? 'tall' : 'wide';
  void load(kind)
    .then(async (first) => {
      if (first || phase === 'gone') return { first, which: kind };
      // The room that suits the window is not there; the other one still covers it, cropped.
      asked.add(other);
      return { first: await load(other), which: other };
    })
    .then(({ first, which }) => {
      if (phase === 'gone') return;
      scene = first;
      kind = which;
      if (first) rooms[which] = first;
      if (!paintAll()) {
        finish();
        return;
      }
      window.clearTimeout(watchdog);
      raise();
    });

  return { active: () => phase !== 'gone' };
}
