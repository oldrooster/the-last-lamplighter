// The runs' secret embers (the Rumbling Cave, the Log Flume, the Canyon Rapids, the Fog Chase): up a
// stair of four perches over one lane, each higher than the last. With the Boots' double jump she
// can climb every one at a run; with one jump, not even the first. The ember is on the top one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDash, DashSim } from '../src/runner.js';
import { MOVE } from '../src/physics.js';

function climb(d, boots, lead = 3.2) {
  MOVE.airJumps = boots ? 1 : 0;
  const s = new DashSim(d), P = d.perches, dt = 1 / 120;
  s.lane = P[0].lane; s.x = P[0].x; s.z = P[0].near + 9;
  let i = 0, phase = 0, got = false;
  for (let t = 0; t < 12 && i < P.length; t += dt) {
    const target = P[i], from = P[i - 1];
    if (phase === 0 && s.grounded && s.z <= (from ? from.far + 0.4 : target.near + lead)) { s.pressJump(); phase = 1; }
    else if (phase === 1 && !s.grounded && s.vy < 2) { s.releaseJump(); s.held = true; s.pressJump(); phase = 2; }
    s.update(dt);
    // (main.js picks the ember up when she's within 1.3 of it, measured from y + 0.7)
    if (Math.hypot(s.x - d.secret.x, s.z - d.secret.z) < 1.3 && Math.abs(s.y + 0.7 - d.secret.y) < 1.3) got = true;
    if ((phase === 2 || (phase === 1 && !boots)) && s.grounded && t > 0.2) { if (Math.abs(s.y - target.top) < 0.05) { i++; phase = 0; } else break; }
  }
  MOVE.airJumps = 0;
  return { perches: i, got };
}

for (const name of ['rumblingCave', 'logFlume', 'canyonRapids', 'fogChase', 'rockslide', 'sledRun']) {
  test(`${name}: the secret is up four perches, each a double jump; one jump reaches none`, async () => {
    const d = buildDash((await import(`../src/levels/${name}.js`)).default);
    assert.equal(d.perches.length, 4);
    for (let i = 1; i < 4; i++) assert.ok(d.perches[i].top - d.perches[i - 1].top > 2.5);
    const top = d.perches.at(-1);
    assert.ok(d.secret.z < top.near && d.secret.z > top.far && Math.abs(d.secret.y - 1 - top.top) < 0.01, 'the ember is on the top perch');
    // (taking off a little earlier on the faster runs)
    assert.ok([3.2, 4, 4.8].some((lead) => climb(d, true, lead).got), 'with the Boots she climbs all four');
    for (const lead of [3.2, 4, 4.8]) assert.equal(climb(d, false, lead).perches, 0);
  });
}

test('jumping up under a perch, she bumps her head and comes down again', async () => {
  const d = buildDash((await import('../src/levels/logFlume.js')).default), p = d.perches[0];
  const s = new DashSim(d), dt = 1 / 120;
  s.lane = p.lane; s.x = p.x; s.z = p.near - 1;
  s.pressJump();
  let high = 0;
  for (let t = 0; t < 0.5; t += dt) { s.update(dt); high = Math.max(high, s.y); }
  assert.ok(high + 1.5 <= p.top - 0.35 + 0.01, `${high}`);
});
