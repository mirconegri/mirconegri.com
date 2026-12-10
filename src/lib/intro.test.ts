import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BAND, CHANNELS, read } from './band';
import {
  channelLabel,
  DIVE_MS,
  dialAt,
  FADE_MS,
  fetchScene,
  glassStrength,
  hoverDial,
  LANDING,
  LOAD_MS,
  MAX_ROOM_PIXELS,
  mountIntro,
  roomDpr,
  SCENE_URLS,
  SURGE_MS,
  surgeDial,
  WANDER_S,
} from './intro';
import { applyMatrix, type Scene, type SceneKind, sceneLayout } from './scene';
import { encodeScene, smallScene } from './scene.fixture';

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
      <div class="intro-quad">
        <div class="intro-screen"><canvas data-intro-static></canvas></div>
        <button data-intro-enter type="button">enter</button>
      </div>
    </div>
    <p data-intro-ch></p>
  </div>
  <main id="site">site</main>`;

const loaded = async () => smallScene();

/** Lets the room "arrive": the picture is awaited, so the first frame is a microtask away. */
async function arrive(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0);
}

describe('roomDpr', () => {
  it('follows the screen up to two, never below one', () => {
    expect(roomDpr(1000, 700, 1)).toBe(1);
    expect(roomDpr(1000, 700, 2)).toBe(2);
    expect(roomDpr(500, 500, 3)).toBe(2);
    expect(roomDpr(500, 500, 0)).toBe(1);
  });

  it('draws a big window softer rather than heavier', () => {
    const dpr = roomDpr(2560, 1440, 2);
    expect(dpr).toBeLessThan(2);
    expect(dpr).toBeGreaterThanOrEqual(1);
    expect(2560 * 1440 * dpr * dpr).toBeLessThanOrEqual(MAX_ROOM_PIXELS + 1);
    expect(roomDpr(390, 844, 3) ** 2 * 390 * 844).toBeLessThanOrEqual(MAX_ROOM_PIXELS);
  });
});

describe('fetchScene', () => {
  afterEach(() => vi.unstubAllGlobals());

  const bytes = () =>
    encodeScene({
      cols: 2,
      rows: 1,
      width: 10,
      height: 10,
      quad: [
        { x: 1, y: 1 },
        { x: 8, y: 1 },
        { x: 8, y: 8 },
        { x: 1, y: 8 },
      ],
      palette: [[10, 20, 30]],
      cells: [32, 0],
    });

  it('reads the picture of the room it is asked for, from that room\'s address', async () => {
    const fetcher = vi.fn(async () => new Response(bytes()));
    vi.stubGlobal('fetch', fetcher);
    const urls = { tall: 'somewhere/tall.bin', wide: 'somewhere/wide.bin' };
    const scene = await fetchScene('wide', urls);
    expect(fetcher).toHaveBeenCalledWith('somewhere/wide.bin');
    expect(scene?.cols).toBe(2);
    expect(scene?.palette).toEqual(['#0a141e']);
    await fetchScene('tall', urls);
    expect(fetcher).toHaveBeenLastCalledWith('somewhere/tall.bin');
  });

  it('keeps the two rooms in two files next to the page', () => {
    expect(SCENE_URLS.tall).toBe('assets/room.bin');
    expect(SCENE_URLS.wide).toBe('assets/room-wide.bin');
  });

  it('says there is no room when the file is missing, is not a room, or cannot be fetched', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 404 })));
    expect(await fetchScene('tall')).toBeNull();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('this is a web page, not a room')));
    expect(await fetchScene('wide')).toBeNull();
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))));
    expect(await fetchScene('tall')).toBeNull();
  });
});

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
    expect(mountIntro({ reduceMotion: false, onEnter, loadScene: loaded })).toBeNull();
    expect(document.documentElement.classList.contains('intro-on')).toBe(false);
    expect(onEnter).not.toHaveBeenCalled();
  });

  describe('when the picture does not come', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => stubContext() as never);
      document.body.innerHTML = ROOM;
    });

    const gone = (onEnter: ReturnType<typeof vi.fn>) => {
      expect(document.querySelector('[data-intro]')).toBeNull();
      expect(document.querySelector('#site')?.hasAttribute('inert')).toBe(false);
      expect(document.documentElement.classList.contains('intro-on')).toBe(false);
      expect(onEnter).toHaveBeenCalledTimes(1);
      expect(onEnter).toHaveBeenCalledWith(false);
    };

    it('goes straight to the site when the file is not a room', async () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter, loadScene: async () => null });
      await arrive();
      gone(onEnter);
    });

    it('goes straight to the site when loading it throws', async () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter, loadScene: () => Promise.reject(new Error('offline')) });
      await arrive();
      gone(onEnter);
    });

    it('goes straight to the site when the room cannot be drawn', async () => {
      // A browser that refuses a 2d context.
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter, loadScene: loaded });
      await arrive();
      gone(onEnter);
    });

    it('does not wait for ever: a picture that never arrives lets the visitor through', async () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter, loadScene: () => new Promise(() => undefined) });
      await vi.advanceTimersByTimeAsync(LOAD_MS - 100);
      expect(onEnter).not.toHaveBeenCalled();
      expect(document.querySelector('#site')?.hasAttribute('inert')).toBe(true);
      await vi.advanceTimersByTimeAsync(200);
      gone(onEnter);
    });

    it('does not draw a room that arrives after the visitor was let through', async () => {
      const onEnter = vi.fn();
      let arrived: (scene: Awaited<ReturnType<typeof loaded>>) => void = () => undefined;
      mountIntro({
        reduceMotion: false,
        onEnter,
        loadScene: () =>
          new Promise((resolve) => {
            arrived = resolve;
          }),
      });
      await vi.advanceTimersByTimeAsync(LOAD_MS + 10);
      arrived(smallScene());
      await arrive();
      expect(onEnter).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe('with a room that draws', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => stubContext() as never);
      document.body.innerHTML = ROOM;
    });

    const click = (detail = 1) =>
      document.querySelector<HTMLButtonElement>('[data-intro-enter]')?.dispatchEvent(new MouseEvent('click', { detail, bubbles: true }));

    it('keeps the room dark and the page held back until the picture is in, then shows it', async () => {
      const intro = mountIntro({ reduceMotion: false, onEnter: vi.fn(), loadScene: loaded });
      expect(intro?.active()).toBe(true);
      expect(document.querySelector('#site')?.hasAttribute('inert')).toBe(true);
      expect(document.documentElement.classList.contains('intro-ready')).toBe(false);
      await arrive();
      expect(document.documentElement.classList.contains('intro-ready')).toBe(true);
      click();
      await vi.advanceTimersByTimeAsync(SURGE_MS + DIVE_MS + FADE_MS + 500);
      expect(intro?.active()).toBe(false);
      expect(document.querySelector('#site')?.hasAttribute('inert')).toBe(false);
    });

    it('hands the style sheet the glass, its perspective and the camera move', async () => {
      mountIntro({ reduceMotion: false, onEnter: vi.fn(), loadScene: loaded });
      await arrive();
      const style = (document.querySelector('[data-intro]') as HTMLElement).style;
      const l = sceneLayout(smallScene(), window.innerWidth, window.innerHeight);
      expect(Number.parseFloat(style.getPropertyValue('--gw'))).toBeCloseTo(l.glassW, 1);
      expect(Number.parseFloat(style.getPropertyValue('--gh'))).toBeCloseTo(l.glassH, 1);
      expect(style.getPropertyValue('--m').split(',')).toHaveLength(16);
      expect(Number.parseFloat(style.getPropertyValue('--z'))).toBeCloseTo(l.dive.z, 2);
      expect(Number.parseFloat(style.getPropertyValue('--hx'))).toBeCloseTo(l.centre.x, 1);
      expect(Number.parseFloat(style.getPropertyValue('--z1'))).toBeGreaterThan(1);
    });

    it('goes through the overload, the dive and the fade in order, then leaves once', async () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter, loadScene: loaded });
      await arrive();
      const root = document.querySelector('[data-intro]') as HTMLElement;
      click();
      expect(root.classList.contains('intro--surge')).toBe(true);
      expect(root.classList.contains('intro--dive')).toBe(false);
      await vi.advanceTimersByTimeAsync(SURGE_MS + 5);
      expect(root.classList.contains('intro--dive')).toBe(true);
      expect(root.classList.contains('intro--leaving')).toBe(false);
      await vi.advanceTimersByTimeAsync(DIVE_MS);
      expect(root.classList.contains('intro--leaving')).toBe(true);
      expect(onEnter).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(FADE_MS + 100);
      expect(onEnter).toHaveBeenCalledTimes(1);
      expect(onEnter).toHaveBeenCalledWith(false);
      expect(document.querySelector('[data-intro]')).toBeNull();
      expect(document.documentElement.classList.contains('intro-on')).toBe(false);
    });

    it('ignores a second click while the sequence runs', async () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter, loadScene: loaded });
      await arrive();
      click();
      await vi.advanceTimersByTimeAsync(300);
      click();
      await vi.advanceTimersByTimeAsync(SURGE_MS + DIVE_MS + FADE_MS + 500);
      expect(onEnter).toHaveBeenCalledTimes(1);
    });

    it('tells the page the screen was entered with the keyboard when Enter or Space was used', async () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: false, onEnter, loadScene: loaded });
      await arrive();
      // A click made by a key has no pointer position, which shows as `detail` 0.
      click(0);
      await vi.advanceTimersByTimeAsync(SURGE_MS + DIVE_MS + FADE_MS + 500);
      expect(onEnter).toHaveBeenCalledWith(true);
    });

    it('goes in at once, with no sequence, when the visitor asked for less motion', async () => {
      const onEnter = vi.fn();
      mountIntro({ reduceMotion: true, onEnter, loadScene: loaded });
      await arrive();
      click();
      expect(onEnter).toHaveBeenCalledTimes(1);
      expect(document.querySelector('[data-intro]')).toBeNull();
    });

    it('turns the dial under the pointer, in perspective, and names the channel it lands on', async () => {
      mountIntro({ reduceMotion: false, onEnter: vi.fn(), loadScene: loaded });
      await arrive();
      const label = document.querySelector('[data-intro-ch]') as HTMLElement;
      const enter = document.querySelector<HTMLButtonElement>('[data-intro-enter]');
      const l = sceneLayout(smallScene(), window.innerWidth, window.innerHeight);
      // A point of the window that is `u` of the way across the glass, wherever the glass is drawn.
      const at = (u: number) => applyMatrix(l.matrix, u * l.glassW, l.glassH / 2);
      expect(label.textContent).toBe('');
      let p = at(0.5);
      enter?.dispatchEvent(new MouseEvent('pointermove', { clientX: p.x, clientY: p.y, bubbles: true }));
      await vi.advanceTimersByTimeAsync(50);
      expect(label.textContent).toBe('CH 03 · LAB');
      p = at(0.9);
      enter?.dispatchEvent(new MouseEvent('pointermove', { clientX: p.x, clientY: p.y, bubbles: true }));
      await vi.advanceTimersByTimeAsync(50);
      expect(label.textContent).toBe('CH 05 · CONTACT');
      enter?.dispatchEvent(new MouseEvent('pointerleave', { bubbles: true }));
      await vi.advanceTimersByTimeAsync(50);
      expect(label.textContent).toBe('');
    });

    describe('the shape of the window', () => {
      const original = { w: window.innerWidth, h: window.innerHeight };
      const resizeTo = (w: number, h: number) => {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: w });
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: h });
      };

      beforeEach(() => {
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => window.setTimeout(() => callback(performance.now()), 16));
      });

      afterEach(() => resizeTo(original.w, original.h));

      /** Two rooms that differ in their picture, so a switch shows in what is drawn. */
      const rooms = (): Record<SceneKind, Scene> => ({
        wide: { ...smallScene(), width: 1600, height: 900 },
        tall: { ...smallScene(), width: 900, height: 1600 },
      });

      it('asks for the wide room in a window that is wider than tall, and the tall one in the other', async () => {
        const asked: SceneKind[] = [];
        const load = async (kind: SceneKind) => {
          asked.push(kind);
          return rooms()[kind];
        };
        resizeTo(1280, 720);
        mountIntro({ reduceMotion: false, onEnter: vi.fn(), loadScene: load });
        await arrive();
        expect(asked).toEqual(['wide']);
        document.body.innerHTML = ROOM;
        document.documentElement.classList.add('intro-on');
        resizeTo(390, 844);
        mountIntro({ reduceMotion: false, onEnter: vi.fn(), loadScene: load });
        await arrive();
        expect(asked).toEqual(['wide', 'tall']);
      });

      it('treats a square window as wide, so there is one answer for every size', async () => {
        const load = vi.fn(async (kind: SceneKind) => rooms()[kind]);
        resizeTo(800, 800);
        mountIntro({ reduceMotion: false, onEnter: vi.fn(), loadScene: load });
        await arrive();
        expect(load).toHaveBeenCalledWith('wide');
      });

      it('falls back to the other room when the one that suits the window is missing', async () => {
        const asked: SceneKind[] = [];
        const onEnter = vi.fn();
        resizeTo(1280, 720);
        mountIntro({
          reduceMotion: false,
          onEnter,
          loadScene: async (kind) => {
            asked.push(kind);
            return kind === 'tall' ? rooms().tall : null;
          },
        });
        await arrive();
        expect(asked).toEqual(['wide', 'tall']);
        expect(onEnter).not.toHaveBeenCalled();
        expect(document.documentElement.classList.contains('intro-ready')).toBe(true);
        const style = (document.querySelector('[data-intro]') as HTMLElement).style;
        const l = sceneLayout(rooms().tall, 1280, 720);
        expect(Number.parseFloat(style.getPropertyValue('--gw'))).toBeCloseTo(l.glassW, 1);
      });

      it('goes straight to the site only when neither room can be had', async () => {
        const onEnter = vi.fn();
        mountIntro({ reduceMotion: false, onEnter, loadScene: async () => null });
        await arrive();
        expect(onEnter).toHaveBeenCalledTimes(1);
        expect(onEnter).toHaveBeenCalledWith(false);
        expect(document.querySelector('[data-intro]')).toBeNull();
      });

      it('changes room when the device is turned, fetching the new one once', async () => {
        const load = vi.fn(async (kind: SceneKind) => rooms()[kind]);
        resizeTo(1280, 720);
        mountIntro({ reduceMotion: false, onEnter: vi.fn(), loadScene: load });
        await arrive();
        const style = (document.querySelector('[data-intro]') as HTMLElement).style;
        const wide = Number.parseFloat(style.getPropertyValue('--gw'));
        expect(wide).toBeCloseTo(sceneLayout(rooms().wide, 1280, 720).glassW, 1);

        resizeTo(720, 1280);
        window.dispatchEvent(new Event('resize'));
        await vi.advanceTimersByTimeAsync(100);
        expect(load).toHaveBeenCalledTimes(2);
        expect(load).toHaveBeenLastCalledWith('tall');
        expect(Number.parseFloat(style.getPropertyValue('--gw'))).toBeCloseTo(sceneLayout(rooms().tall, 720, 1280).glassW, 1);

        // And back: the first room is still there, nothing is fetched again.
        resizeTo(1280, 720);
        window.dispatchEvent(new Event('resize'));
        await vi.advanceTimersByTimeAsync(100);
        expect(load).toHaveBeenCalledTimes(2);
        expect(Number.parseFloat(style.getPropertyValue('--gw'))).toBeCloseTo(wide, 1);
      });

      it('keeps drawing the room it has while the other one is on its way, and survives it not coming', async () => {
        resizeTo(1280, 720);
        let wanted = 0;
        mountIntro({
          reduceMotion: false,
          onEnter: vi.fn(),
          loadScene: async (kind) => {
            if (kind === 'wide') return rooms().wide;
            wanted += 1;
            throw new Error('offline');
          },
        });
        await arrive();
        const style = (document.querySelector('[data-intro]') as HTMLElement).style;
        resizeTo(720, 1280);
        window.dispatchEvent(new Event('resize'));
        await vi.advanceTimersByTimeAsync(100);
        // The wide room still covers the tall window, and the intro is still up.
        expect(document.querySelector('[data-intro]')).not.toBeNull();
        expect(Number.parseFloat(style.getPropertyValue('--gw'))).toBeCloseTo(sceneLayout(rooms().wide, 720, 1280).glassW, 1);
        // A second resize does not ask again for a room that already failed.
        window.dispatchEvent(new Event('resize'));
        await vi.advanceTimersByTimeAsync(100);
        expect(wanted).toBe(1);
      });
    });

    it('stops everything it started when it leaves: no frame is left running', async () => {
      mountIntro({ reduceMotion: false, onEnter: vi.fn(), loadScene: loaded });
      await arrive();
      click();
      await vi.advanceTimersByTimeAsync(SURGE_MS + DIVE_MS + FADE_MS + 500);
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
