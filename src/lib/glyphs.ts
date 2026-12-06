/**
 * A 5x5 block font, only for the carved titles inside the ASCII field.
 * Letters used by the five signals in English and Italian, plus the digits 0 to 5.
 */

const FONT: Readonly<Record<string, readonly string[]>> = {
  A: ['.###.', '#...#', '#####', '#...#', '#...#'],
  B: ['####.', '#...#', '####.', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '####.', '#....', '#####'],
  G: ['.####', '#....', '#..##', '#...#', '.###.'],
  H: ['#...#', '#...#', '#####', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '#..#.', '.##..'],
  L: ['#....', '#....', '#....', '#....', '#####'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '####.', '#....', '#....'],
  R: ['####.', '#...#', '####.', '#..#.', '#...#'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..'],
  V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
  Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '..##.', '.#...', '#####'],
  '3': ['####.', '....#', '.###.', '....#', '####.'],
  '4': ['#...#', '#...#', '#####', '....#', '....#'],
  '5': ['#####', '#....', '####.', '....#', '####.'],
};

export const LETTER_W = 5;
export const LETTER_H = 5;

export interface Mask {
  w: number;
  h: number;
  /** 1 where a glyph goes, row-major. */
  on: Uint8Array;
}

export function hasGlyph(char: string): boolean {
  return char.toUpperCase() in FONT;
}

/** Draws the text at sx cells per column and sy cells per row, one blank column between letters. */
export function rasterText(text: string, sx = 1, sy = 1): Mask {
  const letters = [...text.toUpperCase()];
  const w = Math.max(0, letters.length * (LETTER_W + 1) - 1) * sx;
  const h = LETTER_H * sy;
  const on = new Uint8Array(w * h);

  letters.forEach((letter, index) => {
    const rows = FONT[letter];
    if (!rows) return;
    for (let y = 0; y < LETTER_H; y += 1) {
      for (let x = 0; x < LETTER_W; x += 1) {
        if (rows[y]?.[x] !== '#') continue;
        for (let dy = 0; dy < sy; dy += 1) {
          for (let dx = 0; dx < sx; dx += 1) {
            const px = (index * (LETTER_W + 1) + x) * sx + dx;
            const py = y * sy + dy;
            on[py * w + px] = 1;
          }
        }
      }
    }
  });

  return { w, h, on };
}

/**
 * The largest rendering that leaves the pattern readable around it, or null when the field is too small.
 * `maxScale` caps the height of a pixel-row in cells, so a short word does not swallow the picture behind it.
 * A cell is `aspect` times as tall as it is wide, so a letter drawn that many columns per pixel-column looks square.
 */
export function fitTitle(text: string, cols: number, rows: number, aspect = 2, maxScale = 16): Mask | null {
  const length = [...text].length;
  if (length === 0) return null;
  const unit = length * (LETTER_W + 1) - 1;
  // On a narrow field the word may take most of the width; on a wide one it leaves the picture room around it.
  const share = cols < 140 ? 0.9 : 0.72;

  for (let sy = Math.max(1, Math.floor(maxScale)); sy >= 1; sy -= 1) {
    if (LETTER_H * sy > rows * 0.5) continue;
    // Square-looking pixels first, then up to 30% narrower, so a tight field still gets the largest letters that fit.
    const widest = Math.max(1, Math.round(sy * aspect));
    const narrowest = Math.max(1, Math.floor(sy * aspect * 0.7));
    for (let sx = widest; sx >= narrowest; sx -= 1) {
      if (unit * sx <= cols * share) return rasterText(text, sx, sy);
    }
  }
  return null;
}
