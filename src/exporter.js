/**
 * Pixel-Agent Zero-Dependency Asset Exporter
 * ------------------------------------------
 * Exports any assembled Modular Pixel Agent directly from the browser into:
 *   1. Crisp Transparent PNG Sprite Sheet (1x = 24×46, 2x = 48×92, or 4x = 96×184)
 *   2. Phaser / PixiJS / PixelAgent JSON Metadata
 *   3. Animated GIF89a (pure-JS LZW encoder with transparency, median-cut palette above 255 colors)
 *   4. Crisp Pixel Vector SVG (<svg shape-rendering="crispEdges"> with run-length merged <rect>s)
 */

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Export an array of 1x logical frame canvases as a transparent PNG Sprite Sheet.
 */
export async function exportSpriteSheetPNG(frameCanvases, filename = 'pixel-agent-sheet.png', scale = 2) {
  if (!frameCanvases.length) return;
  const fw = frameCanvases[0].width * scale;
  const fh = frameCanvases[0].height * scale;
  const sheet = document.createElement('canvas');
  sheet.width = fw * frameCanvases.length;
  sheet.height = fh;
  const ctx = sheet.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  frameCanvases.forEach((fc, idx) => {
    ctx.drawImage(fc, idx * fw, 0, fw, fh);
  });

  const blob = await new Promise((resolve) => sheet.toBlob(resolve, 'image/png'));
  triggerDownload(blob, filename);
  return { width: sheet.width, height: sheet.height, frameWidth: fw, frameHeight: fh };
}

/**
 * Export JSON metadata / config.
 */
export function exportMetadataJSON(metaObj, filename = 'pixel-agent.json') {
  const blob = new Blob([JSON.stringify(metaObj, null, 2)], { type: 'application/json' });
  triggerDownload(blob, filename);
}

/**
 * Convert a 1x logical canvas into a razor-sharp, run-length optimized Pixel Art SVG string!
 */
export function canvasToPixelSVG(logicalCanvas, displayScale = 8) {
  const w = logicalCanvas.width;
  const h = logicalCanvas.height;
  const ctx = logicalCanvas.getContext('2d');
  const { data } = ctx.getImageData(0, 0, w, h);

  const rects = [];
  const toColor = (r, g, b, a) => {
    if (a === 255) {
      return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
    }
    return `rgba(${r},${g},${b},${(a / 255).toFixed(2)})`;
  };

  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const i = (y * w + x) * 4;
      if (data[i + 3] === 0) {
        x++;
        continue;
      }
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      let run = 1;
      while (x + run < w) {
        const j = (y * w + x + run) * 4;
        if (data[j] === r && data[j + 1] === g && data[j + 2] === b && data[j + 3] === a) {
          run++;
        } else {
          break;
        }
      }
      rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${toColor(r, g, b, a)}"/>`);
      x += run;
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * displayScale}" height="${h * displayScale}" shape-rendering="crispEdges">`,
    ...rects.map((line) => '  ' + line),
    '</svg>',
  ].join('\n');
}

export function exportPixelSVG(logicalCanvas, filename = 'pixel-agent.svg', displayScale = 8) {
  const svgStr = canvasToPixelSVG(logicalCanvas, displayScale);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, filename);
  return svgStr;
}

// ==================== PURE-JS ANIMATED GIF89a ENCODER ====================

export const GIF_MAX_COLORS = 255; // index 0 stays reserved for transparency

const TRANSPARENT_ALPHA = 128;

function colorKey(r, g, b) {
  return (r << 16) | (g << 8) | b;
}

/** Weighted-median cut: reduce an arbitrary color histogram to `maxColors` entries. */
function medianCut(entries, maxColors) {
  let boxes = [entries];
  const boxScore = (box) => {
    let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
    for (const c of box) {
      if (c[0] < rMin) rMin = c[0];
      if (c[0] > rMax) rMax = c[0];
      if (c[1] < gMin) gMin = c[1];
      if (c[1] > gMax) gMax = c[1];
      if (c[2] < bMin) bMin = c[2];
      if (c[2] > bMax) bMax = c[2];
    }
    return { range: Math.max(rMax - rMin, gMax - gMin, bMax - bMin), channel: [rMax - rMin, gMax - gMin, bMax - bMin].indexOf(Math.max(rMax - rMin, gMax - gMin, bMax - bMin)) };
  };

  while (boxes.length < maxColors) {
    let target = -1;
    let targetRange = -1;
    let targetChannel = 0;
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].length < 2) continue;
      const { range, channel } = boxScore(boxes[i]);
      if (range > targetRange) {
        targetRange = range;
        target = i;
        targetChannel = channel;
      }
    }
    if (target < 0 || targetRange <= 0) break;

    const box = boxes[target].slice().sort((a, b) => a[targetChannel] - b[targetChannel]);
    let total = 0;
    for (const c of box) total += c[3];
    let acc = 0;
    let cut = 1;
    for (let i = 0; i < box.length - 1; i++) {
      acc += box[i][3];
      if (acc >= total / 2) {
        cut = i + 1;
        break;
      }
    }
    boxes.splice(target, 1, box.slice(0, cut), box.slice(cut));
  }

  return boxes.map((box) => {
    let r = 0, g = 0, b = 0, n = 0;
    for (const c of box) {
      r += c[0] * c[3];
      g += c[1] * c[3];
      b += c[2] * c[3];
      n += c[3];
    }
    return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
  });
}

/**
 * Build a GIF global palette + indexed frames from RGBA frame buffers.
 * Exact when the frames use <= 255 distinct colors (all procedural pixel art),
 * weighted median-cut otherwise — never silently truncates the palette.
 */
export function quantizeFrames(framesRGBA) {
  const histogram = new Map();
  for (const data of framesRGBA) {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < TRANSPARENT_ALPHA) continue;
      const key = colorKey(data[i], data[i + 1], data[i + 2]);
      histogram.set(key, (histogram.get(key) || 0) + 1);
    }
  }

  const entries = [];
  for (const [key, count] of histogram) {
    entries.push([(key >> 16) & 255, (key >> 8) & 255, key & 255, count]);
  }
  entries.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);

  const opaqueColors =
    entries.length <= GIF_MAX_COLORS
      ? entries.map((c) => [c[0], c[1], c[2]])
      : medianCut(entries, GIF_MAX_COLORS);

  const palette = [[0, 0, 0]]; // index 0 = transparent key
  const exactLookup = new Map();
  for (const color of opaqueColors) {
    palette.push(color);
    if (palette.length - 1 <= GIF_MAX_COLORS) exactLookup.set(colorKey(color[0], color[1], color[2]), palette.length - 1);
  }

  // nearest-color cache for quantized (or exact-miss) lookups
  const nearestCache = new Map();
  const lookupIndex = (r, g, b) => {
    const key = colorKey(r, g, b);
    const exact = exactLookup.get(key);
    if (exact !== undefined) return exact;
    const cached = nearestCache.get(key);
    if (cached !== undefined) return cached;
    let best = 1;
    let bestDist = Infinity;
    for (let i = 1; i < palette.length; i++) {
      const c = palette[i];
      const dr = c[0] - r;
      const dg = c[1] - g;
      const db = c[2] - b;
      const dist = dr * dr + dg * dg + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
        if (dist === 0) break;
      }
    }
    nearestCache.set(key, best);
    return best;
  };

  const indexedFrames = framesRGBA.map((data) => {
    const out = new Uint8Array(data.length / 4);
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      out[p] = data[i + 3] < TRANSPARENT_ALPHA ? 0 : lookupIndex(data[i], data[i + 1], data[i + 2]);
    }
    return out;
  });

  let colorTableBits = 2;
  while ((1 << colorTableBits) < palette.length && colorTableBits < 8) colorTableBits++;
  const tableSize = 1 << colorTableBits;
  while (palette.length < tableSize) palette.push([0, 0, 0]);

  return { palette, colorTableBits, indexedFrames, uniqueColors: entries.length };
}

function lzwEncode(indices, minCodeSize) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  const bytes = [];
  let bitBuf = 0;
  let bitCount = 0;

  const emit = (code) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      bytes.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  let dict = new Map();
  const resetDict = () => {
    dict = new Map();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  emit(clearCode);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const found = dict.get(key);
    if (found !== undefined) {
      prefix = found;
    } else {
      emit(prefix);
      if (nextCode < 4096) {
        dict.set(key, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        emit(clearCode);
        resetDict();
      }
      prefix = k;
    }
  }
  emit(prefix);
  emit(eoiCode);
  if (bitCount > 0) bytes.push(bitBuf & 0xff);
  return bytes;
}

/**
 * Pure GIF89a encoder: RGBA frame buffers -> GIF bytes (no DOM required).
 */
export function encodeAnimatedGIFBytes(framesRGBA, width, height, fps = 6) {
  const w = width;
  const h = height;

  const { palette, colorTableBits, indexedFrames } = quantizeFrames(framesRGBA);
  const out = [];
  const pushStr = (s) => { for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); };
  const pushU16 = (v) => { out.push(v & 0xff, (v >> 8) & 0xff); };

  pushStr('GIF89a');
  pushU16(w);
  pushU16(h);
  out.push(0x80 | ((colorTableBits - 1) << 4) | (colorTableBits - 1), 0, 0);
  for (const [r, g, b] of palette) out.push(r, g, b);

  // NETSCAPE2.0 infinite loop
  out.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  out.push(0x03, 0x01, 0x00, 0x00, 0x00);

  const delayCs = Math.max(2, Math.round(100 / Math.max(1, fps)));
  const minCodeSize = Math.max(2, colorTableBits);

  for (const indices of indexedFrames) {
    out.push(0x21, 0xf9, 0x04, 0x09);
    pushU16(delayCs);
    out.push(0x00, 0x00);
    out.push(0x2c);
    pushU16(0); pushU16(0); pushU16(w); pushU16(h);
    out.push(0x00, minCodeSize);
    const lzw = lzwEncode(indices, minCodeSize);
    for (let i = 0; i < lzw.length; i += 255) {
      const chunk = lzw.slice(i, i + 255);
      out.push(chunk.length, ...chunk);
    }
    out.push(0x00);
  }
  out.push(0x3b);

  return new Uint8Array(out);
}

export function exportAnimatedGIF(frameCanvases, fps = 6, filename = 'pixel-agent.gif', scale = 4) {
  if (!frameCanvases.length) return;
  const w = frameCanvases[0].width * scale;
  const h = frameCanvases[0].height * scale;

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext('2d');
  tctx.imageSmoothingEnabled = false;

  const framesRGBA = frameCanvases.map((fc) => {
    tctx.clearRect(0, 0, w, h);
    tctx.drawImage(fc, 0, 0, w, h);
    return tctx.getImageData(0, 0, w, h).data;
  });

  const bytes = encodeAnimatedGIFBytes(framesRGBA, w, h, fps);
  const blob = new Blob([bytes], { type: 'image/gif' });
  triggerDownload(blob, filename);
  return { width: w, height: h, frames: frameCanvases.length };
}
