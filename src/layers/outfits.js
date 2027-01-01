/**
 * Pixel-Agent Modular Engine — Layer: Outfits (24×28 grid)
 * --------------------------------------------------------
 * Crisp silhouette separation between sleeves and torso:
 *   - Sloped beveled shoulders (1px rounded bevel at both shoulder peaks y=14..15)
 *   - Clear 1px vertical divider (`O`) at cols 8 & 15 separating slim 2px sleeves (cols 6..7 & 16..17)
 *     from the 6px torso core (cols 9..14) so the torso never looks like a flat boxy rectangle!
 *   - All 7 outfit detail overlays stay cleanly inside cols 9..14 (preserving sleeve separation).
 *
 * Semantic tokens:
 *   Primary outfit color: O=outline, D=shadow, M=mid, L=light, H=highlight
 *   Secondary / trim:     W=crisp white tee/collar, G=light gray trim, P=pants/denim bib, Y=gold accent
 */

export const OUTFIT_STYLES = [
  { id: 'hoodie',   label: 'Hoodie' },
  { id: 'sweater',  label: 'Crew Sweater' },
  { id: 'jacket',   label: 'Open Jacket' },
  { id: 'shirt',    label: 'Collared Shirt' },
  { id: 'overalls', label: 'Overalls' },
  { id: 'labcoat',  label: 'Lab Coat' },
  { id: 'robe',     label: 'Mage Robe' },
];

// Shared base torso templates (rows y = 13..21, 9 rows, drawn at oy = 13 + torsoDy)
const BASE_FRONT = [
  '........................', // y=13 (slender neck shadow lives in body layer)
  '........O......O........', // y=14 sloped collar edges meeting neck (cols 8 & 15)
  '......OOMDDDDDDMOO......', // y=15 beveled sloped shoulders (cols 6..17, rounded top corners!)
  '.....OMLOMLLLLOMLMO.....', // y=16 crisp 1px O divider (cols 8 & 15) separating sleeves from chest!
  '.....OMDOMMMMMMDOMO.....', // y=17 slim 2px sleeves (6..7, 16..17) + shaded 6px torso (9..14)
  '.....ODDOMMMMMMODDO.....', // y=18 sleeve cuff shadow + torso core
  '.....O..ODDDDDDO..O.....', // y=19 open cuffs onto full 2×2px hands + crisp torso hem shadow
  '........OOOOOOOO........', // y=20 sleek 8px waist hem right over elongated pants (y=21..25)
  '........................', // y=21
];

const BASE_WALK_A = [
  '........................', // y=13
  '........O......O........', // y=14
  '.......OOMDDDDMOO.......', // y=15 beveled side shoulders
  '......OMLOMLLOMLMO......', // y=16 crisp O divider between sleeves and torso
  '.....OMDOMMMMMMDOMO.....', // y=17 swinging sleeves
  '....OMDOMMMMMMMMODMO....', // y=18
  '....O...ODDDDDDO...O....', // y=19
  '........OOOOOOOO........', // y=20
  '........................', // y=21
];

const BASE_WALK_PASS = [
  '........................', // y=13
  '........O......O........', // y=14
  '.......OOMDDDDMOO.......', // y=15
  '.......OMLLLLLLMO.......', // y=16 sleek passing torso
  '.......OMDOLLODMO.......', // y=17 centered passing sleeve clearly outlined
  '.......OMDOMMODMO.......', // y=18
  '........ODDDDDDO........', // y=19
  '........OOOOOOOO........', // y=20
  '........................', // y=21
];

const BASE_WALK_B = [
  '........................', // y=13
  '........O......O........', // y=14
  '.......OOMDDDDMOO.......', // y=15
  '......OMDOMLLOMLMO......', // y=16 opposite swing shading
  '.....ODDOMMMMMMDOMO.....', // y=17
  '.....ODDOMMMMMMODMO.....', // y=18
  '.....O..ODDDDDDO..O.....', // y=19
  '........OOOOOOOO........', // y=20
  '........................', // y=21
];

const BASE_REACT = [
  '........................', // y=13
  '....OO..O......O..OO....', // y=14 raised slim arms!
  '...OMMOOLLDDDDLLOOOMMO..', // y=15
  '....OMMLLLLLLLLLLMMO....', // y=16
  '......OODMMMMMMDOO......', // y=17
  '.......OMMMMMMMMO.......', // y=18
  '.......ODDDDDDDDO.......', // y=19
  '........OOOOOOOO........', // y=20
  '........................', // y=21
];

// Outfit-specific details strictly inside torso core (cols 9..14) to preserve O sleeve dividers at cols 8 & 15!
export const OUTFIT_DETAILS = {
  hoodie: {
    front: [
      '........................', // y=13
      '........OODDDDOO........', // y=14 hood collar rim
      '.........DMMMMD.........', // y=15 collar fold
      '..........H..H..........', // y=16 drawstrings
      '..........H..H..........', // y=17
      '.........DDDDDD.........', // y=18 kangaroo pocket seam
      '.........DMMMMD.........', // y=19 kangaroo pocket
      '........................', // y=20
      '........................', // y=21
    ],
    side: [
      '........................', // y=13
      '........OODDDDO.........', // y=14
      '.........DMMMMD.........', // y=15
      '.............H..........', // y=16
      '.............H..........', // y=17
      '..........DDDD..........', // y=18
      '..........DMMD..........', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
  },

  sweater: {
    front: [
      '........................', // y=13
      '........OODDDDOO........', // y=14 crew neckline
      '.........DDDDDD.........', // y=15 subtle under-neck shadow
      '........................', // y=16
      '........................', // y=17
      '.........DDDDDD.........', // y=18 ribbed waist cuff
      '.........DMDMDM.........', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
    side: [
      '........................', // y=13
      '........OODDDDO.........', // y=14
      '.........DDDDD..........', // y=15
      '........................', // y=16
      '........................', // y=17
      '.........DDDDDD.........', // y=18
      '.........DMDMDM.........', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
  },

  jacket: {
    front: [
      '........................', // y=13
      '.........GWWWWG.........', // y=14 open jacket over crisp white tee
      '.........GWWWWG.........', // y=15
      '.........GWWWWG.........', // y=16
      '.........GWWWWG.........', // y=17
      '.........GWWWWG.........', // y=18
      '.........GGGGGG.........', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
    side: [
      '........................', // y=13
      '...........GWW..........', // y=14
      '...........GWW..........', // y=15
      '...........GWW..........', // y=16
      '...........GWW..........', // y=17
      '...........GWW..........', // y=18
      '...........GGG..........', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
  },

  shirt: {
    front: [
      '........................', // y=13
      '.........WWWWWW.........', // y=14 crisp white collar
      '.........WWYYWW.........', // y=15 tie knot
      '...........YY...........', // y=16 tie
      '...........YY...........', // y=17
      '...........YY...........', // y=18
      '...........DD...........', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
    side: [
      '........................', // y=13
      '.........WWWWW..........', // y=14
      '...........WWY..........', // y=15
      '............YY..........', // y=16
      '............YY..........', // y=17
      '............YY..........', // y=18
      '........................', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
  },

  overalls: {
    front: [
      '........................', // y=13
      '.........P....P.........', // y=14 denim straps
      '.........P....P.........', // y=15
      '.........YPPPPY.........', // y=16 brass buttons + bib
      '.........PPPPPP.........', // y=17
      '.........PPDDPP.........', // y=18 bib pocket
      '.........PPPPPP.........', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
    side: [
      '........................', // y=13
      '..........P..P..........', // y=14
      '..........P..P..........', // y=15
      '.........YPPPPY.........', // y=16
      '.........PPPPPP.........', // y=17
      '.........PPPPPP.........', // y=18
      '.........PPPPPP.........', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
  },

  labcoat: {
    front: [
      '........................', // y=13
      '.........WDDDDW.........', // y=14 white lab coat over colored inner tee
      '........WWOMMOWG........', // y=15
      '........WWOMMOWG........', // y=16
      '........WWOMMOWG........', // y=17
      '........WWOYYOWG........', // y=18 pocket pen
      '........WWGGGGGG........', // y=19
      '........OO....OO........', // y=20 coat tails
      '........................', // y=21
    ],
    side: [
      '........................', // y=13
      '.........WWDDW..........', // y=14
      '.........WWMMW..........', // y=15
      '.........WWMMW..........', // y=16
      '.........WWMMW..........', // y=17
      '.........WWYYW..........', // y=18
      '.........GGGGG..........', // y=19
      '........................', // y=20
      '........................', // y=21
    ],
  },

  robe: {
    front: [
      '........................', // y=13
      '.........YYYYYY.........', // y=14 gold collar trim
      '.........DYYYYD.........', // y=15
      '...........YY...........', // y=16 center sash
      '...........YY...........', // y=17
      '.........YYYYYY.........', // y=18 gold belt
      '.........DDYYDD.........', // y=19
      '........OMMYYMMO........', // y=20 flowing robe hem
      '........OOOOOOOO........', // y=21
    ],
    side: [
      '........................', // y=13
      '.........YYYYY..........', // y=14
      '..........DYYY..........', // y=15
      '...........YY...........', // y=16
      '...........YY...........', // y=17
      '.........YYYYYY.........', // y=18
      '.........DDDDDD.........', // y=19
      '........OMMMMMMO........', // y=20
      '........OOOOOOOO........', // y=21
    ],
  },
};

export function getOutfitBaseMap(poseKey) {
  if (poseKey === 'react') return BASE_REACT;
  if (poseKey === 'walk-a') return BASE_WALK_A;
  if (poseKey === 'walk-pass') return BASE_WALK_PASS;
  if (poseKey === 'walk-b') return BASE_WALK_B;
  return BASE_FRONT;
}
