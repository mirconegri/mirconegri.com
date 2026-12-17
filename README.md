# [mirconegri.com](https://mirconegri.com)

[![Language](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20JS-orange?style=for-the-badge)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![Three.js](https://img.shields.io/badge/Library-Three.js-black?style=for-the-badge&logo=three.js)](https://threejs.org/)
[![Deploy](https://img.shields.io/badge/Deploy-Cloudflare%20Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

A modern, bilingual, interactive personal portfolio — built with HTML, CSS, and vanilla JavaScript, with no framework, no build step, and no bundler. The only external code is loaded from CDNs with Subresource Integrity hashes: Three.js r128 (with OrbitControls) for the 3D hero and Font Awesome 6.5.0 for icons.

> **Branch note:** this is the archived first version of the site. The live site at [mirconegri.com](https://mirconegri.com) is built from the `ascii-rebuild` branch; pushes to `first-version` do not deploy anything.

Most interactive features — the aurora background, the command palette, the world map, the film grain overlay — are implemented from first principles in vanilla JavaScript, with no npm packages to install and no build step.

## Table of Contents

- [Preview](#preview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Design Tokens](#design-tokens)
- [Design Decisions](#design-decisions)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Usage](#usage)
- [Configuration and Environment](#configuration-and-environment)
- [Contributing](#contributing)
- [License](#license)

## Preview

| Section | Dark | Light |
|:--|:--:|:--:|
| **Hero** | ![Hero Dark](assets/hero.gif) | ![Hero Light](assets/hero_white.png) |
| **Projects** | ![Projects Dark](assets/projects.png) | ![Projects Light](assets/projects_white.png) |
| **Education** | ![Education Dark](assets/education.png) | ![Education Light](assets/education_white.png) |
| **Volunteering** | ![Volunteering Dark](assets/volunteering.png) | ![Volunteering Light](assets/volunteering_white.png) |
| **Places** | ![Places Dark](assets/places.png) | ![Places Light](assets/places_white.png) |
| **Contact** | ![Contact Dark](assets/contact.png) | ![Contact Light](assets/contact_white.png) |
| **Changelog** | ![Changelog Dark](assets/changelog.png) | ![Changelog Light](assets/changelog_white.png) |
| **About** | ![About Dark](assets/about.png) | ![About Light](assets/about_white.png) |
| **Privacy** | ![Privacy Dark](assets/privacy.png) | ![Privacy Light](assets/privacy_white.png) |

## Features

- Light and dark mode with fluid transition, persisted via `localStorage` (`mn:theme`, applied before first paint)
- Bilingual (Italian / English) toggle without page reload — driven by `data-it` / `data-en` attributes on every text node, with no separate page or route per language
- Aurora canvas background — real-time 2D canvas animation with drifting color blobs that adapt to the active theme via composite blend modes
- 3D wireframe icosahedron in the hero section built with Three.js, tracking mouse movement
- Morphing cursor orb — a custom element that follows the pointer and continuously morphs its border-radius and hue
- 3D tilt cards — vanilla JS perspective transforms on project and volunteer cards based on mouse coordinates
- Scroll-reveal animations via Intersection Observers, animated top progress bar, and a navbar that hides on downward scroll
- Film grain overlay — SVG noise texture animated purely in CSS, zero canvas cost
- Command palette (⌘K) — fuzzy-searchable navigation and quick actions: jump to section, toggle theme or language, copy email, open project links
- Interactive world map — custom Canvas 2D implementation with Natural Earth-derived borders, hoverable countries, and pinned locations (home, university, trips, scout routes)
- Fully responsive — custom mobile menu, fluid CSS grid, and `clamp()`-based typography
- Contact form via self-hosted backend with a required privacy-policy consent checkbox
- Confirmation page (`grazie.html`) shown after the contact form is submitted
- Privacy policy pages for both the site (`privacy.html`) and the companion LifeOS app (`lifeos-privacy.html`), both bilingual

> **Work in progress:** `js/scrollytelling.js` implements a Three.js + GSAP ScrollTrigger fly-through sequence with a `DEBUG_MODE` waypoint editor. This script is not currently loaded by `index.html` and depends on `house.glb` plus GSAP/ScrollTrigger/GLTFLoader CDN scripts that are not yet wired in. It is an unfinished feature, not active functionality.

## Tech Stack

- **Markup:** HTML5 with `data-it` / `data-en` localization attributes
- **Styling:** CSS3 — custom properties, grid, flexbox, `clamp()`, responsive breakpoints
- **Scripting:** Vanilla JavaScript — Intersection Observers, Canvas 2D, `localStorage` (theme persistence)
- **3D:** Three.js r128 via CDN (cdnjs, with the OrbitControls example script from unpkg; both pinned with SRI hashes)
- **Icons:** Font Awesome 6.5.0 via CDN (cdnjs, pinned with an SRI hash)
- **Typography:** Self-hosted Inter and JetBrains Mono via `@font-face` — migrated from Google Fonts to avoid transmitting visitor IP addresses to Google's servers, as noted in the site's own Privacy Policy
- **Forms:** Self-hosted backend at `form.mirconegri.com` (contact form backend — no third-party service)
- **Hosting:** Cloudflare Pages serves the `ascii-rebuild` branch as the live site; this `first-version` branch is archived and is not deployed

> Two scripts in `js/` are not loaded by `index.html`: `scrollytelling.js` (see the work-in-progress note under Features) and `intro.js`, a first-visit intro overlay whose `#intro-overlay` markup is not present in the page. Both are unfinished features kept for reference, not active functionality.

## Design Tokens

Defined in `css/tokens.css` and consumed as CSS custom properties throughout:

| Token | Dark | Light |
|---|---|---|
| Base background | `#07070A` | `#F8F8FB` |
| Surface | `#0D0D12` | `#F1F2F7` |
| Primary text | `#F5F7FA` | `#0F172A` |
| Accent — purple | `#7c3aed` | `#7c3aed` |
| Accent — indigo | `#4f46e5` | `#4f46e5` |
| Accent — cyan | `#06b6d4` | `#06b6d4` |

## Design Decisions

**Why no framework or bundler?** A portfolio site is a document with progressive enhancement, not an application. Adding React or Vue would mean shipping a runtime, a virtual DOM, and a hydration cost for what is ultimately a set of static sections. Vanilla JS with Intersection Observers and CSS custom properties achieves everything the design requires with a fraction of the payload and zero build-time complexity.

**Why self-host fonts?** Google Fonts embeds a tracking pixel that transmits the visitor's IP address to Google's servers on every page load. For a site that includes its own Privacy Policy and explicitly describes its data handling, using Google Fonts would be a direct contradiction. Self-hosting via `@font-face` adds two HTTP requests (woff2 files, cached after first load) with no privacy tradeoff.

**Why Cloudflare Pages over GitHub Pages?** Cloudflare Pages provides an automatic global CDN, edge caching, and HTTPS with no configuration — the same outcome as GitHub Pages but with better latency internationally, which matters for a portfolio viewed by recruiters across different regions.

**Why a custom Canvas 2D world map instead of Leaflet?** Leaflet is a feature-rich mapping library designed for interactive GIS applications with tile layers, zoom controls, and marker clusters. The use case here is a decorative, non-navigable map showing a handful of personal pins. Loading Leaflet plus a tile provider for this would add a large script and many tile requests for a purely aesthetic element. The custom Canvas implementation in `js/map.js` (287 lines, with the Natural Earth-derived border data embedded in the file) does the same visual job with no network requests at all.

## Project Structure

```
mirconegri.com/
├── index.html
├── grazie.html                   # Confirmation page after contact form submission
├── privacy.html                  # Privacy policy for this site
├── lifeos-privacy.html           # Privacy policy for the LifeOS companion app
├── LICENSE
├── css/
│   ├── tokens.css                # Design tokens, theme variables, reset
│   ├── light-mode.css            # Light theme overrides
│   ├── layout.css                # Scroll progress bar, aurora canvas, sections, footer
│   ├── navbar.css                # Fixed navbar and mobile menu
│   ├── hero.css                  # Hero section and CTA buttons
│   ├── sections.css              # All content sections
│   ├── fonts.css                 # Self-hosted @font-face declarations
│   └── extras.css                # Film grain, intro screen, command palette
├── js/
│   ├── aurora.js                 # Animated gradient blob background
│   ├── threejs-hero.js           # 3D wireframe icosahedron
│   ├── orb.js                    # Cursor-following morphing orb
│   ├── ui.js                     # Navbar, theme/language toggle, scroll reveal, card tilt
│   ├── intro.js                  # Not loaded — intro overlay markup absent (see Tech Stack note)
│   ├── grain.js                  # Film grain overlay injection
│   ├── map.js                    # Custom Canvas 2D world map
│   ├── palette.js                # Command palette
│   └── scrollytelling.js         # Not loaded — see Features note above
├── fonts/
│   ├── inter/                    # woff2 files referenced by fonts.css
│   └── jetbrains-mono/           # woff2 files referenced by fonts.css
└── assets/
    ├── CV_Mirco_Negri.pdf        # Linked by the hero "Download CV" button
    ├── lifeos-icon.png           # Referenced by lifeos-privacy.html
    └── ...                       # Preview screenshots and GIFs used in this README
```

## Getting Started

### Prerequisites

- Any modern browser
- A local HTTP server is optional but recommended to avoid any `file://` protocol restrictions

### Installation

```bash
git clone https://github.com/mirconegri/mirconegri.com.git
cd mirconegri.com
git checkout first-version
python3 -m http.server 8000
# then open http://localhost:8000
```

No build step, no `npm install`, no compilation.

## Usage

- **Live:** [mirconegri.com](https://mirconegri.com) — served from the `ascii-rebuild` branch, not this one
- **Local:** serve this branch with a local server as shown above

This branch is the archived first version of the site. Cloudflare Pages deploys the `ascii-rebuild` branch; pushes to `first-version` do not change the live site.

## Configuration and Environment

No `.env` file and no build-time environment variables. The only runtime integration points are:

| Item | Location | Notes |
|---|---|---|
| Self-hosted form endpoint | `index.html` — `<form action="https://form.mirconegri.com/contact">` | Points to the author's own backend — replace the endpoint to reuse the form |
| CV file | `assets/CV_Mirco_Negri.pdf` | Linked by the hero "Download CV" button — replace with your own file at this path |
| LifeOS icon | `assets/lifeos-icon.png` | Referenced by `lifeos-privacy.html` |

## Contributing

This is a personal portfolio, but bug reports and suggestions are welcome:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes with a clear message
4. Open a Pull Request

For broken links or layout issues, open an [Issue](https://github.com/mirconegri/mirconegri.com/issues).

### Author

**Mirco Negri** — Computer Science @ UniTrento

[![Portfolio](https://img.shields.io/badge/Portfolio-00599C?style=for-the-badge&logo=globe&logoColor=white)](https://mirconegri.com)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mirconegri)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mirco-negri-263810225)
[![Gmail](https://img.shields.io/badge/Gmail-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:mirconegri06@gmail.com)

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
