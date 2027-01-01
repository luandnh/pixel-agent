# Changelog

All notable changes to Pixel Agent will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2027-01-01

### Fixed
- **Sprite-sheet export no longer crops headgear.** `captureFrames('sheet')` rendered on a `24×32` canvas with `oy: 4`, cutting halos, crowns, cat-ears and the sprout prop. Sheet frames now use the same `24×46` grid as live rendering.
- **`HEADROOM` raised from 14 to 18px** (`24×46`). Crown + jump frames and halo + thinking clouds were drawing 1–3px above the top edge (17 clipped cases measured).
- **GIF palettes above 255 colors are quantized instead of truncated.** The old ramp loop could leave a half-built palette and map the rest of the pixels to index 1 (100% of pixels wrong on a 1600-color test), silently.
- **Studio no longer overflows horizontally.** `.studio-grid` used `1fr` (= `minmax(auto, 1fr)`), so the filmstrip's min-content width pushed the page wider than the viewport (1540px at 1440px). It is now `minmax(0, 1fr)` with `min-width: 0` cards; verified from 1440px down to 414px.
- **`state="walking"` works** (it was documented in the README/CHANGELOG but fell back to `idle`). `STATE_ALIASES` + `resolveStateAnim()` handle aliases and warn once on unknown states.
- **Invalid hex colors no longer turn black.** `normalizeHex()` validates input and falls back to `#6366f1`.
- Removed dead placeholder code from `src/layers/accessories.js`.

### Changed
- **Shared animation ticker**: all engines share one `requestAnimationFrame` loop instead of one loop per element; off-screen instances stop drawing via `IntersectionObserver`; `prefers-reduced-motion: reduce` renders a static frame; `paused` no longer keeps scheduling work.
- `scale` is clamped to 1–32 (`MAX_SCALE`); color ramps are memoized (bounded cache).
- Studio: `officeLoop` skips the whole 960×540 redraw while another tab is open or the page is hidden; speech bubbles are anchored above the full sprite box and carry a pointer; nameplates stay readable.
- Studio split into `studio/studio.css` + `studio/studio.js`; UI copy unified to English (`lang="en"`).
- Legacy v0.1 sprite pipeline, atlases and reference art moved to `legacy/` (unused at runtime).
- `package.json`: `exports` map, `types`, `files`, `npm test` script, version 0.3.0.

### Studio theme & branding
- **Studio reskinned to the portfolio / FivBuk editorial system**: warm paper `#faf8f3`, white cards with hairline `#e3ded3` rules, ink `#14181d`, one rust accent `#b8412b`, 18px card radii and 999px pills — replacing the old indigo dark UI. The pixel stage stays a dark ink plate so sprites keep their contrast.
- **Luân's otter/L mark** in the masthead (inline SVG, `studio/logo.svg` doubles as the favicon).
- **Self-hosted typography** matching luandnh.com: Newsreader (display), Be Vietnam Pro (UI), JetBrains Mono (metadata) — 6 woff2 subsets (latin + vietnamese, 86 KB, SIL OFL) in `studio/fonts/` with `studio/fonts.css`.
- **Author strip + footer**: name, role, location, links to luandnh.com, blog, GitHub, FivBuk, email; footer colophon with licence and type credits. `meta author` + `theme-color` added.
- Studio copy tightened (preset/layer labels, seed placeholder, `Skin Tone (7 shades)` — it showed 7 swatches under a "5-Tone" label), stage readout now says `24×28 grid + 18px headroom • N/12 layers • 5x → 120×230px`.
- All README screenshots regenerated from the light theme (hero, 9-state demo GIF, studio, gallery, office).
- Build output grows from 13 files / 165 KB to **22 files / 264 KB** (the six font files).

### Deployment
- `vercel.json` (framework *Other*, `node scripts/build-dist.mjs` → `dist/`, cache + security headers), `.vercelignore` and `scripts/build-dist.mjs` produce a 13-file / 165 KB runtime bundle (`npm run build`, `npm run preview`). Verified against the built output: studio loads with zero console errors, GIF export works, and `tests/`, `legacy/` and Markdown are not exposed (404).
- README / README.vi gained a **Deploying** section (Vercel dashboard + CLI, any static host).

### Documentation
- **README / README.vi rewritten** as a full reference: hero + studio screenshots + `agent-demo.gif` (all nine states animated, rendered by the engine), studio feature tour, complete attribute table, JavaScript API, `::part` styling, framework recipes, 12-layer table, 9-state table with FPS/frames/FX, export formats, measured performance numbers, accessibility, browser support, testing breakdown, FAQ and roadmap.
- `.github/workflows/ci.yml` badge and `tests passing` badge added to the README header.

### Added
- **Accessibility**: canvas `role="img"` + dynamic `aria-label`, `aria-live` speech bubble, `aria-pressed` layer toggles with visible ON/OFF badges, real `<label>` elements for every input, `prefers-reduced-motion` support.
- **Test suite** (`npm test`, zero dependencies, 26 tests): grid integrity and palette tokens, canvas bounds for every preset × pose × headgear × held item × state, GIF round-trip through an independent decoder, palette quantization, SVG/PNG export, shared ticker / visibility / reduced motion / state aliases.
- `types/index.d.ts` with declarations for the whole public API.
- GitHub Actions CI running `npm test` on Node 22.
- `encodeAnimatedGIFBytes()` and `quantizeFrames()` exported as DOM-free helpers.

## [0.2.0] - 2027-01-01

### Added
- **Modular 12-Layer Pixel Engine**: Pure `24×28` (+ `14px` FX headroom) chibi RPG sprite compositor with hue-shifted 16-bit 5-shade color ramps, 8 presets, and deterministic seed generation (`generateAgentFromSeed`).
- **`<pixel-agent>` Web Component**: Zero-dependency, SSR-safe custom element supporting presets, modular layer attributes, deterministic seeds, animation states (`idle`, `walking`, `working`, `thinking`, `celebrate`, `alert`, `error`, `sleeping`), and speech bubbles.
- **Modular Studio (`index.html`)**: Interactive character builder, Exploded 12-Layer Inspector, Infinite Seed Gallery, and Virtual Office stage.
- **Multi-Format Exporter**: Client-side export to Animated GIF89a, PNG Sprite Sheet, crisp Pixel Vector SVG, and JSON config.
