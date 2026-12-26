// Every place Wren can go has its own music. (A place without any once broke the game on phones,
// where sound is on: the music is only started after a tap, so nothing else noticed.)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MOODS } from '../src/audio.js';
import { BOSSES } from '../src/bosses.js';

test('every place and every boss has its own music', () => {
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const places = main.match(/const PLACES = \{([^\n]*)\}/)[1].split(',').map((x) => x.trim().split(':')[0]).filter((x) => /^\w+$/.test(x));
  assert.ok(places.length > 40);
  for (const p of [...places, ...Object.keys(BOSSES)]) assert.ok(MOODS[p], `${p} has no music`);
});
