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
//   { turnback: { up: 3.6 } }         a switchback: a column of rock just past the end of a stretch,
//                                     its top 3.6 m up (the Boots' double jump). On top the climb
//                                     turns round and zig-zags back the other way, above
//   { ledges: 1, rise: 3.2, high: true }  a high step up: the double jump again
//
// `side: true`: seen from the side, zig-zagging up the cliff face. Each stretch is about 24 m, so
// they stack one above another; each starts with a gap (room to jump up the column under it).
// Keep ordinary rises at 1.3 m or less. It gets harder in four parts: the foot of the falls, the
// wet rock, the moss, and the lip. A fall onto the stretch below costs the climb back up, nothing
// more; only a fall right down into the mist costs a heart.

export default {
  id: 'ascent',
  name: 'The Misty Ascent',
  blurb: 'An old way up the cliff beside the great waterfall, zig-zagging back and forth across the rock face: ledges of wet rock, cushions of moss, columns of stone to spring up, and spray that comes off the falls in bursts. At the top, where the river pours over the lip, is the Falls’ highest lantern.',
  width: 4,
  side: true,
  floor: 0.8, // (thin rock, so each stretch leaves room under it for the one below)
  parTime: 95,
  pieces: [
    // 1. The foot of the falls: a stair of good rock, and the first columns.
    { start: 8 },
    { path: 4, coins: 2 },
    { ledges: 3, rise: 1, gap: 0.9, coins: 3 },
    { path: 2 },
    { turnback: { up: 3.4, checkpoint: true, coins: 1 } },
    { gap: 2.8, rise: 0.3, coins: 2 },
    { path: 5, coins: 2 },
    { ledges: 2, rise: 1.1, gap: 1 },
    { path: 9, logs: { every: 3.6, speed: 3.2 }, coins: 3 },
    { turnback: { up: 3.6, coins: 1 } },

    // 2. The wet rock: slippery ledges, the first spray, a high step.
    { gap: 2.8, coins: 2 },
    { path: 4 },
    { ledges: 3, rise: 1, gap: 1, len: 2.8, slick: true, coins: 3 },
    { path: 5, slick: true, spray: { every: 3.6 }, coins: 2 },
    { turnback: { up: 3.6, slick: true, checkpoint: true } },
    { secret: { past: 2.2, rise: 3.4, then: [2.8, 2.7, 2.8] } }, // (round the far side of the column, behind a thread of water, and on up three more)
    { gap: 2.8 },
    { path: 5, slick: true, spray: { every: 3.4 }, coins: 3 },
    { ledges: 1, rise: 3.2, gap: 1, len: 3, high: true, coins: 1 },
    { path: 4, coins: 2 },
    { ledges: 2, rise: 1.1, gap: 1.1, coins: 2 },
    { turnback: { up: 3.8, coins: 1 } },

    // 3. The moss: cushions of it crumble under her. Keep moving.
    { gap: 2.8, coins: 2 },
    { ledges: 4, rise: 0.9, gap: 1.1, moss: true, coins: 4 },
    { path: 7, coins: 2 },
    { turnback: { up: 3.8, checkpoint: true } },
    { gap: 2.8 },
    { path: 9, logs: { every: 3.2, speed: 3.6 }, coins: 3 },
    { ledges: 1, rise: 3.3, gap: 1, len: 3, high: true },
    { ledges: 2, rise: 1.1, gap: 1.1, moss: [1], coins: 2 },
    { turnback: { up: 3.8, checkpoint: true, coins: 1 } },

    // 4. The lip: everything together, up to the river pouring over the top.
    { gap: 2.8, rise: 0.3, coins: 3 },
    { ledges: 3, rise: 1.1, gap: 1.1, len: 2.8, slick: true, moss: [2], spray: { every: 3.2 }, coins: 3 },
    { ledges: 1, rise: 3.2, gap: 1, len: 3, high: true, coins: 1 },
    { path: 4, coins: 2 },
    { finish: true },
  ],
};
