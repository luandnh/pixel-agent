# AGENTS.md

Pixel Agent is a zero-dependency, pure ES module 16-bit Chibi RPG pixel-art engine and `<pixel-agent>` Web Component.

## Setup and commands

```bash
npm run dev   # starts python3 -m http.server 8765
npm test      # node --test (no dependencies)
```

No bundler or npm install is required. All source modules in `src/` are native ES modules loaded directly by the browser.
The studio UI lives in `studio/studio.css` + `studio/studio.js`; `index.html` is only the shell.

## Architecture notes

- **Canvas grid**: Every character is composited onto a `24×28` base pixel grid with `18px` of top FX headroom (`24×46` total), rendered at crisp integer scale (`image-rendering: pixelated`). `HEADROOM = 18` is the measured worst case (crown + jump frame, halo + thinking cloud) — do not lower it without updating `tests/bounds.test.mjs`.
- **Color ramps** (`src/palette.js`): Generates 5-shade hue-shifted 16-bit ramps (cooler shadows, warmer highlights, tinted dark outlines) from any hex color, plus deterministic PRNG helpers for seed-based characters.
- **12-layer Z-order** (`src/modular-engine.js`, `src/layers/*.js`):
  - `body-poses.js`: chibi head, torso, arms, legs, and shoes across poses (`front`, `walk-a`, `walk-pass`, `walk-b`, `work-a`, `work-b`, `react`).
  - `hair.js`: 8 hairstyles split into back-hair, front-bangs, and side-profile layers.
  - `outfits.js`: 7 outfits (`hoodie`, `sweater`, `jacket`, `shirt`, `overalls`, `labcoat`, `robe`).
  - `face.js`: 5 eye styles + state-driven expressions (`blink`, `^ ^`, `surprised`, `X X`, `Zzz`).
  - `accessories.js`: 3 independent slots (`faceAcc`, `headgear`, `heldItem`).
  - `fx.js`: ground shadow, mini laptop, thinking dots, check + confetti, `!`, `X`, `Zzz`.
- **Web Component** (`src/pixel-agent.js`): SSR-safe `<pixel-agent>` custom element + `PixelAgentEngine`. All instances share ONE `requestAnimationFrame` ticker, pause drawing off-screen via IntersectionObserver, and respect `prefers-reduced-motion`.
- **States**: canonical states live in `STATE_ANIMATIONS`; `STATE_ALIASES` maps legacy names (`walking` → `walk-right`) and `resolveStateAnim()` warns once on unknown values.
- **Exporter** (`src/exporter.js`): Pure client-side GIF89a, PNG sprite sheet, pixel-vector SVG, and JSON export. `encodeAnimatedGIFBytes()` and `quantizeFrames()` are DOM-free so tests can exercise them directly.
- **Tests** (`tests/`): `node:test` with `tests/helpers/mock-dom.mjs` (canvas stub) and `tests/helpers/gif-decoder.mjs` (independent decoder). Run `npm test` before every commit.

## Code style & commits

- Keep `src/` 100% zero-dependency and browser-native ESM.
- Follow Conventional Commits (`feat`, `fix`, `refactor`, `docs`, `chore`).
- Keep `README.md` and `README.vi.md` in sync for user-facing changes.
- `legacy/` holds the old v0.1 sprite pipeline and reference art; nothing in `src/`, `studio/` or `index.html` may reference it.
