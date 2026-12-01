# [mirconegri.com](https://mirconegri.com)

[![Stack](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20TypeScript-orange?style=for-the-badge)](https://www.typescriptlang.org/)
[![Deploy](https://img.shields.io/badge/Deploy-Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

Personal site of Mirco Negri. Three static HTML pages with a small TypeScript bundle on top, no framework and no runtime dependencies.

The design language is ASCII: bracketed indices, `->` arrows, ramp art drawn on a black field, hairline rules, square corners and a single amber accent. No images are used for decoration.

## Contents

**index.html** — hero plus six numbered sections: `[01]` About, `[02]` Work (15 repositories), `[03]` Path, `[04]` Service, `[05]` Places, `[06]` Contact.
**privacy.html** — privacy policy for this site.
**lifeos-privacy.html** — privacy policy for the LifeOS companion app.

- Bilingual, no per-language routes: every translated node carries `data-en` / `data-it`, and the toggle swaps them in place. **English is the default**, whatever the browser locale is.
- Light and dark theme, applied before first paint by an inline script so there is no flash of the wrong theme.
- No cookies, no analytics, no third-party requests. `localStorage` holds only the two preferences below.
- Keyboard accessible: skip link, visible focus rings, `aria-live` form status, `prefers-reduced-motion` honoured.

## Design tokens

Defined in `css/tokens.css`, consumed as custom properties everywhere else.

| Token | Dark | Light |
|---|---|---|
| `--bg` | `#0a0b0c` | `#f4f2ec` |
| `--panel` | `#101214` | `#fffefa` |
| `--line` | `#24292e` | `#d9d5c9` |
| `--ink` | `#e9e7e2` | `#14161a` |
| `--dim` | `#8b9097` | `#666b72` |
| `--accent` | `#ffb000` | `#b45309` |

Type: JetBrains Mono for the interface, Inter for headings, both self-hosted. Sizes run on a fluid scale from `--t-2xs` to `--t-4xl`, spacing from `--s1` to `--s12`, one `--measure` for prose width.

## Project structure

```
mirconegri.com/
├── index.html
├── privacy.html
├── lifeos-privacy.html
├── css/
│   ├── fonts.css        # Self-hosted @font-face declarations
│   ├── tokens.css       # Tokens, both themes, type scale, spacing
│   ├── base.css         # Reset, elements, and the shared component classes
│   └── site.css         # Page layout: nav, hero, sheets, rows, tracks, form, footer, documents
├── js/
│   └── app.js           # Build output — committed, do not edit by hand
├── src/
│   ├── main.ts          # Boots the three modules below
│   └── lib/
│       ├── dom.ts       # select / selectAll / on helpers
│       ├── i18n.ts      # Language resolution and the data-en / data-it swap
│       ├── theme.ts     # Theme resolution, persistence, toggle
│       └── contact.ts   # Validation and Formspree submission
├── fonts/
│   ├── inter/           # Headings
│   ├── jetbrains-mono/  # Interface
│   └── instrument-serif/ # Unused, left over from the previous design
├── assets/
│   ├── CV_Mirco_Negri.pdf  # Linked from the hero and the footer
│   ├── lifeos-icon.png     # Used by lifeos-privacy.html
│   └── *.png               # Screenshots of the previous design, no longer referenced
└── scripts/
    └── fetch-fonts.mjs  # Re-downloads the self-hosted woff2 files
```

## Getting started

Node 20.19 or newer (Vite 8 requires it).

```bash
npm install
npm run build     # writes js/app.js
npm run serve     # static server, prints its local URL
```

While editing, `npm run dev` runs `vite build --watch` and rewrites `js/app.js` on every save; refresh the browser to see it.

**The bundle is committed.** The host serves this repository root directly, so it reads `js/app.js` as-is — run `npm run build` and commit the result with any change to `src/`. The same build empties `js/` first, so keep nothing else in there.

| Script | Does |
|---|---|
| `npm run dev` | Rebuild `js/app.js` on change |
| `npm run build` | One production build into `js/` |
| `npm run serve` | Static dev server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | Biome |
| `npm test` | Vitest |

Tests run on Vitest with jsdom (`src/**/*.test.ts`). There are no test files yet, so `npm test` currently exits with an error. `src/lib/i18n.ts`, `theme.ts` and `contact.ts` are the parts worth covering: language and theme resolution, and `validateContact`.

## Configuration

| Item | Location | Notes |
|---|---|---|
| Formspree endpoint | `index.html`, `<form action="https://formspree.io/f/xpqedpyo">` | Tied to the author's Formspree account — swap the endpoint ID to reuse the form |
| CV file | `assets/CV_Mirco_Negri.pdf` | Linked from the hero and the footer |
| LifeOS icon | `assets/lifeos-icon.png` | Used by `lifeos-privacy.html` |
| `mn:lang` | `localStorage` | `en` or `it`, written by the language toggle |
| `mn:theme` | `localStorage` | `dark` or `light`, written by the theme toggle |

Preferences are resolved in two places: an inline script in the `<head>` of each page applies them before first paint, and `src/lib/theme.ts` / `src/lib/i18n.ts` re-read them on load and wire the toggles.

## Deploy

Cloudflare, on the repository root. A push to `main` deploys in about 30 seconds, which is why `js/app.js` is tracked.

## Author

**Mirco Negri** — Computer Science @ UniTrento

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mirconegri)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mirco-negri-263810225)
[![Gmail](https://img.shields.io/badge/Gmail-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:mirconegri06@gmail.com)

## License

MIT — see [LICENSE](LICENSE).
