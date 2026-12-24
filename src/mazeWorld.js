// The Gloomwood's third game: The Thorn Maze. A maze of thorn hedges, far taller than Wren, with a
// clearing in the middle where the lantern stands. Out in three of its dead ends stand old lamp
// stones, dark. Light all three (just reach each), and then the lantern. In the narrow passages, fog
// wraiths hang: shapeless, drifting a little, thickening and thinning. Thick, they hurt (a heart,
// and a push back); thin, she can slip through. The hardest of the Gloomwood's games.
//
// Everything here is plain numbers (no three.js), so it can be tested. The maze is a grid of blocks
// B metres square, each a hedge ('#') or open ('.'); cells are the blocks at odd places, and the
// blocks between two cells are the passages. North is -z; she starts outside, to the south.
import { spiralStair } from './stair.js';

export const PAR_TIME = 110;
export const B = 3; // a block's size
const CELLS = 9, N = CELLS * 2 + 1, MID = (N - 1) / 2;
export const HEDGE = 6; // how tall the hedges look (they stop her far higher than that)

/** A block's middle, in the world. */
export const at = (gx, gy) => ({ x: (gx - MID) * B, z: (gy - MID) * B });
/** The block a point is in. */
export const blockOf = (x, z) => [Math.round(x / B + MID), Math.round(z / B + MID)];

function seededRand(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** The maze: N rows of N blocks. A clearing of 3 by 3 cells in the middle, a way in at the south. */
export const GRID = (() => {
  const g = Array.from({ length: N }, () => Array(N).fill('#')), rand = seededRand(4242);
  for (let i = 0; i < 8; i++) rand();
  const inClearing = (cx, cy) => cx >= 3 && cx <= 5 && cy >= 3 && cy <= 5;
  const seen = new Set(), stack = [[4, 8]];
  const open = (gx, gy) => { g[gy][gx] = '.'; };
  open(9, 17);
  seen.add('4,8');
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy])
      .filter(([x, y]) => x >= 0 && y >= 0 && x < CELLS && y < CELLS && !seen.has(`${x},${y}`) && !inClearing(x, y));
    if (!next.length) { stack.pop(); continue; }
    const [x, y, dx, dy] = next[Math.floor(rand() * next.length)];
    seen.add(`${x},${y}`);
    open(cx * 2 + 1 + dx, cy * 2 + 1 + dy);
    open(x * 2 + 1, y * 2 + 1);
    stack.push([x, y]);
  }
  // The clearing, all open, with a way in from the north and from the south.
  for (let y = 7; y <= 11; y++) for (let x = 7; x <= 11; x++) g[y][x] = '.';
  g[6][9] = '.';
  g[12][9] = '.';
  // A few more gaps in the hedges, so there's more than one way round.
  for (let k = 0; k < 6;) {
    const x = 1 + Math.floor(rand() * (N - 2)), y = 1 + Math.floor(rand() * (N - 2));
    if (g[y][x] === '#' && (x % 2) + (y % 2) === 1 && x > 0 && y > 0 && x < N - 1 && y < N - 1 && !(x >= 6 && x <= 12 && y >= 6 && y <= 12)) {
      const horiz = x % 2 === 0; // (between two cells side by side, or one above the other)
      if (horiz ? g[y][x - 1] === '.' && g[y][x + 1] === '.' : g[y - 1][x] === '.' && g[y + 1][x] === '.') { g[y][x] = '.'; k++; }
    }
  }
  g[N - 1][9] = '.'; // (the way in, through the outer hedge)
  return g;
})();

export const START = { ...at(9, N - 1), heading: Math.PI };
START.z += 4;
export const LANTERN = { ...at(9, 9), r: 0.9 };

/** How far each block is from the way in, walking (blocks). */
const DIST = (() => {
  const d = GRID.map((row) => row.map(() => Infinity)), q = [[9, N - 1]];
  d[N - 1][9] = 0;
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (GRID[ny]?.[nx] === '.' && d[ny][nx] === Infinity) { d[ny][nx] = d[y][x] + 1; q.push([nx, ny]); }
    }
  }
  return d;
})();
export const walkDist = (gx, gy) => DIST[gy]?.[gx] ?? Infinity;

/** Dead ends: cells with just one way out, with the passage block that leads into each. */
const DEAD = [];
for (let cy = 0; cy < CELLS; cy++) for (let cx = 0; cx < CELLS; cx++) {
  const gx = cx * 2 + 1, gy = cy * 2 + 1;
  if (gx >= 7 && gx <= 11 && gy >= 7 && gy <= 11) continue;
  const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => GRID[gy + dy][gx + dx] === '.');
  if (ways.length === 1 && GRID[gy][gx] === '.') DEAD.push({ gx, gy, cx, cy, door: [gx + ways[0][0], gy + ways[0][1]] });
}
/** The farthest dead end (walking) in each corner of the maze. */
const used = new Set();
const corner = (west, north) => {
  const far = (list) => list.filter((d) => !used.has(d)).sort((a, b) => walkDist(b.gx, b.gy) - walkDist(a.gx, a.gy))[0];
  const d = far(DEAD.filter((q) => (q.cx <= 4) === west && (q.cy <= 4) === north)) ?? far(DEAD); // (if that corner has none, the farthest left anywhere)
  used.add(d);
  return d;
};
export const LAMPS = [corner(true, true), corner(false, true), corner(true, false)].map((d, i) => ({ ...at(d.gx, d.gy), gx: d.gx, gy: d.gy, i }));
export const LAMP = { r: 0.45, top: 1.3, reach: 1.7 };

/** The secret: up a stair of four ledges round a thorny old trunk in the fourth corner's farthest dead
 * end, the first facing the way in, each a double jump up, round and round, up over the hedges. */
const sd = corner(false, false); export const DEAD_ENDS = DEAD;
export const STACK = sd && { ...at(sd.gx, sd.gy), r: 0.45 };
export const STAIR = (() => {
  const p = at(...sd.door);
  return spiralStair({ x: STACK.x, z: STACK.z, y: 0, start: Math.atan2(p.x - STACK.x, p.z - STACK.z), r: 1.2, size: 1.6, column: STACK.r });
})();
export const SECRET = STAIR.secret;

/** The wraiths: each hanging in a passage, drifting a little along it, thick then thin in turn. */
export const WRAITH = { r: 0.85, period: 5, thick: 2.6, drift: 0.9 };
export const WRAITHS = (() => {
  const rand = seededRand(777), out = [];
  for (let i = 0; i < 6; i++) rand();
  const avoid = [START, LANTERN, ...LAMPS, STACK].map((p) => ({ x: p.x, z: p.z }));
  const spots = [];
  for (let gy = 1; gy < N - 1; gy++) for (let gx = 1; gx < N - 1; gx++) {
    if (GRID[gy][gx] !== '.' || (gx % 2) + (gy % 2) !== 1 || (gx >= 6 && gx <= 12 && gy >= 6 && gy <= 12)) continue;
    const along = gx % 2 === 0 ? 'x' : 'z'; // (a passage between cells side by side runs along x)
    spots.push({ ...at(gx, gy), gx, gy, along });
  }
  while (out.length < 10 && spots.length) {
    const s = spots.splice(Math.floor(rand() * spots.length), 1)[0];
    if (avoid.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 7) || out.some((w) => Math.hypot(w.x - s.x, w.z - s.z) < 10)) continue;
    out.push({ ...s, phase: rand() * WRAITH.period, i: out.length });
  }
  return out;
})();
/** Where wraith w is at time t, and how thick (0 to 1; it hurts at 0.5 or more). */
export function wraithAt(w, t) {
  const k = (((t + w.phase) % WRAITH.period) + WRAITH.period) % WRAITH.period, d = Math.sin((t + w.i * 1.7) * 0.9) * WRAITH.drift;
  // (thick for `thick` seconds, thinning over half a second, thin, then thickening again)
  const fade = 0.5, th = WRAITH.thick;
  const thick = k < th ? 1 : k < th + fade ? 1 - (k - th) / fade : k > WRAITH.period - fade ? (k - (WRAITH.period - fade)) / fade : 0;
  return { x: w.x + (w.along === 'x' ? d : 0), z: w.z + (w.along === 'z' ? d : 0), thick };
}

/** The coins: on every few open cells along the way, none where the lamps, wraiths or column are. */
export const COINS = (() => {
  const out = [];
  for (let gy = 1; gy < N - 1; gy += 2) for (let gx = 1; gx < N - 1; gx += 2) {
    if (GRID[gy][gx] !== '.' || (gx >= 7 && gx <= 11 && gy >= 7 && gy <= 11) || (gx * 3 + gy * 5) % 4) continue;
    const p = at(gx, gy);
    if ([...LAMPS, ...WRAITHS].some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2.5) || Math.hypot(STACK.x - p.x, STACK.z - p.z) < 3.6) continue;
    out.push({ x: p.x, y: 1, z: p.z });
  }
  // (and a ring of them round the lantern)
  for (let k = 0; k < 6; k++) out.push({ x: LANTERN.x + Math.cos(k) * 4.5, y: 1, z: LANTERN.z + Math.sin(k) * 4.5 });
  return out;
})();

export const groundAt = () => 0;
/** Whether (x, z) is open ground (not in a hedge), `pad` metres in from them. */
export function open(x, z, pad = 0) {
  for (const [dx, dz] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]]) {
    const [gx, gy] = blockOf(x + dx, z + dz);
    if (gy >= N || (gy === N - 1 && gx === 9)) continue; // (outside, at the way in)
    if (GRID[gy]?.[gx] !== '.') return false;
  }
  return true;
}
/** Keeps her near the maze at the way in: she can't wander round the outside. */
export function keepInMaze(p, v) {
  const south = at(0, N - 1).z + B / 2, lim = south + 7;
  let moved = false;
  if (p.z > lim) { p.z = lim; v.z = Math.min(0, v.z); moved = true; }
  if (p.z > south && Math.abs(p.x - START.x) > 4) { p.x = START.x + Math.sign(p.x - START.x) * 4; v.x = 0; moved = true; }
  return moved;
}

export class MazeSim {
  constructor() {
    // The hedges: runs of blocks along each row, as boxes, far taller than they look (no getting on top).
    const solids = [];
    for (let gy = 0; gy < N; gy++) {
      for (let gx = 0; gx < N;) {
        if (GRID[gy][gx] !== '#') { gx++; continue; }
        let e = gx;
        while (e + 1 < N && GRID[gy][e + 1] === '#') e++;
        const a = at(gx, gy), b2 = at(e, gy);
        solids.push({ kind: 'box', min: [a.x - B / 2, -1, a.z - B / 2], max: [b2.x + B / 2, 40, b2.z + B / 2], look: 'hedge' });
        gx = e + 1;
      }
    }
    const cyl = (s, look) => ({ kind: 'cyl', x: s.x, z: s.z, r: s.r, bottom: -1, top: s.top, look });
    for (const l of LAMPS) solids.push(cyl({ ...l, ...LAMP }, 'lamp'));
    solids.push(...STAIR.solids, cyl({ ...LANTERN, top: 1.2 }, 'lantern'));
    this.world = { solids, groundAt };
    this.reset();
  }
  reset() { this.t = 0; this.lit = []; this.now = WRAITHS.map((w) => wraithAt(w, 0)); }
  /** Moves the wraiths on. Returns { lit: i } as she reaches a dark lamp stone, { hurt: wraith } as a thick wraith touches her. */
  update(dt, body) {
    this.t += dt;
    this.now = WRAITHS.map((w) => wraithAt(w, this.t));
    const e = {};
    if (!body) return e;
    const p = body.pos;
    const l = LAMPS.find((q) => !this.lit.includes(q.i) && Math.hypot(p.x - q.x, p.z - q.z) < LAMP.reach);
    if (l) { this.lit.push(l.i); e.lit = l.i; }
    const w = this.now.find((q) => q.thick >= 0.5 && Math.hypot(p.x - q.x, p.z - q.z) < WRAITH.r + 0.32 && p.y < 2.2);
    if (w) e.hurt = w;
    return e;
  }
  get allLit() { return this.lit.length === LAMPS.length; }
}
