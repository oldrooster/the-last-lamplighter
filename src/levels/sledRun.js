// The Snowfields' first game: The Sled Run. A three-lane run (see runner.js) down a long snowy
// slope on an old wooden sled, faster than anything before it. Nothing chases her: the slope is
// challenge enough, and only hearts end the run.
//   .  open snow            o  a line of three coins (only one per row, so all can be collected)
//   L  a drift of snow across the lane: jump it
//   T  a snowy fir, or a rock: steer round it (at least one lane in a row is free of T)
//   B  a sheet of ice: she shoots on faster for a few seconds
//   P  a crevasse: jump it, or steer round it
//   U  a bough heavy with snow, low across the lane: keep low under it (don't jump)
export default {
  id: 'sled',
  name: 'The Sled Run',
  blurb: 'An old wooden sled waits at the top of the longest slope in the Snowfields. Past the firs, over the drifts, between the cracks in the ice, all the way down to the lantern at the bottom, if she can steer.',
  parTime: 58,
  spacing: 8,
  lead: 26,
  tail: 26,
  dash: { speed: 9.4, boost: 15, gap: 9, chase: false },
  secret: { row: 40, lane: 2, ledges: [2.8, 2.7, 2.8, 2.7] }, // up four snowy boughs over the slope, each a double jump
  rows: [
    // The top of the slope.
    '.o.', '...', 'o..', '.L.', '..o', 'T..', '.o.', 'L.L',
    '..o', '.T.', 'o..', '.B.', 'TT.', '..o', '.L.', 'o.T',
    // Through the firs.
    '.U.', 'T.o', 'U.T', '.o.', 'TLT', 'o..', '.TT', '.U.',
    'LTL', '.B.', 'T.U', 'o..', '.TT', 'L..', '.o.', 'UTU',
    // The cracked ice.
    '.P.', 'o..', 'P.P', '.o.', 'PTP', '..B', 'T.P', '.o.',
    '...', '.P.', '.T.', 'PLP', 'o..', 'TPT', '..o', 'P.P',
    // The steep bottom: everything at once.
    '.o.', 'PLP', 'T.U', '.o.', 'LUL', 'TT.', 'P.P', '..o',
    'U.T', 'LLL', '.o.', 'TPT', 'B.U', '.o.', 'PUP', 'T.T',
    'L.L', '..o', 'UTU', '.B.', 'o..', 'TPT', '.o.', '...',
  ],
};
