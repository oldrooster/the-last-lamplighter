// The Lost Temple: the Sliding Stones. The rules, no three.js (temple.js draws it).
//
// The temple is a grid of 2 m tiles, drawn as a map below: north at the top, Wren starts at the
// bottom and works her way up, room by room, to the jungle's great lantern on the top dais.
//   - Walk into a stone block and keep pushing: it slides one tile (if there is room).
//   - A block on a plate holds it down; when all of a door's plates are held, the door sinks open.
//   - A block pushed into a pit fills it, and becomes floor to walk across: a bridge.
//   - A button she stands on opens a door for a few seconds only: run for it!
//   - Sand swallows her (a heart, back to the last lantern). A stone raft in a groove carries her
//     across: step on and it slides to the far end.
//   - Stuck? Step on a reset rune and the room's stones slide back home.
//
// Map key:
//   #  wall               .  floor              S  start            K  lantern (checkpoint)
//   O  stone block        _  pit                ~  sand             =  groove (under the sand)
//   R  the raft, at the end of its groove        c  flame coin on the floor
//   a b d e g  plates      A B D E G  the doors they open (all of a door's plates held)
//   t  button (only Wren can press it)           T  the door it opens, for a while
//   X  reset rune          ^  a tall pillar with the secret ember on top     F  the great lantern
//   !  trap tile: step on it, and a dart shoots along that row from a slot in the wall
//   >  <  a wall with a dart slot, shooting east (>) or west (<) along its row
//
// Darts cost a heart. Stones stop them (so does a shut door). Stones won't slide onto trap tiles.
import { spiralStair } from './stair.js';
import { MOVE } from './physics.js';

export const TILE = 2;
export const BLOCK = { half: 0.95, tall: 1.3, slide: 0.32, push: 0.22 }; // size, seconds a slide takes, seconds to lean on it first
export const WALL = { tall: 3.2, solid: 9 }; // drawn this tall; solid much higher, so nothing can be climbed out over
export const SAND = { sink: 1.3, depth: 0.3 }; // seconds before she's swallowed, how far she sinks in at first
export const RAFT = { speed: 2.6 };
export const DOOR = { open: 0.9 }; // seconds to sink into the floor
export const TIMER = 6.5; // how long a button holds its door open
export const PILLAR = 3.4; // too high for one jump, in reach of two
export const DART = { speed: 10, delay: 0.3, every: 1.1, y: 1.0, hit: 0.45 }; // m/s, seconds after the click, seconds before the slot can fire again

export const MAP = [
  '###########',
  '####.F.####',
  '#####T#####',
  '#c.......c#',
  '#!!!!!!!!!<',
  '#.........#',
  '#~~~~=~~~~#',
  '#~~~~=~~~~#',
  '#~~~~R~~~~#',
  '#t........#',
  '#..K...X..#',
  '#####D#####',
  '#c.......c#',
  '>!!!!!!!!!#',
  '#.d....O..#',
  '#_________#',
  '#_________#',
  '#.........#',
  '#...O.O...#',
  '#.........#',
  '#.X..K....#',
  '#####G#####',
  '#c.....X.c#',
  '#g..O.....#',
  '#~~~~=~~~~#',
  '#~~~~=~~~~#',
  '#~~~~=~~~~#',
  '#~~~~R~~~~#',
  '#....K....#',
  '#.c.....c.#',
  '#.........#',
  '#####T#####',
  '#.c.....c.#',
  '#..#....^.#',
  '#.........#',
  '#..#...#..#',
  '#t.......c#',
  '#....K....#',
  '#.........#',
  '#####B#####',
  '#.........#',
  '#.b.....b.#',
  '#.........#',
  '#..O...O..#',
  '#.........#',
  '#.c..X..c.#',
  '#.........#',
  '#....K....#',
  '#.........#',
  '####...####',
  '#c...c...c#',
  '#_________#',
  '#_________#',
  '#.........#',
  '#....O....#',
  '#..O......#',
  '#.........#',
  '#..K....X.#',
  '#.........#',
  '#####A#####',
  '#..a......#',
  '#.........#',
  '#c.O.....c#',
  '#.......X.#',
  '#....S....#',
  '###########',
];

const PLATES = 'abdeg', DOORS = 'ABDEG', WALLS = '#<>';
const isWall = (ch) => WALLS.includes(ch);
/** Where tile (i, j) is: its middle, in the world. Columns go east (+x), rows south (+z). */
export const tileAt = (i, j) => ({ x: i * TILE, z: j * TILE });
/** Which tile a point is on. */
export const tileOf = (x, z) => [Math.round(x / TILE), Math.round(z / TILE)];

export function buildTemple(map = MAP) {
  const rows = map.length, cols = map[0].length;
  const cell = (i, j) => (j >= 0 && j < rows && i >= 0 && i < cols ? map[j][i] : '#');
  const t = { map, rows, cols, cell, solids: [], blocks: [], doors: [], plates: [], pits: [], buttons: [], coins: [], checkpoints: [], runes: [], rafts: [], traps: [], shooters: [], secret: null, finish: null, start: null };
  const groove = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const ch = cell(i, j), { x, z } = tileAt(i, j);
    if (isWall(ch)) {
      // Only walls next to somewhere she can be need to be solid.
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([di, dj]) => !isWall(cell(i + di, j + dj)));
      if (edge) t.solids.push(box(x, z, TILE / 2, -1, WALL.solid, 'wall'));
      if (ch !== '#') t.shooters.push({ i, j, x, z, dir: ch === '>' ? 1 : -1, wait: 0, cool: 0 });
    } else if (ch === '!') t.traps.push({ i, j, down: false });
    else if (ch === 'O') t.blocks.push({ i, j, home: [i, j] });
    else if (PLATES.includes(ch)) t.plates.push({ i, j, door: ch.toUpperCase(), held: false });
    else if (DOORS.includes(ch) || ch === 'T') {
      const d = { i, j, id: ch, open: 0, timer: 0, solid: box(x, z, TILE / 2, -1, WALL.solid, 'door') };
      t.solids.push(d.solid);
      t.doors.push(d);
    } else if (ch === '_') t.pits.push({ i, j, filled: null });
    else if (ch === 't') t.buttons.push({ i, j, down: false });
    else if (ch === 'c') t.coins.push({ x, y: 1, z });
    else if (ch === 'K' || ch === 'S') t.checkpoints.push({ i, j, x, z, start: ch === 'S' });
    else if (ch === 'X') t.runes.push({ i, j, x, z });
    else if (ch === '^') { t.stair = spiralStair({ x, z, y: 0, start: -Math.PI / 2, turn: -1, r: 1.25, size: 1.6, column: 0.5 }); t.solids.push(...t.stair.solids); t.secret = t.stair.secret; }
    else if (ch === 'F') t.finish = { x, y: 0, z };
    if (ch === '=' || ch === 'R') groove.push({ i, j, raft: ch === 'R' });
    if (ch === 'S') t.start = { x, z };
  }
  // Wren can't jump in the temple (she'd just jump the pits), except in the room with the secret's
  // pillar: nothing there to skip, and with the Boots she can reach the top.
  t.jumpRoom = new Set();
  if (t.secret) {
    const [si, sj] = tileOf(t.secret.x, t.secret.z), todo = [[si, sj]];
    while (todo.length) {
      const [i, j] = todo.pop(), k = `${i},${j}`, ch = cell(i, j);
      if (t.jumpRoom.has(k) || isWall(ch) || DOORS.includes(ch) || ch === 'T') continue;
      t.jumpRoom.add(k);
      todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
  }
  t.canJumpAt = (x, z) => t.jumpRoom.has(tileOf(x, z).join());
  // Checkpoints from the start northwards.
  t.checkpoints.sort((p, q) => q.j - p.j);
  // Blocks are solids that slide; each remembers its home, for the reset runes.
  for (const b of t.blocks) {
    const { x, z } = tileAt(b.i, b.j);
    b.solid = box(x, z, BLOCK.half, 0, BLOCK.tall, 'block');
    b.solid.delta = [0, 0, 0];
    b.move = null;
    b.lean = 0;
    t.solids.push(b.solid);
  }
  // Rafts: each a slab in a straight groove, from the end it starts at to the other end.
  for (const start of groove.filter((g) => g.raft)) {
    // (its groove: the groove tiles in a line with it)
    const mine = [start];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let n = 1; groove.some((g) => g.i === start.i + di * n && g.j === start.j + dj * n); n++) mine.push(groove.find((g) => g.i === start.i + di * n && g.j === start.j + dj * n));
    }
    const far = mine.reduce((f, g) => (Math.abs(g.i - start.i) + Math.abs(g.j - start.j) > Math.abs(f.i - start.i) + Math.abs(f.j - start.j) ? g : f));
    const a = tileAt(start.i, start.j), z2 = tileAt(far.i, far.j);
    const solid = box(a.x, a.z, BLOCK.half, -0.45, 0, 'raft');
    solid.delta = [0, 0, 0];
    t.rafts.push({ a, b: z2, at: 0, going: 0, solid, groove: mine });
    t.solids.push(solid);
  }
  // Each reset rune looks after the stones and pits in its own room (up to the walls and doors).
  for (const r of t.runes) {
    const seen = new Set([`${r.i},${r.j}`]), todo = [[r.i, r.j]];
    while (todo.length) {
      const [i, j] = todo.pop();
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj, ch = cell(ni, nj), k = `${ni},${nj}`;
        if (seen.has(k) || isWall(ch) || DOORS.includes(ch) || ch === 'T') continue;
        seen.add(k);
        todo.push([ni, nj]);
      }
    }
    r.room = seen;
  }
  return t;
}

function box(x, z, h, y0, y1, look) {
  return { kind: 'box', min: [x - h, y0, z - h], max: [x + h, y1, z + h], look };
}

/** Runs the temple: stones sliding, plates and doors, the button's timer, the raft. */
export class TempleSim {
  constructor(temple) {
    this.t = temple;
    this.time = 0;
    this.events = []; // { type: 'slide' | 'fill' | 'door' | 'click' | 'raft' | 'reset' | 'tick', ... }
    this.world = { solids: temple.solids, groundAt: (x, z) => this.groundAt(x, z) };
    this.restart();
  }

  /** Everything back as it was at the start. */
  restart() {
    const t = this.t;
    for (const b of t.blocks) this.#home(b);
    for (const p of t.pits) p.filled = null;
    for (const d of t.doors) Object.assign(d, { open: 0, timer: 0 });
    for (const b of t.buttons) b.down = false;
    for (const r of t.rafts) { this.#raftTo(r, 0); r.going = 0; r.rode = false; }
    this.#doors(0);
    this.clearDarts();
    this.onRune = null;
  }

  /** How high the ground is: floor at 0, sand a little lower (she sinks in), pits a long way down. */
  groundAt(x, z) {
    const [i, j] = tileOf(x, z), ch = this.t.cell(i, j);
    if (ch === '_') return this.t.pits.find((p) => p.i === i && p.j === j).filled ? 0 : -40;
    if (ch === '~' || ch === '=' || ch === 'R') return -SAND.depth;
    return 0;
  }

  /** What is on a tile, for a block deciding whether it can slide there. */
  blockAt(i, j) { return this.t.blocks.find((b) => !b.sunk && b.i === i && b.j === j); }
  canTake(i, j) {
    const ch = this.t.cell(i, j);
    if (this.blockAt(i, j)) return false;
    if (ch === '_') return true; // (an empty pit swallows it; a filled one is floor)
    return ch === '.' || ch === 'O' || 'abdeg'.includes(ch);
  }

  /** No darts in the air, and every slot ready (after a fall, or a restart). */
  clearDarts() {
    this.darts = [];
    for (const s of this.t.shooters) Object.assign(s, { wait: 0, cool: 0 });
    for (const tr of this.t.traps) tr.down = false;
  }

  /** Is anything solid on tile (i, j) to stop a dart: a wall, a stone, a shut door? */
  #stopsDart(i, j) {
    const ch = this.t.cell(i, j);
    if (isWall(ch) || ch === '^') return true;
    if (this.t.blocks.some((b) => !b.sunk && b.i === i && b.j === j)) return true;
    const d = this.t.doors.find((q) => q.i === i && q.j === j);
    return !!d && d.open < 0.9;
  }

  /** Is she standing in sand (not on the raft)? */
  inSand(body) {
    if (!body.grounded || body.on) return false;
    const [i, j] = tileOf(body.pos.x, body.pos.z), ch = this.t.cell(i, j);
    return ch === '~' || ch === '=' || ch === 'R';
  }

  /** One step. `body` is Wren, `wish` the way she's trying to go (to push stones). */
  update(dt, body, wish) {
    this.time += dt;
    const t = this.t;
    // Leaning on a block: after a moment, it slides one tile, if there's room.
    for (const b of t.blocks) {
      if (b.sunk) continue;
      if (b.move) {
        b.move.k = Math.min(1, b.move.k + dt / BLOCK.slide);
        const { x, z } = this.#blockPos(b), s = b.solid, ox = (s.min[0] + s.max[0]) / 2, oz = (s.min[2] + s.max[2]) / 2;
        s.delta = [x - ox, 0, z - oz];
        this.#place(s, x, z, 0);
        if (b.move.k >= 1) this.#arrive(b);
        continue;
      }
      b.solid.delta = [0, 0, 0];
      const dir = body && wish ? this.#leaning(b, body, wish) : null;
      if (dir && dir.join() === b.lean?.dir?.join()) b.lean.t += dt;
      else b.lean = dir ? { dir, t: 0 } : null;
      if (b.lean && b.lean.t > BLOCK.push) {
        const [di, dj] = b.lean.dir;
        if (this.canTake(b.i + di, b.j + dj)) {
          b.move = { from: [b.i, b.j], k: 0 };
          b.i += di;
          b.j += dj;
          this.events.push({ type: 'slide', ...tileAt(b.i, b.j) });
        }
        b.lean = null;
      }
    }
    // The button holds its door open for a while.
    for (const btn of t.buttons) {
      const on = !!body?.grounded && tileOf(body.pos.x, body.pos.z).join() === `${btn.i},${btn.j}`;
      if (on && !btn.down) {
        this.events.push({ type: 'click' });
        for (const d of t.doors) if (d.id === 'T') { if (d.timer <= 0) this.events.push({ type: 'door', ...tileAt(d.i, d.j) }); d.timer = TIMER; }
      }
      btn.down = on;
    }
    this.#doors(dt, body);
    // Trap tiles: stepping on one makes the slot in that row's wall fire, a moment later.
    for (const tr of t.traps) {
      const on = !!body?.grounded && tileOf(body.pos.x, body.pos.z).join() === `${tr.i},${tr.j}`;
      if (on && !tr.down) {
        this.events.push({ type: 'trap', ...tileAt(tr.i, tr.j) });
        for (const sh of t.shooters) if (sh.j === tr.j && sh.cool <= 0 && sh.wait <= 0) sh.wait = DART.delay;
      }
      tr.down = on;
    }
    for (const sh of t.shooters) {
      sh.cool = Math.max(0, sh.cool - dt);
      if (sh.wait > 0 && (sh.wait -= dt) <= 0) {
        sh.wait = 0;
        sh.cool = DART.every;
        this.darts.push({ x: sh.x + sh.dir * (TILE / 2), z: sh.z, dir: sh.dir });
        this.events.push({ type: 'dart', x: sh.x, z: sh.z });
      }
    }
    // Darts fly along their row until something stops them: a wall, a stone, a shut door, or Wren.
    for (const d of this.darts) {
      d.x += d.dir * DART.speed * dt;
      const [i, j] = tileOf(d.x + d.dir * 0.3, d.z);
      if (this.#stopsDart(i, j)) { d.done = true; this.events.push({ type: 'thunk', x: d.x, z: d.z }); continue; }
      if (body && Math.abs(body.pos.x - d.x) < DART.hit && Math.abs(body.pos.z - d.z) < 0.7 && body.pos.y < DART.y + 0.5 && body.pos.y + MOVE.height > DART.y) {
        d.done = true;
        this.events.push({ type: 'hit', x: d.x, z: d.z, dir: d.dir });
      }
    }
    this.darts = this.darts.filter((d) => !d.done);

    // Rafts: step on and one slides to the other end of its groove.
    for (const r of t.rafts) {
      const aboard = !!body?.grounded && body.on === r.solid;
      if (!r.going && aboard && !r.rode) { r.going = r.at < 0.5 ? 1 : -1; r.rode = true; this.events.push({ type: 'raft' }); }
      if (!aboard) r.rode = false; // (it waits for her to step off before it will go back)
      // Empty, and she's waiting at the other end (back at the lantern, say): it comes over for her.
      r.idle = r.going || aboard ? 0 : (r.idle ?? 0) + dt;
      if (!r.going && r.idle > 1 && body?.grounded) {
        const here = r.at < 0.5 ? r.a : r.b, there = r.at < 0.5 ? r.b : r.a;
        const near = (p) => Math.hypot(body.pos.x - p.x, body.pos.z - p.z);
        if (near(there) < 3 && near(here) > 4) { r.going = r.at < 0.5 ? 1 : -1; this.events.push({ type: 'raft' }); }
      }
      if (r.going) {
        const len = Math.hypot(r.b.x - r.a.x, r.b.z - r.a.z);
        r.at = Math.max(0, Math.min(1, r.at + (r.going * RAFT.speed * dt) / len));
        if (r.at === 0 || r.at === 1) r.going = 0;
      }
      this.#raftTo(r, r.at);
    }
    // Reset runes: stepping on one sends its room's stones home.
    const here = body ? tileOf(body.pos.x, body.pos.z).join() : '';
    const rune = t.runes.find((q) => `${q.i},${q.j}` === here && body.grounded);
    if (rune && rune !== this.onRune) this.reset(rune);
    this.onRune = rune ?? null;
  }

  /** Sends a room's stones home and empties its pits (stones she pushed in come back out). */
  reset(rune) {
    const moved = this.t.blocks.filter((b) => rune.room.has(b.home.join()) && (b.i !== b.home[0] || b.j !== b.home[1] || b.sunk));
    if (!moved.length) return;
    for (const b of moved) {
      const pit = this.t.pits.find((p) => p.filled === b);
      if (pit) pit.filled = null;
      this.#home(b);
    }
    this.events.push({ type: 'reset', x: rune.x, z: rune.z });
  }

  /** Which way she is leaning on block b ([di, dj]), or null. */
  #leaning(b, body, wish) {
    if (!body.grounded || body.on === b.solid || body.pos.y > BLOCK.tall - 0.4) return null;
    const { x, z } = tileAt(b.i, b.j), dx = x - body.pos.x, dz = z - body.pos.z, near = BLOCK.half + MOVE.radius + 0.12;
    const w = Math.hypot(wish.x, wish.z);
    if (w < 0.5) return null;
    const wx = wish.x / w, wz = wish.z / w;
    if (Math.abs(dz) < 0.75 && Math.abs(dx) < near && Math.abs(dx) > BLOCK.half && wx * Math.sign(dx) > 0.75) return [Math.sign(dx), 0];
    if (Math.abs(dx) < 0.75 && Math.abs(dz) < near && Math.abs(dz) > BLOCK.half && wz * Math.sign(dz) > 0.75) return [0, Math.sign(dz)];
    return null;
  }

  #blockPos(b) {
    const to = tileAt(b.i, b.j);
    if (!b.move) return to;
    const from = tileAt(...b.move.from), k = b.move.k;
    return { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k };
  }

  #arrive(b) {
    b.move = null;
    b.solid.delta = [0, 0, 0];
    const pit = this.t.pits.find((p) => p.i === b.i && p.j === b.j && !p.filled);
    if (pit) {
      // Into the pit: it drops in, and its top is the floor now.
      pit.filled = b;
      b.sunk = true;
      const { x, z } = tileAt(b.i, b.j);
      this.#place(b.solid, x, z, -BLOCK.tall);
      b.solid.off = true;
      this.events.push({ type: 'fill', x, z });
    }
  }

  #home(b) {
    [b.i, b.j] = b.home;
    b.move = null;
    b.sunk = false;
    b.lean = null;
    b.solid.off = false;
    b.solid.delta = [0, 0, 0];
    const { x, z } = tileAt(b.i, b.j);
    this.#place(b.solid, x, z, 0);
  }

  #place(s, x, z, y0) {
    s.min = [x - BLOCK.half, y0, z - BLOCK.half];
    s.max = [x + BLOCK.half, y0 + BLOCK.tall, z + BLOCK.half];
  }

  #raftTo(r, k) {
    const s = r.solid, x = r.a.x + (r.b.x - r.a.x) * k, z = r.a.z + (r.b.z - r.a.z) * k;
    const ox = (s.min[0] + s.max[0]) / 2, oz = (s.min[2] + s.max[2]) / 2;
    s.delta = [x - ox, 0, z - oz];
    s.min = [x - BLOCK.half, -0.45, z - BLOCK.half];
    s.max = [x + BLOCK.half, 0, z + BLOCK.half];
    r.at = k;
  }

  /** Plates held → doors sink open; the button's door closes again when its time is up. */
  #doors(dt, body) {
    const t = this.t;
    for (const p of t.plates) p.held = !!this.blockAt(p.i, p.j) && !this.blockAt(p.i, p.j).move;
    for (const d of t.doors) {
      let want;
      if (d.id === 'T') {
        const was = d.timer;
        d.timer = Math.max(0, d.timer - dt);
        // (it waits while she's in the doorway)
        if (d.timer === 0 && was > 0 && body && tileOf(body.pos.x, body.pos.z).join() === `${d.i},${d.j}`) d.timer = 0.01;
        if (d.timer > 0 && Math.ceil(d.timer) !== Math.ceil(was) && d.timer < TIMER - 0.5) this.events.push({ type: 'tick' });
        want = d.timer > 0;
      } else {
        const mine = t.plates.filter((p) => p.door === d.id);
        want = mine.length > 0 && mine.every((p) => p.held);
      }
      if (want && d.open === 0 && d.id !== 'T') this.events.push({ type: 'door', ...tileAt(d.i, d.j) });
      d.open = dt === 0 ? (want ? 1 : 0) : Math.max(0, Math.min(1, d.open + (want ? 1 : -1.6) * (dt / DOOR.open)));
      const { x, z } = tileAt(d.i, d.j), top = WALL.solid - d.open * (WALL.solid + 1.2);
      d.solid.min = [x - TILE / 2, -1, z - TILE / 2];
      d.solid.max = [x + TILE / 2, top, z + TILE / 2];
      d.solid.off = d.open > 0.98;
    }
  }
}
