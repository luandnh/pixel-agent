/**
 * Pixel-Agent Modular Engine — 16-bit Hue-Shifted Palette & Seed System
 * ---------------------------------------------------------------------
 * Professional pixel art never shades by merely adding black or white.
 * Instead, shadows shift slightly cooler (toward blue/violet) and highlights
 * shift slightly warmer (toward yellow/cream), creating vibrant Stardew/RPG depth.
 */

export const SKIN_PALETTES = {
  porcelain: { label: 'Porcelain', h: '#fff0e0', l: '#ffdcc2', m: '#f4be96', d: '#d69069', o: '#522f24', b: '#f28c8c' },
  fair:      { label: 'Fair',      h: '#ffe7cc', l: '#ffd1a8', m: '#f2b586', d: '#cc8456', o: '#4e2b1f', b: '#ec8282' },
  warm:      { label: 'Warm',      h: '#ffdab0', l: '#f7bf8a', m: '#e49e67', d: '#ba7242', o: '#462519', b: '#e37777' },
  golden:    { label: 'Golden',    h: '#f5c78c', l: '#e3aa69', m: '#ca8948', d: '#9c5f2b', o: '#3e2012', b: '#d46d68' },
  tan:       { label: 'Tan',       h: '#df9f70', l: '#c88354', m: '#a8643a', d: '#7d4423', o: '#351b0f', b: '#c25d5d' },
  bronze:    { label: 'Bronze',    h: '#bd7c52', l: '#a2613b', m: '#844a2a', d: '#5e3119', o: '#2a130a', b: '#a64d4d' },
  deep:      { label: 'Deep',      h: '#945c3e', l: '#78462c', m: '#5d331f', d: '#402113', o: '#1f0e07', b: '#873e3e' },
};

export const HAIR_SWATCHES = [
  '#2b2e3b', // Ink Charcoal
  '#4f2f21', // Espresso Brown
  '#7d4226', // Chestnut
  '#b55b2c', // Auburn Ginger
  '#e0b44c', // Honey Blonde
  '#dfe4ec', // Silver White
  '#3b82f6', // Cyber Cobalt
  '#ec4899', // Bubblegum Pink
  '#8b5cf6', // Mystic Violet
  '#10b981', // Emerald Mint
];

export const OUTFIT_SWATCHES = [
  '#dc3f3c', // Dev Red
  '#389b58', // Ops Green
  '#7850c4', // Scholar Purple
  '#278fa3', // Explorer Teal
  '#dfa42e', // Lead Gold
  '#d4578a', // Design Rose
  '#4f63e7', // Indigo
  '#3b4252', // Slate Tech
  '#ea6c2b', // Sunset Orange
  '#e2e8f0', // Lab White
];

export const PANTS_SWATCHES = [
  '#383c48', // Charcoal Jeans
  '#2b3d59', // Navy Denim
  '#4b3d35', // Espresso Chino
  '#2d4239', // Olive Cargo
  '#473654', // Plum Slate
  '#1e2430', // Obsidian
];

export const DEFAULT_COLOR = '#6366f1';

/**
 * Normalize any user-supplied color into a 6-digit `#rrggbb` string.
 * Accepts `#rgb`, `#rrggbb` (alpha suffixes are dropped); anything else falls
 * back to `fallback` instead of silently turning into black.
 */
export function normalizeHex(hex, fallback = DEFAULT_COLOR) {
  const raw = String(hex ?? '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return '#' + raw.split('').map((c) => c + c).join('').toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}/.test(raw)) return '#' + raw.slice(0, 6).toLowerCase();
  return fallback;
}

function hexToRgb(hex) {
  const full = normalizeHex(hex).slice(1);
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [h * 360, s, l];
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v) => Math.max(0, Math.min(255, Math.round((v + m) * 255))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Generate a 5-tone hue-shifted 16-bit pixel-art ramp from any base hex color:
 *  - h: specular highlight (warmer, brighter)
 *  - l: light fill
 *  - m: base midtone
 *  - d: deep shadow (slightly cooler, richer)
 *  - o: dark tinted outline (never flat harsh black unless near-neutral)
 */
const rampCache = new Map();
const RAMP_CACHE_LIMIT = 512;

export function makeHueShiftedRamp(hex, { outlineDarkness = 0.20 } = {}) {
  const base = normalizeHex(hex);
  const cacheKey = base + '|' + outlineDarkness;
  const cached = rampCache.get(cacheKey);
  if (cached) return cached;
  if (rampCache.size >= RAMP_CACHE_LIMIT) rampCache.clear();

  const [r, g, b] = hexToRgb(base);
  const [h, s, l] = rgbToHsl(r, g, b);
  const isNeutral = s < 0.12;
  const isLight = l > 0.78;

  // Hue shift toward yellow (60deg) for highlights, toward indigo (250deg) for shadows
  const shiftToward = (srcH, targetH, amt) => {
    let diff = ((targetH - srcH + 540) % 360) - 180;
    return srcH + diff * amt;
  };

  const hiH = isNeutral ? h : shiftToward(h, 52, 0.14);
  const shH = isNeutral ? h : shiftToward(h, 255, 0.16);
  const outH = isNeutral ? 230 : shiftToward(h, 265, 0.22);

  const ramp = Object.freeze({
    h: hslToHex(hiH, Math.min(1, s * (isLight ? 0.65 : 0.92)), Math.min(0.97, l + (isLight ? 0.12 : 0.22))),
    l: hslToHex(hiH, Math.min(1, s * 0.96), Math.min(0.92, l + (isLight ? 0.06 : 0.11))),
    m: hslToHex(h, s, l),
    d: hslToHex(shH, Math.min(1, s * (isNeutral ? 1.0 : 1.08)), Math.max(0.14, l - (isLight ? 0.16 : 0.15))),
    o: isLight && isNeutral
      ? hslToHex(225, 0.14, 0.44) // Soft silver-slate outline for white/silver hair (like sample Char 4!)
      : hslToHex(outH, Math.min(0.55, s * 0.75 + 0.12), Math.max(0.10, Math.min(outlineDarkness, l * 0.40))),
  });
  rampCache.set(cacheKey, ramp);
  return ramp;
}

/**
 * Simple deterministic PRNG (Mulberry32) from string seed so any agent ID/name
 * always produces the exact same harmonized modular pixel agent!
 */
export function hashString(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || 'pixel-agent');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRandom(seedStr) {
  let a = hashString(seedStr);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
