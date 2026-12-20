// Game 1: The Whispering Wood.
//
// The path is built from these pieces, in order, running away from the camera.
// Change them, add more, and play to see how it feels. Lengths are metres.
//
//   { start: 10 }                       where Wren begins
//   { path: 12 }                        solid path. Add coins: 4 for a line of coins
//   { path: 6, rise: 1 }                the path steps up 1 m first (use a minus number to step down)
//   { path: 20, logs: { every: 2.6, speed: 5 } }   logs roll towards you
//   { path: 20, swings: 3 }             lanterns swing across the path
//   { gap: 3 }                          a gap to jump. coins: 3 makes an arc of coins over it
//   { stones: 4, gap: 1.6, zig: 1.2 }   stepping stones, zig-zagging left and right
//   { mover: 7 }                        a platform glides back and forth over a 7 m gap
//   { lift: 3, rise: 2.8 }              a platform rises and falls to a higher path
//   { fallers: 4 }                      platforms that crumble soon after you land
//   { checkpoint: true }                a lantern: fall after this and you come back here
//   { secret: { side: 5, height: 4.2 } } the hidden ember, on a pillar beside the path
//   { finish: true }                    the great lantern at the end

export default {
  id: 'wood',
  name: 'The Whispering Wood',
  blurb: 'A winding path through the dark trees. Mind the gaps.',
  width: 4.6, // how wide the path is
  parTime: 80, // seconds, to earn the second ember
  pieces: [
    { start: 10 },
    { path: 12, coins: 4 },
    { gap: 2, coins: 3 },
    { path: 8 },
    { gap: 3, coins: 3 },
    { path: 6, coins: 2 },
    { path: 6, rise: 0.9, coins: 2 },
    { path: 8, rise: 1.3, coins: 2 },
    { checkpoint: true },
    { path: 8 },
    { stones: 4, gap: 1.5, zig: 0.9, coins: 4 },
    { path: 8, coins: 3 },
    { mover: 7, coins: 2 },
    { path: 6 },
    { checkpoint: true },
    { path: 6 },
    { path: 26, logs: { every: 2.8, speed: 5 }, coins: 6 },
    { path: 4 },
    { secret: { side: 5.2, height: 4.4 } },
    { path: 8, coins: 2 },
    { fallers: 4, coins: 4 },
    { path: 6 },
    { checkpoint: true },
    { path: 24, swings: 3, coins: 5 },
    { gap: 2.5, rise: -1, coins: 3 },
    { path: 6 },
    { lift: 3, rise: 2.8 },
    { path: 6, coins: 2 },
    { stones: 3, gap: 1.8, zig: 1.1, coins: 3 },
    { path: 10, coins: 4 },
    { finish: true },
  ],
};
