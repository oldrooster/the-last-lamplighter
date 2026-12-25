// The Misty Ascent: up the cliff beside the great waterfall, seen from the side. Rock ledges like a
// stair, mossy ones that crumble, wet ones that are slippery, and spray off the falls that pushes
// her back. Real physics throughout.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, CourseSim, CRUMBLE, gustAt } from '../src/course.js';
import { GUST } from '../src/bridges.js';
import { Body, MOVE, toWorld, toLocal, turn } from '../src/physics.js';
import level from '../src/levels/mistyAscent.js';
const LEVEL = level;
import goat from '../src/levels/goatPath.js';

const DT = 1 / 120;
const c = buildCourse(level);
const frame = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });
const middle = (s) => toWorld(frame(s), (s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2);
const standOn = (s) => { const b = new Body(), [x, z] = middle(s); b.place(x, s.max[1] + 0.05, z); return b; };

/** A solid's top, and where it covers along the cliff (world z), across the path. */
const span = (s) => { const [, z0] = toWorld(frame(s), 0, s.min[2]), [, z1] = toWorld(frame(s), 0, s.max[2]); return [Math.min(z0, z1), Math.max(z0, z1)]; };
/** Runs along the stretch ending at `from` towards `to`, jumping (twice, if `double`). Lands on top of `to`? */
function springUp(c, from, to, double) {
  MOVE.airJumps = double ? 1 : 0;
  const f = frame(from), [fx, fz] = turn(f.yaw, 0, -1), b = new Body(), [sx, sz] = toWorld(f, 0, from.min[2] + 1.2);
  b.place(sx, from.max[1] + 0.05, sz);
  for (let t = 0; t < 0.2; t += DT) b.step(DT, { x: 0, z: 0 }, c);
  let jumps = 0, top = -Infinity;
  for (let t = 0; t < 3; t += DT) {
    const lz = toLocal(f, b.pos.x, b.pos.z)[1];
    if (jumps === 0 && b.grounded && lz < from.min[2] + 0.35) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    b.step(DT, { x: fx, z: fz }, c);
    top = Math.max(top, b.pos.y);
    if (jumps && b.grounded && t > 0.3) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - to.max[1]) < 0.12;
}
for (const level of [LEVEL, goat]) {
  const c = buildCourse(level);
  test(`${level.name}: the climb zig-zags a long way up, a fair stair at a time, with lots of double jumps`, () => {
    assert.ok(c.finish.y > 35, `the top is only ${c.finish.y} m up`);
    for (const p of level.pieces.filter((q) => 'ledges' in q)) {
      assert.ok((p.rise ?? 1) <= (p.high ? 3.4 : 1.3) && (p.gap ?? 1) <= 1.6, JSON.stringify(p));
    }
    assert.ok(c.side && c.zig, 'it is seen from the side, and zig-zags');
    const turns = level.pieces.filter((q) => 'turnback' in q).length, high = level.pieces.filter((q) => q.high).length;
    assert.ok(turns >= 5 && turns % 2 === 0, `${turns} switchbacks (an even number: the top runs the same way as the foot)`);
    assert.ok(turns + high >= 8, 'lots of double jumps');
    // Every stretch runs back over the one below it: the climb stays within one width of cliff.
    const zs = c.spine.map((p) => p.z);
    assert.ok(Math.max(...zs) - Math.min(...zs) < 40, `the climb wanders ${Math.max(...zs) - Math.min(...zs)} m along the cliff`);
  });

  test(`${level.name}: each stretch leaves room under it for Wren on the one below`, () => {
    const rock = c.solids.filter((s) => s.kind === 'box' && !s.hidden);
    for (const a of rock) for (const b of rock) {
      if (a === b || b.max[1] <= a.max[1]) continue;
      const [a0, a1] = span(a), [b0, b1] = span(b);
      if (Math.min(a1, b1) - Math.max(a0, b0) < 0.3) continue; // (not one above the other)
      const room = b.min[1] - a.max[1];
      if (room <= 0) continue; // (a column standing on the stretch below, or a ledge stepping up)
      assert.ok(room >= 2.4, `only ${room.toFixed(2)} m between a stretch at ${a.max[1].toFixed(1)} m and one above it at ${b.max[1].toFixed(1)} m`);
    }
  });

  test(`${level.name}: each switchback column takes the Boots’ double jump: one jump falls short`, () => {
    assert.ok(c.turns.length >= 6, `${c.turns.length} columns`);
    for (const { col, before } of c.turns) {
      assert.equal(springUp(c, before, col, false), false, `the column at ${col.max[1].toFixed(1)} m can be reached with one jump`);
      assert.equal(springUp(c, before, col, true), true, `the column at ${col.max[1].toFixed(1)} m can't be reached with two`);
    }
  });
}

test('a mossy ledge crumbles soon after she lands on it, and comes back later', () => {
  const s = c.solids.find((q) => q.look === 'moss'), sim = new CourseSim(c), b = standOn(s);
  for (let t = 0; t < CRUMBLE.shake * 0.5; t += DT) { sim.update(DT, b); b.step(DT, { x: 0, z: 0 }, c); }
  assert.ok(b.grounded && !s.off, 'it went straight away');
  for (let t = 0; t < CRUMBLE.shake + CRUMBLE.fall; t += DT) { sim.update(DT, b); b.step(DT, { x: 0, z: 0 }, c); }
  assert.ok(s.off && b.pos.y < s.crumble.home - 1, 'it never gave way under her');
  for (let t = 0; t < CRUMBLE.back; t += DT) sim.update(DT, null);
  assert.ok(!s.off && s.max[1] === s.crumble.home, 'it never came back');
});

test('wet rock is slippery: running then letting go, she slides much further than on dry rock', () => {
  const slide = (s) => {
    const b = standOn(s), f = frame(s), [fx, fz] = turn(f.yaw, 0, -1);
    const [x, z] = toWorld(f, 0, s.max[2] - 0.2);
    b.place(x, s.max[1] + 0.05, z);
    for (let t = 0; t < 0.6; t += DT) b.step(DT, { x: fx, z: fz }, c);
    const at = toLocal(f, b.pos.x, b.pos.z)[1];
    for (let t = 0; t < 1.5; t += DT) b.step(DT, { x: 0, z: 0 }, c);
    return at - toLocal(f, b.pos.x, b.pos.z)[1];
  };
  const wet = c.solids.find((q) => q.slick && q.look === 'path'), dry = c.solids.find((q) => q.look === 'path' && !q.slick && q.max[2] - q.min[2] > 5);
  assert.ok(slide(wet) > slide(dry) * 2.5, `wet ${slide(wet).toFixed(2)} m, dry ${slide(dry).toFixed(2)} m`);
});

test('spray off the falls is warned of, then pushes her back the way she came', () => {
  const g = c.sprays[0];
  const warn = gustAt(g, g.every - g.phase + GUST.warn * 0.5);
  assert.ok(warn.warn > 0 && warn.blow === 0, 'no warning before the spray');
  const sim = new CourseSim(c), b = new Body(), [x, z] = toWorld(g.f, 0, -g.len / 2);
  const y = c.spine.find((q) => q.dist >= g.from + g.len / 2).y;
  const floor = c.solids.find((s) => s.o && Math.abs(s.max[1] - y) < 0.3 && Math.abs(toLocal(frame(s), x, z)[1] - (s.min[2] + s.max[2]) / 2) < (s.max[2] - s.min[2]) / 2 && toLocal(frame(s), x, z)[0] > s.min[0]);
  b.place(x, floor.max[1] + 0.05, z);
  const start = toLocal(g.f, x, z)[1];
  let warned = false;
  for (let t = 0; t < g.every + GUST.warn + GUST.blow + 1; t += DT) {
    sim.update(DT, b);
    b.step(DT, { x: 0, z: 0 }, c);
    if (sim.events.splice(0).some((e) => e.type === 'gust')) warned = true;
  }
  assert.ok(warned, 'no warning event, for the sound');
  assert.ok(toLocal(g.f, b.pos.x, b.pos.z)[1] - start > 1, 'it never pushed her back');
});

test('the climb’s secret ember is hidden round the far side of a column, behind falling water: two jumps reach it', () => {
  assert.ok(c.secret.behindWater, 'no water in front of it');
  const ledge = c.solids.find((s) => s.look === 'ledge'), f = frame(ledge);
  // The column she jumps from: the one whose top is just below the ledge, nearest it.
  const col = c.solids.filter((s) => s.min[1] < s.max[1] - 3 && s.max[1] < ledge.max[1]).sort((p, q) => q.max[1] - p.max[1])
    .find((s) => Math.hypot(...[0, 1].map((k) => toWorld(frame(s), 0, (s.min[2] + s.max[2]) / 2)[k] - toWorld(f, 0, (ledge.min[2] + ledge.max[2]) / 2)[k])) < 9);
  assert.ok(col, 'no column beside the secret ledge');
  const reach = (double) => {
    MOVE.airJumps = double ? 1 : 0;
    const b = new Body(), [fx, fz] = turn(f.yaw, 0, -1), [sx, sz] = toWorld(f, 0, 2.6);
    b.place(sx, col.max[1] + 0.05, sz);
    for (let t = 0; t < 0.2; t += DT) b.step(DT, { x: 0, z: 0 }, c);
    let jumps = 0;
    for (let t = 0; t < 3; t += DT) {
      const lz = toLocal(f, b.pos.x, b.pos.z)[1];
      if (jumps === 0 && b.grounded && lz < 0.35) { b.pressJump(); jumps = 1; }
      else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
      b.step(DT, lz < ledge.max[2] - 1 && jumps ? { x: 0, z: 0 } : { x: fx, z: fz }, c);
      if (jumps && b.grounded && t > 0.3) break;
    }
    MOVE.airJumps = 0;
    return b.grounded && Math.abs(b.pos.y - ledge.max[1]) < 0.12;
  };
  assert.equal(reach(false), false, 'one jump reaches it');
  assert.equal(reach(true), true, 'two jumps don’t reach it');
});
