// Hazel's swift brooch: holding jump on the way down, Wren glides. It waits on top of the canyon's
// spire; a needle of rock out from the spire is too far for any jump, even the Boots', but not for a glide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { SPIRE, SPIRE_TOP, NEEDLE, BROOCH, BASE, CANYON_COINS } from '../src/canyonWorld.js';

const DT = 1 / 120;
const world = {
  groundAt: () => BASE,
  solids: [
    { kind: 'cyl', x: SPIRE.x, z: SPIRE.z, r: SPIRE.r, bottom: BASE - 3, top: SPIRE_TOP },
    { kind: 'cyl', x: SPIRE.x, z: SPIRE.z, r: 0.6, bottom: SPIRE_TOP - 1, top: SPIRE_TOP + 8 }, // (the great lantern's post)
    { kind: 'cyl', x: NEEDLE.x, z: NEEDLE.z, r: NEEDLE.r, bottom: BASE - 3, top: NEEDLE.top },
  ],
};

function withMoves({ boots = false, glide = false }, f) {
  const keep = { airJumps: MOVE.airJumps, glide: MOVE.glide };
  MOVE.airJumps = boots ? 1 : 0;
  MOVE.glide = glide ? 1 : 0;
  try { return f(); } finally { Object.assign(MOVE, keep); }
}

/** Runs off the spire's top at the needle, jumping at the edge (twice, with the Boots), holding jump the whole way. Lands on the needle? */
function leap(opts) {
  return withMoves(opts, () => {
    const dx = NEEDLE.x - SPIRE.x, dz = NEEDLE.z - SPIRE.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, b = new Body();
    b.place(SPIRE.x + ux * 1.1, SPIRE_TOP + 0.05, SPIRE.z + uz * 1.1);
    for (let t = 0; t < 0.2; t += DT) b.step(DT, { x: 0, z: 0 }, world);
    let jumps = 0;
    for (let t = 0; t < 12; t += DT) {
      const out = Math.hypot(b.pos.x - SPIRE.x, b.pos.z - SPIRE.z);
      if (jumps === 0 && b.grounded && out > SPIRE.r - 0.4) { b.pressJump(); jumps = 1; }
      else if (jumps === 1 && opts.boots && !b.grounded && b.vel.y < 1) { b.releaseJump(); b.pressJump(); jumps = 2; }
      const over = Math.hypot(b.pos.x - NEEDLE.x, b.pos.z - NEEDLE.z) < NEEDLE.r * 0.5;
      b.step(DT, over ? { x: 0, z: 0 } : { x: ux, z: uz }, world);
      if (jumps && b.grounded && t > 0.3) break;
    }
    return b.grounded && Math.abs(b.pos.y - NEEDLE.top) < 0.12;
  });
}

test('gliding: held on the way down she sinks slowly; let go, or without the brooch, she drops', () => {
  const fall = (glide, hold) => withMoves({ glide }, () => {
    const b = new Body();
    b.place(0, 20, 0);
    if (hold) b.pressJump();
    for (let t = 0; t < 1.5; t += DT) b.step(DT, { x: 0, z: 0 }, { solids: [], groundAt: () => 0 });
    return 20 - b.pos.y;
  });
  assert.ok(fall(true, true) < 4.5, `${fall(true, true)}`);
  assert.ok(fall(true, false) > 10);
  assert.ok(fall(false, true) > 10);
});

test('the needle is too far from the spire for a jump, even with the Boots; gliding, she gets there', () => {
  assert.equal(leap({}), false);
  assert.equal(leap({ boots: true }), false);
  assert.equal(leap({ glide: true }), true);
  assert.equal(leap({ boots: true, glide: true }), true);
  assert.ok(NEEDLE.top - BASE > 5, 'two jumps from the floor reach it');
});

test('the brooch is up on the spire’s top, clear of the lantern’s post, and the needle has coins on it', () => {
  const d = Math.hypot(BROOCH.x - SPIRE.x, BROOCH.z - SPIRE.z);
  assert.ok(d > 0.6 + 0.8 && d < SPIRE.r - 0.5, `${d}`);
  assert.ok(Math.abs(BROOCH.y - SPIRE_TOP - 0.7) < 0.01);
  assert.equal(CANYON_COINS.filter((c) => Math.hypot(c.x - NEEDLE.x, c.z - NEEDLE.z) < NEEDLE.r && c.y > NEEDLE.top).length, 4);
});
