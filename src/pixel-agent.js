/**
 * Pixel-Agent Modular Runtime Engine + <pixel-agent> Web Component
 * ----------------------------------------------------------------
 * 100% Pure Modular Pixel Engine (Approach A):
 *   - Zero external PNG assets, zero npm dependencies, SSR-safe.
 *   - Native 24×28 pixel-art grid (+10px FX headroom = 24×38) scaled by integer pixel factors.
 *   - 3 ergonomic ways to instantiate any agent:
 *       1. Preset:  <pixel-agent preset="dev-headphones" state="working" scale="4"></pixel-agent>
 *       2. Custom:  <pixel-agent skin="warm" hair="spiky" outfit="hoodie" outfit-color="#6366f1" headgear="crown" scale="4"></pixel-agent>
 *       3. Seeded:  <pixel-agent seed="worker-agent-42" state="thinking" scale="4"></pixel-agent>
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
  generateAgentFromSeed,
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
  generateAgentFromSeed,
  renderModularAgent,
  renderIsolatedLayer,
};

/**
 * Programmatic Canvas controller for a Modular Pixel Agent.
 */
export class PixelAgentEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.options = {
      config: { ...DEFAULT_CONFIG },
      state: 'idle',
      scale: 5, // 5x of 24×38 = 120×190 crisp pixels
      fpsMultiplier: 1,
      visibleLayers: null,
      showShadow: true,
      showFx: true,
      paused: false,
      ...options,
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
    this.rafId = null;

    this._applyCanvasSize();
    this.drawNow();
    this.start();
  }

  _applyCanvasSize() {
    const scale = Math.max(1, Math.round(Number(this.options.scale) || 5));
    this.canvas.width = CANVAS_W * scale;
    this.canvas.height = CANVAS_H * scale;
    this.canvas.style.imageRendering = 'pixelated';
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

  getCurrentAnim() {
    return STATE_ANIMATIONS[this.options.state] || STATE_ANIMATIONS.idle;
  }

  getCurrentPose() {
    const anim = this.getCurrentAnim();
    return anim.frames[this.frameIdx % anim.frames.length];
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
   *  - 'state': current animation cycle WITH headroom & FX (24×38)
   *  - 'sheet': all 13 canonical poses WITHOUT FX/shadow on tight 24×28 (or 24×34 with crown/hat)
   *  - 'single': current single frame (24×38) for SVG export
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

    // Full 13-frame reusable sprite sheet (24×32 to keep hats/crowns unclipped)
    const sheetH = GRID_H + 4;
    return CANONICAL_POSES.map((poseName, idx) => {
      const c = document.createElement('canvas');
      c.width = GRID_W;
      c.height = sheetH;
      const cctx = c.getContext('2d');
      renderModularAgent(
        cctx,
        {
          ...this.options,
          state: poseName.startsWith('react') ? 'celebrate' : 'idle',
          showFx: false,
          showShadow: false,
          oy: 4,
        },
        poseName,
        idx
      );
      return c;
    });
  }

  start() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const loop = (now) => {
      this.rafId = requestAnimationFrame(loop);
      const dt = Math.min(100, now - this.lastTime);
      this.lastTime = now;
      if (this.options.paused) return;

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
    };
    this.rafId = requestAnimationFrame(loop);
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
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
        @keyframes popIn {
          from { opacity: 0; transform: translateY(3px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      </style>
      <div class="bubble" part="bubble"></div>
      <canvas part="canvas"></canvas>
    `;
    this._bubbleEl = this.shadowRoot.querySelector('.bubble');
    this._canvas = this.shadowRoot.querySelector('canvas');
    this._visibleLayers = null;
    this.engine = null;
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

  connectedCallback() {
    this._updateBubble();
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
