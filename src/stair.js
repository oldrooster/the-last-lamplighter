// The secret's stair, for the open games (the Dust Storm, the Wisp Chase, the Thorn Maze, the
// Echoing Stones, the Bell Tower, the Lost Temple, the Hidden Grotto): a column of stone with four
// ledges spiralling up round it, each a quarter turn on and a double jump higher than the last (one
// jump never reaches the next), the ember on the top one. Compact: it stands in a corner.
import * as THREE from 'three';

export const STAIR = { rises: [2.8, 2.7, 2.8, 2.7], r: 1.9, size: 2.0, thick: 0.35, column: 1.0 };

/** The solids of a stair round (x, z), starting from the floor at y; `start` is the first ledge's direction. */
export function spiralStair({ x, z, y, start = 0, turn = 1, rises = STAIR.rises, look = 'ledge', r = STAIR.r, size = STAIR.size, column = STAIR.column }) {
  const ledges = [];
  let top = y;
  rises.forEach((rise, i) => {
    top += rise;
    const a = start + turn * i * (Math.PI / 2), lx = x + Math.sin(a) * r, lz = z + Math.cos(a) * r, h = size / 2;
    ledges.push({ kind: 'box', min: [lx - h, top - STAIR.thick, lz - h], max: [lx + h, top, lz + h], look });
  });
  const col = { kind: 'cyl', x, z, r: column, bottom: y - 0.5, top: top + 1.2, look: 'stairColumn' };
  const last = ledges.at(-1);
  const secret = { x: (last.min[0] + last.max[0]) / 2, y: top + 1, z: (last.min[2] + last.max[2]) / 2 };
  return { x, z, y, size, ledges, column: col, solids: [col, ...ledges], secret, top };
}

/** Draws a stair into a Batch: the column, its slabs, moss on top. Colours to suit the place. */
export function drawStair(b, st, { stone = '#6a665e', dark = '#57534c', moss = '#55753f', kind = 'stone' } = {}) {
  const c = st.column, h = c.top - c.bottom - 0.12; // (its top inside the cap, no faces meeting)
  b.as(kind).add(new THREE.CylinderGeometry(c.r * 0.92, c.r * 1.15, h, 8).translate(0, h / 2, 0), dark, c.x, c.bottom, c.z, 0.3);
  b.as(kind).add(new THREE.CylinderGeometry(c.r * 1.0, c.r * 0.92, 0.3, 8), stone, c.x, c.top - 0.15 + 0.01, c.z, 0.3);
  for (const s of st.ledges) {
    const w = s.max[0] - s.min[0], d = s.max[2] - s.min[2], x = (s.min[0] + s.max[0]) / 2, z = (s.min[2] + s.max[2]) / 2;
    b.as(kind).add(new THREE.BoxGeometry(w, s.max[1] - s.min[1], d), stone, x, (s.min[1] + s.max[1]) / 2, z);
    // (a wedge under it, back into the column)
    const a = Math.atan2(x - c.x, z - c.z);
    b.as(kind).add(new THREE.CylinderGeometry(0.01, w * 0.42, 0.9, 4).rotateX(Math.PI).rotateY(Math.PI / 4), dark, x - Math.sin(a) * 0.25, s.min[1] - 0.45 - 0.01, z - Math.cos(a) * 0.25, a);
    if (moss) b.as('moss').add(new THREE.BoxGeometry(w * 0.9, 0.06, d * 0.9), moss, x, s.max[1] + 0.025, z);
  }
  b.as('plain');
}
