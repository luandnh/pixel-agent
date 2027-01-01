import test from 'node:test';
import assert from 'node:assert/strict';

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
  resolveStateAnim,
} from '../src/modular-engine.js';
import { HAIR_LAYERS, HAIR_STYLES } from '../src/layers/hair.js';
import { OUTFIT_DETAILS, OUTFIT_STYLES, getOutfitBaseMap } from '../src/layers/outfits.js';
import { EYE_STYLES } from '../src/layers/face.js';
import { FACE_ACCESSORIES, HEADGEAR_STYLES, HELD_ITEMS } from '../src/layers/accessories.js';
import { BODY_SKIN_POSES, LEGS_POSES, HEAD_FRONT, HEAD_SIDE } from '../src/layers/body-poses.js';
import { SKIN_PALETTES, normalizeHex } from '../src/palette.js';

const PALETTES = {
  skin: 'ODMLHB',
  legs: 'pqrskuvw',
  hair: 'ODMLH',
  outfit: 'ODMLHWGPY',
};

function collectGrids(value, prefix = '') {
  const out = [];
  if (Array.isArray(value)) {
    out.push([prefix, value]);
  } else if (value && typeof value === 'object') {
    if (Array.isArray(value.map)) out.push([prefix + '.map', value.map]);
    for (const [key, child] of Object.entries(value)) {
      if (key === 'map' || typeof child === 'number') continue;
      out.push(...collectGrids(child, `${prefix}.${key}`));
    }
  }
  return out;
}

function assertGrids(label, value, allowedChars) {
  for (const [name, grid] of collectGrids(value)) {
    assert.ok(grid.length > 0, `${label}${name}: empty grid`);
    const width = grid[0].length;
    grid.forEach((row, rowIndex) => {
      assert.equal(row.length, width, `${label}${name}: row ${rowIndex} is ${row.length} wide, expected ${width}`);
      for (const ch of row) {
        if (ch === '.' || ch === ' ') continue;
        assert.ok(allowedChars.includes(ch), `${label}${name}: row ${rowIndex} uses "${ch}" outside palette "${allowedChars}"`);
      }
    });
    assert.ok(width <= GRID_W, `${label}${name}: grid is ${width}px wide, limit is ${GRID_W}px`);
  }
}

test('canvas geometry is internally consistent', () => {
  assert.equal(GRID_W, 24);
  assert.equal(GRID_H, 28);
  assert.equal(CANVAS_W, GRID_W);
  assert.equal(CANVAS_H, GRID_H + HEADROOM);
  assert.equal(HEADROOM, 18, 'headroom must cover crown + jump frame and halo + thinking cloud');
});

test('every layer grid is rectangular and uses only its documented palette tokens', () => {
  assertGrids('body', BODY_SKIN_POSES, PALETTES.skin);
  assertGrids('legs', LEGS_POSES, PALETTES.legs);
  assertGrids('head-front', { HEAD_FRONT }, PALETTES.skin);
  assertGrids('head-side', { HEAD_SIDE }, PALETTES.skin);
  assertGrids('hair', HAIR_LAYERS, PALETTES.hair);
  const details = Object.fromEntries(
    Object.entries(OUTFIT_DETAILS).map(([id, d]) => [id, { front: d.front, side: d.side }])
  );
  assertGrids('outfit-detail', details, PALETTES.outfit);
  const bases = Object.fromEntries(
    Object.keys(BODY_SKIN_POSES).map((pose) => [pose, getOutfitBaseMap(pose)])
  );
  assertGrids('outfit-base', bases, PALETTES.outfit);
});

test('docs and layer counts match reality', () => {
  assert.equal(Object.keys(PRESET_CHARACTERS).length, 8);
  assert.equal(HAIR_STYLES.length, 8);
  assert.equal(Object.keys(HAIR_LAYERS).length, 8);
  assert.equal(OUTFIT_STYLES.length, 7);
  assert.equal(Object.keys(OUTFIT_DETAILS).length, 7);
  assert.equal(EYE_STYLES.length, 5);
  assert.equal(FACE_ACCESSORIES.length, 5);
  assert.equal(HEADGEAR_STYLES.length, 8);
  assert.equal(HELD_ITEMS.length, 6);
  assert.equal(LAYER_DEFS.length, 12);
  assert.equal(CANONICAL_POSES.length, 13);
  assert.equal(Object.keys(STATE_ANIMATIONS).length, 9);
});

test('every animation state references canonical poses', () => {
  for (const [state, anim] of Object.entries(STATE_ANIMATIONS)) {
    assert.ok(anim.frames.length > 0, `${state}: no frames`);
    assert.ok(anim.fps > 0, `${state}: fps must be positive`);
    for (const frame of anim.frames) {
      assert.ok(CANONICAL_POSES.includes(frame), `${state}: unknown pose ${frame}`);
    }
  }
});

test('state aliases resolve and unknown states fall back to idle', () => {
  assert.equal(resolveStateAnim('walking').state, 'walk-right');
  assert.equal(resolveStateAnim('walking').known, true);
  assert.equal(resolveStateAnim('walk-left').state, 'walk-left');
  const unknown = resolveStateAnim('teleporting');
  assert.equal(unknown.state, 'idle');
  assert.equal(unknown.known, false);
  assert.equal(unknown.anim, STATE_ANIMATIONS.idle);
  assert.equal(resolveStateAnim('idle').known, true);
  assert.equal(resolveStateAnim('').known, true);
});

test('seeded generation is deterministic and only picks valid layer ids', () => {
  const a = generateAgentFromSeed('research-agent-07');
  const b = generateAgentFromSeed('research-agent-07');
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, generateAgentFromSeed('research-agent-08'));

  const hairIds = HAIR_STYLES.map((s) => s.id);
  const outfitIds = OUTFIT_STYLES.map((s) => s.id);
  const eyeIds = EYE_STYLES.map((s) => s.id);
  const faceAccIds = FACE_ACCESSORIES.map((s) => s.id);
  const headgearIds = HEADGEAR_STYLES.map((s) => s.id);
  const heldIds = HELD_ITEMS.map((s) => s.id);
  const skinIds = Object.keys(SKIN_PALETTES);

  for (let i = 0; i < 2000; i++) {
    const cfg = generateAgentFromSeed(`agent-${i}`);
    assert.ok(skinIds.includes(cfg.skin), `skin ${cfg.skin}`);
    assert.ok(hairIds.includes(cfg.hair), `hair ${cfg.hair}`);
    assert.ok(outfitIds.includes(cfg.outfit), `outfit ${cfg.outfit}`);
    assert.ok(eyeIds.includes(cfg.eyes), `eyes ${cfg.eyes}`);
    assert.ok(faceAccIds.includes(cfg.faceAcc), `faceAcc ${cfg.faceAcc}`);
    assert.ok(headgearIds.includes(cfg.headgear), `headgear ${cfg.headgear}`);
    assert.ok(heldIds.includes(cfg.heldItem), `heldItem ${cfg.heldItem}`);
    assert.match(cfg.hairColor, /^#[0-9a-f]{6}$/i);
    assert.match(cfg.outfitColor, /^#[0-9a-f]{6}$/i);
  }
});

test('every preset points at real layer ids', () => {
  const hairIds = HAIR_STYLES.map((s) => s.id);
  const outfitIds = OUTFIT_STYLES.map((s) => s.id);
  const eyeIds = EYE_STYLES.map((s) => s.id);
  const faceAccIds = FACE_ACCESSORIES.map((s) => s.id);
  const headgearIds = HEADGEAR_STYLES.map((s) => s.id);
  const heldIds = HELD_ITEMS.map((s) => s.id);

  for (const [id, preset] of Object.entries(PRESET_CHARACTERS)) {
    const cfg = { ...DEFAULT_CONFIG, ...preset.config };
    assert.ok(cfg.skin in SKIN_PALETTES, `${id}: skin`);
    assert.ok(hairIds.includes(cfg.hair), `${id}: hair ${cfg.hair}`);
    assert.ok(outfitIds.includes(cfg.outfit), `${id}: outfit ${cfg.outfit}`);
    assert.ok(eyeIds.includes(cfg.eyes), `${id}: eyes ${cfg.eyes}`);
    assert.ok(faceAccIds.includes(cfg.faceAcc), `${id}: faceAcc ${cfg.faceAcc}`);
    assert.ok(headgearIds.includes(cfg.headgear), `${id}: headgear ${cfg.headgear}`);
    assert.ok(heldIds.includes(cfg.heldItem), `${id}: heldItem ${cfg.heldItem}`);
  }
});

test('normalizeHex rejects garbage instead of silently returning black', () => {
  assert.equal(normalizeHex('#abc'), '#aabbcc');
  assert.equal(normalizeHex('#8B5CF6'), '#8b5cf6');
  assert.equal(normalizeHex('#8b5cf6ff'), '#8b5cf6');
  assert.equal(normalizeHex('purple'), '#6366f1');
  assert.equal(normalizeHex(undefined), '#6366f1');
  assert.equal(normalizeHex('', '#000000'), '#000000');
});
