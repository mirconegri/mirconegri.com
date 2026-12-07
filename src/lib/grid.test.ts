import { MAX_CELLS, fitGrid } from './grid';

const mono = (size: number) => size * 0.612;

describe('fitGrid', () => {
  it('has at least four times the cells the 14px grid had on a desktop screen', () => {
    const g = fitGrid(1440, 700, 2, mono);
    const old = Math.floor((1440 * 2) / Math.round(14 * 0.612 * 2)) * Math.floor((700 * 2) / Math.round(14 * 1.2 * 2));
    expect(g.cols * g.rows).toBeGreaterThanOrEqual(old * 4);
    expect(g.fontSize).toBe(7);
    expect(g.res).toBeCloseTo(2, 5);
  });

  it('uses smaller type on a phone, also four times as many cells as before', () => {
    const g = fitGrid(390, 600, 3, mono);
    const old = Math.floor((390 * 2) / Math.round(12 * 0.612 * 2)) * Math.floor((600 * 2) / Math.round(12 * 1.2 * 2));
    expect(g.fontSize).toBe(6);
    expect(g.cols * g.rows).toBeGreaterThanOrEqual(old * 4);
    expect(g.dpr).toBe(2);
  });

  it('lets the type grow rather than ask a frame for far too many cells', () => {
    const g = fitGrid(3840, 2000, 2, mono);
    expect(g.fontSize).toBeGreaterThan(7);
    expect(g.cols * g.rows).toBeLessThan(MAX_CELLS * 1.2);
    expect(g.res).toBeLessThan(2);
    expect(g.res).toBeGreaterThan(0);
  });

  it('never returns an empty grid', () => {
    const g = fitGrid(1, 1, 1, mono);
    expect(g.cols).toBeGreaterThanOrEqual(8);
    expect(g.rows).toBeGreaterThanOrEqual(4);
  });
});
