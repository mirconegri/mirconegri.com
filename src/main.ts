import { type ChannelId, channelById, isChannelId } from './lib/band';
import { initContact } from './lib/contact';
import { on, select } from './lib/dom';
import { initLanguage } from './lib/i18n';
import { type Intro, mountIntro } from './lib/intro';
import { type Panels, initPanels, panelFromHash } from './lib/panels';
import { type Receiver, mountReceiver } from './lib/receiver';

/** Language translates the markup; the receiver and the panels bind to what the page has. */
function boot(): void {
  initLanguage();
  initContact();

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Opening at an address like /#lab starts the dial on that signal; otherwise just below the first
  // one, close enough that the receiver shows a ghost of it forming in the static.
  const fromAddress = panelFromHash(window.location.hash);
  const startChannel = fromAddress && isChannelId(fromAddress) ? channelById(fromAddress) : undefined;
  const start = startChannel?.pos ?? 0.62;

  let panels: Panels | null = null;
  let receiver: Receiver | null = null;
  let intro: Intro | null = null;

  receiver = mountReceiver({
    start,
    reduceMotion,
    isBlocked: () => panels?.current() != null || intro?.active() === true,
    onOpen: (id, opener) => panels?.open(id, undefined, { opener }),
    onIndex: (opener) => {
      panels?.noteChannel(receiver?.tunedChannel() ?? null);
      panels?.open('index', undefined, { opener });
    },
  });

  panels = initPanels({
    reduceMotion,
    onOpened: (id) => {
      // However a panel was reached (address, index, a button inside another), the dial follows it.
      if (id !== 'index' && receiver) receiver.tuner.tuneTo(channelById(id)?.pos ?? receiver.tuner.view.f);
    },
    onClosed: (_id, focusRestored) => {
      if (!focusRestored) receiver?.focus();
    },
    go: (target, opener) => {
      const [id, sub] = target.split(':');
      if (id && isChannelId(id)) panels?.open(id, sub, { opener });
    },
    openChannel: (id: ChannelId, opener) => {
      // From the index: leave the panel without touching history, then slide to the
      // signal so the way there is seen. Back returns to the index entry.
      panels?.close({ history: 'none', focus: false });
      receiver?.sweepAndOpen(id, opener);
    },
    announce: (text) => receiver?.announce(text),
    tunedChannel: () => receiver?.tunedChannel() ?? null,
  });

  // The [index] chip and the skip link open the index as a place, not as a bare hash jump.
  for (const link of [select<HTMLElement>('[data-open-index]'), select<HTMLElement>('.skip-link')]) {
    if (!link) continue;
    on(link, 'click', (event) => {
      event.preventDefault();
      panels?.noteChannel(receiver?.tunedChannel() ?? null);
      panels?.open('index', undefined, { opener: link });
    });
  }

  // Back or Forward during a sweep cancels the opening it was heading for.
  on(window, 'popstate', () => receiver?.cancelPending());

  document.addEventListener('mn:languagechange', () => {
    receiver?.refresh();
    panels?.refresh();
  });

  panels.syncFromHash();

  // `#room` only says "skip the television" (the privacy pages link back with it); it is not a place to stay.
  if (window.location.hash === '#room') {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }

  // The television in front of the site, unless the address named a place (the head script decides).
  if (document.documentElement.classList.contains('intro-on')) {
    intro = mountIntro({ reduceMotion, onEnter: (byKeyboard) => {
        if (byKeyboard) receiver?.focus();
      },
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
