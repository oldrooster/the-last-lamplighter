// The Echoing Canyon's first game: The Cliff Dwellings. Seen from behind, like the Whispering Wood:
// up the canyon's wall, from one old house of mud brick to the next, high over the canyon floor.
// The pieces are the Whispering Wood's and the Canopy Walk's (see whisperingWood.js, canopyWalk.js):
//
//   { path: 8 }                       a roof or a terrace of mud brick, in front of the houses
//   { ledges: 3, rise: 1.1, gap: 0.6 } ledges of rock up the wall, like a stair (moss: crumbling ones)
//   { bridge: 10, rotten: [[i, n]] }  rope bridges from one house to the next; rotten planks drop
//   { fallers: 3 }                    roofs of old beams that crack and fall soon after she lands
//   { path: 10, swings: 2 }           big clay pots swinging on ropes from beams across the way
//   { path: 14, logs: {...} }         boulders rolling down a ramp at her: jump them
//   { mover: 7 }                      a basket on ropes, carried across a gap and back
//   { secret: { ledge: [...], side } } little ledges, each higher (two jumps land on each), off to one side
//
// A little harder than the Hoodoo Hop: longer, and the hazards mixed together at the end.

export default {
  id: 'dwellings',
  name: 'The Cliff Dwellings',
  blurb: 'High in the canyon wall, little houses of mud brick, empty for a long time: roofs and terraces and ladders and rope bridges, one above another, all the way up to an old lantern on the very top. Nobody has walked there for years.',
  width: 3.6,
  parTime: 72,
  pieces: [
    { start: 8 },
    { path: 8, coins: 3 },
    // The lowest houses.
    { ledges: 3, rise: 1.0, gap: 0.6, coins: 3 },
    { path: 8, left: 35, coins: 3 },
    { bridge: 10, sag: 0.5, coins: 3 },
    { path: 6, coins: 2 },
    { checkpoint: true },
    { path: 10, swings: 2, coins: 3 },
    { path: 4 },
    { fallers: 3, coins: 3 },
    { path: 8, right: 40, coins: 2 },
    { ledges: 3, rise: 1.1, gap: 0.7, coins: 3 },
    { path: 4 },
    { checkpoint: true },
    // Higher up: the long bridges, and boulders rolling down the ramps.
    { path: 4 },
    { bridge: 12, sag: 0.6, sway: 0.2, rotten: [[4, 2]], coins: 4 },
    { path: 6, left: 30, coins: 2 },
    { secret: { ledge: [2.8, 2.7, 2.8, 2.7], side: -1 } }, // (up off the wall side, beside the ramp: four ledges, each two jumps)
    { path: 14, rise: 0.4, logs: { every: 3.5, speed: 4.3 }, coins: 4 },
    { mover: 7, coins: 3 },
    { path: 4 },
    { path: 10, swings: 3, coins: 3 },
    { checkpoint: true },
    { path: 4 },
    { ledges: 4, rise: 1.1, gap: 0.8, moss: [1, 3], coins: 4 },
    { path: 8, right: 45, coins: 2 },
    { bridge: 12, sag: 0.6, sway: 0.24, rotten: [[3, 2], [9, 2]], coins: 4 },
    { path: 4 },
    { checkpoint: true },
    // The top: everything at once.
    { path: 4 },
    { fallers: 4, coins: 4 },
    { path: 12, swings: 2, logs: { every: 4, speed: 4.4 }, coins: 3 },
    { gap: 2.3, rise: 0.5, coins: 3 },
    { path: 6, left: 40, coins: 2 },
    { mover: 7.5, period: 5, coins: 3 },
    { path: 4 },
    { checkpoint: true },
    { ledges: 4, rise: 1.15, gap: 0.8, moss: [2], coins: 4 },
    { path: 10, right: 35, coins: 3 },
    { finish: true },
  ],
};
