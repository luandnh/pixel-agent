import '../src/pixel-agent.js';
import {
  GRID_W,
  GRID_H,
  CANVAS_W,
  CANVAS_H,
  LAYER_DEFS,
  PRESET_CHARACTERS,
  CANONICAL_POSES,
  STATE_ANIMATIONS,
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
  generateAgentFromSeed,
  renderModularAgent,
  renderIsolatedLayer,
} from '../src/modular-engine.js';
import {
  exportSpriteSheetPNG,
  exportMetadataJSON,
  exportAnimatedGIF,
  exportPixelSVG,
} from '../src/exporter.js';

const ALL_STATES = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk-right', label: 'Walk →' },
  { id: 'walk-left', label: '← Walk' },
  { id: 'working', label: 'Working' },
  { id: 'thinking', label: 'Thinking' },
  { id: 'celebrate', label: 'Celebrate' },
  { id: 'alert', label: 'Alert' },
  { id: 'error', label: 'Error' },
  { id: 'sleeping', label: 'Sleeping' },
];

const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// ==================== TAB SWITCHING ====================
function switchTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${tabId}`));
}
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// ==================== STUDIO STATE ====================
const mainPlayer = document.getElementById('main-player');
const studio = {
  activePreset: 'dev-headphones',
  activeSeed: '',
  config: { ...PRESET_CHARACTERS['dev-headphones'].config },
  state: 'working',
  bubble: 'Analyzing code...',
  scale: 5,
  fps: 1,
  visibleLayers: Object.fromEntries(LAYER_DEFS.map((l) => [l.id, true])),
};

function updateEmbedCode() {
  const attrs = [];
  if (studio.activeSeed) {
    attrs.push(`seed="${studio.activeSeed}"`);
  } else if (studio.activePreset) {
    attrs.push(`preset="${studio.activePreset}"`);
  } else {
    attrs.push(
      `skin="${studio.config.skin}"`,
      `hair="${studio.config.hair}"`,
      `hair-color="${studio.config.hairColor}"`,
      `eyes="${studio.config.eyes}"`,
      `outfit="${studio.config.outfit}"`,
      `outfit-color="${studio.config.outfitColor}"`,
      `pants-color="${studio.config.pantsColor}"`
    );
    if (studio.config.faceAcc !== 'none') attrs.push(`face-acc="${studio.config.faceAcc}"`);
    if (studio.config.headgear !== 'none') attrs.push(`headgear="${studio.config.headgear}"`);
    if (studio.config.heldItem !== 'none') attrs.push(`held-item="${studio.config.heldItem}"`);
  }
  attrs.push(`state="${studio.state}"`, `scale="${studio.scale}"`);
  if (studio.fps !== 1) attrs.push(`fps-multiplier="${studio.fps}"`);
  if (studio.bubble.trim()) attrs.push(`bubble="${studio.bubble.replace(/"/g, '&quot;')}"`);
  document.getElementById('embed-code').textContent = `<pixel-agent ${attrs.join(' ')}></pixel-agent>`;
}

function applyStudio() {
  // Clear preset/seed attributes so explicit modular attributes drive live preview
  mainPlayer.removeAttribute('preset');
  mainPlayer.removeAttribute('seed');
  mainPlayer.setAttribute('skin', studio.config.skin);
  mainPlayer.setAttribute('hair', studio.config.hair);
  mainPlayer.setAttribute('hair-color', studio.config.hairColor);
  mainPlayer.setAttribute('eyes', studio.config.eyes);
  mainPlayer.setAttribute('iris-color', studio.config.irisColor || '#4a2e23');
  mainPlayer.setAttribute('outfit', studio.config.outfit);
  mainPlayer.setAttribute('outfit-color', studio.config.outfitColor);
  mainPlayer.setAttribute('pants-color', studio.config.pantsColor);
  mainPlayer.setAttribute('shoes-color', studio.config.shoesColor || '#7a4b2a');
  mainPlayer.setAttribute('face-acc', studio.config.faceAcc);
  mainPlayer.setAttribute('headgear', studio.config.headgear);
  mainPlayer.setAttribute('held-item', studio.config.heldItem);
  mainPlayer.setAttribute('state', studio.state);
  mainPlayer.setAttribute('scale', String(studio.scale));
  mainPlayer.setAttribute('fps-multiplier', String(studio.fps));
  if (studio.bubble.trim()) mainPlayer.setAttribute('bubble', studio.bubble);
  else mainPlayer.removeAttribute('bubble');
  mainPlayer.setVisibleLayers(studio.visibleLayers);

  const activeLayerCount = Object.values(studio.visibleLayers).filter(Boolean).length;
  document.getElementById('state-badge').textContent = studio.state;
  document.getElementById('stage-meta').textContent =
    `24×28 grid + 18px headroom • ${activeLayerCount}/12 layers • ${studio.scale}x → ${CANVAS_W * studio.scale}×${CANVAS_H * studio.scale}px`;

  updateEmbedCode();
  renderLayerInspector();
  renderFilmstrip();
}

// ==================== PRESET CARDS ====================
function renderPresetCards() {
  const grid = document.getElementById('preset-grid');
  grid.innerHTML = '';
  Object.values(PRESET_CHARACTERS).forEach((p) => {
    const btn = document.createElement('button');
    btn.className = 'preset-card' + (studio.activePreset === p.id ? ' selected' : '');
    const c = document.createElement('canvas');
    c.width = CANVAS_W * 2;
    c.height = CANVAS_H * 2;
    c.style.width = `${CANVAS_W * 2}px`;
    c.style.height = `${CANVAS_H * 2}px`;
    const off = document.createElement('canvas');
    off.width = CANVAS_W;
    off.height = CANVAS_H;
    renderModularAgent(off.getContext('2d'), { config: p.config, state: 'idle', showShadow: true, showFx: false }, 'idle_0', 0);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, c.width, c.height);

    const lbl = document.createElement('span');
    lbl.textContent = p.name;
    btn.append(c, lbl);
    btn.onclick = () => {
      studio.activePreset = p.id;
      studio.activeSeed = '';
      studio.config = { ...p.config };
      document.getElementById('seed-input').value = '';
      renderAllControls();
      applyStudio();
    };
    grid.appendChild(btn);
  });
}

// ==================== COMPOSER CONTROLS ====================
function renderPills(containerId, items, key) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  items.forEach((item) => {
    const btn = document.createElement('button');
    btn.className = 'pill' + (studio.config[key] === item.id ? ' active' : '');
    btn.textContent = item.label;
    btn.onclick = () => {
      studio.activePreset = '';
      studio.activeSeed = '';
      studio.config[key] = item.id;
      renderAllControls();
      applyStudio();
    };
    el.appendChild(btn);
  });
}

function renderSkinSwatches() {
  const el = document.getElementById('ctrl-skin');
  el.innerHTML = '';
  Object.entries(SKIN_PALETTES).forEach(([id, pal]) => {
    const sw = document.createElement('button');
    sw.className = 'swatch' + (studio.config.skin === id ? ' active' : '');
    sw.style.background = pal.m;
    sw.title = pal.label;
    sw.onclick = () => {
      studio.activePreset = '';
      studio.activeSeed = '';
      studio.config.skin = id;
      renderAllControls();
      applyStudio();
    };
    el.appendChild(sw);
  });
}

function renderColorSwatches(containerId, swatches, key) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  swatches.forEach((hex) => {
    const sw = document.createElement('button');
    sw.className = 'swatch' + (studio.config[key].toLowerCase() === hex.toLowerCase() ? ' active' : '');
    sw.style.background = hex;
    sw.onclick = () => {
      studio.activePreset = '';
      studio.activeSeed = '';
      studio.config[key] = hex;
      renderAllControls();
      applyStudio();
    };
    el.appendChild(sw);
  });
  const picker = document.createElement('input');
  picker.type = 'color';
  picker.value = studio.config[key];
  picker.oninput = (e) => {
    studio.activePreset = '';
    studio.activeSeed = '';
    studio.config[key] = e.target.value;
    applyStudio();
  };
  el.appendChild(picker);
}

function renderStatePills() {
  const el = document.getElementById('ctrl-states');
  el.innerHTML = '';
  ALL_STATES.forEach((st) => {
    const btn = document.createElement('button');
    btn.className = 'pill' + (studio.state === st.id ? ' active' : '');
    btn.textContent = st.label;
    btn.onclick = () => {
      studio.state = st.id;
      renderStatePills();
      applyStudio();
    };
    el.appendChild(btn);
  });
}

function renderAllControls() {
  renderPresetCards();
  renderSkinSwatches();
  renderPills('ctrl-hair', HAIR_STYLES, 'hair');
  renderColorSwatches('ctrl-hair-color', HAIR_SWATCHES, 'hairColor');
  renderPills('ctrl-eyes', EYE_STYLES, 'eyes');
  renderPills('ctrl-outfit', OUTFIT_STYLES, 'outfit');
  renderColorSwatches('ctrl-outfit-color', OUTFIT_SWATCHES, 'outfitColor');
  renderColorSwatches('ctrl-pants-color', PANTS_SWATCHES, 'pantsColor');
  renderPills('ctrl-face-acc', FACE_ACCESSORIES, 'faceAcc');
  renderPills('ctrl-headgear', HEADGEAR_STYLES, 'headgear');
  renderPills('ctrl-held', HELD_ITEMS, 'heldItem');
  renderStatePills();
}

// ==================== EXPLODED LAYER STACK INSPECTOR ====================
function renderLayerInspector() {
  const grid = document.getElementById('layer-grid');
  grid.innerHTML = '';
  const samplePose = (STATE_ANIMATIONS[studio.state]?.frames?.[0]) || 'idle_0';

  LAYER_DEFS.forEach((layer) => {
    const on = Boolean(studio.visibleLayers[layer.id]);
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'layer-tile' + (on ? '' : ' off');
    tile.setAttribute('aria-pressed', String(on));
    tile.title = `${on ? 'Hide' : 'Show'} layer ${layer.label}`;

    const c = document.createElement('canvas');
    c.width = CANVAS_W * 2;
    c.height = CANVAS_H * 2;
    c.setAttribute('aria-hidden', 'true');
    const off = document.createElement('canvas');
    off.width = CANVAS_W;
    off.height = CANVAS_H;
    renderIsolatedLayer(off.getContext('2d'), layer.id, studio.config, samplePose, studio.state, 1);

    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, c.width, c.height);

    const pill = document.createElement('span');
    pill.className = 'state-pill';
    pill.textContent = on ? 'ON' : 'OFF';

    const lbl = document.createElement('div');
    lbl.className = 'lbl';
    lbl.textContent = layer.label;

    tile.append(pill, c, lbl);
    tile.onclick = () => {
      studio.visibleLayers[layer.id] = !studio.visibleLayers[layer.id];
      applyStudio();
    };
    grid.appendChild(tile);
  });
}

// ==================== 13-FRAME PROCEDURAL FILMSTRIP ====================
function renderFilmstrip() {
  const strip = document.getElementById('filmstrip');
  strip.innerHTML = '';
  CANONICAL_POSES.forEach((poseName, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'film-frame';
    const c = document.createElement('canvas');
    c.width = CANVAS_W * 2;
    c.height = CANVAS_H * 2;
    const off = document.createElement('canvas');
    off.width = CANVAS_W;
    off.height = CANVAS_H;
    renderModularAgent(
      off.getContext('2d'),
      {
        config: studio.config,
        state: poseName.startsWith('react') ? 'celebrate' : 'idle',
        visibleLayers: studio.visibleLayers,
        showShadow: true,
        showFx: false,
      },
      poseName,
      idx
    );
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, c.width, c.height);

    const lbl = document.createElement('span');
    lbl.textContent = poseName;
    wrap.append(c, lbl);
    strip.appendChild(wrap);
  });
}

// ==================== STUDIO INTERACTIONS & EXPORTS ====================
document.getElementById('btn-randomize').onclick = () => {
  const seed = 'agent-' + Math.floor(1000 + Math.random() * 9000);
  studio.activePreset = '';
  studio.activeSeed = seed;
  studio.config = generateAgentFromSeed(seed);
  document.getElementById('seed-input').value = seed;
  renderAllControls();
  applyStudio();
};

document.getElementById('btn-apply-seed').onclick = () => {
  const val = document.getElementById('seed-input').value.trim();
  if (!val) return;
  studio.activePreset = '';
  studio.activeSeed = val;
  studio.config = generateAgentFromSeed(val);
  renderAllControls();
  applyStudio();
  showToast(`Generated modular agent from seed "${val}"`);
};

document.getElementById('btn-reset-layers').onclick = () => {
  LAYER_DEFS.forEach((l) => { studio.visibleLayers[l.id] = true; });
  applyStudio();
};

document.getElementById('ctrl-bubble').addEventListener('input', (e) => {
  studio.bubble = e.target.value;
  applyStudio();
});
document.getElementById('ctrl-scale').addEventListener('input', (e) => {
  studio.scale = Number(e.target.value);
  document.getElementById('scale-val').textContent = `${studio.scale}x`;
  applyStudio();
});
document.getElementById('ctrl-fps').addEventListener('input', (e) => {
  studio.fps = Number(e.target.value);
  document.getElementById('fps-val').textContent = `${studio.fps.toFixed(2).replace(/\.00$/, '.0')}x`;
  applyStudio();
});

document.querySelectorAll('[data-stage-bg]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-stage-bg]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const stage = document.getElementById('main-stage');
    stage.classList.remove('stage-bg-checker', 'stage-bg-grass', 'stage-bg-light');
    stage.classList.add(btn.dataset.stageBg);
  });
});

document.getElementById('btn-export-gif').onclick = () => {
  const frames = mainPlayer.engine.captureFrames('state');
  const anim = STATE_ANIMATIONS[studio.state] || STATE_ANIMATIONS.idle;
  exportAnimatedGIF(frames, anim.fps * studio.fps, `modular-agent-${studio.state}.gif`, 4);
  showToast(`Exported modular-agent-${studio.state}.gif!`);
};

document.getElementById('btn-export-png').onclick = async () => {
  const frames = mainPlayer.engine.captureFrames('sheet');
  await exportSpriteSheetPNG(frames, 'modular-agent-sheet-2x.png', 2);
  showToast('Exported 13-frame transparent Sprite Sheet PNG (48×64 per frame)!');
};

document.getElementById('btn-export-svg').onclick = () => {
  const [single] = mainPlayer.engine.captureFrames('single');
  exportPixelSVG(single, `modular-agent-${studio.state}.svg`, 8);
  showToast('Exported crisp Pixel Vector SVG!');
};

document.getElementById('btn-export-json').onclick = () => {
  exportMetadataJSON(
    {
      engine: 'pixel-agent-modular',
      grid: { w: GRID_W, h: GRID_H },
      preset: studio.activePreset || null,
      seed: studio.activeSeed || null,
      config: studio.config,
      animations: STATE_ANIMATIONS,
    },
    'modular-agent-config.json'
  );
  showToast('Exported modular-agent-config.json!');
};

document.getElementById('btn-copy-html').onclick = () => {
  navigator.clipboard?.writeText(document.getElementById('embed-code').textContent);
  showToast('Copied <pixel-agent> HTML snippet!');
};

// ==================== TAB 2: INFINITE SEED GALLERY ====================
let gallerySeedOffset = 1;
let galleryState = 'idle';

function renderGalleryStatePills() {
  const el = document.getElementById('gallery-state-pills');
  el.innerHTML = '';
  ['idle', 'working', 'thinking', 'celebrate', 'walk-right'].forEach((st) => {
    const btn = document.createElement('button');
    btn.className = 'pill' + (galleryState === st ? ' active' : '');
    btn.textContent = st;
    btn.onclick = () => {
      galleryState = st;
      renderGalleryStatePills();
      document.querySelectorAll('#seed-gallery pixel-agent').forEach((pa) => pa.setAttribute('state', st));
    };
    el.appendChild(btn);
  });
}

function renderSeedGallery() {
  const grid = document.getElementById('seed-gallery');
  const prefix = document.getElementById('gallery-prefix').value.trim() || 'agent-';
  grid.innerHTML = '';

  for (let i = 0; i < 16; i++) {
    const seed = `${prefix}${String(gallerySeedOffset + i).padStart(3, '0')}`;
    const cfg = generateAgentFromSeed(seed);
    const card = document.createElement('div');
    card.className = 'seed-card';

    const pa = document.createElement('pixel-agent');
    pa.setAttribute('seed', seed);
    pa.setAttribute('state', galleryState);
    pa.setAttribute('scale', '3');

    const idEl = document.createElement('div');
    idEl.className = 'seed-id';
    idEl.textContent = seed;

    const meta = document.createElement('div');
    meta.className = 'seed-meta';
    meta.textContent = `${cfg.hair} • ${cfg.outfit}` + (cfg.headgear !== 'none' ? ` • ${cfg.headgear}` : '');

    card.append(pa, idEl, meta);
    card.onclick = () => {
      studio.activePreset = '';
      studio.activeSeed = seed;
      studio.config = { ...cfg };
      document.getElementById('seed-input').value = seed;
      renderAllControls();
      applyStudio();
      switchTab('studio');
      showToast(`Loaded "${seed}" into Modular Studio!`);
    };
    grid.appendChild(card);
  }
}

document.getElementById('btn-regen-gallery').onclick = () => {
  gallerySeedOffset += 16;
  renderSeedGallery();
};
document.getElementById('gallery-prefix').addEventListener('change', () => {
  gallerySeedOffset = 1;
  renderSeedGallery();
});

// ==================== TAB 3: VIRTUAL OFFICE (16-bit Top-Down 2.5D RPG Canvas) ====================
const officeCanvas = document.getElementById('office-scene-canvas');
const octx = officeCanvas.getContext('2d');
const O_W = 320, O_H = 180, O_SCALE = 3, O_WALL = 40;
const oSpriteBuf = document.createElement('canvas');
oSpriteBuf.width = CANVAS_W;
oSpriteBuf.height = CANVAS_H;
const oSpriteCtx = oSpriteBuf.getContext('2d');

const O_ROOM = {
  outline: '#3e332e', shadow: '#141828', trim: '#5b4b41', trimHi: '#786559',
  wall: '#e6dccb', wallHi: '#efe7d9', wallShade: '#d5c7b2',
  rail: '#b3885c', railHi: '#cca478', wainscot: '#a87d52', wainscotGroove: '#936a43',
  base: '#7a5738', baseShade: '#5d4029',
  floor: '#caa57c', floorAlt: '#c39d74', floorHi: '#d3b088', seam: '#b48d65',
  tileLight: '#e3dcd0', tileDark: '#d6cebf', tileGrout: '#c5bca9',
  entryMat: '#5e7e78', entryMatHi: '#74968f', entryMatEdge: '#415954',
  carpet: '#62807a', carpetShade: '#4a645f', carpetHi: '#779790', carpetInner: '#6b8a84',
  techMat: '#9aa4b0', techMatShade: '#86909e', techMatEdge: '#66707d',
  glassTop: '#243554', glassMid: '#375078', glassBot: '#5b769e', glassGlint: '#a5c2e2',
  star: '#f8f2dc', moon: '#f7e7b8', sunShaft: '#fff4d6', moonShaft: '#cce0ff',
};
const O_F = {
  outline: '#3e332e', woodOutline: '#563822', metalOutline: '#384152', fabricOutline: '#4b2d34', plantOutline: '#22452b',
  wood: '#bc8854', woodHi: '#d8a874', woodFront: '#996a3e', woodShade: '#7d5430',
  walnut: '#9a6840', walnutHi: '#b98558', walnutFront: '#7d5130', walnutShade: '#623d23',
  metal: '#a2adb9', metalHi: '#c8d1db', metalMid: '#7d8896', metalDk: '#525c6b',
  crt: '#c6ced8', crtBackHi: '#dfe5ec', crtShade: '#9aa4b2', crtBezel: '#4b5566', keyboard: '#d6dce3', screen: '#1f283d',
  screenOn: '#3cd08a', screenBlue: '#56b4f5', screenDim: '#247f64', screenWarn: '#f08b49', screenErr: '#e35d5b', screenText: '#d4fff0',
  chair: '#2f4568', chairHi: '#4a6691', chairShade: '#21324d', chairEdge: '#162236',
  stool: '#4d7c7a', stoolHi: '#6b9e9b', stoolEdge: '#2e4f4e',
  cable: '#3b4252', cableTrim: '#d9a441',
  plant: '#489d56', plantShade: '#317540', plantHi: '#76c473', pot: '#c47551', potHi: '#dc906b', potShade: '#965235',
  sofa: '#c6665b', sofaHi: '#de8478', sofaShade: '#9e4a42', pillowCream: '#f2e8d4', pillowTeal: '#5ea59c',
  fridge: '#dce5df', fridgeHi: '#eff5f0', fridgeShade: '#b7c7bd',
  espresso: '#5b4e4c', espressoHi: '#857774', espressoAccent: '#d49a4a',
  water: '#7ad4ea', waterHi: '#bceef9', waterShade: '#4ba7c2',
  paper: '#f5f0e4', paperShade: '#d8d0be', white: '#fbf8f0', dark: '#2c2f3b', gold: '#dca948',
  crate: '#cfa879', crateHi: '#e2c197', crateShade: '#a67f52', door: '#ab7646', doorHi: '#c4905c', doorShade: '#845730',
};
const O_BOOKS = ['#cc5a56', '#dfa742', '#4e8bc4', '#8b6bbf', '#e7dec8', '#4fa65a', '#c85e8c', '#43949c'];

const oWave = (ms, period, phase = 0) => { const t = ms / period + phase; return t - Math.floor(t); };
const oPulse = (ms, period, phase = 0) => 0.5 - 0.5 * Math.cos(oWave(ms, period, phase) * Math.PI * 2);
const oRect = (x, y, w, h, col) => { octx.fillStyle = col; octx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
const oAlpha = (a, x, y, w, h, col) => { octx.globalAlpha = a; oRect(x, y, w, h, col); octx.globalAlpha = 1; };
const oBox = (x, y, w, h, fill, edge = O_F.woodOutline, hi = O_F.woodHi) => {
  oRect(x - 1, y - 1, w + 2, h + 2, edge);
  oRect(x, y, w, h, fill);
  if (w >= 4 && h >= 3) oRect(x, y, w, 1, hi);
};
const oShadow = (cx, base, w, h = 4, alpha = 0.24) => {
  const rw = Math.max(4, Math.round(w)), rh = Math.max(2, Math.round(h));
  const l = Math.round(cx - rw / 2), t = Math.round(base - rh / 2);
  oAlpha(alpha * 0.65, l + 1, t, rw - 2, rh, O_ROOM.shadow);
  oAlpha(alpha, l, t + 1, rw, Math.max(1, rh - 2), O_ROOM.shadow);
};

// Waypoints anchored strictly to the 4 functional zones & clear corridors
const O_ANCHORS = {
  work:    [{ x: 80, y: 72 }, { x: 125, y: 72 }, { x: 147, y: 72 }, { x: 80, y: 106 }, { x: 136, y: 106 }, { x: 298, y: 74 }],
  meeting: [{ x: 196, y: 68 }, { x: 228, y: 68 }, { x: 212, y: 87 }, { x: 184, y: 80 }, { x: 240, y: 80 }, { x: 212, y: 66 }],
  ship:    [{ x: 86, y: 114 }, { x: 120, y: 114 }, { x: 156, y: 114 }, { x: 192, y: 114 }, { x: 226, y: 114 }, { x: 258, y: 114 }],
  alert:   [{ x: 80, y: 72 }, { x: 136, y: 106 }, { x: 274, y: 74 }, { x: 298, y: 74 }, { x: 196, y: 68 }, { x: 80, y: 106 }],
  break:   [{ x: 242, y: 158 }, { x: 272, y: 158 }, { x: 54, y: 146 }, { x: 82, y: 146 }, { x: 194, y: 152 }, { x: 34, y: 146 }],
  corridorY: [113, 116, 119],
};

const officeActors = [
  { label: 'Alex',  config: { ...PRESET_CHARACTERS['dev-headphones'].config }, x: 80,  y: 72,  tx: 80,  ty: 72,  state: 'working',  bubble: 'Coding API...',  roaming: false, frame: 0, acc: 0, tick: 0 },
  { label: 'Linh',  config: { ...PRESET_CHARACTERS['scholar-glasses'].config }, x: 196, y: 68,  tx: 196, ty: 68,  state: 'thinking', bubble: 'Reading RFC...', roaming: false, frame: 0, acc: 0, tick: 2 },
  { label: 'Kai',   config: { ...PRESET_CHARACTERS['explorer-hat'].config },    x: 125, y: 72,  tx: 125, ty: 72,  state: 'working',  bubble: 'Web scout...',   roaming: false, frame: 0, acc: 0, tick: 4 },
  { label: 'Nova',  config: { ...PRESET_CHARACTERS['lead-silver'].config, headgear: 'crown' }, x: 162, y: 115, tx: 228, ty: 115, state: 'walk-right', bubble: 'Checking sprint', roaming: true, frame: 0, acc: 0, tick: 1 },
  { label: 'Rune',  config: { ...PRESET_CHARACTERS['cyber-mage'].config },      x: 80,  y: 106, tx: 80,  ty: 106, state: 'working',  bubble: 'Running evals',  roaming: false, frame: 0, acc: 0, tick: 3 },
  { label: 'Bot42', config: generateAgentFromSeed('office-bot-42'),              x: 256, y: 158, tx: 256, ty: 158, state: 'idle',     bubble: 'Lounge break',   roaming: false, frame: 0, acc: 0, tick: 5 },
];

const O_SCENARIOS = {
  sprint:   { anchors: O_ANCHORS.work,    items: [
    { state: 'working', bubble: 'Coding feature...', roam: false },
    { state: 'working', bubble: 'Reviewing PR #24',  roam: false },
    { state: 'working', bubble: 'Indexing docs...',  roam: false },
    { state: 'working', bubble: 'Orchestrating...',  roam: false },
    { state: 'working', bubble: 'Tuning prompts!',   roam: false },
    { state: 'working', bubble: 'Checking servers',  roam: false },
  ]},
  research: { anchors: O_ANCHORS.meeting, items: [
    { state: 'thinking', bubble: 'Analyzing graph',  roam: false },
    { state: 'thinking', bubble: 'Comparing specs',  roam: false },
    { state: 'thinking', bubble: 'Whiteboard sync',  roam: false },
    { state: 'thinking', bubble: 'Updating Kanban',  roam: false },
    { state: 'working',  bubble: 'Drafting memo',    roam: false },
    { state: 'thinking', bubble: 'Cross-checking',   roam: false },
  ]},
  ship:     { anchors: O_ANCHORS.ship,    items: [
    { state: 'celebrate', bubble: 'Shipped v2.0!', roam: false },
    { state: 'celebrate', bubble: 'Zero bugs!',    roam: false },
    { state: 'celebrate', bubble: 'All green!',    roam: false },
    { state: 'celebrate', bubble: 'Great team!',   roam: false },
    { state: 'celebrate', bubble: 'Live on prod!', roam: false },
    { state: 'celebrate', bubble: 'Woohoo!',       roam: false },
  ]},
  bug:      { anchors: O_ANCHORS.alert,   items: [
    { state: 'alert', bubble: '500 on /api!',   roam: false },
    { state: 'error', bubble: 'Trace found!',   roam: false },
    { state: 'alert', bubble: 'Checking files', roam: false },
    { state: 'alert', bubble: 'Server hot!',    roam: false },
    { state: 'error', bubble: 'Patching now!',  roam: false },
    { state: 'alert', bubble: 'Paging on-call', roam: false },
  ]},
  break:    { anchors: O_ANCHORS.break,   items: [
    { state: 'sleeping', bubble: '',              roam: false },
    { state: 'sleeping', bubble: '',              roam: false },
    { state: 'idle',     bubble: 'Espresso time', roam: false },
    { state: 'idle',     bubble: 'Cold brew!',    roam: false },
    { state: 'thinking', bubble: 'Reading book',  roam: false },
    { state: 'idle',     bubble: 'Hydrating',     roam: false },
  ]},
  roam:     { anchors: null,              items: [
    { state: 'walk-right', bubble: 'Patrolling...',  roam: true },
    { state: 'walk-left',  bubble: 'Walking hall',   roam: true },
    { state: 'walk-left',  bubble: 'Exploring...',   roam: true },
    { state: 'walk-right', bubble: 'Checking in',    roam: true },
    { state: 'walk-left',  bubble: 'Stretching!',    roam: true },
    { state: 'walk-right', bubble: 'Roaming!',       roam: true },
  ]},
};

document.querySelectorAll('[data-scenario]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const sc = O_SCENARIOS[btn.dataset.scenario];
    if (!sc) return;
    officeActors.forEach((a, i) => {
      const item = sc.items[i % sc.items.length];
      a.roaming = item.roam;
      a.desiredState = item.state;
      a.bubble = item.bubble;
      if (sc.anchors) {
        const pt = sc.anchors[i % sc.anchors.length];
        a.tx = pt.x;
        a.ty = pt.y;
      } else {
        a.tx = 44 + ((i * 43 + 20) % 220);
        a.ty = O_ANCHORS.corridorY[i % O_ANCHORS.corridorY.length];
      }
    });
  });
});

officeCanvas.addEventListener('click', (e) => {
  const r = officeCanvas.getBoundingClientRect();
  const wx = ((e.clientX - r.left) / r.width) * O_W;
  const wy = ((e.clientY - r.top) / r.height) * O_H;
  let hit = null, best = 18;
  for (const a of officeActors) {
    const d = Math.hypot(wx - a.x, wy - (a.y - 14));
    if (d < best) { best = d; hit = a; }
  }
  if (hit) {
    hit.roaming = false;
    hit.tx = hit.x;
    hit.ty = hit.y;
    hit.state = 'celebrate';
    hit.desiredState = 'celebrate';
    hit.bubble = 'Ready for the next task!';
    setTimeout(() => {
      if (hit.state === 'celebrate') {
        hit.state = 'idle';
        hit.desiredState = 'idle';
        hit.bubble = '';
      }
    }, 2200);
  }
});

function drawOfficeRoom25D(elapsed) {
  // Back wall (3/4 perspective: cream plaster + chair rail + oak wainscot + baseboard)
  oRect(0, 0, O_W, O_H, O_ROOM.trim);
  oRect(2, 1, O_W - 4, 2, O_ROOM.trimHi);
  oRect(2, 3, O_W - 4, 1, O_ROOM.outline);
  oRect(2, 4, O_W - 4, 22, O_ROOM.wall);
  oRect(2, 4, O_W - 4, 2, O_ROOM.wallHi);
  for (let x = 42; x < O_W - 12; x += 40) oRect(x, 5, 1, 21, O_ROOM.wallShade);
  oRect(2, 26, O_W - 4, 1, O_ROOM.railHi);
  oRect(2, 27, O_W - 4, 1, O_ROOM.rail);
  oRect(2, 28, O_W - 4, 9, O_ROOM.wainscot);
  for (let x = 6; x < O_W - 4; x += 8) oRect(x, 28, 1, 9, O_ROOM.wainscotGroove);
  oRect(2, 37, O_W - 4, 2, O_ROOM.base);
  oRect(2, 39, O_W - 4, 1, O_ROOM.baseShade);

  // Tall wooden entrance door (x=13..37, y=6..40)
  oBox(11, 5, 28, 35, O_F.woodShade, O_F.woodOutline, O_F.woodHi);
  oRect(13, 6, 24, 34, O_F.door);
  oBox(17, 10, 16, 12, O_ROOM.glassMid, O_F.woodOutline, O_F.doorHi);
  oRect(18, 11, 3, 9, O_ROOM.glassGlint);
  oRect(17, 26, 16, 11, O_F.doorShade);
  oRect(18, 27, 14, 9, O_F.door);
  oRect(32, 25, 2, 3, O_F.gold);

  // Framed botanical art + analog clock
  oBox(45, 9, 12, 13, O_F.paper, O_F.woodOutline, O_F.white);
  oRect(47, 11, 8, 9, '#d8e6dc');
  oRect(49, 17, 4, 3, O_F.pot);
  oRect(50, 13, 2, 4, O_F.plant);
  oBox(61, 8, 14, 14, O_F.paper, O_F.woodOutline, O_F.white);
  oRect(67, 10, 2, 1, O_F.metalDk);
  oRect(67, 19, 2, 1, O_F.metalDk);
  oRect(68, 12, 1, 3, O_F.dark);
  oRect(68, 15, 4, 1, '#c9544d');

  // Large panoramic 3-pane window
  oAlpha(0.16, 79, 31, 80, 2, O_ROOM.shadow);
  oBox(81, 6, 76, 22, O_ROOM.glassTop, O_F.woodOutline, O_F.woodHi);
  oRect(82, 7, 74, 10, O_ROOM.glassTop);
  oRect(82, 17, 74, 6, O_ROOM.glassMid);
  oRect(82, 23, 74, 4, O_ROOM.glassBot);
  for (let i = 0; i < 10; i++) {
    const s = ((i + 3) * 2246822519) % 1000003;
    oAlpha(0.3 + 0.6 * oPulse(elapsed, 2400 + i * 300, i * 0.13), 85 + (s % 68), 8 + ((s >>> 6) % 11), 1, 1, O_ROOM.star);
  }
  oRect(141, 11, 5, 5, O_ROOM.moon);
  oRect(143, 11, 4, 5, O_ROOM.glassTop);
  oRect(106, 6, 2, 22, O_F.wood);
  oRect(131, 6, 2, 22, O_F.wood);
  oBox(79, 28, 80, 2, O_F.woodHi, O_F.woodOutline, O_F.white);

  // Wall Whiteboard & Kanban board (Meeting Corner)
  oAlpha(0.14, 170, 29, 43, 2, O_ROOM.shadow);
  oBox(170, 7, 42, 20, O_F.white, O_F.metalDk, O_F.white);
  oRect(174, 11, 8, 5, '#cfe7fa'); oRect(186, 11, 9, 5, '#d1f0e1'); oRect(198, 11, 9, 5, '#fbe0d6');
  oRect(174, 19, 16, 1, O_F.metalMid); oRect(192, 19, 13, 1, '#4b8ec8');
  oRect(172, 27, 38, 2, O_F.metal);

  oAlpha(0.14, 218, 29, 37, 2, O_ROOM.shadow);
  oBox(218, 8, 36, 19, '#b98d5f', O_F.woodOutline, '#cfa678');
  oRect(230, 10, 1, 15, '#9a7048'); oRect(242, 10, 1, 15, '#9a7048');
  [[221,11,'#f6db74'],[221,17,'#f6b2a6'],[233,11,'#a4d9f5'],[233,17,'#f6db74'],[245,11,'#a8e3b0'],[245,17,'#a8e3b0']].forEach(([nx,ny,c]) => oRect(nx, ny, 7, 4, c));

  // Low-contrast warm honey-birch plank floor
  oRect(2, O_WALL, O_W - 4, O_H - O_WALL - 2, O_ROOM.floor);
  for (let y = O_WALL, r = 0; y < O_H - 2; y += 10, r++) {
    const h = Math.min(10, O_H - 2 - y);
    oRect(2, y, O_W - 4, h, r % 2 === 0 ? O_ROOM.floor : O_ROOM.floorAlt);
    oRect(2, y, O_W - 4, 1, O_ROOM.seam);
    if (h >= 3) oRect(2, y + 1, O_W - 4, 1, O_ROOM.floorHi);
    for (let x = 2 + (r % 2 === 0 ? 20 : 44); x < O_W - 2; x += 48) oRect(x, y + 1, 1, Math.max(1, h - 1), O_ROOM.seam);
  }
  for (let i = 0; i < 5; i++) oAlpha(0.16 - i * 0.03, 2, O_WALL + i, O_W - 4, 1, O_ROOM.shadow);

  // Entry tiles + Pantry ceramic tiles + Tech slate mat & cable duct + Lounge woven rug
  for (let j = 0; j < 24; j += 8) for (let i = 0; i < 36; i += 8) oRect(4 + i, O_WALL + j, Math.min(8, 36 - i), 8, ((i / 8 + j / 8) % 2 === 0) ? O_ROOM.tileLight : O_ROOM.tileDark);
  oBox(13, O_WALL + 2, 22, 7, O_ROOM.entryMat, O_ROOM.entryMatEdge, O_ROOM.entryMatHi);

  oRect(4, 121, 123, 1, O_F.woodShade); oRect(126, 122, 1, 55, O_F.woodShade);
  for (let j = 0; j < 55; j += 9) for (let i = 0; i < 122; i += 9) {
    const tw = Math.min(9, 122 - i), th = Math.min(9, 55 - j);
    oRect(4 + i, 122 + j, tw, th, ((Math.floor(i / 9) + Math.floor(j / 9)) % 2 === 0) ? O_ROOM.tileLight : O_ROOM.tileDark);
    oRect(4 + i, 122 + j, tw, 1, O_ROOM.tileGrout);
    oRect(4 + i, 122 + j, 1, th, O_ROOM.tileGrout);
  }

  oRect(259, 41, 56, 68, O_ROOM.techMatEdge);
  oRect(260, 42, 54, 66, O_ROOM.techMat);
  oRect(296, 62, 4, 20, O_F.cable);
  oRect(272, 78, 28, 4, O_F.cable);
  for (let x = 274; x < 298; x += 6) oRect(x, 79, 3, 2, O_F.cableTrim);
  oRect(297, 65, 2, 3, O_F.cableTrim); oRect(297, 71, 2, 3, O_F.cableTrim);

  oAlpha(0.16, 175, 175, 140, 2, O_ROOM.shadow);
  oRect(173, 117, 142, 58, O_ROOM.carpetShade);
  oRect(174, 118, 140, 56, O_ROOM.carpet);
  oRect(177, 121, 134, 50, O_ROOM.carpetHi);
  oRect(179, 123, 130, 46, O_ROOM.carpetInner);

  // Soft translucent moonlight + warm rim shafts from night window
  const b = 0.11 + 0.03 * oPulse(elapsed, 7200);
  for (let i = 0; i < 44; i += 2) {
    const a = b * (1 - (i / 44) * 0.88), sh = Math.round(i * 0.3);
    oAlpha(a, 84 + sh, O_WALL + i, 21, 2, O_ROOM.moonShaft);
    oAlpha(a, 110 + sh, O_WALL + i, 21, 2, O_ROOM.moonShaft);
    oAlpha(a, 136 + sh, O_WALL + i, 19, 2, O_ROOM.moonShaft);
  }
}

function drawOfficeSwivelChair(cx, y) {
  oShadow(cx, y + 1, 14, 4, 0.24);
  oRect(cx - 5, y - 1, 10, 2, O_F.metalDk);
  oRect(cx - 1, y - 6, 2, 5, O_F.metalMid);
  oBox(cx - 6, y - 9, 12, 4, O_F.chairShade, O_F.chairEdge, O_F.chair);
  oRect(cx - 6, y - 21, 12, 1, O_F.chairEdge);
  oRect(cx - 7, y - 20, 14, 10, O_F.chairEdge);
  oRect(cx - 5, y - 20, 10, 1, O_F.chairHi);
  oRect(cx - 6, y - 19, 12, 8, O_F.chair);
  oRect(cx - 5, y - 18, 10, 1, O_F.chairHi);
  oRect(cx - 5, y - 15, 10, 2, O_F.chairShade);
}

function drawOfficeMeetingStool(cx, y) {
  oShadow(cx, y + 1, 10, 3, 0.22);
  oRect(cx - 3, y - 3, 1, 4, O_F.metalDk); oRect(cx + 2, y - 3, 1, 4, O_F.metalDk);
  oRect(cx - 4, y - 7, 8, 4, O_F.stoolEdge);
  oRect(cx - 3, y - 8, 6, 1, O_F.stoolEdge);
  oRect(cx - 3, y - 7, 6, 3, O_F.stool);
  oRect(cx - 2, y - 7, 4, 1, O_F.stoolHi);
}

function drawOfficeDesk25D(cx, y, w, { walnut, dual, lamp, active, alert }, elapsed) {
  const x = Math.round(cx - w / 2), top = y - 11;
  oShadow(cx, y + 1, w + 4, 5, 0.26);
  oRect(x + 2, top + 10, 2, 3, O_F.metalDk);
  oRect(x + w - 4, top + 10, 2, 3, O_F.metalDk);
  oBox(x, top + 6, w, 4, walnut ? O_F.walnutFront : O_F.woodFront, O_F.woodOutline, walnut ? O_F.walnutShade : O_F.woodShade);
  oBox(x, top, w, 6, walnut ? O_F.walnut : O_F.wood, O_F.woodOutline, walnut ? O_F.walnutHi : O_F.woodHi);

  // Back-facing monitor: matte brushed-slate back shell + VESA neck + upward/deskward screen glow
  const backMon = (mx, ph) => {
    const my = top - 5;
    const col = alert ? O_F.screenErr : active ? O_F.screenOn : O_F.screenBlue;
    if (active || alert) {
      const glow = 0.2 + 0.1 * oPulse(elapsed, 2000, ph * 0.01);
      oAlpha(glow, mx - 2, top - 2, 17, 5, col);
      oAlpha(glow * 0.55, mx - 4, top, 21, 4, col);
    }
    oRect(mx + 3, top + 3, 7, 2, O_F.metalDk);
    oRect(mx + 5, top, 3, 3, O_F.metalMid);
    oRect(mx, my - 1, 13, 1, O_F.metalOutline);
    oRect(mx - 1, my, 15, 8, O_F.metalOutline);
    oRect(mx, my + 8, 13, 1, O_F.metalOutline);
    oRect(mx, my, 13, 8, O_F.crt);
    oRect(mx + 1, my, 11, 1, O_F.crtBackHi);
    oRect(mx, my + 6, 13, 2, O_F.crtShade);
    oRect(mx + 4, my + 2, 5, 3, O_F.crtShade);
    oRect(mx + 5, my + 3, 3, 1, O_F.metalDk);
    if (oWave(elapsed + ph, 1200) < 0.7) oRect(mx + 11, my + 7, 1, 1, col);
  };
  if (dual) {
    oRect(x + 5, top + 1, 9, 2, O_F.keyboard);
    oRect(x + w - 14, top + 1, 9, 2, O_F.keyboard);
    backMon(x + 3, 11); backMon(x + w - 16, 73);
  } else {
    oRect(x + 11, top + 1, 10, 2, O_F.keyboard);
    oRect(x + 5, top + 1, 3, 3, O_F.white);
    if (lamp) {
      oRect(x + 2, top - 4, 2, 5, O_F.gold);
      oBox(x + 1, top - 6, 5, 3, O_F.gold, O_F.woodOutline, O_F.white);
      oAlpha(0.16, x + 1, top - 1, 10, 5, O_ROOM.sunShaft);
    }
    backMon(x + w - 15, x * 7);
  }
}

function drawOfficeMonstera(cx, base, elapsed) {
  oShadow(cx, base + 1, 14, 4, 0.24);
  oBox(cx - 5, base - 8, 10, 8, O_F.pot, O_F.woodOutline, O_F.potHi);
  oRect(cx - 6, base - 9, 12, 2, O_F.potHi);
  const sw = Math.round(Math.sin((elapsed / 3000 + cx * 0.04) * Math.PI * 2));
  oRect(cx - 7 + sw, base - 16, 14, 7, O_F.plantOutline);
  oRect(cx - 6 + sw, base - 15, 12, 5, O_F.plantShade);
  oBox(cx - 9 + sw, base - 18, 6, 5, O_F.plant, O_F.plantOutline, O_F.plantHi);
  oBox(cx + 3 + sw, base - 19, 6, 5, O_F.plant, O_F.plantOutline, O_F.plantHi);
  oBox(cx - 3 + sw, base - 23, 7, 7, O_F.plant, O_F.plantOutline, O_F.plantHi);
  oBox(cx - 4, base - 13, 8, 4, O_F.plantHi, O_F.plantOutline, O_F.plantHi);
}

let lastOfficeTick = performance.now();

  const officeView = document.getElementById('view-office');
  let officeElapsed = 0;
function officeLoop(now) {
  const dt = Math.min(80, Math.max(0, now - lastOfficeTick));
  lastOfficeTick = now;
    // Skip the 960×540 scene redraw while another tab is open or the page is hidden.
    if (!officeView.classList.contains('active') || document.hidden) {
      requestAnimationFrame(officeLoop);
      return;
    }
    officeElapsed += dt;

  // Step agents smoothly along corridors / to target anchors
  for (const a of officeActors) {
    const dx = a.tx - a.x, dy = a.ty - a.y, dist = Math.hypot(dx, dy);
    if (dist > 1.2) {
      const step = (42 * dt) / 1000;
      const k = Math.min(1, step / dist);
      a.x += dx * k;
      a.y += dy * k;
      a.state = dx < -0.2 ? 'walk-left' : 'walk-right';
    } else if (a.roaming) {
      a.tx = 44 + Math.random() * 216;
      a.ty = O_ANCHORS.corridorY[Math.floor(Math.random() * O_ANCHORS.corridorY.length)];
    } else if (a.desiredState) {
      a.state = a.desiredState;
    }
    const anim = STATE_ANIMATIONS[a.state] || STATE_ANIMATIONS.idle;
    a.acc += dt;
    const dur = 1000 / anim.fps;
    if (a.acc >= dur) {
      a.acc %= dur;
      a.frame = (a.frame + 1) % anim.frames.length;
      a.tick = (a.tick + 1) % 10000;
    }
  }

  octx.setTransform(O_SCALE, 0, 0, O_SCALE, 0, 0);
  octx.imageSmoothingEnabled = false;
  drawOfficeRoom25D(officeElapsed);

  const workActive = officeActors.some((a) => a.state === 'working');
  const alertActive = officeActors.some((a) => a.state === 'alert' || a.state === 'error');

  const drawables = [
    // Swivel chairs behind Work Zone seats (shifted clear of entry mat)
    { y: 66, o: 0, fn: () => { drawOfficeSwivelChair(80, 72); drawOfficeSwivelChair(125, 72); drawOfficeSwivelChair(147, 72); } },
    { y: 100, o: 0, fn: () => { drawOfficeSwivelChair(80, 106); drawOfficeSwivelChair(136, 106); } },
    // 2x2 2.5D Work Zone desks (Y+1 so walking agents in corridor below pass in front!)
    { y: 73, o: 0, fn: () => {
      drawOfficeDesk25D(80, 72, 44, { walnut: true, lamp: true, active: workActive }, officeElapsed);
      drawOfficeDesk25D(136, 72, 50, { dual: true, active: workActive }, officeElapsed);
    }},
    { y: 107, o: 0, fn: () => {
      drawOfficeDesk25D(80, 106, 44, { active: workActive }, officeElapsed);
      drawOfficeDesk25D(136, 106, 44, { active: workActive, alert: alertActive }, officeElapsed);
    }},
    // Zone 2 Cohesive Meeting Corner: Huddle Table near wall Whiteboard/Kanban + 3 stools
    { y: 63, o: 0, fn: () => { drawOfficeMeetingStool(196, 68); drawOfficeMeetingStool(228, 68); } },
    { y: 80, o: 0, fn: () => {
      oShadow(212, 81, 48, 5, 0.25);
      oRect(194, 80, 2, 3, O_F.metalDk); oRect(228, 80, 2, 3, O_F.metalDk);
      oBox(190, 76, 44, 4, O_F.woodFront, O_F.woodOutline, O_F.woodShade);
      oBox(190, 68, 44, 8, O_F.wood, O_F.woodOutline, O_F.woodHi);
      oRect(196, 70, 12, 5, O_F.paper); oRect(213, 70, 5, 4, '#f6db74'); oRect(228, 70, 3, 3, O_F.white);
    }},
    { y: 87, o: 0, fn: () => drawOfficeMeetingStool(212, 87) },
    // Zone 4 Tech Corner (Filing Cabinet, Server Rack, Storage Boxes)
    { y: 62, o: 0, fn: () => {
      oShadow(272, 65, 20, 4, 0.24);
      oBox(263, 44, 18, 20, O_F.metal, O_F.metalOutline, O_F.metalHi);
      oRect(264, 51, 16, 1, O_F.metalDk); oRect(264, 58, 16, 1, O_F.metalDk);
      oShadow(298, 65, 20, 5, 0.28);
      oBox(289, 36, 18, 28, O_F.metalDk, O_F.metalOutline, O_F.metal);
      for (let r = 0; r < 5; r++) {
        const sy = 38 + r * 5;
        oRect(291, sy, 11, 3, O_F.screen);
        const lit = oWave(officeElapsed, 1100 + r * 140, r * 0.27) < 0.55;
        const led = !lit ? O_F.metalDk : r % 3 === 0 ? O_F.screenOn : r % 3 === 1 ? O_F.screenWarn : O_F.screenBlue;
        oRect(303, sy + 1, 2, 2, led);
        if (lit) oAlpha(0.2, 302, sy, 4, 4, led);
      }
    }},
    { y: 96, o: 0, fn: () => {
      oShadow(298, 99, 22, 4, 0.24);
      oBox(288, 89, 11, 9, O_F.crate, O_F.woodOutline, O_F.crateHi);
      oBox(299, 88, 10, 10, O_F.crateShade, O_F.woodOutline, O_F.crate);
      oBox(293, 82, 10, 7, O_F.crate, O_F.woodOutline, O_F.crateHi);
    }},
    // Zone 3 Pantry & Coffee Bar (open top entry, separate Y-sort for cooler vs counter)
    { y: 149, o: 0, fn: () => {
      oShadow(16, 150, 14, 4, 0.25);
      oBox(10, 136, 12, 13, O_F.fridge, O_F.metalOutline, O_F.fridgeHi);
      oBox(11, 127, 10, 9, O_F.water, O_F.metalOutline, O_F.waterHi);
    }},
    { y: 171, o: 0, fn: () => {
      oShadow(52, 172, 80, 5, 0.26);
      oBox(14, 160, 76, 11, O_F.woodFront, O_F.woodOutline, O_F.woodShade);
      oBox(13, 155, 78, 5, O_F.woodHi, O_F.woodOutline, O_F.paper);
      oBox(20, 145, 12, 10, O_F.espresso, O_F.outline, O_F.espressoHi);
      oRect(29, 147, 2, 1, O_F.screenOn);
      for (let i = 0; i < 3; i++) oBox(38 + i * 8, 151, 4, 4, i === 1 ? O_F.pillowTeal : O_F.white, O_F.metalOutline, O_F.white);
      oShadow(103, 172, 20, 5, 0.26);
      oBox(94, 149, 17, 22, O_F.fridge, O_F.metalOutline, O_F.fridgeHi);
      oRect(95, 156, 15, 1, O_F.fridgeShade); oRect(107, 159, 1, 5, O_F.metalDk);
      oShadow(118, 172, 10, 3, 0.24);
      oBox(114, 161, 8, 10, O_F.metalMid, O_F.metalOutline, O_F.metalHi);
    }},
    // Zone 4 Lounge Bookcase (100% INSIDE the rug!), Sofa, and dynamic Y-sorted Coffee Table
    { y: 144, o: 0, fn: () => {
      oShadow(194, 147, 27, 4, 0.25);
      oBox(182, 122, 24, 24, O_F.wood, O_F.woodOutline, O_F.woodHi);
      for (let r = 0; r < 3; r++) {
        const sy = 124 + r * 7;
        oRect(183, sy + 6, 22, 1, O_F.woodOutline);
        for (let b = 0; b < 7; b++) oRect(184 + b * 3, sy + 1 + ((r + b) % 2), 2, 5 - ((r + b) % 2), O_BOOKS[(r * 7 + b) % O_BOOKS.length]);
      }
    }},
    { y: 152, o: 0, fn: () => {
      oShadow(258, 164, 82, 6, 0.25);
      oBox(219, 144, 78, 17, O_F.sofa, O_F.fabricOutline, O_F.sofaHi);
      oBox(217, 147, 5, 13, O_F.sofaHi, O_F.fabricOutline, O_F.sofaHi);
      oBox(294, 147, 5, 13, O_F.sofaHi, O_F.fabricOutline, O_F.sofaHi);
      oBox(224, 147, 7, 5, O_F.pillowCream, O_F.fabricOutline, O_F.white);
      oBox(285, 147, 7, 5, O_F.pillowTeal, O_F.fabricOutline, O_F.waterHi);
    }},
    { y: 162, o: 0, fn: () => {
      oShadow(258, 164, 36, 4, 0.24);
      oRect(243, 160, 2, 4, O_F.woodShade); oRect(271, 160, 2, 4, O_F.woodShade);
      oBox(241, 158, 34, 3, O_F.woodFront, O_F.woodOutline, O_F.woodShade);
      oBox(241, 153, 34, 6, O_F.wood, O_F.woodOutline, O_F.woodHi);
      oRect(266, 151, 4, 4, O_F.white); oRect(245, 154, 8, 3, O_F.paper);
    }},
    // 4 Lush Corner Monstera Plants (corners & zone boundaries only)
    ...[ [44, 47], [165, 47], [142, 171], [307, 169] ].map(([px, py]) => ({
      y: py, o: 0, fn: () => drawOfficeMonstera(px, py, officeElapsed),
    })),
  ];

  // Add live Modular Pixel Agents into the exact same dynamic Y-sorted pass!
  for (const a of officeActors) {
    drawables.push({
      y: a.y - 1,
      o: 1,
      fn: () => {
        const anim = STATE_ANIMATIONS[a.state] || STATE_ANIMATIONS.idle;
        const pose = anim.frames[a.frame % anim.frames.length];
        // Suppress built-in working laptop when seated behind a Work Zone desk (avoid double monitor)
        const seatedAtDesk = a.state === 'working' && a.x < 165 && (Math.abs(a.y - 72) < 6 || Math.abs(a.y - 106) < 6);
        const showFx = !seatedAtDesk && !(a.state === 'sleeping' && a.bubble);
        renderModularAgent(oSpriteCtx, { config: a.config, state: a.state, showShadow: true, showFx }, pose, a.tick);
        octx.drawImage(oSpriteBuf, Math.round(a.x - CANVAS_W / 2), Math.round(a.y - CANVAS_H));
      },
    });
  }

  drawables.sort((a, b) => a.y - b.y || a.o - b.o);
  for (const d of drawables) d.fn();

  // Crisp name tags + speech bubbles on top, bubbles anchored above the sprite box
  // (FX headroom included) and pointing down at their agent.
  octx.font = '700 5.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  const plates = officeActors.map((a) => {
    const w = Math.max(20, a.label.length * 3.6 + 6);
    return { cx: Math.round(a.x), cy: Math.round(a.y + 5), w, h: 7 };
  });
  const hitsPlate = (x, y, w, h) =>
    plates.some((p) => Math.abs(x + w / 2 - p.cx) < (w + p.w) / 2 && Math.abs(y + h / 2 - p.cy) < (h + p.h) / 2);
  const clampX = (x, w) => Math.max(4, Math.min(O_W - w - 4, x));

  for (const a of officeActors) {
    const lx = Math.round(a.x);
    const ly = Math.round(a.y + 5);
    const lw = Math.max(20, a.label.length * 3.6 + 6);
    oAlpha(0.82, lx - lw / 2, ly - 3, lw, 7, '#1e2433');
    octx.fillStyle = '#f8fafc';
    octx.fillText(a.label, lx, ly + 0.5);

    if (!a.bubble) continue;
    const text = a.bubble.slice(0, 20);
    const bw = Math.min(72, Math.max(24, text.length * 3.3 + 8));
    let bx = Math.round(clampX(Math.round(a.x - bw / 2), bw));
    let by = Math.max(4, Math.min(O_H - 26, Math.round(a.y - CANVAS_H - 2)));
    // Nudge the bubble clear of any colleague's nameplate instead of covering it.
    if (hitsPlate(bx, by, bw, 11)) {
      const candidates = [
        [bx, by - 14],
        [bx, by - 26],
        [clampX(bx - bw / 2 - 8, bw), by],
        [clampX(bx + bw / 2 + 8, bw), by],
      ];
      for (const [cx, cy] of candidates) {
        const ny = Math.max(4, cy);
        if (!hitsPlate(cx, ny, bw, 11)) {
          bx = cx;
          by = ny;
          break;
        }
      }
    }
    const ax = Math.max(bx + 3, Math.min(bx + bw - 4, lx));
    // pointer tail (3 rows) so the bubble clearly belongs to one agent
    oRect(ax - 2, by + 10, 5, 1, O_F.outline);
    oRect(ax - 1, by + 11, 3, 1, O_F.outline);
    oRect(ax, by + 12, 1, 1, O_F.outline);
    oRect(ax - 1, by + 10, 3, 1, O_F.paper);
    oRect(bx - 1, by - 1, bw + 2, 11, O_F.outline);
    oRect(bx, by, bw, 9, O_F.paper);
    octx.fillStyle = O_F.dark;
    octx.fillText(text, bx + bw / 2, by + 4.5);
  }

  requestAnimationFrame(officeLoop);
}
requestAnimationFrame(officeLoop);

// Boot Studio
renderAllControls();
applyStudio();
renderGalleryStatePills();
renderSeedGallery();
