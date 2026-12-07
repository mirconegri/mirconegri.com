import { createPainter, measureChar, type Painter } from './atlas';
import { on, select } from './dom';
import { type Cells, type Grid, makeCells, makeScratch, renderField, type Scratch } from './field';
import { FAMILY, fitGrid } from './grid';
import { layoutRoom, type RoomLayout, renderRoom } from './room';

/**
 * The opening: a television in a dark room, its screen full of static. Clicking the screen zooms into it until
 * the static fills the window, and then the site is there. There is no way back until the page is reloaded.
 *
 * Nothing here moves on its own. The room and the picture are painted once; the picture is painted again only
 * while the pointer moves over the screen. The zoom is a CSS transition, so the page runs no script frame by
 * frame, and when it ends the whole thing is removed from the page.
 */

export interface Intro {
  active(): boolean;
}

export interface IntroOptions {
  reduceMotion: boolean;
  /** Called once the room is gone. `byKeyboard` is true when the screen was "clicked" with Enter or Space. */
  onEnter: (byKeyboard: boolean) => void;
}

/** How long the zoom takes; `--intro-zoom` in the style sheet is the same length. */
export const ZOOM_MS = 1500;
/** The room fading out over the site, which is already there underneath. */
export const FADE_MS = 450;

interface Surface {
  canvas: HTMLCanvasElement;
  painter: Painter | null;
  grid: Grid;
  cells: Cells;
  scratch: Scratch;
  /** One cell in CSS pixels, with the canvas stretched over the window exactly. */
  css: { w: number; h: number };
}

function prepare(canvas: HTMLCanvasElement, width: number, height: number): Surface | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const { fontSize, cell, cols, rows, dpr, res } = fitGrid(width, height, window.devicePixelRatio, (size) =>
    measureChar(FAMILY, size),
  );
  canvas.width = cols * cell.w;
  canvas.height = rows * cell.h;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const styles = getComputedStyle(document.documentElement);
  const tone = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
  const painter = createPainter(ctx, {
    family: FAMILY,
    size: fontSize,
    dpr,
    cell,
    colors: [tone('--tone-0', '#383c3f'), tone('--tone-1', '#6c7175'), tone('--tone-2', '#d9d7cf'), tone('--tone-3', '#ffb02e')],
  });
  const grid: Grid = { cols, rows, aspect: cell.h / cell.w, res };
  return { canvas, painter, grid, cells: makeCells(grid), scratch: makeScratch(grid), css: { w: width / cols, h: height / rows } };
}

/** What the page needs to know to put the screen layer over the glass and to zoom into it. */
export interface Placement {
  /** Layer holding the static, laid out at the size of the window before it is shrunk into the glass. */
  layer: { x: number; y: number; w: number; h: number };
  /** Shrink that makes the layer just cover the glass. */
  k: number;
  /** What to cut from each side of the layer so only the glass shows, and the glass's corner radius, in layer pixels. */
  inset: { x: number; y: number; r: number };
  /** Moving the glass's centre to the middle of the window, and the scale that makes the layer fill it. */
  zoom: { dx: number; dy: number; z: number };
}

/** Pure: where the layer goes for a window of `vw` by `vh`, whose static covers the window. */
export function place(layout: RoomLayout, vw: number, vh: number): Placement {
  const { hole } = layout;
  const hx = hole.x + hole.w / 2;
  const hy = hole.y + hole.h / 2;
  const k = Math.max(hole.w / vw, hole.h / vh);
  return {
    layer: { x: hx - vw / 2, y: hy - vh / 2, w: vw, h: vh },
    k,
    inset: { x: Math.max(0, (vw - hole.w / k) / 2), y: Math.max(0, (vh - hole.h / k) / 2), r: hole.r / k },
    zoom: { dx: vw / 2 - hx, dy: vh / 2 - hy, z: 1 / k },
  };
}

/** Where the static is drawn from for a pointer at `u` (0 to 1) across the screen: a new roll of the same noise. */
export function staticAt(u: number): number {
  return 0.3 + Math.min(1, Math.max(0, u)) * 0.5;
}

export function mountIntro(options: IntroOptions): Intro | null {
  const root = select<HTMLElement>('[data-intro]');
  const roomCanvas = select<HTMLCanvasElement>('[data-intro-room]');
  const screenCanvas = select<HTMLCanvasElement>('[data-intro-static]');
  const enter = select<HTMLButtonElement>('[data-intro-enter]');
  const html = document.documentElement;
  if (!root || !roomCanvas || !screenCanvas || !enter) {
    html.classList.remove('intro-on');
    return null;
  }

  let state: 'idle' | 'entering' | 'gone' = 'idle';
  let room: Surface | null = null;
  let screen: Surface | null = null;
  let layout: RoomLayout | null = null;
  let level = 0.62;
  let queued = false;
  let timer = 0;
  let byKeyboard = false;
  const offs: Array<() => void> = [];

  // The rest of the page cannot be reached while the room is up.
  const parked = Array.from(document.body.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el !== root && !el.hasAttribute('inert'),
  );
  for (const el of parked) el.setAttribute('inert', '');

  function paintScreen(): void {
    if (!screen?.painter) return;
    renderField({ grid: screen.grid, f: level, channel: 'identity', delta: -1, strength: 0, title: null }, screen.cells, screen.scratch);
    screen.painter.draw(screen.cells, screen.grid);
  }

  function setVars(placement: Placement, hole: RoomLayout['hole']): void {
    const style = root?.style;
    if (!style) return;
    const px = (name: string, value: number) => style.setProperty(name, `${Math.round(value * 100) / 100}px`);
    px('--hole-x', hole.x);
    px('--hole-y', hole.y);
    px('--hole-w', hole.w);
    px('--hole-h', hole.h);
    px('--hole-r', hole.r);
    px('--hx', hole.x + hole.w / 2);
    px('--hy', hole.y + hole.h / 2);
    px('--layer-x', placement.layer.x);
    px('--layer-y', placement.layer.y);
    px('--layer-w', placement.layer.w);
    px('--layer-h', placement.layer.h);
    px('--inset-x', placement.inset.x);
    px('--inset-y', placement.inset.y);
    px('--inset-r', placement.inset.r);
    px('--dx', placement.zoom.dx);
    px('--dy', placement.zoom.dy);
    style.setProperty('--k', String(placement.k));
    style.setProperty('--z', String(placement.zoom.z));
  }

  function paintAll(): boolean {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    layout = layoutRoom(vw, vh);
    room = prepare(roomCanvas as HTMLCanvasElement, vw, vh);
    screen = prepare(screenCanvas as HTMLCanvasElement, vw, vh);
    if (!room?.painter || !screen?.painter) return false;
    renderRoom(room.grid, room.css, layout, room.cells);
    room.painter.draw(room.cells, room.grid);
    setVars(place(layout, vw, vh), layout.hole);
    paintScreen();
    return true;
  }

  function repaintSoon(): void {
    if (queued || state !== 'idle') return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (state === 'idle') paintScreen();
    });
  }

  function finish(): void {
    if (state === 'gone') return;
    state = 'gone';
    window.clearTimeout(timer);
    for (const off of offs) off();
    html.classList.remove('intro-on', 'intro-ready');
    root?.remove();
    for (const el of parked) el.removeAttribute('inert');
    room = null;
    screen = null;
    options.onEnter(byKeyboard);
  }

  function begin(event: Event): void {
    if (state !== 'idle') return;
    byKeyboard = (event as MouseEvent).detail === 0;
    state = 'entering';
    if (options.reduceMotion) {
      finish();
      return;
    }
    root?.classList.add('intro--entering');
    // The zoom ends by itself; then the room fades out over the site, which is already there beneath it.
    timer = window.setTimeout(() => {
      root?.classList.add('intro--leaving');
      timer = window.setTimeout(finish, FADE_MS + 60);
    }, ZOOM_MS + 80);
  }

  if (!paintAll()) {
    // Without a canvas there is no room to show: go straight to the site.
    state = 'idle';
    finish();
    return null;
  }

  offs.push(on(enter, 'click', begin));
  offs.push(
    on(enter, 'pointermove', (event) => {
      if (!layout) return;
      const e = event as PointerEvent;
      level = staticAt((e.clientX - layout.hole.x) / layout.hole.w);
      repaintSoon();
    }),
  );
  let resizeQueued = false;
  offs.push(
    on(window, 'resize', () => {
      if (resizeQueued || state !== 'idle') return;
      resizeQueued = true;
      requestAnimationFrame(() => {
        resizeQueued = false;
        if (state === 'idle') paintAll();
      });
    }),
  );

  // The first picture may have been drawn in a fallback face; once Space Mono is in, draw it again.
  const fonts = document.fonts;
  if (fonts?.load) {
    void Promise.all([fonts.load('400 14px "Space Mono"'), fonts.load('700 14px "Space Mono"')])
      .catch(() => undefined)
      .then(() => {
        if (state === 'idle') paintAll();
      });
  }

  html.classList.add('intro-ready');
  enter.focus({ preventScroll: true });
  return { active: () => state !== 'gone' };
}
