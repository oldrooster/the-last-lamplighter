// The Badlands' second game: The Hoodoo Hop. Seen from behind, like the Whispering Wood: across
// the tops of the hoodoos, the tall red pillars of rock east of the mesa, high over the dry wash.
// The pieces are the Whispering Wood's (see whisperingWood.js), plus:
//
//   { stones: 4, gap: 1.4, zig: 1, rise: 0.6 }  hoodoo tops to hop, zig-zagging, each 0.6 m higher
//                                     than the last (rise: -0.6 steps down). size: 2 for smaller tops
//   { fallers: 3 }                    crumbling caps: they shake and drop soon after she lands
//   { path: 16, logs: { every: 3.2, speed: 4.4 } }  tumbleweeds rolling along a ridge at her: jump them
//   { path: 10, spray: { every: 3.4 } }  gusts of dusty wind along a ridge: a moan and a drift of dust
//                                     first, then a gust that pushes her back the way she came
//   { secret: { ledge: [3.2, 2.6] } } little hoodoo tops above the way ahead, each higher than the
//                                     last: one jump goes under, two (the Boots) land on them
//
// The paths are the flat tops of rock fins joining the hoodoos. It gets harder in three parts: the
// low hoodoos by the wash, the gusty fins, and the tall spires near the end. Keep gaps under 2.6
// and ordinary rises under 1.2.

export default {
  id: 'hoodoos',
  name: 'The Hoodoo Hop',
  blurb: 'A forest of red rock pillars east of the mesa, their tops worn flat, some of them crumbling. Dry wind moans between them, and tumbleweeds roll along the fins of rock that join them. Somewhere at the far end, on the tallest, is the badlands’ old lantern.',
  width: 3.6,
  parTime: 85,
  pieces: [
    { start: 8 },
    { path: 8, coins: 3 },
    // The low hoodoos, by the wash.
    { stones: 3, gap: 1.4, zig: 0.6, rise: 0.5, coins: 3 },
    { path: 8, left: 30, coins: 3 },
    { gap: 2.2, coins: 3 },
    { path: 6 },
    { stones: 4, gap: 1.5, zig: 0.9, coins: 4 },
    { path: 6, coins: 2 },
    { checkpoint: true },
    { path: 8, right: 45, coins: 2 },
    { path: 12, logs: { every: 3.6, speed: 4 }, coins: 3 },
    { path: 3 },
    { path: 16, logs: { every: 3.4, speed: 4.2 }, coins: 4 },
    { fallers: 3, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    // The gusty fins.
    { path: 4 },
    { path: 12, spray: { every: 3.6 }, coins: 3 },
    { gap: 2.3, rise: 0.6, coins: 3 },
    { path: 10, left: 40, coins: 3 },
    { stones: 4, gap: 1.6, zig: 1.0, rise: 0.6, size: 2, coins: 4 },
    { path: 4 },
    { secret: { ledge: [2.8, 2.7, 2.8, 2.7], side: 1 } },
    { path: 14, spray: { every: 3.2, phase: 1 }, coins: 4 },
    { checkpoint: true },
    { path: 4 },
    { fallers: 4, coins: 4 },
    { path: 8, right: 35, coins: 2 },
    { path: 14, logs: { every: 3.2, speed: 4.4 }, spray: { every: 4, phase: 2 }, coins: 3 },
    { checkpoint: true },
    // The tall spires.
    { path: 4 },
    { stones: 4, gap: 1.6, zig: 1.1, rise: 0.8, size: 2, coins: 4 },
    { path: 8, left: 35, coins: 2 },
    { gap: 2.4, rise: -0.6, coins: 3 },
    { fallers: 3, coins: 3 },
    { path: 4 },
    { checkpoint: true },
    { stones: 4, gap: 1.7, zig: 1.1, rise: 0.7, size: 2, coins: 4 },
    { path: 10, right: 40, coins: 3 },
    { finish: true },
  ],
};
