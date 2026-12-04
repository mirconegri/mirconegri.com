import { createScene, Snow } from './scene';

const renderClimb = (cols: number, rows: number, p: number, t = 0, seed = 7): string[] => createScene(cols, rows, seed).render(p, t);

const COLS = 72;
const ROWS = 36;

describe('climb scene', () => {
  it('returns rows x cols of printable ASCII at every height', () => {
    for (const p of [0, 0.25, 0.5, 0.75, 1]) {
      const lines = renderClimb(COLS, ROWS, p, 1234);
      expect(lines).toHaveLength(ROWS);
      for (const line of lines) {
        expect(line).toHaveLength(COLS);
        expect(line).toMatch(/^[\x20-\x7e]*$/);
      }
    }
  });

  it('is deterministic and changes as the camera rises', () => {
    const a = renderClimb(COLS, ROWS, 0.3, 500);
    const b = renderClimb(COLS, ROWS, 0.3, 500);
    const c = renderClimb(COLS, ROWS, 0.8, 500);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('clamps p outside 0..1', () => {
    expect(renderClimb(COLS, ROWS, -5)).toEqual(renderClimb(COLS, ROWS, 0));
    expect(renderClimb(COLS, ROWS, 9)).toEqual(renderClimb(COLS, ROWS, 1));
  });

  it('draws the sun and puts more stars in the sky near the summit', () => {
    const scene = createScene(COLS, ROWS);
    const summit = scene.render(1).join('\n');
    expect(summit).toContain('@');

    const sky = (p: number) => scene.render(p).slice(0, 8).join('').split('*').length - 1;
    expect(sky(1)).toBeGreaterThan(sky(0));
  });

  it('moves the sun up as p grows', () => {
    const scene = createScene(COLS, ROWS);
    expect(scene.sun(1).row).toBeLessThan(scene.sun(0).row);
  });

  it('shows mountains at the start: the lower rows are not empty', () => {
    const lines = renderClimb(COLS, ROWS, 0);
    const ink = lines.slice(-12).join('').replace(/ /g, '').length;
    expect(ink).toBeGreaterThan(COLS);
  });
});

describe('snow', () => {
  it('keeps every flake inside the picture and only adds characters from the set', () => {
    const snow = new Snow(COLS, ROWS);
    const base = renderClimb(COLS, ROWS, 1);
    for (let i = 0; i < 200; i += 1) snow.update(0.016, i % 2);
    const out = snow.apply(base, 1);
    expect(out).toHaveLength(ROWS);
    for (const line of out) {
      expect(line).toHaveLength(COLS);
      expect(line).toMatch(/^[\x20-\x7e]*$/);
    }
  });

  it('shows no snow in the valley', () => {
    const snow = new Snow(COLS, ROWS);
    const base = renderClimb(COLS, ROWS, 0);
    expect(snow.apply(base, 0)).toEqual(base);
  });

  it('falls faster with energy', () => {
    const slow = new Snow(COLS, ROWS);
    const fast = new Snow(COLS, ROWS);
    slow.update(0.1, 0);
    fast.update(0.1, 1);
    const base = Array.from({ length: ROWS }, () => ' '.repeat(COLS));
    expect(slow.apply(base, 1).join('')).not.toEqual(fast.apply(base, 1).join(''));
  });
});
