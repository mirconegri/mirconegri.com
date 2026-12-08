import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodeScene, QUAD, smallScene } from './scene.fixture';
import {
  applyMatrix,
  cssMatrix,
  diveTo,
  FADE_CELLS,
  fitScene,
  glassFraction,
  invertMatrix,
  keepCell,
  KEEP_TOP,
  paintScene,
  parseScene,
  type Point,
  type Quad,
  rectToQuad,
  type Scene,
  sceneLayout,
} from './scene';

const SIZES: Array<[number, number]> = [
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [1024, 768],
  [390, 844],
  [360, 640],
  [844, 390],
  [820, 1180],
  [3000, 500],
  [320, 320],
];

function realScene(): Scene {
  const file = readFileSync(resolve(process.cwd(), 'assets/room.bin'));
  const scene = parseScene(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
  if (!scene) throw new Error('assets/room.bin did not parse');
  return scene;
}

describe('parseScene', () => {
  it('reads what the converter writes: size, glass, colours and cells', () => {
    const scene = smallScene();
    expect([scene.cols, scene.rows, scene.width, scene.height]).toEqual([10, 8, 100, 120]);
    expect(scene.quad).toEqual(QUAD);
    expect(scene.palette).toEqual(['#ffb02e', '#1a130c', '#d6d5c9']);
    expect(scene.cells.length).toBe(80);
    expect(scene.cells[0]).toBe(7 << 5);
    expect(scene.cells[11]).toBe((3 << 5) | 1);
    expect(scene.cells[79]).toBe((5 << 5) | 2);
    expect(scene.cells.filter((c) => c !== 0).length).toBe(4);
  });

  it('refuses what is not a room: no half pictures', () => {
    const make = (mutate: (bytes: number[]) => void) => {
      const bytes = Array.from(new Uint8Array(encodeScene({ cols: 4, rows: 1, width: 10, height: 10, quad: QUAD, palette: [[1, 2, 3]], cells: [32, 0, 0, 32] })));
      mutate(bytes);
      return new Uint8Array(bytes).buffer;
    };
    expect(parseScene(make(() => undefined))).not.toBeNull();
    expect(parseScene(make((b) => {
      b[0] = 0x00;
    }))).toBeNull(); // wrong magic
    expect(parseScene(make((b) => {
      b.splice(-3);
    }))).toBeNull(); // cut short
    expect(parseScene(make((b) => {
      b.push(32);
    }))).toBeNull(); // one cell too many
    expect(parseScene(make((b) => {
      b[27] = 0;
    }))).toBeNull(); // no colours
    expect(parseScene(make((b) => {
      b[b.length - 1] = 0x20 | 5;
    }))).toBeNull(); // a colour that is not in the palette
    expect(parseScene(new ArrayBuffer(0))).toBeNull();
    expect(parseScene(new ArrayBuffer(10))).toBeNull();
  });

  it('refuses a run that goes past the end, and an absurd size', () => {
    const bytes = Array.from(new Uint8Array(encodeScene({ cols: 4, rows: 1, width: 10, height: 10, quad: QUAD, palette: [[1, 2, 3]], cells: [32, 0, 0, 32] })));
    const at = bytes.length - 3; // 0, 2, 32
    bytes[at + 1] = 200;
    expect(parseScene(new Uint8Array(bytes).buffer)).toBeNull();
    const huge = Array.from(new Uint8Array(encodeScene({ cols: 4, rows: 1, width: 10, height: 10, quad: QUAD, palette: [[1, 2, 3]], cells: [32, 0, 0, 32] })));
    huge[3] = 0xff;
    huge[4] = 0xff;
    huge[5] = 0xff;
    huge[6] = 0xff;
    expect(parseScene(new Uint8Array(huge).buffer)).toBeNull();
  });
});

describe('the room that ships', () => {
  const scene = realScene();

  it('is the reference picture at its own definition', () => {
    expect([scene.cols, scene.rows]).toEqual([192, 264]);
    expect([scene.width, scene.height]).toEqual([1122, 1402]);
    expect(scene.palette.length).toBeGreaterThan(8);
    const marked = scene.cells.filter((c) => c !== 0).length;
    expect(marked / scene.cells.length).toBeGreaterThan(0.3);
    expect(marked / scene.cells.length).toBeLessThan(0.6);
  });

  it('keeps the glass free of marks, so the live picture has the screen to itself', () => {
    const cw = scene.width / scene.cols;
    const ch = scene.height / scene.rows;
    const [a, , c] = scene.quad;
    // The middle half of the glass, away from its edges.
    const x0 = a.x + (c.x - a.x) * 0.25;
    const x1 = a.x + (c.x - a.x) * 0.75;
    const y0 = a.y + (c.y - a.y) * 0.25;
    const y1 = a.y + (c.y - a.y) * 0.75;
    let marks = 0;
    for (let j = Math.ceil(y0 / ch); j < Math.floor(y1 / ch); j += 1)
      for (let i = Math.ceil(x0 / cw); i < Math.floor(x1 / cw); i += 1) if (scene.cells[j * scene.cols + i] !== 0) marks += 1;
    expect(marks).toBe(0);
  });

  it('has a glass inside the picture, drawn clockwise from the top left', () => {
    const [a, b, c, d] = scene.quad;
    for (const p of scene.quad) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(scene.width);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(scene.height);
    }
    expect(b.x).toBeGreaterThan(a.x);
    expect(c.y).toBeGreaterThan(b.y);
    expect(c.x).toBeGreaterThan(d.x);
    expect(d.y).toBeGreaterThan(a.y);
  });
});

describe('fitScene', () => {
  it.each(SIZES)('keeps the whole top of the picture and the glass in the window at %i x %i', (vw, vh) => {
    const scene = realScene();
    const view = fitScene(scene.width, scene.height, vw, vh);
    expect(view.scale).toBeGreaterThan(0);
    expect(view.y).toBeGreaterThanOrEqual(0);
    const l = sceneLayout(scene, vw, vh);
    for (const p of l.quad) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(vw);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(vh);
    }
  });

  it('fills the window from side to side when it is narrow, cropping around the set', () => {
    const view = fitScene(1122, 1402, 390, 844);
    expect(view.scale).toBeCloseTo(844 / 1402, 9);
    expect(view.x).toBeLessThanOrEqual(0);
    expect(view.x + 1122 * view.scale).toBeGreaterThanOrEqual(390);
    expect(view.y).toBe(0);
    // The set (about 0.4 of the way across the picture) is near the middle of the window.
    expect(view.x + 0.41 * 1122 * view.scale).toBeGreaterThan(390 * 0.35);
    expect(view.x + 0.41 * 1122 * view.scale).toBeLessThan(390 * 0.65);
  });

  it('shows the whole width, with dark each side, when the window is wide; at most the foot is cropped', () => {
    const view = fitScene(1122, 1402, 1920, 1080);
    expect(view.x).toBeGreaterThan(0);
    expect(view.y).toBe(0);
    expect(1402 * view.scale).toBeLessThanOrEqual(1080 / KEEP_TOP + 1e-6);
    expect(1402 * view.scale).toBeGreaterThan(1080);
    // Centred.
    expect(view.x * 2 + 1122 * view.scale).toBeCloseTo(1920, 6);
  });

  it('is the same for the same window', () => {
    expect(fitScene(1122, 1402, 1440, 900)).toEqual(fitScene(1122, 1402, 1440, 900));
  });
});

describe('the map from a flat glass onto the screen of the set', () => {
  const quad: Quad = [
    { x: 290, y: 512 },
    { x: 632, y: 553 },
    { x: 630, y: 948 },
    { x: 292, y: 938 },
  ];

  it('puts the four corners of the rectangle on the four corners of the quad', () => {
    const m = rectToQuad(300, 400, quad);
    const corners: Point[] = [
      { x: 0, y: 0 },
      { x: 300, y: 0 },
      { x: 300, y: 400 },
      { x: 0, y: 400 },
    ];
    corners.forEach((c, i) => {
      const p = applyMatrix(m, c.x, c.y);
      expect(p.x).toBeCloseTo(quad[i]?.x ?? NaN, 6);
      expect(p.y).toBeCloseTo(quad[i]?.y ?? NaN, 6);
    });
  });

  it('keeps straight lines straight: the middle of an edge goes to the middle of the quad edge in perspective', () => {
    const m = rectToQuad(300, 400, quad);
    const top = applyMatrix(m, 150, 0);
    // On the line between the two top corners.
    const t = (top.x - quad[0].x) / (quad[1].x - quad[0].x);
    expect(top.y).toBeCloseTo(quad[0].y + t * (quad[1].y - quad[0].y), 6);
  });

  it('is an exact scale and shift when the quad is a rectangle, with no perspective in it', () => {
    const m = rectToQuad(10, 20, [
      { x: 100, y: 50 },
      { x: 140, y: 50 },
      { x: 140, y: 130 },
      { x: 100, y: 130 },
    ]);
    expect(m[6]).toBeCloseTo(0, 12);
    expect(m[7]).toBeCloseTo(0, 12);
    const p = applyMatrix(m, 5, 10);
    expect(p.x).toBeCloseTo(120, 9);
    expect(p.y).toBeCloseTo(90, 9);
  });

  it('can be undone', () => {
    const m = rectToQuad(300, 400, quad);
    const back = invertMatrix(m);
    for (const [x, y] of [
      [0, 0],
      [300, 400],
      [123, 321],
      [10, 390],
    ] as const) {
      const p = applyMatrix(m, x, y);
      const q = applyMatrix(back, p.x, p.y);
      expect(q.x).toBeCloseTo(x, 6);
      expect(q.y).toBeCloseTo(y, 6);
    }
  });

  it('is written for the style sheet as sixteen numbers, column by column', () => {
    const identity = cssMatrix([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    expect(identity).toBe('1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1');
    const m = rectToQuad(300, 400, quad);
    const list = cssMatrix(m).split(',').map(Number);
    expect(list).toHaveLength(16);
    expect(list.every(Number.isFinite)).toBe(true);
    // The translation is in the 13th and 14th places, the perspective terms in the 4th and 8th.
    expect(list[12]).toBeCloseTo(quad[0].x, 4);
    expect(list[13]).toBeCloseTo(quad[0].y, 4);
    expect(list[3]).toBeCloseTo(m[6], 5);
    expect(list[7]).toBeCloseTo(m[7], 5);
  });
});

describe('diveTo', () => {
  it.each(SIZES)('makes the glass cover the window, centred, at %i x %i', (vw, vh) => {
    const { quad } = sceneLayout(realScene(), vw, vh);
    const move = diveTo(quad, vw, vh);
    const centre = { x: quad.reduce((s, p) => s + p.x, 0) / 4, y: quad.reduce((s, p) => s + p.y, 0) / 4 };
    expect(centre.x + move.dx).toBeCloseTo(vw / 2, 6);
    expect(centre.y + move.dy).toBeCloseTo(vh / 2, 6);
    // Scale the quad about its middle and put that on the middle of the window: every corner of the window is inside it.
    const grown = quad.map((p) => ({ x: vw / 2 + (p.x - centre.x) * move.z, y: vh / 2 + (p.y - centre.y) * move.z }));
    for (const corner of [
      [0, 0],
      [vw, 0],
      [vw, vh],
      [0, vh],
    ] as const) {
      for (let k = 0; k < 4; k += 1) {
        const a = grown[k] as Point;
        const b = grown[(k + 1) % 4] as Point;
        // The glass is drawn clockwise on the page: a point inside is on the right of every edge, so the cross product is not negative.
        const cross = (b.x - a.x) * (corner[1] - a.y) - (b.y - a.y) * (corner[0] - a.x);
        expect(cross).toBeGreaterThanOrEqual(-1e-6);
      }
    }
  });

  it('does not go in by more than it has to', () => {
    const { quad } = sceneLayout(realScene(), 1440, 900);
    const { z } = diveTo(quad, 1440, 900);
    // The picture's glass is about a fifth of the window wide, so the camera goes in a few times, not a hundred.
    expect(z).toBeGreaterThan(2);
    expect(z).toBeLessThan(20);
  });

  it('goes in at a steady rate: each stop is the same share of the way in, in size', () => {
    const { quad } = sceneLayout(realScene(), 1440, 900);
    const { z, stops } = diveTo(quad, 1440, 900);
    const [a, b, c] = stops;
    expect(a).toBeGreaterThan(1);
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
    expect(c).toBeLessThan(z);
    expect(Math.log(a) / Math.log(z)).toBeCloseTo(0.22, 9);
    expect(Math.log(b) / Math.log(z)).toBeCloseTo(0.5, 9);
    expect(Math.log(c) / Math.log(z)).toBeCloseTo(0.78, 9);
  });
});

describe('sceneLayout', () => {
  it('works out where the glass is for the window, and the pointer reading across it', () => {
    const scene = realScene();
    const l = sceneLayout(scene, 1440, 900);
    expect(l.glassW).toBeGreaterThan(100);
    expect(l.glassH).toBeGreaterThan(l.glassW);
    const mid = applyMatrix(l.matrix, l.glassW / 2, l.glassH / 2);
    expect(glassFraction(l, mid.x, mid.y)).toBeCloseTo(0.5, 6);
    const left = applyMatrix(l.matrix, 0, l.glassH / 2);
    expect(glassFraction(l, left.x, left.y)).toBeCloseTo(0, 6);
    const right = applyMatrix(l.matrix, l.glassW, l.glassH / 2);
    expect(glassFraction(l, right.x, right.y)).toBeCloseTo(1, 6);
  });

  it('reads left to right along the glass even where it is seen at an angle', () => {
    const l = sceneLayout(realScene(), 1440, 900);
    let last = -Infinity;
    for (let u = 0; u <= 1; u += 0.05) {
      const p = applyMatrix(l.matrix, u * l.glassW, l.glassH * 0.3);
      const back = glassFraction(l, p.x, p.y) ?? NaN;
      expect(back).toBeCloseTo(u, 6);
      expect(back).toBeGreaterThan(last);
      last = back;
    }
  });
});

describe('keepCell', () => {
  const scene = smallScene();

  it('keeps every cell when the picture fills the window', () => {
    const view = { scale: 2, x: 0, y: 0 };
    for (let j = 0; j < scene.rows; j += 1) for (let i = 0; i < scene.cols; i += 1) expect(keepCell(i, j, scene, view, 200, 240)).toBe(true);
    const cropped = { scale: 2, x: -30, y: 0 };
    expect(keepCell(0, 0, scene, cropped, 100, 240)).toBe(true);
  });

  it('thins the cells out towards an edge that is inside the window, until the very edge is dark', () => {
    const big = { cols: 120, rows: 120, width: 100, height: 100, cells: new Uint8Array(14400), palette: ['#fff'], quad: QUAD } satisfies Scene;
    const view = { scale: 1, x: 100, y: 0 };
    let near = 0;
    let far = 0;
    for (let j = 0; j < big.rows; j += 1) {
      near += keepCell(1, j, big, view, 400, 100) ? 1 : 0;
      far += keepCell(FADE_CELLS + 4, j, big, view, 400, 100) ? 1 : 0;
    }
    expect(far).toBe(big.rows);
    expect(near).toBeLessThan(big.rows * 0.3);
    expect(keepCell(0, 5, big, view, 400, 100)).toBe(false);
  });

  it('gives the same answer every time, so a redraw looks like the one before', () => {
    const view = { scale: 1, x: 50, y: 0 };
    for (let i = 0; i < 40; i += 1) expect(keepCell(i, 3, scene, view, 300, 120)).toBe(keepCell(i, 3, scene, view, 300, 120));
  });
});

describe('paintScene', () => {
  afterEach(() => vi.restoreAllMocks());

  function recorder() {
    const draws: number[][] = [];
    const ctx = new Proxy(
      {},
      {
        get: (_t, key) => {
          if (key === 'measureText') return () => ({ width: 4, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 4, actualBoundingBoxAscent: 6, actualBoundingBoxDescent: 0 });
          if (key === 'drawImage') return (...args: unknown[]) => void draws.push(args.slice(1) as number[]);
          return () => undefined;
        },
        set: () => true,
      },
    ) as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as never);
    return { ctx, draws };
  }

  it('draws one sprite for every mark in the picture, each from its own level and colour', () => {
    const { ctx, draws } = recorder();
    const scene = smallScene();
    expect(paintScene(ctx, scene, { scale: 3, x: 0, y: 0 }, 1, 300, 360)).toBe(true);
    expect(draws).toHaveLength(4);
    // Source rectangles in the atlas: colour across, level down; the sprites are the size of a cell.
    const sw = Math.ceil((100 / 10) * 3);
    const sh = Math.ceil((120 / 8) * 3);
    const sources = draws.map(([sx, sy, w, h]) => [sx, sy, w, h]);
    expect(sources).toContainEqual([0 * sw, 6 * sh, sw, sh]);
    expect(sources).toContainEqual([1 * sw, 2 * sh, sw, sh]);
    expect(sources).toContainEqual([1 * sw, 0 * sh, sw, sh]);
    expect(sources).toContainEqual([2 * sw, 4 * sh, sw, sh]);
  });

  it('leaves out what is outside the window', () => {
    const { ctx, draws } = recorder();
    const scene = smallScene();
    // Pushed far to the left and up: only nothing is left.
    expect(paintScene(ctx, scene, { scale: 3, x: -5000, y: -5000 }, 1, 300, 360)).toBe(true);
    expect(draws).toHaveLength(0);
  });

  it('says so when there is no canvas to make the sprites in', () => {
    const scene = smallScene();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const ctx = { clearRect: () => undefined } as unknown as CanvasRenderingContext2D;
    expect(paintScene(ctx, scene, { scale: 3, x: 0, y: 0 }, 1, 300, 360)).toBe(false);
  });
});
