import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BAND, CHANNELS, read } from './band';
import {
  channelLabel,
  DIVE_MS,
  dialAt,
  diveTo,
  FADE_MS,
  glassStrength,
  hoverDial,
  LANDING,
  mountIntro,
  SURGE_MS,
  surgeDial,
  WANDER_S,
} from './intro';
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

describe('diveTo', () => {
  it.each(SIZES)('makes the glass cover the window, centred, at %i x %i', (vw, vh) => {
    const { hole } = layoutRoom(vw, vh);
    const move = diveTo(hole, vw, vh);
    expect(hole.w * move.z).toBeGreaterThanOrEqual(vw);
    expect(hole.h * move.z).toBeGreaterThanOrEqual(vh);
    // Not by much more than it has to: the dive ends on the glass, not on a corner of it.
    expect(Math.min((hole.w * move.z) / vw, (hole.h * move.z) / vh)).toBeLessThan(1.05);
    expect(hole.x + hole.w / 2 + move.dx).toBeCloseTo(vw / 2, 6);
    expect(hole.y + hole.h / 2 + move.dy).toBeCloseTo(vh / 2, 6);
  });

  it('goes in at a steady rate: each stop is the same share of the way in, in size', () => {
    const { hole } = layoutRoom(1440, 900);
    const { z, stops } = diveTo(hole, 1440, 900);
    expect(z).toBeGreaterThan(4);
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

describe('the dial left alone', () => {
  it('starts just under the first channel, so a ghost of it is forming', () => {
    const { channel, strength } = read(dialAt(0));
    expect(channel.n).toBe(1);
    expect(strength).toBeGreaterThan(0.05);
    expect(dialAt(0)).toBeLessThan(CHANNELS[0]?.pos ?? 1);
  });

  it('stays on the band, sweeps up to the last channel and comes back', () => {
    let top = 0;
    for (let t = 0; t <= WANDER_S * 2; t += 0.25) {
      const f = dialAt(t);
      expect(f).toBeGreaterThanOrEqual(BAND.min);
      expect(f).toBeLessThanOrEqual(BAND.max);
      top = Math.max(top, f);
    }
    expect(top).toBeGreaterThan(5);
    expect(dialAt(WANDER_S * 2)).toBeCloseTo(dialAt(0), 2);
    // Half way through a lap it is at the far end, and a lap later it is back near the start.
    expect(dialAt(WANDER_S)).toBeGreaterThan(5);
  });

  it('moves slowly: well under a tenth of a channel in a tenth of a second', () => {
    for (let t = 0; t < WANDER_S * 2; t += 0.1) {
      expect(Math.abs(dialAt(t + 0.1) - dialAt(t))).toBeLessThan(0.08);
    }
  });

  it('is clean about nonsense: a time before the start is the start', () => {
    expect(dialAt(-10)).toBe(dialAt(0));
  });
});

describe('the dial under the pointer', () => {
  it('goes across the whole band, left to right, and never backwards', () => {
    expect(hoverDial(-1)).toBeCloseTo(BAND.min, 9);
    expect(hoverDial(2)).toBeCloseTo(BAND.max, 9);
    let last = -1;
    for (let u = 0; u <= 1; u += 0.005) {
      const f = hoverDial(u);
      expect(f).toBeGreaterThanOrEqual(last - 1e-9);
      last = f;
    }
  });

  it('can be left on every channel, in order', () => {
    const found = CHANNELS.map((channel) => {
      for (let u = 0; u <= 1; u += 0.001) if (read(hoverDial(u)).strength > 0.999 && read(hoverDial(u)).channel.id === channel.id) return u;
      return -1;
    });
    for (const u of found) expect(u).toBeGreaterThanOrEqual(0);
    expect([...found].sort((a, b) => a - b)).toEqual(found);
  });
});

describe('the overload', () => {
  it('passes through every channel, and lands on the first one', () => {
    const seen = new Set<string>();
    for (let p = 0; p < 0.85; p += 0.005) seen.add(read(surgeDial(p)).channel.id);
    expect(seen.size).toBe(CHANNELS.length);
    expect(surgeDial(0.9)).toBe(LANDING);
    expect(surgeDial(1)).toBe(LANDING);
    expect(surgeDial(5)).toBe(LANDING);
    expect(surgeDial(-3)).toBe(surgeDial(0));
  });

  it('is the same every time, and never moves the dial off the band', () => {
    for (let p = 0; p <= 1; p += 0.01) {
      expect(surgeDial(p)).toBe(surgeDial(p));
      expect(surgeDial(p)).toBeGreaterThanOrEqual(BAND.min);
      expect(surgeDial(p)).toBeLessThanOrEqual(BAND.max);
    }
  });

  it('changes the picture from one step to the next while it lasts', () => {
    let changes = 0;
    for (let i = 1; i < 15; i += 1) if (surgeDial((i / 15) * 0.85) !== surgeDial(((i - 1) / 15) * 0.85)) changes += 1;
    expect(changes).toBeGreaterThanOrEqual(12);
  });
});

describe('glassStrength', () => {
  it('keeps the lag in the picture: a signal at full strength is still stippled while waiting', () => {
    for (let tick = 0; tick < 200; tick += 1) {
      expect(glassStrength(1, 'idle', tick)).toBeLessThan(0.65);
      expect(glassStrength(1, 'idle', tick)).toBeGreaterThan(0.4);
      expect(glassStrength(0, 'idle', tick)).toBe(0);
    }
  });

  it('flutters from one tick to the next', () => {
    const values = new Set(Array.from({ length: 50 }, (_, tick) => glassStrength(1, 'idle', tick).toFixed(3)));
    expect(values.size).toBeGreaterThan(20);
  });

  it('shows more of the signal while the set overloads, and all of it on the way in', () => {
    expect(glassStrength(1, 'surge', 3)).toBeGreaterThan(glassStrength(1, 'idle', 3));
    expect(glassStrength(1, 'surge', 3)).toBeLessThanOrEqual(0.9);
    expect(glassStrength(0.2, 'dive', 3)).toBe(1);
    expect(glassStrength(0.2, 'leaving', 3)).toBe(1);
  });
});

describe('channelLabel', () => {
  it('names the channel when the dial is on it, in the language of the page', () => {
    expect(channelLabel(3, 'en')).toBe('CH 03 · LAB');
    expect(channelLabel(4, 'it')).toBe('CH 04 · ARCHIVIO');
    expect(channelLabel(4, 'en')).toBe('CH 04 · ARCHIVE');
  });

  it('says nothing between channels', () => {
    expect(channelLabel(2.5, 'en')).toBe('');
    expect(channelLabel(0.5, 'en')).toBe('');
  });
});

describe('timing', () => {
  it('is a sequence of seconds, not minutes, and the style sheet agrees with it', () => {
    expect(SURGE_MS + DIVE_MS + FADE_MS).toBeLessThan(2600);
    expect(SURGE_MS).toBeGreaterThan(300);
    expect(DIVE_MS).toBeGreaterThan(600);
  });
});

/** A 2d context that does nothing and measures every character as four pixels wide. */
function stubContext(): CanvasRenderingContext2D {
  return new Proxy(
    {},
    {
      get: (_target, key) => (key === 'measureText' ? () => ({ width: 4 }) : () => undefined),
      set: () => true,
    },
  ) as unknown as CanvasRenderingContext2D;
}

const ROOM = `
  <div data-intro class="intro">
    <div class="intro-world">
      <canvas data-intro-room></canvas>
      <div class="intro-screen"><canvas data-intro-static></canvas></div>
      <button data-intro-enter type="button">enter</button>
    </div>
    <p data-intro-ch></p>
  </div>
  <main id="site">site</main>`;

describe('mountIntro', () => {
  beforeEach(() => {
    document.documentElement.classList.add('intro-on');
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
    document.documentElement.className = '';
    document.documentElement.lang = '';
    vi.restoreAllMocks();
  });

  it('does nothing, and clears the flag, when the page has no room', () => {
    document.body.innerHTML = '<main>site</main>';
    const onEnter = vi.fn();
    expect(mountIntro({ reduceMotion: false, onEnter })).toBeNull();
    expect(document.documentElement.classList.contains('intro-on')).toBe(false);
    expect(onEnter).not.toHaveBeenCalled();
  });

  it('goes straight to the site when the room cannot be drawn', () => {
    document.body.innerHTML = ROOM;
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

  describe('with a room that draws', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => stubContext() as never);
      document.body.innerHTML = ROOM;
    });

    it('holds the rest of the page back while the room is up, and gives it back after', () => {
      const intro = mountIntro({ reduceMotion: false, onEnter: vi.fn() });
      expect(intro?.active()).toBe(true);
      expect(document.querySelector('#site')?.hasAttribute('inert')).toBe(true);
      expect(document.documentElement.classList.contains('intro-ready')).toBe(true);
      document.querySelector<HTMLButtonElement>('[data-intro-enter]')?.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
      vi.advanceTimersByTime(SURGE_MS + DIVE_MS + FADE_MS + 500);
      expect(intro?.active()).toBe(false);
      expect(document.querySelector('#site')?.hasAttribute('inert')).toBe(false);
    });

    it('goes through the overload, the dive and the fade in order, then leaves once', () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter });
      const root = document.querySelector('[data-intro]') as HTMLElement;
      document.querySelector<HTMLButtonElement>('[data-intro-enter]')?.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
      expect(root.classList.contains('intro--surge')).toBe(true);
      expect(root.classList.contains('intro--dive')).toBe(false);
      vi.advanceTimersByTime(SURGE_MS + 5);
      expect(root.classList.contains('intro--dive')).toBe(true);
      expect(root.classList.contains('intro--leaving')).toBe(false);
      vi.advanceTimersByTime(DIVE_MS);
      expect(root.classList.contains('intro--leaving')).toBe(true);
      expect(onEnter).not.toHaveBeenCalled();
      vi.advanceTimersByTime(FADE_MS + 100);
      expect(onEnter).toHaveBeenCalledTimes(1);
      expect(onEnter).toHaveBeenCalledWith(false);
      expect(document.querySelector('[data-intro]')).toBeNull();
      expect(document.documentElement.classList.contains('intro-on')).toBe(false);
    });

    it('ignores a second click while the sequence runs', () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter });
      const enter = document.querySelector<HTMLButtonElement>('[data-intro-enter]');
      enter?.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
      vi.advanceTimersByTime(300);
      enter?.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
      vi.advanceTimersByTime(SURGE_MS + DIVE_MS + FADE_MS + 500);
      expect(onEnter).toHaveBeenCalledTimes(1);
    });

    it('tells the page the screen was entered with the keyboard when Enter or Space was used', () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter });
      // A click made by a key has no pointer position, which shows as `detail` 0.
      document.querySelector<HTMLButtonElement>('[data-intro-enter]')?.dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true }));
      vi.advanceTimersByTime(SURGE_MS + DIVE_MS + FADE_MS + 500);
      expect(onEnter).toHaveBeenCalledWith(true);
    });

    it('goes in at once, with no sequence, when the visitor asked for less motion', () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: true, onEnter });
      document.querySelector<HTMLButtonElement>('[data-intro-enter]')?.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
      expect(onEnter).toHaveBeenCalledTimes(1);
      expect(document.querySelector('[data-intro]')).toBeNull();
    });

    it('turns the dial under the pointer and names the channel it lands on', () => {
      mountIntro({ reduceMotion: false, onEnter: vi.fn() });
      const label = document.querySelector('[data-intro-ch]') as HTMLElement;
      const enter = document.querySelector<HTMLButtonElement>('[data-intro-enter]');
      const hole = layoutRoom(window.innerWidth, window.innerHeight).hole;
      expect(label.textContent).toBe('');
      enter?.dispatchEvent(new MouseEvent('pointermove', { clientX: hole.x + hole.w * 0.5, clientY: hole.y + hole.h / 2, bubbles: true }));
      vi.advanceTimersByTime(50);
      expect(label.textContent).toBe('CH 03 · LAB');
      enter?.dispatchEvent(new MouseEvent('pointermove', { clientX: hole.x + hole.w * 0.9, clientY: hole.y + hole.h / 2, bubbles: true }));
      vi.advanceTimersByTime(50);
      expect(label.textContent).toBe('CH 05 · CONTACT');
      enter?.dispatchEvent(new MouseEvent('pointerleave', { bubbles: true }));
      vi.advanceTimersByTime(50);
      expect(label.textContent).toBe('');
    });

    it('stops everything it started when it leaves: no frame is left running', () => {
      mountIntro({ reduceMotion: false, onEnter: vi.fn() });
      document.querySelector<HTMLButtonElement>('[data-intro-enter]')?.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
      vi.advanceTimersByTime(SURGE_MS + DIVE_MS + FADE_MS + 500);
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
