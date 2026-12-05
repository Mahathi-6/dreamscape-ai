# DreamScape AI

A cinematic, dark-fantasy website for recording dreams, reading their patterns, browsing dream artwork, and turning fragments into stories. Built with **semantic HTML5, modern CSS, and vanilla JavaScript** — no frameworks, no build step, no chart libraries, and no external APIs.

The product is deliberately **local-first**: every dream, like, story, and preference lives in the browser's `localStorage`. Nothing is uploaded.

---

## The seven pages

| Page | File | Purpose |
| --- | --- | --- |
| Home | `index.html` | Cinematic landing page: hero portal, animated statistics, feature bento, process, featured dreams, testimonials, FAQ, newsletter |
| Dream Journal | `dream-journal.html` | Add, edit, favourite, delete, search, sort, and filter dreams; local archive with live stats |
| Dream Analytics | `analytics.html` | Live SVG/canvas dashboard: category donut, 8-week frequency chart, mood bars, recurring symbols, lucidity gauge, insights, JSON export |
| Dream Gallery | `gallery.html` | Filterable masonry gallery with hover states, likes, and a keyboard-accessible lightbox |
| Story Studio | `story-generator.html` | Procedural story generation with genre/tone/length controls, journal import, copy, download, and history |
| About | `about.html` | Studio story, values, timeline, team, and recognition |
| Contact | `contact.html` | Validated contact form, studio details, support FAQ |

All pages share one header, mobile menu, appearance panel, footer, loader, cursor, starfield, and toast system.

---

## Running the site

There is no install or compile step. Open `index.html` directly, or serve the folder for the most reliable storage behaviour:

```powershell
# From the DreamScapeAI folder
python -m http.server 8000
# then open http://localhost:8000
```

Or with Node:

```powershell
npx serve .
```

A local server is recommended because some browsers treat each `file://` document as a separate storage origin. The site works from `file://` too, but journal data may not be shared consistently between pages.

---

## Folder structure

```
DreamScapeAI/
├── index.html                  # Home
├── dream-journal.html          # Journal
├── analytics.html              # Analytics
├── gallery.html                # Gallery
├── story-generator.html        # Story Studio
├── about.html                  # About
├── contact.html                # Contact
├── robots.txt
├── sitemap.xml
├── site.webmanifest
├── css/
│   └── style.css               # Design tokens, layout, components, responsive + print
├── js/
│   └── script.js               # Shared engine + guarded page modules
└── assets/
    ├── backgrounds/nebula.svg
    ├── icons/                  # favicon, logo mark, spark, apple-touch-icon
    └── images/                 # 12 gallery artworks, 3 featured dreams, atlas, story cover, OG cover
```

---

## Architecture

### `css/style.css`

One stylesheet organised into numbered sections:

1. Design tokens and themes
2. Reset and base
3. Typography and utilities
4. Atmosphere (aurora blobs, starfield, grain, vignette)
5. Buttons, chips, controls
6. Header and navigation
7. Hero and portal
8. Marquee and statistics
9. Home sections
10. Page headers and shared panels
11. Journal
12. Analytics
13. Gallery and lightbox
14. Story Studio
15. About
16. Contact
17. Footer
18. Appearance panel, toasts, scroll UI
19. Responsive breakpoints
20. Reduced motion and print

Theming is driven by CSS custom properties on `<html>`:

- `data-theme="dark"` — **Midnight** (default)
- `data-theme="light"` — **Lumen**
- `data-accent="violet"` (default), `ocean`, `rose`, `jade`

The chosen theme and accent are written to `localStorage` by a tiny pre-paint script in every `<head>`, so there is no flash of the wrong theme on load.

### `js/script.js`

A single IIFE with small utilities (storage wrapper, escaping, dates, seeded random) and isolated modules:

| Module | Responsibility |
| --- | --- |
| Loader | Progress bar, percentage, first-visit behaviour |
| Appearance | Theme/accent switching, panel open/close, persistence |
| Starfield | Canvas particle field with reduced-motion and DPR handling |
| Pointer FX | Custom dot/ring cursor, pointer glow, touch guards |
| Chrome | Sticky header, scroll progress, mobile menu, back-to-top, active nav |
| Reveal / Counters / Tilt | IntersectionObserver reveals, animated counters, 3D card tilt, spotlight |
| FAQ / Quotes / Newsletter | Accordion, testimonial carousel, validated newsletter |
| Journal | Seed data, CRUD, validation, search, sort, category filters, favourites |
| Analytics | Live donut, area chart, mood bars, keyword cloud, gauge, insights, export |
| Gallery | 12 works, filters, likes, dialog-based lightbox, keyboard navigation |
| Story Studio | Procedural narrative engine, progress, copy, download, history |
| Contact | Field validation, local confirmation, success focus management |

Page modules only initialise when `document.body.dataset.page` matches:

```
home · journal · analytics · gallery · story · about · contact
```

This keeps one cached script serving all seven pages.

### Data model (`localStorage`)

| Key | Contents |
| --- | --- |
| `dreamscape.journal.v1` | Array of dream entries |
| `dreamscape.galleryLikes.v1` | Map of liked artwork IDs |
| `dreamscape.stories.v1` | Last six generated stories |
| `dreamscape.theme` | `dark` or `light` |
| `dreamscape.accent` | `violet`, `ocean`, `rose`, or `jade` |
| `dreamscape.seen` | Loader first-visit flag |

A dream entry looks like:

```json
{
  "id": "…",
  "title": "The Library Beneath the Sea",
  "date": "2026-12-04",
  "category": "Lucid",
  "mood": "awe",
  "lucidity": 5,
  "tags": ["ocean", "library", "breath"],
  "body": "…",
  "favorite": false,
  "createdAt": "2026-12-04T07:12:00.000Z"
}
```

On first load the journal seeds eight realistic sample dreams across six categories and seven moods, so the analytics page has something meaningful to display immediately.

---

## Features

- **Cinematic atmosphere** — aurora gradients, canvas starfield, shooting stars, grain, vignette, pointer glow, custom cursor.
- **Purposeful motion** — loader, scroll reveals, stagger, parallax, tilt, counters, breathing portal, marquee.
- **Glassmorphism** — layered translucent panels with theme-aware borders, shadows, and spotlight hover.
- **Journal** — full local CRUD, inline validation, favourite toggle, debounced search, four sort modes, category chips with counts.
- **Analytics** — all charts computed live from the journal; no chart library. Donut, area chart, mood bars, keyword cloud, conic-gradient gauge, insight cards, JSON export.
- **Gallery** — 12 original SVG dreamscapes, category filters, like persistence, lightbox with previous/next, Escape/arrow-key support, body scroll lock.
- **Story Studio** — deterministic seeded generation, five genres, three tones, three lengths, prompt starters, journal import, copy, download, local history.
- **Contact** — accessible validation, character counter, consent handling, locally generated confirmation with focus management.
- **Appearance** — Midnight/Lumen themes and four accent auras, persisted across pages.
- **Accessibility** — skip link, semantic landmarks, labelled controls, `aria-current`, `aria-pressed`, `aria-expanded`, live regions, focus-visible styles, keyboard-operable dialogs and menus, reduced-motion support.
- **SEO** — unique titles/descriptions/canonicals, Open Graph + Twitter cards, JSON-LD, sitemap, robots, web manifest, PNG social image.
- **Performance** — one CSS file, one deferred JS file, local SVG artwork, lazy-loaded images, no third-party runtime dependencies. Google Fonts is the only external request.
- **Responsive** — verified with no horizontal scrolling at 390, 768, 1024, 1280, and 1440 px.

---

## Customising

- **Colours / theme:** edit the custom properties at the top of `css/style.css` (`:root`, `html[data-theme="light"]`, and the `data-accent` blocks).
- **Fonts:** the site uses **Sora** + **Instrument Serif** from Google Fonts, with system fallbacks. Replace the `<link>` in each `<head>` and the `--font-sans` / `--font-serif` tokens.
- **Journal seeds:** edit `seedDreams()` in `js/script.js`. Seeds are only written when the journal key does not exist yet.
- **Gallery works:** edit the `works` array in `initGallery()`. Each entry supplies its SVG path, dimensions, category, story, and starting likes.
- **Story engine:** edit the `settings`, `companions`, `objects`, `genreMiddles`, `toneLines`, and `titlePatterns` tables in `initStoryStudio()`.
- **Copy:** all page content lives in the HTML files; the header/footer chrome is duplicated intentionally to keep the site dependency-free.

---

## Notes

- This is a **concept site**. The 2035 branding, testimonials, awards, and studio details are fictional.
- The Story Studio does **not** call an AI service. It uses a deterministic local narrative engine so the demo is private, fast, and reproducible.
- The contact form does **not** submit to a server. It validates locally and shows a confirmation.
- Fonts load from Google Fonts; all artwork is original SVG generated for this project and stored locally.
- All data is per-browser. Clearing site data removes the journal, likes, stories, and appearance preferences.

---

## Verification performed

- `node --check js/script.js` — syntax clean.
- Headless Edge smoke test across all seven pages — **zero runtime exceptions or console errors**.
- Exercised journal add/search/filter/favourite, analytics rendering, gallery filter/lightbox/like, story generation/history, contact validation/success, mobile menu, appearance switching, FAQ, and newsletter.
- Static audit — all internal links, assets, anchors, and ARIA ID references resolve; no duplicate IDs; one `<h1>` and one `<main>` per page; unique titles/canonicals.
- Layout audit — no horizontal scroll at five breakpoints; grids collapse correctly; mobile menu and appearance panel behave.
