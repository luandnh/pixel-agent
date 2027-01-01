# Changelog

All notable changes to Pixel Agent will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2027-01-01

### Added
- **Modular 12-Layer Pixel Engine**: Pure `24×28` (+ `14px` FX headroom) chibi RPG sprite compositor with hue-shifted 16-bit 5-shade color ramps, 8 presets, and deterministic seed generation (`generateAgentFromSeed`).
- **`<pixel-agent>` Web Component**: Zero-dependency, SSR-safe custom element supporting presets, modular layer attributes, deterministic seeds, animation states (`idle`, `walking`, `working`, `thinking`, `celebrate`, `alert`, `error`, `sleeping`), and speech bubbles.
- **Modular Studio (`index.html`)**: Interactive character builder, Exploded 12-Layer Inspector, Infinite Seed Gallery, and Virtual Office stage.
- **Multi-Format Exporter**: Client-side export to Animated GIF89a, PNG Sprite Sheet, crisp Pixel Vector SVG, and JSON config.
