/**
 * Pixel-Agent Modular Engine — Layer: Hairstyles (24×28 grid)
 * -----------------------------------------------------------
 * Refined 8 Stardew/Chibi RPG hairstyles matching the sleeker oval head (y=1..13, face cols 6..17):
 *   - Higher rounded crown (+1px curve at center y=0..1 so top of head is never flat/boxy)
 *   - Soft, lightly asymmetrical wispy bangs falling at y=5..7, keeping eyes (y=8..10) airy & clear
 *   - Smooth side-locks & back-hair hugging the narrower sloped shoulders
 *
 * Tokens: O=outline, D=deep shadow, M=mid, L=light, H=specular shine
 */

export const HAIR_STYLES = [
  { id: 'messy',    label: 'Messy Dev' },
  { id: 'neat',     label: 'Short Neat' },
  { id: 'spiky',    label: 'Spiky' },
  { id: 'bob',      label: 'Bob Cut' },
  { id: 'long',     label: 'Long Flow' },
  { id: 'parted',   label: 'Side Part' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'curly',    label: 'Curly Puff' },
];

export const HAIR_LAYERS = {
  messy: {
    front: {
      oy: 0,
      map: [
        '........OO.OOO..........', // y=0 cute cowlick + rounded center peak!
        '......OOMMLMLLOO........', // y=1
        '.....OMLLHHHHLLMO.......', // y=2 curved specular highlight band
        '....OMMLLLLLLLLMMO......', // y=3
        '....OMMMMMMMMMMMMO......', // y=4
        '...OMDMOMMMDMMOMDMO.....', // y=5 soft asymmetrical wispy bangs!
        '...ODMO.OMDMO.OMMDO.....', // y=6 wispy tips draping lightly on forehead
        '...OO....O.O....OO......', // y=7 eyes at y=8..10 stay totally clear!
      ],
    },
    side: {
      oy: 0,
      map: [
        '........OO.OOO..........', // y=0
        '......OOMMLMLLOO........', // y=1
        '.....OMLLHHHHLLMO.......', // y=2
        '....ODMMLLLLLLLMMO......', // y=3
        '....ODMMMMMMMMMMMO......', // y=4
        '...ODMMMMDMMMDMMMDMO....', // y=5
        '...ODMMO.OMMO.OMM.O.....', // y=6
        '...ODDO...OO...O........', // y=7
        '....OO..................', // y=8
      ],
    },
  },

  neat: {
    front: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0 high rounded crown!
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....OMMLLLLLLLLLLMMO....', // y=3
        '....OMMMMMMMMMMMMMMO....', // y=4
        '...OMMMMDMMMMDMMMMMMO...', // y=5 soft layered side-swept bangs
        '...ODMO..OMMO..OMMMDO...', // y=6 asymmetrical airy forehead gap
        '...OO.....OO.....OOO....', // y=7
      ],
    },
    side: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....ODMMLLLLLLLLLMMO....', // y=3
        '....ODMMMMMMMMMMMMMO....', // y=4
        '...ODMMMMDMMMMDMMMMDO...', // y=5
        '...ODMMO..OMMO..OMMOO...', // y=6
        '...ODDO....OO....OO.....', // y=7
        '....OO..................', // y=8
      ],
    },
  },

  spiky: {
    front: {
      oy: -1,
      map: [
        '..........OOO...........', // y=-1 tall center anime peak
        '.....OO..OMHMO..OO......', // y=0  side spikes
        '....OMLOOLLLLLOOLMO.....', // y=1
        '....OMMLLHHHHHLLMMO.....', // y=2
        '...OMMMLLLLLLLLLMMMO....', // y=3
        '...ODMMMMDMMMDMMMMDO....', // y=4
        '...ODMO.OMDMOMO.OMDO....', // y=5 spiky bangs above eyes
        '...OO....O...O....OO....', // y=6
      ],
    },
    side: {
      oy: -1,
      map: [
        '..........OOO...........', // y=-1
        '.....OO..OMHMO..OO......', // y=0
        '....ODLOOLLLLLOOLMO.....', // y=1
        '....ODMMLLHHHHLLMMO.....', // y=2
        '...ODMMLLLLLLLLLMMMO....', // y=3
        '...ODMMMMDMMMDMMMMDO....', // y=4
        '...ODMMMO.OMMO.OM..O....', // y=5
        '...ODDO....OO...O.......', // y=6
        '....OO..................', // y=7
      ],
    },
  },

  bob: {
    back: {
      oy: 5,
      map: [
        '...OO..............OO...', // y=5
        '..ODDO............ODDO..', // y=6
        '..ODDO............ODDO..', // y=7
        '..ODDO............ODDO..', // y=8
        '..ODDO............ODDO..', // y=9
        '..ODDO............ODDO..', // y=10
        '...ODDO..........ODDO...', // y=11
        '....OOO..........OOO....', // y=12
      ],
    },
    front: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....OMMLLLLLLLLLLMMO....', // y=3
        '...OMMMMMMMMMMMMMMMMO...', // y=4
        '...OMMMMDMMM..MMMDMMO...', // y=5 softly parted feathery bangs
        '..OMMO..OMMO..OMMO.OMMO.', // y=6
        '..OMMO...OO....OO..OMMO.', // y=7
        '..OMMO.............OMMO.', // y=8
        '..OMDO.............ODMO.', // y=9
        '...ODDO...........ODDO..', // y=10
        '....OO.............OO...', // y=11
      ],
    },
    side: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....ODMMLLLLLLLLLMMO....', // y=3
        '...ODMMMMMMMMMMMMMMMO...', // y=4
        '...ODMMMMMMDMMMDMMMMO...', // y=5
        '..ODMMMMO..OMMO..OMMO...', // y=6
        '..ODMMMO....OO....OO....', // y=7
        '..ODMMMO................', // y=8
        '..ODMMDO................', // y=9
        '...ODDDO................', // y=10
        '....OOO.................', // y=11
      ],
    },
  },

  long: {
    back: {
      oy: 5,
      map: [
        '...OO..............OO...', // y=5
        '..ODDO............ODDO..', // y=6
        '..ODDO............ODDO..', // y=7
        '..ODDO............ODDO..', // y=8
        '..ODDO............ODDO..', // y=9
        '..ODDO............ODDO..', // y=10
        '..ODDDDO........ODDDDO..', // y=11
        '..ODDDDDDOOOOOODDDDDDO..', // y=12 flowing behind slim shoulders!
        '...ODDDDDDDDDDDDDDDDO...', // y=13
        '...ODDDDDDDDDDDDDDDDO...', // y=14
        '....OODDDDDDDDDDDDOO....', // y=15
        '......OOOOOOOOOOOO......', // y=16
      ],
    },
    front: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....OMMLLLLLLLLLLMMO....', // y=3
        '...OMMMMMMMMMMMMMMMMO...', // y=4
        '...OMMMMDMMM..MMMDMMO...', // y=5 wispy center-parted bangs
        '..OMMO..OMMO..OMMO.OMMO.', // y=6
        '..OMMO...OO....OO..OMMO.', // y=7
        '..OMMO.............OMMO.', // y=8
        '..OMMO.............OMMO.', // y=9
        '..OMDO.............ODMO.', // y=10
        '..ODDO.............ODDO.', // y=11
        '...ODDO...........ODDO..', // y=12
        '....OO.............OO...', // y=13
      ],
    },
    side: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....ODMMLLLLLLLLLMMO....', // y=3
        '...ODMMMMMMMMMMMMMMMO...', // y=4
        '...ODMMMMMMDMMMDMMMMO...', // y=5
        '..ODMMMMO..OMMO..OMMO...', // y=6
        '..ODMMMO....OO....OO....', // y=7
        '..ODMMMO................', // y=8
        '..ODMMMO................', // y=9
        '..ODMMDO................', // y=10
        '..ODDDDO................', // y=11
        '...ODDDO................', // y=12
        '....OOO.................', // y=13
      ],
    },
  },

  parted: {
    front: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....OMMLLLLLDLLLLMMO....', // y=3 natural off-center part
        '....OMMMMMMMDMMMMMMO....', // y=4
        '...OMMMMMMMMDMMMMMMMO...', // y=5 sweeping asymmetrical fringe
        '...ODMMMMMOO..OMMOMDO...', // y=6
        '...OO..OOO......O..OO...', // y=7
      ],
    },
    side: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....ODMMLLLLLLLLLMMO....', // y=3
        '....ODMMMMMMMMMMMMMO....', // y=4
        '...ODMMMMMMMMDMMMMMDO...', // y=5
        '...ODMMO..OOO..OMMOO....', // y=6
        '...ODDO...........OO....', // y=7
      ],
    },
  },

  ponytail: {
    back: {
      oy: 4,
      map: [
        '........................', // y=4
        '...OOO............OOO...', // y=5
        '..OMLMO..........OMLMO..', // y=6
        '..OMMMO..........OMMMO..', // y=7
        '..ODMMO..........OMMDO..', // y=8
        '...ODDO..........ODDO...', // y=9
        '....OO............OO....', // y=10
      ],
    },
    front: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....OMMLLLLLLLLLLMMO....', // y=3
        '....OMMMMMMMMMMMMMMO....', // y=4
        '...OMMMMDMMMMDMMMMMMO...', // y=5
        '...ODMO..OMMO..OMMMDO...', // y=6
        '...OO.....OO.....OOO....', // y=7
      ],
    },
    side: {
      oy: 0,
      map: [
        '........OOOOOOOO........', // y=0
        '......OOMMLLLLMMOO......', // y=1
        '.....OMLLHHHHHHLLMO.....', // y=2
        '....OMMLLLLLLLLLLMMO....', // y=3
        '..OODMMMMMMMMMMMMMMO....', // y=4 high ponytail knot on back!
        '.OMLOMMMMDMMMMDMMMMDO...', // y=5
        '.OMMOMMMO.OMMO..OMMOO...', // y=6
        '.OMMOMDO...OO....OO.....', // y=7
        '.ODDO.O.................', // y=8
        '..OO....................', // y=9
      ],
    },
  },

  curly: {
    front: {
      oy: -1,
      map: [
        '.......OOOO..OOOO.......', // y=-1 rounded fluffy crown!
        '.....OOMMLMOOMLMMOO.....', // y=0
        '....OMLLHHLMMLHHLLMO....', // y=1
        '...OMMLLLLLLLLLLLLMMO...', // y=2
        '...OMMMLLMMLLLLMMLLMO...', // y=3
        '..ODMMMMMMMMMMMMMMMMDO..', // y=4
        '..ODMMMDMMMMDDMMMMDMDO..', // y=5 soft curly fringe
        '...OODDO..OOOO..ODDOO...', // y=6
        '....OO............OO....', // y=7
      ],
    },
    side: {
      oy: -1,
      map: [
        '.......OOOO..OOOO.......', // y=-1
        '.....OOMMLMOOMLMMOO.....', // y=0
        '....OMLLHHLMMLHHLLMO....', // y=1
        '...ODMMLLLLLLLLLLLMMO...', // y=2
        '...ODMMMLLMMLLLMMLLMO...', // y=3
        '..ODMMMMMMMMMMMMMMMMDO..', // y=4
        '..ODMMMMDMMMMDMMMMMMO...', // y=5
        '..ODMMMDDO.OOO..OOOO....', // y=6
        '...ODDDDO...............', // y=7
        '....OOOO................', // y=8
      ],
    },
  },
};
