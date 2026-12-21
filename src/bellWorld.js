// Game 4: The Sunken Bell Tower. A puzzle climb inside a flooded tower.
// No three.js in here, so it can be unit tested.
//
// Three bells hang in the tower. Ringing one (walk into its rope) brings the water to that
// bell's mark, painted round the walls in the bell's colour: up, or back down again. Wren floats
// on the water, so as it rises she rises with it, and from the water she can climb out onto
// ledges just above it. Two barrels float on the water too: stand on one to jump higher.
//
// The climb (ledge tops in metres; the water starts at -1.5):
//   the doorway ledge (0)  ring the first bell -> water to 5 -> swim up to the west ledge (6)
//   the north ledge (6)    ring the second bell -> water to 11 -> swim to the east ledge (12.2),
//                          up the steps to the south ledge (14.5)
//   the south ledge        ring the third bell -> water to 17. The belfry floor (19.5) is too
//                          high to reach from the water: climb on a barrel first.
// Each ledge is only just out of reach from the water before it, so the bells must be rung in
// order (the tests check this). Ringing a lower bell lets the water back out, to go back for
// coins under it.

export const TOWER = { half: 7, wall: 1, floor: -3, top: 26 };
export const WATER = { start: -1.5, speed: 1.6 }; // metres a second, up or down
export const SWIM = 0.55; // how far down in the water she floats
export const BARREL = { r: 0.6, h: 1.2, float: 0.6 }; // a barrel's top floats this far above the water

/** The bells: where each rope hangs, the ledge under it, the water's mark for it, and where she comes back to after a fall. */
export const BELLS = [
  { level: 5, ledge: 0, x: 5.6, z: 5.6, hang: 11.4, colour: '#4fb3a8', name: 'the low bell', spot: [4, 5.6] },
  { level: 11, ledge: 6, x: -2, z: -5.8, hang: 18.6, colour: '#e0a33a', name: 'the middle bell', spot: [-3.6, -5.8] },
  { level: 17, ledge: 14.5, x: -1.4, z: 5.8, hang: 20.6, colour: '#d0607a', name: 'the high bell', spot: [0.3, 5.8] },
];
/** How close to a rope rings it, and how high up it she can be (up to the bell itself). */
export const ROPE = { reach: 1.05 };
export const ropeTop = (b) => b.hang - 0.7;

export const START = { x: 0, y: 0, z: 4.9, yaw: 0 }; // facing into the tower (north, -z)
export const LANTERN = { x: 0, y: 19.5, z: -4.8 };
export const SECRET = { x: 5.4, y: 24.2, z: -5.4 }; // on a stone post above the belfry: too high, for now
export const PAR_TIME = 120;
export const FALL_HURT = 6; // dropping further than this onto stone (not water) costs a heart

const box = (look, x0, x1, top, z0, z1, depth = 1) => ({ kind: 'box', look, min: [x0, top - depth, z0], max: [x1, top, z1] });
const E = TOWER.half + 0.3; // ledges run a little into the walls (so no faces meet exactly)

/** Ledges, steps and beams: everything she can stand on that doesn't move. */
export const LEDGES = [
  box('floor', -E, E, TOWER.floor, -E, E),
  box('ledge', -E, E, 0, 4, E, 3), // the doorway ledge, solid down to the floor
  box('ledge', -E, -4.5, 6, -4.5, 3), // west
  box('ledge', -E, 0, 6, -E, -4.5), // north
  box('ledge', 4.5, E, 12.2, -4, 4), // east
  box('step', 4.5, E, 13.0, 4, E), // steps up to the south ledge
  box('step', 2.5, 4.5, 13.8, 4.5, E),
  box('ledge', -3, 2.5, 14.5, 4.5, E), // south
  box('beam', -3, 3, 13.2, 2, 2.9, 0.4), // a fallen beam across the middle, coins on it
  box('belfry', -E, E, 19.5, -E, -2, 0.6), // the belfry floor, at the top
];
/** Stone posts standing up out of the flooded floor (and one on the belfry, for the secret). */
export const POSTS = [
  { kind: 'cyl', look: 'post', x: -2.5, z: 2, r: 0.75, bottom: TOWER.floor, top: -0.6 },
  { kind: 'cyl', look: 'post', x: 0, z: 0, r: 0.75, bottom: TOWER.floor, top: -0.6 },
  { kind: 'cyl', look: 'post', x: 2.5, z: 2, r: 0.75, bottom: TOWER.floor, top: -0.6 },
  { kind: 'cyl', look: 'post', x: SECRET.x, z: SECRET.z, r: 0.6, bottom: 19.5, top: SECRET.y - 1 },
];
/** Where the two barrels float, tied to the floor. */
export const BARRELS = [{ x: -1.5, z: 0.5 }, { x: 1.5, z: -0.6 }];

export const COINS = [
  // On the posts in the flooded floor, before the water rises.
  [-2.5, 0.4, 2], [0, 0.4, 0], [2.5, 0.4, 2],
  // The doorway ledge.
  [-4.5, 1, 5.5], [2.5, 1, 5.5],
  // The west and north ledges.
  [-5.75, 7, 0], [-5.75, 7, -3.5], [-4, 7, -5.75],
  // Floating, to swim through when the water is at the middle bell's mark.
  [2, 11.4, 1.5], [-3.5, 11.4, -1],
  // Along the fallen beam: from a barrel.
  [-1.5, 14.2, 2.45], [1.5, 14.2, 2.45],
  // The east ledge and the steps.
  [5.75, 13.2, -2], [5.75, 13.2, 1.5], [3.5, 14.8, 5.75],
  // Floating, under the belfry's edge, at the high bell's mark.
  [-4, 17.4, 0.5], [4, 17.4, -0.5],
].map(([x, y, z], i) => ({ id: i, x, y, z }));

/** The walls: four thick boxes from below the floor to the top. North and south fit between east and west. */
export const WALLS = (() => {
  const h = TOWER.half, w = TOWER.wall, y0 = TOWER.floor - 1, y1 = TOWER.top;
  return [
    { kind: 'box', look: 'wall', min: [-h - w, y0, -h - w], max: [-h, y1, h + w] },
    { kind: 'box', look: 'wall', min: [h, y0, -h - w], max: [h + w, y1, h + w] },
    { kind: 'box', look: 'wall', min: [-h, y0, -h - w], max: [h, y1, -h] },
    { kind: 'box', look: 'wall', min: [-h, y0, h], max: [h, y1, h + w] },
  ];
})();

/** The water, the barrels on it, and the bells: everything in the tower that changes. */
export class BellSim {
  constructor() {
    this.barrels = BARRELS.map((b) => ({ kind: 'cyl', look: 'barrel', x: b.x, z: b.z, r: BARREL.r, bottom: 0, top: 0, delta: [0, 0, 0] }));
    this.solids = [...WALLS, ...LEDGES, ...POSTS, ...this.barrels];
    // The water is a floor she floats on, anywhere in the tower.
    this.world = { solids: this.solids, groundAt: () => this.water - SWIM };
    this.reset(WATER.start);
  }

  /** The water straight to a level (at the start, or back at a bell after a fall). */
  reset(level) {
    this.water = this.target = level;
    this.ringing = -1;
    this.#float(true);
  }

  /** Ring bell i: the water starts towards its mark. Returns true if that changes anything. */
  ring(i) {
    const to = BELLS[i].level, moves = to !== this.target;
    this.target = to;
    return moves;
  }

  /** Which way the water is going: 1 up, -1 down, 0 still. */
  get moving() { return Math.sign(this.target - this.water); }

  update(dt) {
    const d = this.target - this.water, step = WATER.speed * dt;
    this.water = Math.abs(d) <= step ? this.target : this.water + Math.sign(d) * step;
    this.#float(false);
  }

  #float(jump) {
    for (const b of this.barrels) {
      const top = Math.max(TOWER.floor + BARREL.h, this.water + BARREL.float);
      b.delta = jump ? null : [0, top - b.top, 0];
      b.top = top;
      b.bottom = top - BARREL.h;
    }
  }

  /** The bell whose rope she is touching, or -1. */
  ropeAt(p) {
    return BELLS.findIndex((b) => Math.hypot(p.x - b.x, p.z - b.z) < ROPE.reach && p.y > b.ledge - 0.6 && p.y < ropeTop(b));
  }
}
