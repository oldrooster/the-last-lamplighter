// Rope bridges for the Canopy Walk: the rules, no three.js (course.js builds and runs them,
// canopyBridges.js draws them).
//
// A bridge is a row of planks across a gorge, hung from ropes. It sags in the middle, sways from
// side to side (more in the middle than at the ends), and dips a little under Wren's feet. Its
// planks are solids that move, so she rides along with them.
//   - Rotten planks (darker, mossy) shake when she steps on them, then drop away: run over them
//     or jump the patch. They come back after a while, and after a fall.
//   - Gusts of fog blow across some bridges: leaves stream across first, as a warning, then the
//     wind pushes her sideways. Those bridges have lost the rope rail on the side the wind blows
//     her towards, so she must walk into it (or wait at the end).
//   - A snapped bridge stands tied up on end at the near side; at its foot an old axe is stuck in
//     the post. Walking up to it cuts the rope, and the bridge topples forwards across the gorge.

export const BRIDGE = {
  width: 1.8, // the planks' width
  plank: 0.46, // each plank's length along the bridge
  gapBetween: 0.06, // (she never falls between planks: only through a hole of rotten ones)
  thick: 0.12,
  rail: 0.95, // how high the rope rails are above the planks
  bob: 0.12, // how far a bridge dips under her feet
};
export const ROT = { shake: 0.4, fall: 1.2, back: 5 }; // seconds: shaking, falling, gone before coming back
export const GUST = { warn: 1.3, blow: 1.4, push: 1.9 }; // seconds of warning, seconds of wind, how fast it pushes her (m/s)
export const DRAW = { fall: 1.5 }; // seconds for a snapped bridge to topple across

/** How far along (0 to 1) each plank's middle is, for a bridge `len` metres long. */
export function plankSpots(len) {
  const n = Math.max(2, Math.round(len / (BRIDGE.plank + BRIDGE.gapBetween)));
  return Array.from({ length: n }, (_, i) => (i + 0.5) / n);
}

/** How a bridge sits at time t: its sideways sway and dip at k (0 to 1) along it. */
export function bridgeShape(b, k, t, feetK = null) {
  const belly = Math.sin(Math.PI * k);
  const sway = b.sway * belly * Math.sin(t * b.rate + b.phase);
  const dip = feetK === null ? 0 : BRIDGE.bob * belly * Math.exp(-(((k - feetK) * b.len) ** 2) / 6);
  return { x: sway, y: -b.sag * belly - dip };
}

/** A gust now: { warn: 0 to 1 while the leaves come, blow: 0 to 1 while the wind pushes }. */
export function gustAt(g, t) {
  const cycle = g.every + GUST.warn + GUST.blow, u = (t + g.phase) % cycle;
  if (u < g.every) return { warn: 0, blow: 0 };
  if (u < g.every + GUST.warn) return { warn: (u - g.every) / GUST.warn, blow: 0 };
  return { warn: 1, blow: Math.sin(((u - g.every - GUST.warn) / GUST.blow) * Math.PI) };
}

/** How far a snapped bridge has toppled: 0 standing up, 1 lying across. Falls faster and faster, with a little bounce. */
export function toppled(s) {
  if (s.cut === null) return 0;
  const u = Math.min(1, s.cut / DRAW.fall);
  return u < 1 ? u * u : 1;
}
