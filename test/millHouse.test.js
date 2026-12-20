import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body } from '../src/physics.js';

test('Wren cannot walk into the mill in the Meadow, from any side', async () => {
  globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) };
  globalThis.window ??= { innerWidth: 1000 };
  const { buildMeadow, groundHeight, MILL_HOUSE: m } = await import('../src/meadow.js');
  const { world } = buildMeadow();
  const inside = (p) => Math.abs(p.x - m.x) < m.w / 2 && Math.abs(p.z - m.z) < m.d / 2;
  // Walk at the middle of the mill from the west (the Meadow side), the south and the east.
  for (const [sx, sz] of [[-1, 0], [0, 1], [1, 0]]) {
    const body = new Body(), x = m.x + sx * (m.w / 2 + 2), z = m.z + sz * (m.d / 2 + 2);
    body.place(x, groundHeight(x, z) + 0.05, z);
    for (let i = 0; i < 120 * 4; i++) body.step(1 / 120, { x: -sx, z: -sz }, world);
    assert.ok(!inside(body.pos), `walked in from ${sx},${sz}`);
  }
});
