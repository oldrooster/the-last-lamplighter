// The Misty Falls' game: The Log Flume. Wren rides a log down the river out of the basin, three
// lanes wide. Nothing chases her: getting down the river is challenge enough, and losing all her
// hearts starts it again. The same rows as the Rumbling Cave (see runner.js and rumblingCave.js),
// a little faster, read for the river:
//   .  open water          o  a line of three coins (only one per row, so all can be collected)
//   L  a branch lying across the lane: jump it
//   T  a rock: steer round it (at least one lane in a row must be free of T)
//   B  a fast chute of white water: ride faster for a few seconds
//   P  a whirlpool: jump it, or steer round it (fall in, and it spins her out past it)
export default {
  id: 'flume',
  name: 'The Log Flume',
  blurb: 'A fallen log, bobbing in the shallows where the river leaves the pool. Downstream the water runs fast and white between the rocks.',
  parTime: 54, // seconds; only possible riding the chutes
  spacing: 8,
  lead: 24, // metres of clear water before the first row
  tail: 22, // and after the last
  dash: { speed: 9, boost: 14, chase: false, tall: 1.6 },
  secret: { row: 38, lane: 2, ledges: [2.8, 2.7, 2.8, 2.7] }, // up four old boughs over the river, each a double jump
  rows: [
    // Out of the pool: easy water.
    '.o.', '...', '..o', '.L.', 'o..', '...', '.T.', '..o',
    'T.T', '.o.', 'L.L', '...', 'o.T', '.B.', 'TT.', '..o',
    // Branches and chutes.
    '.TT', 'o..', 'LLL', '.o.', 'B.T', '..o', 'T.L', '.o.',
    'LoL', 'TT.', '.Bo', 'T..', '..T', 'o..', '.TT', 'L..',
    // Whirlpools.
    '.P.', 'o..', 'P.P', '.o.', 'PTP', '..o', 'TPT', '.o.',
    'PPP', 'B.B', 'T.o', '.TT', 'o..', 'LTL', '.o.', 'TTP',
    // The rapids: everything at once.
    '..o', 'PLP', 'o.T', '.T.', 'T.B', '.o.', 'TT.', '.LL',
    'P.P', '.o.', 'TBT', '.o.', 'LLL', 'P.P', '.TT', 'o..',
    // The last stretch, to the landing.
    'T.T', '.B.', '..o',
  ],
};
