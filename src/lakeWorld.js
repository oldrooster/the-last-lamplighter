// The Snowfields' second game: The Frozen Lake. Seen from above and behind. A lake frozen hard, in
// five ponds one after another, rocks of ice standing up out of it. On snow, Wren walks; step out
// onto the ice and she slides, and can't stop or turn until something stops her: a rock, the bank,
// a bank of snow. Open water, where the ice has broken, is a cold splash and a heart lost, and back
// to the last snowy bank. Each pond's far bank is shut off by rocks but for one gap: find the way
// to slide into it. Coins lie out on the ice, where only the right slides pass over them. No
// three.js in here, so it can be unit tested.
//
//   #  a rock of ice (too tall to jump onto, even with the Boots)   =  the cliffs round the lake, and between its ponds
//   .  ice
//   ,  snow (she walks)   o  ice with a coin   O  open water   S  where she starts
//   k  a bank's lantern (checkpoint, on snow)   E  the great lantern (on snow)   ^  the secret's stair (on snow)
//
// The map's first row is the far (north) end; she starts at the bottom, at z = 0, facing -z.
import { spiralStair } from './stair.js';

export const CELL = 2; // metres a square
export const ROCK = { high: 5.2 }; // (the Boots' double jump reaches 4.6)
export const SLIDE = 7; // metres a second, sliding
export const WALL = 12; // the lake's edges: cliffs of snow and rock
export const LOW = 1.4; // (but low at the near end, where she comes in, so the camera sees over it)

export const MAP = [
  '=============',
  '=,,,,,E,,,,,=',
  '=,,,,,,,,,,,=',
  '===,=========',
  '=.o.#O#.#...=',
  '=...#..#....=',
  '=......o.#.#=',
  '=oO#O..###..=',
  '=...####....=',
  '=...#..#..#.=',
  '=o.#........=',
  '=#.#...#....=',
  '=,,,,,k,,,,,=',
  '=,,,,,,,,,,,=',
  '====,========',
  '=#.#o.#...#.=',
  '=#....#.#...=',
  '=...........=',
  '=.o.#o..Oo..=',
  '=#..........=',
  '=..#.....#..=',
  '=.O......#..=',
  '=....O...O..=',
  '=,,,,,k,,,,,=',
  '=,,,,,,,,,,,=',
  '====,========',
  '=.....O.#...=',
  '=.##........=',
  '=...#....#..=',
  '=..O#.....#.=',
  '=.o...o....o=',
  '=.#.O.......=',
  '=.....#.#..#=',
  '=,,,,,k,,,,,=',
  '=,,,,,,,,,,,=',
  '======,======',
  '=.#...o.....=',
  '=.##..o..O..=',
  '=..#.#o.....=',
  '=........#.#=',
  '=.....O.....=',
  '=...........=',
  '=......#....=',
  '=,,,,,k,,,^,=',
  '=,,,,,,,,,,,=',
  '==========,==',
  '=..#....o..#=',
  '=.#.#...o.o.=',
  '=.....#.....=',
  '=...#...O...=',
  '=..#......#.=',
  '=,,,,,S,,,,,=',
  '=,,,,,,,,,,,=',
  '=============',
];

export const H = MAP.length, W = MAP[0].length;
const SNOW = new Set([',', 'S', 'k', 'E', '^']);
export const at = (c, r) => (c < 0 || r < 0 || c >= W || r >= H ? '=' : MAP[r][c]);
/** Can't slide into it: a rock, or the cliffs. */
export const isRock = (ch) => ch === '#' || ch === '=';
export const isSnow = (ch) => SNOW.has(ch);
export const isIce = (ch) => ch === '.' || ch === 'o';
/** How tall the cliff in square (c, r) is: tall round the outside, low at the near end (so the camera sees over), and between ponds only a little over the rocks, so the camera, looking down, sees past them. */
export const wallHigh = (c, r) => (r === H - 1 ? LOW : c === 0 || c === W - 1 || r === 0 ? WALL : ROCK.high + 0.6);
/** The middle of square (c, r), in the world. */
export const centre = (c, r) => ({ x: (c - (W - 1) / 2) * CELL, z: (r - (H - 2)) * CELL });
/** Which square (x, z) is in. */
export const cellOf = (x, z) => ({ c: Math.round(x / CELL + (W - 1) / 2), r: Math.round(z / CELL + (H - 2)) });
export const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

const find = (ch) => { const out = []; MAP.forEach((row, r) => [...row].forEach((x, c) => { if (x === ch) out.push({ c, r, ...centre(c, r) }); })); return out; };
export const START = find('S')[0], FINISH = find('E')[0], STAIR_AT = find('^')[0];
export const BANKS = find('k').sort((a, b) => b.r - a.r); // (south first)
export const COINS = find('o').map((c, id) => ({ id, ...c, y: 0.9 }));

/**
 * A slide from square (c, r) going `dir`: through the squares it crosses, to where it stops. It
 * stops on the last square of ice before a rock, or on the first snow it reaches; or it ends in open
 * water. Returns { path: [[c, r]...], end: [c, r], how: 'ice' | 'snow' | 'water' }.
 */
export function slide(c, r, dir) {
  const [dc, dr] = DIRS[dir], path = [];
  for (;;) {
    const ch = at(c + dc, r + dr);
    if (isRock(ch)) return { path, end: [c, r], how: 'ice' };
    c += dc; r += dr;
    path.push([c, r]);
    if (ch === 'O') return { path, end: [c, r], how: 'water' };
    if (isSnow(ch)) return { path, end: [c, r], how: 'snow' };
  }
}

/** Every square she can get to from (c, r) on snow by walking, and every ice square she can stop on: the puzzle's graph. */
export function explore(from = START) {
  const seen = new Set(), stops = new Set(), coins = new Set(), queue = [], key = (c, r) => `${c},${r}`;
  let water = 0;
  const visitSnow = (c, r) => {
    // (all the snow joined to it)
    const stack = [[c, r]];
    while (stack.length) {
      const [x, y] = stack.pop();
      if (seen.has(key(x, y))) continue;
      seen.add(key(x, y));
      for (const [dir, [dc, dr]] of Object.entries(DIRS)) {
        const ch = at(x + dc, y + dr);
        if (isSnow(ch)) stack.push([x + dc, y + dr]);
        else if (isIce(ch)) queue.push([x, y, dir]); // (step out onto the ice: she slides on from there)
      }
    }
  };
  visitSnow(from.c, from.r);
  while (queue.length) {
    const [c, r, dir] = queue.pop(), s = slide(c, r, dir);
    for (const [x, y] of s.path) if (at(x, y) === 'o') coins.add(key(x, y));
    const [ec, er] = s.end;
    if (s.how === 'water') { water++; continue; }
    if (s.how === 'snow') { visitSnow(ec, er); continue; }
    if (stops.has(key(ec, er))) continue;
    stops.add(key(ec, er));
    for (const d of Object.keys(DIRS)) if (!isRock(at(ec + DIRS[d][0], er + DIRS[d][1]))) queue.push([ec, er, d]);
  }
  return { snow: seen, stops, coins, water };
}

/** The fewest slides from the snow at `from` to the snow at `to` (breadth first): how hard a pond is. */
export function fewestSlides(from, to) {
  const key = (c, r) => `${c},${r}`, goal = key(to.c, to.r);
  // (every snow square joined to a start counts as one place)
  const snowGroup = (c, r) => { const out = [], seen = new Set(), stack = [[c, r]]; while (stack.length) { const [x, y] = stack.pop(); if (seen.has(key(x, y)) || !isSnow(at(x, y))) continue; seen.add(key(x, y)); out.push([x, y]); for (const [dc, dr] of Object.values(DIRS)) stack.push([x + dc, y + dr]); } return out; };
  let frontier = [], depth = 0;
  const done = new Set();
  const addSnow = (c, r) => { for (const [x, y] of snowGroup(c, r)) { if (key(x, y) === goal) return true; if (!done.has(key(x, y))) { done.add(key(x, y)); for (const d of Object.keys(DIRS)) if (isIce(at(x + DIRS[d][0], y + DIRS[d][1]))) frontier.push([x, y, d]); } } return false; };
  if (addSnow(from.c, from.r)) return 0;
  while (frontier.length && depth < 60) {
    depth++;
    const next = frontier;
    frontier = [];
    for (const [c, r, dir] of next) {
      const s = slide(c, r, dir), [ec, er] = s.end;
      if (s.how === 'water') continue;
      if (s.how === 'snow') { if (addSnow(ec, er)) return depth; continue; }
      if (done.has(key(ec, er) + 'i')) continue;
      done.add(key(ec, er) + 'i');
      for (const d of Object.keys(DIRS)) if (!isRock(at(ec + DIRS[d][0], er + DIRS[d][1]))) frontier.push([ec, er, d]);
    }
  }
  return Infinity;
}

/**
 * The slide itself, as she does it: from the middle of one square to the middle of the next, until
 * it stops. main.js walks her about on the snow with the ordinary physics, and hands her to this as
 * soon as she is on the ice. `update` takes her wish to move ({x, z}: which way the stick points)
 * and returns what happened: { coin: id }, { stopped: 'ice' | 'snow' }, { water: true }.
 */
export class LakeSim {
  constructor() { this.reset(); }
  reset() { Object.assign(this, { on: false, x: 0, z: 0, dir: null, cell: null, got: new Set() }); }
  /** She has stepped onto the ice at (x, z), moving (vx, vz): she slides on that way. */
  enter(x, z, vx, vz) {
    const { c, r } = cellOf(x, z);
    const dir = Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? 'E' : 'W') : vz > 0 ? 'S' : 'N';
    const m = centre(c, r);
    this.on = true;
    this.cell = [c, r];
    this.fresh = true; // (the square she's just come onto: not yet looked at)
    // (lined up with the middle of the row or column she slides along)
    if (dir === 'N' || dir === 'S') { this.x = m.x; this.z = z; } else { this.x = x; this.z = m.z; }
    this.dir = null;
    this.aim(dir, true);
  }
  /** Start sliding `dir`, if anything lets her. */
  aim(dir, entering = false) {
    const [c, r] = this.cell, ch = at(c + DIRS[dir][0], r + DIRS[dir][1]);
    if (isRock(ch) && !entering) return false;
    this.dir = isRock(ch) ? null : dir;
    if (!entering) this.fresh = false; // (pushing off from where she stood: that square's done with)
    // (from where she is to the middle of the square she ends up on, a square at a time)
    return !!this.dir;
  }
  update(dt, wish = { x: 0, z: 0 }) {
    const out = [];
    if (!this.on) return out;
    if (!this.dir) {
      // Still, on the ice: waiting for her to push off.
      const m = centre(...this.cell);
      this.x += (m.x - this.x) * Math.min(1, dt * 12);
      this.z += (m.z - this.z) * Math.min(1, dt * 12);
      if (Math.hypot(wish.x, wish.z) > 0.5) this.aim(Math.abs(wish.x) > Math.abs(wish.z) ? (wish.x > 0 ? 'E' : 'W') : wish.z > 0 ? 'S' : 'N');
      return out;
    }
    let left = SLIDE * dt;
    while (left > 0 && this.dir) {
      const [dc, dr] = DIRS[this.dir], [c, r] = this.cell, m = centre(c, r);
      // How far to the middle of this square, along the way she's going (negative: past it).
      const toMid = (m.x - this.x) * dc + (m.z - this.z) * dr;
      if (toMid > 1e-6) {
        const step = Math.min(left, toMid);
        this.x += dc * step; this.z += dr * step; left -= step;
        if (step < toMid) break;
      }
      // At the middle of the square: what's here, and what's next?
      const here = this.fresh ? at(c, r) : '.';
      this.fresh = false;
      if (here === 'o' && !this.got.has(`${c},${r}`)) { this.got.add(`${c},${r}`); out.push({ coin: COINS.find((k) => k.c === c && k.r === r).id }); }
      if (here === 'O') { this.on = false; this.dir = null; out.push({ water: true }); break; }
      if (isSnow(here)) { this.on = false; this.dir = null; out.push({ stopped: 'snow' }); break; }
      const next = at(c + dc, r + dr);
      if (isRock(next)) { this.dir = null; out.push({ stopped: 'ice' }); break; }
      // (on into the next square)
      this.cell = [c + dc, r + dr];
      this.fresh = true;
      const step = Math.min(left, 0.0001);
      this.x += dc * step; this.z += dr * step; left -= step;
    }
    return out;
  }
}

/** The rocks and the lake's edges, as solids for the physics (in the lake's own measurements). */
export function lakeSolids() {
  const s = [];
  MAP.forEach((row, r) => [...row].forEach((ch, c) => {
    if (!isRock(ch)) return;
    const m = centre(c, r), edge = ch === '=';
    s.push({ kind: 'box', min: [m.x - CELL / 2, -3, m.z - CELL / 2], max: [m.x + CELL / 2, edge ? wallHigh(c, r) : ROCK.high, m.z + CELL / 2], look: edge ? 'wall' : 'rock' });
  }));
  return s;
}

/** The secret: a stair of four ledges of ice round a column, in the corner of the middle bank; the ember on top. */
export const STAIR = spiralStair({ x: STAIR_AT.x, z: STAIR_AT.z + CELL / 2, y: 0, start: -Math.PI / 2, turn: -1, r: 1.25, size: 1.6, column: 0.45 });
/** Everything she can stand on or bump into (the lake's own measurements, which are the scene's). */
export const LAKE_WORLD = { solids: [...lakeSolids(), ...STAIR.solids], groundAt: () => 0 };
