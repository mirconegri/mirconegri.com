# [mirconegri.com](https://mirconegri.com)

[![Stack](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20TypeScript-orange?style=for-the-badge)](https://www.typescriptlang.org/)
[![Deploy](https://img.shields.io/badge/Deploy-Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

Personal site of Mirco Negri: three static HTML pages and a small TypeScript bundle (39 kB, 13.5 kB gzipped). No framework, no runtime dependencies, no images, no WebGL.

The design is ASCII. One typeface (Space Mono), dashed rules, `[ brackets ]` instead of buttons, a tree for the projects, and mountains that are text. Two big moments. The hero is a window on Trento's sky as it is right now, which you can drag. The education section is a climb: scrolling takes an ASCII camera up a mountain and a `@` up a trail of stations (2020 to 2027).

## Pages

| File | What it is |
|---|---|
| `index.html` | Hero, about, projects, education, volunteering, contact |
| `privacy.html` | Privacy policy for this site |
| `lifeos-privacy.html` | Privacy policy for the LifeOS app |

## How it behaves

- **English first, Italian on a button.** Every translated node carries `data-en` and `data-it`; the `EN | IT` switch swaps them in place, with no per-language routes. English is the default whatever the browser language is. `?lang=it` opens the page in Italian and remembers it.
- **Dark and light.** The theme is set by an inline script in `<head>` before the first paint, so there is no flash. The switch is in the footer.
- **No cookies, no analytics, no third-party requests.** `localStorage` keeps two values: `mn:lang` (`en` or `it`) and `mn:theme` (`dark` or `light`).
- **The hero sky.** `src/lib/sky.ts` computes the sun and the moon over Trento (46.07 N, 11.12 E) for any moment, with the moon's real phase; `src/lib/horizon.ts` draws that as three ridges plus sun, moon, stars that turn and drifting cloud; `src/lib/world.ts` is the page part. It opens on the real time in Trento (the clock under it is always Trento's, not the visitor's) and dawns in over a couple of seconds. Drag it sideways (one screen width is 12 hours) and flick it, step an hour with `-1h` / `+1h`, jump back with `now`, or press `play` to watch a day pass in about 25 seconds. The peaks blush at sunrise and sunset (`--warm`), birds cross by day, shooting stars fall on dark nights, and a tap sends a ring across the picture. A rose glow follows the pointer, or rests on the sun or the moon. In December the sun barely clears the peaks, as it does there. About 0.4 ms a frame, no canvas.
- **The climb.** `#education` is 2.4 screens tall with a pinned stage (`position: sticky`, no scroll hijacking: the page scrolls at its normal speed). `src/lib/scene.ts` draws three parallax ridge layers, a cloud band, a sun and stars as a function of scroll progress `p`; snow falls slowly when idle and fast while you scroll. `src/lib/climb.ts` drives it: the picture, the `@` marker, which stations are reached and the year. It only runs while the section is near the screen (0 animation frames a second elsewhere) and redraws about 15 times a second when idle.
- **Small motion.** Headings decode out of random characters, project rows type in as they are reached, and a thin line in the nav shows how far down the page you are (`src/lib/motion.ts`). The name is made of loose letters that drop in and spring away from a mouse pointer (`src/lib/play.ts`).
- **Less motion.** Everything above is behind the `js-anim` class, which an inline script only sets when the visitor has not asked for reduced motion. With `prefers-reduced-motion` the page is plain: the sky is drawn once (you can still drag it or step the clock, nothing moves by itself, there is no `play`), the name is left alone, the education list is a normal list, nothing is hidden. Without script the hero is just the text.
- **Cursor.** A `+` follows a mouse (`pointer: fine` only), turns into `x` over links and `<+>` over the sky, and sheds small embers as it moves (one canvas, drawn only while there are embers). Touch and keyboard keep the normal cursor.
- **Touch.** The sky only claims horizontal drags (`touch-action: pan-y`), so the page still scrolls with a thumb on it. The buttons under it do the same job from a keyboard.
- **Keyboard and touch.** Skip link, visible focus on everything, a live status for the form. Buttons, nav, footer and contact links are at least 44 px tall on touch; the inline links in the volunteering list are text-sized.

## Design tokens

All in `css/tokens.css`; everything else reads them as custom properties.

| Token | Dark | Light |
|---|---|---|
| `--ground` | `#0e1317` | `#e9ece9` |
| `--raised` | `#161d23` | `#f5f7f5` |
| `--ink` | `#e3e9ea` | `#121b20` |
| `--dim` | `#8f9ca3` | `#4d5b62` |
| `--glow` (accent) | `#f4909c` | `#a8324f` |
| `--rule` (decoration) | `#44515b` | `#9aa6a3` |
| `--field-line` (form edges) | `#6f7f89` | `#6a797f` |

Spacing is an 8 px unit (`--u` to `--u12`). The type scale starts at 15 px and grows by 1.25 (`--fs-s` is 14 px). Text and accent colours pass 4.5:1 on their ground; form edges pass 3:1. Anything faint (`--rule`, `--art`) is decoration only.

## Structure

```
mirconegri.com/
├── index.html, privacy.html, lifeos-privacy.html
├── css/
│   ├── fonts.css        # Space Mono @font-face (self-hosted)
│   ├── tokens.css       # Tokens and both themes
│   └── site.css         # Everything else: nav, hero, tree, ledgers, form, footer
├── js/app.js            # Build output. Committed, do not edit by hand
├── src/
│   ├── main.ts          # Boots the modules below
│   └── lib/
│       ├── i18n.ts      # Language resolution and the data-en / data-it swap
│       ├── theme.ts     # Theme resolution, persistence, switch
│       ├── ascii.ts     # Shared noise, shading and character-width helpers
│       ├── sky.ts       # Sun, moon and light over Trento for any date (pure, tested)
│       ├── horizon.ts   # The hero picture from a sky: ridges, sun, moon phase, stars (pure, tested)
│       ├── ambient.ts   # Birds, shooting stars and tap rings over that picture
│       ├── world.ts     # The hero: clock, drag, play, buttons, glow
│       ├── play.ts      # The name's loose letters and their springs
│       ├── scene.ts     # The climb scene: layers, sun, clouds, stars, snow (pure, tested)
│       ├── climb.ts     # Drives the scene and the trail from scroll progress
│       ├── motion.ts    # Heading decode, reveal on first sight, nav progress line
│       ├── cursor.ts    # The + cursor and the embers
│       ├── contact.ts   # Validation and Formspree submission
│       ├── storage.ts   # Safe localStorage
│       └── dom.ts       # select / selectAll / on helpers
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

`npm run dev` rebuilds `js/app.js` on every save.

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
- **Education:** the list is also the trail of the climb. Keep it newest first and give each `<li>` a `data-year`; the marker climbs from the last row to the first.
- **Projects:** one `<li>` per project in the `.tree` list. A project with no public repository uses a `<div class="proj">` instead of a link.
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
