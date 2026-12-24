// The Runaway Mine, seen from the side: the cart rolls on, leaps chasms and boulders, reaches the
// rails above with one leap, can't leap into the low spikes, and a bot can ride it all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import level from '../src/levels/runawayMine.js';
import { MineSim, buildMine, JUMP, SPEED, SPIKES, CART, yOn } from '../src/mineWorld.js';

const DT = 1 / 60;
const L = buildMine(level);
const height = (v) => (v * v) / (2 * JUMP.gravity);

test('the rails: every chasm can be leapt even slowed right down, every upper rail reached with one leap, the secret too, from the upper rails', () => {
  const flight = (2 * JUMP.v) / JUMP.gravity;
  for (const c of L.chasms) assert.ok(c.x1 - c.x0 + CART.half < SPEED.slow * flight * 0.9, `chasm at ${c.x0.toFixed(0)}: ${(c.x1 - c.x0).toFixed(1)} m`);
  for (const t of L.tracks.filter((t) => t.upper && !t.high)) {
    const below = L.tracks.find((b) => !b.upper && t.x0 >= b.x0 && t.x0 <= b.x1);
    const up = t.y0 - yOn(below, t.x0);
    assert.ok(up < height(JUMP.v) - 0.25, `upper rail at ${t.x0.toFixed(0)}: ${up.toFixed(1)} m up`);
  }
  const hi = L.tracks.find((t) => t.high), under = L.tracks.find((t) => t.upper && !t.high && hi.x0 >= t.x0 && hi.x0 <= t.x1);
  const up = hi.y0 - under.y0;
  assert.ok(up < height(JUMP.v) - 0.4, `${up}`);
  const floor = L.tracks.find((b) => !b.upper && hi.x0 >= b.x0 && hi.x0 <= b.x1);
  assert.ok(hi.y0 - yOn(floor, hi.x0) > height(JUMP.v) + 1, 'out of reach from the main rails');
  for (const sp of L.spikes) assert.ok(!L.tracks.some((t) => t.upper && sp.x > t.x0 - 2 && sp.x < t.x1 + 2 && t.y0 > sp.y + 0.5 && t.y0 < sp.y + 5), `spikes at ${sp.x.toFixed(0)} under rails`);
  assert.equal(L.checkpoints.length, 5);
  assert.ok(L.finish.x > 400);
});

test('the cart rolls on by itself, a little slower or faster as she leans', () => {
  const speed = (steer) => { const s = new MineSim(level); for (let t = 0; t < 2; t += DT) s.update(DT, steer); return s.v; };
  assert.ok(speed(0) > SPEED.base && speed(0) < SPEED.base + 0.8); // (rolling a little faster downhill)
  assert.ok(speed(-1) < speed(0) - 1.2 && speed(1) > speed(0) + 1.2);
});

test('a boulder hurts unless leapt; low spikes hurt if leapt into; a chasm is a fall', () => {
  const ride = (sim, until, jumpAt = null) => {
    const ev = [];
    for (let t = 0; t < 30 && sim.x < until; t += DT) {
      if (jumpAt !== null && sim.x >= jumpAt && sim.grounded) { sim.pressJump(); jumpAt = null; }
      ev.push(...sim.update(DT, 0));
      if (ev.some((e) => e.fell)) break;
    }
    return ev;
  };
  const at = (x) => { const s = new MineSim(level); s.x = x; s.track = L.tracks.find((t) => !t.upper && x >= t.x0 && x <= t.x1); s.y = yOn(s.track, x); return s; };
  const rock = L.rocks[0], sp = L.spikes[0], gap = L.chasms[0];
  assert.ok(ride(at(rock.x - 8), rock.x + 2).some((e) => e.hit === 'rock'));
  assert.ok(!ride(at(rock.x - 8), rock.x + 2, rock.x - 2.6).some((e) => e.hit));
  assert.ok(!ride(at(sp.x - 8), sp.x + 2).some((e) => e.hit), 'riding under them is fine');
  assert.ok(ride(at(sp.x - 8), sp.x + 2, sp.x - 2.2).some((e) => e.hit === 'spikes'), 'leaping into them hurts');
  assert.ok(ride(at(gap.x0 - 8), gap.x1 + 3).some((e) => e.fell));
});

/** A copy of the sim to try a choice on. */
const copy = (s) => Object.assign(Object.create(MineSim.prototype), s, { got: new Set(s.got) });
/** Tries a choice ('stay', 'jump', 'double') for a while: dead, or how good. */
function trial(sim, choice, secs = 4) {
  const s = copy(sim);
  let score = 0, pressed = false, again = false;
  if (choice !== 'stay') { s.pressJump(); pressed = true; }
  for (let t = 0; t < secs && !s.done; t += DT) {
    if (choice === 'double' && pressed && !again && s.vy < 1 && !s.grounded) { s.releaseJump(); s.pressJump(); again = true; }
    for (const e of s.update(DT, 0)) {
      if (e.fell || e.hit) return -1e9;
      if ('coin' in e) score += 1;
      if (e.secret) score += 50;
    }
    if (t > (choice === 'stay' ? 1.8 : 0.3) && s.grounded) break; // (safely down again)
  }
  if (!s.grounded && !s.done) return -1e9; // (still in the air: who knows)
  return score + (s.track?.upper ? 0.5 : 0) - (choice === 'stay' ? 0 : 0.2);
}

function bot({ boots }) {
  const sim = new MineSim(level);
  sim.airJumps = boots ? 1 : 0;
  let hits = 0, falls = 0, t = 0, plan = null;
  for (; t < 200 && !sim.done; t += DT) {
    if (sim.grounded) {
      const opts = ['stay', 'jump', ...(boots ? ['double'] : [])].map((c) => [c, trial(sim, c)]);
      const [best, score] = opts.reduce((a, b) => (b[1] > a[1] ? b : a));
      if (best !== 'stay' && score > -1e9) { sim.pressJump(); plan = best; }
    } else if (plan === 'double' && sim.vy < 1 && sim.airLeft > 0) { sim.releaseJump(); sim.pressJump(); plan = null; }
    for (const e of sim.update(DT, 0)) {
      if (e.hit) hits++;
      if (e.fell) { falls++; sim.place(sim.cp); }
    }
    if (sim.grounded) sim.releaseJump();
  }
  return { t, hits, falls, done: sim.done, coins: sim.got.size, secret: sim.secretGot, x: sim.x };
}

test('a bot can ride the whole mine, leaping everything, and reach the secret', () => {
  const r = bot({ boots: false });
  assert.ok(r.done && r.hits === 0 && r.falls === 0, JSON.stringify(r));
  assert.ok(r.secret, JSON.stringify(r));
  assert.ok(r.t < level.parTime, `${r.t.toFixed(1)} s, target ${level.parTime} s`);
  console.log(`  bot rode the mine in ${r.t.toFixed(1)} s, ${r.coins}/${L.coins.length} coins, secret: ${r.secret}`);
});
