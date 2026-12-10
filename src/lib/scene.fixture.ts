import { parseScene, type Quad, type Scene } from './scene';

/** Writes a data file the way `tools/room-image.py` does, so the reader can be tried on small ones. */
export function encodeScene(scene: {
  cols: number;
  rows: number;
  width: number;
  height: number;
  quad: Quad;
  focus?: [number, number];
  palette: number[][];
  cells: number[];
}): ArrayBuffer {
  const out: number[] = [0x52, 0x4d, 0x32];
  const u16 = (v: number) => out.push(v & 255, v >> 8);
  u16(scene.cols);
  u16(scene.rows);
  u16(scene.width);
  u16(scene.height);
  for (const p of scene.quad) {
    u16(p.x);
    u16(p.y);
  }
  const [fx, fy] = scene.focus ?? [500, 500];
  u16(fx);
  u16(fy);
  out.push(scene.palette.length);
  for (const colour of scene.palette) out.push(...colour);
  for (let i = 0; i < scene.cells.length; ) {
    const value = scene.cells[i] ?? 0;
    if (value === 0) {
      let run = 0;
      while (i < scene.cells.length && scene.cells[i] === 0 && run < 255) {
        run += 1;
        i += 1;
      }
      out.push(0, run);
    } else {
      out.push(value);
      i += 1;
    }
  }
  return new Uint8Array(out).buffer;
}

export const QUAD: Quad = [
  { x: 40, y: 30 },
  { x: 90, y: 36 },
  { x: 88, y: 80 },
  { x: 42, y: 76 },
];

/** A 10 x 8 room, 100 x 120 in the picture's own pixels, with a few marks. */
export function smallScene(): Scene {
  const cells = Array.from({ length: 80 }, () => 0);
  cells[0] = (7 << 5) | 0;
  cells[11] = (3 << 5) | 1;
  cells[12] = (1 << 5) | 1;
  cells[79] = (5 << 5) | 2;
  const scene = parseScene(
    encodeScene({
      cols: 10,
      rows: 8,
      width: 100,
      height: 120,
      quad: QUAD,
      focus: [400, 450],
      palette: [
        [255, 176, 46],
        [26, 19, 12],
        [214, 213, 201],
      ],
      cells,
    }),
  );
  if (!scene) throw new Error('the test scene did not parse');
  return scene;
}

