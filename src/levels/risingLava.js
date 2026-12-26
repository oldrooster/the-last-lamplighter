// The Volcano's first game: The Rising Lava. Seen from the side, like the Goat Path: up the black
// flank of the volcano, zig-zagging back and forth along ledges of basalt, while far below the lava
// is rising, and keeps rising, until she reaches the old lantern on the rim. The pieces are the
// Misty Ascent's (see mistyAscent.js); and:
//
//   chase: { rise: true, ... }   the lava: it comes up the way behind her, `lead` metres back along
//                                it at each lantern, a little slower than she climbs, quicker near
//                                the top. It waits until she moves. If it reaches her feet, she's back
//                                at the last lantern she lit (and a heart lost), and so is the lava.
//   { ...moss: true }            (here, crusts of cinder: they crumble soon after she lands)
//   { path: 9, logs: {...} }     (here, cinder bombs, bouncing down the ledge at her: jump them)
//
// The last land, so the hardest climb of all, but not by much: no goats, but the lava never stops.

export default {
  id: 'lava',
  name: 'The Rising Lava',
  blurb: 'The way up the volcano is a zig-zag of black ledges, back and forth up its side. Cinders crunch underfoot, and some of the crust is thin. Far below, the lava has woken, and it is rising. At the top, on the rim, an old lantern looks down on it all.',
  width: 4,
  side: true,
  floor: 0.8,
  parTime: 65,
  chase: { rise: true, speed: 3.2, lead: 12, end: 4.2 },
  pieces: [
    // 1. The lower flank: good rock, the first steps.
    { start: 8 },
    { path: 4, coins: 2 },
    { ledges: 3, rise: 1, gap: 0.9, coins: 3 },
    { path: 3 },
    { turnback: { up: 3.4, checkpoint: true, coins: 1 } },
    { gap: 2.6, rise: 0.3, coins: 2 },
    { path: 6, coins: 2 },
    { ledges: 2, rise: 1.1, gap: 1, moss: [1], coins: 2 },
    { path: 4, coins: 2 },
    { turnback: { up: 3.6, coins: 1 } },

    // 2. The cinders: thin crusts, bombs bouncing down.
    { gap: 2.8, coins: 2 },
    { ledges: 3, rise: 1, gap: 1, moss: [1], coins: 3 },
    { path: 9, logs: { every: 3.8, speed: 3.4 }, coins: 3 },
    { turnback: { up: 3.6, checkpoint: true } },
    { secret: { past: 2.2, rise: 3.4, then: [2.8, 2.7, 2.8] } }, // (round the far side of the column, out of sight, and on up three more)
    { gap: 2.8 },
    { path: 6, coins: 2 },
    { ledges: 1, rise: 3.2, gap: 1, len: 3, high: true, coins: 1 },
    { path: 4, coins: 2 },
    { turnback: { up: 3.8, coins: 1 } },

    // 3. The steep part: crust all the way up a stair, and a high step.
    { gap: 2.8, coins: 2 },
    { ledges: 3, rise: 0.9, gap: 1.1, moss: true, coins: 3 },
    { path: 8, logs: { every: 3.5, speed: 3.6 }, coins: 3 },
    { turnback: { up: 3.8, checkpoint: true } },
    { gap: 2.8 },
    { ledges: 1, rise: 3.3, gap: 1, len: 3, high: true },
    { ledges: 2, rise: 1.1, gap: 1.1, moss: [1], coins: 2 },
    { turnback: { up: 3.8, checkpoint: true, coins: 1 } },

    // 4. Up to the rim.
    { gap: 2.8, rise: 0.3, coins: 3 },
    { path: 8, logs: { every: 3.4, speed: 3.8 }, coins: 3 },
    { ledges: 2, rise: 1.1, gap: 1.1, len: 2.8, moss: [1], coins: 2 },
    { turnback: { up: 3.8, coins: 1 } },
    { gap: 2.8, rise: 0.3 },
    { path: 6, coins: 2 },
    { finish: true },
  ],
};
