// The Snowfields' third game: The Frozen Falls. Seen from the side, like the Misty Ascent (see
// mistyAscent.js): up a great waterfall frozen solid, zig-zagging back and forth across the ice.
// Its ledges are slick ice (she slides on when she stops), cracked ice that breaks soon after she
// lands (moss), snow blowing off the top in bursts (spray), lumps of ice tumbling down at her
// (logs), and columns of ice to spring up (turnback: the Boots). The secret is round the far side of
// a column, and on up three more. Longer and slipperier than the Misty Ascent.

export default {
  id: 'icefall',
  name: 'The Frozen Falls',
  blurb: 'A waterfall so high and so cold it has frozen where it fell: a cliff of blue ice, shelves and columns of it, all the way up to where the river froze at the top. An old lantern stands up there, they say, locked in the ice.',
  width: 4,
  side: true,
  floor: 0.8,
  parTime: 88,
  pieces: [
    // 1. The foot: good ice, and the first columns.
    { start: 8 },
    { path: 4, coins: 2 },
    { ledges: 3, rise: 1, gap: 0.9, coins: 3 },
    { path: 2 },
    { turnback: { up: 3.4, checkpoint: true, coins: 1 } },
    { gap: 2.8, rise: 0.3, coins: 2 },
    { path: 5, slick: true, coins: 2 },
    { ledges: 2, rise: 1.1, gap: 1, slick: true },
    { path: 9, logs: { every: 3.6, speed: 3.4 }, coins: 3 },
    { turnback: { up: 3.6, coins: 1 } },

    // 2. The slick ice: slippery shelves, the first snow blowing off the top, a high step.
    { gap: 2.8, coins: 2 },
    { path: 4, slick: true },
    { ledges: 3, rise: 1, gap: 1, len: 2.8, slick: true, coins: 3 },
    { path: 5, slick: true, spray: { every: 3.6 }, coins: 2 },
    { turnback: { up: 3.6, slick: true, checkpoint: true } },
    { secret: { past: 2.2, rise: 3.4, then: [2.8, 2.7, 2.8] } },
    { gap: 2.8 },
    { path: 5, slick: true, spray: { every: 3.4 }, coins: 3 },
    { ledges: 1, rise: 3.2, gap: 1, len: 3, high: true, coins: 1 },
    { path: 4, coins: 2 },
    { ledges: 2, rise: 1.1, gap: 1.1, slick: true, coins: 2 },
    { turnback: { up: 3.8, coins: 1 } },

    // 3. The cracked ice: it breaks under her. Keep moving.
    { gap: 2.8, coins: 2 },
    { ledges: 4, rise: 0.9, gap: 1.1, moss: true, coins: 4 },
    { path: 7, coins: 2 },
    { turnback: { up: 3.8, checkpoint: true } },
    { gap: 2.8 },
    { path: 9, logs: { every: 3.4, speed: 3.6 }, coins: 3 },
    { ledges: 1, rise: 3.3, gap: 1, len: 3, high: true },
    { ledges: 2, rise: 1.1, gap: 1.1, coins: 2 },
    { turnback: { up: 3.8, checkpoint: true, coins: 1 } },

    // 4. The top: everything together, up to where the river froze.
    { gap: 2.8, rise: 0.3, coins: 3 },
    { ledges: 3, rise: 1.1, gap: 1.1, len: 2.8, slick: true, moss: [2], spray: { every: 3.2 }, coins: 3 },
    { path: 6, slick: true, logs: { every: 3.4, speed: 3.8 }, coins: 2 },
    { ledges: 1, rise: 3.2, gap: 1, len: 3, high: true, coins: 1 },
    { path: 4, coins: 2 },
    { finish: true },
  ],
};
