// The Badlands' game: The Runaway Mine. Seen from the side: Wren rides an old ore cart that can't
// stop, out of the mine, down its old tunnels and galleries, and out into the canyon. The cart rolls
// on by itself; she can slow it a little or speed it up, and make it leap. (Rules in mineWorld.js.)
//
// The rails are built piece by piece, from left to right:
//   { run: 20 }                    a stretch of rails, 20 m long (rise: up or down, in metres)
//   { run: 14, rocks: [6] }        a boulder on the rails, 6 m along: leap it
//   { run: 14, spikes: [5] }       spiky stalactites hanging low over the rails, 5 m along: stay down!
//   { run: 12, boost: true }       a steep drop: the cart races for a few seconds
//   { run: 12, coins: 4 }          a line of coins along it
//   { run: 30, gaps: [[14, 3.4]] } a break in the rails 14 m along, 3.4 m wide, over a spiky chasm
//   { gap: 4 }                     the rails break off over a spiky chasm: leap it (drop: land lower)
//   { run: 20, upper: { at, len, up, coins, rocks, spikes } }
//                                  a second line of rails overhead, `up` m higher, from `at` for `len`
//   secret: { at, up }             (with an upper) a high rail with the ember on it, `up` m over the upper rails
//                                  (one leap up from them: in the mine she has only the one leap)
//   { checkpoint: true }           a lantern on a post: where she comes back to after a fall
//   { finish: true }               the end of the line: buffers, and the lantern

export default {
  id: 'mine',
  name: 'The Runaway Mine',
  blurb: 'An old ore cart stands on the rails at the mouth of the mine. The rails run on, deep into the dark, over old galleries and chasms, and out the far side into the canyon. The brake lever has rusted clean through.',
  parTime: 54,
  pieces: [
    // The mouth of the mine: learning to leap.
    { run: 22, coins: 3, rise: -1 },
    { run: 10, rocks: [5], rise: -0.5 },
    { run: 10, rise: -1 },
    { gap: 3.2 },
    { run: 14, coins: 3, rise: -1 },
    { run: 12, spikes: [5], rise: -1 },
    { run: 10, rise: -0.5 },
    { gap: 3.6, coins: 3 },
    { run: 12, rise: -2 },
    { checkpoint: true },

    // The first gallery: rails above, and the first choice.
    { run: 34, rocks: [12, 26], upper: { at: 6, len: 24, up: 2.2, coins: 6 } },
    { run: 10, boost: true, rise: -3 },
    { run: 12, coins: 3, rise: -1.5 },
    { gap: 3.8 },
    { run: 22, spikes: [13, 18], rise: -2 },
    { checkpoint: true },

    // The deep galleries: chasms under the upper rails; spikes over the low ones.
    { run: 10, rise: -1 },
    { run: 36, upper: { at: 4, len: 30, up: 2.3, coins: 5, rocks: [16] }, rocks: [10], gaps: [[19, 3.4]] },
    { run: 18, spikes: [11], rise: -2 },
    { gap: 3.8, drop: 1.2, coins: 3 },
    { run: 12, boost: true, rise: -3 },
    { run: 14, rocks: [5, 11], rise: -1.5 },
    { checkpoint: true },

    // The old workings: up and over, the high road and the secret.
    { run: 12, rise: 0.5 },
    { run: 40, upper: { at: 6, len: 28, up: 2.3, coins: 4, spikes: [26] }, rocks: [9, 21, 31], secret: { at: 16, up: 2.0 } },
    { run: 8, rise: -1 },
    { gap: 4.0, coins: 3 },
    { run: 12, spikes: [8], rise: -1.5 },
    { checkpoint: true },

    // Out into the canyon, steeply down, everything at once, faster and faster.
    { run: 10, boost: true, rise: -3.5 },
    { run: 30, upper: { at: 3, len: 22, up: 2.2, coins: 5 }, rocks: [8], gaps: [[18, 3.6]] },
    { run: 18, spikes: [8], rise: -2.5 },
    { gap: 4.0, coins: 3 },
    { run: 10, rocks: [5], rise: -2 },
    { gap: 3.8 },
    { run: 18, coins: 4, rise: -2.5 },
    { finish: true },
  ],
};
