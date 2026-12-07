import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountIntro, place, staticAt } from './intro';
import { layoutRoom } from './room';

const SIZES: Array<[number, number]> = [
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [1024, 768],
  [390, 844],
  [360, 640],
  [820, 1180],
  [3000, 500],
  [320, 320],
];

describe('place', () => {
  it.each(SIZES)('puts the window-sized picture over the glass and zooms to fill the window at %i x %i', (vw, vh) => {
    const layout = layoutRoom(vw, vh);
    const { hole } = layout;
    const p = place(layout, vw, vh);
    const hx = hole.x + hole.w / 2;
    const hy = hole.y + hole.h / 2;

    // The picture is as big as the window and centred on the glass.
    expect(p.layer.w).toBe(vw);
    expect(p.layer.h).toBe(vh);
    expect(p.layer.x + p.layer.w / 2).toBeCloseTo(hx, 6);
    expect(p.layer.y + p.layer.h / 2).toBeCloseTo(hy, 6);

    // Shrunk by k it covers the glass, touching it on at least one axis.
    expect(vw * p.k).toBeGreaterThanOrEqual(hole.w - 1e-6);
    expect(vh * p.k).toBeGreaterThanOrEqual(hole.h - 1e-6);
    expect(Math.min(vw * p.k - hole.w, vh * p.k - hole.h)).toBeCloseTo(0, 6);

    // What is cut away leaves exactly the glass.
    expect((vw - 2 * p.inset.x) * p.k).toBeCloseTo(hole.w, 6);
    expect((vh - 2 * p.inset.y) * p.k).toBeCloseTo(hole.h, 6);
    expect(p.inset.r * p.k).toBeCloseTo(hole.r, 6);

    // The zoom brings the glass's centre to the window's and undoes the shrink.
    expect(hx + p.zoom.dx).toBeCloseTo(vw / 2, 6);
    expect(hy + p.zoom.dy).toBeCloseTo(vh / 2, 6);
    expect(p.zoom.z * p.k).toBeCloseTo(1, 9);
  });
});

describe('staticAt', () => {
  it('stays inside the band the static looks right in', () => {
    expect(staticAt(-5)).toBeCloseTo(0.3, 9);
    expect(staticAt(0)).toBeCloseTo(0.3, 9);
    expect(staticAt(1)).toBeCloseTo(0.8, 9);
    expect(staticAt(9)).toBeCloseTo(0.8, 9);
    expect(staticAt(0.5)).toBeGreaterThan(staticAt(0.25));
  });
});

describe('mountIntro', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.documentElement.className = '';
    vi.restoreAllMocks();
  });

  it('does nothing, and clears the flag, when the page has no room', () => {
    document.documentElement.classList.add('intro-on');
    document.body.innerHTML = '<main>site</main>';
    const onEnter = vi.fn();
    expect(mountIntro({ reduceMotion: false, onEnter })).toBeNull();
    expect(document.documentElement.classList.contains('intro-on')).toBe(false);
    expect(onEnter).not.toHaveBeenCalled();
  });

  it('goes straight to the site when the room cannot be drawn', () => {
    document.documentElement.classList.add('intro-on');
    document.body.innerHTML = `
      <div data-intro>
        <canvas data-intro-room></canvas>
        <canvas data-intro-static></canvas>
        <button data-intro-enter type="button">enter</button>
      </div>
      <main id="site">site</main>`;
    // A browser that refuses a 2d context; jsdom has none either, this just keeps its warning quiet.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const onEnter = vi.fn();
    expect(mountIntro({ reduceMotion: false, onEnter })).toBeNull();
    expect(document.querySelector('[data-intro]')).toBeNull();
    expect(document.querySelector('#site')?.hasAttribute('inert')).toBe(false);
    expect(document.documentElement.classList.contains('intro-on')).toBe(false);
    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onEnter).toHaveBeenCalledWith(false);
  });
});
