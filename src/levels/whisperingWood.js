// Game 1: The Whispering Wood.
//
// The path is built from these pieces, in order, running away from the camera.
// Change them, add more, and play to see how it feels. Lengths are metres.
//
//   { start: 10 }                       where Wren begins
//   { path: 12 }                        solid path. Add coins: 4 for a line of coins
//   { path: 14, left: 40 }              a path that bends 40 degrees to the left as it goes
//   { path: 14, right: 40 }             ...or to the right
//   { path: 6, rise: 1 }                the path steps up 1 m first (use a minus number to step down)
//   { path: 20, logs: { every: 3.6, speed: 4 } }   logs roll towards you (straight paths only)
//   { path: 20, swings: 2 }             lanterns swing across the path (straight paths only)
//   { gap: 2 }                          a gap to jump. coins: 3 makes an arc of coins over it
//   { stones: 4, gap: 1.2, zig: 0.7 }   stepping stones, zig-zagging left and right
//   { mover: 6 }                        a platform glides back and forth over a 6 m gap
//   { lift: 3, rise: 2.6 }              a platform rises and falls to a higher path
//   { fallers: 3 }                      platforms that crumble soon after you land
//   { checkpoint: true }                a lantern: fall after this and you come back here
//   { secret: { ledge: [...], side } }  the hidden ember: little ledges off to one side, each higher (two jumps each)
//   { finish: true }                    the great lantern at the end
//
// Wren can jump about 4 m across and 2.2 m up. Keep gaps under 3 and steps under 1.4.

export default {
  id: 'wood',
  name: 'The Whispering Wood',
  blurb: 'A winding path through the dark trees. Mind the gaps.',
  width: 5.4, // how wide the path is
  parTime: 90, // seconds, to earn the second ember
  pieces: [
    { start: 10 },
    { path: 10, coins: 4 },
    { path: 14, left: 40, coins: 4 },
    { gap: 2, coins: 3 },
    { path: 8 },
    { path: 14, right: 60, coins: 4 },
    { gap: 2.4, coins: 3 },
    { path: 6, coins: 2 },
    { path: 6, rise: 0.8, coins: 2 },
    { path: 8, rise: 1.1, coins: 2 },
    { checkpoint: true },
    { path: 12, left: 35, coins: 3 },
    { stones: 4, gap: 1.2, zig: 0.7, coins: 4 },
    { path: 6, coins: 2 },
    { path: 12, right: 45, coins: 3 },
    { checkpoint: true },
    { path: 4 },
    { mover: 6, coins: 2 },
    { path: 6 },
    { checkpoint: true },
    { path: 4 },
    { path: 20, logs: { every: 3.6, speed: 4 }, coins: 5 },
    { path: 4 },
    { secret: { ledge: [2.8, 2.7, 2.8, 2.7], side: 1 } }, // (four little ledges climbing up off to the side, each two jumps)
    { path: 14, left: 50, coins: 3 },
    { fallers: 3, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    { path: 12, right: 40, coins: 2 },
    { path: 18, swings: 2, coins: 4 },
    { gap: 2.2, rise: -1, coins: 3 },
    { path: 10, left: 35, coins: 3 },
    { checkpoint: true },
    { path: 4 },
    { lift: 3, rise: 2.6 },
    { path: 6, coins: 2 },
    { stones: 3, gap: 1.3, zig: 0.8, coins: 3 },
    { path: 14, right: 45, coins: 4 },
    { finish: true },
  ],
};
