// The Misty Ascent: up the cliff beside the great waterfall, seen from the side. Rock ledges like a
// stair, mossy ones that crumble, wet ones that are slippery, and spray off the falls that pushes
// her back. Real physics throughout.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, CourseSim, CRUMBLE, gustAt } from '../src/course.js';
import { GUST } from '../src/bridges.js';
import { Body, MOVE, toWorld, toLocal, turn } from '../src/physics.js';
import level from '../src/levels/mistyAscent.js';

const DT = 1 / 120;
const c = buildCourse(level);
const frame = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });
const middle = (s) => toWorld(frame(s), (s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2);
const standOn = (s) => { const b = new Body(), [x, z] = middle(s); b.place(x, s.max[1] + 0.05, z); return b; };

test('the climb goes a long way up, a fair stair at a time', () => {
  assert.ok(c.finish.y > 25, `the top is only ${c.finish.y} m up`);
  for (const p of level.pieces.filter((q) => 'ledges' in q)) {
    assert.ok((p.rise ?? 1) <= 1.3 && (p.gap ?? 1) <= 1.6, JSON.stringify(p));
  }
  assert.ok(c.side, 'it is seen from the side');
});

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
  const floor = c.solids.find((s) => s.o && Math.abs(toLocal(frame(s), x, z)[1] - (s.min[2] + s.max[2]) / 2) < (s.max[2] - s.min[2]) / 2 && toLocal(frame(s), x, z)[0] > s.min[0]);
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

/** From the path (i = 0) or secret ledge i - 1, runs at ledge i and jumps. Lands on it? */
const ledges = c.solids.filter((s) => s.look === 'ledge'), lf = ledges.length ? frame(ledges[0]) : null;
function leap(i, double) {
  MOVE.airJumps = double ? 1 : 0;
  const b = new Body(), from = ledges[i - 1], to = ledges[i];
  const startZ = from ? from.max[2] - 0.4 : to.max[2] + 4, [sx, sz] = toWorld(lf, 0, startZ);
  b.place(sx, (from ? from.max[1] : c.spine.find((s) => Math.hypot(s.x - sx, s.z - sz) < 2).y) + 0.05, sz);
  for (let t = 0; t < 0.3; t += DT) b.step(DT, { x: 0, z: 0 }, c);
  const edge = from ? from.min[2] : to.max[2], [fx, fz] = turn(lf.yaw, 0, -1);
  let jumps = 0;
  for (let t = 0; t < 4; t += DT) {
    const lz = toLocal(lf, b.pos.x, b.pos.z)[1];
    if (jumps === 0 && b.grounded && lz < edge + (from ? 0.5 : 2.4)) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    b.step(DT, lz < to.max[2] - 0.6 && jumps ? { x: 0, z: 0 } : { x: fx, z: fz }, c);
    if (jumps && b.grounded && t > 0.4) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - to.max[1]) < 0.12;
}

test('the climb’s secret ember is up a stair of high ledges, each needing the Boots’ double jump', () => {
  assert.ok(ledges.length >= 2);
  for (let i = 0; i < ledges.length; i++) {
    assert.ok(!leap(i, false), `ledge ${i + 1} can be reached with one jump`);
    assert.ok(leap(i, true), `ledge ${i + 1} cannot be reached with a double jump`);
  }
});
