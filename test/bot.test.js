// A simple bot runs the whole Whispering Wood with the real physics, to prove it
// can be finished (hazards aside), and to see how long a good run takes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, CourseSim, nearestOnPath, lavaY } from '../src/course.js';
import { Body, floorBelow, topOf, MOVE, toWorld, toLocal, turn } from '../src/physics.js';
import wood from '../src/levels/whisperingWood.js';
import mill from '../src/levels/oldMill.js';
import vines from '../src/levels/vineSwing.js';
import canopy from '../src/levels/canopyWalk.js';

const DT = 1 / 120;

/** The middle of a solid, in the world. */
function centre(s) {
  if (s.kind === 'cyl') return [s.x, s.z];
  return toWorld({ x: s.o[0], z: s.o[1], yaw: s.yaw }, (s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2);
}

/** A point `d` metres further along the path than spine point `i`. */
const along = (course, i, d) => course.spine[Math.min(course.spine.length - 1, Math.max(0, i + Math.round(d * 2)))];

export function botRun(level, limit = 300, { boots = false } = {}) {
  const keepJumps = MOVE.airJumps;
  MOVE.airJumps = boots ? 1 : 0;
  try { return botRunning(level, limit, boots); } finally { MOVE.airJumps = keepJumps; }
}
function botRunning(level, limit, boots) {
  const course = buildCourse(level), sim = new CourseSim(course), body = new Body();
  const reach = boots ? 4.2 : 2.2; // (how high it will try to land: with the Boots, two jumps)
  let twice = false; // (this jump needs the second, in mid-air)
  const start = course.checkpoints[0];
  body.place(start.x, start.y, start.z);
  let t = 0, waiting = 0, hold = 0, target = null, at = 0, ground = start.y;
  let chaseD = level.chase ? start.dist - level.chase.lead : null, closest = Infinity; // (a chaser: as main.js runs it)
  const steps = course.solids.filter((s) => s.kind === 'box' || s.look === 'gear');

  /** What to stand on near the path, d metres ahead: the solid nearest the middle there. */
  const footAt = (d, y) => {
    const sp = along(course, at, d);
    let best = null, bd = 2.6, under = null;
    for (const s of steps) {
      if (s.off || topOf(s) > y + reach || topOf(s) < y - 2.5 || s.hidden) continue; // (not a floor far below, in the mill)
      // (on a zig-zag one stretch runs over another: the one nearest the path's own height there)
      if (s.kind === 'box' && toLocal({ x: s.o[0], z: s.o[1], yaw: s.yaw }, sp.x, sp.z).every((v, k) => v >= [s.min[0], s.min[2]][k] - 0.3 && v <= [s.max[0], s.max[2]][k] + 0.3)) {
        if (!under || Math.abs(topOf(s) - sp.y) < Math.abs(topOf(under) - sp.y)) under = s;
        continue;
      }
      const [cx, cz] = centre(s), dd = Math.hypot(cx - sp.x, cz - sp.z);
      if (dd < bd) { bd = dd; best = s; }
    }
    return under ?? best;
  };

  while (t < limit) {
    sim.update(DT, body);
    // On a vine: swing, and let go on the way up at the front.
    if (sim.hold) {
      sim.swing(DT, body);
      if (sim.hold.vine.w > 0 && sim.hold.vine.a > 0.55) sim.letGo(body);
      t += DT;
      continue;
    }
    const p = body.pos;
    if (p.y < course.killY) return { finished: false, fell: true, dist: course.spine[at].dist, t };
    at = nearestOnPath(course, p.x, p.z, at, p.y);
    const here = course.spine[at];
    if (here.dist >= course.finish.dist) return { finished: true, t, closest };
    if (chaseD !== null) {
      const ch = level.chase, k = Math.min(1, Math.max(0, chaseD / course.finish.dist));
      chaseD += (ch.speed + (ch.end - ch.speed) * k) * DT;
      closest = Math.min(closest, ch.rise ? p.y - lavaY(course, chaseD) : here.dist - chaseD);
      if (ch.rise ? p.y < lavaY(course, chaseD) + 0.15 : chaseD >= here.dist - 0.4) return { finished: false, caught: true, dist: here.dist, t };
    }
    if (course.lever && here.dist > course.lever.dist) sim.power();
    // In the mill, a drop of more than 4 m is a fall (onto a floor far below).
    if (body.grounded) ground = p.y;
    else if (p.y < ground - 4) return { finished: false, fell: true, dist: here.dist, t };

    // Head for the next thing to stand on, in the path's frame.
    const ahead2 = along(course, at, 2).yaw, yaw = Math.cos(ahead2 - here.yaw) < 0 ? here.yaw : ahead2, frame = { x: p.x, z: p.z, yaw }; // (not round a switchback until it is up on it)
    const next = footAt(2.2, p.y) ?? footAt(0.8, p.y);
    const aim = target ? centre(target) : next ? centre(next) : [here.x, here.z];
    const [ax] = toLocal(frame, aim[0], aim[1]);
    const local = { x: Math.max(-1, Math.min(1, ax * 2)), z: -1 };

    if (body.grounded) {
      target = null;
      const [ox, oz] = turn(yaw, 0, -0.3), [wx, wz] = turn(yaw, 0, -0.6);
      const edge = !(floorBelow(course, p.x + ox, p.z + oz, p.y + MOVE.step, 0.2).y > p.y - 1);
      const [fx, fz] = turn(yaw, 0, -1.1);
      const edgeSoon = !(floorBelow(course, p.x + fx, p.z + fz, p.y + MOVE.step, 0.2).y > p.y - 1);
      const wall = floorBelow(course, p.x + wx, p.z + wz, p.y + 2, 0.2).y > p.y + MOVE.step;
      // What is there to land on further on?
      let land = null;
      for (let d = 0.8; d <= 4.2 && edgeSoon; d += 0.1) {
        const s = footAt(d, p.y);
        // (A waterwheel's bucket only on its way up, and not too high yet.)
        const rising = !s?.motion?.wheel || (Math.sin(s.motion.phase + (sim.t / s.motion.wheel.period) * Math.PI * 2) > 0.15 && topOf(s) < p.y + 0.8);
        if (s && rising && topOf(s) > p.y - (level.chase ? 2.6 : 1.2) && topOf(s) <= p.y + reach - 0.3 && !s.crumble?.state?.startsWith('f')) {
          const [cx, cz] = centre(s), [, ahead] = toLocal({ x: p.x, z: p.z, yaw }, cx, cz);
          if (Math.hypot(cx - p.x, cz - p.z) > 1 && ahead < 0) { land = s; break; } // (only things in front)
        }
      }
      // A vine hanging over the gap ahead?
      const vine = edgeSoon && !land ? course.vines.find((v) => Math.hypot(v.x - p.x, v.z - p.z) < 7 && toLocal({ x: p.x, z: p.z, yaw }, v.x, v.z)[1] < 0) : null;
      const ride = body.on?.motion?.wheel;
      if (ride && topOf(body.on) < ride.y + ride.R * 2 - 0.4) {
        local.z = 0; // riding a bucket up: stay on until it is near the top
        local.x = 0;
      } else if (wall) {
        hold = 0.5;
        body.pressJump();
      } else if (land && !edge) {
        // Run on to the edge, then jump.
      } else if (land) {
        target = land; // (followed as it moves)
        hold = 0.5;
        twice = topOf(land) > p.y + 1.6;
        body.pressJump();
        waiting = 0;
      } else if (wall) {
        hold = 0.5;
        body.pressJump();
      } else if (vine && !(vine.a < -0.25 && vine.w < 0)) {
        // Wait near the edge until the vine swings back towards her...
        local.z = 0;
        local.x = 0;
      } else if (vine && edge) {
        // ...then run on to the edge, and leap at it.
        hold = 0.5;
        body.pressJump();
      } else if (vine) {
        // (running on to the edge)
      } else if (edgeSoon && !land) {
        local.z = 0; // wait for a platform to come
        waiting += DT;
        if (waiting > 15) return { finished: false, stuck: true, dist: here.dist, t };
      }
    } else {
      hold -= DT;
      if (twice && body.vel.y < 1.5) { body.releaseJump(); body.pressJump(); twice = false; hold = 0.5; }
      else if (hold <= 0) body.releaseJump();
      // Steer in the air towards the middle of where it means to land.
      if (target) {
        const [tx, tz] = toLocal(frame, ...centre(target));
        local.x = Math.max(-1, Math.min(1, tx * 1.5));
        local.z = Math.max(-1, Math.min(1, tz * 1.5));
      }
    }
    const [wx, wz] = turn(yaw, local.x, local.z), len = Math.max(1, Math.hypot(wx, wz));
    body.step(DT, { x: wx / len, z: wz / len }, course);
    sim.grab(body);
    t += DT;
  }
  return { finished: false, timeout: true, dist: course.spine[at].dist, t };
}

test('a simple bot can run the whole Whispering Wood', () => {
  const r = botRun(wood);
  assert.ok(r.finished, `bot stopped: ${JSON.stringify(r)}`);
  assert.ok(r.t < wood.parTime, `bot took ${r.t.toFixed(1)} s, target is ${wood.parTime} s`);
  console.log(`  bot finished in ${r.t.toFixed(1)} s (target ${wood.parTime} s)`);
});

test('a simple bot can climb the whole Old Mill', () => {
  const r = botRun(mill);
  assert.ok(r.finished, `bot stopped: ${JSON.stringify(r)}`);
  assert.ok(r.t < mill.parTime, `bot took ${r.t.toFixed(1)} s, target is ${mill.parTime} s`);
  console.log(`  bot finished the mill in ${r.t.toFixed(1)} s (target ${mill.parTime} s)`);
});

test('a simple bot can cross every bridge of the Canopy Walk', () => {
  const r = botRun(canopy);
  assert.ok(r.finished, `bot stopped: ${JSON.stringify(r)}`);
  assert.ok(r.t < canopy.parTime, `bot took ${r.t.toFixed(1)} s, target is ${canopy.parTime} s`);
  console.log(`  bot finished the Canopy Walk in ${r.t.toFixed(1)} s (target ${canopy.parTime} s)`);
});

test('a simple bot can swing all the way through the Vine Swing', () => {
  const r = botRun(vines);
  assert.ok(r.finished, `bot stopped: ${JSON.stringify(r)}`);
  assert.ok(r.t < vines.parTime, `bot took ${r.t.toFixed(1)} s, target is ${vines.parTime} s`);
  console.log(`  bot finished the Vine Swing in ${r.t.toFixed(1)} s (target ${vines.parTime} s)`);
});

test('a simple bot can climb the whole Misty Ascent', async () => {
  const ascent = (await import('../src/levels/mistyAscent.js')).default;
  const r = botRun(ascent, 300, { boots: true });
  assert.ok(r.finished, `bot stopped: ${JSON.stringify(r)}`);
  assert.ok(r.t < ascent.parTime * 0.75, `bot took ${r.t.toFixed(1)} s, target is ${ascent.parTime} s`);
  console.log(`  bot finished the Misty Ascent in ${r.t.toFixed(1)} s (target ${ascent.parTime} s)`);
});

test('without the Boots, the Misty Ascent stops at the first column of rock', async () => {
  const ascent = (await import('../src/levels/mistyAscent.js')).default;
  const r = botRun(ascent, 60);
  assert.ok(!r.finished && r.dist < 30, JSON.stringify(r));
});

test('a simple bot can hop the whole Hoodoo Hop, without the Boots', async () => {
  const hoodoos = (await import('../src/levels/hoodooHop.js')).default;
  const r = botRun(hoodoos);
  assert.ok(r.finished, `bot stopped: ${JSON.stringify(r)}`);
  assert.ok(r.t < hoodoos.parTime * 0.8, `bot took ${r.t.toFixed(1)} s, target is ${hoodoos.parTime} s`);
  console.log(`  bot finished the Hoodoo Hop in ${r.t.toFixed(1)} s (target ${hoodoos.parTime} s)`);
});

test('a simple bot can climb the whole of the Cliff Dwellings, without the Boots', async () => {
  const lvl = (await import('../src/levels/cliffDwellings.js')).default;
  const r = botRun(lvl);
  assert.ok(r.finished, `bot stopped: ${JSON.stringify(r)}`);
  assert.ok(r.t < lvl.parTime * 0.8, `bot took ${r.t.toFixed(1)} s, target is ${lvl.parTime} s`);
  console.log(`  bot finished the Cliff Dwellings in ${r.t.toFixed(1)} s (target ${lvl.parTime} s)`);
});

test('a simple bot can climb the whole Hollow Oak, with the Boots, and not without', async () => {
  const oak = (await import('../src/levels/hollowOak.js')).default;
  const r = botRun(oak, 300, { boots: true });
  assert.ok(r.finished, `bot stopped: ${JSON.stringify(r)}`);
  // (the fast ember here is a real speed run: about what a careful bot manages, not a lot more)
  assert.ok(r.t < oak.parTime * 1.1, `bot took ${r.t.toFixed(1)} s, target is ${oak.parTime} s`);
  console.log(`  bot finished the Hollow Oak in ${r.t.toFixed(1)} s (target ${oak.parTime} s)`);
  const no = botRun(oak, 60);
  assert.ok(!no.finished && no.dist < 30, JSON.stringify(no));
});

test('the Hollow Oak’s secret: off the back of the start, down a stair of ledges, out of sight; the Boots climb back', async () => {
  const oak = (await import('../src/levels/hollowOak.js')).default;
  const { buildCourse } = await import('../src/course.js');
  const { jumpHeight, doubleJumpHeight, MOVE } = await import('../src/physics.js');
  const c = buildCourse(oak), st = c.checkpoints[0], sec = c.secret;
  const ledges = c.solids.filter((s) => s.look === 'ledge' && s.max[1] < 0).sort((a, b) => b.max[1] - a.max[1]);
  assert.equal(ledges.length, 4);
  const keep = MOVE.airJumps;
  MOVE.airJumps = 1;
  const one = jumpHeight(1), two = doubleJumpHeight();
  MOVE.airJumps = keep;
  let prev = 0;
  for (const l of ledges) { const up = prev - l.max[1]; assert.ok(up > one + 0.5 && up < two - 0.6, `${up}`); prev = l.max[1]; }
  // Well out of the start's view: far behind her and far below.
  assert.ok(Math.hypot(sec.x - st.x, sec.z - st.z) > 12 && st.y - sec.y > 8, JSON.stringify({ st, sec }));
  assert.ok(sec.y - 1 > c.killY + 3, 'falling to it is safe');
});

test('the Cliff Dwellings’ secret: four ledges up off the wall side, each two jumps, clear of the way and the pots', async () => {
  const lvl = (await import('../src/levels/cliffDwellings.js')).default;
  const { buildCourse, nearestOnPath } = await import('../src/course.js');
  const { jumpHeight, doubleJumpHeight, MOVE, toWorld } = await import('../src/physics.js');
  const c = buildCourse(lvl);
  const ledges = c.solids.filter((s) => s.look === 'ledge').sort((a, b) => a.max[1] - b.max[1]);
  assert.equal(ledges.length, 4);
  const keep = MOVE.airJumps;
  MOVE.airJumps = 1;
  const one = jumpHeight(1), two = doubleJumpHeight();
  MOVE.airJumps = keep;
  for (const [i, l] of ledges.entries()) {
    const up = l.max[1] - (i ? ledges[i - 1].max[1] : l.max[1] - 2.8);
    assert.ok(up > one + 0.4 && up < two - 0.8, `${up}`);
    const [x, z] = toWorld({ x: l.o[0], z: l.o[1], yaw: l.yaw }, (l.min[0] + l.max[0]) / 2, (l.min[2] + l.max[2]) / 2);
    const sp = c.spine[nearestOnPath(c, x, z)];
    assert.ok(Math.hypot(x - sp.x, z - sp.z) > c.width / 2 + 1.5, 'off to the side of the way');
    for (const sw of c.swings) { const [sx, sz] = toWorld(sw.f, 0, sw.lz); assert.ok(Math.hypot(x - sx, z - sz) > 5, 'clear of the pots'); }
  }
});
