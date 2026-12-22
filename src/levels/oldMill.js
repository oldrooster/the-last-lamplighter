// Game 3: The Old Mill, a climb up through the mill's machinery.
//
// Built from the same pieces as the Whispering Wood (see whisperingWood.js), plus:
//
//   { gears: 3, gap: 0.9, zig: 0.6 }    flat turning gears to hop across. They carry her round.
//   { wheel: 6, rise: 4.4 }             an upright wheel of buckets: ride one up 4.4 m
//   { sweep: 10, arms: 1, speed: 1.1 }  a turning millstone; jump its arm as it sweeps round
//   { lever: true }                     the lever by the door: pull it and the mill wakes up
//
// The climb winds inwards and upwards, a left turn at each corner, so every floor is further
// in than the one below. Each side is measured to fit: the outer square is 34 m, each lap is
// 6.4 m further in, and a corner ({ path: 4.5, left: 90 }) takes 2.9 m off the sides either
// side of it. Gears advance (gap + 2.9) each plus one more gap; stepping stones (gap + 2.2).
// The tests check that no floor runs over another with too little headroom.

export default {
  id: 'mill',
  name: 'The Old Mill',
  blurb: 'The wheel stopped when the fog came. Start it again, and climb to the lantern at the top.',
  width: 4.4,
  fallDrop: 4, // dropping further than this, from one floor onto another, counts as a fall
  killY: -1.6, // the mill race and the flooded floor of the mill: fall in and it's back to the last lantern
  floor: 0.6, // the walkways are thin planks, so floors can run above one another
  parTime: 110, // seconds, to earn the second ember
  pieces: [
    // Outside, by the mill race: across the still paddles of the wheel to the lever.
    { start: 8 },
    { stones: 3, gap: 1.1, zig: 0.6, coins: 3 },
    { path: 1 },
    { lever: true },
    { path: 6 }, // through the door

    // The first floor. East wall.
    { checkpoint: true },
    { path: 3, coins: 2 },
    { gears: 3, gap: 0.9, zig: 0.5, coins: 3 },
    { path: 4 },
    { lift: 3, rise: 2.4 },
    { path: 5.8, coins: 3 },
    { path: 3 },
    { path: 4.5, left: 90 },
    // North wall.
    { path: 3 },
    { sweep: 9, coins: 3 },
    { path: 3 },
    { gap: 2, rise: 0.8, coins: 3 },
    { path: 3 },
    { stones: 2, gap: 1.1, coins: 2 },
    { path: 0.6 },
    { path: 4.5, left: 90 },
    // West wall.
    { checkpoint: true },
    { path: 3, coins: 2 },
    { wheel: 6, rise: 4.4, coins: 3 },
    { path: 3 },
    { gears: 3, gap: 1, zig: 0.5, coins: 3 },
    { path: 3.6 },
    { path: 4.5, left: 90 },
    // South wall.
    { path: 3 },
    { sweep: 8, arms: 2, speed: 0.9, coins: 3 },
    { path: 3, rise: 1 },
    { lift: 3, rise: 2.6 },
    { path: 4.9, coins: 2 },
    { path: 4.5, left: 90 },

    // The second floor, further in. East.
    { checkpoint: true },
    { path: 3 },
    { gears: 4, gap: 0.9, zig: 0.6, coins: 4 },
    { path: 2.8 },
    { path: 4.5, left: 90 },
    // North.
    { path: 3, rise: 1 },
    { wheel: 6, rise: 4.4, coins: 3 },
    { path: 3 },
    { path: 3.5, rise: 1, coins: 2 },
    { path: 4.5, left: 90 },
    // West.
    { checkpoint: true },
    { path: 2 },
    { sweep: 8, speed: 1.3, coins: 3 },
    { path: 5.5 },
    { path: 4.5, left: 90 },
    // South.
    { path: 3 },
    { lift: 3, rise: 3.6 }, // (high enough that the top floor clears everything below it)
    { path: 3.1, coins: 2 },
    { path: 4.5, left: 90 },

    // The top floor. East: the last gears, faster.
    { checkpoint: true },
    { gears: 2, gap: 1, speed: 1.1, coins: 2 },
    { path: 0.3 },
    { path: 4.5, left: 90 },
    { path: 2, rise: 1.2 },
    { secret: { side: -4.5, height: 4.2 } },
    { finish: true },
  ],
};
