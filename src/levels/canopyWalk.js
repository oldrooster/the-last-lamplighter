// The jungle's second game: The Canopy Walk. Old rope bridges strung between the treetops: they
// sag and sway, some planks are rotten, gusts of fog blow across, and some bridges have snapped.
// The pieces are the same as the Whispering Wood's (see whisperingWood.js), plus (see bridges.js):
//
//   { bridge: 12 }                  a rope bridge 12 m long. sag: how far its middle hangs down
//                                   (0.5 m usual), sway: how far it swings side to side (0.15 m),
//                                   rise: how much higher the far end is, coins: hung over it
//   ...rotten: [[8, 3]]             planks 8, 9 and 10 are rotten: they drop away soon after she
//                                   steps on them (planks are about half a metre each)
//   ...gust: { every: 3.5, from: 1 } gusts of fog across it, from the right (1) or left (-1),
//                                   every 3.5 s, with leaves streaming across first as a warning
//   { snapped: 8 }                  an 8 m gorge whose bridge stands tied up on end at the near
//                                   side: walk up to the axe in the post, and it topples across
//
// Bridges sit between decks: leave 4 m or more of deck either side.

export default {
  id: 'canopy',
  name: 'The Canopy Walk',
  blurb: 'Old rope bridges, strung between the treetops long ago. They sag, they sway, and some of the planks are rotten. Watch your step!',
  width: 4.6,
  parTime: 80,
  pieces: [
    // 1. Gentle: a short bridge, then one with a little sway and a rotten patch.
    { start: 10 },
    { path: 6, coins: 2 },
    { bridge: 10, sag: 0.4, sway: 0.1, coins: 4 },
    { path: 8, coins: 2 },
    { checkpoint: true },
    { path: 8, left: 40, coins: 3 },
    { bridge: 12, sag: 0.6, sway: 0.2, rotten: [[11, 3]], coins: 4 },
    { path: 6 },

    // 2. The first snapped bridge, and the first gust.
    { checkpoint: true },
    { path: 6, coins: 2 },
    { snapped: 8, coins: 3 },
    { path: 8, right: 45, coins: 3 },
    { bridge: 12, sag: 0.5, sway: 0.15, gust: { every: 3.5, from: 1 }, coins: 4 },
    { path: 6 },
    { checkpoint: true },
    { path: 4 },
    { secret: { ledge: [2.8, 2.7, 2.8, 2.7], side: 1 } },
    { path: 8, coins: 2 },
    { bridge: 14, sag: 0.7, sway: 0.25, rise: 0.8, rotten: [[6, 3], [18, 3]], coins: 5 },
    { path: 6 },

    // 3. Higher up: more sway, gusts and rotten planks together, a thrower in the trees.
    { checkpoint: true },
    { path: 8, left: 45, coins: 3 },
    { thrower: { side: -4.8, ahead: 8 } },
    { bridge: 14, sag: 0.6, sway: 0.3, gust: { every: 3.2, from: -1 }, rotten: [[13, 3]], coins: 5 },
    { path: 6 },
    { snapped: 9, coins: 3 },
    { path: 6 },
    { checkpoint: true },
    { path: 8, right: 40, coins: 3 },
    { bridge: 16, sag: 0.8, sway: 0.3, rise: 0.6, rotten: [[8, 3], [20, 4]], coins: 6 },
    { path: 8, coins: 2 },
    { bridge: 12, sag: 0.5, sway: 0.25, gust: { every: 3, from: 1 }, coins: 4 },
    { path: 6, coins: 2 },
    { finish: true },
  ],
};
