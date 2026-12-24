// The Mountains' second game: The Rockslide. A three-lane run (see runner.js and rumblingCave.js)
// down a steep pass between the peaks, with a rockslide thundering down after her, as the boulder
// rolls after her in the Rumbling Cave. If it catches her, the run starts again. A little faster
// and longer than the Fog Chase:
//   .  open path            o  a line of three coins (only one per row, so all can be collected)
//   L  a ridge of fallen rock across the lane: jump it
//   T  a great boulder: go round it (at least one lane in a row is free of T)
//   B  a patch of smooth ice: she slides faster for a few seconds
//   P  a crack in the path: jump it, or go round it
//   U  an overhang of rock: stay on the ground under it (don't jump)
export default {
  id: 'rockslide',
  name: 'The Rockslide',
  blurb: 'A steep pass runs down between two peaks, the way the shepherds came. But the mountain is shaking. Loose rock is starting to slide, and the old lantern is all the way at the bottom.',
  parTime: 62,
  spacing: 8,
  lead: 26,
  tail: 22,
  dash: { speed: 9.2, boost: 14, gap: 9 },
  secret: { row: 46, lane: 0, ledges: [2.8, 2.7, 2.8, 2.7] }, // up four ledges of rock jutting over the pass, each a double jump
  rows: [
    // The top of the pass.
    '.o.', '...', 'o..', '.L.', '..o', 'T..', '.o.', 'L.L',
    '..o', '.T.', 'o..', '.B.', 'TT.', '..o', '.L.', 'o.T',
    // Overhangs and ridges.
    '.U.', '..o', 'U.U', '.o.', 'L.L', 'T.o', '.UU', 'o..',
    'LTL', '.B.', 'U.T', '..o', '.TT', 'L..', '.o.', 'UUU',
    // The cracked ground.
    '.P.', 'o..', 'P.P', '.o.', 'PTP', '..B', 'T.P', '.o.',
    'PPP', 'o..', 'TPT', '.L.', 'P.P', '..o', '...', '.T.',
    // The bottom of the pass: everything at once, and faster.
    '...', '.o.', 'P.L', 'T.U', '.o.', 'LUL', 'TT.', 'P.P',
    '..o', 'U.T', 'LLL', '.o.', 'TPT', 'B.U', '.o.', 'PUP',
    'T.T', 'L.L', '..o', 'UTU', '.B.', 'o..', '...',
  ],
};
