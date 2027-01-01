/**
 * Pixel-Agent Modular Layer Compositor (24×28 native pixel grid + 18px headroom)
 * ------------------------------------------------------------------------------
 * Assembles 12 independent pixel-art layers in strict Z-order onto a 24×46 logical grid.
 * Zero external bitmap files required — 100% razor-sharp integer pixels at any scale.
 */

import {
  SKIN_PALETTES,
  HAIR_SWATCHES,
  OUTFIT_SWATCHES,
  PANTS_SWATCHES,
  makeHueShiftedRamp,
  seededRandom,
} from './palette.js';
import { HEAD_FRONT, HEAD_SIDE, BODY_SKIN_POSES, LEGS_POSES } from './layers/body-poses.js';
import { HAIR_STYLES, HAIR_LAYERS } from './layers/hair.js';
import { OUTFIT_STYLES, OUTFIT_DETAILS, getOutfitBaseMap } from './layers/outfits.js';
import { EYE_STYLES, drawFaceLayer } from './layers/face.js';
import {
  FACE_ACCESSORIES,
  HEADGEAR_STYLES,
  HELD_ITEMS,
  drawFaceAccessory,
  drawHeadgear,
  drawHeldItem,
} from './layers/accessories.js';
import { drawShadowLayer, drawWorkingPropLayer, drawStatusFxLayer } from './layers/fx.js';

export const GRID_W = 24;
export const GRID_H = 28;
// Overhead room for crowns, halos, sprout and state FX. 18px is the measured
// worst case (crown + jump frame, halo + thinking cloud) with 1px to spare.
export const HEADROOM = 18;
export const CANVAS_W = GRID_W;
export const CANVAS_H = GRID_H + HEADROOM; // 24×46 native logical pixels

export const LAYER_DEFS = [
  { id: 'shadow',    label: '01. Ground Shadow' },
  { id: 'backHair',  label: '02. Back Hair' },
  { id: 'legs',      label: '03. Pants & Shoes' },
  { id: 'body',      label: '04. Body & Hands' },
  { id: 'outfit',    label: '05. Outfit' },
  { id: 'head',      label: '06. Chibi Head' },
  { id: 'face',      label: '07. Eyes & Mouth' },
  { id: 'frontHair', label: '08. Front Hair' },
  { id: 'faceAcc',   label: '09. Face Accessory' },
  { id: 'headgear',  label: '10. Headgear' },
  { id: 'heldItem',  label: '11. Held Prop' },
  { id: 'fx',        label: '12. Status FX' },
];

export const DEFAULT_CONFIG = {
  skin: 'warm',
  hair: 'messy',
  hairColor: '#563422',
  eyes: 'classic',
  irisColor: '#4a2e23',
  outfit: 'hoodie',
  outfitColor: '#dc3f3c',
  pantsColor: '#383c48',
  shoesColor: '#7a4b2a',
  faceAcc: 'none',
  headgear: 'headphones',
  heldItem: 'none',
};

/**
 * 6 Sample-matched Presets (recreating legacy/sample/image_01.png purely via modular JSON config!)
 * plus 2 bonus RPG archetypes.
 */
export const PRESET_CHARACTERS = {
  'dev-headphones': {
    id: 'dev-headphones',
    name: 'Alex (Dev)',
    role: 'Full-Stack Engineer',
    config: {
      skin: 'warm',
      hair: 'messy',
      hairColor: '#563422',
      eyes: 'classic',
      irisColor: '#4a2e23',
      outfit: 'hoodie',
      outfitColor: '#dc3f3c',
      pantsColor: '#383c48',
      shoesColor: '#7a4b2a',
      faceAcc: 'none',
      headgear: 'headphones',
      heldItem: 'none',
    },
  },
  'coder-green': {
    id: 'coder-green',
    name: 'Minh (Ops)',
    role: 'Systems Architect',
    config: {
      skin: 'fair',
      hair: 'neat',
      hairColor: '#2d313d',
      eyes: 'classic',
      irisColor: '#2b3347',
      outfit: 'sweater',
      outfitColor: '#389b58',
      pantsColor: '#383c48',
      shoesColor: '#7a4b2a',
      faceAcc: 'none',
      headgear: 'none',
      heldItem: 'none',
    },
  },
  'scholar-glasses': {
    id: 'scholar-glasses',
    name: 'Linh (Research)',
    role: 'Knowledge Analyst',
    config: {
      skin: 'fair',
      hair: 'messy',
      hairColor: '#723e24',
      eyes: 'classic',
      irisColor: '#4a2e23',
      outfit: 'sweater',
      outfitColor: '#7850c4',
      pantsColor: '#383c48',
      shoesColor: '#7a4b2a',
      faceAcc: 'glasses',
      headgear: 'none',
      heldItem: 'book',
    },
  },
  'explorer-hat': {
    id: 'explorer-hat',
    name: 'Kai (Scout)',
    role: 'Web Explorer',
    config: {
      skin: 'warm',
      hair: 'neat',
      hairColor: '#262b36',
      eyes: 'classic',
      irisColor: '#262b36',
      outfit: 'sweater',
      outfitColor: '#278fa3',
      pantsColor: '#383c48',
      shoesColor: '#7a4b2a',
      faceAcc: 'none',
      headgear: 'straw-hat',
      heldItem: 'none',
    },
  },
  'lead-silver': {
    id: 'lead-silver',
    name: 'Nova (Lead)',
    role: 'Orchestrator',
    config: {
      skin: 'tan',
      hair: 'long',
      hairColor: '#e2e6ee',
      eyes: 'sparkle',
      irisColor: '#5c3724',
      outfit: 'sweater',
      outfitColor: '#dfa42e',
      pantsColor: '#383c48',
      shoesColor: '#7a4b2a',
      faceAcc: 'none',
      headgear: 'none',
      heldItem: 'badge',
    },
  },
  'chill-pink': {
    id: 'chill-pink',
    name: 'Mika (Design)',
    role: 'UI / UX Designer',
    config: {
      skin: 'fair',
      hair: 'parted',
      hairColor: '#593626',
      eyes: 'calm',
      irisColor: '#4a2e23',
      outfit: 'jacket',
      outfitColor: '#d4578a',
      pantsColor: '#383c48',
      shoesColor: '#7a4b2a',
      faceAcc: 'none',
      headgear: 'none',
      heldItem: 'none',
    },
  },
  'cyber-mage': {
    id: 'cyber-mage',
    name: 'Rune (AI)',
    role: 'Prompt Wizard',
    config: {
      skin: 'porcelain',
      hair: 'spiky',
      hairColor: '#8b5cf6',
      eyes: 'sparkle',
      irisColor: '#6d28d9',
      outfit: 'robe',
      outfitColor: '#4f63e7',
      pantsColor: '#1e2430',
      shoesColor: '#4b3d35',
      faceAcc: 'round-glasses',
      headgear: 'halo',
      heldItem: 'wand',
    },
  },
  'lab-scientist': {
    id: 'lab-scientist',
    name: 'Dr. Ada',
    role: 'Eval Scientist',
    config: {
      skin: 'bronze',
      hair: 'curly',
      hairColor: '#2b2e3b',
      eyes: 'focused',
      irisColor: '#3b251c',
      outfit: 'labcoat',
      outfitColor: '#278fa3',
      pantsColor: '#2b3d59',
      shoesColor: '#4b3d35',
      faceAcc: 'glasses',
      headgear: 'none',
      heldItem: 'coffee',
    },
  },
};

export const CANONICAL_POSES = [
  'idle_0',
  'idle_1',
  'idle_blink',
  'walk_right_0',
  'walk_right_1',
  'walk_right_2',
  'walk_left_0',
  'walk_left_1',
  'walk_left_2',
  'work_0',
  'work_1',
  'react_0',
  'react_1',
];

export const STATE_ANIMATIONS = {
  idle:         { frames: ['idle_0', 'idle_0', 'idle_0', 'idle_1', 'idle_1', 'idle_0', 'idle_blink', 'idle_0'], fps: 5 },
  'walk-right': { frames: ['walk_right_0', 'walk_right_1', 'walk_right_2', 'walk_right_1'], fps: 8 },
  'walk-left':  { frames: ['walk_left_0', 'walk_left_1', 'walk_left_2', 'walk_left_1'], fps: 8 },
  working:      { frames: ['work_0', 'work_1'], fps: 7 },
  thinking:     { frames: ['idle_0', 'idle_1', 'idle_0', 'idle_1'], fps: 3 },
  celebrate:    { frames: ['react_0', 'react_1', 'react_0', 'idle_0'], fps: 7 },
  alert:        { frames: ['react_0', 'react_1'], fps: 8 },
  error:        { frames: ['react_0', 'react_0', 'idle_0'], fps: 8 },
  sleeping:     { frames: ['idle_blink', 'idle_blink', 'idle_1'], fps: 2 },
};

/** Accepted state aliases (older docs shipped `walking`). */
export const STATE_ALIASES = {
  walking: 'walk-right',
  walk: 'walk-right',
  walk_right: 'walk-right',
  walk_left: 'walk-left',
  work: 'working',
  think: 'thinking',
  sleep: 'sleeping',
  idle_blink: 'idle',
};

/**
 * Resolve any state string into `{ state, anim, known }`.
 * Aliases map onto canonical states; unknown values fall back to `idle` and
 * are reported as `known: false` so callers can warn once.
 */
export function resolveStateAnim(state) {
  const raw = typeof state === 'string' ? state.trim() : '';
  const canonical = STATE_ALIASES[raw] || raw;
  const anim = STATE_ANIMATIONS[canonical];
  if (anim) return { state: canonical, anim, known: true };
  return { state: 'idle', anim: STATE_ANIMATIONS.idle, known: raw === '' || raw === 'idle' };
}

/**
 * Deterministically generate a harmonized modular agent config from any seed string (e.g. agent ID).
 */
export function generateAgentFromSeed(seedStr) {
  const rand = seededRandom(seedStr);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const skinKeys = Object.keys(SKIN_PALETTES);

  const headgearPool = ['none', 'none', 'headphones', 'straw-hat', 'cap', 'beanie', 'crown', 'halo', 'cat-ears'];
  const faceAccPool = ['none', 'none', 'none', 'glasses', 'round-glasses', 'shades', 'bandaid'];
  const heldPool = ['none', 'none', 'book', 'badge', 'coffee', 'wand', 'sprout'];

  return {
    skin: pick(skinKeys),
    hair: pick(HAIR_STYLES).id,
    hairColor: pick(HAIR_SWATCHES),
    eyes: pick(EYE_STYLES).id,
    irisColor: '#3b251c',
    outfit: pick(OUTFIT_STYLES).id,
    outfitColor: pick(OUTFIT_SWATCHES),
    pantsColor: pick(PANTS_SWATCHES),
    shoesColor: pick(['#7a4b2a', '#4b3626', '#2b3040', '#8c3b3b']),
    faceAcc: pick(faceAccPool),
    headgear: pick(headgearPool),
    heldItem: pick(heldPool),
  };
}

function drawGrid(ctx, grid, pal, ox, oy) {
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const col = pal[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + c, oy + r, 1, 1);
    }
  }
}

/**
 * Compute pose kinematics & palette tokens once per frame.
 */
function resolvePoseContext(rawConfig, poseName, state, tick) {
  const cfg = { ...DEFAULT_CONFIG, ...rawConfig };
  const skin = SKIN_PALETTES[cfg.skin] || SKIN_PALETTES.warm;
  const hairRamp = makeHueShiftedRamp(cfg.hairColor);
  const outfitRamp = makeHueShiftedRamp(cfg.outfitColor);
  const pantsRamp = makeHueShiftedRamp(cfg.pantsColor);
  const shoesRamp = makeHueShiftedRamp(cfg.shoesColor);

  const isLeft = poseName.startsWith('walk_left');
  const isRight = poseName.startsWith('walk_right');
  const isSide = isLeft || isRight;
  const isReact = poseName.startsWith('react');
  const isBlink = poseName === 'idle_blink';

  let poseKey = 'front';
  let legsKey = 'front';
  if (isSide) {
    if (poseName.endsWith('_0')) { poseKey = 'walk-a'; legsKey = 'walk-a'; }
    else if (poseName.endsWith('_1')) { poseKey = 'walk-pass'; legsKey = 'walk-pass'; }
    else { poseKey = 'walk-b'; legsKey = 'walk-b'; }
  } else if (poseName === 'work_0') {
    poseKey = 'work-a';
  } else if (poseName === 'work_1') {
    poseKey = 'work-b';
  } else if (isReact) {
    poseKey = 'react';
    legsKey = 'react';
  }

  // Crisp integer vertical micro-kinematics (in 1x native 24×28 pixels)
  let wholeDy = 0;
  let headDy = 0;
  let torsoDy = 0;
  if (poseName === 'idle_1' || poseName === 'work_1') {
    headDy = 1;
    torsoDy = 1;
  } else if (poseKey === 'walk-pass') {
    wholeDy = -1;
  } else if (poseName === 'react_1') {
    wholeDy = -2;
  }

  const shakeX = state === 'error' ? (tick % 2 === 0 ? -1 : 1) : 0;

  return {
    cfg,
    skin,
    hairRamp,
    outfitRamp,
    pantsRamp,
    shoesRamp,
    isLeft,
    isSide,
    isReact,
    isBlink,
    poseKey,
    legsKey,
    wholeDy,
    headDy,
    torsoDy,
    shakeX,
  };
}

/**
 * Render one specific named layer from LAYER_DEFS onto a 24×46 canvas context.
 * Used both by the full compositor AND by the Exploded Layer Stack Inspector!
 */
export function renderLayer(ctx, layerId, pctx, state, tick, oy = HEADROOM) {
  const {
    cfg,
    skin,
    hairRamp,
    outfitRamp,
    pantsRamp,
    shoesRamp,
    isLeft,
    isSide,
    isReact,
    isBlink,
    poseKey,
    legsKey,
    wholeDy,
    headDy,
    torsoDy,
    shakeX,
  } = pctx;

  if (layerId === 'shadow') {
    drawShadowLayer(ctx, oy, state, tick);
    return;
  }

  if (layerId === 'fx') {
    if (state === 'working') {
      drawWorkingPropLayer(ctx, oy, tick);
    }
    const extraLift = cfg.headgear === 'halo' ? 7 : (cfg.headgear === 'crown' || cfg.heldItem === 'sprout' ? 5 : 0);
    drawStatusFxLayer(ctx, oy, state, tick, extraLift);
    return;
  }

  // All character anatomy & wearable layers share horizontal mirroring + error shake + vertical jump
  ctx.save();
  ctx.translate(shakeX, oy + wholeDy);
  if (isLeft) {
    ctx.translate(GRID_W, 0);
    ctx.scale(-1, 1);
  }

  const hairDef = HAIR_LAYERS[cfg.hair] || HAIR_LAYERS.messy;
  const hairPal = { O: hairRamp.o, D: hairRamp.d, M: hairRamp.m, L: hairRamp.l, H: hairRamp.h };
  const skinPal = { O: skin.o, D: skin.d, M: skin.m, L: skin.l, H: skin.h, B: skin.b };

  if (layerId === 'backHair') {
    if (hairDef.back) {
      drawGrid(ctx, hairDef.back.map, hairPal, 0, hairDef.back.oy + headDy);
    }
  } else if (layerId === 'legs') {
    const legsPal = {
      p: pantsRamp.o, q: pantsRamp.d, r: pantsRamp.m, s: pantsRamp.l,
      k: shoesRamp.o, u: shoesRamp.d, v: shoesRamp.m, w: shoesRamp.l,
    };
    drawGrid(ctx, LEGS_POSES[legsKey] || LEGS_POSES.front, legsPal, 0, 20);
  } else if (layerId === 'body') {
    drawGrid(ctx, BODY_SKIN_POSES[poseKey] || BODY_SKIN_POSES.front, skinPal, 0, 13 + torsoDy);
  } else if (layerId === 'outfit') {
    const outfitPal = {
      O: outfitRamp.o,
      D: outfitRamp.d,
      M: outfitRamp.m,
      L: outfitRamp.l,
      H: outfitRamp.h,
      W: '#f8fafc',
      G: '#cbd5e1',
      P: pantsRamp.m,
      Y: '#facc15',
    };
    drawGrid(ctx, getOutfitBaseMap(poseKey), outfitPal, 0, 13 + torsoDy);
    const detail = OUTFIT_DETAILS[cfg.outfit];
    if (detail) {
      const detailMap = isSide ? detail.side : detail.front;
      if (detailMap) drawGrid(ctx, detailMap, outfitPal, 0, 13 + torsoDy);
    }
  } else if (layerId === 'head') {
    drawGrid(ctx, isSide ? HEAD_SIDE : HEAD_FRONT, skinPal, 0, 1 + headDy);
  } else if (layerId === 'face') {
    drawFaceLayer(ctx, {
      eyeStyle: cfg.eyes,
      irisColor: cfg.irisColor || '#6e402a',
      skinOutline: skin.o,
      skinShadow: skin.d,
      isSide,
      isBlink,
      state,
      headDy,
    });
  } else if (layerId === 'frontHair') {
    const front = isSide ? hairDef.side : hairDef.front;
    if (front) {
      drawGrid(ctx, front.map, hairPal, 0, front.oy + headDy);
    }
  } else if (layerId === 'faceAcc') {
    drawFaceAccessory(ctx, cfg.faceAcc, { isSide, headDy });
  } else if (layerId === 'headgear') {
    drawHeadgear(ctx, cfg.headgear, { isSide, headDy, tick, outfitRamp });
  } else if (layerId === 'heldItem') {
    drawHeldItem(ctx, cfg.heldItem, { isSide, isReact, headDy, torsoDy, tick });
  }

  ctx.restore();
}

/**
 * Full Modular Layer Pipeline render onto a 24×46 logical canvas context.
 */
export function renderModularAgent(ctx, options, poseName = 'idle_0', tick = 0) {
  const {
    config = DEFAULT_CONFIG,
    state = 'idle',
    visibleLayers = null, // optional Set/object of enabled layer IDs
    showShadow = true,
    showFx = true,
    oy = HEADROOM,
  } = options;

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.imageSmoothingEnabled = false;

  const pctx = resolvePoseContext(config, poseName, state, tick);

  for (const { id } of LAYER_DEFS) {
    if (id === 'shadow' && !showShadow) continue;
    if (id === 'fx' && !showFx) continue;
    if (visibleLayers && visibleLayers[id] === false) continue;
    renderLayer(ctx, id, pctx, state, tick, oy);
  }
}

/**
 * Helper for the Studio Layer Stack Inspector: render a single isolated layer onto a 24×46 context.
 */
export function renderIsolatedLayer(ctx, layerId, config, poseName = 'idle_0', state = 'idle', tick = 0) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.imageSmoothingEnabled = false;
  const pctx = resolvePoseContext(config, poseName, state, tick);
  renderLayer(ctx, layerId, pctx, state, tick, HEADROOM);
}

export {
  SKIN_PALETTES,
  HAIR_SWATCHES,
  OUTFIT_SWATCHES,
  PANTS_SWATCHES,
  HAIR_STYLES,
  OUTFIT_STYLES,
  EYE_STYLES,
  FACE_ACCESSORIES,
  HEADGEAR_STYLES,
  HELD_ITEMS,
};
