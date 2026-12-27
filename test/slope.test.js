// The Sled Run: an open mountainside, ridden freely (slopeWorld.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SlopeSim, KICKERS, CREVASSES, STEPS, COINS, TREES, ROCKS, CHECKPOINTS, PAR, JUMP, G, base, cx, edges, ground, gradeAt } from '../src/slopeWorld.js';
import { ride, climbSteps } from './slopeBot.js';

const SINGLE = (JUMP * JUMP) / (2 * G), DOUBLE = 4.3;

test('a careful rider gets down, by the kickers or by the bridges, and inside the fast time', () => {
  for (const how of [{}, { bridge: true }, { jumpLips: false }]) {
    const r = ride(how);
    assert.ok(r.finished && r.falls === 0 && r.hits <= 1, `${JSON.stringify(how)}: ${JSON.stringify(r)}`);
    assert.ok(r.time < PAR * 0.9, `${JSON.stringify(how)}: ${r.time}`);
  }
});

test('every crevasse: a kicker alone throws her over at a good speed, a jump off its lip from slow; a plain jump needs some speed', () => {
  const over = (x, s0, c, v, when) => {
    const sim = new SlopeSim();
    sim.reset({ s: s0, x });
    sim.speed = v;
    for (let i = 0; i < 400; i++) {
      const ev = sim.update(1 / 60, { jump: when(sim) });
      sim.speed = Math.max(sim.speed, v * 0.98);
      if (ev.some((e) => e.type === 'fall')) return false;
      ev.length = 0;
      if (sim.s > c.s + c.len + 4) return true;
    }
    return false;
  };
  for (const c of CREVASSES) {
    const k = KICKERS.find((q) => q.s < c.s && c.s - q.s < 20), kx = cx(k.s) + k.off, lip = (s) => s.grounded && s.s > k.s + k.len - 0.5;
    assert.ok(over(kx, k.s - 3, c, 15, () => false), `kicker alone at ${c.s}`);
    assert.ok(!over(kx, k.s - 3, c, 8, () => false), `kicker alone, slow, at ${c.s}`);
    assert.ok(over(kx, k.s - 3, c, 9, lip), `kicker and a jump at ${c.s}`);
    const away = cx(c.s) - c.bridge.off * 0.5;
    assert.ok(!over(away, c.s - 6, c, 4, (s) => s.grounded && s.s > c.s - 1), `crawling jump at ${c.s}`);
    assert.ok(over(away, c.s - 6, c, 10, (s) => s.grounded && s.s > c.s - 1), `jump at ${c.s}`);
    // (and the bridge is solid all the way over)
    for (let s = c.s; s < c.s + c.len; s += 0.5) assert.notEqual(ground(cx(c.s) + c.bridge.off, s), null);
  }
});

test('the steps of ice: each too high for a single jump, not too high for a double; climbed only with the Boots', () => {
  let below = base(STEPS[0].s0 - 4);
  for (const t of STEPS) {
    assert.ok(t.top - below > SINGLE + 0.15 && t.top - below < DOUBLE, `${t.top - below}`);
    below = t.top;
  }
  assert.ok(gradeAt(STEPS[0].s0) < 0.06, 'the steps stand on the level shelf (no flying up to them off a slope)');
  for (const v of [6, 10, 14]) {
    assert.deepEqual(climbSteps({ speed: v }), { steps: 4, secret: true });
    assert.equal(climbSteps({ speed: v, boots: false }).steps, 0);
  }
});

test('nothing grows on a kicker or a bridge, or out past the edges, and each lantern post has room', () => {
  for (const q of [...TREES, ...ROCKS]) {
    const [l, r] = edges(q.s);
    assert.ok(q.x > l && q.x < r);
    for (const k of KICKERS) assert.ok(!(q.s > k.s - 5 && q.s < k.s + k.len + 8 && Math.abs(q.x - (cx(k.s) + k.off)) < k.w / 2 + 1.5), 'tree on a kicker');
    for (const c of CREVASSES) assert.ok(!(q.s > c.s - 6 && q.s < c.s + c.len + 8));
    for (const p of CHECKPOINTS) assert.ok(Math.abs(q.s - p.s) > 10);
  }
  assert.ok(TREES.length > 50 && ROCKS.length >= 4);
});

test('every coin can be got: on the snow, or along the flight off a kicker', () => {
  const air = new Set();
  for (const k of KICKERS) {
    // Off this kicker at 13 m/s, steering straight: which coins does she fly through?
    const sim = new SlopeSim();
    sim.reset({ s: k.s - 6, x: cx(k.s) + k.off });
    sim.speed = 13;
    for (let i = 0; i < 120; i++) { sim.update(1 / 60, {}); sim.speed = Math.max(sim.speed, 12.9); for (const e of sim.events.splice(0)) if (e.type === 'coin') air.add(e.id); }
  }
  for (const c of COINS) {
    const g = ground(c.x, c.s);
    assert.ok(air.has(c.id) || (g !== null && c.y - g < SINGLE + 0.5), `coin ${c.id} at ${c.s.toFixed(1)}`);
    for (const q of TREES) assert.ok(Math.hypot(q.x - c.x, q.s - c.s) > q.r + 0.6, `coin ${c.id} in a fir`);
  }
  assert.equal(COINS.length, 12);
});

test('the twelve coins are four lines of three on easy snow: well clear of firs, rocks, kickers and crevasses', () => {
  for (const c of COINS) {
    for (const q of [...TREES, ...ROCKS]) assert.ok(Math.hypot(q.x - c.x, q.s - c.s) - q.r > 5, `coin ${c.id} near a fir or rock`);
    for (const k of KICKERS) assert.ok(c.s < k.s - 10 || c.s > k.s + k.len + 15 || Math.abs(c.x - (cx(k.s) + k.off)) > k.w / 2 + 3, `coin ${c.id} by a kicker`);
    for (const v of CREVASSES) assert.ok(c.s < v.s - 15 || c.s > v.s + v.len + 10, `coin ${c.id} by a crevasse`);
  }
  for (let i = 0; i < 12; i += 3) assert.ok(Math.abs(COINS[i].x - COINS[i + 2].x) < 3 && COINS[i + 2].s - COINS[i].s <= 12, `line ${i / 3}`);
});

test('the coins make one line down the slope: never two side by side, so all of them can be had', async () => {
  const { COINS } = await import('../src/slopeWorld.js');
  const cs = [...COINS].sort((a, b) => a.s - b.s);
  for (let i = 1; i < cs.length; i++) {
    const a = cs[i - 1], b = cs[i], ds = b.s - a.s, dx = Math.abs(b.x - a.x);
    assert.ok(dx <= ds * 0.6 + 1.2, `coins at ${a.s.toFixed(1)} and ${b.s.toFixed(1)} are ${dx.toFixed(1)} m apart across the slope`);
  }
});
