/** A small signature for each project packet, derived from its name. Same name, same picture. */

const RAMP = ' .,:;-=+*#%@';

/** FNV-1a, 32 bits. Also used to checksum a report, so the number on screen is a real one. */
export function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function checksum(text: string): string {
  return fnv1a(text).toString(16).padStart(8, '0');
}

function mix(seed: number, a: number, b: number): number {
  let h = Math.imul(seed ^ Math.imul(a + 1, 0x9e3779b1), 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Mirrored left to right, like a seal. */
export function signature(seed: string, cols: number, rows: number): string[] {
  const base = fnv1a(seed);
  const half = Math.ceil(cols / 2);
  const lines: string[] = [];
  for (let r = 0; r < rows; r += 1) {
    let line = '';
    for (let c = 0; c < cols; c += 1) {
      const source = c < half ? c : cols - 1 - c;
      // Denser toward the middle, so it reads as one object.
      const weight = 1 - Math.abs(source - (cols - 1) / 2) / (cols / 2 + 1);
      const v = mix(base, source, r) * (0.55 + weight * 0.7);
      line += RAMP[Math.min(RAMP.length - 1, Math.floor(v * v * RAMP.length * 1.35))] ?? ' ';
    }
    lines.push(line);
  }
  return lines;
}
