import {
  directionBetween,
  hashForPlace,
  initPanels,
  type Panels,
  type PanelsOptions,
  pathSegments,
  placeFromHash,
  titleForPlace,
} from './panels';

const PACKETS = ['lifeos', 'receipt-scanner', 'tepo'];

function panel(id: string, title: string, body: string, foot = ''): string {
  return `<dialog class="panel" data-panel="${id}">
    <div class="panel-in">
      <header class="panel-head">
        <p class="panel-tag"><span class="tag-n">CH</span><span data-crc></span></p>
        <h2 class="panel-title" data-decode data-en="${title}" data-it="${title}">${title}</h2>
        <button class="panel-close" type="button" data-close>[close]</button>
      </header>
      <div class="panel-body">${body}</div>
      <footer class="panel-foot">${foot}</footer>
    </div>
  </dialog>`;
}

function fixture(): string {
  const packets = `<div data-packets data-view="list">
    <div class="pk-list"><ol class="pk-items">${PACKETS.map(
      (slug, i) => `<li><button type="button" class="pk-item" data-pkt="${slug}"><span class="pk-n">0${i + 1}</span>${slug}</button></li>`,
    ).join('')}</ol></div>
    <div class="pk-view"><button type="button" data-pk-back>[all packets]</button>${PACKETS.map(
      (slug) => `<article data-packet="${slug}"><h3 class="pk-title">${slug.toUpperCase()}</h3></article>`,
    ).join('')}</div>
  </div>`;
  const lab = ['built', 'applied', 'credentials']
    .map((group) => `<section class="lab-group"><h3 class="lab-h" id="lab-${group}">${group}</h3></section>`)
    .join('');
  return `
    <a class="chip" href="#index" data-open-index>[index]</a>
    <button type="button" id="opener">preset</button>
    ${panel(
      'index',
      'Index',
      `<ol>${['identity', 'lab', 'archive']
        .map((id) => `<li><button type="button" data-open-channel="${id}">${id}</button></li>`)
        .join('')}</ol>`,
    )}
    ${panel('identity', 'Identity', '<p>who</p>', '<span></span><button type="button" data-go="projects">02 projects</button>')}
    ${panel('projects', 'Projects', packets)}
    ${panel('lab', 'Lab', lab)}
    ${panel('archive', 'Archive', '<p>docs</p>')}
    ${panel('contact', 'Contact', '<input name="name" />')}`;
}

interface Harness {
  panels: Panels;
  opened: Array<[string, string | undefined]>;
  closed: Array<[string, boolean]>;
  announced: string[];
}

function makePanels(overrides: Partial<PanelsOptions> = {}): Harness {
  document.documentElement.lang = 'en';
  document.body.innerHTML = fixture();
  window.history.replaceState(null, '', '/');
  const opened: Harness['opened'] = [];
  const closed: Harness['closed'] = [];
  const announced: string[] = [];
  const panels = initPanels({
    reduceMotion: false,
    onOpened: (id, packet) => opened.push([id, packet]),
    onClosed: (id, restored) => closed.push([id, restored]),
    go: () => {},
    openChannel: () => {},
    announce: (text) => announced.push(text),
    ...overrides,
  });
  return { panels, opened, closed, announced };
}

function dialog(id: string): HTMLDialogElement {
  return document.querySelector(`dialog[data-panel="${id}"]`) as HTMLDialogElement;
}

function tick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 20));
}

beforeEach(() => {
  HTMLElement.prototype.scrollTo = vi.fn();
  HTMLElement.prototype.scrollIntoView = vi.fn();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn() });
  delete (document as { startViewTransition?: unknown }).startViewTransition;
});

describe('placeFromHash', () => {
  it('reads the receiver, panels and packets', () => {
    expect(placeFromHash('')).toEqual({ panel: null });
    expect(placeFromHash('#')).toEqual({ panel: null });
    expect(placeFromHash('#lab')).toEqual({ panel: 'lab' });
    expect(placeFromHash('#projects/tepo')).toEqual({ panel: 'projects', packet: 'tepo' });
    expect(placeFromHash('#index')).toEqual({ panel: 'index' });
  });

  it('rejects hashes that name no place', () => {
    expect(placeFromHash('#room')).toBeNull();
    expect(placeFromHash('#nope')).toBeNull();
    expect(placeFromHash('#lab/extra')).toBeNull();
    expect(placeFromHash('#projects/')).toBeNull();
    expect(placeFromHash('#projects/a/b')).toBeNull();
  });

  it('round-trips through hashForPlace', () => {
    for (const place of [{ panel: null }, { panel: 'lab' }, { panel: 'projects', packet: 'tepo' }] as const) {
      expect(placeFromHash(hashForPlace(place))).toEqual(place);
    }
  });
});

describe('direction, path and title', () => {
  it('tells forward from backward along the band', () => {
    expect(directionBetween({ panel: 'identity' }, { panel: 'lab' })).toBe('forward');
    expect(directionBetween({ panel: 'lab' }, { panel: 'identity' })).toBe('backward');
    expect(directionBetween({ panel: null }, { panel: 'index' })).toBe('forward');
    expect(directionBetween({ panel: 'lab' }, { panel: null })).toBe('backward');
    expect(directionBetween({ panel: 'lab' }, { panel: 'lab' })).toBe('none');
    expect(
      directionBetween({ panel: 'projects', packet: 'lifeos' }, { panel: 'projects', packet: 'tepo' }, PACKETS),
    ).toBe('forward');
  });

  it('names the whole path in both languages', () => {
    expect(pathSegments({ panel: 'projects', packet: 'tepo' }, 'en', { name: 'TEPO', index: 2, total: 15 })).toEqual([
      'receiver',
      'CH 02 projects',
      'packet 03 of 15 — TEPO',
    ]);
    expect(pathSegments({ panel: 'lab' }, 'it', undefined, 'applied')).toEqual([
      'ricevitore',
      'CH 03 laboratorio',
      'applicato',
    ]);
    expect(pathSegments({ panel: null }, 'en')).toEqual(['receiver']);
  });

  it('titles the document per place', () => {
    expect(titleForPlace({ panel: 'projects', packet: 'tepo' }, 'en', 'TEPO')).toBe('TEPO — Projects — Mirco Negri');
    expect(titleForPlace({ panel: 'lab' }, 'it')).toBe('Laboratorio — Mirco Negri');
    expect(titleForPlace({ panel: null }, 'en')).toBe('Mirco Negri | Signal Room');
  });
});

describe('opening a panel', () => {
  it('pushes history, titles the document and shows the path', () => {
    const { panels, opened } = makePanels();
    const before = window.history.length;
    panels.open('lab', undefined, { opener: document.getElementById('opener') });

    expect(window.location.hash).toBe('#lab');
    expect(window.history.length).toBe(before + 1);
    expect(document.title).toBe('Lab — Mirco Negri');
    expect(dialog('lab').open).toBe(true);
    expect(opened).toEqual([['lab', undefined]]);

    const path = dialog('lab').querySelector('[data-place-path]');
    expect(path?.textContent).toContain('receiver');
    expect(path?.textContent).toContain('CH 03 lab');
    expect(path?.querySelectorAll('[aria-current]')).toHaveLength(1);

    const ticks = [...dialog('lab').querySelectorAll('.channel-progress li')].map(
      (tickEl) => (tickEl as HTMLElement).dataset.state,
    );
    expect(ticks).toEqual(['done', 'done', 'current', 'todo', 'todo']);
    expect(document.activeElement).toBe(dialog('lab').querySelector('.panel-title'));
  });

  it('announces the place once, inside the panel', () => {
    const { panels } = makePanels();
    panels.open('projects', 'tepo');
    const live = dialog('projects').querySelector('[aria-live]');
    expect(live?.textContent).toContain('CH 02 projects');
    expect(live?.textContent).toContain('packet 03 of 3');
  });

  it('restores focus to the opener and replaces the entry on manual close', () => {
    const { panels, closed, announced } = makePanels();
    const opener = document.getElementById('opener') as HTMLElement;
    panels.open('identity', undefined, { opener });
    const afterOpen = window.history.length;
    panels.close();

    expect(window.location.hash).toBe('');
    expect(window.history.length).toBe(afterOpen);
    expect(document.activeElement).toBe(opener);
    expect(closed).toEqual([['identity', true]]);
    expect(announced).toContain('Back at the receiver.');
    expect(document.title).toBe('Mirco Negri | Signal Room');
  });

  it('treats a dialog closing itself (Esc) the same way', () => {
    const { panels, closed } = makePanels();
    const opener = document.getElementById('opener') as HTMLElement;
    panels.open('archive', undefined, { opener });
    dialog('archive').removeAttribute('open');
    dialog('archive').dispatchEvent(new Event('close'));

    expect(panels.current()).toBeNull();
    expect(window.location.hash).toBe('');
    expect(document.activeElement).toBe(opener);
    expect(closed).toEqual([['archive', true]]);
  });
});

describe('packets and history', () => {
  it('pushes packet moves and walks them with Back and Forward', async () => {
    const { panels } = makePanels();
    panels.open('projects');
    document.querySelector<HTMLButtonElement>('[data-pkt="tepo"]')?.click();
    expect(window.location.hash).toBe('#projects/tepo');
    expect(document.title).toBe('TEPO — Projects — Mirco Negri');
    expect(document.querySelector('[data-packet="tepo"]')?.hasAttribute('hidden')).toBe(false);

    window.history.back();
    await tick();
    expect(panels.currentPlace()).toEqual({ panel: 'projects' });

    window.history.forward();
    await tick();
    expect(panels.currentPlace()).toEqual({ panel: 'projects', packet: 'tepo' });
  });

  it('restores a packet deep link without adding an entry', () => {
    const { panels } = makePanels();
    window.history.replaceState(null, '', '/#projects/tepo');
    const before = window.history.length;
    panels.syncFromHash();
    expect(panels.currentPlace()).toEqual({ panel: 'projects', packet: 'tepo' });
    expect(window.history.length).toBe(before);
    expect(dialog('projects').open).toBe(true);
  });

  it('falls back to the first packet for an unknown slug and corrects the address', () => {
    const { panels } = makePanels();
    window.history.replaceState(null, '', '/#projects/nope');
    panels.syncFromHash();
    expect(panels.currentPlace()).toEqual({ panel: 'projects', packet: 'lifeos' });
    expect(window.location.hash).toBe('#projects/lifeos');
  });

  it('leaves a hash that names no place alone at load', () => {
    const { panels } = makePanels();
    window.history.replaceState(null, '', '/#room');
    panels.syncFromHash();
    expect(panels.current()).toBeNull();
    expect(window.location.hash).toBe('#room');
  });
});

describe('index marker and lab scrollspy', () => {
  it('marks the tuned channel, then the last opened one', () => {
    let tuned: 'lab' | null = 'lab';
    const { panels } = makePanels({ tunedChannel: () => tuned });
    panels.open('index');
    const labItem = document.querySelector('[data-open-channel="lab"]');
    expect(labItem?.getAttribute('aria-current')).toBe('true');
    expect(labItem?.textContent).toContain('tuned');

    tuned = null;
    panels.noteChannel('archive');
    expect(document.querySelector('[data-open-channel="archive"]')?.textContent).toContain('last');
    expect(labItem?.hasAttribute('aria-current')).toBe(false);
  });

  it('names the lab group in view in the path', () => {
    const { panels } = makePanels();
    panels.open('lab');
    const body = dialog('lab').querySelector('.panel-body') as HTMLElement;
    Object.defineProperties(body, {
      clientHeight: { value: 600, configurable: true },
      scrollHeight: { value: 1800, configurable: true },
      scrollTop: { value: 1200, configurable: true },
    });
    body.dispatchEvent(new Event('scroll'));
    // At the very bottom the last group is the place.
    expect(dialog('lab').querySelector('[data-place-path]')?.textContent).toContain('credentials');
    expect(document.querySelectorAll('.lab-group')[2]?.getAttribute('data-current')).toBe('true');
  });
});

describe('transitions', () => {
  it('uses a directional view transition for panel swaps', () => {
    const start = vi.fn((options: { update: () => void; types?: string[] }) => {
      options.update();
      return { finished: Promise.resolve(), skipTransition: vi.fn() };
    });
    (document as { startViewTransition?: unknown }).startViewTransition = start;
    const { panels } = makePanels();
    panels.open('identity');
    expect(start).not.toHaveBeenCalled();
    panels.open('lab');
    expect(start).toHaveBeenCalledWith(expect.objectContaining({ types: ['forward'] }));
    expect(panels.current()).toBe('lab');
    panels.open('identity');
    expect(start).toHaveBeenLastCalledWith(expect.objectContaining({ types: ['backward'] }));
  });

  it('never starts a view transition with reduced motion', () => {
    const start = vi.fn();
    (document as { startViewTransition?: unknown }).startViewTransition = start;
    const { panels } = makePanels({ reduceMotion: true });
    panels.open('identity');
    panels.open('lab');
    expect(start).not.toHaveBeenCalled();
    expect(panels.current()).toBe('lab');
    // Orientation cues stay even when motion goes.
    expect(dialog('lab').querySelector('[data-place-path]')?.textContent).toContain('CH 03 lab');
  });
});

describe('swipe, keys and overscroll', () => {
  function pointer(type: string, x: number, y = 0): Event {
    const event = new Event(type, { bubbles: true });
    Object.assign(event, { pointerType: 'touch', clientX: x, clientY: y });
    return event;
  }

  it('swipes between channels and between packets', () => {
    const { panels } = makePanels();
    panels.open('lab');
    const head = dialog('lab').querySelector('.panel-head') as HTMLElement;
    head.dispatchEvent(pointer('pointerdown', 200));
    head.dispatchEvent(pointer('pointerup', 100));
    expect(panels.current()).toBe('archive');

    panels.open('projects', 'lifeos');
    const projectsHead = dialog('projects').querySelector('.panel-head') as HTMLElement;
    projectsHead.dispatchEvent(pointer('pointerdown', 200));
    projectsHead.dispatchEvent(pointer('pointerup', 100));
    expect(panels.currentPlace()).toEqual({ panel: 'projects', packet: 'receipt-scanner' });

    // A short drag is not a swipe.
    projectsHead.dispatchEvent(pointer('pointerdown', 200));
    projectsHead.dispatchEvent(pointer('pointerup', 180));
    expect(panels.currentPlace().packet).toBe('receipt-scanner');
  });

  it('moves with arrow keys inside a panel, but not while typing', () => {
    const { panels } = makePanels();
    panels.open('lab');
    dialog('lab').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(panels.current()).toBe('archive');

    panels.open('contact');
    const input = dialog('contact').querySelector('input') as HTMLElement;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(panels.current()).toBe('contact');
  });

  it('pulls elastically past the top edge and releases', () => {
    const { panels } = makePanels();
    panels.open('lab');
    const body = dialog('lab').querySelector('.panel-body') as HTMLElement;
    const inner = dialog('lab').querySelector('.panel-in') as HTMLElement;
    const touch = (type: string, y: number): Event => {
      const event = new Event(type, { bubbles: true });
      Object.assign(event, { changedTouches: [{ clientY: y }] });
      return event;
    };
    body.dispatchEvent(touch('touchstart', 100));
    body.dispatchEvent(touch('touchmove', 220));
    expect(inner.style.transform).toBe('translateY(24px)');
    body.dispatchEvent(touch('touchend', 220));
    expect(inner.style.transform).toBe('');
  });

  it('keeps overscroll still with reduced motion', () => {
    const { panels } = makePanels({ reduceMotion: true });
    panels.open('lab');
    const body = dialog('lab').querySelector('.panel-body') as HTMLElement;
    const inner = dialog('lab').querySelector('.panel-in') as HTMLElement;
    const touch = (type: string, y: number): Event => {
      const event = new Event(type, { bubbles: true });
      Object.assign(event, { changedTouches: [{ clientY: y }] });
      return event;
    };
    body.dispatchEvent(touch('touchstart', 100));
    body.dispatchEvent(touch('touchmove', 220));
    expect(inner.style.transform).toBe('');
  });
});

describe('language refresh', () => {
  it('repaints path and title in Italian', () => {
    const { panels } = makePanels();
    panels.open('projects', 'tepo');
    document.documentElement.lang = 'it';
    panels.refresh();
    expect(dialog('projects').querySelector('[data-place-path]')?.textContent).toContain('ricevitore');
    expect(dialog('projects').querySelector('[data-place-path]')?.textContent).toContain('CH 02 progetti');
    expect(document.title).toBe('TEPO — Progetti — Mirco Negri');
  });
});

describe('pages without panels', () => {
  it('leaves the document title alone', () => {
    document.body.innerHTML = '<h1>Privacy Policy</h1>';
    document.title = 'Privacy Policy | Mirco Negri';
    const panels = initPanels({
      reduceMotion: false,
      onOpened: () => {},
      onClosed: () => {},
      go: () => {},
      openChannel: () => {},
    });
    panels.refresh();
    panels.syncFromHash();
    expect(document.title).toBe('Privacy Policy | Mirco Negri');
    expect(panels.current()).toBeNull();
  });
});
