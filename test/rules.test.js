import { test } from 'node:test';
import assert from 'node:assert/strict';
import { embersFor, recordRun, emberCount, canOpenGate, loadSave, writeSave, freshSave, formatTime } from '../src/rules.js';

const level = { id: 'wood', parTime: 80 };

test('the three embers', () => {
  assert.deepEqual(embersFor(level, 40, { time: 100, coins: 10 }), { finish: true, fast: false, coins: false });
  assert.deepEqual(embersFor(level, 40, { time: 79, coins: 40 }), { finish: true, fast: true, coins: true });
});

test('embers can be earned on different runs and are only new once', () => {
  const save = freshSave();
  assert.deepEqual(recordRun(save, level, 40, { time: 120, coins: 40 }).fresh, ['finish', 'coins']);
  assert.deepEqual(recordRun(save, level, 40, { time: 70, coins: 2 }).fresh, ['fast']);
  assert.deepEqual(recordRun(save, level, 40, { time: 60, coins: 40 }).fresh, []);
  assert.equal(emberCount(save), 3);
  assert.deepEqual(save.best.wood, { time: 60, coins: 40 });
  save.embers.wood.secret = true;
  assert.equal(emberCount(save), 4);
});

test('three embers open the gate', () => {
  const save = freshSave();
  assert.ok(!canOpenGate(save));
  recordRun(save, level, 40, { time: 200, coins: 0 });
  assert.ok(!canOpenGate(save));
  recordRun(save, level, 40, { time: 60, coins: 40 });
  assert.ok(canOpenGate(save));
});

test('saves survive a round trip, and junk is ignored', () => {
  const store = new Map(), storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const save = loadSave(storage);
  save.seenIntro = true;
  save.meadowCoins.push('stump-1');
  writeSave(storage, save);
  assert.deepEqual(loadSave(storage), save);
  store.set('last-lamplighter-v1', '{oops');
  assert.deepEqual(loadSave(storage), freshSave());
});

test('times read nicely', () => {
  assert.equal(formatTime(65.25), '1:05.3');
  assert.equal(formatTime(9), '0:09.0');
});
