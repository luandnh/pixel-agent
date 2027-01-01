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

A modular 16-bit Chibi RPG character engine built for AI agents, dashboards, developer tools, and virtual offices. Every pose, expression, hairstyle, outfit, accessory, and status effect is composited procedurally across **12 independent layers** on a crisp `24×28` pixel grid (+ `14px` FX headroom) — with **0 KB of external sprite images** and **zero runtime dependencies**.

## Why Pixel Agent

- **0 KB external assets.** No sprite sheets to download or manage. Every character is assembled live from pure JavaScript pixel layers at crisp integer scale.
- **Hue-shifted 16-bit color ramps.** Pass any hex color and `src/palette.js` generates a 5-shade pixel-art ramp (cooler shadows, warmer highlights, tinted dark outlines) automatically.
- **Infinite unique agents.** Pick from 8 curated presets, customize all 12 layers freely, or pass any `seed` string (like an agent ID or session name) to deterministically generate a consistent character.
- **Drop-in Web Component.** Use `<pixel-agent>` directly in plain HTML, React, Next.js, Vue, Svelte, Electron, Tauri, or browser extensions.
- **Client-side multi-format export.** Export any character or animation directly from the studio as **Animated GIF89a**, **PNG Sprite Sheet**, **Pixel Vector SVG**, or **JSON**.

## Quick start

Run the Modular Studio locally (no `npm install` or build step needed):

```bash
npm run dev
# Open http://localhost:8765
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

| Attribute | Description |
| --- | --- |
| `preset` | Built-in archetype preset (e.g. `dev-headphones`, etc.) |
| `seed` | Deterministic seed string for procedural character generation |
| `skin` | Skin tone key |
| `hair` / `hair-color` | One of 8 hairstyles + hex color |
| `eyes` | One of 5 eye styles |
| `outfit` / `outfit-color` | One of 7 outfits (`hoodie`, `sweater`, `jacket`, `shirt`, `overalls`, `labcoat`, `robe`) + hex color |
| `face-acc` | Face accessory slot (e.g. `round-glasses`) |
| `headgear` | Headgear slot (e.g. `halo`, headphones, hats) |
| `held-item` | Held prop slot (e.g. `wand`, coffee, tools) |
| `state` | Animation state: `idle`, `walking`, `working`, `thinking`, `celebrate`, `alert`, `error`, `sleeping` |
| `scale` | Integer pixel scale factor |
| `bubble` | Optional speech bubble text |

## Project structure

```text
pixel-agent/
├── index.html                    # Modular Studio, 12-Layer Inspector, Seed Gallery & Virtual Office
├── src/
│   ├── palette.js                # 16-bit hue-shifted 5-shade ramp generator + seeded PRNG
│   ├── modular-engine.js         # 12-layer Z-order compositor, 8 presets & generateAgentFromSeed()
│   ├── pixel-agent.js            # <pixel-agent> Web Component + PixelAgentEngine (SSR-safe)
│   ├── exporter.js               # Animated GIF89a, PNG Sprite Sheet, Pixel Vector SVG & JSON exporter
│   └── layers/
│       ├── body-poses.js         # Chibi head, torso, arms, legs & shoes across poses
│       ├── hair.js               # 8 hairstyles (back-hair, front-bangs & side-profile)
│       ├── outfits.js            # 7 outfits
│       ├── face.js               # 5 eye styles + state-driven expressions
│       ├── accessories.js        # Face Acc, Headgear & Held Prop slots
│       └── fx.js                 # Shadow, laptop, thinking dots, confetti, !, X, Zzz
├── docs/
│   └── MODULAR_STUDIO_BRIEF.md   # Design & architecture brief
├── pipeline/                     # Sprite normalization utilities
├── assets/                       # Reference atlases & comparisons
└── sample/                       # Original reference samples
```

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) for guidelines.

## License

[MIT](LICENSE)
