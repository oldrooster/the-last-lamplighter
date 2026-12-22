// The jungle's first game: The Vine Swing.
//
// High in the jungle canopy: plank decks on giant trees, and between them gorges too wide to
// jump, with vines hanging over them. The pieces are the same as the Whispering Wood's (see
// whisperingWood.js), plus:
//
//   { vine: 8 }                     an 8 m gorge with a vine over it. coins: 3 hang along its swing
//   { vines: 2, gap: 14 }           two vines over one gorge: let go of one, catch the next
//   { vine: 8, rise: 0.6 }          ...and the far side is 0.6 m higher
//   { path: 10, monkeys: 1 }        a fog-possessed monkey scampers across the path (straight paths only)
//   { thrower: { side: 4.5, ahead: 6 } }  a monkey up in a tree, 4.5 m to the side and 6 m ahead,
//                                   throwing balls of fog when she comes near
//
// A vine carries her about 10 m at most, and 14 m with two. Keep monkeys on long straight paths,
// so there is room to get round them.

export default {
  id: 'vines',
  name: 'The Vine Swing',
  blurb: 'High in the canopy, the old walkways are broken. Swing across on the vines, and keep clear of the monkeys: the fog has got into them.',
  width: 4.6,
  parTime: 70,
  pieces: [
    { start: 10 },
    { path: 8, coins: 3 },
    { vine: 7, coins: 3 },
    { path: 8, coins: 2 },
    { checkpoint: true },
    { path: 12, left: 40, coins: 3 },
    { vine: 8, coins: 3 },
    { path: 12, monkeys: 1, coins: 3 },
    { gap: 2.2, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    { path: 4 },
    { thrower: { side: 4.8, ahead: 7 } },
    { path: 14, right: 45, coins: 4 },
    { vine: 8.5, rise: 0.6, coins: 3 },
    { path: 6 },
    { stones: 3, gap: 1.3, zig: 0.7, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    { path: 4 },
    { secret: { side: -5.6, height: 4.4 } },
    { path: 14, monkeys: 2, coins: 4 },
    { vines: 2, gap: 14, coins: 6 },
    { path: 8 },
    { checkpoint: true },
    { thrower: { side: -4.8, ahead: 9 } },
    { path: 12, left: 50, coins: 3 },
    { path: 12, monkeys: 1, coins: 3 },
    { vine: 9.5, coins: 3 },
    { path: 6, coins: 2 },
    { finish: true },
  ],
};
