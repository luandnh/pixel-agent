/**
 * Pixel-Agent Modular Engine — Layer: Ground Shadow & Status FX (24×28 + 10px headroom)
 * --------------------------------------------------------------------------------------
 * Pure 1x native pixel-art FX sized identically to the 24×28 chibi grid so EVERY pixel
 * across body, clothing, accessories, and FX shares the exact same pixel density!
 */

function drawMap(ctx, map, pal, ox, oy) {
  for (let r = 0; r < map.length; r++) {
    const row = map[r];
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

export function drawShadowLayer(ctx, oy, state, tick) {
  const isAirborne = (state === 'celebrate' || state === 'alert') && tick % 2 === 1;
  const w = isAirborne ? 10 : 14;
  const x = Math.floor((24 - w) / 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
  ctx.fillRect(x + 1, oy + 26, w - 2, 2);
  ctx.fillRect(x, oy + 27, w, 1);
}

export function drawWorkingPropLayer(ctx, oy, tick) {
  const pulse = tick % 2 === 0;
  // Crisp mini pixel laptop centered at waist (y = 18..23)
  drawMap(
    ctx,
    [
      '.KKKKKKKK.',
      'KSSSSSSSSK',
      'KSBGGGGGBK',
      'KSBBGGGBBK',
      'KKKKKKKKKK',
      '.DDDDDDDD.',
    ],
    {
      K: '#1e2433',
      S: '#94a3b8',
      D: '#475569',
      B: '#0f172a',
      G: pulse ? '#38bdf8' : '#34d399',
    },
    7,
    oy + 18
  );

  // Floating 1px holographic code sparks
  ctx.fillStyle = pulse ? '#38bdf8' : '#a78bfa';
  ctx.fillRect(9 + (tick % 3), oy + 16 - (tick % 2), 1, 1);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(14 - (tick % 2), oy + 16 - ((tick + 1) % 2), 1, 1);
}

export function drawStatusFxLayer(ctx, oy, state, tick, extraLift = 0) {
  const topY = oy - extraLift;

  if (state === 'thinking') {
    const by = topY - 9;
    drawMap(
      ctx,
      [
        '..KKKKKKKKK..',
        '.KWWWWWWWWWK.',
        'KWWWWWWWWWWWK',
        'KWWWWWWWWWWWK',
        'KWWWWWWWWWWWK',
        '.KKKKWWKKKKK.',
        '....KWWK.....',
        '.....KK......',
      ],
      { K: '#1e293b', W: '#f8fafc' },
      5,
      by
    );
    const active = tick % 3;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === active ? '#6366f1' : '#94a3b8';
      ctx.fillRect(8 + i * 3, by + 3 + (i === active ? -1 : 0), 1, 1);
    }
    return;
  }

  if (state === 'celebrate') {
    const by = topY - 9 + (tick % 2 === 0 ? 0 : -1);
    drawMap(
      ctx,
      [
        '.KKKKKK.',
        'KGGGGGGK',
        'KGGGGWGK',
        'KGWGGWGK',
        'KGGWWGGK',
        'KGGGGGGK',
        '.KKKKKK.',
      ],
      { K: '#14532d', G: '#22c55e', W: '#ffffff' },
      8,
      by
    );
    // Confetti pixels
    const colors = ['#facc15', '#f472b6', '#38bdf8', '#4ade80'];
    const pts = [
      [3, topY - 3],
      [20, topY - 4],
      [4, topY + 2],
      [19, topY + 1],
    ];
    pts.forEach(([px, py], i) => {
      ctx.fillStyle = colors[i];
      ctx.fillRect(px, py - ((tick + i) % 3), 1, 1);
    });
    return;
  }

  if (state === 'alert') {
    const by = topY - 9 + (tick % 2 === 0 ? 0 : -1);
    drawMap(
      ctx,
      [
        '..KKKKK..',
        '.KYYYYYK.',
        'KYYYKYYYK',
        'KYYYKYYYK',
        'KYYYKYYYK',
        'KYYYYYYYK',
        'KYYYKYYYK',
        '.KKKKKKK.',
      ],
      { K: '#451a03', Y: '#facc15' },
      7,
      by
    );
    return;
  }

  if (state === 'error') {
    const shake = tick % 2 === 0 ? -1 : 1;
    const by = topY - 9;
    drawMap(
      ctx,
      [
        '.KKKKKK.',
        'KRRRRRRK',
        'KRWRRWRK',
        'KRRWWRRK',
        'KRWRRWRK',
        'KRRRRRRK',
        '.KKKKKK.',
      ],
      { K: '#450a0a', R: '#ef4444', W: '#ffffff' },
      8 + shake,
      by
    );
    return;
  }

  if (state === 'sleeping') {
    const p = tick % 3;
    const zMap = [
      'KKKK',
      '..K.',
      '.K..',
      'KKKK',
    ];
    drawMap(ctx, zMap, { K: '#93c5fd' }, 15 + p, topY - 2 - p);
    if (p >= 1) {
      drawMap(ctx, zMap, { K: '#60a5fa' }, 19, topY - 7 - (p % 2));
    }
    return;
  }
}
