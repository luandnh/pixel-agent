<h1 align="center">Pixel Agent</h1>

<p align="center">
  <strong>100% Pure Modular 16-bit Chibi RPG Pixel Engine &amp; Zero-Dependency <code>&lt;pixel-agent&gt;</code> Web Component</strong>
</p>

<p align="center">
  <a href="https://github.com/luandnh/pixel-agent/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-yellow.svg" alt="License: MIT"/></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen.svg" alt="Zero Dependencies"/>
  <img src="https://img.shields.io/badge/canvas-24x28%2016--bit-blueviolet.svg" alt="24x28 16-bit"/>
</p>

<p align="center">
  <a href="https://github.com/luandnh/pixel-agent/blob/main/README.vi.md">Đọc bằng tiếng Việt</a>
</p>

A modular 16-bit Chibi RPG character engine built for AI agents, dashboards, developer tools, and virtual offices. Every pose, expression, hairstyle, outfit, accessory, and status effect is composited procedurally across **12 independent layers** on a crisp `24×28` pixel grid (+ `18px` FX headroom, `24×46` total) — with **0 KB of external sprite images** and **zero runtime dependencies**.

## Why Pixel Agent

- **0 KB external assets.** No sprite sheets to download or manage. Every character is assembled live from pure JavaScript pixel layers at crisp integer scale.
- **Hue-shifted 16-bit color ramps.** Pass any hex color and `src/palette.js` generates a 5-shade pixel-art ramp (cooler shadows, warmer highlights, tinted dark outlines) automatically. Invalid colors fall back to a safe default instead of turning black.
- **Infinite unique agents.** Pick from 8 curated presets, customize all 12 layers freely, or pass any `seed` string (like an agent ID or session name) to deterministically generate a consistent character.
- **Drop-in Web Component.** Use `<pixel-agent>` directly in plain HTML, React, Next.js, Vue, Svelte, Electron, Tauri, or browser extensions.
- **Quiet on battery.** Every instance shares one `requestAnimationFrame` loop, off-screen agents stop drawing (IntersectionObserver), and `prefers-reduced-motion: reduce` renders a single static frame.
- **Client-side multi-format export.** Export any character or animation directly from the studio as **Animated GIF89a**, **PNG Sprite Sheet**, **Pixel Vector SVG**, or **JSON**.

## Quick start

Run the Modular Studio locally (no `npm install` or build step needed):

```bash
npm run dev   # python3 -m http.server 8765
# Open http://localhost:8765

npm test      # node --test — 26 tests, no dependencies
```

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

### Supported attributes

| Attribute | Values / Description |
| --- | --- |
| `preset` | `dev-headphones`, `coder-green`, `scholar-glasses`, `explorer-hat`, `lead-silver`, `chill-pink`, `cyber-mage`, `lab-scientist` |
| `seed` | Any string — deterministic character generation (`generateAgentFromSeed`) |
| `skin` | `porcelain`, `fair`, `warm`, `golden`, `tan`, `bronze`, `deep` |
| `hair` / `hair-color` | `messy`, `neat`, `spiky`, `bob`, `long`, `parted`, `ponytail`, `curly` + hex color |
| `eyes` / `iris-color` | `classic`, `sparkle`, `calm`, `focused`, `cheerful` + hex color |
| `outfit` / `outfit-color` | `hoodie`, `sweater`, `jacket`, `shirt`, `overalls`, `labcoat`, `robe` + hex color |
| `pants-color` / `shoes-color` | Hex colors |
| `face-acc` | `none`, `glasses`, `round-glasses`, `shades`, `bandaid` |
| `headgear` | `none`, `headphones`, `straw-hat`, `cap`, `beanie`, `crown`, `halo`, `cat-ears` |
| `held-item` | `none`, `book`, `badge`, `coffee`, `wand`, `sprout` |
| `state` | `idle`, `walk-right`, `walk-left`, `working`, `thinking`, `celebrate`, `alert`, `error`, `sleeping` (alias `walking` → `walk-right`; unknown states fall back to `idle` with one console warning) |
| `scale` | Integer pixel scale factor, clamped to 1–32 (default 5) |
| `fps-multiplier` | Animation speed multiplier (default 1) |
| `bubble` | Optional speech bubble text (rendered with `textContent`, announced through `aria-live`) |
| `no-shadow`, `no-fx` | Boolean flags that turn the shadow or status FX layers off |

## JavaScript API

```js
import {
  PixelAgentEngine,
  generateAgentFromSeed,
  renderModularAgent,
  resolveStateAnim,
  CANVAS_W, CANVAS_H, HEADROOM, PRESET_CHARACTERS,
} from './src/pixel-agent.js';
import {
  exportAnimatedGIF, exportSpriteSheetPNG, exportPixelSVG,
  encodeAnimatedGIFBytes, quantizeFrames,
} from './src/exporter.js';

const engine = new PixelAgentEngine(canvas, {
  config: generateAgentFromSeed('research-agent-07'),
  state: 'thinking',
  scale: 4,
});

engine.setOptions({ state: 'celebrate' });
engine.captureFrames('state');         // current animation cycle, 24×46 each
engine.captureFrames('sheet');         // all 13 canonical poses, 24×46 each (never cropped)
engine.captureFrames('single');        // current frame for SVG export
engine.destroy();                      // detaches from the shared ticker + observer
```

- `renderModularAgent(ctx, options, pose, tick)` — draw one pose onto a `24×46` canvas context.
- `renderIsolatedLayer(ctx, layerId, config, pose, state, tick)` — used by the layer inspector.
- `resolveStateAnim(state)` → `{ state, anim, known }` (aliases + fallback resolution).
- `encodeAnimatedGIFBytes(framesRGBA, width, height, fps)` — pure GIF89a encoder (no DOM needed); the palette is exact up to 255 colors and weighted-median-cut above that.
- `quantizeFrames(framesRGBA)` → `{ palette, colorTableBits, indexedFrames, uniqueColors }`.
- `canvasToPixelSVG(canvas, displayScale)` — run-length merged `<rect>` output.

TypeScript users get hand-written declarations from `types/index.d.ts` (`package.json` exposes `"."`, `"./engine"`, `"./exporter"`, `"./palette"`, `"./layers/*"` through `exports`).

## Accessibility

- The inner `<canvas>` exposes `role="img"` plus an `aria-label` describing the preset/seed and current state.
- Speech bubbles live in an `aria-live="polite"` status region and never inject HTML.
- `prefers-reduced-motion: reduce` disables frame advancement and the bubble animation.
- The studio uses real `<label>` elements, `aria-pressed` layer toggles and visible ON/OFF badges.

## Export formats

| Format | Notes |
| --- | --- |
| Animated GIF89a | Pure-JS LZW encoder, transparency key, infinite loop; 14 centisecond delays at 7 fps |
| PNG Sprite Sheet | 13 poses on the full `24×46` grid (2x = `48×92` per frame) |
| Pixel Vector SVG | Horizontal run-length merged `<rect>`s with `shape-rendering="crispEdges"` |
| JSON | Current config + metadata |

## Project structure

```text
pixel-agent/
├── index.html                    # Modular Studio shell (links studio/studio.css + studio/studio.js)
├── studio/
│   ├── studio.css                # Studio UI styles
│   └── studio.js                 # Studio logic: composer, layer inspector, seed gallery, virtual office
├── src/
│   ├── palette.js                # 16-bit hue-shifted 5-shade ramp generator (+ cache) + seeded PRNG
│   ├── modular-engine.js         # 12-layer Z-order compositor, 8 presets, state resolution, seeds
│   ├── pixel-agent.js            # <pixel-agent> Web Component + PixelAgentEngine (shared ticker, SSR-safe)
│   ├── exporter.js               # GIF89a / PNG sheet / SVG / JSON exporters + median-cut quantizer
│   └── layers/
│       ├── body-poses.js         # Chibi head, torso, arms, legs & shoes across poses
│       ├── hair.js               # 8 hairstyles (back-hair, front-bangs & side-profile)
│       ├── outfits.js            # 7 outfits
│       ├── face.js               # 5 eye styles + state-driven expressions
│       ├── accessories.js        # Face Acc, Headgear & Held Prop slots
│       └── fx.js                 # Shadow, laptop, thinking dots, confetti, !, X, Zzz
├── tests/
│   ├── grid.test.mjs             # grid integrity, palette tokens, layer counts, seed validity
│   ├── bounds.test.mjs           # nothing is ever drawn outside the 24×46 canvas
│   ├── exporter.test.mjs         # GIF round-trip (own decoder), palette quantization, SVG, PNG
│   ├── engine.test.mjs           # shared ticker, visibility pause, reduced motion, state aliases
│   └── helpers/                  # mock canvas 2D context + independent GIF decoder
├── types/
│   └── index.d.ts                # public API type declarations
├── docs/
│   └── MODULAR_STUDIO_BRIEF.md   # Design & architecture brief
├── legacy/                       # v0.1 sprite-sheet pipeline, atlases and reference art (unused at runtime)
└── .github/workflows/ci.yml      # npm test on Node 22
```

## Testing

```bash
npm test
```

Zero dependencies — the suite runs on Node 22 with `node:test` and a small in-repo mock canvas plus an independent GIF decoder, so encoder bugs cannot hide behind the same bug in the test.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) for guidelines.

## License

[MIT](LICENSE)
