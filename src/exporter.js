/**
 * Pixel-Agent Zero-Dependency Asset Exporter
 * ------------------------------------------
 * Exports any assembled Modular Pixel Agent directly from the browser into:
 *   1. Crisp Transparent PNG Sprite Sheet (1x = 24×28, 2x = 48×56, or 4x = 96×112)
 *   2. Phaser / PixiJS / PixelAgent JSON Metadata
 *   3. Animated GIF89a (pure-JS LZW encoder with transparency)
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
  const ctx = logicalCanvas.getContext('2d', { willReadFrequently: true });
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

function buildGlobalPalette(framesRGBA) {
  const colorMap = new Map();
  const palette = [[0, 0, 0]]; // index 0 = transparent key

  const sampleColors = (quantShift) => {
    colorMap.clear();
    palette.length = 1;
    for (const data of framesRGBA) {
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        const r = (data[i] >> quantShift) << quantShift;
        const g = (data[i + 1] >> quantShift) << quantShift;
        const b = (data[i + 2] >> quantShift) << quantShift;
        const key = (r << 16) | (g << 8) | b;
        if (!colorMap.has(key)) {
          if (palette.length >= 256) return false;
          colorMap.set(key, palette.length);
          palette.push([r, g, b]);
        }
      }
    }
    return true;
  };

  let shift = 0;
  while (shift <= 4 && !sampleColors(shift)) shift++;

  let colorTableBits = 2;
  while ((1 << colorTableBits) < palette.length && colorTableBits < 8) colorTableBits++;
  const tableSize = 1 << colorTableBits;
  while (palette.length < tableSize) palette.push([0, 0, 0]);

  const indexedFrames = framesRGBA.map((data) => {
    const out = new Uint8Array(data.length / 4);
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      if (data[i + 3] < 128) {
        out[p] = 0;
      } else {
        const r = (data[i] >> shift) << shift;
        const g = (data[i + 1] >> shift) << shift;
        const b = (data[i + 2] >> shift) << shift;
        const key = (r << 16) | (g << 8) | b;
        out[p] = colorMap.get(key) ?? 1;
      }
    }
    return out;
  });

  return { palette, colorTableBits, indexedFrames };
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

export function exportAnimatedGIF(frameCanvases, fps = 6, filename = 'pixel-agent.gif', scale = 4) {
  if (!frameCanvases.length) return;
  const w = frameCanvases[0].width * scale;
  const h = frameCanvases[0].height * scale;

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  tctx.imageSmoothingEnabled = false;

  const framesRGBA = frameCanvases.map((fc) => {
    tctx.clearRect(0, 0, w, h);
    tctx.drawImage(fc, 0, 0, w, h);
    return tctx.getImageData(0, 0, w, h).data;
  });

  const { palette, colorTableBits, indexedFrames } = buildGlobalPalette(framesRGBA);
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

  const blob = new Blob([new Uint8Array(out)], { type: 'image/gif' });
  triggerDownload(blob, filename);
}
