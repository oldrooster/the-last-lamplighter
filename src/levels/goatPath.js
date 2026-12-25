// The Mountains' first game: The Goat Path. Seen from behind, like the Cliff Dwellings: up the side
// of a mountain by the narrow ways the wild goats use, ledge by ledge, over slabs of loose scree and
// across gaps, with stones bouncing down the slope at her. The pieces are the Cliff Dwellings' and
// the Hoodoo Hop's (see cliffDwellings.js, hoodooHop.js): ledges up the rock like a stair, flat
// rocks to hop (stones), slabs of scree that slide away soon after she lands (fallers), stones
// rolling down a ledge at her (logs: jump them), and a secret of little ledges up a crag off to one side.
//
// A little harder than the Gloomwood's games: longer climbs, and the hazards together near the top.

export default {
  id: 'goat',
  name: 'The Goat Path',
  blurb: 'Up the mountainside, a path so narrow only the wild goats use it: ledges of grey rock, slabs of loose scree, gaps where the path has fallen away. Somewhere near the snow line, an old lantern stands where the shepherds used to rest.',
  width: 3.4,
  parTime: 66,
  pieces: [
    { start: 8 },
    { path: 6, coins: 3 },
    // The lower slopes: good rock, a stair, the first gaps.
    { ledges: 3, rise: 1.0, gap: 0.6, coins: 3 },
    { path: 8, left: 35, coins: 3 },
    { gap: 2.2, rise: 0.4, coins: 3 },
    { stones: 3, gap: 1.4, zig: 0.8, rise: 0.5, coins: 3 },
    { path: 6, coins: 2 },
    { checkpoint: true },
    // The scree.
    { path: 6, right: 40, coins: 2 },
    { fallers: 3, coins: 3 },
    { path: 12, logs: { every: 3.6, speed: 4.2 }, coins: 3 },
    { ledges: 3, rise: 1.1, gap: 0.7, coins: 3 },
    { path: 4 },
    { path: 6, left: 30, coins: 2 },
    { secret: { ledge: [3.1, 2.7, 2.8, 2.7], side: -1, out: 4.4 } }, // (up off to the left, past the bend, well clear of the way on)
    { checkpoint: true },
    // The crags: stones to hop, a long gap, scree again.
    { stones: 4, gap: 1.6, zig: 1.0, rise: 0.6, size: 2, coins: 4 },
    { path: 6, coins: 2 },
    { gap: 2.4, rise: 0.5, coins: 3 },
    { fallers: 4, coins: 4 },
    { path: 8, right: 35, coins: 2 },
    { checkpoint: true },
    // The snow line: everything at once.
    { path: 14, logs: { every: 3.2, speed: 4.6 }, coins: 4 },
    { ledges: 4, rise: 1.0, gap: 0.8, coins: 4 },
    { stones: 3, gap: 1.7, zig: 1.1, rise: 0.7, size: 2, coins: 3 },
    { path: 3 },
    { fallers: 3, coins: 3 },
    { path: 8, left: 40, coins: 2 },
    { checkpoint: true },
    // The last of it, up to the shepherds' lantern.
    { ledges: 3, rise: 1.1, gap: 0.8, coins: 3 },
    { gap: 2.4, rise: 0.4, coins: 3 },
    { path: 12, logs: { every: 3.4, speed: 4.6 }, coins: 3 },
    { stones: 3, gap: 1.6, zig: 1.0, rise: 0.6, coins: 3 },
    { path: 6, coins: 2 },
    { finish: true },
  ],
};
