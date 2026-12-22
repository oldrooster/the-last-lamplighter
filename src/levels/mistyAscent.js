// The Misty Falls' game: The Misty Ascent. Seen from the side, like the Vine Swing: up the wet
// cliff beside the great waterfall, from the pool at its foot to the river at its lip. The pieces
// are the same as the Whispering Wood's (see whisperingWood.js), plus:
//
//   { ledges: 4, rise: 1.1, gap: 1 }  rock ledges up the cliff like a stair, each 1.1 m higher than
//                                     the last and 1 m apart. coins: one over each of the first few
//   ...moss: true                     mossy ledges: they crumble soon after she lands (moss: [1, 3]
//                                     for just the second and fourth)
//   ...slick: true                    wet rock: slippery, she slides on when she stops
//   ...spray: { every: 3.5 }          bursts of spray off the falls, every 3.5 s, push her back the
//                                     way she came. A hiss and a drift of droplets warn of each
//   { path: 8, slick: true }          a wet ledge of path (spray: works on paths too)
//   { path: 12, logs: { every: 3.4, speed: 3.6 } }  rocks tumbling down the ledge at her: jump them
//
// `side: true`: the course runs straight up and along the cliff. Keep rises at 1.3 m or less, and
// gaps at 1.6 m or less where it climbs. It gets harder in four stretches: the foot of the falls,
// the wet rock, the moss, and the lip.

export default {
  id: 'ascent',
  name: 'The Misty Ascent',
  blurb: 'An old way up the cliff, beside the great waterfall: ledges of wet rock, cushions of moss, and spray that comes off the falls in bursts. At the top, where the river pours over the lip, is the Falls’ highest lantern.',
  width: 4,
  side: true,
  parTime: 85,
  fallDrop: 6, // dropping this far below where she last stood is a fall, back to the last lantern
  pieces: [
    // 1. The foot of the falls: a stair of good rock, a gap or two.
    { start: 10 },
    { path: 6, coins: 2 },
    { ledges: 3, rise: 1, gap: 0.9, coins: 3 },
    { path: 6, coins: 2 },
    { gap: 2.2, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    { path: 4 },
    { ledges: 4, rise: 1.1, gap: 1, coins: 4 },
    { path: 5, coins: 2 },
    { path: 10, logs: { every: 3.6, speed: 3.2 }, coins: 3 },
    { path: 4 },

    // 2. The wet rock: slippery ledges, and the first spray.
    { checkpoint: true },
    { path: 4 },
    { ledges: 3, rise: 1, gap: 1, len: 2.8, slick: true, coins: 3 },
    { path: 8, slick: true, spray: { every: 3.6 }, coins: 3 },
    { gap: 2, coins: 2 },
    { path: 6 },
    { checkpoint: true },
    { path: 3 },
    { secret: { ledge: [3.6, 3.4] } },
    { path: 14, coins: 3 },
    { ledges: 4, rise: 1.1, gap: 1.1, len: 2.8, slick: true, spray: { every: 3.4 }, coins: 4 },
    { path: 6 },

    // 3. The moss: cushions of it crumble under her. Keep moving.
    { checkpoint: true },
    { path: 4, coins: 1 },
    { ledges: 4, rise: 0.9, gap: 1.1, moss: true, coins: 4 },
    { path: 6, coins: 2 },
    { path: 12, logs: { every: 3.2, speed: 3.6 }, coins: 3 },
    { ledges: 4, rise: 1.1, gap: 1.1, moss: [1, 3], coins: 4 },
    { path: 6 },

    // 4. The lip: everything together, up to the river pouring over the top.
    { checkpoint: true },
    { path: 4 },
    { ledges: 4, rise: 1.1, gap: 1.1, len: 2.8, slick: true, moss: [2], spray: { every: 3.2 }, coins: 4 },
    { path: 6, coins: 2 },
    { gap: 2.2, rise: 0.6, coins: 3 },
    { path: 10, logs: { every: 3, speed: 3.8 }, coins: 3 },
    { ledges: 5, rise: 1.2, gap: 1.2, moss: [1, 3], spray: { every: 3.4, phase: 1.5 }, coins: 5 },
    { path: 6, coins: 2 },
    { finish: true },
  ],
};
