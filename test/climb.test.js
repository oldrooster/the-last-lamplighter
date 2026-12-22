// The climb up the cliff behind the cottage: every ledge needs the Boots' double jump (one jump
// is not enough), the double jump reaches every ledge, and the heart in the cave at the top can be
// walked up to. All with the real physics, in the real Meadow, with the fog lifted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { maxHearts, freshSave, secretCount } from '../src/rules.js';

globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) };
globalThis.window ??= { innerWidth: 1000 };
const { buildMeadow } = await import('../src/meadow.js');
const meadow = buildMeadow();
const save = freshSave();
for (const id of ['wood', 'cave', 'mill']) save.embers[id] = { finish: true };
meadow.setProgress(save); // (the fog lifts, so she can reach the cliff)
const { plan } = meadow.climb;
const DT = 1 / 120;

/** A point on a piece, `lx` along the cliff and `lz` out from its face (world x, z). */
const on = (f, lx, lz) => { const c = Math.cos(f.yaw), s = Math.sin(f.yaw); return [f.x + lx * c + lz * s, f.z - lx * s + lz * c]; };
/** Where she stands on ledge i (or, for -1, on the ground below the first). */
const stand = (i) => (i < 0 ? [...on(plan.ledges[0], -2.2, 3.4)] : on(plan.ledges[i], 0, 1.9));

/**
 * From standing on ledge i - 1, runs at ledge i and jumps (twice, if `double`). Says whether she
 * lands on top of it.
 */
function leap(i, double) {
  MOVE.airJumps = double ? 1 : 0;
  const b = new Body(), [sx, sz] = stand(i - 1), [tx, tz] = stand(i), top = plan.ledges[i].top;
  b.place(sx, i ? plan.ledges[i - 1].top + 0.05 : meadow.world.groundAt(sx, sz) + 0.05, sz);
  for (let t = 0; t < 0.3; t += DT) b.step(DT, { x: 0, z: 0 }, meadow.world); // (settle)
  let jumps = 0;
  for (let t = 0; t < 4; t += DT) {
    const dx = tx - b.pos.x, dz = tz - b.pos.z, d = Math.hypot(dx, dz);
    if (jumps === 0 && b.grounded && d < 2.2) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    b.step(DT, d > 0.25 ? { x: dx / d, z: dz / d } : { x: 0, z: 0 }, meadow.world);
    meadow.keepInside(b.pos, b.vel);
    if (jumps && b.grounded && t > 0.5) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - top) < 0.12;
}

test('every ledge up the cliff takes a double jump: one jump is not enough', () => {
  assert.equal(plan.ledges.length, 5);
  for (let i = 0; i < plan.ledges.length; i++) {
    assert.ok(!leap(i, false), `ledge ${i + 1} can be reached with one jump`);
    assert.ok(leap(i, true), `ledge ${i + 1} cannot be reached with a double jump`);
  }
});

/** From the top ledge, walks into the cave towards the heart. Returns how close she gets. */
function toHeart() {
  const b = new Body(), [sx, sz] = stand(plan.ledges.length - 1), c = plan.cave;
  b.place(sx, plan.ledges.at(-1).top + 0.05, sz);
  const way = [on(c, 0, c.deep + 2), [plan.heart.x, plan.heart.z]];
  let i = 0;
  for (let t = 0; t < 8 && i < way.length; t += DT) {
    const [px, pz] = way[i], dx = px - b.pos.x, dz = pz - b.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.4) { i++; continue; }
    b.step(DT, { x: dx / d, z: dz / d }, meadow.world);
    meadow.keepInside(b.pos, b.vel);
  }
  return { d: Math.hypot(b.pos.x - plan.heart.x, b.pos.z - plan.heart.z), y: b.pos.y };
}

test('a stone door shuts the cave until it opens, and then she can walk in to the heart', () => {
  assert.ok(!meadow.climb.door.isOpen);
  assert.ok(toHeart().d > 2, 'the shut door does not stop her');
  meadow.climb.door.open(true);
  const { d, y } = toHeart();
  assert.ok(d < 1.3, `she stops ${d.toFixed(2)} m from the heart`);
  assert.ok(Math.abs(y + 0.7 - plan.heart.y) < 1.4, 'she is not at the heart\'s height');
});

test('the door counts secret embers', () => {
  assert.equal(secretCount({ embers: { wood: { finish: true, secret: true }, mill: { secret: true }, bell: { fast: true } } }), 2);
});

test('the heart gives her one more heart in every game', () => {
  assert.equal(maxHearts({}), 4);
  assert.equal(maxHearts({ heart: true }), 5);
  assert.equal(freshSave().heart, false);
});
