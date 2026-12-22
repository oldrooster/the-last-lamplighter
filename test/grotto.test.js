// The Hidden Grotto: lamps light when she walks up to them, mirrors turn when she leans on them
// and bend the beams, sleds slide, gems open their doors, light melts the fog, runes reset a
// chamber. And the whole grotto can be solved with the real physics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGrotto, GrottoSim, tileAt, tileOf, reflect, PILLAR, MAP } from '../src/grottoWorld.js';
import { Body, MOVE } from '../src/physics.js';
const DT = 1 / 120;

function play(steps) {
  const G = buildGrotto(), sim = new GrottoSim(G), body = new Body();
  body.place(G.start.x, 0.05, G.start.z);
  let time = 0, hits = 0;
  const tick = (wish) => {
    sim.update(DT, body, wish);
    body.step(DT, wish, sim.world);
    time += DT;
    hits += sim.events.filter((e) => e.type === 'hit').length;
    sim.events.length = 0;
  };
  const fogAt = (i, j) => G.fogs.some((f) => !f.gone && tileOf(f.x, f.z).join() === `${i},${j}`);
  const free = (i, j) => {
    const ch = G.cell(i, j);
    if ('#^N<>abdeg'.includes(ch) || G.mirrors.some((m) => m.i === i && m.j === j) || sim.sledAt(i, j) || fogAt(i, j)) return false;
    const d = G.doors.find((q) => q.i === i && q.j === j);
    return !d || d.open > 0.99;
  };
  function path(from, to) {
    const key = (p) => p.join(), prev = new Map([[key(from), null]]), q = [from];
    while (q.length) {
      const c = q.shift();
      if (key(c) === key(to)) break;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = [c[0] + di, c[1] + dj];
        if (!prev.has(key(n)) && free(...n)) { prev.set(key(n), c); q.push(n); }
      }
    }
    if (!prev.has(key(to))) throw new Error(`no way from ${from} to ${to}`);
    const out = [];
    for (let c = to; c; c = prev.get(key(c))) out.unshift(c);
    return out;
  }
  function walkTo(i, j) {
    for (const [ti, tj] of path(tileOf(body.pos.x, body.pos.z), [i, j]).slice(1)) {
      const { x, z } = tileAt(ti, tj);
      for (let n = 0; n < 600; n++) {
        const dx = x - body.pos.x, dz = z - body.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.25) break;
        const k = Math.min(1, d * 1.5);
        tick({ x: (dx / d) * k, z: (dz / d) * k });
      }
    }
  }
  /** Lean on the pivot mirror at (i, j) from the side (di, dj) points away from, till it turns. */
  function turn(i, j, di, dj) {
    walkTo(i - di, j - dj);
    const m = G.mirrors.find((q) => q.i === i && q.j === j), was = m.kind;
    let k = 0;
    while (m.kind === was && k++ < 240) tick({ x: di, z: dj });
    if (m.kind === was) throw new Error(`could not turn the mirror at ${i},${j}`);
    for (let n = 0; n < 30; n++) tick({ x: -di * 0.4, z: -dj * 0.4 }); // (step back off it)
    wait(0.4);
  }
  function push(i, j, di, dj, times = 1) {
    for (let n = 0; n < times; n++) {
      const si = i + n * di, sj = j + n * dj;
      walkTo(si - di, sj - dj);
      const s = sim.sledAt(si, sj);
      if (!s) throw new Error(`no sled at ${si},${sj}`);
      let k = 0;
      while ((s.i !== si + di || s.j !== sj + dj || s.move) && k++ < 400) tick({ x: di, z: dj });
      if (k >= 400) throw new Error(`could not push the sled at ${si},${sj}`);
      for (let w = 0; w < 6; w++) tick({ x: 0, z: 0 });
    }
  }
  const wait = (s) => { for (let k = 0; k < s * 120; k++) tick({ x: 0, z: 0 }); };
  steps({ G, sim, body, walkTo, turn, push, wait, tick });
  return { time, G, sim, body, hits };
}
const door = (G, id) => G.doors.find((d) => d.id === id);

const SOLUTION = ({ G, walkTo, turn, push, wait }) => {
  // 1: light the lamp, turn its mirror to the gem.
  walkTo(5, 46);
  turn(5, 43, 0, -1);
  wait(1);
  assert.ok(door(G, 'A').opened, 'door A');
  // 2: light the lamp; the first mirror up, melting the fog; then the far mirror to the gem.
  walkTo(1, 39);
  turn(7, 38, 1, 0);
  wait(0.5);
  turn(7, 33, 0, -1);
  wait(1);
  assert.ok(door(G, 'B').opened, 'door B');
  // 3: light the lamp, let the drifting fog melt in its beam, push the sled into it.
  walkTo(5, 31);
  wait(5);
  push(2, 25, 1, 0, 3);
  wait(1);
  assert.ok(door(G, 'D').opened, 'door D');
  // 4: light both lamps, turn the pivot east, push the sled west.
  walkTo(3, 22);
  walkTo(8, 19);
  wait(4);
  turn(3, 14, 0, -1);
  push(4, 19, -1, 0, 3);
  wait(1);
  assert.ok(door(G, 'E').opened, 'door E');
  // 5: light the lamp, turn the near mirror up (melting the fog), push the sled to the top of
  // its passage, and turn the far mirror back down onto it.
  walkTo(1, 9);
  turn(8, 10, 1, 0);
  wait(0.5);
  push(4, 8, 0, -1, 4);
  turn(8, 4, 0, -1);
  wait(1);
  assert.ok(door(G, 'G').opened, 'door G');
  walkTo(5, 1);
};

test('every row of the map is the same width, with one start and one lantern', () => {
  assert.ok(MAP.every((r) => r.length === MAP[0].length));
  assert.equal(MAP.join('').split('S').length - 1, 1);
  assert.equal(MAP.join('').split('F').length - 1, 1);
});

test('a mirror bends the beam a quarter turn: / and \\ each way', () => {
  assert.deepEqual(reflect('/', 0, -1), [1, -0]);
  assert.deepEqual(reflect('\\', 0, -1), [-1, 0]);
  assert.deepEqual(reflect('/', 1, 0), [-0, -1]);
  assert.deepEqual(reflect('\\', 1, 0), [0, 1]);
});

test('with every lamp lit and nothing touched, no door opens', () => {
  const G = buildGrotto(), sim = new GrottoSim(G);
  for (const l of G.lamps) l.lit = true;
  for (let k = 0; k < 240; k++) sim.update(DT, null, null);
  assert.deepEqual(G.doors.filter((d) => d.opened).map((d) => d.id), []);
});

test('the whole grotto can be solved with the real physics, without touching the fog', () => {
  const { time, body, G, hits } = play(SOLUTION);
  assert.ok(Math.hypot(body.pos.x - G.finish.x, body.pos.z - G.finish.z) < 1.5);
  assert.equal(hits, 0);
  assert.ok(time < 170 * 0.8, `took ${time.toFixed(1)} s`);
});

test('walking up to a lamp lights it, and its beam runs until something stops it', () => {
  play(({ G, sim, walkTo, wait }) => {
    const l = G.lamps.find((q) => q.i === 5 && q.j === 45);
    assert.ok(!l.lit);
    walkTo(5, 46);
    wait(0.1);
    assert.ok(l.lit);
    const pts = sim.beams.find((b) => b.lamp === l).pts;
    assert.deepEqual(tileOf(pts[1].x, pts[1].z), [5, 43]); // (bends at the mirror...)
    assert.ok(Math.abs(pts.at(-1).x - tileAt(9, 43).x - 1) < 0.01); // (...and stops at the east wall)
  });
});

test('a mirror turns once per push: she has to step back to turn it again', () => {
  play(({ G, walkTo, tick }) => {
    const m = G.mirrors.find((q) => q.i === 5 && q.j === 43);
    walkTo(5, 44);
    for (let k = 0; k < 240; k++) tick({ x: 0, z: -1 });
    assert.equal(m.kind, '\\');
  });
});

test('touching fog hurts; a beam melts it for good', () => {
  play(({ G, sim, body, walkTo, wait, tick }) => {
    // (open the way to the second chamber first)
    walkTo(5, 46);
    const m = G.mirrors.find((q) => q.i === 5 && q.j === 43);
    m.kind = '\\';
    wait(2);
    const fog = G.fogs.find((f) => f.i === 7 && f.j === 35);
    walkTo(7, 36);
    let hit = false;
    for (let k = 0; k < 120 && !hit; k++) { sim.update(DT, body, { x: 0, z: -1 }); hit = sim.events.some((e) => e.type === 'hit'); sim.events.length = 0; body.step(DT, { x: 0, z: -1 }, sim.world); }
    assert.ok(hit, 'the fog didn’t hurt');
    G.lamps.find((q) => q.i === 1 && q.j === 38).lit = true;
    G.mirrors.find((q) => q.i === 7 && q.j === 38).kind = '/';
    tick({ x: 0, z: 0 });
    assert.ok(fog.gone);
  });
});

test('a sled slides a tile per push, and not into a wall', () => {
  play(({ G, sim, push, walkTo, tick }) => {
    const s = G.sleds.find((q) => q.home.join() === '4,8');
    // (straight to the last chamber)
    for (const d of G.doors) d.opened = true;
    for (const f of G.fogs) f.gone = true;
    tick({ x: 0, z: 0 });
    for (let k = 0; k < 120; k++) tick({ x: 0, z: 0 });
    push(4, 8, 0, -1, 4);
    assert.deepEqual([s.i, s.j], [4, 4]);
    walkTo(4, 5);
    for (let k = 0; k < 240; k++) tick({ x: 0, z: -1 });
    assert.deepEqual([s.i, s.j], [4, 4]);
  });
});

test('a reset rune puts its own chamber’s mirrors and sleds back, and no other’s', () => {
  const G = buildGrotto(), sim = new GrottoSim(G);
  const near = G.mirrors.find((m) => m.i === 8 && m.j === 10), far = G.mirrors.find((m) => m.i === 5 && m.j === 43);
  near.kind = far.kind = '/';
  const s = G.sleds.find((q) => q.home.join() === '4,8');
  s.j = 5;
  sim.reset(G.runes.find((r) => r.j === 11));
  assert.equal(near.kind, '\\');
  assert.deepEqual([s.i, s.j], [4, 8]);
  assert.equal(far.kind, '/');
});

test('the secret ember is on a pillar too tall for one jump, but in reach of two', () => {
  const h1 = MOVE.jump ** 2 / (2 * MOVE.gravity), h2 = h1 + MOVE.jump2 ** 2 / (2 * MOVE.gravity);
  assert.ok(h1 < PILLAR - 0.2 && h2 > PILLAR + 0.3, `one jump ${h1.toFixed(2)} m, two ${h2.toFixed(2)} m, pillar ${PILLAR} m`);
});
