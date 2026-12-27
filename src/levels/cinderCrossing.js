// The Volcano's second game: The Cinder Crossing. Seen from behind, like the Hoodoo Hop: across the
// crater floor on the tops of columns of black basalt standing up out of a lake of lava. The pieces
// are the Hoodoo Hop's (see hoodooHop.js), drawn in its `basalt` look:
//
//   { stones: ... }   basalt columns to hop
//   { fallers: 3 }    crusts of cooled lava over the columns: they crack and drop soon after she lands
//   { logs: {...} }   cinder bombs, rolling along a ridge at her: jump them
//   { spray: {...} }  blasts of hot ash along a ridge: a hiss and a drift of ash first, then a blast
//                     that pushes her back the way she came
//
// The last land: a little harder than the Windy Ridge, the longest crossing yet, and the columns
// near the end small and far apart.

export default {
  id: 'cinders',
  name: 'The Cinder Crossing',
  blurb: 'Inside the rim, the crater floor is a lake of lava, slow and bright. Columns of black rock stand up out of it, joined here and there by fins of cooled crust. Hot ash blows across in gusts, and cinders roll. On the far side, the last old lantern before the top.',
  width: 3.4,
  parTime: 72,
  pieces: [
    { start: 8 },
    { path: 8, coins: 3 },
    // The near shore: the first columns.
    { stones: 3, gap: 1.5, zig: 0.8, rise: 0.4, coins: 3 },
    { path: 8, left: 30, coins: 2 },
    { gap: 2.3, coins: 3 },
    { path: 8, spray: { every: 3.6 }, coins: 3 },
    { fallers: 3, coins: 3 },
    { path: 4 },
    { checkpoint: true },
    // Cinders.
    { path: 14, logs: { every: 3.4, speed: 4.4 }, coins: 4 },
    { stones: 4, gap: 1.6, zig: 1.0, rise: 0.5, size: 2, coins: 4 },
    { path: 10, right: 40, spray: { every: 3.4, phase: 1 }, coins: 3 },
    { path: 4 },
    { secret: { ledge: [2.8, 2.7, 2.8, 2.7], side: -1, out: 3.6 } },
    { path: 6, coins: 2 },
    { checkpoint: true },
    // The middle of the lake: down, and up again.
    { gap: 2.4, rise: -0.6, coins: 3 },
    { fallers: 4, coins: 4 },
    { path: 12, logs: { every: 3.2, speed: 4.6 }, spray: { every: 4, phase: 2 }, coins: 3 },
    { stones: 4, gap: 1.7, zig: 1.1, rise: 0.6, size: 2, coins: 4 },
    { path: 6, left: 35, coins: 2 },
    { checkpoint: true },
    // The far side: ash and cinders together, and the smallest columns.
    { path: 14, spray: { every: 3.3 }, logs: { every: 3.6, speed: 4.4 }, coins: 4 },
    { fallers: 3, coins: 3 },
    { path: 4 },
    { stones: 4, gap: 1.7, zig: 1.1, rise: 0.5, size: 2, coins: 4 },
    { path: 4 },
    { checkpoint: true },
    { gap: 2.5, rise: 0.5, coins: 3 },
    { fallers: 3, coins: 3 },
    { path: 8, right: 30, coins: 2 },
    { finish: true },
  ],
};
