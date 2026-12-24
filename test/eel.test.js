// The Great Eel, the swamp's boss: the ring and piers join up, the bells call it, a strike can be
// dodged, a lamp only counts while the eel lies dazed at its pier, and a bot can free it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { EelSim, STATIONS, RING, PIER, PHASES, CALLED, START, STRIKE, WAVE, onRing } from '../src/eelWorld.js';

const DT = 1 / 60;
const at = (x, z, y = RING.top) => ({ pos: { x, y, z }, grounded: true });
const run = (sim, secs, wren) => { const ev = []; for (let t = 0; t < secs; t += DT) ev.push(...sim.update(DT, wren)); return ev; };

test('the ring, piers and bells join up: each bell on the boardwalk, each pier from the ring to its lamp', () => {
  for (const st of STATIONS) {
    const d = Math.hypot(st.bell.x, st.bell.z);
    assert.ok(Math.abs(d - RING.r) < RING.half, `bell ${st.k} on the ring`);
    assert.ok(PIER.from > RING.r - RING.half, 'the pier reaches the ring');
    assert.ok(Math.hypot(st.lamp.x, st.lamp.z) - PIER.to < 1.25, 'and its end platform');
    assert.ok(Math.hypot(st.rest.x - st.lamp.x, st.rest.z - st.lamp.z) > 1.5, 'the eel lies off the end, in the water');
  }
});

test('there is time: from a bell, along the ring and down the pier to the lamp, well inside the daze', () => {
  for (const st of STATIONS) {
    const arc = RING.r * Math.abs(st.bell.a - st.a), pier = RING.r - (PIER.to + 0.6);
    const secs = (arc + pier) / MOVE.speed + 0.5;
    assert.ok(secs < CALLED + PHASES[2].daze * 0.7, `${secs.toFixed(1)} s`);
  }
});

test('a strike lands where she was standing: stay, and it hits; move off, and it misses', () => {
  const sim = new EelSim(), p = at(0, RING.r);
  let ev = run(sim, PHASES[0].every + 0.05, p);
  assert.ok(ev.some((e) => e.warn));
  ev = run(sim, PHASES[0].warn, p);
  assert.ok(ev.some((e) => e.strike && e.hit));
  const sim2 = new EelSim();
  run(sim2, PHASES[0].every + 0.05, at(0, RING.r));
  const away = onRing(Math.sin(0.4) * RING.r, Math.cos(0.4) * RING.r); // (4 m round the ring)
  ev = run(sim2, PHASES[0].warn, at(away.x, away.z));
  assert.ok(ev.some((e) => e.strike && !e.hit));
  assert.ok(Math.hypot(away.x, away.z - RING.r) > STRIKE.r);
});

test('a lamp only counts while the eel lies dazed at its own pier', () => {
  const sim = new EelSim(), [a, b] = STATIONS;
  run(sim, 0.5, at(a.bell.x, a.bell.z));
  assert.equal(sim.state, 'swim', 'the bells are muffled at first');
  sim.quiet = 0;
  run(sim, 0.5, at(a.lamp.x, a.lamp.z));
  assert.equal(sim.lamps, 0, 'not without the bell');
  run(sim, 0.1, at(a.bell.x, a.bell.z));
  assert.equal(sim.state, 'called');
  run(sim, CALLED + 0.1, at(b.lamp.x, b.lamp.z));
  assert.equal(sim.lamps, 0, 'not the wrong lamp');
  const ev = run(sim, 0.2, at(a.lamp.x, a.lamp.z));
  assert.ok(ev.some((e) => e.lit === 0) && sim.lamps === 1);
  // Too slow: it dives, and the bell must be rung again.
  run(sim, 2, at(START.x, START.z));
  sim.quiet = 0;
  run(sim, 0.1, at(b.bell.x, b.bell.z));
  const dive = run(sim, CALLED + PHASES[1].daze + 0.1, at(START.x, START.z));
  assert.ok(dive.some((e) => e.dive) && sim.lamps === 1);
});

test('three lamps free it; waves roll out once two are lit, and a jump clears them', () => {
  const sim = new EelSim();
  sim.lit = [true, true, false];
  run(sim, PHASES[2].waves + 0.1, at(0, RING.r));
  assert.ok(sim.waves.length >= 1);
  // A wave reaching her on the boardwalk hurts; in the air, over it, it doesn't.
  const s2 = new EelSim();
  s2.waves = [{ r: RING.r - 0.2, hit: false }];
  assert.ok(s2.update(DT, at(0, RING.r)).some((e) => e.wave && e.hit));
  s2.waves = [{ r: RING.r - 0.2, hit: false }];
  assert.ok(!s2.update(DT, at(0, RING.r, RING.top + WAVE.high + 0.3)).some((e) => e.hit));
});

/** A bot: rings each bell, runs down the pier to the lamp, dodges strikes and jumps waves. */
function bot() {
  const sim = new EelSim(), b = new Body();
  b.place(START.x, RING.top + 0.05, START.z);
  let hits = 0, t = 0, side = null;
  const keep = MOVE.airJumps; MOVE.airJumps = 0;
  try {
    for (; t < 180 && !sim.free; t += DT) {
      const p = b.pos, ang = Math.atan2(p.z, p.x), rr = Math.hypot(p.x, p.z);
      const st = STATIONS.find((s) => !sim.lit[s.k]);
      let goal;
      const waiting = sim.state === 'called' || sim.state === 'dazed';
      if (sim.state !== 'warn') side = null;
      if (!st) goal = { x: p.x, z: p.z };
      else if (waiting && sim.station === st.k) goal = st.lamp; // down the pier
      else if (sim.state === 'warn' && Math.hypot(p.x - sim.at.x, p.z - sim.at.z) < STRIKE.r + 1.2) {
        side ??= Math.sign(Math.sin(st.bell.a - ang)) || 1; // (out of the way: one way, chosen once)
        goal = { x: Math.cos(ang + side * 0.6) * RING.r, z: Math.sin(ang + side * 0.6) * RING.r };
      } else if (sim.state === 'warn') goal = { x: p.x, z: p.z }; // (clear of it: wait for it to strike)
      else goal = st.bell;
      // Along the ring to the right angle first, then in along the pier.
      const ga = Math.atan2(goal.z, goal.x), gr = Math.hypot(goal.x, goal.z);
      let aim = goal;
      if (rr < RING.r - 1.3 && gr > RING.r - 1.6 && Math.abs(Math.atan2(Math.sin(ga - ang), Math.cos(ga - ang))) > 0.1) aim = { x: Math.cos(ang) * RING.r, z: Math.sin(ang) * RING.r }; // (back up the pier first)
      else if (gr < RING.r - 1.5 && rr > RING.r - 1.6) {
        const da = Math.atan2(Math.sin(ga - ang), Math.cos(ga - ang));
        if (Math.abs(da) > 0.06) aim = { x: Math.cos(ang + Math.sign(da) * Math.min(0.35, Math.abs(da))) * RING.r, z: Math.sin(ang + Math.sign(da) * Math.min(0.35, Math.abs(da))) * RING.r };
      } else if (rr > RING.r - 1.6) {
        const da = Math.atan2(Math.sin(ga - ang), Math.cos(ga - ang));
        if (Math.abs(da) > 0.2) aim = { x: Math.cos(ang + Math.sign(da) * 0.35) * RING.r, z: Math.sin(ang + Math.sign(da) * 0.35) * RING.r };
      }
      const dx = aim.x - p.x, dz = aim.z - p.z, d = Math.hypot(dx, dz);
      // A wave coming: jump as it reaches her.
      if (sim.waves.some((w) => Math.hypot(p.x, p.z) - w.r < 0.9 && Math.hypot(p.x, p.z) - w.r > 0.2) && b.grounded) b.pressJump();
      else if (b.grounded) b.releaseJump();
      b.step(DT, d > 0.15 ? { x: dx / d, z: dz / d } : { x: 0, z: 0 }, sim.world);
      for (const e of sim.update(DT, b)) if (e.hit) hits++;
      if (b.pos.y < -0.5) return { fell: true, t, hits, state: sim.state, lamps: sim.lamps };
    }
  } finally { MOVE.airJumps = keep; }
  return { t, hits, free: sim.free, lamps: sim.lamps };
}

test('a bot can free the eel, keeping its hearts', () => {
  const r = bot();
  assert.ok(r.free, JSON.stringify(r));
  assert.ok(r.hits < 4, JSON.stringify(r));
  console.log(`  bot freed the Great Eel in ${r.t.toFixed(1)} s, hit ${r.hits} times`);
});
