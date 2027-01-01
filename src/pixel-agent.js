/**
 * Pixel-Agent Modular Runtime Engine + <pixel-agent> Web Component
 * ----------------------------------------------------------------
 * 100% Pure Modular Pixel Engine (Approach A):
 *   - Zero external PNG assets, zero npm dependencies, SSR-safe.
 *   - Native 24×28 pixel-art grid (+18px FX headroom = 24×46) scaled by integer pixel factors.
 *   - 3 ergonomic ways to instantiate any agent:
 *       1. Preset:  <pixel-agent preset="dev-headphones" state="working" scale="4"></pixel-agent>
 *       2. Custom:  <pixel-agent skin="warm" hair="spiky" outfit="hoodie" outfit-color="#6366f1" headgear="crown" scale="4"></pixel-agent>
 *       3. Seeded:  <pixel-agent seed="worker-agent-42" state="thinking" scale="4"></pixel-agent>
 *
 * Runtime behaviour:
 *   - All instances share ONE requestAnimationFrame ticker (no per-agent loops).
 *   - Off-screen / hidden instances pause drawing via IntersectionObserver.
 *   - `prefers-reduced-motion: reduce` renders a single static frame.
 */

import {
  GRID_W,
  GRID_H,
  HEADROOM,
  CANVAS_W,
  CANVAS_H,
  LAYER_DEFS,
  DEFAULT_CONFIG,
  PRESET_CHARACTERS,
  CANONICAL_POSES,
  STATE_ANIMATIONS,
  STATE_ALIASES,
  generateAgentFromSeed,
  resolveStateAnim,
  renderModularAgent,
  renderIsolatedLayer,
} from './modular-engine.js';

export {
  GRID_W,
  GRID_H,
  HEADROOM,
  CANVAS_W,
  CANVAS_H,
  LAYER_DEFS,
  DEFAULT_CONFIG,
  PRESET_CHARACTERS,
  CANONICAL_POSES,
  STATE_ANIMATIONS,
  STATE_ALIASES,
  generateAgentFromSeed,
  resolveStateAnim,
  renderModularAgent,
  renderIsolatedLayer,
};

export const MAX_SCALE = 32;

// ==================== SHARED ANIMATION INFRASTRUCTURE ====================

const tickers = new Set();
let rafHandle = null;

function sharedTick(now) {
  rafHandle = requestAnimationFrame(sharedTick);
  for (const engine of tickers) engine._onFrame(now);
}

function addTicker(engine) {
  if (tickers.has(engine)) return;
  tickers.add(engine);
  engine.lastTime = typeof performance !== 'undefined' ? performance.now() : 0;
  if (rafHandle === null) rafHandle = requestAnimationFrame(sharedTick);
}

function removeTicker(engine) {
  tickers.delete(engine);
  if (tickers.size === 0 && rafHandle !== null) {
    cancelAnimationFrame(rafHandle);
    rafHandle = null;
  }
}

// --- prefers-reduced-motion -------------------------------------------------
const motionEngines = new Set();
const reducedMotionQuery =
  typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

function systemPrefersReducedMotion() {
  return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
}

if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
  reducedMotionQuery.addEventListener('change', () => {
    for (const engine of motionEngines) {
      engine.lastTime = performance.now();
      engine.frameIdx = 0;
      engine.accMs = 0;
      engine.drawNow();
    }
  });
}

// --- IntersectionObserver visibility gate ----------------------------------
let observer = null;
const observedEngines = new WeakMap();

function observeVisibility(engine) {
  if (typeof IntersectionObserver !== 'function' || !engine.canvas) return;
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = observedEngines.get(entry.target);
          if (target) target._setOnScreen(entry.isIntersecting);
        }
      },
      { rootMargin: '48px' }
    );
  }
  observedEngines.set(engine.canvas, engine);
  observer.observe(engine.canvas);
}

function unobserveVisibility(engine) {
  if (!observer || !engine.canvas) return;
  observedEngines.delete(engine.canvas);
  observer.unobserve(engine.canvas);
}

const warnedStates = new Set();

function warnUnknownState(state) {
  const key = String(state);
  if (warnedStates.has(key)) return;
  warnedStates.add(key);
  console.warn(
    `[pixel-agent] unknown state "${key}" — falling back to "idle". ` +
      `Known states: ${Object.keys(STATE_ANIMATIONS).join(', ')} (aliases: ${Object.keys(STATE_ALIASES).join(', ')}).`
  );
}

/**
 * Programmatic Canvas controller for a Modular Pixel Agent.
 */
export class PixelAgentEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    const { config, ...rest } = options;
    this.options = {
      state: 'idle',
      scale: 5, // 5x of 24×46 = 120×230 crisp pixels
      fpsMultiplier: 1,
      visibleLayers: null,
      showShadow: true,
      showFx: true,
      paused: false,
      respectReducedMotion: true,
      ...rest,
      config: { ...DEFAULT_CONFIG, ...(config || {}) },
    };

    this.buffer = document.createElement('canvas');
    this.buffer.width = CANVAS_W;
    this.buffer.height = CANVAS_H;
    this.bctx = this.buffer.getContext('2d');
    this.bctx.imageSmoothingEnabled = false;

    this.frameIdx = 0;
    this.tick = 0;
    this.lastTime = 0;
    this.accMs = 0;
    this.scale = 5;
    this._onScreen = true;
    this._running = false;

    this._applyCanvasSize();
    this.drawNow();
    this.start();
  }

  _applyCanvasSize() {
    const scale = Math.min(MAX_SCALE, Math.max(1, Math.round(Number(this.options.scale) || 5)));
    this.scale = scale;
    this.canvas.width = CANVAS_W * scale;
    this.canvas.height = CANVAS_H * scale;
    if (this.canvas.style) this.canvas.style.imageRendering = 'pixelated';
    this.ctx.imageSmoothingEnabled = false;
  }

  setOptions(partial) {
    const prevScale = this.options.scale;
    const prevState = this.options.state;

    this.options = {
      ...this.options,
      ...partial,
      config: partial.config ? { ...this.options.config, ...partial.config } : this.options.config,
    };

    if (this.options.scale !== prevScale) this._applyCanvasSize();
    if (this.options.state !== prevState) {
      this.frameIdx = 0;
      this.accMs = 0;
    }
    this.drawNow();
  }

  /** Canonical state name (aliases resolved); warns once on unknown values. */
  getResolvedState() {
    const resolved = resolveStateAnim(this.options.state);
    if (!resolved.known) warnUnknownState(this.options.state);
    return resolved.state;
  }

  getCurrentAnim() {
    return resolveStateAnim(this.options.state).anim;
  }

  getCurrentPose() {
    const anim = this.getCurrentAnim();
    return anim.frames[this.frameIdx % anim.frames.length];
  }

  shouldAnimate() {
    if (this.options.paused) return false;
    if (this.options.respectReducedMotion && systemPrefersReducedMotion()) return false;
    return true;
  }

  drawNow() {
    const poseName = this.getCurrentPose();
    renderModularAgent(this.bctx, this.options, poseName, this.tick);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.buffer, 0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Capture 1x native canvases for export:
   *  - 'state': current animation cycle WITH headroom & FX (24×46)
   *  - 'sheet': all 13 canonical poses WITHOUT FX/shadow on the full 24×46 grid (never clipped)
   *  - 'single': current single frame (24×46) for SVG export
   */
  captureFrames(scope = 'state') {
    if (scope === 'single') {
      const c = document.createElement('canvas');
      c.width = CANVAS_W;
      c.height = CANVAS_H;
      const cctx = c.getContext('2d');
      renderModularAgent(cctx, this.options, this.getCurrentPose(), this.tick);
      return [c];
    }

    if (scope === 'state') {
      const anim = this.getCurrentAnim();
      return anim.frames.map((poseName, idx) => {
        const c = document.createElement('canvas');
        c.width = CANVAS_W;
        c.height = CANVAS_H;
        const cctx = c.getContext('2d');
        renderModularAgent(cctx, this.options, poseName, idx);
        return c;
      });
    }

    // Full 13-frame reusable sprite sheet on the same 24×46 grid as live
    // rendering, so crowns, halos and the sprout prop can never be cropped.
    return CANONICAL_POSES.map((poseName, idx) => {
      const c = document.createElement('canvas');
      c.width = CANVAS_W;
      c.height = CANVAS_H;
      const cctx = c.getContext('2d');
      renderModularAgent(
        cctx,
        {
          ...this.options,
          state: poseName.startsWith('react') ? 'celebrate' : 'idle',
          showFx: false,
          showShadow: false,
          oy: HEADROOM,
        },
        poseName,
        idx
      );
      return c;
    });
  }

  _onFrame(now) {
    const dt = Math.max(0, Math.min(100, now - this.lastTime));
    this.lastTime = now;
    if (!this._onScreen) return;
    if (!this.shouldAnimate()) return;

    const anim = this.getCurrentAnim();
    const fps = Math.max(0.5, anim.fps * (Number(this.options.fpsMultiplier) || 1));
    const frameDuration = 1000 / fps;
    this.accMs += dt;
    if (this.accMs >= frameDuration) {
      this.accMs %= frameDuration;
      this.frameIdx = (this.frameIdx + 1) % anim.frames.length;
      this.tick = (this.tick + 1) % 10000;
      this.drawNow();
    }
  }

  _setOnScreen(onScreen) {
    if (this._onScreen === onScreen) return;
    this._onScreen = onScreen;
    if (onScreen) this.drawNow();
  }

  start() {
    if (this._running) return;
    this._running = true;
    observeVisibility(this);
    motionEngines.add(this);
    addTicker(this);
  }

  stop() {
    if (!this._running) return;
    this._running = false;
    removeTicker(this);
    motionEngines.delete(this);
    unobserveVisibility(this);
  }

  destroy() {
    this.stop();
    this._onScreen = false;
  }
}

const BaseHTMLElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

/**
 * <pixel-agent> Zero-Dependency Custom Element
 */
export class PixelAgentElement extends BaseHTMLElement {
  static get observedAttributes() {
    return [
      'preset',
      'seed',
      'state',
      'scale',
      'fps-multiplier',
      'bubble',
      'no-shadow',
      'no-fx',
      'skin',
      'hair',
      'hair-color',
      'eyes',
      'iris-color',
      'outfit',
      'outfit-color',
      'pants-color',
      'shoes-color',
      'face-acc',
      'headgear',
      'held-item',
    ];
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          position: relative;
          vertical-align: bottom;
          user-select: none;
        }
        .bubble {
          display: none;
          position: relative;
          margin-bottom: 4px;
          padding: 4px 9px;
          max-width: 190px;
          background: #ffffff;
          color: #0f172a;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 11px;
          font-weight: 600;
          line-height: 1.3;
          text-align: center;
          border: 2px solid #1e293b;
          border-radius: 6px;
          box-shadow: 0 3px 0 rgba(15, 23, 42, 0.25);
          white-space: pre-wrap;
          word-break: break-word;
          animation: popIn 160ms ease-out;
        }
        .bubble.visible { display: block; }
        .bubble::after {
          content: '';
          position: absolute;
          left: 50%;
          bottom: -6px;
          transform: translateX(-50%);
          width: 0;
          height: 0;
          border-left: 5px solid transparent;
          border-right: 5px solid transparent;
          border-top: 6px solid #1e293b;
        }
        canvas {
          display: block;
          image-rendering: pixelated;
          image-rendering: crisp-edges;
        }
        @media (prefers-reduced-motion: reduce) {
          .bubble { animation: none; }
        }
        @keyframes popIn {
          from { opacity: 0; transform: translateY(3px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      </style>
      <div class="bubble" part="bubble" role="status" aria-live="polite" aria-atomic="true"></div>
      <canvas part="canvas" role="img"></canvas>
    `;
    this._bubbleEl = this.shadowRoot.querySelector('.bubble');
    this._canvas = this.shadowRoot.querySelector('canvas');
    this._visibleLayers = null;
    this.engine = null;
    this._updateAria();
  }

  _resolveConfig() {
    let base = { ...DEFAULT_CONFIG };
    const seed = this.getAttribute('seed');
    const preset = this.getAttribute('preset');

    if (seed) {
      base = generateAgentFromSeed(seed);
    } else if (preset && PRESET_CHARACTERS[preset]) {
      base = { ...PRESET_CHARACTERS[preset].config };
    }

    // Any explicit layer attribute overrides preset/seed cleanly
    const mapAttr = (attr, key) => {
      const v = this.getAttribute(attr);
      if (v !== null && v !== '') base[key] = v;
    };
    mapAttr('skin', 'skin');
    mapAttr('hair', 'hair');
    mapAttr('hair-color', 'hairColor');
    mapAttr('eyes', 'eyes');
    mapAttr('iris-color', 'irisColor');
    mapAttr('outfit', 'outfit');
    mapAttr('outfit-color', 'outfitColor');
    mapAttr('pants-color', 'pantsColor');
    mapAttr('shoes-color', 'shoesColor');
    mapAttr('face-acc', 'faceAcc');
    mapAttr('headgear', 'headgear');
    mapAttr('held-item', 'heldItem');
    return base;
  }

  _collectOptions() {
    return {
      config: this._resolveConfig(),
      state: this.getAttribute('state') || 'idle',
      scale: Number(this.getAttribute('scale') || 5),
      fpsMultiplier: Number(this.getAttribute('fps-multiplier') || 1),
      visibleLayers: this._visibleLayers,
      showShadow: !this.hasAttribute('no-shadow'),
      showFx: !this.hasAttribute('no-fx'),
    };
  }

  _updateBubble() {
    const text = this.getAttribute('bubble');
    if (text && text.trim()) {
      this._bubbleEl.textContent = text;
      this._bubbleEl.classList.add('visible');
    } else {
      this._bubbleEl.textContent = '';
      this._bubbleEl.classList.remove('visible');
    }
  }

  /** Keep the canvas accessible: a readable label describing who is on screen. */
  _updateAria() {
    const seed = this.getAttribute('seed');
    const preset = this.getAttribute('preset');
    const presetDef = preset ? PRESET_CHARACTERS[preset] : null;
    const who = presetDef ? `${presetDef.name} (${presetDef.role})` : seed ? `seed "${seed}"` : 'custom agent';
    const state = this.getAttribute('state') || 'idle';
    if (this._canvas) this._canvas.setAttribute('aria-label', `Pixel agent ${who}, state: ${state}`);
  }

  connectedCallback() {
    this._updateBubble();
    this._updateAria();
    if (!this.engine) {
      this.engine = new PixelAgentEngine(this._canvas, this._collectOptions());
    }
  }

  disconnectedCallback() {
    if (this.engine) {
      this.engine.destroy();
      this.engine = null;
    }
  }

  attributeChangedCallback() {
    this._updateBubble();
    this._updateAria();
    if (this.engine) {
      this.engine.setOptions(this._collectOptions());
    }
  }

  setState(state, bubble) {
    this.setAttribute('state', state);
    if (bubble !== undefined) {
      if (bubble) this.setAttribute('bubble', bubble);
      else this.removeAttribute('bubble');
    }
  }

  setVisibleLayers(map) {
    this._visibleLayers = map ? { ...map } : null;
    if (this.engine) this.engine.setOptions({ visibleLayers: this._visibleLayers });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('pixel-agent')) {
  customElements.define('pixel-agent', PixelAgentElement);
}
