import test from 'node:test';
import assert from 'node:assert/strict';

import { createMockCanvas, installDocumentStub } from './helpers/mock-dom.mjs';
import { CANVAS_W, CANVAS_H, STATE_ANIMATIONS } from '../src/modular-engine.js';

// --- environment stubs must exist before importing the runtime ---------------
const dom = installDocumentStub();
let rafCallbacks = [];
let rafRequests = 0;
let cancelled = 0;
let now = 1000;
let reducedMotion = false;

globalThis.requestAnimationFrame = (cb) => {
  rafRequests++;
  rafCallbacks.push(cb);
  return rafRequests;
};
globalThis.cancelAnimationFrame = () => {
  cancelled++;
};
globalThis.performance = { now: () => now };
globalThis.matchMedia = () => ({
  get matches() {
    return reducedMotion;
  },
  addEventListener() {},
  removeEventListener() {},
});

const { PixelAgentEngine, MAX_SCALE } = await import('../src/pixel-agent.js');

function stepFrame(deltaMs) {
  now += deltaMs;
  const callbacks = rafCallbacks;
  rafCallbacks = [];
  for (const cb of callbacks) cb(now);
}

function makeEngine(options = {}) {
  const canvas = createMockCanvas();
  return { canvas, engine: new PixelAgentEngine(canvas, options) };
}

test.after(() => {
  dom.restore();
});

test('all engines share a single requestAnimationFrame loop', () => {
  const a = makeEngine({ state: 'idle', fpsMultiplier: 1 });
  const b = makeEngine({ state: 'idle', fpsMultiplier: 1 });
  const c = makeEngine({ state: 'idle', fpsMultiplier: 1 });

  assert.equal(rafRequests, 1, 'three engines must schedule exactly one rAF loop');
  assert.equal(rafCallbacks.length, 1);

  // 8x speed: idle is 5 fps -> 40 fps -> 25 ms per frame
  for (const e of [a, b, c]) e.engine.setOptions({ fpsMultiplier: 8 });
  const before = [a.engine.frameIdx, b.engine.frameIdx, c.engine.frameIdx];
  stepFrame(60);
  for (const e of [a, b, c]) {
    assert.notEqual(e.engine.frameIdx, before[0], 'frame should advance on the shared tick');
  }
  assert.equal(rafRequests, 2, 'the shared loop re-registers itself once per tick');

  a.engine.destroy();
  b.engine.destroy();
  c.engine.destroy();
  assert.ok(cancelled >= 1, 'stopping the last engine cancels the shared loop');
});

test('off-screen instances stop drawing while the ticker keeps running', () => {
  const { engine } = makeEngine({ state: 'working', fpsMultiplier: 8 });
  let draws = 0;
  const originalDraw = engine.drawNow.bind(engine);
  engine.drawNow = () => {
    draws++;
    originalDraw();
  };

  engine._setOnScreen(false);
  const idx = engine.frameIdx;
  stepFrame(100);
  stepFrame(100);
  assert.equal(engine.frameIdx, idx, 'hidden engine must not advance');
  assert.equal(draws, 0, 'hidden engine must not redraw');

  engine._setOnScreen(true);
  assert.equal(draws, 1, 'becoming visible triggers an immediate redraw');
  stepFrame(100);
  assert.ok(draws > 1);
  engine.destroy();
});

test('prefers-reduced-motion renders a single static frame', () => {
  reducedMotion = true;
  try {
    const { engine } = makeEngine({ state: 'idle', fpsMultiplier: 8 });
    assert.equal(engine.shouldAnimate(), false);
    const idx = engine.frameIdx;
    stepFrame(500);
    stepFrame(500);
    assert.equal(engine.frameIdx, idx, 'frames must not advance under reduced motion');
    engine.destroy();
  } finally {
    reducedMotion = false;
  }
});

test('the documented "walking" state maps onto walk-right', () => {
  const { engine } = makeEngine({ state: 'walking' });
  assert.equal(engine.getResolvedState(), 'walk-right');
  assert.equal(engine.getCurrentAnim(), STATE_ANIMATIONS['walk-right']);
  engine.destroy();
});

test('unknown states warn exactly once and fall back to idle', () => {
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    const { engine } = makeEngine({ state: 'teleporting' });
    assert.equal(engine.getResolvedState(), 'idle');
    assert.equal(engine.getCurrentAnim(), STATE_ANIMATIONS.idle);
    engine.getResolvedState();
    engine.getResolvedState();
    assert.equal(warnings.filter((w) => w.includes('teleporting')).length, 1, 'should warn once per unknown state');
  } finally {
    console.warn = originalWarn;
  }
});

test('scale is clamped to a sane integer range', () => {
  const huge = makeEngine({ scale: 500 });
  assert.equal(huge.canvas.width, CANVAS_W * MAX_SCALE);
  assert.equal(huge.canvas.height, CANVAS_H * MAX_SCALE);
  huge.engine.destroy();

  const tiny = makeEngine({ scale: 0 });
  assert.equal(tiny.canvas.width, CANVAS_W * 5, 'invalid scale falls back to 5x');
  tiny.engine.destroy();
});

test('captureFrames keeps the full 24×46 grid for every scope', () => {
  const { engine } = makeEngine({ state: 'working' });
  const state = engine.captureFrames('state');
  assert.equal(state.length, STATE_ANIMATIONS.working.frames.length);
  for (const frame of state) {
    assert.deepEqual([frame.width, frame.height], [CANVAS_W, CANVAS_H]);
  }
  const sheet = engine.captureFrames('sheet');
  assert.equal(sheet.length, 13);
  for (const frame of sheet) {
    assert.deepEqual([frame.width, frame.height], [CANVAS_W, CANVAS_H], 'sheet frames must not crop crowns/halos');
  }
  const single = engine.captureFrames('single');
  assert.deepEqual([single[0].width, single[0].height], [CANVAS_W, CANVAS_H]);
  engine.destroy();
});
