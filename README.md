# mirconegri.com

[![TypeScript](https://img.shields.io/badge/TypeScript-7-blue?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Bundler-Vite%208-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/Islands-React%2019-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Graphics-Three.js%20%2B%20GLSL-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/Motion-GSAP%203%20%2B%20Lenis-88CE02?style=for-the-badge&logo=greensock&logoColor=white)](https://gsap.com/)
[![Deploy](https://img.shields.io/badge/Deploy-Cloudflare%20Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

> **[Visit the live site](https://mirconegri.com)**

Personal website and portfolio of **Mirco Negri** — Computer Science student at the University of Trento. Version 4.0.

> **Branch note:** this `main` branch holds the v4.0 redesign and is not the deployed site. The live site at [mirconegri.com](https://mirconegri.com) is served from the `ascii-rebuild` branch; pushes to `main` do not deploy anything.

Direct, pragmatic, and built by hand: software built from concrete problems, volunteer service, and wanting to understand how systems actually work under the hood.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Preview](#preview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Usage](#usage)
- [Configuration and Environment](#configuration-and-environment)
- [Contributing](#contributing)
- [License](#license)

## Overview

Unlike monolithic single-page applications, v4.0 is architected around progressive enhancement and adaptive platform tiers:

- **Static HTML First**: Semantic HTML5 document containing all text and structure. Fast first paint, SEO-ready, and fully legible even if JavaScript is disabled.
- **Adaptive Platform Tiers**:
  - **Desktop Profile**: Three.js 3D Strata sphere with 26,000 particles, interactive 3D Solar System with GitHub core and 15 orbiting planets, Lenis smooth inertial scrolling, and GSAP ScrollTrigger reveals.
  - **Mobile Profile**: No scroll-delay reveals (text is visible immediately), a horizontal touch-swipeable carousel with CSS scroll snap, and no background WebGL work.
- **Selective React Islands (`data-island`)**: React 19 is isolated strictly to interactive micro-components ([React Bits](https://reactbits.dev/)) such as kinetic rotating titles, numerical stat counters, spring magnetic buttons, and spotlight gradient cards.
- **Custom Three.js & GLSL Shaders**:
  - **Organic Noise Sphere & Particle Swarm**: An organic sphere dynamically distorted via 3D Simplex noise and GSAP, surrounded by an orbital Fibonacci cloud of 26,000 particles and textured ambient film-grain noise.
  - **3D Projects Solar System**: An interactive celestial solar system with a prominent central GitHub logo core, surrounded by all 15 projects orbiting as custom 3D planetary bodies with rings, moons, and geodesic facets.
- **Canvas 2D Journey Map**: Interactive geospatial map drawing Natural Earth 50m vector coastlines with custom projected path arcs and responsive tooltips without hefty mapping libraries.
- **No Analytics or Tracking**: All fonts (Instrument Serif, Inter, JetBrains Mono) are self-hosted in WOFF2 format, and the site loads no analytics or tracking scripts. The only third-party request on the site is the Font Awesome 6.5.0 icon stylesheet from cdnjs, loaded by the two privacy pages (`privacy.html` and `lifeos-privacy.html`); `index.html` itself makes no third-party requests.

## Features

- **Sections Structure**: `00 Home`, `01 Chi sono / About`, `02 Progetti / Works`, `03 Percorso / Path`, `04 Volontariato / Outside`, `05 Mappa / Places`, `06 Contatti / Contact`, `07 Revisioni / Revisions`.
- **Real-Time Dual Theming**: Dark (`#08090b`) & Light (`#f3f1ec`) with instant pre-paint theme application to avoid flash of unstyled content (FOUC).
- **Instant Bilingual Switch (IT / EN)**: In-place text swap using `data-en` and `data-it` attributes without reloads or separate routing.
- **Command Palette (`⌘K` / `Ctrl+K`)**: Keyboard-driven fuzzy-search overlay to quickly jump to sections, filter projects, or copy contact info.
- **Accessible Motion**: Automatically respects `prefers-reduced-motion` across GSAP transitions, WebGL shaders, and React animations.
- **Contact Form**: Posts to the self-hosted backend at `form.mirconegri.com/contact`, with client-side validation, bot honeypot, and GDPR consent handling.

## Preview

Comparative preview of the sections across desktop and mobile devices (screenshots in `assets/`):

| Navmap Section | PC — Light Mode | PC — Dark Mode | Mobile — Dark Mode |
| :--- | :---: | :---: | :---: |
| **Hero** | ![Hero - PC Light](assets/hero_white.png) | ![Hero - PC Dark](assets/hero.gif) | ![Hero - Mobile Dark](assets/hero_mobile.png) |
| **01. About** | ![About - PC Light](assets/about_white.png) | ![About - PC Dark](assets/about.png) | ![About - Mobile Dark](assets/about_mobile.png) |
| **02. Projects** | ![Projects - PC Light](assets/projects_white.png) | ![Projects - PC Dark](assets/projects.png) | ![Projects - Mobile Dark](assets/projects_mobile.png) |
| **03. Education** | ![Education - PC Light](assets/education_white.png) | ![Education - PC Dark](assets/education.png) | ![Education - Mobile Dark](assets/education_mobile.png) |
| **04. Volunteering** | ![Volunteering - PC Light](assets/volunteering_white.png) | ![Volunteering - PC Dark](assets/volunteering.png) | ![Volunteering - Mobile Dark](assets/volunteering_mobile.png) |
| **05. Map** | ![Map - PC Light](assets/places_white.png) | ![Map - PC Dark](assets/places.png) | ![Map - Mobile Dark](assets/places_mobile.png) |
| **06. Contact** | ![Contact - PC Light](assets/contact_white.png) | ![Contact - PC Dark](assets/contact.png) | ![Contact - Mobile Dark](assets/contact_mobile.png) |

## Tech Stack

- **Language:** TypeScript 7 (`typescript` ^7.0.2 in `package.json`)
- **Build:** Vite 8 (build emits a single bundle into `js/`)
- **UI:** React 19 islands (React Bits components), semantic HTML5, custom CSS
- **Graphics:** Three.js + custom GLSL shaders, Canvas 2D
- **Motion:** GSAP 3 + Lenis
- **Tooling:** Biome (lint), Vitest (tests), `tsc` (typecheck)
- **Hosting:** Cloudflare Pages

## Project Structure

```
mirconegri.com/
├── index.html               # Main semantic document with localization attributes
├── privacy.html             # Site privacy policy
├── grazie.html              # Confirmation page after contact form submission
├── lifeos-privacy.html      # Privacy policy for the LifeOs app
├── package.json             # Project dependencies and build scripts
├── package-lock.json        # Locked dependency versions
├── tsconfig.json            # Strict TypeScript configuration
├── vite.config.ts           # Vite build config emitting bundle into js/
├── vitest.config.ts         # Vitest test configuration
├── biome.json               # Biome linter configuration
├── CONTRIBUTING.md          # Contribution guidelines
├── LICENSE                  # MIT license
│
├── css/
│   ├── tokens.css           # Design tokens: palette, spacing, type scale, z-index
│   ├── base.css             # CSS reset, base typography, grid layout primitives
│   ├── layout.css           # Page layout and sheet grid
│   ├── navbar.css           # Top navigation bar
│   ├── components.css       # Navigation, icon buttons, command palette, cards, forms
│   ├── sections.css         # Sheet compositions (Hero, Strata, Works, etc.)
│   ├── light-mode.css       # Light theme overrides
│   ├── motion.css           # Reveal animations and reduced-motion overrides
│   └── fonts.css            # Self-hosted @font-face declarations
│
├── src/
│   ├── main.tsx             # Application bootstrapper
│   ├── components/
│   │   ├── islands.tsx      # Mounts React components to data-island DOM targets
│   │   └── react-bits/      # SplitText, ProjectOrbit, CountUp, Magnet, SpotlightCard, DotGrid
│   └── lib/                 # Modules below; *.test.ts unit tests sit next to contact.ts, i18n.ts and theme.ts
│       ├── dom.ts           # Minimal typed DOM query and event helpers
│       ├── env.ts           # Math helpers (damp, lerp, clamp) and mobile device probe
│       ├── i18n.ts          # Localization manager (IT/EN)
│       ├── theme.ts         # Theme persistence and synchronization
│       ├── motion.ts        # GSAP ScrollTrigger and Lenis smooth scrolling
│       ├── strata.ts        # Custom WebGL2 noise sphere & 26k particle swarm
│       ├── terrain.ts       # Canvas 2D journey map renderer
│       ├── world-geo.ts     # Natural Earth 50m vector polygon coordinates
│       ├── palette.ts       # Fuzzy search and Command Palette logic
│       ├── contact.ts       # Contact form validation and async submission
│       └── sections.ts      # Scroll section rects and active sheet calculation
│
├── js/
│   ├── app.js               # Compiled client bundle (Vite)
│   └── react-bits.css       # Vendored styles for interactive islands
│
├── js-doc/
│   ├── orb.js               # Hand-written script for the document (privacy) pages
│   └── ui.js                # Hand-written UI script for the document pages
│
├── fonts/                   # Self-hosted WOFF2 fonts
│   ├── instrument-serif/
│   ├── inter/
│   └── jetbrains-mono/
│
├── scripts/
│   ├── fetch-fonts.mjs      # Downloads the self-hosted font files
│   └── fetch-reactbits.mjs  # Fetches the React Bits component sources
│
└── assets/
    ├── CV_Mirco_Negri.pdf   # Downloadable curriculum vitae
    ├── lifeos-icon.png      # Icon referenced by lifeos-privacy.html
    └── *.png / *.gif        # Documentation and preview screenshots
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 20.19+ or 22.12+ (the range Vite 8 supports)
- npm v10+

### Installation

```bash
git clone https://github.com/mirconegri/mirconegri.com.git
cd mirconegri.com
git checkout main
npm install
```

## Usage

| Command | Action |
|---|---|
| `npm run dev` | Rebuilds `js/app.js` in watch mode as files change |
| `npm run serve` | Starts the Vite dev server (`vite`) serving the repository root |
| `npm run build` | Compiles and optimizes production bundle into `js/` |
| `npm run typecheck` | Validates TypeScript types across `src/` (`tsc --noEmit`) |
| `npm run lint` | Runs [Biome](https://biomejs.dev/) static analysis |
| `npm test` | Runs unit tests with [Vitest](https://vitest.dev/) |

## Configuration and Environment

The live site is deployed from the `ascii-rebuild` branch, not from this one. What this branch's own files establish about the hosting model:

- `vite.config.ts` states that the host serves the repository root directly, so `npm run build` emits one flat bundle into `js/` instead of a hashed `dist/` tree, and the built `js/app.js` is committed to the repository.
- The build empties `js/`, which is why the hand-written scripts for the document pages live in `js-doc/`.
- No environment variables are required to build or run the site locally.

Whether Cloudflare Pages runs a build command for the deployed branch is a panel setting that cannot be verified from this repository; the committed bundle means the site works either way, as long as `npm run build` is run and `js/app.js` committed with any change to `src/`.

## Contributing

This is a personal website, but typo fixes and small improvements are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to contribute.

Maintained by **Mirco Negri** — Computer Science @ UniTrento.

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
