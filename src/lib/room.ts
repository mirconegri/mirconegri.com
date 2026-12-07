import { type Cells, type Grid, glyphIndex } from './field';

/**
 * The room the site opens in: a small dark room, a table, and a cathode-ray television on it, drawn in the same
 * characters as the receiver. Pure: it works out where things stand, then fills a grid of cells.
 * All geometry is in CSS pixels, the same pixels the page uses, so the screen of the television can be matched
 * by an element laid over it.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoundRect extends Rect {
  /** Corner radius. */
  r: number;
}

export interface RoomLayout {
  viewport: { w: number; h: number };
  /** Width of the television; every other size follows from it. */
  tw: number;
  body: RoundRect;
  bezel: RoundRect;
  /** The glass of the screen: where the picture shows. */
  hole: RoundRect;
  slab: Rect;
  floorY: number;
  /** Back wall of the room, the rectangle the corners of the room run to. */
  wall: Rect;
}

/** Space kept free at the bottom for the hint and the language switch. */
const FOOTER = 96;
const MARGIN = 20;
/** Height of everything from the tips of the antenna to the floor, in widths of the television. */
const GROUP = 1.32;

export function layoutRoom(vw: number, vh: number): RoomLayout {
  const portrait = vh > vw;
  const avail = Math.max(120, vh - FOOTER - MARGIN);
  const tw = Math.max(96, Math.min(vw * (portrait ? 0.74 : 0.46), avail / GROUP));

  const top = MARGIN + (avail - tw * GROUP) / 2;
  const bodyY = top + tw * 0.22;
  const bodyH = tw * 0.68;
  const bodyX = (vw - tw) / 2;

  const gw = tw * 0.64;
  const gh = gw * 0.75;
  const holeX = bodyX + tw * 0.07;
  const holeY = bodyY + tw * 0.07;

  const slabY = bodyY + bodyH + tw * 0.035;
  const legs = tw * 0.33;
  const floorY = slabY + tw * 0.055 + legs;
  const wallW = vw * 0.8;

  return {
    viewport: { w: vw, h: vh },
    tw,
    body: { x: bodyX, y: bodyY, w: tw, h: bodyH, r: tw * 0.07 },
    bezel: { x: holeX - tw * 0.03, y: holeY - tw * 0.03, w: gw + tw * 0.06, h: gh + tw * 0.06, r: gw * 0.13 },
    hole: { x: holeX, y: holeY, w: gw, h: gh, r: gw * 0.1 },
    slab: { x: (vw - tw * 1.3) / 2, y: slabY, w: tw * 1.3, h: tw * 0.055 },
    floorY,
    wall: { x: (vw - wallW) / 2, y: MARGIN * 0.5, w: wallW, h: floorY - MARGIN * 0.5 },
  };
}

/* ----------------------------------------------------------------- drawing */

function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function insideRound(x: number, y: number, rect: RoundRect): boolean {
  const { x: left, y: top, w, h } = rect;
  if (x < left || x > left + w || y < top || y > top + h) return false;
  const r = Math.min(rect.r, w / 2, h / 2);
  const dx = Math.max(left + r - x, x - (left + w - r), 0);
  const dy = Math.max(top + r - y, y - (top + h - r), 0);
  return dx * dx + dy * dy <= r * r;
}

function inside(x: number, y: number, rect: Rect): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

interface Edge {
  h: string;
  v: string;
  corner: string;
  tone: number;
}

const G = {
  dot: glyphIndex('.'),
  colon: glyphIndex(':'),
  dash: glyphIndex('-'),
  equals: glyphIndex('='),
  hash: glyphIndex('#'),
  bar: glyphIndex('|'),
  plus: glyphIndex('+'),
  at: glyphIndex('@'),
  slash: glyphIndex('/'),
  back: glyphIndex('\\'),
  star: glyphIndex('*'),
};

class Canvas {
  readonly cols: number;
  readonly rows: number;
  readonly cw: number;
  readonly ch: number;
  constructor(
    readonly out: Cells,
    grid: Grid,
    css: { w: number; h: number },
  ) {
    this.cols = grid.cols;
    this.rows = grid.rows;
    this.cw = css.w;
    this.ch = css.h;
  }

  /** Cell centre in CSS pixels. */
  x(c: number): number {
    return (c + 0.5) * this.cw;
  }
  y(r: number): number {
    return (r + 0.5) * this.ch;
  }

  set(c: number, r: number, glyph: number, tone: number): void {
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return;
    this.out.glyph[r * this.cols + c] = glyph;
    this.out.tone[r * this.cols + c] = tone;
  }

  get(c: number, r: number): number {
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return 0;
    return this.out.glyph[r * this.cols + c] ?? 0;
  }

  /** The cells whose centre falls in a shape, within the shape's bounding box. */
  mask(test: (x: number, y: number) => boolean, box: Rect): Uint8Array {
    const m = new Uint8Array(this.cols * this.rows);
    const c0 = Math.max(0, Math.floor(box.x / this.cw) - 1);
    const c1 = Math.min(this.cols - 1, Math.ceil((box.x + box.w) / this.cw) + 1);
    const r0 = Math.max(0, Math.floor(box.y / this.ch) - 1);
    const r1 = Math.min(this.rows - 1, Math.ceil((box.y + box.h) / this.ch) + 1);
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) {
        if (test(this.x(c), this.y(r))) m[r * this.cols + c] = 1;
      }
    }
    return m;
  }

  /** Draws a mask: an outline in the edge's characters, and a fill for the cells inside it. */
  stamp(m: Uint8Array, edge: Edge | null, fill: ((c: number, r: number) => [number, number] | null) | null): void {
    const at = (c: number, r: number) => (c < 0 || r < 0 || c >= this.cols || r >= this.rows ? 0 : (m[r * this.cols + c] ?? 0));
    for (let r = 0; r < this.rows; r += 1) {
      for (let c = 0; c < this.cols; c += 1) {
        if (!at(c, r)) continue;
        const left = at(c - 1, r);
        const right = at(c + 1, r);
        const up = at(c, r - 1);
        const down = at(c, r + 1);
        if (left && right && up && down) {
          const cell = fill?.(c, r);
          if (cell) this.set(c, r, cell[0], cell[1]);
          else if (fill) this.set(c, r, 0, 0);
          continue;
        }
        if (!edge) continue;
        const sideways = !left || !right;
        const vertical = !up || !down;
        const glyph = sideways && vertical ? edge.corner : sideways ? edge.v : edge.h;
        this.set(c, r, glyphIndex(glyph), edge.tone);
      }
    }
  }

  /** A line a cell thick, in the character that follows its slope. */
  line(ax: number, ay: number, bx: number, by: number, thickness: number, tone: number): void {
    const slopeX = bx - ax;
    const slopeY = by - ay;
    const steep = Math.abs(slopeY) > 2.6 * Math.abs(slopeX);
    const flat = Math.abs(slopeX) > 2.6 * Math.abs(slopeY);
    const glyph = steep ? G.bar : flat ? G.dash : slopeX * slopeY > 0 ? G.back : G.slash;
    const box = { x: Math.min(ax, bx) - thickness, y: Math.min(ay, by) - thickness, w: Math.abs(slopeX) + 2 * thickness, h: Math.abs(slopeY) + 2 * thickness };
    const c0 = Math.max(0, Math.floor(box.x / this.cw));
    const c1 = Math.min(this.cols - 1, Math.ceil((box.x + box.w) / this.cw));
    const r0 = Math.max(0, Math.floor(box.y / this.ch));
    const r1 = Math.min(this.rows - 1, Math.ceil((box.y + box.h) / this.ch));
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) {
        if (distanceToSegment(this.x(c), this.y(r), ax, ay, bx, by) <= thickness) this.set(c, r, glyph, tone);
      }
    }
  }
}

/** Fills `cells` with the room. The grid's cells are `css.w` by `css.h` CSS pixels. */
export function renderRoom(grid: Grid, css: { w: number; h: number }, layout: RoomLayout, out: Cells): void {
  out.glyph.fill(0);
  out.tone.fill(0);
  const cv = new Canvas(out, grid, css);
  const { viewport: vp, tw, body, bezel, hole, slab, floorY, wall } = layout;

  /* The room: the back wall, and the corners running out to the edges of the picture. */
  const corner = (ax: number, ay: number, bx: number, by: number) => cv.line(ax, ay, bx, by, Math.max(1.4, css.w * 0.55), 0);
  corner(0, 0, wall.x, wall.y);
  corner(vp.w, 0, wall.x + wall.w, wall.y);
  corner(0, vp.h, wall.x, floorY);
  corner(vp.w, vp.h, wall.x + wall.w, floorY);
  cv.line(wall.x, wall.y, wall.x + wall.w, wall.y, Math.max(1.4, css.h * 0.5), 0);
  cv.line(wall.x, wall.y, wall.x, floorY, Math.max(1.4, css.w * 0.55), 0);
  cv.line(wall.x + wall.w, wall.y, wall.x + wall.w, floorY, Math.max(1.4, css.w * 0.55), 0);
  cv.line(wall.x, floorY, wall.x + wall.w, floorY, Math.max(1.4, css.h * 0.5), 1);

  /* Light from the screen: dots thinning out with distance, brighter on the table and the wall behind. */
  const glowX = hole.x + hole.w / 2;
  const glowY = hole.y + hole.h / 2;
  const reach = tw * 1.45;
  for (let r = 0; r < cv.rows; r += 1) {
    for (let c = 0; c < cv.cols; c += 1) {
      if (cv.get(c, r) !== 0) continue;
      const dx = (cv.x(c) - glowX) / reach;
      const dy = (cv.y(r) - glowY) / (reach * 0.8);
      const near = Math.exp(-(dx * dx + dy * dy) * 2.4);
      const roll = hash(c, r, 3);
      if (roll < near * 0.5) cv.set(c, r, near > 0.5 && hash(c, r, 4) < 0.3 ? G.colon : G.dot, near > 0.55 ? 1 : 0);
    }
  }

  /* The table: a slab, and two legs that splay a little. */
  const slabMask = cv.mask((x, y) => inside(x, y, slab), slab);
  cv.stamp(slabMask, { h: '=', v: '|', corner: '+', tone: 1 }, () => [G.equals, 0]);
  for (const side of [-1, 1]) {
    const topX = side < 0 ? slab.x + tw * 0.14 : slab.x + slab.w - tw * 0.14;
    const footX = topX + side * tw * 0.05;
    const legTop = slab.y + slab.h;
    const width = tw * 0.04;
    const leg = cv.mask((x, y) => {
      const t = (y - legTop) / (floorY - legTop);
      if (t < 0 || t > 1) return false;
      const cx = topX + (footX - topX) * t;
      return Math.abs(x - cx) <= width / 2;
    }, { x: Math.min(topX, footX) - width, y: legTop, w: Math.abs(footX - topX) + 2 * width, h: floorY - legTop });
    cv.stamp(leg, { h: '-', v: '|', corner: '|', tone: 1 }, () => [G.colon, 0]);
  }

  /* The television: cabinet, feet, antenna. */
  const bodyBox = { x: body.x, y: body.y - tw * 0.1, w: body.w, h: body.h + tw * 0.2 };
  cv.stamp(
    cv.mask((x, y) => insideRound(x, y, body), bodyBox),
    { h: '=', v: '#', corner: '#', tone: 2 },
    (c, r) => (r % 3 === 0 ? [G.dash, 0] : hash(c, r, 8) < 0.12 ? [G.dot, 0] : null),
  );
  for (const side of [-1, 1]) {
    const footX = body.x + body.w / 2 + side * body.w * 0.34;
    const foot = { x: footX - tw * 0.07, y: body.y + body.h, w: tw * 0.14, h: tw * 0.035 };
    cv.stamp(cv.mask((x, y) => inside(x, y, foot), foot), { h: '=', v: '|', corner: '+', tone: 1 }, () => [G.hash, 1]);
  }
  const baseX = body.x + body.w / 2;
  const baseY = body.y;
  const dome = { x: baseX - tw * 0.06, y: baseY - tw * 0.05, w: tw * 0.12, h: tw * 0.1 };
  cv.stamp(
    cv.mask((x, y) => y <= baseY && Math.hypot((x - baseX) / (tw * 0.06), (y - baseY) / (tw * 0.045)) <= 1, dome),
    { h: '=', v: '|', corner: '+', tone: 2 },
    () => [G.colon, 1],
  );
  const stick = Math.max(1.2, css.w * 0.5);
  for (const side of [-1, 1]) {
    const tipX = baseX + side * tw * 0.32;
    const tipY = baseY - tw * 0.2;
    cv.line(baseX + side * tw * 0.012, baseY - tw * 0.04, tipX, tipY, stick, 2);
    cv.set(Math.round(tipX / css.w - 0.5), Math.round(tipY / css.h - 0.5), G.star, 2);
  }

  /* The screen: a bezel around the glass; the glass itself is filled by whatever the page lays over it. */
  const bezelBox = { x: bezel.x, y: bezel.y, w: bezel.w, h: bezel.h };
  const bezelMask = cv.mask((x, y) => insideRound(x, y, bezel), bezelBox);
  cv.stamp(bezelMask, { h: '=', v: '|', corner: '+', tone: 1 }, () => [G.colon, 0]);
  const glass = cv.mask((x, y) => insideRound(x, y, hole), hole);
  cv.stamp(glass, { h: '-', v: '|', corner: '+', tone: 2 }, (c, r) => (hash(c, r, 21) < 0.5 ? [G.dot, 0] : null));

  /* Controls on the right of the cabinet: two knobs, a speaker grille, a lamp. */
  const panelX = hole.x + hole.w + tw * 0.085;
  const panelW = body.x + body.w - tw * 0.055 - panelX;
  const knobR = Math.min(tw * 0.058, panelW / 2.2);
  const knobX = panelX + panelW / 2;
  for (const [i, y] of [body.y + tw * 0.15, body.y + tw * 0.33].entries()) {
    const knob = { x: knobX - knobR, y: y - knobR, w: knobR * 2, h: knobR * 2 };
    cv.stamp(cv.mask((px, py) => Math.hypot(px - knobX, py - y) <= knobR, knob), { h: '=', v: '|', corner: '@', tone: 2 }, () => [G.colon, 1]);
    // A pointer from the middle of each knob, turned a little differently.
    const angle = i === 0 ? -0.9 : 0.6;
    cv.line(knobX, y, knobX + Math.sin(angle) * knobR * 0.9, y - Math.cos(angle) * knobR * 0.9, Math.max(1.1, css.w * 0.45), 3);
  }
  const grille = { x: panelX, y: body.y + tw * 0.44, w: panelW, h: tw * 0.17 };
  const slotRows = Math.max(3, Math.floor(grille.h / css.h / 2));
  for (let s = 0; s < slotRows; s += 1) {
    const y = grille.y + ((s + 0.5) / slotRows) * grille.h;
    cv.line(grille.x, y, grille.x + grille.w, y, Math.max(1, css.h * 0.35), 1);
  }
  const lampX = panelX + tw * 0.025;
  const lampY = body.y + body.h - tw * 0.045;
  const lampR = Math.max(css.w * 0.9, tw * 0.014);
  cv.stamp(cv.mask((x, y) => Math.hypot(x - lampX, (y - lampY) / 1.8) <= lampR, { x: lampX - lampR, y: lampY - lampR * 2, w: lampR * 2, h: lampR * 4 }), { h: '@', v: '@', corner: '@', tone: 3 }, () => [G.at, 3]);
}

/** A cell as `[glyph, tone]` for the tests and for anyone who wants to look at the room as text. */
export function roomToText(cells: Cells, grid: Grid): string {
  const chars = ' .,:;-=+*#%@|()^<>[]{}/\\_?$&~!01';
  const rows: string[] = [];
  for (let r = 0; r < grid.rows; r += 1) {
    let line = '';
    for (let c = 0; c < grid.cols; c += 1) line += chars[cells.glyph[r * grid.cols + c] ?? 0] ?? ' ';
    rows.push(line.trimEnd());
  }
  return rows.join('\n');
}
