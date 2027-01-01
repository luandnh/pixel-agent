/**
 * Pixel-Agent Modular Engine — Layer: Body, Head, Legs & Shoes (24×28 grid)
 * -------------------------------------------------------------------------
 * Precision-tuned 16-bit Chibi RPG anatomy:
 *   - Compact oval head (12px face interior cols 6..17, subtle 1px tucked ears at cols 4 & 19)
 *   - Soft chin outline opening cleanly into a slender 4px neck (cols 10..13) with 1px chin shadow
 *   - Compact 2×2px skin hands aligned under separated sleeves (cols 6..7 & 16..17)
 *   - Elongated 4px visible pant legs (y=22..25 + hip y=21) with 2px center gap
 *   - Sleek 2px rounded shoes (y=26..27) using warm light-brown leather highlight (never skin-colored!)
 *
 * Semantic tokens:
 *   Skin:  O=outline, D=shadow, M=mid, L=light, H=highlight, B=blush
 *   Pants: p=outline, q=shadow, r=mid, s=light
 *   Shoes: k=outline, u=shadow, v=mid, w=light leather highlight
 */

// ==================== HEAD BASE (Front vs 3/4 Side facing right) ====================
// Rows y = 1..13 (13 rows, drawn at oy = 1 + headDy)
// Ears trimmed inward by 1px (subtle 1px warm shadow tucked at col 4 & 19, no wide bulge).
// Chin softens into a slender 4px neck (cols 10..13) at y=13 instead of a harsh dark bar.
export const HEAD_FRONT = [
  '........OOOOOOOO........', // y=1  rounded crown
  '......OOLLLLLLLLOO......', // y=2
  '.....OLLLLLLLLLLLLO.....', // y=3
  '....OLLLLLLLLLLLLLLO....', // y=4
  '....OLLHHHHHHHHHHLLO....', // y=5  forehead glow
  '....OLLHHHHHHHHHHLLO....', // y=6
  '....OLLLLLLLLLLLLLLO....', // y=7
  '....DMMMMMMMMMMMMMMD....', // y=8  subtle 1px tucked ear shadow (cols 4 & 19), head stays slim!
  '....DMMMMMMMMMMMMMMD....', // y=9
  '....OBMMMMMMMMMMMMBO....', // y=10 rosy blush at cols 5 & 18
  '.....OMMMMMMMMMMMMO.....', // y=11 airy lower face around mouth
  '......ODMMMMMMMMDO......', // y=12 soft tapered jawline (no heavy brown band!)
  '.......OOODDDDOOO.......', // y=13 crisp side chin + slender 4px chin-shadow neck (cols 10..13)!
];

export const HEAD_SIDE = [
  '........OOOOOOOO........', // y=1
  '......OOLLLLLLLLOO......', // y=2
  '.....OLLLLLLLLLLLLO.....', // y=3
  '....OLLLLLLLLLLLLLLO....', // y=4
  '....OLLHHHHHHHHHHLLO....', // y=5
  '....OLLHHHHHHHHHHLLO....', // y=6
  '....OLLLLLLLLLLLLLLO....', // y=7
  '....DMMMMMMMMMMMMMMO....', // y=8  subtle tucked back ear on left
  '....DMMMMMMMMMMMMMMO....', // y=9
  '....OMMMMMBMMMMMMBBO....', // y=10
  '.....OMMMMMMMMMMMMO.....', // y=11
  '......ODMMMMMMMMDO......', // y=12
  '.......OOODDDDOOO.......', // y=13
];

// ==================== NECK + HANDS (Skin base per pose) ====================
// Rows y = 13..21 (9 rows, drawn at oy = 13 + torsoDy)
// Slender 4px neck (cols 10..13) transitions cleanly from y=13 chin shadow into y=14 collar.
export const BODY_SKIN_POSES = {
  front: [
    '.........ODDDDO.........', // y=13 1px warm shadow right under chin
    '.........OMMMMO.........', // y=14 slender 4px neck into collar
    '........................', // y=15
    '........................', // y=16
    '........................', // y=17
    '........................', // y=18
    '.....OLL........LLO.....', // y=19 compact 2×2px skin hands under cuffs (cols 6..7 & 16..17)
    '.....ODD........DDO.....', // y=20
    '......OO........OO......', // y=21
  ],
  'work-a': [
    '.........ODDDDO.........', // y=13
    '.........OMMMMO.........', // y=14
    '........................', // y=15
    '........................', // y=16
    '........................', // y=17
    '......OLL...............', // y=18 left hand lifted typing
    '......ODD.......LLO.....', // y=19
    '.......OO.......DDO.....', // y=20
    '.................OO.....', // y=21
  ],
  'work-b': [
    '.........ODDDDO.........', // y=13
    '.........OMMMMO.........', // y=14
    '........................', // y=15
    '........................', // y=16
    '........................', // y=17
    '...............LLO......', // y=18 right hand lifted typing
    '.....OLL.......DDO......', // y=19
    '.....ODD........OO......', // y=20
    '......OO................', // y=21
  ],
  'walk-a': [
    '.........ODDDDO.........', // y=13
    '.........OMMMMO.........', // y=14
    '........................', // y=15
    '........................', // y=16
    '........................', // y=17
    '........................', // y=18
    '....OLL..........DDO....', // y=19 swinging hands
    '....ODD..........DDO....', // y=20
    '.....OO..........OO.....', // y=21
  ],
  'walk-pass': [
    '.........ODDDDO.........', // y=13
    '.........OMMMMO.........', // y=14
    '........................', // y=15
    '........................', // y=16
    '........................', // y=17
    '........................', // y=18
    '..........OLLO..........', // y=19 centered passing hand
    '..........ODDO..........', // y=20
    '...........OO...........', // y=21
  ],
  'walk-b': [
    '.........ODDDDO.........', // y=13
    '.........OMMMMO.........', // y=14
    '........................', // y=15
    '........................', // y=16
    '........................', // y=17
    '........................', // y=18
    '.....ODD........LLO.....', // y=19 opposite arm swing
    '.....ODD........DDO.....', // y=20
    '......OO........OO......', // y=21
  ],
  react: [
    '...OO....ODDDDO....OO...', // y=13 raised joyful hands!
    '..OLLO...OMMMMO...OLLO..', // y=14
    '..ODDO............ODDO..', // y=15
    '...OO..............OO...', // y=16
    '........................', // y=17
    '........................', // y=18
    '........................', // y=19
    '........................', // y=20
    '........................', // y=21
  ],
};

// ==================== LEGS & SHOES (per pose) ====================
// Rows y = 20..27 (8 rows, drawn at oy = 20)
// Elongated 4px visible pant legs (y=22..25) + upper hip (y=21) -> total 5px pants,
// sleek 2px rounded shoes (y=26..27) with warm light-brown instep highlight `w` (no beige ankle look!).
export const LEGS_POSES = {
  front: [
    '........pppppppp........', // y=20 waist seamlessly tucked under shirt hem
    '.......pqrrrrrrqp.......', // y=21 hip
    '.......pqrp..prqp.......', // y=22 leg row 1 (crisp 2px center gap cols 11..12)
    '.......pqrp..prqp.......', // y=23 leg row 2
    '.......pqrp..prqp.......', // y=24 leg row 3
    '.......pqrp..prqp.......', // y=25 leg row 4 (full 4px elongated pant legs!)
    '......kvwuk..kuwvk......', // y=26 sleek rounded shoe + warm light-brown instep highlight `w`
    '.......kkk....kkk.......', // y=27 rounded dark sole
  ],
  'walk-a': [
    '........pppppppp........', // y=20
    '.......pqrrrrrrqp.......', // y=21
    '.......pqrrpqrrqp.......', // y=22
    '......pqrp..pqrrp.......', // y=23
    '.....pqrp....pqrqp......', // y=24
    '.....pqrp....pqrqp......', // y=25 elongated stride!
    '....kvuuk....kvwvuk.....', // y=26 sleek 2px shoes
    '.....kkk......kkkk......', // y=27
  ],
  'walk-pass': [
    '........pppppppp........', // y=20
    '........pqrrrrqp........', // y=21
    '........pqrrrrqp........', // y=22
    '........pqrrqqp.........', // y=23
    '.........pqrqp..........', // y=24
    '.........pqrqp..........', // y=25
    '........kvwvuk..........', // y=26
    '.........kkkk...........', // y=27
  ],
  'walk-b': [
    '........pppppppp........', // y=20
    '.......pqqrrrrqqp.......', // y=21
    '.......pqqrpqrrqp.......', // y=22
    '......pqqp..pqrrp.......', // y=23
    '.....pqqp....prrqp......', // y=24
    '.....pqqp....prrqp......', // y=25
    '....kvwvuk....kvuuk.....', // y=26
    '.....kkkk......kkk......', // y=27
  ],
  react: [
    '........pppppppp........', // y=20
    '.......pqrrrrrrqp.......', // y=21
    '......pqrrp..prrqp......', // y=22 bent knees jump
    '......pqrp....prqp......', // y=23
    '......pqrp....prqp......', // y=24
    '......pqrp...kvwuk......', // y=25 right foot tucked up
    '.....kvwuk....kkk.......', // y=26 left foot lower
    '......kkk...............', // y=27
  ],
};
