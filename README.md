# [mirconegri.com](https://mirconegri.com)

[![Stack](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20TypeScript-orange?style=for-the-badge)](https://www.typescriptlang.org/)
[![Deploy](https://img.shields.io/badge/Deploy-Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

Personal site of Mirco Negri, built as **The Signal Room**: an analog radio receiver made of ASCII. Three static HTML pages and one small TypeScript bundle (34 kB, 12 kB gzipped). No framework, no runtime dependencies, no images, no WebGL.

The page is a dark screen of static and a dial. Moving the dial changes the static into a picture, the way a signal forms; on a carrier the receiver finds it and opens it. There are five signals:

| # | MHz | Signal | What it holds |
|---|---|---|---|
| 01 | 91.1 | identity | An operator identification report, not a bio |
| 02 | 94.7 | projects | 15 intercepted packets, each with its own ASCII signature |
| 03 | 98.3 | lab | What I tried, what came out of it, and where to check it |
| 04 | 102.6 | archive | CV, volunteering and records as recovered documents |
| 05 | 106.4 | contact | Email, links and a working form |

## Pages

| File | What it is |
|---|---|
| `index.html` | The receiver and the six panels it opens (index and the five signals) |
| `privacy.html` | Privacy policy for this site |
| `lifeos-privacy.html` | Privacy policy for the LifeOS app |

## Controls

| Input | Does |
|---|---|
| Mouse over the screen or the dial | Tunes, with a detent that pulls the needle onto a carrier |
| Click | Locks the frequency; on a found signal, opens it. A second click lets go |
| Wheel | Fine tuning (shift for bigger steps) |
| Touch | Drag the dial sideways; tap a found signal to open it |
| `←` `→` | Step the needle 0.05 MHz (shift: 0.5) |
| `↑` `↓` | Jump to the previous or next carrier |
| `Enter` | Open the signal that is tuned |
| `1`–`5` | Go straight to a signal |
| `i` or `[index]` | Open the index of all signals |
| `Esc` | Back to the receiver |

The five presets under the dial and the `[index]` link in the header always reach the content without tuning anything.

## How it behaves

- **Nothing moves by itself.** The field is drawn on one `<canvas>` only when the dial changes, with a single `requestAnimationFrame` per change. At rest there is no loop, no repeating timer and no CPU or GPU use. The only transitions are short and come from an action: a sweep between carriers (0.7 s at most) and the title of a panel decoding (320 ms). Scanlines and grain are static CSS.
- **Reduced motion.** With `prefers-reduced-motion` there is no sweep and no decode: a preset opens its panel at once.
- **English first, Italian on a button.** Every translated node carries `data-en` and `data-it`; the `EN | IT` switch swaps them in place, with no per-language routes. `?lang=it` forces Italian. English is the default whatever the browser language is.
- **Deep links.** `#identity`, `#projects`, `#lab`, `#archive`, `#contact` and `#index` open the matching panel. The URL is updated with `replaceState`, so the back button leaves the site instead of walking through panels.
- **No JavaScript.** All the content is in the HTML. Without the script the panels are plain sections of a page, and the contact form still posts to Formspree.
- **No cookies, no analytics, no third-party requests.** `localStorage` keeps one value: `mn:lang` (`en` or `it`).
- **Accessibility.** The dial is a keyboard-focusable slider with `aria-valuenow` and `aria-valuetext`; found signals are announced in a live region; panels are native `<dialog>` elements with focus returned to the dial on close; there is a skip link and a visible focus ring everywhere. The mobile layout uses a sliding dial and 44 px targets, it is not the desktop one shrunk.

## How it works

The receiver is a few small pure functions with a thin DOM layer around them.

1. `band.ts` models the band (88 to 108 MHz) and the five carriers. `read(f)` gives the nearest carrier and a signal strength (gaussian in the distance); `snap` is the detent.
2. `field.ts` turns `{frequency, strength, delta}` into a grid of characters and four tones. Off a carrier it is static (grain, horizontal streaks, bursts). Near one, cells resolve into the channel's pattern (a whorl, packets, a Lissajous scope, a page, rings) and a block-font title is carved out of it. Same input, same picture.
3. `atlas.ts` prerenders every glyph in every tone once, so a redraw is `drawImage` per visible cell.
4. `receiver.ts` reads the pointer, the keys and the layout, asks the tuner for a position, and schedules one frame.

## Design tokens

All in `css/tokens.css`; everything else reads them as custom properties. Dark only.

| Token | Value | Use |
|---|---|---|
| `--bg` | `#08090a` | Screen |
| `--raised` | `#0e1011` | Fields and panels |
| `--ink` | `#dad8d0` | Primary text |
| `--mid` | `#9ea2a5` | Secondary text |
| `--dim` | `#70757a` | Ticks and decoration, never the only carrier of text |
| `--field-line` | `#5b6165` | Form edges |
| `--sig` | `#ffb02e` | The one signal colour: needle, found signal, focus, actions |

Spacing is an 8 px unit (`--u` to `--u8`). Type is Space Mono at 12 to 32 px. Text and the signal colour are above 7:1 on the screen; form edges are above 3:1.

## Structure

```
mirconegri.com/
├── index.html, privacy.html, lifeos-privacy.html
├── css/
│   ├── fonts.css        # Space Mono @font-face (self-hosted)
│   ├── tokens.css       # Tokens
│   ├── base.css         # Reset, links, chips, buttons, scanlines and grain
│   ├── room.css         # The receiver and the panels
│   └── doc.css          # The privacy pages
├── js/app.js            # Build output. Committed, do not edit by hand
├── src/
│   ├── main.ts          # Boots the modules below
│   └── lib/
│       ├── band.ts      # Band, carriers, strength, detent (pure, tested)
│       ├── field.ts     # The ASCII field from a tuner state (pure, tested)
│       ├── glyphs.ts    # 5x5 block font for the carved titles (pure, tested)
│       ├── spectrum.ts  # The strip of carriers above the dial (pure, tested)
│       ├── sig.ts       # Per-packet ASCII signature and per-panel checksum (pure, tested)
│       ├── tuner.ts     # Dial position, lock and sweeps (tested)
│       ├── decode.ts    # Title decode on open (tested)
│       ├── atlas.ts     # Glyph atlas and canvas drawing
│       ├── receiver.ts  # Canvas, dial, pointer, touch, keys, readout
│       ├── panels.ts    # Dialogs, hash routing, project packets
│       ├── i18n.ts      # Language resolution and the data-en / data-it swap
│       ├── contact.ts   # Validation and Formspree submission
│       ├── storage.ts   # Safe localStorage
│       ├── dom.ts       # select / selectAll / on helpers
│       └── testing.ts   # Test helper
├── fonts/space-mono/    # woff2 files and the OFL licence
└── assets/              # CV (PDF) and the LifeOS icon
```

## Getting started

Node 20.19 or newer.

```bash
npm install
npm run build     # writes js/app.js
npm run serve     # local server
```

| Script | Does |
|---|---|
| `npm run dev` | Rebuild on change |
| `npm run build` | One production build into `js/` |
| `npm run serve` | Local server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | Biome |
| `npm test` | Vitest with jsdom (`src/**/*.test.ts`) |

**The bundle is committed.** Cloudflare serves the repository root as it is and runs no build, so run `npm run build` and commit `js/app.js` with any change to `src/`.

## Editing the content

- **Text:** change both `data-en` and `data-it`, and the visible text inside the element (it is the fallback before the script runs). Meta tags use `data-content-*`, `aria-label` uses `data-label-*`, placeholders use `data-ph-*`.
- **A signal:** each one is a `<dialog class="panel">` in `index.html`. Its checksum in the header is computed from its text, so it changes when you edit it.
- **Projects:** one `<li data-pkt>` in the list and one `[data-packet]` block in the detail, in the same order. The ASCII signature is generated from the packet's slug.
- **Frequencies:** the carriers live in `src/lib/band.ts`; the labels in the index and the presets live in `index.html`. Keep them in step.
- **Contact form:** posts to Formspree (`https://formspree.io/f/xpqedpyo` in `index.html`). The endpoint belongs to the author's account; replace it to reuse the form. The messages the script shows come from the `data-msg-*` attributes on the form.
- **CV:** replace `assets/CV_Mirco_Negri.pdf`.

## Deploy

Cloudflare Pages on the repository root. A push to `main` deploys in about 30 seconds.

## Author

**Mirco Negri** — Computer Science, University of Trento

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mirconegri)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mirco-negri-263810225)
[![Gmail](https://img.shields.io/badge/Gmail-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:mirconegri06@gmail.com)

## License

MIT, see [LICENSE](LICENSE). Space Mono is under the SIL Open Font License, see `fonts/space-mono/OFL.txt`.
