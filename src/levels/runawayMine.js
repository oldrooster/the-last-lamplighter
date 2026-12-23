// The Badlands' game: The Runaway Mine. Wren rides an old ore cart out of the mine and down the
// rails, three tracks wide, through a red canyon and over a rickety trestle. Nothing chases her:
// the cart can't stop, and getting down in one piece is the challenge. Losing all her hearts starts
// it again. The same rows as the other runs (see runner.js), faster again, read for the mine:
//   .  open track           o  a line of three coins (only one per row, so all can be collected)
//   L  a timber fallen across the rails: jump it
//   T  a boulder or a stack of crates on the rails: change track (never all three in a row)
//   B  a steep drop: the cart runs faster for a few seconds
//   P  a broken stretch of track, over a drop: jump it, or change track
//   U  a low beam hanging over the rails: stay down! (jump into it and it knocks her)
// A low beam never comes straight after a timber or a gap on the same track, so there is always
// time to land first.
export default {
  id: 'mine',
  name: 'The Runaway Mine',
  blurb: 'An old ore cart stands on the rails at the mouth of the mine. The rails run on, down the canyon and out over the drop on a rickety trestle. The brake lever has rusted clean through.',
  parTime: 58, // seconds; only possible taking the steep drops
  spacing: 9,
  lead: 24, // metres of clear track before the first row
  tail: 22, // and after the last
  dash: { speed: 10, boost: 15, chase: false },
  secret: { row: 16, lane: 0, height: 4.6 }, // in an ore bucket hanging over the trestle: two jumps reach it
  trestle: [14, 21], // the rows out over the drop, on the rickety trestle
  // Side tracks: over these rows (first, last) the three tracks part round spurs of rock, and she is
  // stuck with the one she picked until they come back together. Never a T on a side track.
  splits: [[9, 13], [33, 38], [50, 55]],
  rows: [
    // Out of the mine: the old timber frames.
    '.o.', '...', '.U.', 'o..', 'U.U', '..o', '.L.', 'UoU', '...',
    // Side tracks: coins under the beams, timbers, or a steep drop.
    'oL.', 'U.B', 'oL.', 'U..', 'oL.',
    // Out over the trestle: broken track.
    '...', '.P.', '..o', 'P.P', '.o.', 'PTP', 'oU.', 'TPT',
    // Down the canyon: fallen rock and timbers.
    '.o.', 'TT.', 'L.o', '.TT', 'U.L', 'o..', 'TLT', 'U.U', '..o', '.B.', '...',
    // Side tracks: broken track, a steep drop, or coins under the beams.
    'P.o', '.BU', 'P.o', '..U', 'PBo', '...',
    // The steep drops.
    'B.T', '.o.', 'TBT', 'U.U', 'o.B', 'LTL', '.o.', 'BUB', 'T.T', '.o.', '...',
    // Side tracks: timbers and a drop, coins under beams, or beams and timbers.
    'LoU', '.U.', 'LoU', 'B.L', '.o.', 'L.U',
    // The last run down: everything at once.
    '...', 'TPL', 'U.T', '.o.', 'LUL', 'T.o', 'PTP', '.o.', 'ULU', '.T.', 'o..', 'T.T', '.B.', '..o',
  ],
};
