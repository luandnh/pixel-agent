import test from 'node:test';
import assert from 'node:assert/strict';

import {
  quantizeFrames,
  encodeAnimatedGIFBytes,
  canvasToPixelSVG,
  exportAnimatedGIF,
  exportSpriteSheetPNG,
} from '../src/exporter.js';
import { CANVAS_W, CANVAS_H, DEFAULT_CONFIG, renderModularAgent } from '../src/modular-engine.js';
import { createMockCanvas, installDocumentStub } from './helpers/mock-dom.mjs';
import { decodeGIF, frameToRGBA } from './helpers/gif-decoder.mjs';

function renderFrameRGBA(config, state, pose, tick = 0) {
  const canvas = createMockCanvas(CANVAS_W, CANVAS_H);
  const ctx = canvas.getContext('2d');
  renderModularAgent(ctx, { config, state }, pose, tick);
  return ctx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomColorFrame(width, height, seed = 999) {
  const rnd = mulberry32(seed);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = Math.floor(rnd() * 256);
    data[i * 4 + 1] = Math.floor(rnd() * 256);
    data[i * 4 + 2] = Math.floor(rnd() * 256);
    data[i * 4 + 3] = 255;
  }
  return data;
}

function noiseFrame(width, height, colorCount, seed = 12345) {
  const rnd = mulberry32(seed);
  const palette = Array.from({ length: colorCount }, (_, i) => [
    (i * 37) % 256,
    (i * 91) % 256,
    (i * 13) % 256,
  ]);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const c = palette[Math.floor(rnd() * colorCount)];
    data[i * 4] = c[0];
    data[i * 4 + 1] = c[1];
    data[i * 4 + 2] = c[2];
    data[i * 4 + 3] = 255;
  }
  return data;
}

function assertPixelsEqual(actual, expected, width, height, label, tolerance = 0) {
  let mismatches = 0;
  let first = null;
  for (let i = 0; i < width * height; i++) {
    const a = [actual[i * 4], actual[i * 4 + 1], actual[i * 4 + 2], actual[i * 4 + 3]];
    const e = [expected[i * 4], expected[i * 4 + 1], expected[i * 4 + 2], expected[i * 4 + 3]];
    const expectedTransparent = e[3] < 128;
    const actualTransparent = a[3] === 0;
    if (expectedTransparent !== actualTransparent) {
      mismatches++;
      if (!first) first = { i, a, e };
      continue;
    }
    if (expectedTransparent) continue;
    const diff = Math.max(Math.abs(a[0] - e[0]), Math.abs(a[1] - e[1]), Math.abs(a[2] - e[2]));
    if (diff > tolerance) {
      mismatches++;
      if (!first) first = { i, a, e };
    }
  }
  assert.equal(mismatches, 0, `${label}: ${mismatches} mismatched pixels, first ${JSON.stringify(first)}`);
}

test('GIF round-trip of real sprite frames is pixel-exact', () => {
  const frames = ['work_0', 'work_1'].map((pose, i) => renderFrameRGBA(DEFAULT_CONFIG, 'working', pose, i));
  const bytes = encodeAnimatedGIFBytes(frames, CANVAS_W, CANVAS_H, 7);
  const decoded = decodeGIF(bytes);

  assert.equal(decoded.width, CANVAS_W);
  assert.equal(decoded.height, CANVAS_H);
  assert.equal(decoded.frames.length, 2);
  assert.equal(decoded.loop, 0, 'GIF should loop forever');
  assert.equal(decoded.frames[0].delay, 14, '7 fps -> 14 centiseconds');
  assert.equal(decoded.frames[0].transparentIndex, 0);
  assert.ok(decoded.frames[0].disposal === 2, 'transparent frames must restore to background');

  frames.forEach((frame, index) => {
    const roundTripped = frameToRGBA(decoded, index);
    assertPixelsEqual(roundTripped, frame, CANVAS_W, CANVAS_H, `frame ${index}`);
  });
});

test('GIF LZW survives dictionary overflow and clear codes (16k pixels, 200 colors)', () => {
  const width = 96;
  const height = 168;
  const source = noiseFrame(width, height, 200, 12345);
  const bytes = encodeAnimatedGIFBytes([source], width, height, 5);
  const decoded = decodeGIF(bytes);

  assert.equal(decoded.frames.length, 1);
  assert.equal(decoded.frames[0].indices.length, width * height);
  assert.ok(decoded.gctSize >= 200, `global color table only ${decoded.gctSize} entries`);
  assertPixelsEqual(frameToRGBA(decoded, 0), source, width, height, 'noise frame');
});

test('GIF palette above 255 colors is quantized instead of truncated', () => {
  const width = 40;
  const height = 40;
  const source = randomColorFrame(width, height, 999);
  const { palette, uniqueColors, indexedFrames } = quantizeFrames([source]);

  assert.ok(uniqueColors > 1000, `expected >1000 distinct colors, got ${uniqueColors}`);
  assert.equal(palette.length, 256, 'palette must be padded to a power-of-two table');
  assert.ok(indexedFrames[0].every((i) => i >= 1 && i < palette.length), 'opaque pixels must map to a real palette entry');

  const { palette: p2, uniqueColors: u2 } = quantizeFrames([source]);
  assert.equal(p2.length, 256, `second call palette ${p2.length}`);
  assert.equal(u2, uniqueColors);
  const bytes = encodeAnimatedGIFBytes([source], width, height, 5);
  const decoded = decodeGIF(bytes);
  assert.ok(decoded.gctSize <= 256);
  const rgba = frameToRGBA(decoded, 0);

  let totalError = 0;
  let maxError = 0;
  for (let i = 0; i < width * height; i++) {
    for (let c = 0; c < 3; c++) {
      const delta = Math.abs(rgba[i * 4 + c] - source[i * 4 + c]);
      totalError += delta;
      maxError = Math.max(maxError, delta);
    }
    assert.equal(rgba[i * 4 + 3], 255, 'quantized frames must stay opaque');
  }
  const meanError = totalError / (width * height * 3);
  assert.ok(meanError < 24, `mean quantization error ${meanError.toFixed(1)} is too high`);
  assert.ok(maxError < 160, `max quantization error ${maxError} is too high`);
});

test('exact palette path keeps procedural sprites lossless', () => {
  const frame = renderFrameRGBA(DEFAULT_CONFIG, 'idle', 'idle_0', 0);
  const { palette, uniqueColors } = quantizeFrames([frame]);
  assert.ok(palette.length <= 256);
  assert.ok(uniqueColors > 10, 'sprite should have a real palette');
});

test('canvasToPixelSVG emits run-length merged rects with the right viewBox', () => {
  const canvas = createMockCanvas(4, 2);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ff0000';
  ctx.fillRect(0, 0, 3, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(1, 1, 1, 1);

  const svg = canvasToPixelSVG(canvas, 8);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 4 2" width="32" height="16" shape-rendering="crispEdges">/);
  const rects = svg.match(/<rect /g) || [];
  assert.equal(rects.length, 2, 'horizontal run should merge into one rect + one semi-transparent rect');
  assert.match(svg, /<rect x="0" y="0" width="3" height="1" fill="#ff0000"\/>/);
  assert.match(svg, /fill="rgba\(/);
  assert.match(svg, /<\/svg>$/);
});

test('exportAnimatedGIF and exportSpriteSheetPNG report geometry and trigger downloads', async () => {
  const dom = installDocumentStub();
  try {
    const frames = [createMockCanvas(CANVAS_W, CANVAS_H), createMockCanvas(CANVAS_W, CANVAS_H)];
    const gif = exportAnimatedGIF(frames, 6, 'agent.gif', 4);
    assert.deepEqual(gif, { width: CANVAS_W * 4, height: CANVAS_H * 4, frames: 2 });
    assert.equal(dom.downloads[0].filename, 'agent.gif');

    const meta = await exportSpriteSheetPNG(frames, 'sheet.png', 2);
    assert.deepEqual(meta, { width: CANVAS_W * 4, height: CANVAS_H * 2, frameWidth: CANVAS_W * 2, frameHeight: CANVAS_H * 2 });
    assert.equal(dom.downloads[1].filename, 'sheet.png');
  } finally {
    dom.restore();
  }
});
