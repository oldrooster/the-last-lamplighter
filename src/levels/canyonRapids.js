// The Echoing Canyon's second game: The Canyon Rapids. Wren rides a raft down the canyon's river,
// three lanes wide, between sheer walls of banded rock. Like the Log Flume (see logFlume.js and
// runner.js), a little faster and longer, with more of everything at once near the end:
//   .  open water          o  a line of three coins (only one per row, so all can be collected)
//   L  a fallen cottonwood across the lane: jump it
//   T  a rock: steer round it (at least one lane in a row must be free of T)
//   B  a fast chute of white water: ride faster for a few seconds
//   P  a whirlpool: jump it, or steer round it
export default {
  id: 'rapids',
  name: 'The Canyon Rapids',
  blurb: 'Where the stream leaves the canyon, it joins a river roaring away between the walls. An old raft is tied up at the water’s edge, its logs still lashed tight.',
  parTime: 62, // seconds; only possible riding the chutes
  spacing: 8,
  lead: 24,
  tail: 22,
  dash: { speed: 9.6, boost: 14.5, chase: false, tall: 1.6 }, // (nothing chases her: only losing every heart sends her back to the start)
  secret: { row: 44, lane: 0, ledges: [2.8, 2.7, 2.8, 2.7] }, // up four old timber platforms off the canyon wall, each a double jump
  rows: [
    // Out into the river.
    '.o.', '...', 'o..', '.T.', '..o', 'L..', '.o.', 'T.T',
    '..o', '.L.', 'o..', 'TT.', '.Bo', '...', 'T.T', '.o.',
    // Rocks, and fallen trees.
    'LTL', '..o', '.TT', 'o..', 'TB.', '.o.', 'L.L', 'T.o',
    '.TT', 'L..', 'o.T', '.L.', 'T.B', '.o.', 'TT.', 'LLL',
    // Whirlpools between the rocks.
    '.P.', 'o..', 'PTP', '..o', 'T.P', '.o.', 'PP.', 'B.T',
    '.o.', 'TPT', 'o..', 'P.P', 'LTL', '..o', 'TTP', '.B.',
    // The narrows: everything at once.
    'o.T', 'PLP', '.T.', 'T.o', 'LPL', '.TT', 'B.T', '.o.',
    'TPT', 'L.L', '..o', 'PTP', 'T.B', '.o.', 'LLL', 'TT.',
    'P.P', 'o..', 'TBT', '.LL', '.o.', 'PTP', 'T.T',
    // Out of the narrows, to the landing.
    '.B.', '..o', '...',
  ],
};
