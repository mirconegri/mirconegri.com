import { type ChannelId, isChannelId } from './band';
import { decode } from './decode';
import { on, select, selectAll } from './dom';
import type { Lang } from './i18n';
import { checksum, signature } from './sig';

/**
 * The panels: one native <dialog> per signal, plus the index.
 * The content is ordinary markup that is always in the page; this module only opens and closes it,
 * keeps the address in sync (#projects), shows the checksum of what is on screen and runs the title decode.
 */

export type PanelId = ChannelId | 'index';

export interface PanelsOptions {
  reduceMotion: boolean;
  /** A panel finished opening. */
  onOpened: (id: PanelId) => void;
  /** The last panel closed, by any means. */
  onClosed: (id: PanelId) => void;
  /** A button inside a panel asked to go to another signal ("projects" or "projects:lifeos"). */
  go: (target: string) => void;
  /** The index asked to open a signal. */
  openChannel: (id: ChannelId) => void;
}

export interface Panels {
  open: (id: PanelId, sub?: string) => void;
  close: () => void;
  current: () => PanelId | null;
  /** The language changed: update what is derived from the text. */
  refresh: () => void;
  /** Opens the panel named by the address, or closes the open one when there is none. */
  syncFromHash: () => void;
}

export function isPanelId(value: string): value is PanelId {
  return value === 'index' || isChannelId(value);
}

export function panelFromHash(hash: string): PanelId | null {
  const id = hash.replace(/^#/, '');
  return isPanelId(id) ? id : null;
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

/** Master and detail for the project packets: the list, and one packet at a time. */
function initPackets(root: HTMLElement): { select: (slug?: string) => void } {
  const items = selectAll<HTMLButtonElement>('[data-pkt]', root);
  const packets = selectAll<HTMLElement>('[data-packet]', root);

  for (const pre of selectAll<HTMLElement>('[data-sig]', root)) {
    pre.textContent = signature(pre.dataset.sig ?? '', 17, 7).join('\n');
  }

  const choose = (slug?: string) => {
    const wanted = packets.some((packet) => packet.dataset.packet === slug) ? slug : (packets[0]?.dataset.packet ?? '');
    for (const packet of packets) packet.hidden = packet.dataset.packet !== wanted;
    for (const item of items) {
      if (item.dataset.pkt === wanted) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }
  };

  for (const item of items) {
    on(item, 'click', () => {
      choose(item.dataset.pkt);
      root.dataset.view = 'detail';
      select<HTMLElement>('.pk-view', root)?.scrollIntoView({ block: 'start' });
    });
  }
  const back = select<HTMLElement>('[data-pk-back]', root);
  if (back) {
    on(back, 'click', () => {
      root.dataset.view = 'list';
    });
  }

  choose();
  return { select: choose };
}

export function initPanels(options: PanelsOptions): Panels {
  const dialogs = new Map<PanelId, HTMLDialogElement>();
  for (const dialog of selectAll<HTMLDialogElement>('dialog[data-panel]')) {
    const id = dialog.dataset.panel ?? '';
    if (isPanelId(id)) dialogs.set(id, dialog);
  }

  const packetsRoot = select<HTMLElement>('[data-packets]');
  const packets = packetsRoot ? initPackets(packetsRoot) : null;

  let current: PanelId | null = null;
  let stopDecode: (() => void) | null = null;
  /**
   * Panels the code itself is closing. A dialog reports `close` in a later task, so the handler
   * has to recognise its own panel then; a flag cleared right after `close()` would be too early,
   * and the swapped-out panel would wipe the address of the one that replaced it.
   */
  const closedByCode = new Set<PanelId>();

  function setHash(id: PanelId | null): void {
    const base = `${location.pathname}${location.search}`;
    try {
      history.replaceState(history.state, '', id ? `${base}#${id}` : base);
    } catch {
      // Some sandboxes refuse history changes. The panel still works.
    }
  }

  function decodeTitle(dialog: HTMLElement): void {
    stopDecode?.();
    stopDecode = null;
    const title = select<HTMLElement>('[data-decode]', dialog);
    if (!title) return;
    const text = title.getAttribute(`data-${currentLang()}`) ?? title.textContent ?? '';
    stopDecode = decode(title, text, { reduceMotion: options.reduceMotion });
  }

  function closeNow(id: PanelId): void {
    const dialog = dialogs.get(id);
    if (!dialog) return;
    stopDecode?.();
    stopDecode = null;
    if (dialog.open) {
      closedByCode.add(id);
      dialog.close();
    }
    if (current === id) current = null;
  }

  function open(id: PanelId, sub?: string): void {
    const dialog = dialogs.get(id);
    if (!dialog) return;

    if (current && current !== id) closeNow(current);

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    current = id;
    setHash(id);

    if (id === 'projects') packets?.select(sub);
    select<HTMLElement>('.panel-body', dialog)?.scrollTo?.({ top: 0 });
    showChecksum(dialog);
    decodeTitle(dialog);
    options.onOpened(id);
  }

  function close(): void {
    if (current) dialogs.get(current)?.close();
  }

  for (const [id, dialog] of dialogs) {
    // Escape, the close button and a click on the backdrop all end up here.
    on(dialog, 'close', () => {
      if (closedByCode.delete(id)) return;
      stopDecode?.();
      stopDecode = null;
      if (current === id) current = null;
      setHash(null);
      options.onClosed(id);
    });

    on(dialog, 'click', (event) => {
      const target = event.target;
      // Backdrop clicks close declaratively through closedby="any" where the
      // browser supports it. This branch keeps the same behaviour for clicks
      // on the dialog padding and for browsers without closedby.
      if (target === dialog) {
        close();
        return;
      }
      if (!(target instanceof Element)) return;
      const goButton = target.closest<HTMLElement>('[data-go]');
      if (goButton?.dataset.go) {
        options.go(goButton.dataset.go);
        return;
      }
      const channelButton = target.closest<HTMLElement>('[data-open-channel]');
      const channel = channelButton?.dataset.openChannel;
      if (channel && isChannelId(channel)) {
        options.openChannel(channel);
        return;
      }
      if (target.closest('[data-close]')) close();
    });
  }

  function syncFromHash(): void {
    const wanted = panelFromHash(location.hash);
    if (wanted && wanted !== current) open(wanted);
    else if (!wanted && current) {
      const id = current;
      closeNow(id);
      options.onClosed(id);
    }
  }
  on(window, 'hashchange', syncFromHash);

  return {
    open,
    close,
    current: () => current,
    refresh: () => {
      if (!current) return;
      const dialog = dialogs.get(current);
      if (!dialog) return;
      showChecksum(dialog);
      decodeTitle(dialog);
    },
    syncFromHash,
  };
}
