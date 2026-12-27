// The tall things in the three-lane runs: jump clear over the top of one and it can't touch her.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDash, DashSim, DASH } from '../src/runner.js';
import { MOVE } from '../src/physics.js';

const level = (dash) => ({ lead: 20, spacing: 10, tail: 30, rows: ['.T.', '...', '...'], secret: { lane: 0, row: 2, height: 9 }, dash: { chase: false, ...dash } });

/** Runs at a tall rock in the middle lane, jumping (once, or twice with the Boots) `lead` m before it. Hurt? */
function tryIt(dash, jumps, lead) {
  const keep = MOVE.airJumps;
  MOVE.airJumps = jumps > 1 ? 1 : 0;
  try {
    const d = buildDash(level(dash)), sim = new DashSim(d), t = d.things[0];
    let hurt = false, n = 0;
    for (let i = 0; i < 900 && sim.z > t.far - 3; i++) {
      if (n === 0 && jumps > 0 && sim.z - t.near < lead) { sim.pressJump(); n++; }
      else if (n === 1 && jumps > 1 && !sim.grounded && sim.vy < 3) { sim.pressJump(); n++; }
      if (sim.update(1 / 60).hurt) hurt = true;
    }
    return hurt;
  } finally { MOVE.airJumps = keep; }
}
/** Can any jump, timed anywhere from 0.5 to 12 m before the rock, clear it? */
const clears = (dash, jumps) => { for (let lead = 0.5; lead <= 12; lead += 0.25) if (!tryIt(dash, jumps, lead)) return true; return false; };

test('tall rocks: running into one hurts; jumping clear over the top does not', () => {
  assert.ok(tryIt({}, 0, 0), 'straight into the cave rock');
  assert.ok(!clears({}, 1), 'a single jump is not high enough for the cave rock');
  assert.ok(clears({}, 2), 'a double jump clears the cave rock');
  assert.ok(clears({ tall: 3.2 }, 2), 'a double jump clears a root in the fog');
  assert.ok(clears({ tall: 1.6 }, 1), 'a single jump clears a river rock');
  assert.ok(DASH.tall >= 2.5);
});
