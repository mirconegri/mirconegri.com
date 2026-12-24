import { CHANNELS, CHANNEL_NAMES, type ChannelId, channelById, isChannelId } from './band';
import { decode } from './decode';
import { on, select, selectAll } from './dom';
import type { Lang } from './i18n';
import { checksum, signature } from './sig';

/**
 * The panels: one native <dialog> per signal, plus the index.
 * The content is ordinary markup that is always in the page; this module opens and closes it,
 * keeps the address, the document title and the "where am I" readout in sync, shows the checksum
 * of what is on screen and runs the title decode.
 *
 * History, deliberately: a move the visitor makes (preset, index, footer, packet, swipe, keys)
 * pushes an entry, so Back and Forward walk the visited places in order. Closing a panel by hand
 * (Esc, backdrop, [close]) replaces the current entry with the receiver, so the next Back goes to
 * the place before the panel instead of reopening it. Arriving on a deep link adds no entry.
 * A packet is part of the address: #projects/tepo. An unknown packet falls back to the first one
 * and the address is corrected in place.
 */

export type PanelId = ChannelId | 'index';

/** One place the visitor can be: the receiver, a panel, or one packet inside projects. */
export interface Place {
  panel: PanelId | null;
  packet?: string;
}

export type Direction = 'forward' | 'backward' | 'none';
export type HistoryMode = 'push' | 'replace' | 'none';

export interface MoveOptions {
  history?: HistoryMode;
  /** The control that asked for the move, so focus can go back to it on close. */
  opener?: HTMLElement | null;
  focus?: boolean;
  announce?: boolean;
}

export interface PanelsOptions {
  reduceMotion: boolean;
  /** A panel finished opening. */
  onOpened: (id: PanelId, packet?: string) => void;
  /** The last panel closed. `focusRestored` says focus already went back to the opener. */
  onClosed: (id: PanelId, focusRestored: boolean) => void;
  /** A button inside a panel asked to go to another signal ("projects" or "projects:lifeos"). */
  go: (target: string, opener?: HTMLElement | null) => void;
  /** The index asked to open a signal. */
  openChannel: (id: ChannelId, opener?: HTMLElement | null) => void;
  /** Announces a place on the receiver's live region (used when a panel closes). */
  announce?: (text: string) => void;
  /** The channel the dial is tuned to right now, for the index marker. */
  tunedChannel?: () => ChannelId | null;
}

export interface Panels {
  open: (id: PanelId, sub?: string, options?: MoveOptions) => void;
  close: (options?: MoveOptions) => void;
  current: () => PanelId | null;
  currentPlace: () => Place;
  /** Remembers a channel as the last one tuned, for the index marker. */
  noteChannel: (id: ChannelId | null) => void;
  /** The language changed: update what is derived from the text. */
  refresh: () => void;
  /** Opens the place named by the address, or closes the open panel when there is none. */
  syncFromHash: () => void;
}

const COPY = {
  en: {
    receiver: 'receiver',
    index: 'index',
    breadcrumb: 'Where you are',
    packet: (n: number, total: number) => `packet ${String(n).padStart(2, '0')} of ${total}`,
    tuned: 'tuned',
    last: 'last',
    swipe: '[swipe sideways to move]',
    atReceiver: 'Back at the receiver.',
    place: (path: string) => `You are at ${path}.`,
    labGroups: { built: 'built', applied: 'applied', credentials: 'credentials' } as Record<string, string>,
  },
  it: {
    receiver: 'ricevitore',
    index: 'indice',
    breadcrumb: 'Dove ti trovi',
    packet: (n: number, total: number) => `pacchetto ${String(n).padStart(2, '0')} di ${total}`,
    tuned: 'sintonizzato',
    last: 'ultimo',
    swipe: '[scorri di lato per muoverti]',
    atReceiver: 'Di nuovo al ricevitore.',
    place: (path: string) => `Sei in ${path}.`,
    labGroups: { built: 'costruito', applied: 'applicato', credentials: 'titoli e corsi' } as Record<string, string>,
  },
} as const;

const PANEL_NAMES: Record<PanelId, Record<Lang, string>> = {
  index: { en: 'Index', it: 'Indice' },
  identity: { en: 'Identity', it: 'Identità' },
  projects: { en: 'Projects', it: 'Progetti' },
  lab: { en: 'Lab', it: 'Laboratorio' },
  archive: { en: 'Archive', it: 'Archivio' },
  contact: { en: 'Contact', it: 'Contatti' },
};

export function isPanelId(value: string): value is PanelId {
  return value === 'index' || isChannelId(value);
}

/**
 * The place an address names. An empty hash is the receiver; a hash that names no place
 * (#room, a typo) is null, so the caller can leave it alone.
 */
export function placeFromHash(hash: string): Place | null {
  const raw = hash.replace(/^#/, '');
  if (raw === '') return { panel: null };
  const [id, packet, ...rest] = raw.split('/');
  if (!id || rest.length > 0 || !isPanelId(id)) return null;
  if (packet === undefined) return { panel: id };
  // Only projects has a sub-place; anything else is not a place we know.
  if (id !== 'projects' || packet === '') return null;
  return { panel: id, packet };
}

export function panelFromHash(hash: string): PanelId | null {
  return placeFromHash(hash)?.panel ?? null;
}

export function hashForPlace(place: Place): string {
  if (!place.panel) return '';
  return place.packet ? `#${place.panel}/${place.packet}` : `#${place.panel}`;
}

function samePlace(a: Place, b: Place): boolean {
  return a.panel === b.panel && a.packet === b.packet;
}

/** Where a place sits along the band, so a move can tell forward from backward. */
function rank(place: Place, packetOrder: readonly string[]): number {
  if (!place.panel) return 0;
  if (place.panel === 'index') return 0.5;
  const channel = channelById(place.panel);
  const base = channel ? channel.n : 0;
  if (place.packet) {
    const at = packetOrder.indexOf(place.packet);
    if (at >= 0) return base + (at + 1) / (packetOrder.length + 1);
  }
  return base;
}

export function directionBetween(from: Place, to: Place, packetOrder: readonly string[] = []): Direction {
  const delta = rank(to, packetOrder) - rank(from, packetOrder);
  if (delta > 0) return 'forward';
  if (delta < 0) return 'backward';
  return 'none';
}

/** The segments of the path readout, e.g. ["receiver", "CH 02 projects", "packet 03 of 15 — TEPO"]. */
export function pathSegments(
  place: Place,
  lang: Lang,
  packet?: { name: string; index: number; total: number },
  labGroup?: string,
): string[] {
  const t = COPY[lang];
  const segments: string[] = [t.receiver];
  if (!place.panel) return segments;
  if (place.panel === 'index') {
    segments.push(t.index);
    return segments;
  }
  const channel = channelById(place.panel);
  const name = CHANNEL_NAMES[place.panel][lang];
  segments.push(`CH ${String(channel?.n ?? 0).padStart(2, '0')} ${name}`);
  if (place.panel === 'projects' && packet) {
    segments.push(`${t.packet(packet.index + 1, packet.total)} — ${packet.name}`);
  }
  if (place.panel === 'lab' && labGroup) {
    segments.push(t.labGroups[labGroup] ?? labGroup);
  }
  return segments;
}

export function titleForPlace(place: Place, lang: Lang, packetName?: string): string {
  if (!place.panel) return lang === 'it' ? 'Mirco Negri | Sala dei segnali' : 'Mirco Negri | Signal Room';
  const panel = PANEL_NAMES[place.panel][lang];
  return packetName ? `${packetName} — ${panel} — Mirco Negri` : `${panel} — Mirco Negri`;
}

function currentLang(): Lang {
  return document.documentElement.lang === 'it' ? 'it' : 'en';
}

/** The text of a panel, normalised, so the same words always give the same checksum. */
export function panelText(dialog: HTMLElement): string {
  const body = select<HTMLElement>('.panel-body', dialog);
  return (body?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function showChecksum(dialog: HTMLElement): void {
  const tag = select<HTMLElement>('[data-crc]', dialog);
  if (tag) tag.textContent = `crc ${checksum(panelText(dialog))}`;
}

interface PacketInfo {
  slug: string;
  name: string;
  index: number;
  total: number;
}

export function initPanels(options: PanelsOptions): Panels {
  const dialogs = new Map<PanelId, HTMLDialogElement>();
  for (const dialog of selectAll<HTMLDialogElement>('dialog[data-panel]')) {
    const id = dialog.dataset.panel ?? '';
    if (isPanelId(id)) dialogs.set(id, dialog);
  }

  /* ---------------------------------------------------------- packets */

  // The document pages load the same bundle for the language switch; with no
  // panels on the page there is nothing to orient, and the title is theirs.
  if (dialogs.size === 0) {
    return {
      open: () => {},
      close: () => {},
      current: () => null,
      currentPlace: () => ({ panel: null }),
      noteChannel: () => {},
      refresh: () => {},
      syncFromHash: () => {},
    };
  }

  const packetsRoot = select<HTMLElement>('[data-packets]');
  const packetItems = packetsRoot ? selectAll<HTMLButtonElement>('[data-pkt]', packetsRoot) : [];
  const packetBlocks = packetsRoot ? selectAll<HTMLElement>('[data-packet]', packetsRoot) : [];
  const packetOrder = packetBlocks.map((block) => block.dataset.packet ?? '').filter(Boolean);

  for (const pre of selectAll<HTMLElement>('[data-sig]')) {
    pre.textContent = signature(pre.dataset.sig ?? '', 17, 7).join('\n');
  }

  // The marker that travels down the packet list instead of jumping.
  const packetList = packetsRoot ? select<HTMLElement>('.pk-items', packetsRoot) : null;
  const packetMarker = document.createElement('i');
  packetMarker.className = 'pk-marker';
  packetMarker.setAttribute('aria-hidden', 'true');
  packetList?.append(packetMarker);

  function packetInfo(slug: string | undefined): PacketInfo | undefined {
    if (!slug) return undefined;
    const index = packetOrder.indexOf(slug);
    if (index < 0) return undefined;
    const block = packetBlocks[index];
    const name = block ? (select<HTMLElement>('.pk-title', block)?.textContent?.trim() ?? slug) : slug;
    return { slug, name, index, total: packetOrder.length };
  }

  function showPacket(slug: string | undefined): void {
    const wanted = packetInfo(slug)?.slug ?? packetOrder[0] ?? '';
    for (const block of packetBlocks) block.hidden = block.dataset.packet !== wanted;
    for (const item of packetItems) {
      if (item.dataset.pkt === wanted) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }
    movePacketMarker(wanted);
  }

  function movePacketMarker(slug: string): void {
    const item = packetItems.find((candidate) => candidate.dataset.pkt === slug);
    if (!item || !packetList) return;
    packetMarker.style.transform = `translateY(${item.offsetTop}px)`;
    packetMarker.style.height = `${item.offsetHeight}px`;
  }

  /* ------------------------------------------------- orientation chrome */

  interface Chrome {
    path: HTMLElement;
    ticks: HTMLElement[];
    progress: HTMLElement;
    announce: HTMLElement;
    hint: HTMLElement;
  }
  const chrome = new Map<PanelId, Chrome>();

  for (const [id, dialog] of dialogs) {
    const head = select<HTMLElement>('.panel-head', dialog);
    if (!head) continue;

    const path = document.createElement('nav');
    path.className = 'place-path';
    path.dataset.placePath = '';
    head.append(path);

    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    progress.append(document.createElement('i'));
    head.append(progress);

    const ticks: HTMLElement[] = [];
    if (id !== 'index') {
      const row = document.createElement('ol');
      row.className = 'channel-progress';
      row.setAttribute('aria-hidden', 'true');
      for (const channel of CHANNELS) {
        const tick = document.createElement('li');
        tick.dataset.channel = channel.id;
        const label = document.createElement('span');
        label.textContent = String(channel.n).padStart(2, '0');
        tick.append(label);
        row.append(tick);
        ticks.push(tick);
      }
      head.append(row);
    }

    const announce = document.createElement('p');
    announce.className = 'sr-only';
    announce.setAttribute('role', 'status');
    announce.setAttribute('aria-live', 'polite');
    dialog.append(announce);

    const hint = document.createElement('p');
    hint.className = 'swipe-hint';
    hint.hidden = true;
    const foot = select<HTMLElement>('.panel-foot', dialog);
    if (foot) foot.insertBefore(hint, foot.lastElementChild);
    else head.append(hint);

    chrome.set(id, { path, ticks, progress, announce, hint });
  }

  // The index says which channel was tuned or opened last.
  const indexMarks = new Map<ChannelId, HTMLElement>();
  for (const item of selectAll<HTMLElement>('[data-open-channel]')) {
    const id = item.dataset.openChannel;
    if (!id || !isChannelId(id)) continue;
    const mark = document.createElement('span');
    mark.className = 'idx-mark';
    item.append(mark);
    indexMarks.set(id, mark);
  }

  // [index] and [close] reveal their full label on hover or focus, over the layout, not in it.
  const expandables: Array<[HTMLElement | null, Record<Lang, string>]> = [
    [select<HTMLElement>('[data-open-index]'), { en: 'all channels', it: 'tutti i canali' }],
    ...[...dialogs.values()].map(
      (dialog) =>
        [select<HTMLElement>('[data-close]', dialog), { en: 'back to the receiver', it: 'torna al ricevitore' }] as [
          HTMLElement | null,
          Record<Lang, string>,
        ],
    ),
  ];
  const expandLabels: Array<{ el: HTMLElement; text: Record<Lang, string> }> = [];
  for (const [control, text] of expandables) {
    if (!control) continue;
    control.classList.add('expandable');
    const label = document.createElement('span');
    label.className = 'expand-label';
    label.setAttribute('aria-hidden', 'true');
    control.append(label);
    expandLabels.push({ el: label, text });
  }

  /* ------------------------------------------------------------- state */

  let target: Place = { panel: null };
  let lastChannel: ChannelId | null = null;
  let labGroup = 'built';
  let opener: HTMLElement | null = null;
  let stopDecode: (() => void) | null = null;
  let activeTransition: { skipTransition?: () => void } | null = null;
  /**
   * Panels the code itself is closing. A dialog reports `close` in a later task, so the handler
   * has to recognise its own panel then; a flag cleared right after `close()` would be too early,
   * and the swapped-out panel would wipe the address of the one that replaced it.
   */
  const closedByCode = new Set<PanelId>();

  function segmentsFor(current: Place): string[] {
    return pathSegments(current, currentLang(), packetInfo(current.packet), labGroup);
  }

  function paintOrientation(): void {
    const lang = currentLang();
    const t = COPY[lang];
    for (const [id, ui] of chrome) {
      const here: Place = id === target.panel ? target : { panel: id, packet: id === 'projects' ? target.packet : undefined };
      ui.path.setAttribute('aria-label', t.breadcrumb);
      const list = document.createElement('ol');
      const segments = segmentsFor(here);
      segments.forEach((segment, index) => {
        const item = document.createElement('li');
        item.textContent = segment;
        if (index === segments.length - 1) item.setAttribute('aria-current', 'page');
        list.append(item);
      });
      ui.path.replaceChildren(list);

      const currentN = id === 'index' ? 0 : (channelById(id)?.n ?? 0);
      for (const tick of ui.ticks) {
        const n = channelById(tick.dataset.channel ?? '')?.n ?? 0;
        tick.dataset.state = n < currentN ? 'done' : n === currentN ? 'current' : 'todo';
      }
      ui.hint.textContent = t.swipe;
    }
    for (const label of expandLabels) label.el.textContent = label.text[lang];

    const tuned = options.tunedChannel?.() ?? null;
    const marked = tuned ?? lastChannel;
    for (const [id, mark] of indexMarks) {
      const item = mark.parentElement;
      if (id === marked) {
        mark.textContent = tuned === id ? t.tuned : t.last;
        item?.setAttribute('aria-current', 'true');
      } else {
        mark.textContent = '';
        item?.removeAttribute('aria-current');
      }
    }
    document.title = titleForPlace(target, lang, packetInfo(target.packet)?.name);
  }

  function announcePlace(): void {
    const lang = currentLang();
    if (!target.panel) {
      options.announce?.(COPY[lang].atReceiver);
      return;
    }
    const ui = chrome.get(target.panel);
    if (ui) ui.announce.textContent = COPY[lang].place(segmentsFor(target).join(' / '));
  }

  /* ----------------------------------------------------------- history */

  function writeHistory(next: Place, mode: HistoryMode): void {
    if (mode === 'none') return;
    const base = `${location.pathname}${location.search}`;
    const url = `${base}${hashForPlace(next)}`;
    try {
      if (mode === 'push') history.pushState({ mnPlace: hashForPlace(next) }, '', url);
      else history.replaceState({ mnPlace: hashForPlace(next) }, '', url);
    } catch {
      // Some sandboxes refuse history changes. The panel still works.
    }
  }

  /* -------------------------------------------------------- transitions */

  type ViewTransitionDocument = Document & {
    startViewTransition?: (options: { update: () => void; types?: string[] } | (() => void)) => {
      finished: Promise<void>;
      skipTransition?: () => void;
    };
  };

  function runTransition(direction: Direction, swapPanels: boolean, apply: () => void): void {
    const doc = document as ViewTransitionDocument;
    // A view transition earns its keep when one panel replaces another, or a packet
    // replaces the last. Opening from the receiver and closing back use the dialog's
    // own entry and exit, so each move has exactly one mechanism.
    if (options.reduceMotion || !swapPanels || typeof doc.startViewTransition !== 'function') {
      apply();
      return;
    }
    activeTransition?.skipTransition?.();
    let applied = false;
    const update = () => {
      if (applied) return;
      applied = true;
      apply();
    };
    try {
      const transition = doc.startViewTransition({ update, types: direction === 'none' ? [] : [direction] });
      activeTransition = transition;
      void transition.finished.catch(() => undefined).finally(() => {
        if (activeTransition === transition) activeTransition = null;
      });
    } catch {
      // Older engines take only a callback; if that fails too, just move.
      try {
        const transition = doc.startViewTransition(update);
        activeTransition = transition;
        void transition.finished.catch(() => undefined).finally(() => {
          if (activeTransition === transition) activeTransition = null;
        });
      } catch {
        update();
      }
    }
  }

  function nameShared(from: Place, to: Place): void {
    for (const el of selectAll<HTMLElement>('[data-vt-name]')) {
      el.style.removeProperty('view-transition-name');
      delete el.dataset.vtName;
    }
    const tag = (panel: PanelId | null, selector: string, name: string) => {
      if (!panel) return;
      const dialog = dialogs.get(panel);
      const el = dialog ? select<HTMLElement>(selector, dialog) : null;
      if (el) {
        el.style.setProperty('view-transition-name', name);
        el.dataset.vtName = name;
      }
    };
    if (from.panel && to.panel && from.panel !== to.panel) {
      tag(from.panel, '.panel-in', 'panel');
      tag(from.panel, '.panel-title', 'panel-title');
    }
    if (from.panel === 'projects' && to.panel === 'projects' && from.packet !== to.packet) {
      const block = packetBlocks.find((candidate) => candidate.dataset.packet === from.packet);
      const title = block ? select<HTMLElement>('.pk-title', block) : null;
      if (title) {
        title.style.setProperty('view-transition-name', 'packet-title');
        title.dataset.vtName = 'packet-title';
      }
    }
  }

  function renameShared(from: Place, to: Place): void {
    // Inside the update callback the names move to the incoming elements.
    for (const el of selectAll<HTMLElement>('[data-vt-name]')) {
      el.style.removeProperty('view-transition-name');
      delete el.dataset.vtName;
    }
    if (!to.panel) return;
    const dialog = dialogs.get(to.panel);
    if (!dialog) return;
    const inner = from.panel !== to.panel ? select<HTMLElement>('.panel-in', dialog) : null;
    if (inner) {
      inner.style.setProperty('view-transition-name', 'panel');
      inner.dataset.vtName = 'panel';
    }
    const title = from.panel !== to.panel ? select<HTMLElement>('.panel-title', dialog) : null;
    if (title) {
      title.style.setProperty('view-transition-name', 'panel-title');
      title.dataset.vtName = 'panel-title';
    }
    if (to.panel === 'projects' && to.packet) {
      const block = packetBlocks.find((candidate) => candidate.dataset.packet === to.packet);
      const packetTitle = block ? select<HTMLElement>('.pk-title', block) : null;
      if (packetTitle) {
        packetTitle.style.setProperty('view-transition-name', 'packet-title');
        packetTitle.dataset.vtName = 'packet-title';
      }
    }
  }

  /* -------------------------------------------------------------- move */

  function decodeTitle(dialog: HTMLElement): void {
    stopDecode?.();
    stopDecode = null;
    const title = select<HTMLElement>('[data-decode]', dialog);
    if (!title) return;
    const text = title.getAttribute(`data-${currentLang()}`) ?? title.textContent ?? '';
    stopDecode = decode(title, text, { reduceMotion: options.reduceMotion });
  }

  function showDialog(dialog: HTMLDialogElement): void {
    if (dialog.open) return;
    try {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } catch {
      dialog.setAttribute('open', '');
    }
  }

  function hideDialog(id: PanelId): void {
    const dialog = dialogs.get(id);
    if (!dialog?.open) return;
    if (typeof dialog.close !== 'function') {
      dialog.removeAttribute('open');
      return;
    }
    closedByCode.add(id);
    try {
      dialog.close();
    } catch {
      closedByCode.delete(id);
      dialog.removeAttribute('open');
    }
  }

  function rememberOpener(candidate: HTMLElement | null | undefined): void {
    if (!candidate) return;
    const host = candidate.closest('dialog[data-panel]');
    if (!host) {
      opener = candidate;
    } else if ((host as HTMLElement).dataset.panel === 'index') {
      // The index item is about to be covered; the [index] chip is where focus belongs.
      opener = select<HTMLElement>('[data-open-index]') ?? opener;
    }
    // A footer or packet button inside a channel keeps the opener that started the visit.
  }

  function swipeHintSeen(): boolean {
    try {
      return localStorage.getItem('mn:swipe-hint') === 'seen';
    } catch {
      return true;
    }
  }

  function markSwipeHintSeen(): void {
    try {
      localStorage.setItem('mn:swipe-hint', 'seen');
    } catch {
      // Private mode: the hint simply shows again next visit.
    }
    for (const ui of chrome.values()) ui.hint.hidden = true;
  }

  function navigate(next: Place, move: MoveOptions = {}): void {
    // An unknown packet falls back to the first one, address corrected in place.
    let corrected = false;
    if (next.panel === 'projects' && next.packet && !packetInfo(next.packet)) {
      next = { panel: 'projects', packet: packetOrder[0] };
      corrected = true;
    }
    if (samePlace(next, target) && !corrected) {
      if (next.panel === 'projects' && packetsRoot) packetsRoot.dataset.view = next.packet ? 'detail' : 'list';
      return;
    }

    const from = target;
    const direction = directionBetween(from, next, packetOrder);
    target = next;
    if (next.panel && next.panel !== 'index') lastChannel = next.panel;
    rememberOpener(move.opener);
    document.documentElement.dataset.navDirection = direction;

    const mode = move.history ?? 'push';
    writeHistory(next, corrected && mode === 'none' ? 'replace' : mode);

    const swapPanels =
      (from.panel !== null && next.panel !== null && from.panel !== next.panel) ||
      (from.panel === 'projects' && next.panel === 'projects' && from.packet !== next.packet);
    if (swapPanels) nameShared(from, next);

    const apply = () => {
      if (swapPanels) renameShared(from, next);

      if (from.panel && from.panel !== next.panel) {
        stopDecode?.();
        stopDecode = null;
        hideDialog(from.panel);
      }

      if (!next.panel) {
        paintOrientation();
        if (move.announce !== false) announcePlace();
        const restored = Boolean(opener?.isConnected && !opener.closest('dialog'));
        if (move.focus !== false) {
          if (restored) opener?.focus({ preventScroll: true });
        }
        if (from.panel) options.onClosed(from.panel, restored && move.focus !== false);
        return;
      }

      const dialog = dialogs.get(next.panel);
      if (!dialog) return;
      dialog.dataset.direction = direction;
      const wasOpen = dialog.open;
      showDialog(dialog);

      if (next.panel === 'projects') {
        showPacket(next.packet);
        if (packetsRoot) packetsRoot.dataset.view = next.packet ? 'detail' : 'list';
      }
      if (!wasOpen || from.panel !== next.panel) {
        const body = select<HTMLElement>('.panel-body', dialog);
        try {
          body?.scrollTo?.({ top: 0 });
        } catch {
          if (body) body.scrollTop = 0;
        }
        showChecksum(dialog);
        decodeTitle(dialog);
        if (move.focus !== false) {
          // Focus lands on the title: the place is read first, Tab reaches [close] next.
          const title = select<HTMLElement>('.panel-title', dialog);
          if (title) {
            title.tabIndex = -1;
            title.focus({ preventScroll: true });
          }
        }
        const ui = chrome.get(next.panel);
        if (ui && next.panel !== 'index' && !swipeHintSeen() && window.matchMedia?.('(pointer: coarse)')?.matches) {
          ui.hint.hidden = false;
        }
      }
      paintOrientation();
      updateScrollChrome(next.panel);
      if (move.announce !== false) announcePlace();
      options.onOpened(next.panel, next.packet);
    };

    runTransition(direction, swapPanels, apply);
  }

  function open(id: PanelId, sub?: string, move: MoveOptions = {}): void {
    navigate({ panel: id, packet: id === 'projects' ? sub : undefined }, move);
  }

  function close(move: MoveOptions = {}): void {
    if (!target.panel) return;
    // By hand means replace: Back then goes to the place before the panel.
    navigate({ panel: null }, { history: 'replace', ...move });
  }

  /* ------------------------------------------- scroll chrome and spy */

  const scrollTimelineSupported = (): boolean => {
    try {
      return typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()');
    } catch {
      return false;
    }
  };

  function updateScrollChrome(id: PanelId): void {
    const dialog = dialogs.get(id);
    const ui = chrome.get(id);
    if (!dialog || !ui) return;
    const body = select<HTMLElement>('.panel-body', dialog);
    if (!body) return;
    const max = body.scrollHeight - body.clientHeight;
    dialog.dataset.scrollUp = String(body.scrollTop > 4);
    dialog.dataset.scrollDown = String(max > 4 && body.scrollTop < max - 4);
    if (!scrollTimelineSupported()) {
      const bar = ui.progress.firstElementChild as HTMLElement | null;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, body.scrollTop / max) : 0})`;
    }
    if (id === 'projects' && target.packet) movePacketMarker(target.packet);
  }

  for (const [id, dialog] of dialogs) {
    const body = select<HTMLElement>('.panel-body', dialog);
    if (body) on(body, 'scroll', () => updateScrollChrome(id), { passive: true });
  }
  on(window, 'resize', () => {
    if (target.panel) updateScrollChrome(target.panel);
  });

  // The lab names the group in view, in the path readout, without touching focus or address.
  const labDialog = dialogs.get('lab');
  const labBody = labDialog ? select<HTMLElement>('.panel-body', labDialog) : null;
  const labGroups = labDialog ? selectAll<HTMLElement>('.lab-group', labDialog) : [];
  function setLabGroup(id: string): void {
    if (id === labGroup) return;
    labGroup = id;
    for (const group of labGroups) {
      const heading = select<HTMLElement>('.lab-h', group);
      if (heading?.id === `lab-${id}`) group.dataset.current = 'true';
      else delete group.dataset.current;
    }
    if (target.panel === 'lab') paintOrientation();
  }
  if (labGroups[0]) labGroups[0].dataset.current = 'true';
  // One authority for "which group": the last heading past 40% of the scroller,
  // or the last group at the very bottom, where its heading can go no further.
  // The observer only wakes the computation; it never decides on its own, so a
  // group still crossing the band cannot override the bottom rule.
  function computeLabGroup(): void {
    if (!labBody?.clientHeight) return;
    const bodyTop = labBody.getBoundingClientRect().top;
    let currentGroup = 'built';
    for (const group of labGroups) {
      const heading = select<HTMLElement>('.lab-h', group);
      if (!heading) continue;
      if (group.getBoundingClientRect().top - bodyTop <= labBody.clientHeight * 0.4) {
        currentGroup = heading.id.slice(4);
      }
    }
    if (labBody.scrollTop + labBody.clientHeight >= labBody.scrollHeight - 4) {
      const last = labGroups[labGroups.length - 1];
      const heading = last ? select<HTMLElement>('.lab-h', last) : null;
      if (heading) currentGroup = heading.id.slice(4);
    }
    setLabGroup(currentGroup);
  }
  if (labBody) on(labBody, 'scroll', computeLabGroup, { passive: true });
  if (labBody && typeof IntersectionObserver === 'function') {
    const spy = new IntersectionObserver(computeLabGroup, { root: labBody, rootMargin: '-30% 0px -55% 0px' });
    for (const group of labGroups) spy.observe(group);
  }

  /* ---------------------------------------------- swipe and overscroll */

  function neighbour(dir: 1 | -1): Place | null {
    if (!target.panel || target.panel === 'index') return null;
    if (target.panel === 'projects' && target.packet) {
      const at = packetOrder.indexOf(target.packet) + dir;
      const slug = packetOrder[at];
      return slug ? { panel: 'projects', packet: slug } : null;
    }
    const n = (channelById(target.panel)?.n ?? 0) + dir;
    const channel = CHANNELS.find((candidate) => candidate.n === n);
    return channel ? { panel: channel.id, packet: channel.id === 'projects' ? packetOrder[0] : undefined } : null;
  }

  for (const [id, dialog] of dialogs) {
    let swipe: { x: number; y: number; at: number } | null = null;
    const headFoot = selectAll<HTMLElement>('.panel-head, .panel-foot', dialog);
    for (const zone of headFoot) {
      on(zone, 'pointerdown', (event) => {
        const e = event as PointerEvent;
        if (e.pointerType === 'mouse') return;
        swipe = { x: e.clientX, y: e.clientY, at: performance.now() };
      });
      on(zone, 'pointerup', (event) => {
        const e = event as PointerEvent;
        const start = swipe;
        swipe = null;
        if (!start || e.pointerType === 'mouse' || target.panel !== id) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.5 || performance.now() - start.at > 600) return;
        const next = neighbour(dx < 0 ? 1 : -1);
        if (!next) return;
        markSwipeHintSeen();
        navigate(next, { opener: zone });
      });
      on(zone, 'pointercancel', () => {
        swipe = null;
      });
    }

    // Elastic overscroll: a bounded pull past either end of the scroller, released cleanly.
    const body = select<HTMLElement>('.panel-body', dialog);
    const inner = select<HTMLElement>('.panel-in', dialog);
    if (body && inner && !options.reduceMotion) {
      let pull: { y: number; edge: 'top' | 'bottom' } | null = null;
      const pullStart = (clientY: number) => {
        const max = body.scrollHeight - body.clientHeight;
        if (body.scrollTop <= 0) pull = { y: clientY, edge: 'top' };
        else if (max > 0 && body.scrollTop >= max - 1) pull = { y: clientY, edge: 'bottom' };
        else pull = null;
      };
      const pullMove = (clientY: number) => {
        if (!pull) return;
        const dy = clientY - pull.y;
        const outward = pull.edge === 'top' ? dy : -dy;
        if (outward <= 0) {
          inner.style.transform = '';
          return;
        }
        const offset = Math.sign(dy) * Math.min(24, outward * 0.35);
        inner.style.transition = 'none';
        inner.style.transform = `translateY(${offset}px)`;
      };
      on(body, 'touchstart', (event) => pullStart((event as TouchEvent).changedTouches[0]?.clientY ?? 0), {
        passive: true,
      });
      on(body, 'touchmove', (event) => pullMove((event as TouchEvent).changedTouches[0]?.clientY ?? 0), {
        passive: true,
      });
      on(body, 'pointerdown', (event) => {
        const e = event as PointerEvent;
        if (e.pointerType === 'pen') pullStart(e.clientY);
      });
      on(body, 'pointermove', (event) => {
        const e = event as PointerEvent;
        if (e.pointerType === 'pen') pullMove(e.clientY);
      });
      const release = () => {
        if (!pull) return;
        pull = null;
        inner.style.transition = 'transform 180ms ease-out';
        inner.style.transform = '';
        window.setTimeout(() => {
          inner.style.transition = '';
        }, 200);
      };
      on(body, 'touchend', release);
      on(body, 'touchcancel', release);
      // A touch gesture also fires pointercancel when the scroller takes over;
      // only the pen's own end releases a pen pull.
      on(body, 'pointerup', (event) => {
        if ((event as PointerEvent).pointerType === 'pen') release();
      });
      on(body, 'pointercancel', (event) => {
        if ((event as PointerEvent).pointerType === 'pen') release();
      });
    }

    // Arrow keys move along the band from inside a panel, like the footer buttons do.
    on(dialog, 'keydown', (event) => {
      const e = event as KeyboardEvent;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const node = e.target instanceof HTMLElement ? e.target : null;
      if (node && (node.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName))) return;
      if (target.panel !== id) return;
      const next = neighbour(e.key === 'ArrowRight' ? 1 : -1);
      if (!next) return;
      e.preventDefault();
      navigate(next, { opener: node });
    });
  }

  /* ------------------------------------------------------------ events */

  for (const item of packetItems) {
    on(item, 'click', () => {
      const slug = item.dataset.pkt;
      if (!slug) return;
      navigate({ panel: 'projects', packet: slug }, { opener: item, focus: false });
      select<HTMLElement>('.pk-view', packetsRoot ?? document)?.scrollIntoView?.({
        block: 'start',
        behavior: options.reduceMotion ? 'auto' : 'smooth',
      });
    });
  }
  const packetBack = packetsRoot ? select<HTMLElement>('[data-pk-back]', packetsRoot) : null;
  if (packetBack) {
    on(packetBack, 'click', () => navigate({ panel: 'projects' }, { opener: packetBack, focus: false }));
  }

  for (const [id, dialog] of dialogs) {
    // Escape, the close button and a click on the backdrop all end up here.
    on(dialog, 'close', () => {
      if (closedByCode.delete(id)) return;
      if (target.panel !== id) return;
      // The dialog closed itself: the place is now the receiver, entry replaced.
      target = { panel: null };
      stopDecode?.();
      stopDecode = null;
      writeHistory(target, 'replace');
      paintOrientation();
      announcePlace();
      const restored = Boolean(opener?.isConnected && !opener.closest('dialog'));
      if (restored) opener?.focus({ preventScroll: true });
      options.onClosed(id, restored);
    });

    on(dialog, 'click', (event) => {
      const node = event.target;
      // Backdrop clicks close declaratively through closedby="any" where the
      // browser supports it. This branch keeps the same behaviour for clicks
      // on the dialog padding and for browsers without closedby.
      if (node === dialog) {
        close();
        return;
      }
      if (!(node instanceof Element)) return;
      const goButton = node.closest<HTMLElement>('[data-go]');
      if (goButton?.dataset.go) {
        options.go(goButton.dataset.go, goButton);
        return;
      }
      const channelButton = node.closest<HTMLElement>('[data-open-channel]');
      const channel = channelButton?.dataset.openChannel;
      if (channel && isChannelId(channel)) {
        options.openChannel(channel, channelButton);
        return;
      }
      if (node.closest('[data-close]')) close();
    });
  }

  function syncFromHash(): void {
    const wanted = placeFromHash(location.hash);
    if (!wanted) {
      // A hash that names no place (#room) only closes a panel a move left open.
      if (target.panel) navigate({ panel: null }, { history: 'none' });
      return;
    }
    if (!samePlace(wanted, target)) navigate(wanted, { history: 'none' });
  }
  on(window, 'hashchange', syncFromHash);
  on(window, 'popstate', syncFromHash);

  showPacket(packetOrder[0]);
  paintOrientation();

  return {
    open,
    close,
    current: () => target.panel,
    currentPlace: () => ({ ...target }),
    noteChannel: (id) => {
      if (id) lastChannel = id;
      paintOrientation();
    },
    refresh: () => {
      paintOrientation();
      if (!target.panel) return;
      const dialog = dialogs.get(target.panel);
      if (!dialog) return;
      showChecksum(dialog);
      decodeTitle(dialog);
    },
    syncFromHash,
  };
}
