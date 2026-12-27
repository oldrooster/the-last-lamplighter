// The Rumbling Cave: a run through a tunnel in the cliffs, with a boulder rolling
// after Wren. Three lanes; she moves left and right between them and jumps.
//
// Each row below is a slice of tunnel, one every `spacing` metres, read as the three
// lanes left-to-right. Easy to change together:
//   .  nothing          o  a line of three coins (only one per row, so all can be collected)
//   L  a low log: jump it
//   T  a tall rock: go round it, or jump clear over it (a double jump, with the Boots) (at least one lane in a row must be free of T)
//   B  a boost pad: run faster for a few seconds
//   P  a hole in the floor: jump it, or go round it
export default {
  id: 'cave',
  name: 'The Rumbling Cave',
  blurb: 'Something huge is rolling down the tunnel behind Wren. Dodge, jump, and run for the light!',
  parTime: 52, // seconds; only possible with boost pads
  spacing: 8,
  lead: 24, // metres of clear tunnel before the first row
  tail: 20, // and after the last
  secret: { row: 30, lane: 2, ledges: [2.8, 2.7, 2.8, 2.7] }, // up four rock ledges in a chimney in the roof, each a double jump
  rows: [
    // A gentle start.
    '.o.', '...', 'o..', '.L.', '.o.', 'L.L', '...', '.Bo',
    'T..', '.o.', '..T', 'o..', 'TT.', '..o', '.TT', 'o..',
    // Logs and boosts.
    'LLL', '.o.', 'B..', 'o.T', 'L.L', '.oB', 'T.T', '.o.',
    'PPP', '..o', '.T.', '.Lo', 'B.T', '.o.', 'LoL', 'T..',
    // Holes in the floor.
    '.P.', 'o..', 'P.P', '.o.', 'PPP', '.B.', 'T.o', '..T',
    'LLL', '..o', 'PT.', '.o.', 'TBT', '.o.', 'P.P', '.Lo',
    // The last dash to the light.
    'T.T', '.o.', 'LLL', 'B.B', 'TT.', '..o', '.TT', 'o..',
  ],
};
