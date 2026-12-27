// The Mountains' second game: The Rockslide. Seen from the side, like the Vine Swing: down a steep
// pass between the peaks, ledge by ledge, with a rockslide thundering down the mountain after her.
// Left and right run her along the way; it's all downhill, drops and gaps and loose rock, and the
// slide never stops. If it catches her, it's the whole run again from the top. And rocks break
// off above and drop straight down onto the way ahead: watch for their shadows (a heart, if one lands
// on her). The pieces are the Whispering Wood's (see whisperingWood.js); a negative rise is a drop. Plus:
//
//   chase: { speed, lead, end, surge, close }   the slide: how fast it comes (m/s; she runs at 6.5),
//                                 how far behind each lantern it starts, how fast by the bottom, and
//                                 how hard it rushes up whenever it's more than `close` m behind her
//   drops: { every, ahead, warn }  the falling rocks (see Drops in course.js)
//
// Stopping is what it punishes: run, and it falls behind; dither at a gap, and it's on her. The
// secret is up four ledges hung over the way: worth the time, if she's quick about it.

export default {
  id: 'rockslide',
  name: 'The Rockslide',
  blurb: 'A steep pass runs down between the peaks, all broken ledges and loose rock. High above, the mountainside is groaning. When it lets go, there will be only one way to go: down, fast. An old lantern stands at the bottom of the pass.',
  width: 4.2,
  side: true,
  parTime: 52,
  chase: { speed: 4.8, lead: 10, end: 5.2, surge: 0.4, close: 11 },
  drops: { every: 2.4, ahead: [5, 12], warn: 1.3 },
  pieces: [
    // 1. The top of the pass: steps down, and the first gaps.
    { start: 10 },
    { path: 6, coins: 3 },
    { path: 6, rise: -1.2, coins: 2 },
    { gap: 2.2, rise: -0.8, coins: 3 },
    { path: 6, coins: 2 },
    { path: 5, rise: -1.4, coins: 2 },
    { stones: 3, gap: 1.4, rise: -0.4, coins: 3 },
    { path: 6, coins: 2 },
    { checkpoint: true },

    // 2. Loose rock: ledges that slide away under her, longer gaps.
    { path: 5, rise: -1.2, coins: 2 },
    { fallers: 3, coins: 3 },
    { path: 4 },
    { gap: 2.6, rise: -1, coins: 3 },
    { path: 6, rise: -1.3, coins: 2 },
    { ledges: 3, rise: -1.1, gap: 1, coins: 3 },
    { path: 4 },
    { secret: { ledge: [3.1, 2.7, 2.8, 2.7] } }, // (up over the way: worth the time, if she's quick)
    { path: 20, coins: 4 },
    { checkpoint: true },

    // 3. The narrows: stones to hop, a gap and a drop together.
    { path: 4, rise: -1.2, coins: 2 },
    { stones: 4, gap: 1.6, rise: -0.5, coins: 4 },
    { path: 4 },
    { gap: 2.6, rise: -1.2, coins: 3 },
    { fallers: 3, coins: 3 },
    { path: 6, rise: -1.4, coins: 2 },
    { checkpoint: true },

    // 4. The bottom of the pass: everything at once, and the slide quickening.
    { path: 4, coins: 2 },
    { gap: 2.4, rise: -1, coins: 3 },
    { ledges: 3, rise: -1.2, gap: 1.1, coins: 3 },
    { fallers: 2, coins: 2 },
    { path: 5, rise: -1.2, coins: 2 },
    { stones: 3, gap: 1.7, rise: -0.4, coins: 3 },
    { path: 8, coins: 3 },
    { finish: true },
  ],
};
