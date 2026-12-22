// The Lost Temple: stones slide when pushed, fill pits, hold plates; doors open; the button's
// door shuts again; sand swallows her; the raft carries her; runes reset a room. And the whole
// temple can be solved with the real physics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTemple, TempleSim, tileAt, tileOf, TIMER, PILLAR, MAP } from '../src/templeWorld.js';
import { Body, MOVE } from '../src/physics.js';
const DT = 1 / 120;
function play(steps, { log = false } = {}) {
  const T = buildTemple(), sim = new TempleSim(T), body = new Body();
  body.place(T.start.x, 0.05, T.start.z);
  let time = 0, falls = 0, hits = 0;
  const tick = (wish) => { sim.update(DT, body, wish); body.step(DT, wish, sim.world); time += DT; hits += sim.events.filter((e) => e.type === 'hit').length; sim.events.length = 0; if (body.pos.y < -3 || (sim.inSand(body))) { falls++; throw new Error(`fell at ${tileOf(body.pos.x, body.pos.z)} t=${time.toFixed(1)}`); } };
  const free = (i, j) => { const ch = T.cell(i, j); if ('#<>'.includes(ch) || ch === '^' || ch === '~' || ch === '=') return false; if (ch === '_' && !T.pits.find((p) => p.i === i && p.j === j).filled) return false; if ('ABDEGT'.includes(ch) && T.doors.find((d) => d.i === i && d.j === j).open < 0.99) return false; if (sim.blockAt(i, j)) return false; if (ch === 'R' && T.rafts.some((r) => tileOf(r.a.x, r.a.z).join() === `${i},${j}` && r.at > 0.01)) return false; return true; };
  function path(from, to) {
    const key = (p) => p.join(), prev = new Map([[key(from), null]]), q = [from];
    while (q.length) { const c = q.shift(); if (key(c) === key(to)) break; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + di, c[1] + dj]; if (!prev.has(key(n)) && (free(...n) || key(n) === key(to))) { prev.set(key(n), c); q.push(n); } } }
    if (!prev.has(key(to))) throw new Error(`no way from ${from} to ${to}`);
    const out = []; for (let c = to; c; c = prev.get(key(c))) out.unshift(c); return out;
  }
  function walkTo(i, j) {
    for (const [ti, tj] of path(tileOf(body.pos.x, body.pos.z), [i, j]).slice(1)) {
      const { x, z } = tileAt(ti, tj);
      for (let n = 0; n < 600; n++) { const dx = x - body.pos.x, dz = z - body.pos.z, d = Math.hypot(dx, dz); if (d < 0.25) break; const k = Math.min(1, d * 1.5); tick({ x: (dx / d) * k, z: (dz / d) * k }); }
    }
  }
  function push(i, j, di, dj, times = 1) {
    // stand behind block at (i, j), then push it `times` tiles.
    for (let n = 0; n < times; n++) {
      walkTo(i - di + n * di, j - dj + n * dj);
      const b = sim.blockAt(i + n * di, j + n * dj); if (!b) throw new Error(`no block at ${i + n * di},${j + n * dj}`);
      let k = 0; while ((b.i !== i + (n + 1) * di || b.j !== j + (n + 1) * dj || b.move) && k++ < 400) tick({ x: di, z: dj });
      if (k >= 400) throw new Error(`could not push ${i + n * di},${j + n * dj}: body ${body.pos.x.toFixed(2)},${body.pos.z.toFixed(2)} y${body.pos.y.toFixed(2)} on ${body.on?.look} blocks ${T.blocks.map((q) => [q.i, q.j, q.sunk ? "s" : "", q.move ? "m" : ""].join(":")).join(" ")}`);
      for (let w = 0; w < 6; w++) tick({ x: 0, z: 0 });
    }
  }
  const wait = (s) => { for (let k = 0; k < s * 120; k++) tick({ x: 0, z: 0 }); };
  const api = { T, sim, body, walkTo, push, wait, tick, get time() { return time; } };
  steps(api);
  return { time, T, sim, body, hits };
}
// (the rafts by the row they start on)
const raftOn = (T, j) => T.rafts.find((r) => tileOf(r.a.x, r.a.z)[1] === j);
const ride = (T, tick, j) => { const r = raftOn(T, j); for (let k = 0; k < 6 * 120 && r.at < 1; k++) tick({ x: 0, z: 0 }); };
const SOLUTION = ({ T, walkTo, push, wait, tick }) => {
  push(3, 62, 0, -1, 2); // room 1: the block onto the plate
  wait(1);
  push(5, 54, 0, -1, 2); // room 2: into the first pit row (52)
  push(3, 55, 1, 0, 2); // the second block across...
  push(5, 55, 0, -1, 4); // ...and up, over the filled pit, into the second pit row (51)
  walkTo(5, 50);
  walkTo(1, 50); walkTo(9, 50); walkTo(5, 48);
  push(3, 43, -1, 0, 1); push(2, 43, 0, -1, 2); // room 3: left block onto its plate
  push(7, 43, 1, 0, 1); push(8, 43, 0, -1, 2); // right block
  wait(1);
  walkTo(5, 39); walkTo(5, 38);
  walkTo(1, 36); wait(0.95); // the button
  walkTo(5, 30); // run for the door
  walkTo(5, 28); walkTo(5, 27); // on to the raft
  ride(T, tick, 27);
  walkTo(5, 23);
  push(4, 23, -1, 0, 3); // room 5: the block onto the plate
  wait(1);
  walkTo(5, 20); // room 6, the dart hall: two stones fill the two-deep pit...
  push(4, 18, 0, -1, 2);
  push(6, 18, -1, 0, 2);
  push(4, 18, 0, -1, 3);
  walkTo(8, 14); // ...across, round the third stone (over the trap tiles)...
  push(7, 14, -1, 0, 5); // ...and push it all the way along onto the plate.
  wait(1);
  walkTo(5, 10); // room 7: the button, the raft, the darts, the door
  walkTo(1, 9);
  walkTo(5, 8);
  ride(T, tick, 8);
  walkTo(5, 1);
};

test('every row of the map is the same width, with one start and one great lantern', () => {
  assert.ok(MAP.every((r) => r.length === MAP[0].length));
  const all = MAP.join('');
  assert.equal(all.split('S').length - 1, 1);
  assert.equal(all.split('F').length - 1, 1);
});

test('the whole temple can be solved, pushing the stones with the real physics', () => {
  const r = play(SOLUTION);
  const fin = r.T.finish;
  assert.ok(Math.hypot(r.body.pos.x - fin.x, r.body.pos.z - fin.z) < 1.9, 'she never reached the great lantern');
  assert.equal(r.hits, 0, 'a dart hit her, keeping moving');
  console.log(`  solved the temple in ${r.time.toFixed(1)} s`);
});

test('a stone slides one tile per push, and will not go through a wall or onto sand', () => {
  play(({ T, sim, push, walkTo, tick }) => {
    const b = T.blocks.find((q) => q.home.join() === '3,62');
    push(3, 62, 0, -1, 2);
    assert.deepEqual([b.i, b.j], [3, 60]);
    for (let k = 0; k < 240; k++) tick({ x: 0, z: -1 }); // into the wall behind it: nothing
    assert.deepEqual([b.i, b.j], [3, 60]);
    assert.equal(sim.canTake(3, 6), false, 'a stone can slide onto the sand');
  });
});

test('a stone pushed into a pit fills it: she can walk across where it went in', () => {
  play(({ T, sim, push, walkTo, wait }) => {
    push(3, 62, 0, -1, 2);
    wait(1);
    walkTo(5, 58); // (through door A)
    push(5, 54, 0, -1, 2);
    assert.ok(T.pits.find((p) => p.i === 5 && p.j === 52).filled, 'the pit is not filled');
    assert.equal(sim.groundAt(10, 104), 0);
    assert.equal(sim.groundAt(10, 102) < -10, true, 'the second pit row is not still a pit');
  });
});

test('the button opens its door for a while, then it shuts again', () => {
  const T = buildTemple(), sim = new TempleSim(T), body = new Body(), btn = T.buttons[0], door = T.doors.find((d) => d.id === 'T');
  const { x, z } = tileAt(btn.i, btn.j);
  body.place(x, 0.05, z);
  for (let k = 0; k < 120; k++) { sim.update(DT, body, { x: 0, z: 0 }); body.step(DT, { x: 0, z: 0 }, sim.world); }
  assert.equal(door.open, 1, 'the door did not open');
  body.place(x + 4, 0.05, z);
  for (let k = 0; k < (TIMER + 1) * 120; k++) { sim.update(DT, body, { x: 0, z: 0 }); body.step(DT, { x: 0, z: 0 }, sim.world); }
  assert.equal(door.open, 0, 'the door did not shut');
});

test('standing in the sand, she sinks; the raft carries her across, and comes back for her', () => {
  const T = buildTemple(), sim = new TempleSim(T), body = new Body();
  body.place(4, 0.05, 12);
  for (let k = 0; k < 30; k++) { sim.update(DT, body, { x: 0, z: 0 }); body.step(DT, { x: 0, z: 0 }, sim.world); }
  assert.ok(sim.inSand(body), 'the sand does not catch her');
  // On the raft:
  const r = raftOn(T, 27);
  body.place(r.a.x, 0.1, r.a.z);
  for (let k = 0; k < 8 * 120; k++) { sim.update(DT, body, { x: 0, z: 0 }); body.step(DT, { x: 0, z: 0 }, sim.world); }
  assert.equal(r.at, 1, 'the raft did not cross');
  assert.ok(Math.hypot(body.pos.x - r.b.x, body.pos.z - r.b.z) < 0.6 && body.on === r.solid, 'she did not ride it across');
  // Back at the near shore (say she fell and went back to the lantern): it comes over for her.
  body.place(r.a.x, 0.05, r.a.z + 2);
  for (let k = 0; k < 8 * 120; k++) { sim.update(DT, body, { x: 0, z: 0 }); body.step(DT, { x: 0, z: 0 }, sim.world); }
  assert.equal(r.at, 0, 'the raft never came back for her');
});

test('a reset rune sends its own room’s stones home (and empties their pits), and no other room’s', () => {
  play(({ T, sim, push, walkTo, wait }) => {
    push(3, 62, 0, -1, 2);
    wait(1);
    walkTo(5, 58);
    push(5, 54, 0, -1, 2); // into the pit
    push(3, 55, 1, 0, 1);
    walkTo(8, 57); // the rune
    const homeB = T.blocks.filter((b) => [54, 55].includes(b.home[1]));
    assert.ok(homeB.every((b) => b.i === b.home[0] && b.j === b.home[1] && !b.sunk), 'room two’s stones are not home');
    assert.ok(!T.pits.some((p) => p.filled), 'a pit is still filled');
    assert.deepEqual([T.blocks.find((q) => q.home.join() === '3,62').i, T.blocks.find((q) => q.home.join() === '3,62').j], [3, 60], 'room one’s stone moved');
  });
});

test('she can only jump in the pillar’s room: nowhere near a pit or the sand', () => {
  const T = buildTemple();
  assert.ok(T.canJumpAt(T.secret.x - 2, T.secret.z), 'she can’t jump beside the pillar');
  for (const p of T.pits) assert.ok(!T.canJumpAt(...Object.values(tileAt(p.i, p.j))) && !T.canJumpAt(tileAt(p.i, p.j).x, tileAt(p.i, p.j).z + 2), 'she can jump by a pit');
  for (const r of T.rafts) assert.ok(!T.canJumpAt(r.a.x, r.a.z + 2), 'she can jump by the sand');
  assert.ok(!T.canJumpAt(T.start.x, T.start.z));
});

test('the secret ember is on a pillar too tall for one jump, but in reach of two', () => {
  const h1 = MOVE.jump ** 2 / (2 * MOVE.gravity), h2 = h1 + MOVE.jump2 ** 2 / (2 * MOVE.gravity);
  assert.ok(h1 < PILLAR - 0.2 && h2 > PILLAR + 0.3, `one jump ${h1.toFixed(2)} m, two ${h2.toFixed(2)} m, pillar ${PILLAR} m`);
  // ...and no stone can be pushed next to it to climb on.
  const T = buildTemple(), [i, j] = tileOf(T.secret.x, T.secret.z);
  const room = new Set(); const todo = [[i - 1, j]];
  while (todo.length) { const [a, b] = todo.pop(), k = `${a},${b}`; if (room.has(k) || '#ABDEGT'.includes(T.cell(a, b)) || T.cell(a, b) === '^') continue; room.add(k); todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
  assert.ok(!T.blocks.some((b) => room.has(b.home.join())), 'there is a stone in the pillar’s room');
});

test('a trap tile fires a dart along its row: it hits her if she waits there, and a stone stops it', () => {
  const T = buildTemple(), sim = new TempleSim(T), body = new Body();
  const trap = T.traps.find((t) => t.j === 13 && t.i === 6), { x, z } = tileAt(trap.i, trap.j);
  body.place(x, 0.05, z);
  let hit = false;
  for (let k = 0; k < 3 * 120 && !hit; k++) { sim.update(DT, body, { x: 0, z: 0 }); body.step(DT, { x: 0, z: 0 }, sim.world); hit = sim.events.some((e) => e.type === 'hit'); }
  assert.ok(hit, 'standing on the trap, no dart hit her');
  // A stone in the row, between the slot and her: the dart stops at it.
  const sim2 = new TempleSim(T), body2 = new Body(), stone = T.blocks.find((b) => b.home.join() === '7,14');
  stone.j = 13; stone.i = 3;
  body2.place(x, 0.05, z);
  let hit2 = false, thunk = false;
  for (let k = 0; k < 3 * 120; k++) { sim2.update(DT, body2, { x: 0, z: 0 }); body2.step(DT, { x: 0, z: 0 }, sim2.world); hit2 ||= sim2.events.some((e) => e.type === 'hit'); thunk ||= sim2.events.some((e) => e.type === 'thunk'); sim2.events.length = 0; }
  assert.ok(!hit2 && thunk, 'the stone did not stop the dart');
});

test('stones won’t slide onto trap tiles', () => {
  const T = buildTemple(), sim = new TempleSim(T);
  for (const tr of T.traps) assert.equal(sim.canTake(tr.i, tr.j), false);
});
