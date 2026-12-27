// Every lantern (checkpoint) on every course stands on firm ground: not over a gap, a crust that
// crumbles or something that moves, or she'd drop straight off when she comes back to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildCourse, checkpointGround } from '../src/course.js';

const DIR = new URL('../src/levels/', import.meta.url);
const LANES = ['canyonRapids.js', 'fogChase.js', 'logFlume.js', 'rumblingCave.js', 'runawayMine.js'];

test('every checkpoint on every course is on firm ground', async () => {
  for (const f of fs.readdirSync(DIR)) {
    if (LANES.includes(f)) continue;
    const c = buildCourse((await import(new URL(f, DIR))).default);
    c.checkpoints.forEach((cp, i) => assert.notEqual(checkpointGround(c, cp), null, `${f} checkpoint ${i} at ${cp.dist.toFixed(1)} m`));
  }
});

test('the secret ledges off to one side of the way stand clear of it', async () => {
  const { overlaps, toWorld } = await import('../src/physics.js');
  for (const f of fs.readdirSync(DIR)) {
    if (LANES.includes(f)) continue;
    const level = (await import(new URL(f, DIR))).default, sec = level.pieces.find((p) => p.secret)?.secret;
    if (!sec?.ledge || !sec.side) continue;
    const c = buildCourse(level);
    for (const L of c.solids.filter((s) => s.look === 'ledge')) {
      const [x, z] = toWorld({ x: L.o[0], z: L.o[1], yaw: L.yaw }, (L.min[0] + L.max[0]) / 2, (L.min[2] + L.max[2]) / 2);
      assert.ok(!c.solids.some((s) => s.look !== 'ledge' && overlaps(s, x, z, 0.5)), `${f}: a secret ledge over the way`);
    }
  }
});
