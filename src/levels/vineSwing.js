// The jungle's first game: The Vine Swing.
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
//   { path: 10, monkeys: 1 }        a fog-possessed monkey scampers across the path (straight paths only)
//                                   speed: how fast it scampers (2.3 m/s is the usual)
//   { thrower: { side: 4.5, ahead: 6 } }  a monkey up in a tree, 4.5 m to the side and 6 m ahead,
//                                   throwing balls of fog when she comes near (every: seconds
//                                   between throws, 2.7 is the usual)
//   { checkpoint: true, say: [html, seconds] }  ...and a message when she reaches it
//
// A vine carries her about 10 m at most, 15 m with two and 20 m with three. Keep monkeys on long
// straight paths, so there is room to get round them, and leave 6 m of deck before each vine.
//
// It gets harder the further she goes from the Meadow, in four stretches: the edge of the
// canopy (gentle), the deep canopy, the heart of the jungle, and the far canopy.

const say = (title, text) => [`<b>${title}</b>${text}`, 3.6];

export default {
  id: 'vines',
  name: 'The Vine Swing',
  blurb: 'High in the canopy, the old walkways are broken. Swing across on the vines, and keep clear of the monkeys: the fog has got into them. The further from the Meadow, the wilder it gets.',
  width: 4.6,
  parTime: 150,
  pieces: [
    // 1. The edge of the canopy: short gorges, one slow monkey.
    { start: 10 },
    { path: 8, coins: 3 },
    { vine: 7, coins: 3 },
    { path: 8, coins: 2 },
    { checkpoint: true },
    { path: 12, left: 40, coins: 3 },
    { vine: 8, coins: 3 },
    { path: 12, monkeys: 1, coins: 3 },
    { gap: 2.2, coins: 3 },
    { path: 8 },

    // 2. The deep canopy: a climb, a fog-thrower, two monkeys, two vines over one gorge.
    { checkpoint: true, say: say('The deep canopy', 'The walkways are older here, and the fog is thicker.') },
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

    // 3. The heart of the jungle: wider gorges, lower swings, quicker monkeys.
    { checkpoint: true, say: say('The heart of the jungle', 'Wider gorges, and the monkeys are quicker here. Keep your nerve!') },
    { thrower: { side: -4.8, ahead: 9, every: 2.3 } },
    { path: 12, left: 50, coins: 3 },
    { path: 12, monkeys: 1, speed: 2.8, coins: 3 },
    { vine: 9.5, amp: 0.85, coins: 3 },
    { path: 7, coins: 2 },
    { vine: 9, rise: 0.5, amp: 0.85, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    { stones: 4, gap: 1.5, zig: 0.9, coins: 4 },
    { path: 4 },
    { thrower: { side: 4.8, ahead: 6, every: 2.3 } },
    { path: 14, monkeys: 2, speed: 2.8, coins: 4 },
    { vines: 2, gap: 15, amp: 0.85, coins: 6 },
    { path: 8 },

    // 4. The far canopy: three vines over one gorge, two throwers at once, the fastest monkeys.
    { checkpoint: true, say: say('The far canopy', 'Far from the Meadow now, and the fog is everywhere. The great lantern is close!') },
    { path: 12, right: 45, coins: 3 },
    { vine: 10, amp: 0.8, coins: 3 },
    { path: 7 },
    { thrower: { side: -4.8, ahead: 5, every: 2 } },
    { thrower: { side: 4.8, ahead: 11, every: 2 } },
    { path: 16, monkeys: 2, speed: 3.1, coins: 4 },
    { checkpoint: true },
    { path: 8, coins: 2 },
    { vines: 3, gap: 20, amp: 0.85, coins: 9 },
    { path: 8 },
    { checkpoint: true },
    { path: 12, left: 50, coins: 3 },
    { path: 14, monkeys: 2, speed: 3.1, coins: 3 },
    { vine: 9.5, rise: 0.6, amp: 0.8, coins: 3 },
    { path: 6, coins: 2 },
    { finish: true },
  ],
};
