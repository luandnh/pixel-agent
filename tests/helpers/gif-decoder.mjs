/**
 * Tiny independent GIF89a decoder used by the exporter tests.
 * Deliberately written from the spec (not sharing code with src/exporter.js)
 * so a bug in the encoder cannot be masked by the same bug in the decoder.
 */

function lzwDecode(data, minCodeSize, expectedPixels) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;

  let dict = [];
  const resetDict = () => {
    dict = [];
    for (let i = 0; i < clearCode; i++) dict[i] = [i];
    dict[clearCode] = null;
    dict[eoiCode] = null;
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };
  resetDict();

  let bitPos = 0;
  const readCode = () => {
    let code = 0;
    for (let i = 0; i < codeSize; i++) {
      const byte = data[bitPos >> 3] || 0;
      const bit = (byte >> (bitPos & 7)) & 1;
      code |= bit << i;
      bitPos++;
    }
    return code;
  };

  const out = [];
  let prev = null;
  while (bitPos < data.length * 8) {
    const code = readCode();
    if (code === eoiCode) break;
    if (code === clearCode) {
      resetDict();
      prev = null;
      continue;
    }
    let entry;
    if (code < nextCode && dict[code]) {
      entry = dict[code];
    } else if (prev && code === nextCode) {
      entry = prev.concat(prev[0]);
    } else {
      throw new Error(`invalid LZW code ${code} (next=${nextCode}, codeSize=${codeSize})`);
    }
    out.push(...entry);
    if (prev) {
      dict[nextCode++] = prev.concat(entry[0]);
      // Decoder lags the encoder by one entry, so the width grows as soon as the
      // next free slot reaches the current width limit.
      if (nextCode === 1 << codeSize && codeSize < 12) codeSize++;
    }
    prev = entry;
  }

  if (expectedPixels !== undefined && out.length !== expectedPixels) {
    throw new Error(`LZW decoded ${out.length} pixels, expected ${expectedPixels}`);
  }
  return out;
}

export function decodeGIF(bytes) {
  let p = 0;
  const u8 = bytes;
  const str = (n) => {
    let s = '';
    for (let i = 0; i < n; i++) s += String.fromCharCode(u8[p++]);
    return s;
  };
  const u16 = () => {
    const v = u8[p] | (u8[p + 1] << 8);
    p += 2;
    return v;
  };

  const signature = str(6);
  if (signature !== 'GIF89a') throw new Error(`unexpected signature ${signature}`);
  const width = u16();
  const height = u16();
  const packed = u8[p++];
  const bgIndex = u8[p++];
  const aspect = u8[p++];
  const hasGCT = Boolean(packed & 0x80);
  const gctSize = hasGCT ? 1 << ((packed & 0x07) + 1) : 0;
  const palette = [];
  for (let i = 0; i < gctSize; i++) {
    palette.push([u8[p], u8[p + 1], u8[p + 2]]);
    p += 3;
  }

  const frames = [];
  let loop = null;
  const readSubBlocks = () => {
    const chunks = [];
    while (true) {
      const len = u8[p++];
      if (!len) break;
      chunks.push(u8.subarray(p, p + len));
      p += len;
    }
    const total = chunks.reduce((n, c) => n + c.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const chunk of chunks) {
      out.set(chunk, off);
      off += chunk.length;
    }
    return out;
  };

  let gce = null;
  while (p < u8.length) {
    const block = u8[p++];
    if (block === 0x3b) break;
    if (block === 0x21) {
      const label = u8[p++];
      if (label === 0xf9) {
        const size = u8[p++];
        const flags = u8[p];
        const delay = u8[p + 1] | (u8[p + 2] << 8);
        const transparentIndex = u8[p + 3];
        gce = { flags, delay, transparentIndex, size };
        p += size;
        p++; // block terminator
      } else if (label === 0xff) {
        const size = u8[p++];
        const app = str(size);
        const data = readSubBlocks();
        if (app === 'NETSCAPE2.0' && data[0] === 0x01) loop = data[1] | (data[2] << 8);
      } else {
        const size = u8[p++];
        p += size;
        readSubBlocks();
      }
      continue;
    }
    if (block === 0x2c) {
      const left = u16();
      const top = u16();
      const fw = u16();
      const fh = u16();
      const imgPacked = u8[p++];
      const hasLCT = Boolean(imgPacked & 0x80);
      if (hasLCT) throw new Error('local color tables not supported');
      const minCodeSize = u8[p++];
      const lzwData = readSubBlocks();
      const indices = lzwDecode(lzwData, minCodeSize, fw * fh);
      frames.push({
        left,
        top,
        width: fw,
        height: fh,
        minCodeSize,
        indices,
        delay: gce ? gce.delay : 0,
        transparentIndex: gce ? gce.transparentIndex : -1,
        disposal: gce ? (gce.flags >> 2) & 0x07 : 0,
      });
      gce = null;
      continue;
    }
    throw new Error(`unexpected GIF block 0x${block.toString(16)} at ${p - 1}`);
  }

  return { width, height, palette, gctSize, background: bgIndex, aspect, loop, frames };
}

/** Convert a decoded frame back to RGBA using the global palette. */
export function frameToRGBA(decoded, frameIndex) {
  const frame = decoded.frames[frameIndex];
  const out = new Uint8ClampedArray(frame.width * frame.height * 4);
  for (let i = 0; i < frame.indices.length; i++) {
    const idx = frame.indices[i];
    if (idx === frame.transparentIndex) continue;
    const color = decoded.palette[idx] || [0, 0, 0];
    out[i * 4] = color[0];
    out[i * 4 + 1] = color[1];
    out[i * 4 + 2] = color[2];
    out[i * 4 + 3] = 255;
  }
  return out;
}
