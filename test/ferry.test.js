import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jumpHeight, toLocal, turn, MOVE } from '../src/physics.js';
import { buildRiver, channelAt, FerrySim, FERRY, RAFT } from '../src/ferryWorld.js';

const river = buildRiver();
const STEP = 1 / 120;

test('the channel never runs into itself', () => {
  const m = river.main;
  for (let i = 0; i < m.length; i += 4) {
    for (let j = i + 4; j < m.length; j += 4) {
      if (m[j].dist - m[i].dist < 70) continue;
      const gap = Math.hypot(m[i].x - m[j].x, m[i].z - m[j].z) - (m[i].w + m[j].w) / 2;
      assert.ok(gap > 10, `main at ${m[i].dist.toFixed(0)} m and ${m[j].dist.toFixed(0)} m are only ${gap.toFixed(1)} m apart`);
    }
  }
  for (const loop of river.loops) {
    for (const p of loop) {
      for (let j = 0; j < m.length; j += 4) {
        if (Math.abs(m[j].dist - p.dist) < 60) continue;
        const gap = Math.hypot(p.x - m[j].x, p.z - m[j].z) - (p.w + m[j].w) / 2;
        assert.ok(gap > 8, `side channel at ${p.dist.toFixed(0)} m runs into the main channel at ${m[j].dist.toFixed(0)} m`);
      }
    }
  }
});

test('each side channel goes round an island', () => {
  for (const loop of river.loops) {
    const mid = loop[Math.floor(loop.length / 2)], main = river.main.find((s) => Math.abs(s.dist - mid.dist) < 0.3);
    const x = (mid.x + main.x) / 2, z = (mid.z + main.z) / 2;
    assert.ok(channelAt(river, x, z).margin > 1.5, 'land between them');
    assert.ok(channelAt(river, mid.x, mid.z).margin < -2, 'water in the side channel');
  }
});

test('there is always room to steer past a snag', () => {
  for (const sn of river.snags) {
    const { s } = channelAt(river, sn.x, sn.z);
    let room = false;
    for (let across = -s.w / 2; across <= s.w / 2; across += 0.25) {
      const [x, z] = [sn.x + turn(s.yaw, across, 0)[0], sn.z + turn(s.yaw, across, 0)[1]];
      const dx = sn.bx - sn.ax, dz = sn.bz - sn.az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - sn.ax) * dx + (z - sn.az) * dz) / l2));
      const clear = Math.hypot(x - sn.ax - dx * t, z - sn.az - dz * t) - sn.r;
      if (channelAt(river, x, z).margin < -RAFT.r - 0.2 && clear > RAFT.r + 0.6) room = true;
    }
    assert.ok(room, `snag ${sn.kind} at ${sn.x.toFixed(1)}, ${sn.z.toFixed(1)}`);
    assert.ok(channelAt(river, sn.x, sn.z).margin < -0.5, 'snags stand in the water');
  }
});

test('coins are on the water, the high ones need a jump, and the secret is out of reach', () => {
  const top = RAFT.deck + jumpHeight(1) + 0.9;
  for (const c of river.coins) {
    assert.ok(channelAt(river, c.x, c.z).margin < -1, `coin ${c.id} over the water`);
    for (const sn of river.snags) assert.ok(Math.hypot(c.x - sn.x, c.z - sn.z) > sn.r + (sn.len ?? 0) / 2 + 0.8, `coin ${c.id} clear of snags`);
    if (c.high) {
      assert.ok(Math.abs(c.y - (RAFT.deck + 0.9)) > 1.0, `coin ${c.id} needs a jump`);
      assert.ok(Math.abs(c.y - top) < 1.0, `coin ${c.id} can be reached with one`);
    }
  }
  assert.ok(river.secret.y - top > 1.5);
});

test('the secret is over the water: the raft can get right under it, and a double jump (Boots) reaches it', () => {
  const s = river.secret;
  assert.ok(channelAt(river, s.x, s.z).margin < -RAFT.r, 'the raft fits under it');
  for (const sn of river.snags) assert.ok(Math.hypot(s.x - sn.x, s.z - sn.z) > sn.r + (sn.len ?? 0) / 2 + RAFT.r + 0.5, 'no snag under it');
  // (main.js: within 1.5 across, and |feet + 0.9 - y| < 1.2)
  const highest = (boots) => {
    const keep = MOVE.airJumps;
    MOVE.airJumps = boots ? 1 : 0;
    const sim = new FerrySim(river);
    let top = 0, twice = false;
    sim.pressJump();
    for (let t = 0; t < 2.5; t += 1 / 120) {
      if (boots && !twice && sim.vy < 2) { sim.pressJump(); twice = true; }
      sim.update(1 / 120, 0, 0);
      top = Math.max(top, sim.feet);
    }
    MOVE.airJumps = keep;
    return top;
  };
  const one = highest(false), two = highest(true);
  assert.ok(s.y - (one + 0.9) > 1.2, `one jump falls short: ${one.toFixed(2)}`);
  assert.ok(s.y - (two + 0.9) < 0.9, `a double jump reaches it: ${two.toFixed(2)}`);
  assert.ok(channelAt(river, s.pillar.x, s.pillar.z).margin > 0, 'its pillar is on the bank');
});

/** A simple pilot: aims down the channel ahead, to whichever side of the next snag has more room. */
function pilot(sim) {
  const m = river.main, here = m[sim.at], ahead = m[Math.min(m.length - 1, sim.at + 20)];
  let across = 0, near = Infinity;
  for (const sn of river.snags) {
    // Where the snag is, across and along the channel from here.
    const xs = [sn.ax, sn.bx], zs = [sn.az, sn.bz];
    const loc = xs.map((x, k) => toLocal(here, x, zs[k]));
    const along = -Math.max(loc[0][1], loc[1][1]);
    if (along < -1.5 || along > 18 || along > near) continue;
    near = along;
    const lo = Math.min(loc[0][0], loc[1][0]) - sn.r, hi = Math.max(loc[0][0], loc[1][0]) + sn.r, half = here.w / 2;
    across = half - hi > lo + half ? (hi + half) / 2 : (lo - half) / 2;
  }
  const [ox, oz] = turn(ahead.yaw, across, 0);
  const [lx, lz] = toLocal({ x: sim.x, z: sim.z, yaw: sim.yaw }, ahead.x + ox, ahead.z + oz);
  const want = Math.atan2(-lx, -lz);
  return { push: Math.abs(want) < 1.2 ? 1 : 0.3, steer: Math.max(-1, Math.min(1, want * 2.5)) };
}

test('a careful pilot can reach the landing in time for the fast ember', () => {
  const sim = new FerrySim(river);
  let hits = 0, t = 0;
  for (; t < 200 && !sim.done; t += STEP) {
    const { push, steer } = pilot(sim);
    const e = sim.update(STEP, push, steer);
    if (e.hit) hits++;
  }
  assert.ok(sim.done, `stuck at ${river.main[sim.at].dist.toFixed(0)} m of ${river.length.toFixed(0)}`);
  assert.ok(t < FERRY.parTime - 8, `took ${t.toFixed(1)} s, par is ${FERRY.parTime}`);
  assert.ok(hits <= 1, `${hits} snags hit`);
});

test('the current carries the raft along even without poling', () => {
  const sim = new FerrySim(river), start = river.main[sim.at].dist;
  for (let t = 0; t < 10; t += STEP) sim.update(STEP, 0, 0);
  assert.ok(river.main[sim.at].dist - start > 8);
});

test('hitting a snag is noticed once, then she has a moment to get clear', () => {
  const sim = new FerrySim(river), sn = river.snags.find((s) => s.kind === 'rock');
  const { s } = channelAt(river, sn.x, sn.z), [bx, bz] = turn(s.yaw, 0, 4);
  Object.assign(sim, { x: sn.x + bx, z: sn.z + bz, yaw: s.yaw, vx: 0, vz: 0 });
  let hits = 0;
  for (let t = 0; t < 1.2; t += STEP) if (sim.update(STEP, 1, 0).hit) hits++;
  assert.equal(hits, 1);
});
