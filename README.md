# [mirconegri.com](https://mirconegri.com)

[![Stack](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20TypeScript-orange?style=for-the-badge)](https://www.typescriptlang.org/)
[![Deploy](https://img.shields.io/badge/Deploy-Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

Personal site of Mirco Negri, built as **The Signal Room**: an analog radio receiver made of ASCII. Four static HTML pages and one small TypeScript bundle (56 kB, 19 kB gzipped) and two data files, the pictures of the opening room (`assets/room.bin`, 32 kB, for windows taller than wide; `assets/room-wide.bin`, 26 kB, for the others; a visitor fetches one). No framework, no runtime dependencies, no images loaded by the site (the screenshots in `assets/` are for this README only), no WebGL.

This `ascii-rebuild` branch is the live site: Cloudflare Pages serves it at [mirconegri.com](https://mirconegri.com). The `main` and `first-version` branches hold other versions of the site and are not deployed.

It opens on a cathode-ray television in the corner of a dark room (drawn in ASCII, seen from well back), its screen full of lag that never stops changing: a signal drifts across it, almost forms and is lost. Move the pointer over the glass and the static turns into each channel in turn, with its name under the set. Click the screen and the set overloads, the camera dives into the glass until it fills the window, and the site is there. There is no way back to the room until the page is reloaded. From there the page is a dark screen of static and a dial. Moving the dial changes the static into a picture, the way a signal forms; on a channel the receiver finds it and opens it. There are five signals:

| CH | Signal | What it holds |
|---|---|---|
| 01 | identity | An operator identification report, not a bio |
| 02 | projects | 15 intercepted packets, each with its own ASCII signature |
| 03 | lab | What I tried, what came out of it, and where to check it |
| 04 | archive | CV, volunteering and records as recovered documents |
| 05 | contact | Email, links and a working form |

## Preview

| The room | The signal room |
|---|---|
| ![The ASCII room with the television](assets/screenshot-room.jpg) | ![The signal room tuning interface](assets/screenshot-signal-room.jpg) |

## Pages

| File | What it is |
|---|---|
| `index.html` | The receiver and the six panels it opens (index and the five signals) |
| `grazie.html` | Confirmation page after the contact form is submitted |
| `privacy.html` | Privacy policy for this site |
| `lifeos-privacy.html` | Privacy policy for the LifeOS app |

## Controls

| Input | Does |
|---|---|
| Mouse over the screen or the dial | Tunes, with a detent that pulls the needle onto a channel |
| Click | Locks the dial; on a found signal, opens it. A second click lets go |
| Wheel | Fine tuning (shift for bigger steps) |
| Touch | Drag the dial sideways; tap a found signal to open it |
| `←` `→` | Step the needle 0.02 of a channel (shift: 0.1) |
| `↑` `↓` | Jump to the previous or next channel |
| `Enter` | Open the signal that is tuned |
| `1`–`5` | Go straight to a signal |
| `i` or `[index]` | Open the index of all signals |
| `Esc` | Back to the receiver |
| `←` `→` in a panel | Previous or next channel (or packet, in projects) |

The five presets under the dial and the `[index]` link in the header always reach the content without tuning anything. The television can be entered with `Enter` or `Space` too; an address with a hash (`#lab`, or `#room` to just skip the television) goes straight to the site.

## How it behaves

- **The lag is alive on purpose.** Off a channel the static is redrawn about nine times a second, a band at a time (a rolling band and a thin tear, so a tick costs a fraction of the whole picture); on the television glass, fourteen times a second, a band of it at a time as well. This replaced an earlier rule, "nothing moves by itself", and it has a price: a ticker (`lag.ts`) owns the loop, asks for no frame between ticks, watches what each tick costs (its own code and the frame that comes late after it) and slows down to keep under a tenth of the time, never below four ticks a second. It stops completely while a panel is open, while the tab is hidden and with `prefers-reduced-motion`. Scanlines and grain are static CSS.
- **Cost, measured and not.** In headless Chrome with software rendering (no GPU) the lag takes about 9 to 13% of the main thread at 1440×900 and 5% on a phone-sized window, 0% with reduced motion or a panel open; the television glass is part of that. Real GPUs, Safari, Firefox and real phones have not been measured: the ticker is there so a slow one slows the lag down, not the page.
- **Reduced motion.** With `prefers-reduced-motion` there is no lag loop, no overload, no dive, no sweep, no decode and no panel or page transitions: the television is a still picture that only answers the pointer, clicking it shows the site at once and a preset opens its panel at once.
- **The television.** The room is a picture, cut into a lattice of cells (the picture's own definition, about 5.8 px a cell at its full size), each with one of 32 colours and one of seven levels of ink (`. : - = + * #`). There are two pictures, one for windows taller than wide (192 × 264 cells) and a landscape one for the rest (286 × 161); a phone turned on its side gets the other, fetched once, and if the one that suits the window is missing the other is used instead. The picture always *covers* the window, cropped around the set rather than leaving bands at the sides, as far as the glass can stay well inside the window: only an extreme shape (a window much wider or taller than either picture) leaves the edges thinning out into the dark. It is drawn once, on a canvas, from sprites of the real typeface. Only the glass is alive: a second, small canvas (a few thousand cells, in finer type than the room) with the same field the site is made of, laid over the set's screen in perspective with one CSS `matrix3d()` worked out from the four corners of the glass in the picture. The same map, inverted, turns the pointer into a dial across the whole band, left to right, and a line under the set names the channel it is on. The dive is one CSS animation (950 ms; the scales are worked out so the glass, in perspective, ends up covering the window, at a steady speed), the overload before it a 560 ms one. The picture that suits the window is asked for before the script starts (a `preload` in the head); if neither can be had within 5 s, or read, the visitor goes straight to the site. On a window shorter than 520 px the hint and the channel name move to the corners of the foot, out from under the set. If the script never starts, the room hides itself after 6 s; without JavaScript it is not there at all.
- **English first, Italian on a button.** Every translated node carries `data-en` and `data-it`; the `EN | IT` switch swaps them in place, with no per-language routes. `?lang=it` forces Italian. English is the default whatever the browser language is.
- **Deep links.** `#identity`, `#projects`, `#lab`, `#archive`, `#contact` and `#index` open the matching panel. A packet is part of the address too (`#projects/tepo`). Moves push a history entry, so Back and Forward walk the visited places; closing a panel by hand replaces its entry with the receiver. Every panel header shows the path (`receiver / CH 02 projects / packet 03 of 15`), the channel progress and how far the panel is scrolled, and the document title names the place.
- **No JavaScript.** All the content is in the HTML. Without the script the panels are plain sections of a page, and the contact form still posts to the self-hosted backend at `form.mirconegri.com`.
- **No cookies, no analytics, no third-party requests.** `localStorage` keeps two values: `mn:lang` (`en` or `it`) and `mn:swipe-hint` (whether the touch swipe hint has been seen).
- **Accessibility.** The dial is a keyboard-focusable slider with `aria-valuenow` and `aria-valuetext`; found signals are announced in a live region; panels are native `<dialog>` elements with focus returned to the control that opened them; place changes are announced in a live region; there is a skip link and a visible focus ring everywhere. The mobile layout uses a sliding dial and 44 px targets, it is not the desktop one shrunk.

## How it works

The receiver is a few small pure functions with a thin DOM layer around them.

1. `band.ts` models the band (positions 0.5 to 5.5) and the five channels, one per whole number. `read(f)` gives the nearest channel and a signal strength (gaussian in the distance); `snap` is the detent. The signal window is wide and the gaps of interference between channels are short.
2. `field.ts` turns `{position, strength, delta}` into a grid of characters and four tones. Off a channel it is static (grain, horizontal streaks, bursts). Near one, cells resolve into the channel's pattern (a whorl, packets, a Lissajous scope, a page, rings) and a block-font title is carved out of it. Same input, same picture.
3. `atlas.ts` paints a grid of about 36,000 cells at most, in small type (7 px on a desktop, 6 px on a phone, `grid.ts` chooses the size from the window and the pixel ratio): one `fillText` per row and tone, with the letter spacing set so the cells line up. Where the browser cannot do that exactly it falls back to a prerendered atlas, one `drawImage` per cell.
4. `lag.ts` says which rows to redraw on each tick (`lagBands`) and owns the loop (`createTicker`) with its cost limit. `field.ts` takes a `tick` to roll the noise and a row range to redo only a band, and `atlas.ts` clears and repaints just those rows.
5. `receiver.ts` reads the pointer, the keys and the layout, asks the tuner for a position, and hands the lag to the ticker.
6. `scene.ts` reads the pictures of the opening room, picks the one for the window, fits it (covering the window), paints it, and works out where the glass is (a projective map from a flat rectangle to the four corners, its inverse, the camera move of the dive); `intro.ts` runs the glass, the hover dial, the overload and the dive, and takes the room away.

## The picture of the room

`assets/room.bin` and `assets/room-wide.bin` are made from two pictures of the room by `tools/room-image.py` (Python 3 with Pillow and NumPy), not by hand. The script takes the profile from the picture's shape (taller than wide: `tall`; otherwise `wide`):

```bash
python3 tools/room-image.py tall-picture.png assets/room.bin [preview.png]
python3 tools/room-image.py wide-picture.png assets/room-wide.bin [preview.png]
```

For each cell of the lattice it keeps the brightest colour in it, picks one of 32 colours for the whole picture (k-means, with every band of brightness weighted the same so the few hottest cells keep colours of their own), and the level of ink from how much of the cell is lit, spread over the seven levels by rank. Cells with next to nothing in them stay empty, and so do the screen of the television (the live glass goes there) and the baked-in text, so a different picture needs its own profile at the top of the script (`PROFILES`): the lattice (`cols`, `rows`), the four corners of the glass (`quad`), the text boxes to clear (`clear`), the dimmest peak that still gets a mark (`floor`), where the window is centred when the picture is cropped (`focus`), and for a picture whose dots are hotter or fainter, a `lift` of the palette (hue kept) and the `shares` of cells per level. The file (`RM2`) is run-length coded: a 3-byte tag, the sizes, the glass, the focus, the palette and one byte per cell (`level << 5 | colour`, a zero byte and a count for a run of empty cells).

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
├── index.html, grazie.html, privacy.html, lifeos-privacy.html
├── package.json, tsconfig.json, vite.config.ts, vitest.config.ts, biome.json
├── LICENSE
├── css/
│   ├── fonts.css        # Space Mono @font-face (self-hosted)
│   ├── tokens.css       # Tokens
│   ├── base.css         # Reset, links, chips, buttons, scanlines and grain
│   ├── room.css         # The receiver and the panels
│   ├── intro.css        # The television in front of the site
│   └── doc.css          # The privacy pages
├── js/app.js            # Build output. Committed, do not edit by hand
├── src/
│   ├── main.ts          # Boots the modules below
│   └── lib/
│       ├── band.ts      # Band, channels, strength, detent (pure, tested)
│       ├── field.ts     # The ASCII field from a tuner state (pure, tested)
│       ├── glyphs.ts    # 5x5 block font for the carved titles (pure, tested)
│       ├── spectrum.ts  # The strip of channels above the dial (pure, tested)
│       ├── sig.ts       # Per-packet ASCII signature and per-panel checksum (pure, tested)
│       ├── tuner.ts     # Dial position, lock and sweeps (tested)
│       ├── decode.ts    # Title decode on open (tested)
│       ├── atlas.ts     # Canvas text painter (with an atlas fallback)
│       ├── grid.ts      # Cell size, columns and rows for a window (pure, tested)
│       ├── scene.ts     # The opening room: reads the picture, fits and paints it, maps the glass (pure parts tested)
│       ├── scene.fixture.ts # Writes small pictures for the tests
│       ├── lag.ts       # Which rows the lag redraws, and the ticker with a cost limit (pure parts tested)
│       ├── intro.ts     # The television, its live glass, the hover dial and the dive
│       ├── receiver.ts  # Canvas, dial, pointer, touch, keys, readout
│       ├── panels.ts    # Dialogs, hash routing, project packets
│       ├── i18n.ts      # Language resolution and the data-en / data-it swap
│       ├── contact.ts   # Validation and self-hosted backend submission
│       ├── storage.ts   # Safe localStorage
│       ├── dom.ts       # select / selectAll / on helpers
│       └── testing.ts   # Test helper
├── fonts/space-mono/    # woff2 files and the OFL licence
├── tools/room-image.py  # Cuts a picture into assets/room.bin or room-wide.bin (see below)
└── assets/              # The opening room (room.bin, room-wide.bin), the CV (PDF) and the LifeOS icon
```

## Getting started

Node 20.19 or newer (or 22.12 or newer).

```bash
git clone https://github.com/mirconegri/mirconegri.com.git
cd mirconegri.com
git checkout ascii-rebuild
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
- **Channels:** they live in `src/lib/band.ts`; the labels in the index and the presets live in `index.html`. Keep them in step.
- **Contact form:** posts to the self-hosted backend (`https://form.mirconegri.com/contact` in `index.html`). The messages the script shows come from the `data-msg-*` attributes on the form.
- **CV:** replace `assets/CV_Mirco_Negri.pdf`.

## Deploy

Cloudflare Pages on the repository root of this `ascii-rebuild` branch. A push to `ascii-rebuild` deploys in about 30 seconds; pushes to other branches do not change the live site.

## Author

**Mirco Negri** — Computer Science, University of Trento

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mirconegri)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mirco-negri-263810225)
[![Email](https://img.shields.io/badge/Email-444444?style=for-the-badge)](mailto:contact@mirconegri.com)

## License

MIT, see [LICENSE](LICENSE). Space Mono is under the SIL Open Font License, see `fonts/space-mono/OFL.txt`.
