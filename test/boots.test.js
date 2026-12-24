// Hazel's Boots: a second jump in mid-air. Every secret ember is out of reach without them,
// and in reach with them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOVE, jumpHeight, doubleJumpHeight, Body } from '../src/physics.js';
import { buildCourse } from '../src/course.js';
import wood from '../src/levels/whisperingWood.js';
import mill from '../src/levels/oldMill.js';
import vines from '../src/levels/vineSwing.js';
import canopy from '../src/levels/canopyWalk.js';
import cave from '../src/levels/rumblingCave.js';
import * as bell from '../src/bellWorld.js';
import * as wisp from '../src/wispWorld.js';
import { buildDash, DashSim } from '../src/runner.js';
import { buildRiver, FerrySim } from '../src/ferryWorld.js';

const single = jumpHeight(5) + MOVE.step, double = doubleJumpHeight() + MOVE.step - 0.15; // (a little to spare)

test('the Boots double the jump, and do nothing until she has them', () => {
  assert.ok(doubleJumpHeight() > jumpHeight(5) * 1.9);
  assert.equal(MOVE.airJumps, 0);
  // Without them, a second press in mid-air does nothing.
  const b = new Body(0, 0, 0), world = { solids: [], groundAt: () => 0 }, dt = 1 / 120;
  b.step(dt, { x: 0, z: 0 }, world);
  b.pressJump();
  for (let i = 0; i < 30; i++) b.step(dt, { x: 0, z: 0 }, world);
  const vy = b.vel.y;
  b.releaseJump();
  b.pressJump();
  b.step(dt, { x: 0, z: 0 }, world);
  assert.ok(b.vel.y < vy);
});

test('every secret pillar, post and stone: too high to jump to, but in reach with the Boots', () => {
  const climbs = {};
  for (const [name, lv] of [['wood', wood], ['mill', mill], ['vines', vines], ['canopy', canopy]]) {
    const c = buildCourse(lv), pillar = c.solids.find((s) => s.look === 'pillar' || s.look === 'ledge'), sp = lv.pieces.find((p) => p.secret).secret;
    // (a pillar beside the path, or ledges hung over it, like steps: how high each climb is)
    if (pillar.look === 'ledge') [].concat(sp.ledge).forEach((h, i) => { climbs[`${name} ledge ${i + 1}`] = h; });
    else climbs[name] = pillar.top - (c.secret.y - 1 - sp.height);
  }
  climbs.bell = bell.SECRET.y - 1 - bell.LANTERN.y;
  climbs.wisp = wisp.PILLAR.top - wisp.LANTERN.y;
  for (const [name, h] of Object.entries(climbs)) {
    assert.ok(h > single + (name.includes('ledge') ? 0.2 : 0.5), `${name}: ${h.toFixed(2)} m is too high without the Boots`);
    assert.ok(h < double, `${name}: ${h.toFixed(2)} m can be reached with the Boots`);
  }
});

test('the cave\'s and the ferry\'s secrets: out of reach, then in reach with the Boots', () => {
  const dt = 1 / 120;
  const top = (sim, height, boots) => {
    MOVE.airJumps = boots ? 1 : 0;
    sim.pressJump();
    let best = -Infinity, again = !boots;
    for (let t = 0; t < 3; t += dt) {
      if (!again && t > 0.1 && sim.vy <= 0) { sim.releaseJump(); sim.pressJump(); again = true; }
      if (sim.update.length > 1) sim.update(dt, 0, 0); else sim.update(dt);
      best = Math.max(best, height(sim));
    }
    MOVE.airJumps = 0;
    return best;
  };
  // The cave: she must get within 1.3 of the ember's height (main.js measures from y + 0.7).
  const dash = buildDash(cave), need = dash.secret.y - 1.3 - 0.7;
  assert.ok(top(new DashSim(dash), (s) => s.y, false) < need);
  assert.ok(top(new DashSim(dash), (s) => s.y, true) > need + 0.2);
  // The ferry: feet + 0.9 within 1.2 of the ember's height.
  const river = buildRiver(), want = river.secret.y - 1.2 - 0.9;
  assert.ok(top(new FerrySim(river), (s) => s.feet, false) < want);
  assert.ok(top(new FerrySim(river), (s) => s.feet, true) > want + 0.2);
});
