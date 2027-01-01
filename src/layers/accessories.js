/**
 * Pixel-Agent Modular Engine — Layer: Face Accessories, Headgear & Held Props (24×28 grid)
 * -----------------------------------------------------------------------------------------
 * Aligned precisely to the refactored sleek chibi RPG anatomy:
 *   - Head & Hair: y = 0..13 (face interior cols 6..17, ears at cols 4 & 19)
 *   - Eyes: y = 8..10 (front cols 7..9 & 14..16; side cols 10..12 & 15..17)
 *   - Slim Torso: y = 14..20 (cols 6..17)
 */

export const FACE_ACCESSORIES = [
  { id: 'none',          label: 'None' },
  { id: 'glasses',       label: 'Dev Glasses' },
  { id: 'round-glasses', label: 'Round Glasses' },
  { id: 'shades',        label: 'Pixel Shades' },
  { id: 'bandaid',       label: 'Cheek Bandage' },
];

export const HEADGEAR_STYLES = [
  { id: 'none',       label: 'None' },
  { id: 'headphones', label: 'Headphones' },
  { id: 'straw-hat',  label: 'Straw Hat' },
  { id: 'cap',        label: 'Dev Cap' },
  { id: 'beanie',     label: 'Cozy Beanie' },
  { id: 'crown',      label: 'Gold Crown' },
  { id: 'halo',       label: 'Agent Halo' },
  { id: 'cat-ears',   label: 'Cat Ears' },
];

export const HELD_ITEMS = [
  { id: 'none',   label: 'None' },
  { id: 'book',   label: 'Spell Book' },
  { id: 'badge',  label: 'ID Badge' },
  { id: 'coffee', label: 'Coffee Mug' },
  { id: 'wand',   label: 'Code Wand' },
  { id: 'sprout', label: 'Head Sprout' },
];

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

export function drawFaceAccessory(ctx, id, { isSide = false, headDy = 0 }) {
  if (!id || id === 'none') return;
  const oy = 7 + headDy; // Frames y=8..10 eye band cleanly!

  if (id === 'glasses') {
    const pal = { K: '#1e2433', W: 'rgba(255,255,255,0.55)' };
    const front = [
      '......KKKK..KKKK........', // placeholder -> exact centered 24 chars below
    ];
    void front;
    const frontMap = [
      '......KKKKK..KKKKK......', // y=7  top rim (cols 6..10 & 13..17)
      '.....KW...KKKK...WK.....', // y=8  bridge cols 10..13
      '.....K....K..K....K.....', // y=9
      '.....K....K..K....K.....', // y=10
      '......KKKK....KKKK......', // y=11 bottom rim
    ];
    const sideMap = [
      '..........KKKK.KKKK.....', // y=7
      '.........KW...KKW..K....', // y=8
      '.........K....KK...K....', // y=9
      '.........K....KK...K....', // y=10
      '..........KKKK.KKKK.....', // y=11
    ];
    drawMap(ctx, isSide ? sideMap : frontMap, pal, 0, oy);
  } else if (id === 'round-glasses') {
    const pal = { K: '#78350f', Y: '#d97706', W: 'rgba(255,255,255,0.55)' };
    const frontMap = [
      '.......YYY....YYY.......', // y=7
      '......YW..YKKY..WY......', // y=8
      '......Y...Y..Y...Y......', // y=9
      '......Y...Y..Y...Y......', // y=10
      '.......YYY....YYY.......', // y=11
    ];
    const sideMap = [
      '...........YYY..YYY.....', // y=7
      '..........YW..YYW.Y.....', // y=8
      '..........Y...YY..Y.....', // y=9
      '..........Y...YY..Y.....', // y=10
      '...........YYY..YYY.....', // y=11
    ];
    drawMap(ctx, isSide ? sideMap : frontMap, pal, 0, oy);
  } else if (id === 'shades') {
    const pal = { K: '#0f172a', D: '#1e293b', S: '#38bdf8' };
    const frontMap = [
      '......KKKKKKKKKKKK......', // y=8
      '......KSDDKKKKSDDK......', // y=9
      '......KDDDKKKKDDDK......', // y=10
      '.......KKK....KKK.......', // y=11
    ];
    const sideMap = [
      '.........KKKKKKKKKK.....', // y=8
      '.........KSDDKKSDDK.....', // y=9
      '.........KDDDKKDDDK.....', // y=10
      '..........KKK..KKK......', // y=11
    ];
    drawMap(ctx, isSide ? sideMap : frontMap, pal, 0, oy + 1);
  } else if (id === 'bandaid') {
    const pal = { O: '#9a5b3b', L: '#fde6c4', D: '#e5b88a' };
    const bx = isSide ? 11 : 15;
    drawMap(ctx, ['OLDO', 'ODLO'], pal, bx, oy + 3);
  }
}

export function drawHeadgear(ctx, id, { isSide = false, headDy = 0, tick = 0, outfitRamp }) {
  if (!id || id === 'none') return;
  const oy = headDy;

  if (id === 'headphones') {
    const pal = { K: '#1e2433', D: '#64748b', M: '#cbd5e1', W: '#f8fafc' };
    const front = [
      '.......KKKKKKKKKK.......', // y=-1 high rounded headband over dome!
      '.....KKMMMMMMMMMMKK.....', // y=0
      '....KMK..........KMK....', // y=1
      '...KMK............KMK...', // y=2
      '...KDK............KDK...', // y=3
      '...KDK............KDK...', // y=4
      '...KDK............KDK...', // y=5
      '..KKMK............KMKK..', // y=6 ear cups hugging cols 2..5 & 18..21!
      '..KWMD............DMWK..', // y=7
      '..KWMD............DMWK..', // y=8
      '..KMMD............DMMK..', // y=9
      '...KK..............KK...', // y=10
    ];
    const side = [
      '.......KKKKKKKKKK.......', // y=-1
      '.....KKMMMMMMMMMMKK.....', // y=0
      '....KMK..........KM.....', // y=1
      '....KMK.................', // y=2
      '......KDK...............', // y=3
      '......KDK...............', // y=4
      '......KDK...............', // y=5
      '.....KKMKK..............', // y=6 centered side ear cup
      '.....KWWMD..............', // y=7
      '.....KWWMD..............', // y=8
      '.....KMMMD..............', // y=9
      '......KKK...............', // y=10
    ];
    drawMap(ctx, isSide ? side : front, pal, 0, oy - 1);
  } else if (id === 'straw-hat') {
    const pal = { K: '#5c3410', D: '#c47b21', M: '#edb93e', L: '#fae078', R: '#b83b2d' };
    const hat = [
      '........KKKKKKKK........', // y=-2 rounded crown
      '......KKMLLLLLLMKK......', // y=-1
      '.....KMMLLLLLLLLMMK.....', // y=0
      '.....KRRRRRRRRRRRRK.....', // y=1 ribbon band
      '..KKKKMMMMMMMMMMMMKKKK..', // y=2 wide brim!
      '.KLLLLLLLLLLLLLLLLLLLLK.', // y=3
      '..KKKKDDDDDDDDDDDDKKKK..', // y=4
    ];
    drawMap(ctx, hat, pal, 0, oy - 2);
  } else if (id === 'cap') {
    const r = outfitRamp || { o: '#1e293b', d: '#3730a3', m: '#6366f1', l: '#818cf8', h: '#c7d2fe' };
    const pal = { K: r.o, D: r.d, M: r.m, L: r.l, H: r.h, W: '#ffffff' };
    const front = [
      '.......KKKKKKKKKK.......', // y=-1
      '.....KKLLLHHHHLLLKK.....', // y=0
      '....KMMLLLWWWWLLLMMK....', // y=1
      '....KMMMMMMMMMMMMMMK....', // y=2
      '...KKDDDDDDDDDDDDDDKK...', // y=3
      '....KKKKKKKKKKKKKKKK....', // y=4
    ];
    const side = [
      '.......KKKKKKKKKK.......', // y=-1
      '.....KKLLLHHHHLLLKK.....', // y=0
      '....KMMLLLLLLLLWWMMK....', // y=1
      '....KMMMMMMMMMMMMMMK....', // y=2
      '....KKDDDDDDDDDDDDDDKK..', // y=3 visor facing right
      '.....KKKKKKKKKKKKKKKKK..', // y=4
    ];
    drawMap(ctx, isSide ? side : front, pal, 0, oy - 1);
  } else if (id === 'beanie') {
    const r = outfitRamp || { o: '#1e293b', d: '#9f1239', m: '#e11d48', l: '#fb7185', h: '#ffe4e6' };
    const pal = { K: r.o, D: r.d, M: r.m, L: r.l, H: r.h };
    const beanie = [
      '..........KKKK..........', // y=-2 pom-pom
      '.........KHHHLK.........', // y=-1
      '......KKKKLLLLKKKK......', // y=0
      '.....KMMLLLLLLLLMMK.....', // y=1
      '....KMMMMMMMMMMMMMMK....', // y=2
      '....KDDMDDMDDMDDMDDK....', // y=3 ribbed cuff
      '....KKKKKKKKKKKKKKKK....', // y=4
    ];
    drawMap(ctx, beanie, pal, 0, oy - 2);
  } else if (id === 'crown') {
    const pal = { K: '#451a03', D: '#ca8a04', M: '#facc15', H: '#fef08a', R: '#ef4444', B: '#38bdf8' };
    drawMap(
      ctx,
      [
        '.......K...KK...K.......',
        '.......KM.KHHK.MK.......',
        '.......KMMKMMKMMK.......',
        '.......KMRMKKBRMK.......',
        '.......KKKKKKKKKK.......',
      ],
      pal,
      0,
      oy - 4
    );
  } else if (id === 'halo') {
    const floatDy = tick % 2 === 0 ? 0 : -1;
    const pal = { Y: '#facc15', H: '#fef9c3' };
    drawMap(
      ctx,
      [
        '........YYYYYYYY........',
        '.......YHHHHHHHHY.......',
        '.......Y........Y.......',
        '........YYYYYYYY........',
      ],
      pal,
      0,
      oy - 6 + floatDy
    );
  } else if (id === 'cat-ears') {
    const pal = { K: '#1e2433', M: '#334155', P: '#f472b6' };
    drawMap(
      ctx,
      [
        '......KK........KK......', // y=-2
        '.....KMPK......KPMK.....', // y=-1
        '.....KMMK......KMMK.....', // y=0
        '.....KKKK......KKKK.....', // y=1
      ],
      pal,
      0,
      oy - 2
    );
  }
}

export function drawHeldItem(ctx, id, { isSide = false, isReact = false, headDy = 0, torsoDy = 0, tick = 0 }) {
  if (!id || id === 'none') return;

  if (id === 'sprout') {
    const sway = tick % 2 === 0 ? 0 : 1;
    const pal = { K: '#14532d', G: '#22c55e', L: '#86efac' };
    drawMap(
      ctx,
      [
        '...KK.KK...',
        '..KGLKGLK..',
        '...KKGKK...',
        '.....G.....',
      ],
      pal,
      6 + sway,
      -4 + headDy
    );
    return;
  }

  if (id === 'badge' && !isSide) {
    const pal = { K: '#475569', W: '#f8fafc', B: '#38bdf8' };
    drawMap(
      ctx,
      [
        'K..K',
        '.KK.',
        'KKKK',
        'KWKK',
        'KWWK',
        'KKKK',
      ],
      pal,
      10,
      14 + torsoDy
    );
    return;
  }

  if (id === 'book' && !isReact) {
    const pal = { K: '#3b1f10', D: '#6e3c20', M: '#9c5a32', W: '#f8fafc', Y: '#facc15' };
    const bx = isSide ? 12 : 12;
    drawMap(
      ctx,
      [
        'KKKKK',
        'KWWWK',
        'KMMMK',
        'KMYMK',
        'KMDMK',
        'KKKKK',
      ],
      pal,
      bx,
      15 + torsoDy
    );
    return;
  }

  if (id === 'coffee' && !isReact) {
    const pal = { K: '#292524', W: '#f8fafc', C: '#92400e', S: tick % 2 === 0 ? '#cbd5e1' : '#e2e8f0' };
    const bx = isSide ? 14 : 17;
    drawMap(
      ctx,
      [
        '.S.S.',
        'KKKK.',
        'KWWKK',
        'KCCKK',
        'KWWK.',
        'KKKK.',
      ],
      pal,
      bx,
      15 + torsoDy
    );
    return;
  }

  if (id === 'wand') {
    const pal = { K: '#3b1f10', M: '#8c5332', Y: tick % 2 === 0 ? '#fde047' : '#38bdf8', W: '#ffffff' };
    const bx = isReact ? 18 : 17;
    const by = isReact ? 8 + torsoDy : 14 + torsoDy;
    drawMap(
      ctx,
      [
        '..Y..',
        '.YWY.',
        '..Y..',
        '.KM..',
        'KM...',
        'K....',
      ],
      pal,
      bx,
      by
    );
  }
}
