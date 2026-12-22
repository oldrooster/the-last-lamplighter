// The Misty Falls' game: The Hidden Grotto, behind the great waterfall. The rules, no three.js
// (grotto.js draws it).
//
// A cave of 2 m tiles, drawn as a map below: north at the top. Wren starts at the bottom and works
// up, chamber by chamber, to the grotto's lantern at the top.
//   - Old stone lamps stand dark. She is a lamplighter: walk up to one and she lights it, and a
//     beam of light shoots out of it, the way it faces, until something stops it.
//   - Bronze mirrors on pivots turn the beam aside. Walk into one and it swings round a quarter
//     turn (from / to \ or back).
//   - Mirrors on stone sleds can't be turned, but she can push them, one tile at a time.
//   - A beam on a sun-gem makes it blaze; when all of a door's gems blaze at once, the door opens
//     (and stays open).
//   - Fog creatures hurt to touch (a heart, and a knock back). Light dissolves them: one in a beam
//     is gone for good. Some drift back and forth across their chamber.
//   - Stuck? Step on a reset rune and the chamber's mirrors go back as they were.
//
// Map key:
//   #  wall          .  floor           S  start          K  lantern (checkpoint)    c  flame coin
//   N > <  a dark lamp, facing north, east or west (the way its beam will go)
//   / \  a bronze mirror on a pivot (walk into it to turn it)
//   M m  a mirror on a sled, set / (M) or \ (m): push it
//   a b d e g  sun-gems     A B D E G  the doors they open
//   f  a fog creature       z  a fog creature drifting east and west along its row
//   X  reset rune           ^  a tall pillar with the secret ember on top     F  the grotto's lantern
import { MOVE } from './physics.js';

export const TILE = 2;
export const WALL = { tall: 2.5, solid: 9 }; // (drawn low, so the camera sees over them; solid high)
export const MIRROR = { half: 0.55, tall: 1.8, solid: 6, swing: 0.3, lean: 0.2 }; // size; seconds to swing round, seconds to lean on it first
export const SLED = { half: 0.85, tall: 0.5, slide: 0.32, push: 0.22 };
export const LAMP = { half: 0.45, tall: 1.05, reach: 2.4 }; // she lights it from this close (from the next tile)
export const GEM = { half: 0.42, tall: 1.15 };
export const BEAM_Y = 1.15; // how high the beams run
export const FOG = { r: 0.6, hit: 6, drift: 1.5 }; // how near hurts, how high, how fast the drifting ones go
export const DOOR = { open: 0.9 };
export const PILLAR = 3.4; // too high for one jump, in reach of two

export const MAP = [
  '###########',
  '###..F..###',
  '###.....###',
  '#####G#####',
  '#......./.#',
  '#c.......c#',
  '####.###.##',
  '####.###f##',
  '####M###.##',
  '#.........#',
  '#>......\\.#',
  '#X...K....#',
  '#c..g....c#',
  '#####E#####',
  '#e.\\.....e#',
  '#.........#',
  '#c.......c#',
  '#.z.......#',
  '#.........#',
  '#...m....<#',
  '#.........#',
  '#..N...K.X#',
  '#c.......c#',
  '#####D#####',
  '#c........#',
  '#.M......d#',
  '#.........#',
  '#c.......c#',
  '#.z.......#',
  '#.........#',
  '#X...N...K#',
  '#........^#',
  '#####B#####',
  '#.b..../..#',
  '######..###',
  '#######f###',
  '#######.###',
  '#.........#',
  '#>....c\\..#',
  '#.........#',
  '#K...X....#',
  '#####A#####',
  '#.........#',
  '#.a../...c#',
  '#.........#',
  '#c...N....#',
  '#.........#',
  '#c...S...c#',
  '###########',
];

const GEMS = 'abdeg', DOORS = 'ABDEG', LAMPS = { N: [0, -1], '>': [1, 0], '<': [-1, 0] };
const FLOOR = '.cSKXzMm/\\f'; // (tiles a mirror, a sled or fog started on are floor underneath)
/** Where tile (i, j) is: its middle, in the world. Columns go east (+x), rows south (+z). */
export const tileAt = (i, j) => ({ x: i * TILE, z: j * TILE });
export const tileOf = (x, z) => [Math.round(x / TILE), Math.round(z / TILE)];
/** A beam going (di, dj) off a mirror set `kind` ('/' or '\'): which way it goes on. */
export const reflect = (kind, di, dj) => (kind === '/' ? [-dj, -di] : [dj, di]);

export function buildGrotto(map = MAP) {
  const rows = map.length, cols = map[0].length;
  const cell = (i, j) => (j >= 0 && j < rows && i >= 0 && i < cols ? map[j][i] : '#');
  const g = { map, rows, cols, cell, solids: [], lamps: [], mirrors: [], sleds: [], gems: [], doors: [], fogs: [], coins: [], checkpoints: [], runes: [], secret: null, finish: null, start: null };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const ch = cell(i, j), { x, z } = tileAt(i, j);
    if (ch === '#') {
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([di, dj]) => cell(i + di, j + dj) !== '#');
      if (edge) g.solids.push(box(x, z, TILE / 2, -1, WALL.solid, 'wall'));
    } else if (LAMPS[ch]) {
      const l = { i, j, x, z, dir: LAMPS[ch], lit: false, solid: box(x, z, LAMP.half, 0, LAMP.tall, 'lamp') };
      g.solids.push(l.solid);
      g.lamps.push(l);
    } else if (ch === '/' || ch === '\\') {
      const m = { i, j, x, z, home: ch, kind: ch, swing: 0, lean: 0, leaned: false, solid: box(x, z, MIRROR.half, 0, MIRROR.solid, 'mirror') };
      g.solids.push(m.solid);
      g.mirrors.push(m);
    } else if (ch === 'M' || ch === 'm') {
      const s = { i, j, home: [i, j], kind: ch === 'M' ? '/' : '\\', move: null, lean: null, solid: box(x, z, SLED.half, 0, MIRROR.solid, 'sled') };
      s.solid.delta = [0, 0, 0];
      g.solids.push(s.solid);
      g.sleds.push(s);
    } else if (GEMS.includes(ch)) {
      const gem = { i, j, x, z, door: ch.toUpperCase(), lit: false, solid: box(x, z, GEM.half, 0, GEM.tall, 'gem') };
      g.solids.push(gem.solid);
      g.gems.push(gem);
    } else if (DOORS.includes(ch)) {
      const d = { i, j, x, z, id: ch, open: 0, opened: false, solid: box(x, z, TILE / 2, -1, WALL.solid, 'door') };
      g.solids.push(d.solid);
      g.doors.push(d);
    } else if (ch === 'f' || ch === 'z') {
      const f = { i, j, x, z, home: x, drift: ch === 'z', dir: 1, gone: false, fade: 0 };
      if (f.drift) {
        // (back and forth between whatever stands at either end of its row)
        let a = i, b = i;
        while ('.cz'.includes(cell(a - 1, j))) a--;
        while ('.cz'.includes(cell(b + 1, j))) b++;
        f.from = tileAt(a, j).x;
        f.to = tileAt(b, j).x;
      }
      g.fogs.push(f);
    } else if (ch === 'c') g.coins.push({ x, y: 1, z });
    else if (ch === 'K' || ch === 'S') g.checkpoints.push({ i, j, x, z, start: ch === 'S' });
    else if (ch === 'X') g.runes.push({ i, j, x, z });
    else if (ch === '^') { g.solids.push(box(x, z, 0.8, -1, PILLAR, 'pillar')); g.secret = { x, y: PILLAR + 0.9, z }; }
    else if (ch === 'F') g.finish = { x, y: 0, z };
    if (ch === 'S') g.start = { x, z };
  }
  g.checkpoints.sort((p, q) => q.j - p.j);
  // Each reset rune looks after the mirrors and sleds in its own chamber (up to the walls and doors).
  g.roomOf = (i0, j0) => {
    const seen = new Set([`${i0},${j0}`]), todo = [[i0, j0]];
    while (todo.length) {
      const [i, j] = todo.pop();
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj, ch = cell(ni, nj), k = `${ni},${nj}`;
        if (seen.has(k) || ch === '#' || DOORS.includes(ch)) continue;
        seen.add(k);
        todo.push([ni, nj]);
      }
    }
    return seen;
  };
  for (const r of g.runes) r.room = g.roomOf(r.i, r.j);
  return g;
}

function box(x, z, h, y0, y1, look) {
  return { kind: 'box', min: [x - h, y0, z - h], max: [x + h, y1, z + h], look };
}

/** Runs the grotto: lamps and beams, mirrors turning, sleds sliding, gems and doors, the fog. */
export class GrottoSim {
  constructor(grotto) {
    this.g = grotto;
    this.events = []; // { type: 'light' | 'turn' | 'slide' | 'gem' | 'door' | 'gone' | 'hit' | 'reset', ... }
    this.world = { solids: grotto.solids, groundAt: () => 0 };
    this.restart();
  }

  /** Everything as it was at the very start: lamps dark, mirrors home, doors shut, every fog back. */
  restart() {
    const g = this.g;
    for (const l of g.lamps) l.lit = false;
    for (const m of g.mirrors) Object.assign(m, { kind: m.home, swing: 0, lean: 0, leaned: false });
    for (const s of g.sleds) this.#home(s);
    for (const gem of g.gems) gem.lit = false;
    for (const d of g.doors) Object.assign(d, { open: 0, opened: false });
    for (const f of g.fogs) Object.assign(f, { x: f.home, dir: 1, gone: false, fade: 0 });
    this.beams = [];
    this.onRune = null;
    this.#doors(0);
  }

  /** What is on tile (i, j): for a sled deciding whether it can slide there. */
  sledAt(i, j) { return this.g.sleds.find((s) => s.i === i && s.j === j); }
  canTake(i, j) {
    const ch = this.g.cell(i, j);
    if (this.sledAt(i, j) || this.g.mirrors.some((m) => m.i === i && m.j === j)) return false;
    return '.cMmz'.includes(ch);
  }

  /** Turns a pivot mirror a quarter turn (as walking into it does). */
  turn(m) {
    if (m.swing > 0) return;
    m.kind = m.kind === '/' ? '\\' : '/';
    m.swing = MIRROR.swing;
    this.events.push({ type: 'turn', x: m.x, z: m.z });
  }

  /** One step. `body` is Wren, `wish` the way she's trying to go (to turn mirrors and push sleds). */
  update(dt, body, wish) {
    const g = this.g;
    // Lamps: she lights one by walking up to it.
    for (const l of g.lamps) {
      if (!l.lit && body && Math.hypot(body.pos.x - l.x, body.pos.z - l.z) < LAMP.reach && body.pos.y < LAMP.tall + 1) {
        l.lit = true;
        this.events.push({ type: 'light', x: l.x, z: l.z });
      }
    }
    // Mirrors on pivots: lean on one for a moment, and it swings round.
    for (const m of g.mirrors) {
      m.swing = Math.max(0, m.swing - dt);
      const pushing = body && wish && this.#against(m.x, m.z, MIRROR.half, body, wish);
      if (pushing && !m.leaned) {
        m.lean += dt;
        if (m.lean > MIRROR.lean) { this.turn(m); m.leaned = true; }
      } else if (!pushing) { m.lean = 0; m.leaned = false; } // (one turn per push: step back to turn it again)
    }
    // Sleds: lean on one and it slides a tile, if there's room.
    for (const s of g.sleds) {
      if (s.move) {
        s.move.k = Math.min(1, s.move.k + dt / SLED.slide);
        const from = tileAt(...s.move.from), to = tileAt(s.i, s.j), k = s.move.k;
        const x = from.x + (to.x - from.x) * k, z = from.z + (to.z - from.z) * k, sd = s.solid, ox = (sd.min[0] + sd.max[0]) / 2, oz = (sd.min[2] + sd.max[2]) / 2;
        sd.delta = [x - ox, 0, z - oz];
        this.#place(s, x, z);
        if (k >= 1) { s.move = null; sd.delta = [0, 0, 0]; }
        continue;
      }
      s.solid.delta = [0, 0, 0];
      const dir = body && wish ? this.#leaning(s, body, wish) : null;
      if (dir && dir.join() === s.lean?.dir?.join()) s.lean.t += dt;
      else s.lean = dir ? { dir, t: 0 } : null;
      if (s.lean && s.lean.t > SLED.push) {
        const [di, dj] = s.lean.dir;
        if (this.canTake(s.i + di, s.j + dj)) {
          s.move = { from: [s.i, s.j], k: 0 };
          s.i += di;
          s.j += dj;
          this.events.push({ type: 'slide', ...tileAt(s.i, s.j) });
        }
        s.lean = null;
      }
    }
    // The beams, and what they light.
    this.#beams();
    this.#doors(dt);
    // Fog: drifting ones drift; any caught in a beam dissolves; touching one hurts.
    const lit = this.litTiles;
    for (const f of g.fogs) {
      if (f.gone) { f.fade = Math.min(1, f.fade + dt * 1.5); continue; }
      if (f.drift) {
        f.x += f.dir * FOG.drift * dt;
        if (f.x > f.to) { f.x = f.to; f.dir = -1; }
        if (f.x < f.from) { f.x = f.from; f.dir = 1; }
      }
      if (lit.has(tileOf(f.x, f.z).join())) {
        f.gone = true;
        this.events.push({ type: 'gone', x: f.x, z: f.z });
        continue;
      }
      if (body && Math.hypot(body.pos.x - f.x, body.pos.z - f.z) < FOG.r + MOVE.radius && body.pos.y < FOG.hit) {
        const dx = body.pos.x - f.x, dz = body.pos.z - f.z, d = Math.hypot(dx, dz) || 1;
        this.events.push({ type: 'hit', dx: dx / d, dz: dz / d });
      }
    }
    // Reset runes: stepping on one puts its chamber's mirrors back.
    const here = body ? tileOf(body.pos.x, body.pos.z).join() : '';
    const rune = g.runes.find((q) => `${q.i},${q.j}` === here && body.grounded);
    if (rune && rune !== this.onRune) this.reset(rune);
    this.onRune = rune ?? null;
  }

  /** Puts a chamber's pivot mirrors and sleds back as they were. */
  reset(rune) {
    const g = this.g;
    const mirrors = g.mirrors.filter((m) => rune.room.has(`${m.i},${m.j}`) && m.kind !== m.home);
    const sleds = g.sleds.filter((s) => rune.room.has(s.home.join()) && (s.i !== s.home[0] || s.j !== s.home[1]));
    if (!mirrors.length && !sleds.length) return;
    for (const m of mirrors) { m.kind = m.home; m.swing = MIRROR.swing; }
    for (const s of sleds) this.#home(s);
    this.events.push({ type: 'reset', x: rune.x, z: rune.z });
  }

  /** Traces every lit lamp's beam: the points it bends at, the tiles it crosses, the gems it lights. */
  #beams() {
    const g = this.g, lit = new Set(), beams = [];
    for (const gem of g.gems) gem.was = gem.lit, gem.lit = false;
    for (const l of g.lamps) {
      if (!l.lit) continue;
      let [di, dj] = l.dir, i = l.i, j = l.j;
      const pts = [{ x: l.x + di * LAMP.half, z: l.z + dj * LAMP.half }];
      for (let n = 0; n < 200; n++) {
        i += di;
        j += dj;
        const ch = g.cell(i, j), { x, z } = tileAt(i, j);
        const door = g.doors.find((d) => d.i === i && d.j === j);
        if (ch === '#' || (door && door.open < 0.95) || LAMPS[ch] || ch === '^') { pts.push({ x: x - di * TILE / 2, z: z - dj * TILE / 2 }); break; }
        const gem = g.gems.find((q) => q.i === i && q.j === j);
        if (gem) { gem.lit = true; pts.push({ x: x - di * GEM.half, z: z - dj * GEM.half }); break; }
        lit.add(`${i},${j}`);
        const m = g.mirrors.find((q) => q.i === i && q.j === j), s = this.sledAt(i, j);
        if ((m && m.swing > 0) || s?.move) { pts.push({ x, z }); break; } // (a mirror on the move stops it)
        if (m || s) { pts.push({ x, z }); [di, dj] = reflect((m ?? s).kind, di, dj); }
      }
      beams.push({ lamp: l, pts });
    }
    for (const gem of g.gems) if (gem.lit && !gem.was) this.events.push({ type: 'gem', x: gem.x, z: gem.z });
    this.beams = beams;
    this.litTiles = lit;
  }

  /** All of a door's gems ablaze at once: it sinks open, for good. */
  #doors(dt) {
    for (const d of this.g.doors) {
      const mine = this.g.gems.filter((q) => q.door === d.id);
      if (!d.opened && mine.length && mine.every((q) => q.lit)) { d.opened = true; this.events.push({ type: 'door', x: d.x, z: d.z }); }
      d.open = dt === 0 ? (d.opened ? 1 : 0) : Math.min(1, d.open + (d.opened ? dt / DOOR.open : 0));
      d.solid.max[1] = WALL.solid - d.open * (WALL.solid + 1.2);
      d.solid.off = d.open > 0.98;
    }
  }

  /** Is she walking into the thing at (x, z), `half` wide? */
  #against(x, z, half, body, wish) {
    if (!body.grounded || body.pos.y > 1) return false;
    const dx = x - body.pos.x, dz = z - body.pos.z, near = half + MOVE.radius + 0.15;
    if (Math.max(Math.abs(dx), Math.abs(dz)) > near) return false;
    const w = Math.hypot(wish.x, wish.z), d = Math.hypot(dx, dz);
    return w > 0.5 && (wish.x * dx + wish.z * dz) / (w * d) > 0.6;
  }

  /** Which way she is leaning on sled s ([di, dj]), or null. */
  #leaning(s, body, wish) {
    if (!body.grounded || body.pos.y > SLED.tall + 0.3) return null;
    const { x, z } = tileAt(s.i, s.j), dx = x - body.pos.x, dz = z - body.pos.z, near = SLED.half + MOVE.radius + 0.12;
    const w = Math.hypot(wish.x, wish.z);
    if (w < 0.5) return null;
    const wx = wish.x / w, wz = wish.z / w;
    if (Math.abs(dz) < 0.75 && Math.abs(dx) < near && Math.abs(dx) > SLED.half && wx * Math.sign(dx) > 0.75) return [Math.sign(dx), 0];
    if (Math.abs(dx) < 0.75 && Math.abs(dz) < near && Math.abs(dz) > SLED.half && wz * Math.sign(dz) > 0.75) return [0, Math.sign(dz)];
    return null;
  }

  #home(s) {
    [s.i, s.j] = s.home;
    s.move = null;
    s.lean = null;
    s.solid.delta = [0, 0, 0];
    const { x, z } = tileAt(s.i, s.j);
    this.#place(s, x, z);
  }

  #place(s, x, z) {
    s.solid.min = [x - SLED.half, 0, z - SLED.half];
    s.solid.max = [x + SLED.half, MIRROR.solid, z + SLED.half];
  }
}
