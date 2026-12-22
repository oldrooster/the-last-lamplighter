// The Lantern Fen, beyond the Meadow's gate: where things are, and how the water behaves.
// No three.js in here, so it can be unit tested. fen.js draws it.
//
// A drowned marsh: islands joined by boardwalks on stilts, black water between them.
// The water rises and falls (the tide). At low tide a line of old stepping stones shows,
// out to the ferryman's hut; at high tide they are under water.
// Deep water can't be waded: step into it and Wren is back on the last dry spot.

// Everything here is measured from the Fen's own middle (its village). In the world, the Fen
// lies straight north of the Meadow: its middle is at FEN_O, and a short causeway runs from the
// Meadow's gate to the Fen's broken south wall, over a strip of deep water. (fen.js draws it there; main.js converts.)
export const FEN_O = { x: 0, z: -97 };
export const SEAM_LOCAL = 45; // the front of the Fen's south wall: north of this is the Fen
export const SEAM = FEN_O.z + SEAM_LOCAL; // the same, in the world
/** The Fen's ground at a place in the world. */
export const fenGroundWorld = (x, z) => groundAt(x - FEN_O.x, z - FEN_O.z);

export const FEN_GATE = { x: 0, z: 44 }; // the way back to the Meadow, in the south
export const FEN_ARRIVE = { x: 0, z: 40, heading: Math.PI }; // where she comes in, facing north
export const BOTTOM = -2.4; // the bottom of the deep water

/** The tide: the water's height at time t (seconds). Low is -0.75, high is +0.15, every 40 s. */
export const TIDE = { mid: -0.3, swing: 0.45, period: 40 };
export const waterAt = (t) => TIDE.mid + TIDE.swing * Math.sin((t / TIDE.period) * Math.PI * 2);
export const DEEP = 0.95; // water deeper than this over her feet is too deep to wade

export const ISLANDS = {
  gate: { x: 0, z: 36, r: 9, h: 0.7 },
  village: { x: 0, z: 2, r: 12, h: 0.8 },
  tower: { x: -32, z: 2, r: 7, h: 0.7 },
  dock: { x: 31, z: -4, r: 6, h: 0.6 },
  wisp: { x: 0, z: -30, r: 7.5, h: 0.7 },
  hut: { x: 19, z: 21, r: 5, h: 0.6 },
  boathouse: { x: -21, z: 23, r: 6, h: 0.6 },
};
/** Little reedy hummocks, just for looks (and somewhere to wade). */
export const HUMMOCKS = [[-14, -14, 3], [14, -16, 2.5], [-12, 15, 2], [24, 9, 2.2], [-26, -12, 2.6], [36, 14, 2], [-38, 18, 2.4], [12, -34, 2.2], [-14, -34, 2]];

/** The games in the Fen: an archway on the far side of each island. */
export const FEN_GAMES = [
  { id: 'bell', name: 'The Sunken Bell Tower', x: -34.5, z: 2, ready: true },
  { id: 'ferry', name: 'The Ferry Race', x: 33.5, z: -4, ready: true },
  { id: 'wisp', name: 'The Wisp Chase', x: 0, z: -33.5, ready: true },
];

export const PLACES = {
  hut: { x: 20.5, z: 22.5, door: { x: 18.6, z: 20.8 } }, // the ferryman's hut, with Hazel's note
  boathouse: { x: -24, z: 21.5, door: { x: -21.6, z: 23.6 } },
  causeway: { x: 0, z: -40 }, // the fallen causeway north, towards the mountains
  towerTop: { x: -38, z: 2 },
};

const ground = (isl, x, z) => {
  const d = Math.hypot(x - isl.x, z - isl.z);
  if (d < isl.r) return isl.h - (d / isl.r) ** 4 * 0.45;
  return isl.h - 0.45 - (d - isl.r) * 0.9; // a muddy shore, sloping down into the water
};

/** Height of the ground (the bottom of the water, out in the fen). */
export function groundAt(x, z) {
  let y = BOTTOM;
  for (const k in ISLANDS) y = Math.max(y, ground(ISLANDS[k], x, z));
  for (const [hx, hz, r] of HUMMOCKS) y = Math.max(y, ground({ x: hx, z: hz, r, h: 0.05 }, x, z));
  return y;
}

// --- Boardwalks: planks on stilts, from island to island --------------------------
export const DECK = 0.8; // the boardwalks' top
export const WALK_W = 2.2;
const WALKS = [
  [[0, 28.5], [0, 12.6]], // the gate to the village
  [[-10.5, 2], [-26.6, 2]], // to the bell tower
  [[10.5, 1], [20.5, -2.2]], // to the ferry dock, with a bend
  [[20, -2], [26.9, -3.9]],
  [[0, -8.6], [0, -24.2]], // north, to the wisps' island
  [[-6.8, 32.6], [-17.4, 25.5]], // to Hazel's boathouse
];
/** Each boardwalk as a turned box: it runs from `a` towards `b` (a frame's -z). */
export const walks = WALKS.map(([a, b]) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  return { a, b, len, yaw: Math.atan2(-dx, -dz) };
});

// --- The stepping stones to the ferryman's hut, only above water at low tide ------------
export const STONE = { size: 1.7, top: -0.3 };
export const tideStones = Array.from({ length: 5 }, (_, i) => {
  const t = (i + 0.5) / 5;
  return { x: 8.2 + t * 7.6 + (i % 2 ? 0.4 : -0.4), z: 9.6 + t * 8.6 };
});
/** Whether the stones are above water now (with a little margin, so they go before they look gone). */
export const stonesUp = (water) => water < STONE.top - 0.12;

// --- The dark lantern posts, standing in the water beside the ways ----------------
export const POSTS = [
  [2.6, 24], [-2.6, 17], // by the gate boardwalk
  [-15, 4.6], [-22, -0.6], // to the tower
  [14, 3.2], [23, -0.8], // to the dock
  [2.6, -14], [-2.6, -20], // to the wisps
  [-9.6, 27.2], // to the boathouse
  [6.4, 12.4], [13.4, 15.2], // out along the stepping stones
  [-36, 7.8], [34.4, 1.2], [5.6, -34], [-19, 29], [23.4, 24.6], [5, 6], // on the islands
].map(([x, z]) => ({ x, z }));

// --- Flame coins ---------------------------------------------------------------
export const FEN_COINS = [
  [0, 25, 'deck'], [0, 20, 'deck'], [0, 16, 'deck'],
  [-15, 2, 'deck'], [-20, 2, 'deck'], [-31, -2, 'ground'],
  [15.5, -0.6, 'deck'], [24, -3.1, 'deck'], [30, -7.5, 'ground'],
  [0, -13, 'deck'], [0, -19, 'deck'], [3.5, -28, 'ground'],
  [-18.5, 25, 'ground'], [-3, 4.5, 'ground'],
  ...tideStones.filter((_, i) => i % 2 === 0).map((s) => [s.x, s.z, 'stone']),
  [17.2, 19.4, 'ground'], [21.8, 18.4, 'ground'],
].map(([x, z, on], i) => ({ id: `fen${i}`, x, z, y: (on === 'deck' ? DECK : on === 'stone' ? STONE.top : groundAt(x, z)) + 1, on }));

/** Everything solid: boardwalks, stones (while up), buildings, stilts, the causeway. */
export function fenSolids() {
  const solids = [];
  for (const w of walks) solids.push({ kind: 'box', min: [-WALK_W / 2, DECK - 0.4, -w.len], max: [WALK_W / 2, DECK, 0], o: w.a, yaw: w.yaw, look: 'walk' });
  for (const s of tideStones) solids.push({ kind: 'box', min: [s.x - STONE.size / 2, BOTTOM, s.z - STONE.size / 2], max: [s.x + STONE.size / 2, STONE.top, s.z + STONE.size / 2], look: 'tide' });
  const box = (x, z, w, d, h, yaw = 0) => solids.push({ kind: 'box', min: [-w / 2, -3, -d / 2], max: [w / 2, h, d / 2], o: [x, z], yaw });
  // (turned the same way as fen.js draws them: their doors face their door spots)
  const facing = (p) => Math.atan2(p.door.x - p.x, p.door.z - p.z);
  box(PLACES.hut.x, PLACES.hut.z, 3.6, 3.2, 5, facing(PLACES.hut));
  box(PLACES.boathouse.x, PLACES.boathouse.z, 6.4, 4.4, 6, facing(PLACES.boathouse));
  box(-38, 2, 5, 5, 30); // the bell tower
  for (const [x, z, a] of [[-6, 8, 0.3], [6.5, -5.5, -0.4], [-6.5, -6, 0.9]]) box(x, z, 4.2, 3.6, 4, a); // ruined cottages
  solids.push({ kind: 'cyl', x: ISLANDS.village.x, z: ISLANDS.village.z, r: 0.6, bottom: -3, top: 9 }); // the Fen's great lantern
  for (let i = 0; i < 7; i++) { // standing stones on the wisps' island
    const a = (i / 7) * Math.PI * 2 + 0.4;
    if (Math.abs(Math.sin(a)) > 0.92) continue; // (leaving the way in and the way out clear)
    solids.push({ kind: 'cyl', x: ISLANDS.wisp.x + Math.cos(a) * 5, z: ISLANDS.wisp.z + Math.sin(a) * 5, r: 0.55, bottom: -3, top: 3 });
  }
  // The causeway north: a few blocks, then nothing.
  for (const [z, top] of [[-38.5, 0.75], [-40.6, 0.65], [-42.7, 0.5]]) solids.push({ kind: 'box', min: [-1.4, BOTTOM, z - 0.9], max: [1.4, top, z + 0.9], look: 'causeway' });
  for (const p of POSTS) if (groundAt(p.x, p.z) > -0.6) solids.push({ kind: 'cyl', x: p.x, z: p.z, r: 0.22, bottom: -3, top: 6 });
  // The broken south wall, either side of its gateway (the way to the Meadow).
  for (const side of [-1, 1]) solids.push({ kind: 'box', min: [side < 0 ? -15 : 1.7, -3, SEAM_LOCAL], max: [side < 0 ? -1.7 : 15, 6, SEAM_LOCAL + 1] });
  return solids;
}

/** How far out (from the middle) she may go: the reeds and fog all round. A plain wall. */
export function keepInFen(p, v) {
  const r = Math.hypot(p.x, p.z), lim = p.z > 30 && Math.abs(p.x) < 4 ? 47 : 44;
  if (r <= lim) return false;
  const nx = p.x / r, nz = p.z / r;
  p.x = nx * lim;
  p.z = nz * lim;
  const out = v.x * nx + v.z * nz;
  if (out > 0) { v.x -= out * nx; v.z -= out * nz; }
  return true;
}
