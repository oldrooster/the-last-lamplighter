// The upper river: where the Misty Falls' river goes after it leaves the basin. Down a rocky
// channel, round behind the Meadow's cliffs, to the lip where it pours over as the Meadow's
// waterfall. Both the Meadow and the Falls draw it (each place is its own scene), so from either
// end it is the same river.
//
// Wren can walk it, from the Falls: wading down the rocky bed or along the banks, and at the end,
// over the lip with the water and down into the Meadow. `riverWalk` says where she can be and
// how deep it is there; buildUpperRiver can add the bed and banks to a place's solids.
import * as THREE from 'three';
import { Batch, seeded, canvasTexture } from './build.js';
import { FALLS_O, RIVER, RIVER_HALF, WATER as FALLS_WATER, RIVER_DROP } from './fallsWorld.js';
import { nearLine } from './jungleWorld.js';

/** Where it leaves the Falls' own river (local x in the basin), and how much of it runs flat at the end. */
export const JOIN_X = 30, LIP_RUN = 14;

/**
 * The river's middle line (world), with its water's height and half-width at each point, from the
 * Falls' gorge to the Meadow's waterfall lip. `lip` is { x, z, surface, out: [ux, uz] } (out: away
 * from the Meadow). Worked out once, on first use (meadow.js and this file import each other).
 */
let cached = null;
export function upperRiver(lip) {
  if (cached) return cached;
  // Where it joins: on the Falls' river at local x = JOIN_X.
  const i = RIVER.findIndex(([x]) => x > JOIN_X), [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i], k = (JOIN_X - ax) / (bx - ax);
  const start = [FALLS_O.x + ax + (bx - ax) * k, FALLS_O.z + az + (az === bz ? 0 : (bz - az) * k)];
  const top = FALLS_WATER - (JOIN_X - 26) * RIVER_DROP;
  const [ux, uz] = lip.out, near = (d) => [lip.x + ux * d, lip.z + uz * d];
  // Down the gorge, swinging south behind the Meadow's cliffs, then straight in to the lip.
  const ctrl = [start, [-73, -3], [-66.5, -7.5], [-61, -14], [-57.5, -21.5], [-55, -27.5], [-52, -30], near(LIP_RUN + 2), near(LIP_RUN), near(LIP_RUN / 2), near(0)];
  const pts = [];
  for (let c = 0; c < ctrl.length - 1; c++) {
    const p0 = ctrl[Math.max(0, c - 1)], p1 = ctrl[c], p2 = ctrl[c + 1], p3 = ctrl[Math.min(ctrl.length - 1, c + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.9));
    for (let s = c ? 1 : 0; s <= n; s++) {
      const t = s / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, cc, d) => 0.5 * (2 * b + (cc - a) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (3 * b - a - 3 * cc + d) * t3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  let along = 0;
  const out = pts.map(([x, z], n) => { if (n) along += Math.hypot(x - pts[n - 1][0], z - pts[n - 1][1]); return { x, z, along }; });
  const total = along, flatFrom = total - LIP_RUN;
  for (const p of out) {
    const k2 = Math.min(1, p.along / flatFrom);
    p.y = top + (lip.surface - top) * k2; // (steadily down, then level for the last stretch to the lip)
    p.half = 2.25 + (1.9 - 2.25) * Math.min(1, p.along / flatFrom); // (the ribbon is 0.35 wider: as wide as the Falls' where they join) // (narrowing to the lip's notch)
    p.toLip = total - p.along;
  }
  cached = { pts: out, top, total };
  return cached;
}

/**
 * The walk down the river (world): from inside the Falls' basin, out through its gorge, down the
 * upper river and 3 m on past the lip, over the drop. `near(x, z)` says how far (x, z) is from the
 * river's middle, how much room there is either side to walk (the water and its banks; by the last
 * stretch to the lip, only the water's channel), the water's height there, and how far on the lip is.
 */
let walk = null;
export function riverWalk(lip) {
  if (walk) return walk;
  const { pts, total } = upperRiver(lip), [ux, uz] = lip.out;
  const basin = RIVER.filter(([x]) => x >= 20 && x < JOIN_X).map(([x, z]) => [x + FALLS_O.x, z + FALLS_O.z]);
  const line = [...basin, ...pts.map((p) => [p.x, p.z]), [lip.x - ux * 3, lip.z - uz * 3]];
  let length = 0, basinLen = 0;
  for (let i = 1; i < line.length; i++) { length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (i === basin.length) basinLen = length; }
  const near = (x, z) => {
    const n = nearLine(line, x, z), along = n.t * length - basinLen;
    if (along < 0) { // (still in the Falls' own gorge)
      const lx = n.x - FALLS_O.x;
      return { d: n.d, x: n.x, z: n.z, room: RIVER_HALF + 1.6, y: FALLS_WATER - Math.max(0, lx - 26) * RIVER_DROP, toLip: total - along };
    }
    let i = 0;
    while (i < pts.length - 1 && pts[i + 1].along < along) i++;
    const p = pts[i], toLip = total - along;
    return { d: n.d, x: n.x, z: n.z, room: toLip > LIP_RUN ? p.half + 1.9 : p.half + 0.2, y: p.y, toLip };
  };
  walk = { line, near, radius: Math.hypot(lip.x, lip.z) };
  return walk;
}

/** Light streaks on water, to slide along it. */
function streaks(seed) {
  const rand = seeded(seed);
  return canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(160,200,215,${0.25 + rand() * 0.35})`;
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 10, 10 + rand() * 40);
    }
  });
}

/**
 * Draws it into `parent` (a scene, or a group placed at `o` in the world): the water flowing, and
 * a rocky channel under and beside it. `ground(x, z)` is the world's ground (world x, z).
 * `skipBanksNear`: no banks this close to the lip (where the Meadow's own cliff already makes them).
 */
export function buildUpperRiver(parent, { lip, ground, o = { x: 0, z: 0 }, skipBanksNear = 0, seed = 5, solids = null }) {
  const { pts } = upperRiver(lip), rand = seeded(seed), b = new Batch();
  // To walk on (local to `o`): the river's bed under the water, right to the lip, in short lengths.
  if (solids) {
    for (let s = 0; s < pts.length - 1; s += 2) {
      const p = pts[s], c = pts[Math.min(pts.length - 1, s + 2)], len = Math.hypot(c.x - p.x, c.z - p.z);
      const yaw = Math.atan2(c.x - p.x, c.z - p.z), mx = (p.x + c.x) / 2 - o.x, mz = (p.z + c.z) / 2 - o.z, w = p.half + 0.2;
      solids.push({ kind: 'box', min: [-w, p.y - 6, -len / 2 - 0.1], max: [w, Math.max(p.y, c.y) - 0.45, len / 2 + (c.toLip < 0.5 ? 0 : 0.1)], o: [mx, mz], yaw, look: 'riverbed' });
    }
  }
  // --- The water: a ribbon along the middle line ---
  const tex = streaks(seed);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const water = new THREE.MeshStandardMaterial({ color: '#4f7f8a', map: tex, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.9 });
  const pos = [], uv = [], idx = [];
  pts.forEach((p, n) => {
    const a = pts[Math.max(0, n - 1)], c = pts[Math.min(pts.length - 1, n + 1)], l = Math.hypot(c.x - a.x, c.z - a.z);
    const nx = -(c.z - a.z) / l, nz = (c.x - a.x) / l, w = p.half + 0.35;
    pos.push(p.x - o.x + nx * w, p.y, p.z - o.z + nz * w, p.x - o.x - nx * w, p.y, p.z - o.z - nz * w);
    uv.push(0, p.along / 6, 1, p.along / 6);
    if (n) { const j = n * 2; idx.push(j - 2, j, j - 1, j - 1, j, j + 1); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const ribbon = new THREE.Mesh(geo, water);
  parent.add(ribbon);
  // --- The channel: a bed of rock under the water, banks of rock either side, a wide rocky foot ---
  const greys = ['#72766f', '#6a6e67', '#7c8078', '#666a63'];
  let n = 0;
  for (let s = 0; s < pts.length; s += 3) {
    const p = pts[s], c = pts[Math.min(pts.length - 1, s + 1)], a = pts[Math.max(0, s - 1)];
    const yaw = Math.atan2(c.x - a.x, c.z - a.z), k = n++ % 4; // (local z along the river)
    const lowest = Math.min(ground(p.x, p.z), p.y) - 2.5 - k * 0.5; // (bottoms on different steps, so no faces line up: each kind of block a little lower again)
    const x = p.x - o.x, z = p.z - o.z;
    if (p.toLip < skipBanksNear) continue;
    const bedTop = p.y - 0.45 - k * 0.03;
    b.as('stone').add(new THREE.BoxGeometry(p.half * 2 + 0.4, bedTop - lowest, 3).translate(0, (bedTop - lowest) / 2, 0), '#4d5a55', x, lowest, z, yaw);
    for (const side of [-1, 1]) {
      const off = side * (p.half + 1.0), top = p.y + 0.8 + ((k + (side > 0 ? 2 : 0)) % 4) * 0.17 + rand() * 0.05;
      const bx = x + Math.cos(yaw) * off, bz = z - Math.sin(yaw) * off; // (across the river: local x)
      const low = lowest - (side > 0 ? 0.1 : 0.2);
      b.as('stone').add(new THREE.BoxGeometry(1.9, top - low, 3.1).translate(0, (top - low) / 2, 0), greys[(n + side + 4) % 4], bx, low, bz, yaw + side * 0.03);
      // (the banks can be walked along, until the last stretch to the lip, where the cliff closes in)
      if (solids && p.toLip > LIP_RUN) solids.push({ kind: 'box', min: [-0.95, low, -1.55], max: [0.95, top, 1.55], o: [bx, bz], yaw: yaw + side * 0.03, look: 'bank' });
      // A wider foot under it, so it reads as a ridge of rock, not a wall.
      const foot = p.y - 1.4 - k * 0.07, fx = x + Math.cos(yaw) * side * (p.half + 2.4), fz = z - Math.sin(yaw) * side * (p.half + 2.4);
      const flow = lowest - (side > 0 ? 0.3 : 0.4);
      if (foot > flow + 0.5) b.add(new THREE.BoxGeometry(2.6, foot - flow, 3.3).translate(0, (foot - flow) / 2, 0), greys[(n + 2) % 4], fx, flow, fz, yaw - side * 0.05);
      if (rand() < 0.45) b.as('moss').add(new THREE.BoxGeometry(1.7, 0.16, 2.2).translate(0, 0.08, 0), '#4f6c42', bx, top - 0.02 + rand() * 0.03, bz, yaw + side * 0.03 + 0.1);
    }
    // Now and then a boulder in the water, with the river breaking white round it.
    if (s % 15 === 9 && p.toLip > LIP_RUN + 3) {
      const side = s % 2 ? 1 : -1, off = side * p.half * 0.55;
      b.as('stone').add(new THREE.DodecahedronGeometry(0.55 + rand() * 0.25, 0).scale(1.2, 0.7, 1), greys[k], x + Math.cos(yaw) * off, p.y + 0.05, z - Math.sin(yaw) * off, rand() * 6);
    }
  }
  const rocks = b.mesh({}, 'upper river');
  parent.add(rocks);
  return {
    ribbon, rocks,
    update(t) { tex.offset.y = -t * 0.45; },
    set(day) { water.color.set(day ? '#4f7f8a' : '#22313a'); },
  };
}
