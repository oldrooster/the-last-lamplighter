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

// Every zone's games bring her back to that zone when she leaves them (the Volcano's once didn't,
// and dropped her out in the swamp), and the button on the results says so.
test('every zone’s games lead back to that zone, and the button says where', () => {
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = main.indexOf('function backToMeadow() {'), back = main.slice(start, main.indexOf('\n}\n', start));
  const label = main.slice(main.indexOf("$('r-back').textContent ="), main.indexOf('\n', main.indexOf("$('r-back').textContent =")));
  for (const list of ['FEN_GAMES', 'JUNGLE_GAMES', 'FALLS_GAMES', 'BAD_GAMES', 'CANYON_GAMES', 'FOREST_GAMES', 'MOUNTAIN.GAMES', 'SNOW.GAMES', 'VOLCANO.GAMES']) {
    assert.ok(back.includes(`${list}.some(`), `leaving a game from ${list} doesn't go back to its zone`);
    assert.ok(label.includes(`${list}.some(`), `the results button doesn't name ${list}'s zone`);
  }
});
