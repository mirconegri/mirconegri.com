import { renderMountains } from './mountains';

describe('renderMountains', () => {
  it('returns exactly rows lines of exactly cols characters', () => {
    const lines = renderMountains(80, 16);
    expect(lines).toHaveLength(16);
    for (const line of lines) expect(line).toHaveLength(80);
  });

  it('uses printable ASCII only, so the picture stays on the text grid', () => {
    for (const line of renderMountains(120, 20)) expect(line).toMatch(/^[\x20-\x7e]*$/);
  });

  it('is deterministic for a seed and changes with another', () => {
    expect(renderMountains(60, 12, 7)).toEqual(renderMountains(60, 12, 7));
    expect(renderMountains(60, 12, 7)).not.toEqual(renderMountains(60, 12, 8));
  });

  it('draws ridge lines and leaves sky empty at the top', () => {
    const lines = renderMountains(100, 20);
    expect(lines.join('')).toMatch(/[\\/^]/);
    expect((lines[0] ?? '').replaceAll(' ', '').length).toBeLessThan(10);
  });

  it('works at the smallest size used on phones', () => {
    expect(renderMountains(24, 12)).toHaveLength(12);
  });
});
