import { type Cells, type Grid, glyphIndex } from './field';

/**
 * The room the site opens in, taken from a photograph and drawn in the same characters as the receiver: a dark
 * corner, a cathode-ray television on a small table, a lamp hanging from the ceiling with its cone of light, a
 * shelf of tapes, posters, a chair. Pure: it works out where things stand, then fills a grid of cells.
 * All geometry is in CSS pixels, the same pixels the page uses, so the glass of the television can be matched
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

export interface Lamp {
  /** Where the cord hangs, and where it meets the shade. */
  x: number;
  rimY: number;
  shadeW: number;
  shadeH: number;
  /** Half the width of the cone of light where it reaches the floor. */
  reach: number;
}

export interface RoomLayout {
  viewport: { w: number; h: number };
  portrait: boolean;
  /** Width of the television; every other size follows from it. */
  tw: number;
  /** The front of the cabinet, and the shell that goes back behind it. */
  body: RoundRect;
  shell: RoundRect;
  bezel: RoundRect;
  /** The glass of the screen: where the picture shows. */
  hole: RoundRect;
  /** The top of the table, and where its feet meet the floor. */
  slab: Rect;
  footY: number;
  /** Where the back wall meets the floor. */
  floorY: number;
  lamp: Lamp;
  shelf: Rect;
  posters: Rect[];
  /** A tape lying on the table. */
  tape: Rect;
  /** The back of a chair in the corner of the picture; zero wide when there is no room for it. */
  chair: RoundRect;
}

/** Space kept free at the bottom for the hint. */
const FOOTER = 96;

export function layoutRoom(vw: number, vh: number): RoomLayout {
  const portrait = vh > vw;
  // The camera is well back: the whole corner of the room is in view and the set is a small thing in it.
  const tw = Math.max(110, portrait ? Math.min(vw * 0.6, vh * 0.34) : Math.min(vw * 0.22, vh * 0.4));

  const footY = vh - FOOTER * (portrait ? 0.7 : 0.62);
  const floorY = footY - vh * 0.09;
  const legs = tw * 0.32;
  const slabH = tw * 0.05;
  const slabY = footY - legs - slabH;

  const bodyH = tw * 0.74;
  const bodyX = vw * (portrait ? 0.05 : 0.12);
  const bodyY = slabY - tw * 0.012 - bodyH;

  const gw = tw * 0.62;
  const gh = gw * 0.75;
  const holeX = bodyX + tw * 0.065;
  const holeY = bodyY + tw * 0.075;

  const slabW = Math.min(tw * 1.62, vw * 0.94 - 4);
  const slabX = Math.max(4, bodyX - tw * 0.34);

  const tapeW = tw * 0.27;
  const tapeH = tw * 0.07;
  const roomLeft = bodyX - slabX;
  const tapeX = roomLeft >= tapeW + tw * 0.1 ? slabX + tw * 0.06 : Math.min(bodyX + tw * 1.04, slabX + slabW - tapeW - tw * 0.03);

  const lampX = vw * (portrait ? 0.74 : 0.6);
  const shadeW = tw * 0.27;
  const shadeH = tw * 0.1;
  const rimY = Math.max(shadeH + 4, Math.min(bodyY - tw * 0.2, vh * 0.17));

  const posterBottom = bodyY - tw * 0.09;
  const posterTop = Math.max(vh * 0.04, 10);
  const posterH = posterBottom - posterTop;
  const posters: Rect[] = [];
  if (posterH >= tw * 0.22) {
    const left = portrait ? vw * 0.04 : vw * 0.04;
    const widths = portrait ? [vw * 0.4, vw * 0.22] : [vw * 0.15, vw * 0.1, vw * 0.05];
    const heights = [posterH, posterH * 0.72, posterH * 0.46];
    let x = left;
    for (const [i, w] of widths.entries()) {
      // The posters hang from one line and do not run into the lamp.
      if (x + w > lampX - shadeW * 0.8) break;
      posters.push({ x, y: posterTop, w, h: heights[i] ?? posterH });
      x += w + vw * 0.025;
    }
  }

  const shelfX = vw * (portrait ? 0.84 : 0.79);
  const shelfTop = Math.max(vh * 0.2, rimY + shadeH * 2);

  return {
    viewport: { w: vw, h: vh },
    portrait,
    tw,
    body: { x: bodyX, y: bodyY, w: tw, h: bodyH, r: tw * 0.07 },
    shell: { x: bodyX + tw * 0.16, y: bodyY - tw * 0.08, w: tw * 0.9, h: bodyH * 0.9, r: tw * 0.06 },
    bezel: { x: holeX - tw * 0.03, y: holeY - tw * 0.03, w: gw + tw * 0.06, h: gh + tw * 0.06, r: gw * 0.13 },
    hole: { x: holeX, y: holeY, w: gw, h: gh, r: gw * 0.1 },
    slab: { x: slabX, y: slabY, w: slabW, h: slabH },
    footY,
    floorY,
    lamp: { x: lampX, rimY, shadeW, shadeH, reach: vw * (portrait ? 0.5 : 0.3) },
    shelf: { x: shelfX, y: shelfTop, w: vw - shelfX + tw * 0.05, h: floorY - shelfTop },
    posters,
    tape: { x: tapeX, y: slabY - tapeH, w: tapeW, h: tapeH },
    chair: portrait
      ? { x: vw, y: vh, w: 0, h: 0, r: 0 }
      : { x: vw * 0.72, y: vh * 0.66, w: vw * 0.25, h: vh * 0.5, r: vw * 0.04 },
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
  semi: glyphIndex(';'),
  comma: glyphIndex(','),
  paren: glyphIndex(')'),
  tilde: glyphIndex('~'),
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

/** Smooth value noise in [0, 1], one lattice point every `spacing` pixels. */
function noise(x: number, y: number, spacing: number, salt: number): number {
  const u = x / spacing;
  const v = y / spacing;
  const iu = Math.floor(u);
  const iv = Math.floor(v);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const fu = ease(u - iu);
  const fv = ease(v - iv);
  const a = hash(iu, iv, salt);
  const b = hash(iu + 1, iv, salt);
  const c = hash(iu, iv + 1, salt);
  const d = hash(iu + 1, iv + 1, salt);
  const top = a + (b - a) * fu;
  const bottom = c + (d - c) * fu;
  return top + (bottom - top) * fv;
}

/**
 * Fills `cells` with the room. `css` is the size of one cell in CSS pixels. The glass of the television is left
 * to the page: only its frame is drawn.
 */
export function renderRoom(grid: Grid, css: { w: number; h: number }, layout: RoomLayout, out: Cells): void {
  out.glyph.fill(0);
  out.tone.fill(0);
  const cv = new Canvas(out, grid, css);
  const { viewport: vp, tw, body, shell, bezel, hole, slab, footY, floorY, lamp, shelf, posters, tape, chair } = layout;
  const thin = Math.max(1.2, css.w * 0.5);

  /* Light. The lamp's cone, a halo round the bulb. Both are numbers from 0 to 1 at a point. */
  const spreadPerPixel = (lamp.reach - lamp.shadeW / 2) / Math.max(1, floorY - lamp.rimY);
  const beam = (x: number, y: number): number => {
    const down = y - lamp.rimY;
    if (down <= 0) return 0;
    const spread = lamp.shadeW / 2 + down * spreadPerPixel;
    const off = Math.abs(x - lamp.x);
    if (off > spread) return 0;
    const across = 1 - off / spread;
    return Math.min(1, across ** 0.55 * Math.exp(-down / (vp.h * 0.8)) * 1.3);
  };
  const bulbY = lamp.rimY + lamp.shadeH * 0.2;
  const halo = (x: number, y: number): number => Math.exp(-((Math.hypot(x - lamp.x, y - bulbY) / (tw * 0.5)) ** 2));

  /* The back wall: plaster that shows up only where light falls on it. The floor: boards running to the back. */
  const vanishY = floorY - vp.h * 0.35;
  for (let r = 0; r < cv.rows; r += 1) {
    const y = cv.y(r);
    for (let c = 0; c < cv.cols; c += 1) {
      const x = cv.x(c);
      const roll = hash(c, r, 3);
      if (y < floorY) {
        const rough = noise(x, y, tw * 0.12, 1) * 0.6 + noise(x, y, tw * 0.035, 2) * 0.4;
        const lit = Math.max(beam(x, y), halo(x, y) * 0.95);
        const v = lit * (0.5 + rough);
        if (v > 0.62) cv.set(c, r, roll < 0.5 ? G.colon : roll < 0.8 ? G.semi : G.plus, 3);
        else if (v > 0.4 && roll < 0.8) cv.set(c, r, roll < 0.3 ? G.comma : G.colon, 2);
        else if (v > 0.2 && roll < 0.6) cv.set(c, r, roll < 0.25 ? G.colon : G.dot, 1);
        else if (roll < 0.035 + rough * 0.06) cv.set(c, r, G.dot, 0);
      } else {
        const lane = ((x - vp.w * 0.5) / Math.max(1, y - vanishY)) * 4.2;
        const off = Math.abs(lane - Math.round(lane));
        if (off < 0.05 && roll < 0.8) {
          const side = Math.sign(x - vp.w * 0.5);
          cv.set(c, r, side === 0 ? G.bar : side < 0 ? G.slash : G.back, 0);
        } else if (roll < 0.02) cv.set(c, r, G.dot, 0);
      }
    }
  }
  cv.line(0, floorY, vp.w, floorY, Math.max(1.2, css.h * 0.5), 1);
  cv.line(0, floorY - css.h * 1.2, vp.w, floorY - css.h * 1.2, Math.max(1.1, css.h * 0.4), 0);

  /* Posters on the wall: a globe drawn in meridians, then darker sheets. */
  const edgeThin: Edge = { h: '-', v: '|', corner: '+', tone: 1 };
  for (const [i, poster] of posters.entries()) {
    const m = cv.mask((x, y) => inside(x, y, poster), poster);
    cv.stamp(m, edgeThin, (c, r) => (hash(c, r, 31 + i) < 0.22 ? [G.dot, 0] : null));
    const cx = poster.x + poster.w / 2;
    const cy = poster.y + poster.h * 0.44;
    if (i === 0) {
      const radius = Math.min(poster.w * 0.4, poster.h * 0.34);
      const ring = (rx: number, ry: number) => {
        for (let a = 0; a < 360; a += 4) {
          const t = (a / 180) * Math.PI;
          const px = cx + Math.cos(t) * rx;
          const py = cy + Math.sin(t) * ry;
          // The character follows the tangent.
          const dx = -Math.sin(t) * rx;
          const dy = Math.cos(t) * ry;
          const glyph = Math.abs(dy) > 2.2 * Math.abs(dx) ? G.bar : Math.abs(dx) > 2.2 * Math.abs(dy) ? G.dash : dx * dy > 0 ? G.back : G.slash;
          cv.set(Math.round(px / css.w - 0.5), Math.round(py / css.h - 0.5), glyph, 1);
        }
      };
      ring(radius, radius);
      for (const k of [0.34, 0.68]) ring(radius * k, radius);
      for (const k of [-0.5, 0, 0.5]) cv.line(cx - radius * Math.sqrt(1 - k * k), cy + radius * k, cx + radius * Math.sqrt(1 - k * k), cy + radius * k, thin * 0.55, 1);
    } else {
      // Something dark and photographic: grain thickening towards the middle.
      const m2 = cv.mask((x, y) => inside(x, y, { x: poster.x + css.w * 2, y: poster.y + css.h * 2, w: poster.w - css.w * 4, h: poster.h * 0.8 }), poster);
      cv.stamp(m2, null, (c, r) => {
        const d = Math.hypot((c * css.w - cx) / poster.w, (r * css.h - cy) / poster.h);
        const roll = hash(c, r, 40 + i);
        return roll < 0.5 - d * 0.5 ? [roll < 0.12 ? G.colon : G.dot, 1] : null;
      });
    }
    // A caption line at the foot of each.
    cv.line(poster.x + poster.w * 0.12, poster.y + poster.h * 0.9, poster.x + poster.w * 0.62, poster.y + poster.h * 0.9, thin * 0.5, 0);
  }

  /* The chair in the corner: a back and a seat, only just there. */
  if (chair.w > 0) {
    const m = cv.mask((x, y) => insideRound(x, y, chair), chair);
    cv.stamp(m, { h: '-', v: '|', corner: '.', tone: 1 }, (c, r) => (hash(c, r, 50) < 0.3 ? [G.colon, 0] : [0, 0]));
    for (const k of [0.3, 0.45, 0.6]) cv.line(chair.x + chair.w * 0.1, chair.y + chair.h * k, chair.x + chair.w * 0.9, chair.y + chair.h * k, thin * 0.5, 0);
  }

  /* The shelf: boards, tapes standing on them, ivy hanging down from the top. */
  if (shelf.h > tw * 0.5) {
    const shelfMask = cv.mask((x, y) => inside(x, y, shelf), shelf);
    cv.stamp(shelfMask, edgeThin, (c, r) => (hash(c, r, 60) < 0.18 ? [G.dot, 0] : [0, 0]));
    const tiers = Math.max(3, Math.min(6, Math.round(shelf.h / (tw * 0.34))));
    const tier = shelf.h / tiers;
    for (let i = 0; i < tiers; i += 1) {
      const board = shelf.y + (i + 1) * tier;
      if (i < tiers - 1) cv.line(shelf.x, board, vp.w, board, Math.max(1.1, css.h * 0.45), 1);
      const spine = Math.max(css.w * 2.4, tw * 0.03);
      let x = shelf.x + spine * 0.6;
      let n = 0;
      while (x + spine < vp.w + spine) {
        n += 1;
        if (hash(i, n, 61) < 0.1) {
          x += spine * 1.4;
          continue;
        }
        const height = tier * (0.5 + hash(i, n, 62) * 0.3);
        const tapeBox = { x, y: board - height, w: spine * 0.92, h: height };
        const tone = beam(tapeBox.x, tapeBox.y + height / 2) > 0.35 ? 2 : 1;
        cv.stamp(cv.mask((px, py) => inside(px, py, tapeBox), tapeBox), { h: '-', v: '|', corner: '+', tone }, () => [hash(i, n, 63) < 0.5 ? G.colon : G.dot, 0]);
        // The label across the spine.
        cv.line(tapeBox.x, tapeBox.y + height * 0.3, tapeBox.x + tapeBox.w, tapeBox.y + height * 0.3, thin * 0.4, tone);
        x += spine;
      }
    }
    for (let k = 0; k < 6; k += 1) {
      const startX = shelf.x + tw * 0.03 + k * tw * 0.045;
      const length = vp.h * (0.1 + hash(k, 1, 64) * 0.2);
      for (let y = shelf.y; y < shelf.y + length; y += css.h) {
        const t = (y - shelf.y) / length;
        const x = startX + Math.sin(y / (tw * 0.09) + k) * tw * 0.018;
        if (hash(k, Math.round(y), 65) < 0.8 - t * 0.5) {
          cv.set(Math.round(x / css.w - 0.5), Math.round(y / css.h - 0.5), hash(k, Math.round(y), 66) < 0.5 ? G.paren : G.tilde, t < 0.5 ? 1 : 0);
        }
      }
    }
  }

  /* The lamp: a cord, a shade, a bulb, and the edges of the cone. */
  const shadeTop = lamp.rimY - lamp.shadeH;
  cv.line(lamp.x, 0, lamp.x, shadeTop, thin * 0.6, 2);
  const widthAt = (y: number) => lamp.shadeW * (0.26 + 0.74 * Math.max(0, (y - shadeTop) / lamp.shadeH) ** 0.65);
  const shade = { x: lamp.x - lamp.shadeW / 2, y: shadeTop, w: lamp.shadeW, h: lamp.shadeH };
  cv.stamp(cv.mask((x, y) => y >= shadeTop && y <= lamp.rimY && Math.abs(x - lamp.x) <= widthAt(y) / 2, shade), { h: '=', v: '|', corner: '+', tone: 2 }, (_c, r) => [r % 2 === 0 ? G.colon : G.dash, 1]);
  cv.line(lamp.x - lamp.shadeW / 2, lamp.rimY, lamp.x + lamp.shadeW / 2, lamp.rimY, Math.max(1.2, css.h * 0.5), 3);
  const bulbR = tw * 0.034;
  cv.stamp(cv.mask((x, y) => Math.hypot(x - lamp.x, (y - bulbY) / 1.1) <= bulbR, { x: lamp.x - bulbR, y: bulbY - bulbR, w: bulbR * 2, h: bulbR * 2 }), { h: '@', v: '@', corner: '@', tone: 3 }, () => [G.at, 3]);
  // The edges of the cone are dashes of light, not lines.
  for (const side of [-1, 1]) {
    const ax = lamp.x + (side * lamp.shadeW) / 2;
    const bx = lamp.x + side * lamp.reach;
    const length = Math.hypot(bx - ax, floorY - lamp.rimY);
    const steps = Math.floor(length / (css.h * 1.7));
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps;
      const px = ax + (bx - ax) * t;
      const py = lamp.rimY + (floorY - lamp.rimY) * t;
      cv.set(Math.round(px / css.w - 0.5), Math.round(py / css.h - 0.5), side < 0 ? G.slash : G.back, t < 0.55 ? 2 : 1);
    }
  }

  /* The table: a top seen from a little above, an apron, two legs that splay, a stretcher between them. */
  const apron = { x: slab.x + tw * 0.04, y: slab.y + slab.h, w: slab.w - tw * 0.08, h: tw * 0.045 };
  const legTop = apron.y + apron.h;
  for (const side of [-1, 1]) {
    const topX = side < 0 ? slab.x + tw * 0.12 : slab.x + slab.w - tw * 0.12;
    const footX = topX + side * tw * 0.045;
    const width = tw * 0.042;
    const leg = cv.mask((x, y) => {
      const t = (y - legTop) / (footY - legTop);
      return t >= 0 && t <= 1 && Math.abs(x - (topX + (footX - topX) * t)) <= width / 2;
    }, { x: Math.min(topX, footX) - width, y: legTop, w: Math.abs(footX - topX) + 2 * width, h: footY - legTop });
    cv.stamp(leg, { h: '-', v: '|', corner: '|', tone: 1 }, () => [G.colon, 0]);
  }
  const stretcherY = footY - (footY - legTop) * 0.28;
  cv.line(slab.x + tw * 0.15, stretcherY, slab.x + slab.w - tw * 0.15, stretcherY, Math.max(1.1, css.h * 0.45), 1);
  cv.stamp(cv.mask((x, y) => inside(x, y, apron), apron), { h: '-', v: '|', corner: '+', tone: 1 }, () => [G.equals, 0]);
  const slabMask = cv.mask((x, y) => inside(x, y, slab), slab);
  cv.stamp(slabMask, { h: '=', v: '|', corner: '+', tone: 2 }, (_c, r) => (cv.y(r) < slab.y + slab.h * 0.5 ? [G.colon, 1] : [G.equals, 1]));
  // A tape lying on it.
  cv.stamp(cv.mask((x, y) => inside(x, y, tape), tape), { h: '-', v: '|', corner: '+', tone: 2 }, () => [G.dot, 0]);
  cv.line(tape.x + tape.w * 0.12, tape.y + tape.h / 2, tape.x + tape.w * 0.7, tape.y + tape.h / 2, thin * 0.4, 1);

  /* The television: the shell that goes back behind the cabinet, then the cabinet. */
  const shellMask = cv.mask((x, y) => insideRound(x, y, shell), shell);
  cv.stamp(shellMask, { h: '-', v: '|', corner: '+', tone: 1 }, (c, r) => (hash(c, r, 70) < 0.35 ? [G.colon, 0] : [0, 0]));
  cv.line(body.x + body.w, body.y + css.h, shell.x + shell.w, shell.y + shell.h * 0.12, thin * 0.6, 1);
  cv.line(body.x + body.w * 0.32, body.y, shell.x + shell.w * 0.32, shell.y, thin * 0.6, 1);
  const bodyBox = { x: body.x, y: body.y, w: body.w, h: body.h };
  cv.stamp(cv.mask((x, y) => insideRound(x, y, body), bodyBox), { h: '=', v: '#', corner: '#', tone: 2 }, (c, r) => (r % 3 === 0 ? [G.dash, 0] : hash(c, r, 8) < 0.12 ? [G.dot, 0] : [0, 0]));
  for (const side of [-1, 1]) {
    const footX = body.x + body.w / 2 + side * body.w * 0.36;
    const foot = { x: footX - tw * 0.06, y: body.y + body.h, w: tw * 0.12, h: tw * 0.014 };
    cv.stamp(cv.mask((x, y) => inside(x, y, foot), foot), { h: '=', v: '|', corner: '+', tone: 1 }, () => [G.hash, 1]);
  }

  /* The screen: a bezel round the glass; the glass is filled by whatever the page lays over it. */
  cv.stamp(cv.mask((x, y) => insideRound(x, y, bezel), bezel), { h: '=', v: '|', corner: '+', tone: 1 }, () => [G.colon, 0]);
  cv.stamp(cv.mask((x, y) => insideRound(x, y, hole), hole), { h: '-', v: '|', corner: '+', tone: 2 }, () => [0, 0]);

  /* Controls on the right of the cabinet: two knobs, a speaker grille, a small lamp. */
  const panelX = hole.x + hole.w + tw * 0.085;
  const panelW = body.x + body.w - tw * 0.055 - panelX;
  const knobR = Math.min(tw * 0.058, panelW / 2.2);
  const knobX = panelX + panelW / 2;
  for (const [i, y] of [body.y + tw * 0.15, body.y + tw * 0.33].entries()) {
    const knob = { x: knobX - knobR, y: y - knobR, w: knobR * 2, h: knobR * 2 };
    cv.stamp(cv.mask((px, py) => Math.hypot(px - knobX, py - y) <= knobR, knob), { h: '=', v: '|', corner: '@', tone: 2 }, () => [G.colon, 1]);
    const angle = i === 0 ? -0.9 : 0.6;
    cv.line(knobX, y, knobX + Math.sin(angle) * knobR * 0.9, y - Math.cos(angle) * knobR * 0.9, Math.max(1.1, css.w * 0.45), 3);
  }
  const grille = { x: panelX, y: body.y + tw * 0.44, w: panelW, h: tw * 0.17 };
  const slotRows = Math.max(3, Math.floor(grille.h / css.h / 2));
  for (let s = 0; s < slotRows; s += 1) {
    const y = grille.y + ((s + 0.5) / slotRows) * grille.h;
    cv.line(grille.x, y, grille.x + grille.w, y, Math.max(1, css.h * 0.35), 1);
  }
  const ledX = panelX + tw * 0.03;
  const ledY = body.y + body.h - tw * 0.05;
  const ledR = Math.max(css.w * 0.9, tw * 0.014);
  cv.stamp(cv.mask((x, y) => Math.hypot(x - ledX, (y - ledY) / 1.8) <= ledR, { x: ledX - ledR, y: ledY - ledR * 2, w: ledR * 2, h: ledR * 4 }), { h: '@', v: '@', corner: '@', tone: 3 }, () => [G.at, 3]);
  // The maker's name under the glass, a row of dashes: nothing readable, nothing borrowed.
  cv.line(hole.x + hole.w * 0.38, hole.y + hole.h + tw * 0.085, hole.x + hole.w * 0.62, hole.y + hole.h + tw * 0.085, thin * 0.45, 1);

  /* What the lamp lights, lights it more: the top of the cabinet, the table, the tapes. */
  for (const rect of [body, shell, slab, tape]) {
    const c0 = Math.max(0, Math.floor(rect.x / css.w));
    const c1 = Math.min(cv.cols - 1, Math.ceil((rect.x + rect.w) / css.w));
    const r0 = Math.max(0, Math.floor(rect.y / css.h));
    const r1 = Math.min(cv.rows - 1, Math.ceil((rect.y + rect.h) / css.h));
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) {
        const i = r * cv.cols + c;
        const tone = out.tone[i] ?? 0;
        if ((out.glyph[i] ?? 0) !== 0 && tone > 0 && tone < 3 && beam(cv.x(c), cv.y(r)) > 0.5) out.tone[i] = tone + 1;
      }
    }
  }

  /* Dust in the light: a few specks, brightest near the bulb. Nothing floats in front of the television. */
  for (let r = 0; r < cv.rows; r += 1) {
    for (let c = 0; c < cv.cols; c += 1) {
      const x = cv.x(c);
      const y = cv.y(r);
      if (insideRound(x, y, shell) || insideRound(x, y, body) || inside(x, y, slab)) continue;
      const light = beam(x, y);
      if (light > 0.08 && hash(c, r, 90) < 0.014 * light) cv.set(c, r, hash(c, r, 91) < 0.5 ? G.dot : G.comma, light > 0.45 ? 3 : 2);
    }
  }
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
