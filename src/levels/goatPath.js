// The Mountains' first game: The Goat Path. Seen from the side, like the Misty Ascent and the Frozen
// Falls: up the face of a mountain, zig-zagging back and forth along the narrow ledges the wild goats
// use, to the shepherds' old lantern at the top. The pieces are the Misty Ascent's (see
// mistyAscent.js), plus the fog goats:
//
//   { path: 10, monkeys: 1 }   a goat the fog has taken hold of paces back and forth along the ledge.
//                              Touch it and it butts her back the way she came (a heart): jump over
//                              it as it comes. speed: how fast it trots (2.3 m/s is the usual)
//   { ...moss: true }          (here, loose scree: it slides away soon after she lands)
//   { path: 9, logs: {...} }   (here, stones bouncing down the ledge at her: jump them)
//
// A little harder than the Gloomwood's games, and the Frozen Falls (the Snowfields' climb) a little
// harder again. Four parts: the lower slopes, the scree, the crags, the snow line.

export default {
  id: 'goat',
  name: 'The Goat Path',
  blurb: 'Up the mountainside, a path so narrow only the wild goats use it, zig-zagging back and forth up the rock: ledges of grey granite, slabs of loose scree, stones bouncing down. And the goats up there have gone strange in the fog. At the top, near the snow line, an old lantern stands where the shepherds used to rest.',
  width: 4,
  side: true,
  floor: 0.8, // (thin rock, so each stretch leaves room under it for the one below)
  parTime: 100,
  pieces: [
    // 1. The lower slopes: good rock, the first goat, the first columns.
    { start: 8 },
    { path: 4, coins: 2 },
    { ledges: 3, rise: 1, gap: 0.9, coins: 3 },
    { path: 2 },
    { turnback: { up: 3.4, checkpoint: true, coins: 1 } },
    { gap: 2.8, rise: 0.3, coins: 2 },
    { path: 10, monkeys: 1, speed: 1.9, coins: 3 },
    { ledges: 2, rise: 1.1, gap: 1 },
    { path: 4, coins: 2 },
    { turnback: { up: 3.6, coins: 1 } },

    // 2. The scree: slabs that slide away, stones bouncing down, a high step.
    { gap: 2.8, coins: 2 },
    { path: 3 },
    { ledges: 3, rise: 1, gap: 1, moss: [1], coins: 3 },
    { path: 9, logs: { every: 3.6, speed: 3.4 }, coins: 3 },
    { turnback: { up: 3.6, checkpoint: true } },
    { secret: { past: 2.2, rise: 3.4, then: [2.8, 2.7, 2.8] } }, // (round the far side of the column, out of sight, and on up three more)
    { gap: 2.8 },
    { path: 10, monkeys: 1, coins: 3 },
    { ledges: 1, rise: 3.2, gap: 1, len: 3, high: true, coins: 1 },
    { path: 4, coins: 2 },
    { turnback: { up: 3.8, coins: 1 } },

    // 3. The crags: two goats on one ledge, and scree all the way up a stair.
    { gap: 2.8, coins: 2 },
    { ledges: 3, rise: 0.9, gap: 1.1, moss: true, coins: 3 },
    { path: 11, monkeys: 2, coins: 3 },
    { turnback: { up: 3.8, checkpoint: true } },
    { gap: 2.8 },
    { path: 9, logs: { every: 3.4, speed: 3.6 }, coins: 3 },
    { ledges: 1, rise: 3.3, gap: 1, len: 3, high: true },
    { ledges: 2, rise: 1.1, gap: 1.1, moss: [1], coins: 2 },
    { turnback: { up: 3.8, checkpoint: true, coins: 1 } },

    // 4. The snow line: everything together, up to the shepherds' lantern.
    { gap: 2.8, rise: 0.3, coins: 3 },
    { path: 10, monkeys: 1, speed: 2.6, coins: 3 },
    { ledges: 2, rise: 1.1, gap: 1.1, len: 2.8, moss: [1], coins: 2 },
    { turnback: { up: 3.8, checkpoint: true } },
    { gap: 2.8 },
    { path: 8, logs: { every: 3.4, speed: 3.8 }, coins: 3 },
    { ledges: 1, rise: 3.2, gap: 1, len: 3, high: true, coins: 1 },
    { path: 2 },
    { turnback: { up: 3.8, coins: 1 } },
    { gap: 2.8, rise: 0.3 },
    { path: 6, coins: 2 },
    { finish: true },
  ],
};
