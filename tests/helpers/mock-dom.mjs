/**
 * Minimal DOM + Canvas 2D stubs for Node-based tests.
 * Implements just enough of the CanvasRenderingContext2D surface that
 * renderModularAgent / the exporters actually use (fillRect with integer
 * translate/scale, clearRect, drawImage nearest-neighbour, getImageData).
 */

function parseColor(value) {
  if (typeof value !== 'string') return [0, 0, 0, 255];
  const v = value.trim();
  if (v.startsWith('#')) {
    const hex = v.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
        255,
      ];
    }
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
      255,
    ];
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const parts = m[1].split(',').map((n) => parseFloat(n));
    return [parts[0], parts[1], parts[2], parts.length > 3 ? Math.round(parts[3] * 255) : 255];
  }
  return [0, 0, 0, 255];
}

export function createMockCanvas(width = 0, height = 0) {
  const canvas = {
    width,
    height,
    style: {},
    _ctx: null,
    toBlob(cb, type = 'image/png') {
      // Tests only assert geometry, so a tiny deterministic payload is enough.
      cb(new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type }));
    },
    getContext(type) {
      if (type !== '2d') return null;
      if (!canvas._ctx) canvas._ctx = createMockContext(canvas);
      return canvas._ctx;
    },
  };
  return canvas;
}

export function createMockContext(canvas) {
  const state = { tx: 0, ty: 0, sx: 1, sy: 1 };
  const stack = [];
  let fillStyle = '#000000';
  let imageSmoothingEnabled = true;
  let data = new Uint8ClampedArray(canvas.width * canvas.height * 4);

  const resize = () => {
    if (data.length !== canvas.width * canvas.height * 4) {
      data = new Uint8ClampedArray(canvas.width * canvas.height * 4);
    }
  };

  const stats = {
    fills: 0,
    outOfBounds: 0,
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity,
    oobSamples: [],
  };

  const writePixel = (x, y, r, g, b, a) => {
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
    const i = (y * canvas.width + x) * 4;
    if (a === 255) {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    } else if (a > 0) {
      // straight alpha blend over existing pixel (matches canvas source-over for opaque dst)
      const da = data[i + 3] / 255;
      const sa = a / 255;
      const oa = sa + da * (1 - sa);
      if (oa === 0) return;
      data[i] = Math.round((r * sa + data[i] * da * (1 - sa)) / oa);
      data[i + 1] = Math.round((g * sa + data[i + 1] * da * (1 - sa)) / oa);
      data[i + 2] = Math.round((b * sa + data[i + 2] * da * (1 - sa)) / oa);
      data[i + 3] = Math.round(oa * 255);
    }
  };

  const ctx = {
    get fillStyle() {
      return fillStyle;
    },
    set fillStyle(value) {
      fillStyle = value;
    },
    imageSmoothingEnabled,
    stats,
    save() {
      stack.push({ ...state });
    },
    restore() {
      const prev = stack.pop();
      if (prev) Object.assign(state, prev);
    },
    translate(x, y) {
      state.tx += x * state.sx;
      state.ty += y * state.sy;
    },
    scale(x, y) {
      state.sx *= x;
      state.sy *= y;
    },
    setTransform(a, b, c, d, e, f) {
      state.sx = a;
      state.sy = d;
      state.tx = e;
      state.ty = f;
    },
    clearRect() {
      resize();
      data.fill(0);
    },
    fillRect(x, y, w, h) {
      resize();
      const px = Math.round(state.tx + x * state.sx);
      const py = Math.round(state.ty + y * state.sy);
      const pw = Math.max(1, Math.round(w * state.sx));
      const ph = Math.max(1, Math.round(h * state.sy));
      const [r, g, b, a] = parseColor(fillStyle);
      stats.fills++;
      stats.minX = Math.min(stats.minX, px);
      stats.maxX = Math.max(stats.maxX, px + pw - 1);
      stats.minY = Math.min(stats.minY, py);
      stats.maxY = Math.max(stats.maxY, py + ph - 1);
      if (px < 0 || py < 0 || px + pw > canvas.width || py + ph > canvas.height) {
        stats.outOfBounds++;
        if (stats.oobSamples.length < 5) stats.oobSamples.push([px, py, pw, ph]);
      }
      for (let yy = py; yy < py + ph; yy++) {
        for (let xx = px; xx < px + pw; xx++) writePixel(xx, yy, r, g, b, a);
      }
    },
    drawImage(source, dx = 0, dy = 0, dw, dh) {
      resize();
      const src = source._ctx ? source._ctx.getImageData(0, 0, source.width, source.height).data : null;
      if (!src) return;
      const tw = dw === undefined ? source.width : dw;
      const th = dh === undefined ? source.height : dh;
      const sw = source.width;
      const sh = source.height;
      for (let y = 0; y < th; y++) {
        for (let x = 0; x < tw; x++) {
          const sx = Math.min(sw - 1, Math.floor((x * sw) / tw));
          const sy = Math.min(sh - 1, Math.floor((y * sh) / th));
          const si = (sy * sw + sx) * 4;
          const a = src[si + 3];
          if (a === 0) continue;
          writePixel(dx + x, dy + y, src[si], src[si + 1], src[si + 2], a);
        }
      }
    },
    createImageData(w, h) {
      return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
    },
    putImageData(imageData) {
      resize();
      data.set(imageData.data.subarray(0, data.length));
    },
    getImageData(x = 0, y = 0, w = canvas.width, h = canvas.height) {
      resize();
      if (x === 0 && y === 0 && w === canvas.width && h === canvas.height) {
        return { width: w, height: h, data: data.slice() };
      }
      const out = new Uint8ClampedArray(w * h * 4);
      for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) {
          const si = ((y + yy) * canvas.width + (x + xx)) * 4;
          const di = (yy * w + xx) * 4;
          out[di] = data[si];
          out[di + 1] = data[si + 1];
          out[di + 2] = data[si + 2];
          out[di + 3] = data[si + 3];
        }
      }
      return { width: w, height: h, data: out };
    },
  };

  Object.defineProperty(ctx, 'imageSmoothingEnabled', {
    get: () => imageSmoothingEnabled,
    set: (v) => {
      imageSmoothingEnabled = v;
    },
  });

  return ctx;
}

/**
 * Install just enough `document` for the exporter + engine tests.
 * Returns a handle to restore globals afterwards.
 */
export function installDocumentStub() {
  const downloads = [];
  const previous = {
    document: globalThis.document,
    URL_createObjectURL: URL.createObjectURL,
    URL_revokeObjectURL: URL.revokeObjectURL,
  };

  globalThis.document = {
    createElement(tag) {
      if (tag === 'canvas') return createMockCanvas();
      if (tag === 'a') {
        return {
          href: '',
          download: '',
          click() {
            downloads.push({ filename: this.download, href: this.href });
          },
          remove() {},
        };
      }
      return { appendChild() {}, remove() {} };
    },
    body: {
      appendChild() {},
      removeChild() {},
    },
  };

  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => {};

  return {
    downloads,
    restore() {
      globalThis.document = previous.document;
      URL.createObjectURL = previous.URL_createObjectURL;
      URL.revokeObjectURL = previous.URL_revokeObjectURL;
    },
  };
}
