/**
 * Pixel-Agent Modular Engine — Layer: Eyes & Expressions (24×28 grid)
 * -------------------------------------------------------------------
 * Crisp Chibi RPG vertical eyes (2×3px) with zero wall-eyed outer white bars:
 *   - ONLY 1px crisp white highlight at the TOP-LEFT corner of BOTH eyes (same direction!)
 *   - Deep dark upper & middle pupil
 *   - 1-tone lighter warm-brown bottom row for luminous RPG depth
 *   - Soft warm skin-shadow mouth centered at y = 11 (1px clear chin skin below)
 */

export const EYE_STYLES = [
  { id: 'classic',  label: 'Classic RPG' },
  { id: 'sparkle',  label: 'Starry' },
  { id: 'calm',     label: 'Zen Closed' },
  { id: 'focused',  label: 'Focused' },
  { id: 'cheerful', label: 'Happy ^ ^' },
];

function drawSingleEye(ctx, x, y, style, irisColor, skinOutline) {
  const px = (dx, dy, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x + dx, y + dy, w, h);
  };

  if (style === 'blink' || style === 'calm' || style === 'sleep') {
    px(0, 2, 2, 1, '#362326');
    return;
  }

  if (style === 'happy') {
    px(0, 2, 1, 1, '#2b1c24');
    px(1, 1, 1, 1, '#2b1c24');
    px(2, 2, 1, 1, '#2b1c24');
    return;
  }

  if (style === 'error') {
    px(0, 0, 1, 1, '#261b26');
    px(2, 0, 1, 1, '#261b26');
    px(1, 1, 1, 1, '#261b26');
    px(0, 2, 1, 1, '#261b26');
    px(2, 2, 1, 1, '#261b26');
    return;
  }

  if (style === 'surprised') {
    // Wide startled eyes — top-left 1px catchlight on dark pupil inside white sclera
    px(0, 0, 3, 3, '#ffffff');
    px(1, 1, 2, 2, '#1f1621');
    px(1, 1, 1, 1, '#ffffff');
    return;
  }

  // ===== Default Tall Chibi RPG Eye (2×3px — zero outer white bars!) =====
  // Row 0: 1px crisp white highlight at TOP-LEFT (same direction for BOTH eyes!) + deep dark pupil
  px(0, 0, 1, 1, '#ffffff');
  px(1, 0, 1, 1, '#1c141f');
  // Row 1: deep dark pupil core
  px(0, 1, 2, 1, '#1c141f');
  // Row 2: 1-tone lighter warm-brown lower rim for luminous depth
  px(0, 2, 1, 1, irisColor);
  px(1, 2, 1, 1, '#4a2b1e');

  if (style === 'sparkle') {
    // Warm golden twinkle on lower-right corner
    px(1, 2, 1, 1, '#fef08a');
  } else if (style === 'focused') {
    // Subtle determined brow right above eye
    px(0, -1, 2, 1, skinOutline);
  }
}

/**
 * Draw eyes + mouth onto a 24×28 logical context at vertical head offset `headDy`.
 */
export function drawFaceLayer(ctx, {
  eyeStyle = 'classic',
  irisColor = '#78462f',
  skinOutline = '#462519',
  skinShadow = '#ba7242',
  isSide = false,
  isBlink = false,
  state = 'idle',
  headDy = 0,
}) {
  const ey = 8 + headDy;
  const my = 11 + headDy;

  let effectiveEye = eyeStyle;
  if (state === 'sleeping') effectiveEye = 'sleep';
  else if (state === 'error') effectiveEye = 'error';
  else if (state === 'alert') effectiveEye = 'surprised';
  else if (state === 'celebrate') effectiveEye = eyeStyle === 'calm' ? 'calm' : 'happy';
  else if (isBlink) effectiveEye = 'blink';
  else if (eyeStyle === 'cheerful') effectiveEye = 'happy';

  // Shift 3px-wide special eyes (happy/error/surprised) 1px left on left eye to stay balanced
  const wideLeftShift = (effectiveEye === 'happy' || effectiveEye === 'error' || effectiveEye === 'surprised') ? -1 : 0;

  if (isSide) {
    // 3/4 side profile facing right: 3px gap between eyes (cols 10..11 & cols 15..16)
    drawSingleEye(ctx, 10, ey, effectiveEye, irisColor, skinOutline);
    drawSingleEye(ctx, 15, ey, effectiveEye, irisColor, skinOutline);
  } else {
    // Front symmetrical: 4px gap between eyes (cols 8..9 & cols 14..15)
    drawSingleEye(ctx, 8 + wideLeftShift, ey, effectiveEye, irisColor, skinOutline);
    drawSingleEye(ctx, 14, ey, effectiveEye, irisColor, skinOutline);
  }

  // Mouth (centered cleanly at y = 11, soft warm skin-shadow by default)
  const mx = isSide ? 13 : 11;
  if (state === 'alert' || state === 'error') {
    ctx.fillStyle = '#2b1c24';
    ctx.fillRect(mx, my, 2, 2);
    ctx.fillStyle = '#e05353';
    ctx.fillRect(mx, my + 1, 2, 1);
  } else if (state === 'celebrate') {
    ctx.fillStyle = '#4a2626';
    ctx.fillRect(mx, my, 2, 1);
    ctx.fillStyle = '#e86f78';
    ctx.fillRect(mx, my + 1, 2, 1);
  } else if (state === 'sleeping') {
    ctx.fillStyle = skinShadow;
    ctx.fillRect(mx + 1, my, 1, 1);
  } else {
    ctx.fillStyle = skinShadow;
    ctx.fillRect(mx, my, 2, 1);
  }
}
