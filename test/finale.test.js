// The end of the story: the last boss at the First Flame, and Hazel keeping count afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tally, freshSave, TASKS } from '../src/rules.js';
import { BOSSES, bossOf } from '../src/bosses.js';

const lands = [['A', [{ id: 'a1' }, { id: 'a2' }]], ['B', [{ id: 'b1' }]]];

test('Hazel counts the embers and the secret ones, land by land', () => {
  const save = freshSave();
  let t = tally(save, lands);
  assert.equal(t.of, 9); assert.equal(t.ofSecrets, 3); assert.equal(t.embers, 0); assert.ok(!t.allEmbers && !t.allSecrets);
  save.embers.a1 = { finish: true, fast: true, coins: false, secret: true };
  t = tally(save, lands);
  assert.deepEqual(t.rows[0], { name: 'A', embers: 2, of: 6, secrets: 1, ofSecrets: 2 });
  for (const id of ['a1', 'a2', 'b1']) save.embers[id] = Object.fromEntries(TASKS.map((k) => [k, true]));
  t = tally(save, lands);
  assert.ok(t.allEmbers && !t.allSecrets, 'every ember, but not every secret one');
  for (const id of ['a1', 'a2', 'b1']) save.embers[id].secret = true;
  assert.ok(tally(save, lands).allSecrets);
});

test('the last boss is the Volcano’s, the last of all', () => {
  const heart = bossOf('volcano');
  assert.equal(heart.id, 'heart');
  assert.ok(heart.last);
  assert.ok(Object.values(BOSSES).every((b) => b === heart || b.level < heart.level));
});

// Every game in the world has a secret ember, or there would be no reaching the third ending.
import fs from 'node:fs';
import { buildCourse } from '../src/course.js';
import { buildDash } from '../src/runner.js';
import { GAMES } from '../src/zone.js';
import { FEN_GAMES } from '../src/fenWorld.js';
import { JUNGLE_GAMES } from '../src/jungleWorld.js';
import { FALLS_GAMES } from '../src/fallsWorld.js';
import { BAD_GAMES } from '../src/badlandsWorld.js';
import { CANYON_GAMES } from '../src/canyonWorld.js';
import { FOREST_GAMES } from '../src/forestWorld.js';
import { MOUNTAIN, SNOW, VOLCANO } from '../src/highWorld.js';

// (the games that aren't courses or lane runs keep their secret embers in their own rules)
const OWN_SECRET = ['bell', 'temple', 'sled', 'lake', 'grotto', 'wisp', 'storm', 'fogwind', 'echo', 'maze', 'ferry'];
const LANES = ['cave', 'flume', 'rapids', 'chase'];

test('every game in the world has a secret ember to find', async () => {
  const all = [GAMES, FEN_GAMES, JUNGLE_GAMES, FALLS_GAMES, BAD_GAMES, CANYON_GAMES, FOREST_GAMES, MOUNTAIN.GAMES, SNOW.GAMES, VOLCANO.GAMES].flat().map((g) => g.id);
  assert.equal(all.length, 30);
  const found = new Set(OWN_SECRET);
  const dir = new URL('../src/levels/', import.meta.url);
  for (const f of fs.readdirSync(dir)) {
    const m = await import(new URL(f, dir));
    const level = m.default ?? Object.values(m).find((v) => v?.id);
    const secret = LANES.includes(level.id) ? buildDash(level).secret : buildCourse(level).secret;
    if (secret && Number.isFinite(secret.y)) found.add(level.id);
  }
  for (const id of all) assert.ok(found.has(id), `${id} has no secret ember`);
});
