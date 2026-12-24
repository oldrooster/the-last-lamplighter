// What the Badlands look like: draws badlandsWorld.js. A wide basin of red and ochre dust under a hot
// sky, ringed by banded cliffs; the great mesa in the middle with its winding stair and the land's
// dark great lantern on top; hoodoos with their caps balanced on top, a natural arch, the bleached
// ribs of something enormous lying in the dry wash, an old mine with its rails and cart, dead trees,
// cacti, and tumbleweeds bowling along in the hot wind.
import * as THREE from 'three';
import { Batch, seeded, flameCoin } from './build.js';
import { archway, greatLantern, groundHeight, buildGate } from './meadow.js';
import { nearLine } from './jungleWorld.js';
import { landGround, cliffRing, motes } from './landView.js';
import {
  BAD_O, R, BASE, PATH, ONWARD, MESA, MESA_TOP, HOODOOS, ARCH, BONES, WASH, MINE, BAD_GAMES, BAD_COINS, ARRIVE, HEART_CLIMB, mesaSolids,
} from './badlandsWorld.js';
import { smooth } from './outlands.js';
import { buildClimb } from './cliffClimb.js';

const tilt = (x, z, i) => ((Math.abs(Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453) % 1) - 0.5) * 0.1;
export const BANDS = ['#a8502e', '#c46c3c', '#d99c64', '#9a4426', '#e2b483', '#b45a32'];
export const REDS = ['#a4502e', '#b65e36', '#c27040', '#9c4a2c'];

/** A dead tree: a bleached, twisted trunk and a few bare branches. */
export function deadTree(b, rand, x, y, z, s = 1) {
  b.as('bark');
  const h = (2.6 + rand() * 1.6) * s, lean = (rand() - 0.5) * 0.3, col = ['#8a7a68', '#9a8a74', '#7a6a58'][Math.floor(rand() * 3)];
  b.add(new THREE.CylinderGeometry(0.1 * s, 0.24 * s, h, 6).translate(0, h / 2, 0).rotateZ(lean).rotateX(tilt(x, z, 0)), col, x, y, z, rand() * 6);
  for (let i = 0; i < 4; i++) {
    const at = h * (0.45 + rand() * 0.45), len = (0.8 + rand() * 1.1) * s;
    b.add(new THREE.CylinderGeometry(0.02 * s, 0.07 * s, len, 4).translate(0, len / 2, 0).rotateZ(-0.7 - rand() * 0.6).translate(-Math.sin(lean) * at, at, 0).rotateX(tilt(x, z, i + 1)), col, x, y, z, rand() * 6);
  }
}
/** A tall cactus: a ribbed column with an arm or two turned up. */
export function cactus(b, rand, x, y, z, s = 1) {
  b.as('leaves');
  const h = (1.8 + rand() * 1.4) * s, col = ['#5f7442', '#56693c', '#687c48'][Math.floor(rand() * 3)];
  b.add(new THREE.CylinderGeometry(0.2 * s, 0.24 * s, h, 8).translate(0, h / 2, 0).rotateX(tilt(x, z, 0)), col, x, y, z, rand() * 6);
  b.add(new THREE.SphereGeometry(0.2 * s, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, h, 0).rotateX(tilt(x, z, 0)), col, x, y, z, 0);
  const arms = 1 + Math.floor(rand() * 2);
  for (let i = 0; i < arms; i++) {
    const side = i ? -1 : 1, at = h * (0.35 + rand() * 0.25), up = (0.5 + rand() * 0.5) * s;
    b.add(new THREE.CylinderGeometry(0.12 * s, 0.13 * s, 0.5 * s, 6).rotateZ(Math.PI / 2).translate(side * 0.38 * s, at, 0), col, x, y, z, i * 1.3);
    b.add(new THREE.CylinderGeometry(0.12 * s, 0.13 * s, up, 6).translate(side * 0.62 * s, at + up / 2 - 0.06, 0).rotateY(tilt(x, z, i + 2)), col, x, y, z, i * 1.3);
  }
}
/** A spiky rosette of thick blue-green leaves, low on the ground. */
export function agave(b, rand, x, y, z, s = 1) {
  b.as('leaves');
  const n = 8 + Math.floor(rand() * 4);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.3, len = (0.6 + rand() * 0.4) * s;
    b.add(new THREE.ConeGeometry(0.09 * s, len, 3).translate(0, len / 2, 0).rotateZ(-0.5 - rand() * 0.5).rotateX(tilt(x, z, i)), ['#6a8a6a', '#7a9a72', '#5f7f60'][i % 3], x, y, z, a);
  }
}

export function buildBadlands() {
  const scene = new THREE.Group();
  scene.position.set(BAD_O.x, 0, BAD_O.z);
  const rand = seeded(733), solids = [], updates = [];
  const ground = (x, z) => groundHeight(x + BAD_O.x, z + BAD_O.z); // (local)
  const path = PATH.pts.map(([x, z]) => [x - BAD_O.x, z - BAD_O.z]), onward = ONWARD.pts.map(([x, z]) => [x - BAD_O.x, z - BAD_O.z]);
  const stairFoot = [MESA.x + Math.cos(MESA.a0) * (MESA.r + 1.6), MESA.z + Math.sin(MESA.a0) * (MESA.r + 1.6)];
  const trails = [[[ARRIVE.x, ARRIVE.z], [7, 10], stairFoot], ...BAD_GAMES.map((g) => [[7, 10], [g.x * 0.55, g.z * 0.55], [g.x * 0.88, g.z * 0.88]])];
  trails.push([[7, 10], [-6, 14], onward[0]]);
  const nearPath = (x, z) => Math.min(nearLine(path, x, z).d, nearLine(onward, x, z).d, ...trails.map((t) => nearLine(t, x, z).d));
  const wash = (x, z) => nearLine(WASH, x, z).d;

  // --- Ground: red and ochre dust, pale cracked clay, banded rock on the steep, the stony wash ------
  const sand = new THREE.Color('#c99a62'), ochre = new THREE.Color('#b9824a'), rust = new THREE.Color('#a85e3a'), clay = new THREE.Color('#d9bc90'),
    rock = new THREE.Color('#9a4a30'), pebbles = new THREE.Color('#cfc0a2'), dirt = new THREE.Color('#9c7650');
  scene.add(landGround(BAD_O, [-60.5, 44.5, -58.25, 34], (c, x, z, y, slope) => {
    c.copy(sand).lerp(ochre, (Math.sin(x * 0.21) * Math.cos(z * 0.17) + 1) / 2 * 0.8 + rand() * 0.15);
    c.lerp(rust, Math.max(0, Math.sin(x * 0.09 + 2) * Math.sin(z * 0.11 + 1)) * 0.7);
    c.lerp(clay, Math.max(0, Math.sin(x * 0.31 + 4) * Math.cos(z * 0.27)) * 0.6);
    let stone = 0.15;
    const steep = smooth(0.6, 1.2, slope);
    if (steep > 0) { c.lerp(rock, steep * 0.9); stone = Math.max(stone, steep); }
    const w = 1 - smooth(1.2, 2.8, wash(x, z));
    if (w > 0) { c.lerp(pebbles, w * 0.75); stone = Math.max(stone, w * 0.7); }
    const p = nearPath(x, z);
    if (p < 1.6) c.lerp(dirt, smooth(1.6, 0.7, p) * 0.7);
    return [stone, 1 - stone * 0.5, 0];
  }));

  // --- Banded cliffs all round ----------------------------------------------------------------
  const rocks = new Batch();
  const pathDeg = (Math.atan2(ARRIVE.z, ARRIVE.x) * 180) / Math.PI;
  cliffRing(rocks, rand, { r: R + 1, ground, bands: BANDS, cap: '#c9a070', deep: 6, gaps: [[pathDeg, 7], [ONWARD.deg, 7]], height: () => [8, 13] });
  cliffRing(rocks, rand, { r: R + 6.5, ground, bands: BANDS, cap: '#c49868', deep: 9, seg: 3, lift: 0.13, gaps: [[pathDeg, 9], [ONWARD.deg + 2, 9]], height: () => [12, 18] }); // (its blocks a little lower than the inner ring's, where they meet)
  // Boulders along the foot of the cliffs.
  for (let i = 0; i < 36; i++) {
    const a = rand() * Math.PI * 2, d = R - 0.5 + rand() * 1.4, x = Math.cos(a) * d, z = Math.sin(a) * d, deg = (a * 180) / Math.PI;
    if (Math.abs(((deg - pathDeg + 540) % 360) - 180) < 9 || Math.abs(((deg - ONWARD.deg + 540) % 360) - 180) < 9 || Math.abs(((deg - HEART_CLIMB.middle + 540) % 360) - 180) < 16 || BAD_GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < 4)) continue;
    const s = 0.6 + rand() * 1.1;
    rocks.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.3, 0.75, 1.1).rotateY(rand() * 6).rotateX(tilt(x, z, i)), REDS[i % REDS.length], x, ground(x, z) + s * 0.2, z);
    solids.push({ kind: 'cyl', x, z, r: s * 1.15, bottom: -50, top: ground(x, z) + s * 0.8 });
  }
  // The canyon in from the jungle: tumbled rocks along its sides.
  for (let i = 0; i < 26; i++) {
    const t = 0.25 + rand() * 0.75, [px, pz] = (() => { const s = t * PATH.length; let left = s; for (let k = 1; k < path.length; k++) { const l = Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); if (left <= l) { const f = left / l; return [path[k - 1][0] + (path[k][0] - path[k - 1][0]) * f, path[k - 1][1] + (path[k][1] - path[k - 1][1]) * f]; } left -= l; } return path.at(-1); })();
    const a = rand() * Math.PI * 2, off = 2.6 + rand() * 2.5, x = px + Math.cos(a) * off, z = pz + Math.sin(a) * off;
    if (nearPath(x, z) < 2.3 || Math.hypot(x, z) < R - 2) continue;
    const s = 0.5 + rand() * 0.9;
    rocks.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.8, 1).rotateY(rand() * 6).rotateX(tilt(x, z, i + 50)), REDS[(i + 1) % REDS.length], x, ground(x, z) + s * 0.25, z);
  }
  scene.add(rocks.mesh({}, 'badlands cliffs'));

  // --- The second heart: up three ledges of banded rock behind the tallest hoodoo, in a hollow -----
  const climb = buildClimb(ground, solids, {
    ...HEART_CLIMB, door: false, seed: 23,
    greys: ['#a4502e', '#9a4426', '#b65e36', '#9c4a2c'], moss: ['#c99a62', '#b9824a'], dark: ['#2a1610', '#3a2018', '#321c14'],
  });
  scene.add(climb.rock, climb.heart);
  updates.push((t, dt) => climb.update(t, dt));

  // --- The great mesa: banded rock, its stair winding up, the great lantern on top -----------------
  const mb = new Batch(), ms = mesaSolids();
  const layers = 8;
  for (let i = 0; i < layers; i++) {
    const y0 = BASE - 0.6 + (i * (MESA_TOP + 0.62 - BASE)) / layers - (i ? 0.05 : 0), y1 = BASE - 0.6 + ((i + 1) * (MESA_TOP + 0.62 - BASE)) / layers;
    const r = MESA.r * (1.02 + (i % 2) * 0.025), top = i === layers - 1;
    mb.as('stone').add(new THREE.CylinderGeometry(r * (top ? 0.99 : 1), r * 1.01, y1 - y0, 13, 1, !top).translate(0, (y0 + y1) / 2, 0).rotateY(i * 0.7), BANDS[i % BANDS.length], MESA.x, 0, MESA.z);
  }
  ms.forEach((s, k) => {
    if (s.kind !== 'box') return;
    const [ax, ay, az] = s.min, [bx, by, bz] = s.max;
    mb.as('stone').add(new THREE.BoxGeometry(bx - ax, by - ay, bz - az).translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), REDS[k % REDS.length], MESA.x, 0, MESA.z, s.yaw);
  });
  // Rocks about the top, and a few up its sides.
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + 0.4, d = 3.4 + (i % 3) * 0.9, x = MESA.x + Math.cos(a) * d, z = MESA.z + Math.sin(a) * d, s = 0.4 + (i % 3) * 0.2;
    mb.add(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.7, 1).rotateY(i).rotateX(tilt(x, z, i)), REDS[i % 4], x, MESA_TOP + 0.02 + s * 0.3, z);
    solids.push({ kind: 'cyl', x, z, r: s * 1.1, bottom: MESA_TOP - 1, top: MESA_TOP + s * 0.75 });
  }
  scene.add(mb.mesh({}, 'badlands mesa'));
  solids.push(...ms);
  const dark = greatLantern(false), lit = greatLantern(true);
  for (const g of [dark, lit]) { g.position.set(MESA.x, MESA_TOP + 0.02, MESA.z); scene.add(g); }
  lit.visible = false;
  const glow = new THREE.PointLight('#ffb062', 0, 45, 1.3);
  glow.position.set(MESA.x, MESA_TOP + 6.4, MESA.z);
  scene.add(glow);
  updates.push((t) => { if (lit.visible) lit.userData.flicker(t); });
  solids.push({ kind: 'cyl', x: MESA.x, z: MESA.z, r: 0.6, bottom: MESA_TOP - 1, top: MESA_TOP + 8 });

  // --- Hoodoos, the arch, the bones, the mine ------------------------------------------------------
  const sb = new Batch();
  HOODOOS.forEach((h, i) => {
    const y = ground(h.x, h.z), segs = Math.max(2, Math.ceil((h.h - 0.35) / 0.9)), sh = (h.h - 0.3) / segs;
    for (let k = 0; k < segs; k++) {
      const r = h.r * (0.8 + 0.2 * Math.sin(k * 2.1 + i)) * (k === segs - 1 ? 0.75 : 1);
      sb.as('stone').add(new THREE.CylinderGeometry(r * 0.92, r * 1.05, sh + 0.06, 8).translate(0, y - 0.3 + k * sh + sh / 2 + 0.3, 0).rotateY(k + i), BANDS[(k + i) % BANDS.length], h.x, 0, h.z);
    }
    sb.add(new THREE.CylinderGeometry(h.r * 1.5, h.r * 1.25, 0.38, 7).translate(0, y + h.h - 0.19, 0).rotateY(i * 0.9).rotateX(tilt(h.x, h.z, i) * 0.3), '#6e4a34', h.x, 0, h.z);
    solids.push({ kind: 'cyl', x: h.x, z: h.z, r: h.r, bottom: -50, top: y + h.h, cam: true });
  });
  // The arch: two legs of rock, and the span between, high over the ground.
  {
    const dx = Math.cos(ARCH.yaw), dz = Math.sin(ARCH.yaw), mid = ARCH.top - ARCH.span - 0.6;
    for (const side of [-1, 1]) {
      const lx = ARCH.x + dx * ARCH.span * side, lz = ARCH.z + dz * ARCH.span * side, ly = ground(lx, lz);
      sb.as('stone').add(new THREE.CylinderGeometry(ARCH.leg * 0.85, ARCH.leg * 1.15, mid - ly + 1.6, 8).translate(0, (mid + ly) / 2 - 0.2, 0).rotateY(side), BANDS[side > 0 ? 0 : 3], lx, 0, lz);
      solids.push({ kind: 'cyl', x: lx, z: lz, r: ARCH.leg, bottom: -50, top: mid + 1, cam: true });
    }
    for (let k = 0; k <= 8; k++) {
      const th = (k / 8) * Math.PI, ax = Math.cos(th) * ARCH.span, ay = mid + Math.sin(th) * ARCH.span;
      sb.add(new THREE.BoxGeometry(1.55 + (k % 2) * 0.1, 1.2 + (k % 3) * 0.08, 1.7 - (k % 2) * 0.12).rotateZ(th + Math.PI / 2).translate(ax, ay, 0), BANDS[k % BANDS.length], ARCH.x, 0, ARCH.z, -ARCH.yaw);
    }
  }
  // The bones: a ribcage arching out of the wash, and a great skull at one end.
  {
    const dx = Math.cos(BONES.yaw), dz = Math.sin(BONES.yaw), ry = Math.atan2(-dx, -dz); // (each rib's arc across the spine)
    for (let k = 0; k < BONES.ribs; k++) {
      const t = (k / (BONES.ribs - 1) - 0.5) * BONES.len, x = BONES.x + dx * t, z = BONES.z + dz * t, rr = 1.9 + Math.sin((k / (BONES.ribs - 1)) * Math.PI) * 0.7;
      sb.as('plain').add(new THREE.TorusGeometry(rr, 0.13, 5, 14, Math.PI).translate(0, -0.35, 0).rotateY(tilt(x, z, k)), k % 2 ? '#e6dcc4' : '#ddd2b6', x, ground(x, z), z, ry);
      for (const side of [-1, 1]) solids.push({ kind: 'cyl', x: x - dz * rr * side, z: z + dx * rr * side, r: 0.2, bottom: -50, top: ground(x, z) + 1.6 });
    }
    // (the spine, along the top of the ribs)
    for (let k = 0; k < 10; k++) {
      const t = (k / 9 - 0.5) * BONES.len, x = BONES.x + dx * t, z = BONES.z + dz * t, rr = 1.9 + Math.sin((k / 9) * Math.PI) * 0.7;
      sb.add(new THREE.BoxGeometry(0.34 + (k % 2) * 0.04, 0.3, 0.5).rotateY(-BONES.yaw + tilt(x, z, k)), '#e2d8bf', x, ground(x, z) - 0.35 + rr + 0.05, z);
    }
    const sx = BONES.x - dx * (BONES.len / 2 + 1.6), sz = BONES.z - dz * (BONES.len / 2 + 1.6), sy = ground(sx, sz);
    sb.add(new THREE.DodecahedronGeometry(1.1, 1).scale(1.5, 0.85, 1.05).rotateY(-BONES.yaw), '#e8dec6', sx, sy + 0.35, sz);
    for (const side of [-1, 1]) sb.add(new THREE.SphereGeometry(0.28, 6, 4).translate(-0.9, 0.18, side * 0.5).rotateY(-BONES.yaw), '#2a1e16', sx, sy + 0.35, sz);
    sb.add(new THREE.BoxGeometry(1.6, 0.28, 0.9).translate(-0.7, -0.5, 0).rotateY(-BONES.yaw), '#d8ccb0', sx, sy + 0.35, sz);
    solids.push({ kind: 'cyl', x: sx, z: sz, r: 1.4, bottom: -50, top: sy + 1.2 });
  }
  // The old mine: rails out of the cliff by its archway, sleepers under them, and a cart full of ore.
  {
    const x0 = MINE.x - 4.5, x1 = MINE.x + 5, y = Math.max(ground(x0, MINE.z), ground(MINE.x, MINE.z), ground(x1, MINE.z));
    sb.as('planks');
    for (let x = x0; x <= x1; x += 0.7) sb.add(new THREE.BoxGeometry(0.24, 0.09, 1.5).rotateY(tilt(x, MINE.z, 1) * 0.5), '#6a4e36', x, y + 0.03, MINE.z);
    sb.as('plain');
    for (const side of [-1, 1]) sb.add(new THREE.BoxGeometry(x1 - x0 + 0.4, 0.1, 0.08), '#4a4440', (x0 + x1) / 2, y + 0.12, MINE.z + side * 0.5);
    sb.as('planks').add(new THREE.BoxGeometry(1.5, 0.75, 1.0).translate(0, 0.7, 0), '#5e4430', MINE.x, y, MINE.z);
    sb.as('plain');
    for (const [wx, wz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) sb.add(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10).rotateX(Math.PI / 2).translate(wx, 0.3, wz * 1.04), '#2e2a28', MINE.x, y, MINE.z);
    sb.as('stone');
    for (let k = 0; k < 5; k++) sb.add(new THREE.DodecahedronGeometry(0.22 + (k % 2) * 0.06, 0).rotateY(k), ['#4a4440', '#5a4a3e', '#7a6a4a'][k % 3], MINE.x - 0.45 + k * 0.22, y + 1.1 + (k % 2) * 0.06, MINE.z + ((k * 0.37) % 0.4) - 0.2);
    solids.push({ kind: 'box', min: [MINE.x - 0.8, y - 1, MINE.z - 0.55], max: [MINE.x + 0.8, y + 1.08, MINE.z + 0.55] });
    // Timber props by the archway, holding up the cliff.
    sb.as('bark');
    const g = BAD_GAMES.find((x) => x.id === 'mine');
    for (const side of [-1, 1]) sb.add(new THREE.CylinderGeometry(0.16, 0.18, 4.4, 6).translate(0, 2.2, 0), '#5a4430', g.x + 1.2, ground(g.x + 1.2, g.z + side * 3.6), g.z + side * 3.6);
  }
  scene.add(sb.mesh({}, 'badlands rocks'));

  // --- The games' archways ---------------------------------------------------------------------
  const entrances = BAD_GAMES.map((game) => {
    const en = archway(game, solids, ground);
    scene.add(en.group);
    updates.push(en.update);
    return en;
  });
  const arch = (x, z, gap) => BAD_GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < gap);

  // --- Coins ------------------------------------------------------------------------------------
  const coins = BAD_COINS.map((cn) => {
    const mesh = flameCoin();
    mesh.position.set(cn.x, cn.y, cn.z);
    scene.add(mesh);
    return { ...cn, mesh };
  });
  const coinNear = (x, z, gap) => coins.some((cn) => Math.hypot(x - cn.x, z - cn.z) < gap);

  // --- Dead trees, cacti, agaves and dry grass -------------------------------------------------------
  const plants = new Batch(), placed = [];
  const room = (x, z, r) => placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > r + pr);
  const busy = (x, z, gap) => nearPath(x, z) < gap || Math.hypot(x - MESA.x, z - MESA.z) < MESA.r + 3 || arch(x, z, 4 + gap) || coinNear(x, z, 1.4)
    || HOODOOS.some((h) => Math.hypot(x - h.x, z - h.z) < h.r + 1.5) || Math.hypot(x - ARCH.x, z - ARCH.z) < ARCH.span + 2.5
    || Math.hypot(x - BONES.x, z - BONES.z) < BONES.len / 2 + 3 || Math.hypot(x - MINE.x, z - MINE.z) < 6 || Math.hypot(x - ARRIVE.x, z - ARRIVE.z) < 4;
  for (let k = 0, tries = 0; k < 40 && tries < 2000; tries++) {
    const a = rand() * Math.PI * 2, d = 4 + rand() * (R - 5), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (busy(x, z, 2) || !room(x, z, 1.4)) continue;
    const y = ground(x, z) - 0.1, kind = rand();
    if (kind < 0.3) { deadTree(plants, rand, x, y, z, 0.9 + rand() * 0.5); solids.push({ kind: 'cyl', x, z, r: 0.28, bottom: -50, top: 60 }); placed.push([x, z, 1]); }
    else if (kind < 0.6) { cactus(plants, rand, x, y, z, 0.9 + rand() * 0.4); solids.push({ kind: 'cyl', x, z, r: 0.3, bottom: -50, top: 60 }); placed.push([x, z, 0.8]); }
    else { agave(plants, rand, x, y + 0.05, z, 0.8 + rand() * 0.5); placed.push([x, z, 0.6]); }
    k++;
  }
  // Up on the cliff tops: dead trees and cacti against the sky.
  for (let k = 0, tries = 0; k < 50 && tries < 2000; tries++) {
    const a = rand() * Math.PI * 2, d = R + 11 + rand() * 8, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (x < -60 || x > 44 || z < -58 || z > 33 || nearPath(x, z) < 4) continue;
    if (rand() < 0.5) deadTree(plants, rand, x, ground(x, z) - 0.1, z, 1 + rand() * 0.5); else cactus(plants, rand, x, ground(x, z) - 0.1, z, 1.1);
    k++;
  }
  scene.add(plants.mesh({}, 'badlands plants'));
  const tuftGeo = new THREE.ConeGeometry(0.12, 0.5, 3).scale(1, 1, 0.3).translate(0, 0.22, 0);
  const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }), 900);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), at = new THREE.Vector3(), c = new THREE.Color();
  let nt = 0;
  for (let tries = 0; tries < 12000 && nt < tufts.count; tries++) {
    const a = rand() * Math.PI * 2, d = rand() * (R + 1), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (busy(x, z, 1.2) || wash(x, z) < 2) continue;
    e.set((rand() - 0.5) * 0.5, rand() * 6, (rand() - 0.5) * 0.5);
    const s = 0.6 + rand() * 0.8;
    tufts.setMatrixAt(nt, m4.compose(at.set(x, ground(x, z), z), q.setFromEuler(e), sc.set(s, s, s)));
    tufts.setColorAt(nt, c.set(['#c8b070', '#b89a5a', '#d4c080', '#a88a50'][nt % 4]));
    nt++;
  }
  tufts.count = nt;
  scene.add(tufts);

  // --- Tumbleweeds bowling along on the wind, and dust in the air ----------------------------------
  const weedMat = new THREE.MeshStandardMaterial({ color: '#9a7a4a', wireframe: true });
  const weeds = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 + (i % 3) * 0.1, 1), weedMat);
    scene.add(m);
    weeds.push({ m, lane: -24 + i * 7.5, k: i * 0.37, speed: 2.2 + (i % 3) * 0.6 });
  }
  const dust = motes(scene, 26, { color: ['rgba(240,210,160,0.8)', 'rgba(240,210,160,0)'], size: [4, 9], opacity: 0.16, drift: 4,
    place: (i) => { const a = i * 2.4, d = 4 + (i % 7) * 3.6; return [Math.cos(a) * d, BASE + 1 + (i % 3), Math.sin(a) * d]; } });
  updates.push((t) => {
    dust.update(t);
    for (const w of weeds) {
      // Across the basin from west to east, round and round, with a bounce now and then.
      const span = 2 * Math.sqrt(Math.max(1, (R - 2) ** 2 - w.lane ** 2)), s = ((t * w.speed) / span + w.k) % 1, x = -span / 2 + s * span, z = w.lane + Math.sin(t * 0.7 + w.k * 9) * 1.5;
      const hop = Math.abs(Math.sin(t * 2.3 + w.k * 7)) * 0.5, r = w.m.geometry.parameters.radius;
      w.m.position.set(x, ground(x, z) + r + hop, z);
      w.m.rotation.z = -t * w.speed / r;
      w.m.visible = !(Math.hypot(x - MESA.x, z - MESA.z) < MESA.r + 2 || HOODOOS.some((h) => Math.hypot(x - h.x, z - h.z) < h.r + 0.6));
    }
  });

  // Solids into the world's measurements.
  for (const s of solids) {
    if (s.kind === 'cyl') { s.x += BAD_O.x; s.z += BAD_O.z; }
    else if (s.o) { s.o = [s.o[0] + BAD_O.x, s.o[1] + BAD_O.z]; }
    else { s.min[0] += BAD_O.x; s.max[0] += BAD_O.x; s.min[2] += BAD_O.z; s.max[2] += BAD_O.z; }
  }

  // --- The gate on, down into the canyon, with its ember bowl (built in the world's measurements) ---
  const outer = new THREE.Group();
  outer.position.set(-BAD_O.x, 0, -BAD_O.z);
  scene.add(outer);
  const gates = { canyon: buildGate(solids, ONWARD.gate, false, 0.6) };
  outer.add(gates.canyon.group);
  updates.push(gates.canyon.update);

  return {
    root: scene,
    world: { solids, groundAt: groundHeight },
    coins,
    entrances,
    gates,
    climb, // (the second heart's climb: its plan is in the basin's own measurements)
    update(t, dt) {
      for (const u of updates) u(t, dt);
      for (const cn of coins) if (cn.mesh.visible) { cn.mesh.rotation.y = t * 2.4 + cn.x; cn.mesh.position.y = cn.y + Math.sin(t * 2 + cn.z) * 0.08; }
    },
    /** Day or night. Returns how the Badlands' air and light look, for main.js to blend in. */
    setTime(day) {
      return day
        ? { fog: '#dcbc94', density: 0.02, hemi: ['#fff2dc', '#6a4428', 1.4], sun: ['#ffe2b0', 1.75], exposure: 1.0 }
        : { fog: '#231b26', density: 0.03, hemi: ['#6a6290', '#140e12', 0.7], sun: ['#b0b8e0', 0.5], exposure: 1.15 };
    },
    setProgress(save) {
      for (const en of entrances) en.set(save.embers[en.game.id] ?? {}, !!save.embers[en.game.id]?.finish);
      const all = BAD_GAMES.every((g) => save.embers[g.id]?.finish) && !!save.scorpionFreed; // (and its boss freed)
      lit.visible = all;
      dark.visible = !all;
      glow.intensity = all ? 60 : 0;
    },
  };
}
