import { decode, frameText } from './decode';

describe('frameText', () => {
  const never = () => 0;

  it('is all noise at the start and the real text at the end', () => {
    const start = frameText('lab log', 0, never);
    expect(start).toHaveLength('lab log'.length);
    expect(start).not.toContain('l');
    expect(start[3]).toBe(' ');
    expect(frameText('lab log', 1, never)).toBe('lab log');
  });

  it('settles from left to right', () => {
    expect(frameText('abcd', 0.5, never).startsWith('ab')).toBe(true);
    expect(frameText('abcd', 0.5, never).slice(2)).not.toMatch(/[cd]/);
  });

  it('clamps out-of-range progress', () => {
    expect(frameText('abc', 5, never)).toBe('abc');
    expect(frameText('abc', -5, never)).not.toMatch(/[abc]/);
  });
});

describe('decode', () => {
  it('writes the final text straight away when motion is reduced', () => {
    const el = document.createElement('h2');
    decode(el, 'Packets', { reduceMotion: true });
    expect(el.textContent).toBe('Packets');
  });

  it('can be stopped, leaving the final text', () => {
    const el = document.createElement('h2');
    const stop = decode(el, 'Packets', { duration: 10_000 });
    expect(el.textContent).toHaveLength('Packets'.length);
    stop();
    expect(el.textContent).toBe('Packets');
  });
});
