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
