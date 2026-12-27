// The Gloomwood's second game: The Fog Chase. A three-lane run (see runner.js and rumblingCave.js)
// down an old path through the Gloomwood, with a bank of fog rolling after her, as the boulder
// rolls after her in the Rumbling Cave. If it catches her, the run starts again. Faster and longer
// than the cave, with every kind of thing in the way:
//   .  open path            o  a line of three coins (only one per row, so all can be collected)
//   L  a fallen log: jump it
//   T  a great tree root, or a trunk: go round it (at least one lane in a row is free of T)
//   B  a ring of glowing toadstools: run faster for a few seconds
//   P  a bog hole: jump it, or go round it
//   U  a low bough across the path: stay on the ground under it (don't jump)
export default {
  id: 'chase',
  name: 'The Fog Chase',
  blurb: 'An old path runs away into the deepest part of the Gloomwood. A lantern hangs at its far end, they say. And the fog in there moves when nothing else does.',
  parTime: 60, // seconds; only possible with the toadstools
  spacing: 8,
  lead: 26,
  tail: 22,
  dash: { speed: 9, boost: 13.5, gap: 9, tall: 3.2 },
  secret: { row: 50, lane: 2, ledges: [2.8, 2.7, 2.8, 2.7] }, // up four boughs over the path, each a double jump
  rows: [
    // Into the trees.
    '.o.', '...', 'o..', '.L.', '..o', 'T..', '.o.', 'L.L',
    '..o', '.T.', 'o..', '.B.', 'TT.', '..o', '.L.', 'o.T',
    // Low boughs and logs.
    '.U.', '..o', 'U.U', '.o.', 'L.L', 'T.o', '.UU', 'o..',
    'LTL', '.B.', 'U.T', '..o', '.TT', 'L..', '.o.', 'UUU',
    // The bog.
    '.P.', 'o..', 'P.P', '.o.', 'PTP', '..B', 'T.P', '.o.',
    'PPP', 'o..', 'TPT', '.L.', 'P.P', '..o', 'U.U', 'TB.',
    // The deep wood: everything at once.
    '.o.', 'PLP', 'T.U', '.o.', 'LUL', 'TT.', 'P.P', '..o',
    'U.T', 'LLL', '.o.', 'TPT', 'B.U', '.o.', 'PUP', 'T.T',
    // To the lantern.
    '.B.', 'o..', '...',
  ],
};
