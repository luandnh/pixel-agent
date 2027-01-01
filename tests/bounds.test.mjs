import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CANVAS_W,
  CANVAS_H,
  HEADROOM,
  PRESET_CHARACTERS,
  CANONICAL_POSES,
  STATE_ANIMATIONS,
  DEFAULT_CONFIG,
  LAYER_DEFS,
  renderModularAgent,
  renderIsolatedLayer,
} from '../src/modular-engine.js';
import { HEADGEAR_STYLES, HELD_ITEMS } from '../src/layers/accessories.js';
import { createMockCanvas } from './helpers/mock-dom.mjs';

function render(config, state, pose, tick = 0, extra = {}) {
  const canvas = createMockCanvas(CANVAS_W, CANVAS_H);
  const ctx = canvas.getContext('2d');
  renderModularAgent(ctx, { config, state, ...extra }, pose, tick);
  return ctx.stats;
}

test('renders never draw outside the 24×46 canvas — presets × poses', () => {
  for (const [name, preset] of Object.entries(PRESET_CHARACTERS)) {
    for (const pose of CANONICAL_POSES) {
      for (const tick of [0, 1]) {
        const stats = render(preset.config, 'idle', pose, tick);
        assert.equal(
          stats.outOfBounds,
          0,
          `${name}/${pose}/tick${tick}: ${stats.outOfBounds} clipped fills ${JSON.stringify(stats.oobSamples)}`
        );
      }
    }
  }
});

test('renders never draw outside — every headgear × heldItem × state frame', () => {
  const configs = [
    { label: 'default', config: { ...DEFAULT_CONFIG } },
    { label: 'cyber-mage', config: PRESET_CHARACTERS['cyber-mage'].config },
  ];
  for (const headgear of HEADGEAR_STYLES.map((s) => s.id)) {
    for (const heldItem of HELD_ITEMS.map((s) => s.id)) {
      for (const { label, config } of configs) {
        const cfg = { ...config, headgear, heldItem };
        for (const [state, anim] of Object.entries(STATE_ANIMATIONS)) {
          anim.frames.forEach((pose, idx) => {
            const stats = render(cfg, state, pose, idx);
            assert.equal(
              stats.outOfBounds,
              0,
              `${label} ${headgear}+${heldItem} ${state}#${idx} (${pose}): ${stats.outOfBounds} clipped fills ${JSON.stringify(stats.oobSamples)}`
            );
          });
        }
      }
    }
  }
});

test('sprite-sheet scope (oy = HEADROOM, no fx/shadow) is never clipped', () => {
  for (const preset of Object.values(PRESET_CHARACTERS)) {
    for (const posename of CANONICAL_POSES) {
      for (const headgear of ['halo', 'crown', 'cat-ears', 'straw-hat']) {
        const stats = render(
          { ...preset.config, headgear, heldItem: 'sprout' },
          posename.startsWith('react') ? 'celebrate' : 'idle',
          posename,
          0,
          { showFx: false, showShadow: false, oy: HEADROOM }
        );
        assert.equal(
          stats.outOfBounds,
          0,
          `${preset.id}/${posename}/${headgear}: ${stats.outOfBounds} clipped fills ${JSON.stringify(stats.oobSamples)}`
        );
      }
    }
  }
});

test('isolated layer rendering works for all 12 layers', () => {
  const config = {
    ...DEFAULT_CONFIG,
    hair: 'long',
    hairColor: '#553322',
    faceAcc: 'glasses',
    headgear: 'crown',
    heldItem: 'book',
  };
  for (const { id } of LAYER_DEFS) {
    const canvas = createMockCanvas(CANVAS_W, CANVAS_H);
    const ctx = canvas.getContext('2d');
    // `thinking` gives the fx layer something to draw; every other layer ignores it.
    renderIsolatedLayer(ctx, id, config, 'idle_0', 'thinking', 0);
    assert.ok(ctx.stats.fills > 0, `layer ${id} drew nothing`);
    assert.equal(ctx.stats.outOfBounds, 0, `layer ${id} drew outside the canvas`);
  }
});

test('characters keep a safe margin from the top edge (headroom is real)', () => {
  const stats = render({ ...DEFAULT_CONFIG, headgear: 'crown' }, 'celebrate', 'react_1', 1);
  assert.ok(stats.minY >= 0, `minY ${stats.minY}`);
  assert.ok(stats.maxY <= CANVAS_H - 1, `maxY ${stats.maxY}`);
});
