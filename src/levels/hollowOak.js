// The Gloomwood's first game: The Hollow Oak. Seen from the side, like the Misty Ascent (see
// mistyAscent.js for the pieces): up the inside of a vast dead oak, hollow from its roots to its
// crown, zig-zagging from one shelf of fungus and stub of old branch to the next. Rotten wood
// crumbles under her (moss), acorns roll down the shelves at her (logs), and draughts blow in
// through the knotholes (spray) and push her back. A little harder than the Misty Ascent: longer,
// and the hazards come together sooner.

export default {
  id: 'oak',
  name: 'The Hollow Oak',
  blurb: 'The biggest tree in the Gloomwood is dead, and hollow, from its roots right up to its crown. Through a split in its bark you can see inside: shelves of pale fungus going up and up into the dark, and far, far above, a little light.',
  width: 4,
  side: true,
  floor: 0.8,
  parTime: 80,
  pieces: [
    // 1. The roots: good shelves, the first columns.
    { start: 8 },
    { path: 4, coins: 2 },
    { ledges: 3, rise: 1, gap: 1, coins: 3 },
    { path: 2 },
    { turnback: { up: 3.5, checkpoint: true, coins: 1 } },
    { gap: 2.8, rise: 0.3, coins: 2 },
    { path: 5, logs: { every: 3.4, speed: 3.4 }, coins: 2 },
    { ledges: 2, rise: 1.1, gap: 1.1 },
    { path: 4, coins: 2 },
    { turnback: { up: 3.6, coins: 1 } },

    // 2. Rotten wood: it crumbles. Keep moving.
    { gap: 2.8, coins: 2 },
    { ledges: 4, rise: 0.9, gap: 1.1, moss: true, coins: 4 },
    { path: 5, coins: 2 },
    { turnback: { up: 3.7, checkpoint: true } },
    { gap: 2.8 },
    { path: 8, logs: { every: 3.1, speed: 3.7 }, coins: 3 },
    { ledges: 1, rise: 3.2, gap: 1, len: 3, high: true, coins: 1 },
    { ledges: 2, rise: 1.1, gap: 1.1, moss: [1], coins: 2 },
    { turnback: { up: 3.8, coins: 1 } },

    // 3. The knotholes: draughts blowing in.
    { gap: 2.8, coins: 2 },
    { path: 5, spray: { every: 3.4 }, coins: 3 },
    { ledges: 3, rise: 1, gap: 1.1, len: 2.8, spray: { every: 3.3 }, coins: 3 },
    { turnback: { up: 3.8, checkpoint: true } },
    { secret: { past: 2.2, rise: 3.5 } }, // (round the far side of the column, up in the dark)
    { gap: 2.8 },
    { path: 6, spray: { every: 3.2 }, logs: { every: 3.6, speed: 3.4 }, coins: 3 },
    { ledges: 1, rise: 3.3, gap: 1, len: 3, high: true, coins: 1 },
    { path: 3, coins: 2 },
    { turnback: { up: 3.8, coins: 1 } },

    // 4. The crown: everything at once, up to the light.
    { gap: 2.8, rise: 0.3, coins: 2 },
    { ledges: 3, rise: 1.1, gap: 1.1, len: 2.8, moss: [0, 2], spray: { every: 3.1 }, coins: 3 },
    { path: 6, logs: { every: 3, speed: 3.8 }, coins: 2 },
    { turnback: { up: 3.8, checkpoint: true, coins: 1 } },
    { gap: 2.8, coins: 2 },
    { ledges: 3, rise: 1, gap: 1.2, moss: [1], coins: 3 },
    { ledges: 1, rise: 3.2, gap: 1, len: 3, high: true, coins: 1 },
    { path: 4, coins: 2 },
    { finish: true },
  ],
};
