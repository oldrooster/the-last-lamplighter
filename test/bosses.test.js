// The zones' bosses (bossWorld.js, bosses.js): each one's attacks can be dodged, a charge into a
// pillar dazes it, only that pillar's bowl counts, and a bot can free every one of them, keeping its
// hearts. Each zone a little harder than the last.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { BossSim, SHOT, WAVE, STRIKE, REACH, BOWL, KINDLE, REST, SPOT } from '../src/bossWorld.js';
import { BOSSES } from '../src/bosses.js';

const DT = 1 / 60;
const at = (x, z, y = 0) => ({ pos: { x, y, z } });
const run = (sim, secs, wren) => { const ev = []; for (let t = 0; t < secs && !sim.free; t += DT) ev.push(...sim.update(DT, typeof wren === 'function' ? wren() : wren)); return ev; };
const ALL = Object.values(BOSSES);

test('every arena: pillars well apart and inside it, bowls clear of the rim, and harder zone by zone', () => {
  for (const def of ALL) {
    const { a } = new BossSim(def);
    for (const p of a.pillars) {
      assert.ok(Math.hypot(p.bowl.x, p.bowl.z) < a.R - 2, `${def.id}: bowl ${p.k} inside`);
      for (const q of a.pillars) if (q !== p) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 8, `${def.id}: pillars apart`);
      assert.ok(Math.hypot(p.x - a.lantern.x, p.z - a.lantern.z) > a.pillar.r + 3, `${def.id}: a pillar by the lantern`);
    }
    assert.ok(Math.hypot(a.start.x, a.start.z) < a.R - 1);
  }
  const order = ALL.sort((p, q) => p.level - q.level);
  for (let i = 1; i < order.length; i++) assert.ok(order[i].phases[0].daze < order[i - 1].phases[0].daze && order[i].phases[0].speed > order[i - 1].phases[0].speed);
});

test('a throw lands where she stood: stay, and it hits; step away, and it misses', () => {
  for (const def of ALL.filter((d) => d.attacks.includes('throw') && !d.rounds)) {
    const kinds = def.attacks.filter((k) => ['throw', 'wave', 'strike'].includes(k));
    const sim = new BossSim(def), here = at(0, 8);
    sim.attackIn = 0; sim.next = kinds.indexOf('throw'); sim.coalNext = 1; // (an ordinary throw, not a coal)
    let ev = run(sim, 0.05, here);
    assert.ok(ev.some((e) => e.throw), def.id);
    ev = run(sim, def.phases[0].flight + 0.1, here);
    assert.ok(ev.some((e) => e.shot && e.hit), def.id);
    const s2 = new BossSim(def);
    s2.attackIn = 0; s2.next = kinds.indexOf('throw'); s2.coalNext = 1;
    run(s2, 0.05, here);
    ev = run(s2, def.phases[0].flight + 0.1, at(SHOT.r + 0.6, 8));
    assert.ok(ev.some((e) => e.shot && !e.hit), def.id);
  }
  assert.ok((SHOT.r + 0.3) / MOVE.speed < Math.min(...ALL.map((d) => d.phases[2].flight)) * 0.5);
});

test('a ring rolls out from a stamp: on the ground it hits her, in the air it passes under', () => {
  for (const def of ALL.filter((d) => d.attacks.includes('wave'))) {
    const kinds = def.attacks.filter((k) => ['throw', 'wave', 'strike'].includes(k));
    const sim = new BossSim(def);
    sim.attackIn = 0; sim.next = kinds.indexOf('wave');
    const ev = run(sim, 2, at(0, 6));
    assert.ok(ev.some((e) => e.stamp) && ev.some((e) => e.wave && e.hit), def.id);
    const s2 = new BossSim(def);
    s2.attackIn = 0; s2.next = kinds.indexOf('wave');
    const ev2 = run(s2, 2, at(0, 6, 1));
    assert.ok(!ev2.some((e) => e.wave && e.hit), def.id);
  }
  // (a jump clears it for long enough: up past its height and back, as it rolls by)
  const up = MOVE.jump / MOVE.gravity, over = (2 * WAVE.band) / WAVE.speed;
  assert.ok(up * 1.2 > over, `${up} ${over}`);
});

test('a strike bursts up where she was, after a warning: move, and it misses', () => {
  for (const def of ALL.filter((d) => d.attacks.includes('strike') && !d.rounds)) {
    const kinds = def.attacks.filter((k) => ['throw', 'wave', 'strike'].includes(k));
    const sim = new BossSim(def);
    sim.next = kinds.indexOf('strike');
    sim.attackIn = 0;
    let ev = run(sim, STRIKE.warn + 0.1, at(0, 8));
    assert.ok(ev.some((e) => e.rumble) && ev.some((e) => e.strike && e.hit), def.id);
    const s2 = new BossSim(def);
    s2.next = kinds.indexOf('strike');
    s2.attackIn = 0;
    run(s2, 0.05, at(0, 8));
    ev = run(s2, STRIKE.warn + 0.1, at(STRIKE.r + 0.5, 8));
    assert.ok(!ev.some((e) => e.strike && e.hit), def.id);
  }
  assert.ok((STRIKE.r + 0.3) / MOVE.speed < STRIKE.warn * 0.5);
});

test('it charges straight at her: in the way it hits her, out of the way it misses; a flier comes down to do it', () => {
  for (const def of ALL.filter((d) => !d.ways.includes('sneak'))) {
    const sim = new BossSim(def), here = at(0, 8);
    sim.attackIn = 99;
    run(sim, def.phases[0].prowl + 0.05, here);
    assert.equal(sim.state, 'windup', def.id);
    const ev = run(sim, def.phases[0].windup + 1.5, here);
    assert.ok(ev.some((e) => e.charge) && ev.some((e) => e.hit && e.dir !== undefined), `${def.id}: stay in its way`);
    if (def.attacks.includes('fly')) assert.ok(sim.y < 1 || sim.state === 'skid' || sim.state === 'windup');
  }
});

test('lure it into a pillar: it sits dazed there, and (where crashing wins) only that pillar’s bowl counts', () => {
  for (const def of ALL.filter((d) => d.ways.includes('crash'))) {
    const sim = new BossSim(def), [p0, p1] = sim.a.pillars;
    sim.attackIn = 99;
    sim.warm = -1; sim.warmT = -1e9; // (flare: no bowl warm, for this)
    const behind = () => { const dx = p0.x - sim.x, dz = p0.z - sim.z, d = Math.hypot(dx, dz); return at(p0.x + (dx / d) * (def.pillar.r + 0.9), p0.z + (dz / d) * (def.pillar.r + 0.9)); };
    for (let t = 0; t < 30 && sim.state !== 'dazed'; t += DT) { sim.update(DT, behind()); if (sim.state === 'skid') sim.attackIn = 99; }
    assert.equal(sim.state, 'dazed', def.id);
    assert.equal(sim.pillar, 0, def.id);
    run(sim, 0.3, at(p1.bowl.x, p1.bowl.z));
    assert.equal(sim.lamps, 0, `${def.id}: not the wrong bowl`);
    const lit = run(sim, 0.2, at(p0.bowl.x, p0.bowl.z));
    assert.ok(lit.some((e) => e.lit === 0) && sim.lamps === 1, def.id);
    assert.ok((Math.PI * (def.pillar.r + 1.7)) / MOVE.speed < def.phases[2].daze * 0.6, def.id);
  }
  assert.ok(REACH + BOWL.r > 1);
});

test('no two bosses in a row are beaten the same way, and the later ones have more bowls', () => {
  const order = [...ALL].sort((p, q) => p.level - q.level);
  for (let i = 1; i < order.length; i++) assert.notDeepEqual(order[i].ways, order[i - 1].ways, order[i].id);
  for (let i = 1; i < order.length; i++) assert.ok(order[i].bowls >= order[i - 1].bowls, order[i].id);
  assert.ok(order.at(-1).bowls > 3);
  for (const def of ALL) assert.equal(new BossSim(def).a.pillars.length, def.bowls, def.id);
});

test('carry: a glowing coal lands, she picks it up, and any cold bowl takes it; a knock drops it', () => {
  const def = ALL.find((d) => d.ways.includes('carry') && !d.ways.includes('crash')), sim = new BossSim(def);
  const kinds = def.attacks.filter((k) => ['throw', 'wave', 'strike'].includes(k));
  sim.next = kinds.indexOf('throw'); sim.attackIn = 0; sim.coalNext = 0;
  run(sim, def.phases[0].flight + 0.1, at(0, 8));
  assert.equal(sim.coals.length, 1);
  assert.ok(Math.hypot(sim.coals[0].x, sim.coals[0].z - 8) > 2, 'not at her feet');
  const c = sim.coals[0];
  const ev = run(sim, 0.1, at(c.x, c.z));
  assert.ok(ev.some((e) => e.pick) && sim.carrying);
  sim.drop();
  assert.ok(!sim.carrying);
  sim.carrying = true;
  const b = sim.a.pillars[2].bowl, lit = run(sim, 0.1, at(b.x, b.z));
  assert.ok(lit.some((e) => e.lit === 2) && !sim.carrying);
});

test('stomp: worn out after a charge, it can be landed on, and then any cold bowl counts', () => {
  const def = ALL.find((d) => d.ways.includes('stomp')), sim = new BossSim(def);
  sim.state = 'skid'; sim.t = 0.79;
  run(sim, 0.05, at(0, 8));
  assert.equal(sim.state, 'rest');
  const ev = run(sim, 0.05, { pos: { x: sim.x, y: REST.high + 0.2, z: sim.z }, vel: { x: 0, y: -3, z: 0 } });
  assert.ok(ev.some((e) => e.stomp) && sim.state === 'dazed' && sim.pillar === -1);
  const b = sim.a.pillars.at(-1).bowl;
  assert.ok(run(sim, 0.1, at(b.x, b.z)).some((e) => 'lit' in e));
  assert.ok(MOVE.jump ** 2 / (2 * MOVE.gravity) > REST.high + 0.2, 'she can jump that high');
});

test('sneak: a bowl kindles while it isn’t looking; moving while it looks gives her away', () => {
  const def = ALL.find((d) => d.ways.includes('sneak')), sim = new BossSim(def);
  sim.attackIn = 99; sim.lookIn = 99;
  const b = sim.a.pillars[0].bowl, still = { pos: { x: b.x, y: 0, z: b.z }, vel: { x: 0, y: 0, z: 0 } };
  sim.x = -b.x; sim.z = -b.z;
  const ev = run(sim, KINDLE + 0.1, still);
  assert.ok(ev.some((e) => e.lit === 0), 'kindled');
  const s2 = new BossSim(def);
  s2.x = 0; s2.z = -8; s2.attackIn = 99; s2.lookIn = 0;
  run(s2, 0.05, still);
  assert.equal(s2.state, 'watch');
  run(s2, 0.5, still);
  assert.equal(s2.state, 'watch', 'still: not seen');
  assert.ok(s2.kindle[0] < 0.05, 'nothing kindles while it looks');
  const ev2 = run(s2, 0.05, { pos: still.pos, vel: { x: SPOT.move + 1, y: 0, z: 0 } });
  assert.ok(ev2.some((e) => e.spotted));
});

test('flare: only the warm bowl lights, and the warm one moves on', () => {
  const def = ALL.find((d) => d.ways.includes('flare')), sim = new BossSim(def);
  sim.attackIn = 99;
  const cold = sim.a.pillars.find((p) => p.k !== sim.warm).bowl;
  run(sim, 0.1, at(cold.x, cold.z));
  assert.equal(sim.lamps, 0);
  const w0 = sim.warm, warm = sim.a.pillars[w0].bowl;
  assert.ok(run(sim, 0.1, at(warm.x, warm.z)).some((e) => e.lit === w0));
  const w1 = sim.warm;
  run(sim, 8, at(0, 8));
  assert.notEqual(sim.warm, w1);
});

/** A bot: hides behind an unlit pillar while it winds up, lights the bowl while it's dazed, gets out from under things, and jumps the rings. */
const COAL_OK = (c, sim, p) => Math.hypot(c.x - p.x, c.z - p.z) < 9 && sim.state !== 'windup' && sim.state !== 'charge';
function bot(def) {
  const sim = new BossSim(def), b = new Body(), P = sim.a.pillars;
  b.place(sim.a.start.x, 0.05, sim.a.start.z);
  let hits = 0, t = 0, held = 0;
  const keep = MOVE.airJumps; MOVE.airJumps = 0;
  try {
    for (; t < 300 && !sim.free; t += DT) {
      const p = b.pos;
      const pil = P.filter((k) => !sim.lit[k.k]).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z))[0];
      let goal, wait = false;
      const nearBowl = () => P.filter((k) => !sim.lit[k.k]).sort((a, c) => Math.hypot(a.bowl.x - p.x, a.bowl.z - p.z) - Math.hypot(c.bowl.x - p.x, c.bowl.z - p.z))[0]?.bowl;
      const coal = sim.coals.filter((c) => COAL_OK(c, sim, p))[0];
      if (sim.state === 'dazed' && sim.pillar === -1) goal = nearBowl();
      else if (sim.state === 'dazed' && sim.way('crash') && !sim.lit[sim.pillar]) goal = P[sim.pillar].bowl;
      else if (sim.carrying) goal = nearBowl();
      else if (coal) goal = coal;
      else if (sim.way('flare') && sim.warm >= 0 && Math.hypot(P[sim.warm].bowl.x - p.x, P[sim.warm].bowl.z - p.z) < 6) goal = P[sim.warm].bowl;
      else if (sim.state === 'rest') { goal = { x: sim.x, z: sim.z }; if (b.grounded && Math.hypot(sim.x - p.x, sim.z - p.z) < 2.6) { b.pressJump(); held = 0.3; } }
      else if (sim.way('sneak') && sim.state !== 'windup' && sim.state !== 'charge') {
        wait = sim.state === 'watch';
        const dd = Math.hypot(sim.x - p.x, sim.z - p.z);
        goal = wait ? { x: p.x, z: p.z } : dd < SPOT.near + 1.5 ? { x: p.x + ((p.x - sim.x) / dd) * 3, z: p.z + ((p.z - sim.z) / dd) * 3 } : nearBowl();
      }
      else if (!pil) goal = { x: p.x, z: p.z };
      else { const dx = pil.x - sim.x, dz = pil.z - sim.z, d = Math.hypot(dx, dz) || 1; goal = { x: pil.x + (dx / d) * (def.pillar.r + 1.0), z: pil.z + (dz / d) * (def.pillar.r + 1.0) }; }
      // Something coming down near her, or bursting up under her: out from it, sideways.
      const danger = [...sim.shots.filter((n) => n.flight - n.t < 0.7).map((n) => [n, SHOT.r]), ...sim.strikes.filter((s) => s.t > -0.2).map((s) => [s, STRIKE.r])]
        .find(([n, r]) => Math.hypot(n.x - p.x, n.z - p.z) < r + 0.5);
      if (danger && !wait) { const [n] = danger, dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz) || 1; goal = { x: p.x + (dx / d) * 2, z: p.z + (dz / d) * 2 }; }
      // A ring about to reach her: jump.
      if (b.grounded && sim.waves.some((w) => { const g = Math.hypot(p.x - w.x, p.z - w.z) - w.r; return g > 0 && g < 0.9; })) { b.pressJump(); held = 0.2; }
      else if ((held -= DT) <= 0 && sim.state !== 'rest') b.releaseJump();
      goal ??= { x: p.x, z: p.z };
      const dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz);
      b.step(DT, d > 0.15 ? { x: dx / d, z: dz / d } : { x: 0, z: 0 }, sim.world);
      for (const e of sim.update(DT, b)) if (e.hit) { hits++; (globalThis.HITS ??= {})[def.id] = [...(globalThis.HITS[def.id] ?? []), Object.keys(e).filter((k) => k !== 'hit' && k !== 'at')[0] + '@' + sim.state + ':' + t.toFixed(1)]; }
    }
  } finally { MOVE.airJumps = keep; }
  return { t, hits, free: sim.free, lamps: sim.lamps };
}

for (const def of ALL) {
  test(`a bot can free ${def.name}, keeping its hearts`, () => {
    const r = bot(def);
    assert.ok(r.free, JSON.stringify(r));
    assert.ok(r.hits < 4, JSON.stringify(r) + ' ' + JSON.stringify(globalThis.HITS?.[def.id]));
    console.log(`  bot freed ${def.name} in ${r.t.toFixed(1)} s, hit ${r.hits} times`);
  });
}

test('the last boss fights in rounds: each with its own ways and attacks, the next once enough bowls are lit', () => {
  const def = ALL.find((d) => d.rounds), sim = new BossSim(def);
  assert.equal(def.zone, 'volcano');
  assert.ok(def.bowls > Math.max(...ALL.filter((d) => d !== def).map((d) => d.bowls)), 'more bowls than any other fight');
  const seen = [];
  for (let n = 0; n < def.bowls; n++) {
    sim.lit = sim.lit.map((_, k) => k < n);
    seen.push(sim.round);
    assert.ok(sim.round.ways.every((w) => sim.way(w)) && sim.round.attacks.every((k) => sim.has(k)));
  }
  assert.equal(new Set(seen).size, def.rounds.length, 'every round comes');
  assert.ok(!sim.way('sneak'));
});
