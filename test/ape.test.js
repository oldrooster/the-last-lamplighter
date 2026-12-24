// The Fog Ape, the jungle's boss: coconuts land where she stood, a charge hits her if she stays in
// its way, a charge into a totem dazes it, a bowl only counts while it sits dazed by that totem, and
// a bot can free it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { ApeSim, TOTEMS, TOTEM, BOWL, R, START, PHASES, APE, NUT, REACH, TEMPLE } from '../src/apeWorld.js';

const DT = 1 / 60;
const at = (x, z, y = 0) => ({ pos: { x, y, z } });
const run = (sim, secs, wren) => { const ev = []; for (let t = 0; t < secs && !sim.free; t += DT) ev.push(...sim.update(DT, typeof wren === 'function' ? wren() : wren)); return ev; };

test('the courtyard: totems well apart and inside it, each bowl clear of the wall, the temple in the north', () => {
  for (const t of TOTEMS) {
    assert.ok(Math.hypot(t.bowl.x, t.bowl.z) < R - 2, `bowl ${t.k} inside`);
    assert.ok(t.z > TEMPLE.z + APE.r + TOTEM.r + 1, `totem ${t.k} clear of the temple`);
    for (const u of TOTEMS) if (u !== t) assert.ok(Math.hypot(t.x - u.x, t.z - u.z) > 8);
  }
  assert.ok(Math.hypot(START.x, START.z) < R - 1);
});

test('a coconut lands where she stood: stay, and it hits; step away, and it misses', () => {
  const sim = new ApeSim(), here = at(0, 8);
  let ev = run(sim, 1.25, here);
  assert.ok(ev.some((e) => e.throw));
  ev = run(sim, PHASES[0].flight + 0.05, here);
  assert.ok(ev.some((e) => e.nut && e.hit));
  const s2 = new ApeSim();
  run(s2, 1.25, here);
  ev = run(s2, PHASES[0].flight + 0.05, at(NUT.r + 0.6, 8));
  assert.ok(ev.some((e) => e.nut && !e.hit));
  // (and there's time to step away: further than that, at her speed, before it lands)
  assert.ok((NUT.r + 0.3) / MOVE.speed < PHASES[2].flight * 0.5);
});

test('it roars, winds up and charges straight at her: in the open it hits her, out of the way it misses and pulls up at the edge', () => {
  const sim = new ApeSim(), here = at(0, 8);
  let ev = run(sim, PHASES[0].prowl + 0.05, here);
  assert.ok(ev.some((e) => e.roar) && sim.state === 'windup');
  ev = run(sim, PHASES[0].windup + 1.5, here);
  assert.ok(ev.some((e) => e.charge) && ev.some((e) => e.hit && e.dir !== undefined), 'stay in its way: hit');
  assert.ok(ev.some((e) => e.skid));
  const s2 = new ApeSim();
  run(s2, PHASES[0].prowl + PHASES[0].windup - 0.05, here);
  ev = run(s2, 1.6, at(3, 8)); // (stepped aside at the last moment)
  assert.ok(!ev.some((e) => e.hit && e.dir !== undefined) && ev.some((e) => e.skid));
});

test('lure it into a totem: it sits dazed there, and only that totem’s bowl, lit in time, counts', () => {
  const sim = new ApeSim(), t0 = TOTEMS[0], t1 = TOTEMS[1];
  // Behind totem 0, as seen from the ape.
  const behind = () => { const dx = t0.x - sim.x, dz = t0.z - sim.z, d = Math.hypot(dx, dz); return at(t0.x + (dx / d) * 1.7, t0.z + (dz / d) * 1.7); };
  const ev = [];
  for (let t = 0; t < PHASES[0].prowl + PHASES[0].windup + 1.5 && sim.state !== 'dazed'; t += DT) ev.push(...sim.update(DT, behind()));
  assert.ok(ev.some((e) => e.crash === 0), JSON.stringify(ev.filter((e) => !e.throw && !e.nut)));
  assert.equal(sim.state, 'dazed');
  run(sim, 0.3, at(t1.bowl.x, t1.bowl.z));
  assert.equal(sim.lamps, 0, 'not the wrong bowl');
  const lit = run(sim, 0.2, at(t0.bowl.x, t0.bowl.z));
  assert.ok(lit.some((e) => e.lit === 0) && sim.lamps === 1);
  // There's time: from behind the totem, round to its bowl, well inside the daze.
  assert.ok((Math.PI * (TOTEM.r + 1.7)) / MOVE.speed < PHASES[2].daze * 0.5);
  assert.ok(REACH + BOWL.r > 1);
});

test('three bowls free it; with two lit, it throws three at once', () => {
  const sim = new ApeSim();
  sim.lit = [true, true, false];
  run(sim, 1.25, at(0, 8));
  assert.equal(sim.nuts.length, 3);
  sim.state = 'dazed'; sim.totem = 2; sim.t = 0;
  const ev = run(sim, 2.2, at(TOTEMS[2].bowl.x, TOTEMS[2].bowl.z));
  assert.ok(ev.some((e) => e.free) && sim.free);
});

/** A bot: hides behind an unlit totem while it winds up, lights the bowl while it's dazed, and side-steps coconuts. */
function bot() {
  const sim = new ApeSim(), b = new Body();
  b.place(START.x, 0.05, START.z);
  let hits = 0, t = 0;
  const keep = MOVE.airJumps; MOVE.airJumps = 0;
  try {
    for (; t < 240 && !sim.free; t += DT) {
      const p = b.pos;
      const tot = TOTEMS.filter((k) => !sim.lit[k.k]).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z))[0];
      let goal;
      if (sim.state === 'dazed' && !sim.lit[sim.totem]) goal = TOTEMS[sim.totem].bowl;
      else if (!tot) goal = { x: p.x, z: p.z };
      else {
        // Behind the totem, as seen from the ape.
        const dx = tot.x - sim.x, dz = tot.z - sim.z, d = Math.hypot(dx, dz) || 1;
        goal = { x: tot.x + (dx / d) * 1.8, z: tot.z + (dz / d) * 1.8 };
      }
      // A coconut coming down near her: out from under it, sideways.
      const nut = sim.nuts.find((n) => Math.hypot(n.x - p.x, n.z - p.z) < NUT.r + 0.5 && n.flight - n.t < 0.7);
      if (nut) { const dx = p.x - nut.x, dz = p.z - nut.z, d = Math.hypot(dx, dz) || 1; goal = { x: p.x + (dx / d) * 2, z: p.z + (dz / d) * 2 }; }
      const dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz);
      b.step(DT, d > 0.15 ? { x: dx / d, z: dz / d } : { x: 0, z: 0 }, sim.world);
      for (const e of sim.update(DT, b)) if (e.hit) hits++;
    }
  } finally { MOVE.airJumps = keep; }
  return { t, hits, free: sim.free, lamps: sim.lamps };
}

test('a bot can free the ape, keeping its hearts', () => {
  const r = bot();
  assert.ok(r.free, JSON.stringify(r));
  assert.ok(r.hits < 4, JSON.stringify(r));
  console.log(`  bot freed the Fog Ape in ${r.t.toFixed(1)} s, hit ${r.hits} times`);
});
