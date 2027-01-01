<h1 align="center">Pixel Agent</h1>

<p align="center">
  <strong>100% pure modular 16-bit chibi RPG pixel engine &amp; zero-dependency <code>&lt;pixel-agent&gt;</code> Web Component</strong><br/>
  Every pose, hairstyle, outfit, accessory and status effect is composited live from code on a 24×28 grid — no sprite sheets, no build step, no npm dependencies.
</p>

<p align="center">
  <a href="https://github.com/luandnh/pixel-agent/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-yellow.svg" alt="License: MIT"/></a>
  <a href="https://github.com/luandnh/pixel-agent/actions/workflows/ci.yml"><img src="https://github.com/luandnh/pixel-agent/actions/workflows/ci.yml/badge.svg" alt="CI"/></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen.svg" alt="Zero Dependencies"/>
  <img src="https://img.shields.io/badge/canvas-24x28%2016--bit-blueviolet.svg" alt="24x28 16-bit"/>
  <img src="https://img.shields.io/badge/tests-26%20passing-success.svg" alt="26 tests"/>
</p>

<p align="center">
  <a href="https://pixel-agent-sandy.vercel.app"><strong>▶ Live studio — pixel-agent-sandy.vercel.app</strong></a>
  &nbsp;·&nbsp;
  <a href="README.vi.md">Đọc bằng tiếng Việt</a>
</p>

![Pixel Agent — eight built-in presets, eight of nine states, zero sprite images](docs/screenshots/presets.png)

![All nine animation states animating — idle, walk-right, walk-left, working, thinking, celebrate, alert, error, sleeping](docs/screenshots/agent-demo.gif)

<sub>All nine animation states, rendered live by the engine at 3× (24 frames, 2.4 s loop). Details in [Animation states](#animation-states).</sub>

## Contents

- [Why Pixel Agent](#why-pixel-agent)
- [Quick start](#quick-start)
- [Deploying](#deploying)
- [The studio](#the-studio)
- [Embedding `<pixel-agent>`](#embedding-pixel-agent)
- [Supported attributes](#supported-attributes)
- [JavaScript API](#javascript-api)
- [Styling the element](#styling-the-element)
- [Recipes](#recipes)
- [How the engine works](#how-the-engine-works)
- [Animation states](#animation-states)
- [Export formats](#export-formats)
- [Runtime behaviour & performance](#runtime-behaviour--performance)
- [Accessibility](#accessibility)
- [Browser support](#browser-support)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Legacy](#legacy)
- [FAQ](#faq)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Why Pixel Agent

- **Zero sprite assets.** No sprite sheets, atlases or image files. Every character is assembled live from 12 procedural pixel layers at crisp integer scale, so it stays sharp at 3×, 5× or 8× with `image-rendering: pixelated`. (The studio page does self-host three small text webfonts — see below — but the engine itself needs nothing but `src/`.)
- **Hue-shifted 16-bit ramps.** Give it any hex color and `src/palette.js` derives a 5-shade ramp (warmer highlights, cooler shadows, tinted outline) instead of dull black/white shading. Invalid colors fall back to a safe default instead of turning black.
- **Infinite deterministic agents.** Eight curated presets, free per-layer customization, or a `seed` string (agent id, session name, hostname) that always produces the same character.
- **Fits existing stacks.** A standard custom element: plain HTML, React, Next.js, Vue, Svelte, Electron, Tauri, browser extensions.
- **Quiet at scale.** All instances share one `requestAnimationFrame` loop, off-screen instances stop drawing through `IntersectionObserver`, and `prefers-reduced-motion: reduce` renders one static frame.
- **Ships its own exporters.** Animated GIF89a (pure-JS LZW), PNG sprite sheet, pixel-vector SVG and JSON — all generated in the browser.
- **Tested, not just demoed.** 26 `node:test` tests with a mock canvas and an independent GIF decoder run in CI on Node 22.

## Quick start

No `npm install`, no bundler, no build step — the modules are plain ES modules loaded straight from disk.

```bash
npm run dev   # python3 -m http.server 8765  →  http://localhost:8765
npm test      # node --test                   →  26 tests, zero dependencies
```

## Deploying

The studio is a static site — no server, no runtime build step:

```bash
npm run build     # → dist/  (index.html, studio/, src/, robots.txt — 22 files, 264 KB)
npm run preview   # build + serve dist/ on http://localhost:8765
```

**Vercel.** The studio is live at **[pixel-agent-sandy.vercel.app](https://pixel-agent-sandy.vercel.app)** (deployed with `vercel --prod`). `vercel.json` is checked in, so importing this repo in the Vercel dashboard works with the defaults (framework *Other*, build command `node scripts/build-dist.mjs`, output `dist/`), or deploy from the CLI:

```bash
npx vercel          # preview deployment
npx vercel --prod   # production
```

`.vercelignore` keeps `tests/`, `legacy/`, `docs/`, `types/` and Markdown out of the upload, so the deployment only serves the 22 runtime files. Verified against the built output: `/tests/...`, `/legacy/...` and `/README.md` return 404 while `/`, `/studio/*` and `/src/*` return 200.

**Any static host** works the same way — point it at `dist/` after `npm run build`: nginx, Cloudflare Pages, GitHub Pages, S3 + CDN. The only requirement is that `.js` files are served with a JavaScript MIME type, which every mainstream host does.

## The studio

`index.html` is a three-tab workbench built on the same engine the library exposes. It wears the same paper-editorial skin as [luandnh.com](https://luandnh.com) and FivBuk — warm paper `#faf8f3`, ink `#14181d`, a single rust accent `#b8412b`, Newsreader display serif + Be Vietnam Pro UI sans + JetBrains Mono metadata (self-hosted, latin + vietnamese subsets) — and carries Luân's otter/L mark in the masthead.

| Composer & layer inspector | Seed gallery |
| --- | --- |
| [![Modular studio](docs/screenshots/studio.png)](docs/screenshots/studio.png) | [![Seed gallery](docs/screenshots/gallery.png)](docs/screenshots/gallery.png) |
| Pick a preset, type a seed, or tune all 12 layers; the exploded stack inspector toggles layers live; a 13-frame pose strip re-renders on every change; export buttons produce GIF / PNG / SVG / JSON. | 16 deterministic agents generated from a prefix, switchable state-by-state; click any card to move it into the composer. |

| Virtual office |
| --- |
| ![Virtual office](docs/screenshots/office.png) |
| Six live agents in a 320×180 y-sorted room with six scenarios (Sprint Coding, Deep Research, Ship Release, Prod Alert, Nap / Break, Free Roam), click-to-ping bubbles and drop-in dashboard widgets. |

## Embedding `<pixel-agent>`

```html
<script type="module" src="./src/pixel-agent.js"></script>

<!-- 1. Use a built-in preset -->
<pixel-agent
  preset="dev-headphones"
  state="working"
  scale="4"
  bubble="Analyzing repository...">
</pixel-agent>

<!-- 2. Compose custom modular layers -->
<pixel-agent
  skin="warm"
  hair="spiky"
  hair-color="#8b5cf6"
  eyes="sparkle"
  outfit="robe"
  outfit-color="#4f63e7"
  face-acc="round-glasses"
  headgear="halo"
  held-item="wand"
  state="celebrate"
  scale="4">
</pixel-agent>

<!-- 3. Deterministically generate an agent from any seed -->
<pixel-agent
  seed="research-agent-07"
  state="thinking"
  scale="4">
</pixel-agent>
```

Explicit layer attributes always win over `preset` and `seed`, so you can start from a preset and override one thing (`preset="lead-silver" hair-color="#3b82f6"`).

If you install the package locally (`npm pack` or a `file:` dependency), the `exports` map gives you:

```js
import 'pixel-agent';                       // registers <pixel-agent>
import { PixelAgentEngine } from 'pixel-agent';
import { renderModularAgent } from 'pixel-agent/engine';
import { exportAnimatedGIF } from 'pixel-agent/exporter';
import { makeHueShiftedRamp } from 'pixel-agent/palette';
```

> The package is currently `private: true` (not published to npm). Folder installs, `npm pack` and direct ESM imports all work; publish it after claiming the name.

## Supported attributes

| Attribute | Values / description |
| --- | --- |
| `preset` | `dev-headphones`, `coder-green`, `scholar-glasses`, `explorer-hat`, `lead-silver`, `chill-pink`, `cyber-mage`, `lab-scientist` |
| `seed` | Any string. Deterministic — the same seed always yields the same character |
| `skin` | `porcelain`, `fair`, `warm`, `golden`, `tan`, `bronze`, `deep` |
| `hair` / `hair-color` | `messy`, `neat`, `spiky`, `bob`, `long`, `parted`, `ponytail`, `curly` + hex color |
| `eyes` / `iris-color` | `classic`, `sparkle`, `calm`, `focused`, `cheerful` + hex color |
| `outfit` / `outfit-color` | `hoodie`, `sweater`, `jacket`, `shirt`, `overalls`, `labcoat`, `robe` + hex color |
| `pants-color` / `shoes-color` | Hex colors |
| `face-acc` | `none`, `glasses`, `round-glasses`, `shades`, `bandaid` |
| `headgear` | `none`, `headphones`, `straw-hat`, `cap`, `beanie`, `crown`, `halo`, `cat-ears` |
| `held-item` | `none`, `book`, `badge`, `coffee`, `wand`, `sprout` |
| `state` | `idle`, `walk-right`, `walk-left`, `working`, `thinking`, `celebrate`, `alert`, `error`, `sleeping`. Alias `walking` → `walk-right`; unknown values fall back to `idle` with one console warning |
| `scale` | Integer pixel scale, clamped to 1–32 (default `5` → 120×230 px) |
| `fps-multiplier` | Animation speed multiplier (default `1`) |
| `bubble` | Speech bubble text. Rendered with `textContent` and announced through `aria-live="polite"` |
| `no-shadow`, `no-fx` | Boolean flags that disable the ground shadow or the status-FX layer |

Attribute changes are reactive: `el.setAttribute('state', 'error')`, `el.setState('working', 'Indexing…')` or `el.setVisibleLayers({ fx: false })` apply immediately.

## JavaScript API

```js
import {
  PixelAgentEngine,
  generateAgentFromSeed,
  renderModularAgent,
  renderIsolatedLayer,
  resolveStateAnim,
  CANVAS_W, CANVAS_H, HEADROOM,
  PRESET_CHARACTERS, STATE_ANIMATIONS, STATE_ALIASES,
} from './src/pixel-agent.js';

const engine = new PixelAgentEngine(canvas, {
  config: generateAgentFromSeed('research-agent-07'), // or PRESET_CHARACTERS['cyber-mage'].config
  state: 'thinking',
  scale: 4,
  fpsMultiplier: 1,
  showShadow: true,
  showFx: true,
});

engine.setOptions({ state: 'celebrate', fpsMultiplier: 1.5 });
engine.getResolvedState();            // 'celebrate' (aliases applied, unknown -> 'idle')
engine.getCurrentPose();              // 'react_0'
engine.captureFrames('state');        // current animation cycle, 24×46 canvases
engine.captureFrames('sheet');        // all 13 canonical poses, 24×46 (never cropped)
engine.captureFrames('single');       // current frame — used by the SVG exporter
engine.stop();                        // detach from the shared ticker (reversible with start())
engine.destroy();                     // stop + detach observer
```

Standalone helpers (no element needed):

| Function | Purpose |
| --- | --- |
| `renderModularAgent(ctx, options, pose, tick)` | Draw one pose on a `24×46` context |
| `renderIsolatedLayer(ctx, layerId, config, pose, state, tick)` | Draw a single layer (used by the layer inspector) |
| `generateAgentFromSeed(seed)` | Deterministic `AgentConfig` from any string |
| `resolveStateAnim(state)` | `{ state, anim, known }` — alias + fallback resolution |
| `makeHueShiftedRamp(hex)` | `{ h, l, m, d, o }` 5-shade ramp (memoized) |
| `encodeAnimatedGIFBytes(framesRGBA, w, h, fps)` | Pure GIF89a encoder, no DOM required |
| `quantizeFrames(framesRGBA)` | `{ palette, colorTableBits, indexedFrames, uniqueColors }` |

TypeScript declarations for the whole public surface live in [`types/index.d.ts`](types/index.d.ts).

## Styling the element

The shadow tree exposes two parts and leaks nothing else:

```css
pixel-agent::part(canvas) {
  border-radius: 10px;
  background: #101828;
  box-shadow: 0 6px 18px rgb(0 0 0 / 35%);
}

pixel-agent::part(bubble) {
  background: #0f172a;
  color: #e2e8f0;
  border-color: #38bdf8;
  font-family: ui-sans-serif, system-ui, sans-serif;
}
```

Sizing is controlled by `scale` (integer): the canvas is exactly `24 × scale` by `46 × scale` CSS pixels, which keeps every pixel square at any zoom.

## Recipes

**React / Next.js (client component)**

```tsx
'use client';

export function AgentChip({ seed, state = 'working', bubble }: { seed: string; state?: string; bubble?: string }) {
  return <pixel-agent seed={seed} state={state} scale={3} bubble={bubble} />;
}
```

The module is safe to import during SSR, but the element only draws in the browser: load `pixel-agent.js` (or `import 'pixel-agent'`) from a client component or `useEffect`.

**Svelte / Vue** — same thing: include the module script once (or import it in your client entry) and use `<pixel-agent ...>` as a normal tag; attribute updates are reactive on their own.

**Driving an agent from real events**

```js
const el = document.querySelector('pixel-agent');

events.on('run:start', () => el.setState('working', 'Running tests…'));
events.on('run:pass',  () => el.setState('celebrate', 'All 26 green'));
events.on('run:fail',  () => el.setState('error', 'Lint failed'));
events.on('idle',      () => el.setState('sleeping', ''));
```

**Rendering many agents cheaply**

```js
list.innerHTML = agents
  .map((a) => `<pixel-agent seed="${a.id}" state="${a.state}" scale="3"></pixel-agent>`)
  .join('');
```

Every tag joins the same animation loop and stops drawing when it scrolls out of view — dozens of chips in a list stay cheap.

**Rendering outside the browser**

```js
import { encodeAnimatedGIFBytes } from './src/exporter.js';
import { CANVAS_W, CANVAS_H } from './src/modular-engine.js';

// frames: one Uint8ClampedArray of RGBA pixels per frame, from any canvas implementation
const gif = encodeAnimatedGIFBytes(frames, CANVAS_W, CANVAS_H, 7);
```

## How the engine works

**Grid.** Every character is composited on a `24×28` logical grid with `18px` of headroom above it (`24×46` total) so crowns, halos, cat ears, held props and status FX never clip — including during the jump frames. The buffer renders at 1× and is blitted at an integer scale with `imageSmoothingEnabled = false`.

**12 layers, strict Z-order** (`LAYER_DEFS`):

| # | Layer | Source | What it draws |
| ---: | --- | --- | --- |
| 01 | `shadow` | `fx.js` | Ground shadow, shrinks when the character is airborne |
| 02 | `backHair` | `hair.js` | Hair behind the shoulders (`bob`, `long`, `ponytail`) |
| 03 | `legs` | `body-poses.js` | Pants and shoes per pose |
| 04 | `body` | `body-poses.js` | Neck, arms and hands (typing, swing, raise) |
| 05 | `outfit` | `outfits.js` | Base garment + outfit-specific detail overlay |
| 06 | `head` | `body-poses.js` | Chibi head, ears, blush (front and 3/4 side) |
| 07 | `face` | `face.js` | Eyes and mouth, state-driven expressions |
| 08 | `frontHair` | `hair.js` | Bangs and top hair, matched to front/side views |
| 09 | `faceAcc` | `accessories.js` | Glasses, round glasses, shades, cheek bandaid |
| 10 | `headgear` | `accessories.js` | Headphones, straw hat, cap, beanie, crown, halo, cat ears |
| 11 | `heldItem` | `accessories.js` | Book, badge, coffee mug, wand, head sprout |
| 12 | `fx` | `fx.js` | Laptop + code sparks, thought cloud, check + confetti, `!`, `X`, `Zzz` |

**Poses.** 13 canonical poses (`idle_0`, `idle_1`, `idle_blink`, `walk_right_0/1/2`, `walk_left_0/1/2`, `work_0/1`, `react_0/1`) drive 9 animation states; `walk_left_*` is the mirrored `walk_right_*`. Micro-kinematics are integer-only: 1px breathing, 1px pass-step lift, 2px react hop, 1px error shake — no subpixel blur.

**Color.** `makeHueShiftedRamp(hex)` converts any hex color into 5 tokens (`h` highlight, `l` light, `m` mid, `d` shadow, `o` outline), shifting highlights toward warm yellow and shadows toward indigo; white/silver hair gets a soft silver-slate outline instead of a dark one. Ramps are memoized (bounded cache), so per-frame color work is a map lookup.

**Seeds.** `generateAgentFromSeed('agent-42')` hashes the string (FNV-1a) into a Mulberry32 PRNG and picks skin, hair, hair color, eyes, outfit, outfit color, pants, shoes and three accessory slots — deterministic across reloads and machines.

**Presets.**

| Preset | Character | Role |
| --- | --- | --- |
| `dev-headphones` | Alex | Full-Stack Engineer |
| `coder-green` | Minh | Systems Architect |
| `scholar-glasses` | Linh | Knowledge Analyst |
| `explorer-hat` | Kai | Web Explorer |
| `lead-silver` | Nova | Orchestrator |
| `chill-pink` | Mika | UI / UX Designer |
| `cyber-mage` | Rune | Prompt Wizard |
| `lab-scientist` | Dr. Ada | Eval Scientist |

## Animation states

![Animation states strip](docs/screenshots/agent-demo.gif)

| State | FPS | Frames | Motion | FX |
| --- | ---: | --- | --- | --- |
| `idle` | 5 | `idle_0` ×5, `idle_1` ×2, `idle_blink` ×1 | 1px breathing + natural blink | Ground shadow |
| `walk-right` | 8 | `walk_right_0/1/2/1` | 4-step cycle, pass step lifts 1px | Ground shadow |
| `walk-left` | 8 | `walk_left_0/1/2/1` | Exact horizontal mirror | Ground shadow |
| `working` | 7 | `work_0/1` | Alternating typing hands + head bob | Mini laptop with pulsing screen + code sparks |
| `thinking` | 3 | `idle_0/1` | Slow breathing | Thought cloud with cycling dots |
| `celebrate` | 7 | `react_0/1/0/idle_0` | Arms up + hop | Green check badge + confetti |
| `alert` | 8 | `react_0/1` | Arms up + hop, wide eyes, open mouth | Yellow `!` sign |
| `error` | 8 | `react_0/0/idle_0` | ±1px shake, `X X` eyes | Red `X` badge |
| `sleeping` | 2 | `idle_blink` ×2, `idle_1` | Closed eyes, slow breath | Rising `Zzz` |

Aliases: `walking`/`walk` → `walk-right`, `work` → `working`, `think` → `thinking`, `sleep` → `sleeping`. Anything else resolves to `idle` and logs one warning per unknown value.

## Export formats

| Format | What you get | Notes |
| --- | --- | --- |
| **Animated GIF89a** | Current state's animation, 4× by default | Pure-JS LZW encoder, index 0 transparent, NETSCAPE loop, disposal 2, delay rounded to centiseconds (7 fps → 140 ms) |
| **PNG sprite sheet** | 13 canonical poses, transparent, 2× (`48×92` per frame) | Full `24×46` grid per frame so headgear is never cropped |
| **Pixel vector SVG** | Current frame, 8× | Horizontal run-length merged `<rect>`s, `shape-rendering="crispEdges"`, `rgba()` for translucent fills |
| **JSON** | Config + preset + state metadata | Handy for storing or re-hydrating a character |

Palette handling in the GIF encoder: exact (lossless) up to 255 distinct opaque colors — which covers every procedural character — and weighted median-cut quantization above that, instead of the silent truncation that used to corrupt high-color inputs.

```js
const [single] = el.engine.captureFrames('single');
exportPixelSVG(single, 'agent.svg', 8);
await exportSpriteSheetPNG(el.engine.captureFrames('sheet'), 'agent-sheet.png', 2);
exportAnimatedGIF(el.engine.captureFrames('state'), 7, 'agent.gif', 4);
```

## Runtime behaviour & performance

- **One ticker.** All `PixelAgentEngine` instances share a single `requestAnimationFrame` loop; adding a 50th agent adds no extra loop.
- **Visibility gate.** An `IntersectionObserver` marks off-screen canvases and skips drawing until they scroll back in.
- **Reduced motion.** With `prefers-reduced-motion: reduce` (or `respectReducedMotion: false` to opt out) the engine draws one frame and stops advancing; the toggle is live.
- **Coalesced config.** Layer defaults are merged once, color ramps are cached, and only frame changes trigger a redraw (idle redraws 5 times per second, not 60).

Measured on headless Chromium, no GPU, Node 22:

| Measurement | Value |
| --- | --- |
| `renderModularAgent` at 1× | 0.27 – 0.34 ms per frame |
| Render + 5× blit | ~0.71 ms per drawn frame |
| 21 idle agents (studio page) | ≈ 3.6% of one CPU core |
| Engine size (`src/`, 10 ESM files) | 97 KB raw / 24.7 KB gzipped |
| Studio page, cold load | 19 requests, 115 KB on the wire (brotli, fonts included) |

These are measurements, not guarantees — cost scales linearly with the number of visible agents and their FPS.

## Accessibility

- The inner `<canvas>` carries `role="img"` and a live `aria-label` ("Pixel agent Alex (Dev), state: working").
- Speech bubbles are `role="status" aria-live="polite"`, rendered with `textContent` — a bubble containing `<b>hi</b>` shows the literal text.
- `prefers-reduced-motion: reduce` disables frame advancement and the bubble entrance animation.
- The studio uses real `<label>` elements, `aria-pressed` layer toggles with visible ON/OFF badges, and labelled buttons throughout.

## Browser support

Any evergreen browser with ES modules, custom elements v1, Canvas 2D, `Blob`/`URL.createObjectURL` and `canvas.toBlob`: Chrome/Edge 90+, Firefox 90+, Safari 15+. `IntersectionObserver` and `matchMedia` are feature-detected, so environments without them still render (they simply never pause or reduce). No IE11 support.

## Project structure

```text
pixel-agent/
├── index.html                    # Studio shell (loads studio/fonts.css, studio/studio.css, studio/studio.js)
├── studio/
│   ├── studio.css                # Paper-editorial theme + studio UI styles
│   ├── fonts.css                 # @font-face for the three self-hosted families
│   ├── fonts/                    # Newsreader, Be Vietnam Pro, JetBrains Mono (woff2, OFL)
│   ├── logo.svg                  # Otter + L brand mark (also the favicon)
│   └── studio.js                 # Composer, layer inspector, seed gallery, virtual office
├── src/
│   ├── palette.js                # Hue-shifted 5-shade ramp generator (cached) + seeded PRNG
│   ├── modular-engine.js         # 12-layer compositor, 8 presets, state resolution, seeds
│   ├── pixel-agent.js            # <pixel-agent> element + PixelAgentEngine (shared ticker, SSR-safe)
│   ├── exporter.js               # GIF89a / PNG sheet / SVG / JSON exporters + quantizer
│   └── layers/
│       ├── body-poses.js         # Head, torso, arms, legs & shoes per pose
│       ├── hair.js               # 8 hairstyles (back, front, side)
│       ├── outfits.js            # 7 outfits
│       ├── face.js               # 5 eye styles + state expressions
│       ├── accessories.js        # Face Acc, Headgear, Held Prop
│       └── fx.js                 # Shadow, laptop, thought cloud, confetti, !, X, Zzz
├── tests/
│   ├── grid.test.mjs             # Grid integrity, palette tokens, counts, seeds, color parsing
│   ├── bounds.test.mjs           # Nothing ever drawn outside the 24×46 canvas
│   ├── exporter.test.mjs         # GIF round-trip, quantization, SVG, PNG geometry
│   ├── engine.test.mjs           # Shared ticker, visibility, reduced motion, state aliases
│   └── helpers/                  # Mock canvas 2D context + independent GIF decoder
├── types/index.d.ts              # Public API declarations
├── docs/
│   ├── MODULAR_STUDIO_BRIEF.md   # Original design brief (Vietnamese)
│   └── screenshots/              # README images, generated from the live studio
├── legacy/                       # v0.1 sprite-sheet pipeline, atlases, reference art
└── .github/workflows/ci.yml      # npm test on Node 22
```

## Testing

```bash
npm test
```

The suite runs on `node:test` with zero dependencies:

- **`grid.test.mjs`** — every layer grid is rectangular, only uses its documented palette tokens, and fits the 24px width; docs and preset counts match the code; 2,000 seeds produce valid layer ids only.
- **`bounds.test.mjs`** — renders every preset × pose, plus every headgear × held item × state frame, asserting **zero** fills outside the `24×46` canvas (this is what caught the old 14px headroom and the cropped sprite sheet).
- **`exporter.test.mjs`** — decodes the encoder's own GIF output with an independent decoder (`tests/helpers/gif-decoder.mjs`) and compares pixels; exercises dictionary overflow/clear codes with 16k pixels of 200-color noise; verifies median-cut quantization stays bounded above 255 colors; checks SVG run-length rects and PNG sheet geometry.
- **`engine.test.mjs`** — three engines schedule exactly one rAF loop; hidden engines stop advancing; reduced motion freezes the frame; `walking` maps to `walk-right`; unknown states warn once; `scale` is clamped; `captureFrames` keeps the full grid for all three scopes.

CI (`.github/workflows/ci.yml`) runs `npm test` on Node 22 for every push to `main` and every pull request.

## Legacy

`legacy/` keeps the v0.1 sprite-sheet toolchain: `pipeline/normalize_sprites.py` (needs `numpy` + `Pillow`), the atlases it produced, and the reference sheets the six presets were matched against. Nothing in `src/`, `studio/` or `index.html` references it — it is provenance, not runtime. See [`legacy/README.md`](legacy/README.md).

## FAQ

**Is it really 0 KB of assets?**
For the engine, yes — the only files it needs at runtime are the ES modules in `src/` (24.7 KB gzipped). The studio page adds six woff2 text-font subsets (86 KB, SIL OFL) so it can share the luandnh.com/FivBuk typography; the engine never loads them. The PNGs under `legacy/`, `docs/screenshots/` and `studio/logo.svg` are documentation/branding.

**Why 24×28 and not 16×16 or 32×32?**
24×28 fits a 12px chibi face with 3px side hair and a 13-row head + 9-row torso + 6-row legs; the `24×46` buffer adds 18px of headroom for hats, halos and FX.

**How do I add a hairstyle or outfit?**
Add an ASCII grid (`.`, space, and palette tokens `O D M L H`) to `src/layers/hair.js` or `outfits.js`, register the id in the exported style list, then run `npm test` — the grid and bounds tests will tell you immediately if a row is ragged, a token is out of palette, or something draws outside the canvas.

**Can I use it in Node without a canvas?**
The renderer needs a 2D context, but `encodeAnimatedGIFBytes`, `quantizeFrames`, `generateAgentFromSeed`, `makeHueShiftedRamp` and `resolveStateAnim` are pure and run anywhere — that's how the test suite works.

**Why does my 300-color image look slightly different after GIF export?**
GIF allows 256 palette entries including the transparent key, so anything above 255 opaque colors is quantized with median-cut. Procedural characters stay under the limit and export losslessly.

**Is it published on npm?**
Not yet — `package.json` is intentionally `private: true`. Local installs (`npm pack`, `file:` dependency) and direct ESM imports work today.

## Roadmap

- Publish to npm (claim the name, ship an export bundle).
- More poses (sit, wave, point) and per-direction held props.
- Optional palette themes layered over the hue-shifted ramps.
- A CLI that renders GIF/SVG from a seed without opening the studio.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md). Small, focused PRs with tests are welcome; keep `src/` dependency-free ES modules.

## License

[MIT](LICENSE)
