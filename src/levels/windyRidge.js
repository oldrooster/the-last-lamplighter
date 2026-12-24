// The Mountains' third game: The Windy Ridge. Seen from behind: along the knife-edge crest between
// two peaks, the drop either side lost in cloud. Gusts of wind sweep across it (spray: a moan and a
// drift of snow first, then a gust that pushes her back), snowballs roll down it at her (logs:
// jump them), and the crest breaks into rocks to hop and slabs that crack and drop (fallers). The
// secret: little ledges up a crag off to one side. Narrower than the Goat Path, and windier.

export default {
  id: 'ridge',
  name: 'The Windy Ridge',
  blurb: 'Between two peaks runs a ridge as sharp as a roof, the cloud far below on either side. The wind up there never rests, and it is stronger than it looks. At the far end, on the second peak, the old lantern waits.',
  width: 3.4,
  parTime: 62,
  pieces: [
    { start: 8 },
    { path: 8, coins: 3 },
    // The first of the crest: the wind starts.
    { path: 12, spray: { every: 3.8 }, coins: 3 },
    { stones: 3, gap: 1.4, zig: 0.7, rise: 0.4, coins: 3 },
    { path: 8, left: 30, spray: { every: 3.6, phase: 2 }, coins: 2 },
    { gap: 2.2, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    // Snowballs.
    { path: 14, logs: { every: 3.6, speed: 4.2 }, coins: 4 },
    { fallers: 3, coins: 3 },
    { path: 10, right: 40, spray: { every: 3.4, phase: 1 }, coins: 3 },
    { path: 4 },
    { secret: { ledge: [2.8, 2.7, 2.8, 2.7], side: 1 } },
    { path: 6, coins: 2 },
    { checkpoint: true },
    // The saddle: down, then up the second peak.
    { gap: 2.3, rise: -0.6, coins: 3 },
    { stones: 4, gap: 1.6, zig: 1.0, rise: 0.6, size: 2, coins: 4 },
    { path: 12, logs: { every: 3.4, speed: 4.4 }, spray: { every: 4, phase: 2 }, coins: 3 },
    { fallers: 4, coins: 4 },
    { path: 6, right: 30, coins: 2 },
    { checkpoint: true },
    // The second peak: wind and snowballs together.
    { path: 14, spray: { every: 3.4 }, logs: { every: 3.8, speed: 4.2 }, coins: 4 },
    { path: 3 },
    { ledges: 3, rise: 0.9, gap: 0.8, coins: 3 },
    { path: 4 },
    { stones: 3, gap: 1.6, zig: 1.0, rise: 0.5, size: 2, coins: 3 },
    { path: 4 },
    { checkpoint: true },
    { gap: 2.4, rise: 0.5, coins: 3 },
    { fallers: 3, coins: 3 },
    { path: 8, left: 30, coins: 2 },
    { finish: true },
  ],
};
