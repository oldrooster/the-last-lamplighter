// The jungle's first game: The Vine Swing. Seen from the side, like a platform game: left and
// right run Wren along the walkways, and that is all, so catching the vines is easy to judge.
//
// High in the jungle canopy: plank decks on giant trees, and between them gorges too wide to
// jump, with vines hanging over them. The pieces are the same as the Whispering Wood's (see
// whisperingWood.js), plus:
//
//   { vine: 8 }                     an 8 m gorge with a vine over it. coins: 3 hang along its swing
//   { vines: 2, gap: 14 }           two vines over one gorge: let go of one, catch the next
//   { vine: 8, rise: 0.6 }          ...and the far side is 0.6 m higher
//   { vine: 9, amp: 0.85 }          ...and the vine swings less high, so the timing is tighter
//                                   (0.95 is the usual; the tests keep every vine fair)
//   { path: 10, monkeys: 1 }        a fog-possessed monkey scampers back and forth along the deck:
//                                   jump over it. speed: how fast (2.3 m/s is the usual)
//   { thrower: { side: -4.5, ahead: 6 } }  a monkey up in a tree on the far side, 6 m ahead,
//                                   throwing balls of fog when she comes near (every: seconds
//                                   between throws, 2.7 is the usual). Keep them on the far side
//                                   (side < 0), where the camera can see them.
//   { secret: { ledge: [3.6, 3.5] } } the secret ember, up a stair of little platforms hung over the
//                                   path: the first 3.6 m up, the next 3.5 m higher, and so on
//                                   just ahead: one jump goes under it, two reach it
//
// `side: true` makes it a side-on game: the course must be straight (no left or right).
//
// A vine carries her about 10 m at most, 14 m with two and 18 m with three. Leave 6 m of deck
// before each vine. It builds up gently as it goes, in four stretches: the edge of the canopy,
// the deep canopy, the heart of the jungle, and the far canopy.

export default {
  id: 'vines',
  name: 'The Vine Swing',
  blurb: 'High in the canopy, the old walkways are broken. Swing across on the vines, and keep clear of the monkeys: the fog has got into them.',
  width: 4.6,
  side: true,
  parTime: 150,
  pieces: [
    // 1. The edge of the canopy: short gorges, one slow monkey.
    { start: 10 },
    { path: 8, coins: 3 },
    { vine: 7, coins: 3 },
    { path: 8, coins: 2 },
    { checkpoint: true },
    { path: 10, coins: 3 },
    { vine: 8, coins: 3 },
    { path: 12, monkeys: 1, coins: 3 },
    { gap: 2.2, coins: 3 },
    { path: 8 },

    // 2. The deep canopy: a climb, a fog-thrower, two monkeys, two vines over one gorge.
    { checkpoint: true },
    { path: 4 },
    { thrower: { side: -4.8, ahead: 7 } },
    { path: 14, coins: 4 },
    { vine: 8.5, rise: 0.6, coins: 3 },
    { path: 6 },
    { stones: 3, gap: 1.3, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    { path: 3 },
    { secret: { ledge: [2.8, 2.7, 2.8, 2.7] } },
    { path: 8 },
    { path: 14, monkeys: 2, coins: 4 },
    { vines: 2, gap: 14, coins: 6 },
    { path: 8 },

    // 3. The heart of the jungle: a little wider, swings a little lower, monkeys a little quicker.
    { checkpoint: true },
    { thrower: { side: -4.8, ahead: 9, every: 2.6 } },
    { path: 12, coins: 3 },
    { path: 12, monkeys: 1, speed: 2.5, coins: 3 },
    { vine: 9, amp: 0.9, coins: 3 },
    { path: 8, coins: 2 },
    { vine: 8.5, rise: 0.4, amp: 0.9, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    { path: 3 },
    { stones: 4, gap: 1.3, coins: 4 },
    { path: 6 },
    { thrower: { side: -4.8, ahead: 6, every: 2.6 } },
    { path: 14, monkeys: 1, speed: 2.5, coins: 4 },
    { vines: 2, gap: 14, amp: 0.9, coins: 6 },
    { path: 8 },

    // 4. The far canopy: one more long vine, then three vines over one gorge, and home.
    { checkpoint: true },
    { path: 12, coins: 3 },
    { vine: 9, amp: 0.9, coins: 3 },
    { path: 7 },
    { thrower: { side: -4.8, ahead: 8, every: 2.6 } },
    { path: 16, monkeys: 2, speed: 2.5, coins: 4 },
    { checkpoint: true },
    { path: 8, coins: 2 },
    { vines: 3, gap: 18, coins: 9 },
    { path: 8 },
    { checkpoint: true },
    { path: 12, coins: 3 },
    { path: 14, monkeys: 1, speed: 2.5, coins: 3 },
    { vine: 8.5, rise: 0.4, amp: 0.9, coins: 3 },
    { path: 6, coins: 2 },
    { finish: true },
  ],
};
