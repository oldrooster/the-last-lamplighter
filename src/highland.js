// What the lands of the far north look like: draws a land from highWorld.js. A round basin ringed by
// cliffs, its way in (and on) cut through them; the tor in the middle with its stair of boulders and
// the land's dark great lantern; the games' archways; boulders, and each land's own trees and
// things. One builder, three looks (THEMES): the Mountains' grey granite and pines under snowy
// peaks; the Snowfields' deep snow, ice and frosted firs; the Volcano's black rock, glowing cracks
// and steam.
import * as THREE from 'three';
import { Batch, seeded, flameCoin, glow, softDot } from './build.js';
import { archway, greatLantern, groundHeight, buildGate } from './meadow.js';
import { nearLine } from './jungleWorld.js';
import { landGround, cliffRing, motes } from './landView.js';
import { smooth, HIGH_GROUND, BAD_GROUND, MOUNTAIN_NECK, LINKS, FALLS_O, FALLS_R, BAD_O, BAD_R, CANYON_O, CANYON_R, FOREST_O, FOREST_R, MOUNTAIN_O, MOUNTAIN_R, SNOW_O, SNOW_R, VOLCANO_O, VOLCANO_R } from './outlands.js';
import { firstFlame, hazel } from './finale.js';
const OTHER_LANDS = [[FALLS_O, FALLS_R], [BAD_O, BAD_R], [CANYON_O, CANYON_R], [FOREST_O, FOREST_R], [MOUNTAIN_O, MOUNTAIN_R], [SNOW_O, SNOW_R], [VOLCANO_O, VOLCANO_R]];

const tilt = (x, z, i) => ((Math.abs(Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453) % 1) - 0.5) * 0.1;

/** A fir, its tiers heavy with snow (`snow` 0..1). */
export function snowFir(b, rand, x, y, z, s = 1, snow = 1) {
  const was = b.kind, h = (6 + rand() * 3) * s;
  b.as('bark').add(new THREE.CylinderGeometry(0.15 * s, 0.35 * s, h * 0.4, 6).translate(0, h * 0.2, 0), '#4a3a2e', x, y, z);
  b.as('leaves');
  for (let i = 0; i < 4; i++) {
    const r = (2 - i * 0.4) * s, at = h * 0.25 + i * h * 0.18, yaw = rand() * 6, t = tilt(x, z, i);
    b.add(new THREE.ConeGeometry(r, h * 0.36, 7).rotateX(t).translate(0, at + h * 0.18, 0), ['#2c4a3e', '#30503f', '#284236'][i % 3], x, y, z, yaw);
    // (the snow: a smaller, flatter cone on top of the tier's upper part, standing a little proud of it)
    if (snow > 0) b.as('plain').add(new THREE.ConeGeometry(r * 0.72, h * 0.2 * snow, 7).rotateX(t).translate(0, at + h * 0.26 + h * 0.08, 0), '#eef3f6', x, y, z, yaw + 0.2);
    b.as('leaves');
  }
  b.as(was);
  return h;
}

const THEMES = {
  mountain: {
    seed: 1201,
    ground: ['#7c8a5e', '#6a7a50', '#8a8a74', '#9a9a8c'], // grass, darker grass, scree, the path
    snow: '#eef2f4', steep: '#7a7c7e',
    cliff: ['#7a7e82', '#6e7276', '#868a8e'], cap: '#eef2f4', wall: [14, 22], peaks: true,
    tor: '#7e8286', top: '#8e9296', step: ['#76797c', '#6c7074', '#82868a'],
    trees: (b, rand, x, y, z) => snowFir(b, rand, x, y, z, 0.9 + rand() * 0.4, 0.5),
    nTrees: 36,
    day: { fog: '#b8c6d0', density: 0.016, hemi: ['#e8f0f8', '#4a5040', 1.25], sun: ['#fff4e0', 1.5], exposure: 1.02 },
    night: { fog: '#1c2430', density: 0.022, hemi: ['#6a7aa0', '#141814', 0.7], sun: ['#b0c0e0', 0.4], exposure: 1.18 },
    mote: ['rgba(240,246,255,0.8)', 'rgba(240,246,255,0)'],
  },
  snow: {
    seed: 1307,
    ground: ['#f2f6f8', '#e2eaf0', '#c8d4dc', '#d8d0c4'],
    snow: '#f6f9fb', steep: '#a8b8c8',
    cliff: ['#b8c8d8', '#a8bccc', '#c8d6e2'], cap: '#f6f9fb', wall: [16, 24], peaks: true,
    tor: '#9aa8b4', top: '#f2f6f8', step: ['#a0aebb', '#94a2b0', '#aab6c2'],
    trees: (b, rand, x, y, z) => snowFir(b, rand, x, y, z, 0.8 + rand() * 0.4, 1),
    nTrees: 30,
    day: { fog: '#dce6ee', density: 0.02, hemi: ['#f4f8ff', '#8a96a4', 1.15], sun: ['#fff8ee', 1.3], exposure: 0.95 },
    night: { fog: '#1a2232', density: 0.026, hemi: ['#7a8ab8', '#2a3040', 0.75], sun: ['#c0d0f0', 0.45], exposure: 1.15 },
    mote: ['rgba(255,255,255,0.95)', 'rgba(255,255,255,0)'], snowfall: true,
  },
  volcano: {
    seed: 1409,
    ground: ['#3a3434', '#2e2a2c', '#4a3e3a', '#5a4a40'],
    snow: null, steep: '#242022',
    cliff: ['#2a2628', '#322c2e', '#3a3234'], cap: '#4a3a36', wall: [18, 28], peaks: false,
    tor: '#2e2a2c', top: '#3a3436', step: ['#2c2829', '#343031', '#3c3637'],
    trees: null, nTrees: 0,
    day: { fog: '#8a7a74', density: 0.022, hemi: ['#f0d8c8', '#3a2018', 1.05], sun: ['#ffc8a0', 1.1], exposure: 1.05 },
    night: { fog: '#2a1414', density: 0.028, hemi: ['#a06a60', '#200808', 0.7], sun: ['#ff9a6a', 0.45], exposure: 1.2 },
    mote: ['rgba(255,150,80,1)', 'rgba(255,120,60,0)'], embers: true,
  },
};

/** Draws land `L` (from highWorld.js), `gateTo` the id of the land its way on leads to. */
/** Where Hazel stands on the Volcano's tor, by the First Flame (from the tor's middle). */
export const HAZEL_AT = { x: 2.3, z: 1.2 };

export function buildHighland(L, { gateTo = null, freedKey = null } = {}) {
  const T = THEMES[L.id], { O, R, BASE, TOR, TOR_TOP } = L;
  const scene = new THREE.Group();
  scene.position.set(O.x, 0, O.z);
  const rand = seeded(T.seed), solids = [], updates = [];
  const ground = (x, z) => groundHeight(x + O.x, z + O.z); // (local)
  const toLocal = (pts) => pts.map(([x, z]) => [x - O.x, z - O.z]);
  const pathIn = toLocal(L.PATH.pts), pathOn = L.ONWARD ? toLocal(L.ONWARD.pts) : null;
  const stepFoot = (k) => [TOR.x + Math.cos(L.STEPS[k][0]) * (TOR.r + 2.4), TOR.z + Math.sin(L.STEPS[k][0]) * (TOR.r + 2.4)];
  const trails = [[[L.ARRIVE.x, L.ARRIVE.z], stepFoot(0)], ...L.GAMES.map((g) => [[TOR.x, TOR.z], [g.x * 0.6, g.z * 0.6], [g.x * 0.88, g.z * 0.88]])];
  if (pathOn) trails.push([[TOR.x, TOR.z], pathOn[0]]);
  const nearPath = (x, z) => Math.min(nearLine(pathIn, x, z).d, pathOn ? nearLine(pathOn, x, z).d : Infinity, ...trails.map((t) => nearLine(t, x, z).d));
  const inDeg = (Math.atan2(L.ARRIVE.z, L.ARRIVE.x) * 180) / Math.PI, onDeg = L.ONWARD?.deg;
  const gaps = [[inDeg, 7], ...(pathOn ? [[onDeg, 7]] : [])];
  const off = (deg, g) => Math.abs(((deg - g + 540) % 360) - 180);
  const inGap = (deg, w) => gaps.some(([g]) => off(deg, g) < w);

  // --- Ground --------------------------------------------------------------------------------------
  const [g0, g1, scree, dirt] = T.ground.map((c) => new THREE.Color(c)), steepC = new THREE.Color(T.steep), snowC = T.snow && new THREE.Color(T.snow);
  const [gx0, gx1, gz0, gz1] = HIGH_GROUND[L.id];
  const paintGround = (c, x, z, y, slope) => {
    c.copy(g0).lerp(g1, (Math.sin(x * 0.21) * Math.cos(z * 0.19) + 1) / 2 * 0.8 + rand() * 0.08);
    const p = Math.max(0, Math.sin(x * 0.11 + 1) * Math.sin(z * 0.13 + 3));
    c.lerp(scree, p * 0.55);
    let stone = 0.15 + p * 0.4, leaves = L.id === 'mountain' ? 0.5 : 0;
    const steep = smooth(0.6, 1.2, slope);
    if (steep > 0) { c.lerp(steepC, steep * 0.8); stone = Math.max(stone, steep); leaves *= 1 - steep; }
    // (the Mountains: snow lying in drifts on the high ground out by the cliffs)
    if (snowC && L.id === 'mountain') { const k = smooth(R - 8, R + 2, Math.hypot(x, z)) * (0.6 + 0.4 * Math.sin(x * 0.3 + z * 0.2)); if (k > 0) c.lerp(snowC, k); }
    const pd = nearPath(x, z);
    if (pd < 1.5) c.lerp(dirt, smooth(1.5, 0.6, pd) * (L.id === 'snow' ? 0.45 : 0.7));
    // (the Volcano: glowing cracks in the warm ground)
    if (L.id === 'volcano') { const k = Math.abs(Math.sin(x * 0.35 + Math.sin(z * 0.2) * 2)) < 0.04 && pd > 2 ? 1 : 0; if (k) c.set('#ff6a2a'); }
    return [stone, 0.45, leaves];
  };
  scene.add(landGround(O, [gx0 - O.x, gx1 - O.x, gz0 - O.z, gz1 - O.z], paintGround, { under: L.id === 'mountain' ? [BAD_GROUND] : [] })); // (the Mountains' reaches under the Badlands' far corner)
  if (L.id === 'mountain') { const [a, b2, c2, d] = MOUNTAIN_NECK; scene.add(landGround(O, [a - O.x, b2 - O.x, c2 - O.z, d - O.z], paintGround)); }

  // --- The cliffs all round, and peaks beyond ----------------------------------------------------
  const rocks = new Batch();
  cliffRing(rocks, rand, { r: R + 1.5, ground, colors: T.cliff, cap: T.cap, deep: 6, gaps, height: () => [T.wall[0] - 6, T.wall[0]] });
  cliffRing(rocks, rand, { r: R + 7, ground, colors: T.cliff, cap: T.cap, deep: 9, seg: 3, lift: 0.13, gaps: gaps.map(([g]) => [g, 9]), height: () => [T.wall[0], T.wall[1]] });
  // (and the way in and on blocked outside the cuts: the cliffs are a wall)
  if (T.peaks) {
    rocks.as('stone');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rand() * 0.2, d = R + 30 + rand() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 26 + rand() * 22, r = 12 + rand() * 8;
      if (inGap((a * 180) / Math.PI, 30)) continue; // (none across the ways in and on)
      if (OTHER_LANDS.some(([o, rr]) => (o.x !== O.x || o.z !== O.z) && Math.hypot(O.x + x - o.x, O.z + z - o.z) < rr + 14 + r)) continue; // (nor over any land next door)
      if (Object.values(LINKS).some((l) => l.pts.some(([px, pz]) => Math.hypot(O.x + x - px, O.z + z - pz) < r + 8))) continue; // (nor over the ways between them)
      const y0 = BASE - 2 - i * 0.13; // (each a little lower, so no two bottoms lie level)
      rocks.add(new THREE.ConeGeometry(r, h, 6).translate(0, h / 2, 0).rotateY(rand() * 6), T.cliff[i % 3], x, y0, z);
      rocks.as('plain').add(new THREE.ConeGeometry(r * 0.42, h * 0.42, 6).translate(0, h * 0.79 + 0.4, 0).rotateY(rand() * 6), '#f4f7f9', x, y0, z);
      rocks.as('stone');
    }
  }
  // Boulders along the foot of the cliffs.
  for (let i = 0; i < 36; i++) {
    const a = rand() * Math.PI * 2, d = R - 0.5 + rand() * 1.4, x = Math.cos(a) * d, z = Math.sin(a) * d, deg = (a * 180) / Math.PI;
    if (inGap(deg, 10) || L.GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < 4.5)) continue;
    const s = 0.6 + rand() * 1.0;
    rocks.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.3, 0.75, 1.1).rotateY(rand() * 6).rotateX(tilt(x, z, i)), T.cliff[i % 3], x, ground(x, z) + s * 0.2, z);
    solids.push({ kind: 'cyl', x, z, r: s * 1.15, bottom: -50, top: ground(x, z) + s * 0.8 });
  }
  // Great boulders about the basin.
  L.ROCKS.forEach((bo, i) => {
    const y = ground(bo.x, bo.z);
    rocks.as('stone').add(new THREE.DodecahedronGeometry(bo.r, 1).scale(1.2, 0.85, 1.05).rotateY(i * 1.7).rotateX(tilt(bo.x, bo.z, i)), T.cliff[(i + 1) % 3], bo.x, y + bo.r * 0.25, bo.z);
    if (T.snow) rocks.as('plain').add(new THREE.SphereGeometry(bo.r * 0.75, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 0.45, 1).rotateY(i), T.snow, bo.x, y + bo.r * 0.88, bo.z);
    solids.push({ kind: 'cyl', x: bo.x, z: bo.z, r: bo.r * 1.1, bottom: -50, top: y + bo.r * 1.0, cam: true });
  });
  // Rocks along the cuts in and out.
  for (const line of [pathIn, pathOn].filter(Boolean)) {
    for (let i = 0; i < 24; i++) {
      const k = 1 + Math.floor(rand() * (line.length - 1)), f = rand(), [ax, az] = line[k - 1], [bx, bz] = line[k];
      const px = ax + (bx - ax) * f, pz = az + (bz - az) * f, a = rand() * Math.PI * 2, o = 2.6 + rand() * 2.5, x = px + Math.cos(a) * o, z = pz + Math.sin(a) * o;
      if (nearPath(x, z) < 2.3 || Math.hypot(x, z) < R - 2 || Math.hypot(x, z) > R + 13) continue;
      const s = 0.5 + rand() * 0.9;
      rocks.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.8, 1).rotateY(rand() * 6).rotateX(tilt(x, z, i + 50)), T.cliff[i % 3], x, ground(x, z) + s * 0.25, z);
    }
  }

  // --- The tor, its stair of boulders, the great lantern on top ------------------------------------
  const ts = L.torSolids();
  {
    const n = 7, h = TOR.h + 1.5;
    rocks.as('stone').add(new THREE.CylinderGeometry(TOR.r * 0.98, TOR.r * 1.12, h, 9).translate(0, BASE + (TOR.h - 1.5) / 2, 0), T.tor, TOR.x, 0, TOR.z);
    rocks.add(new THREE.CylinderGeometry(TOR.r * 0.9, TOR.r * 0.995, 0.4, 9).translate(0, TOR_TOP - 0.2 + 0.05, 0).rotateY(0.3), T.top, TOR.x, 0, TOR.z);
    // (great slabs leaning against its side)
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + 0.4, hh = TOR.h * (0.5 + ((k * 3) % 4) * 0.12);
      rocks.add(new THREE.BoxGeometry(1.6, hh, 0.9).translate(0, hh / 2 - 0.3, 0).rotateX(-0.12), T.cliff[k % 3], TOR.x + Math.cos(a) * (TOR.r + 0.2), BASE, TOR.z + Math.sin(a) * (TOR.r + 0.2), Math.PI / 2 - a);
    }
  }
  ts.forEach((s, k) => {
    if (s.kind !== 'box') return;
    const [ax, ay, az] = s.min, [bx, by, bz] = s.max;
    const ay2 = ay - k * 0.07; // (their bottoms each a little lower: no two level)
    rocks.as('stone').add(new THREE.BoxGeometry(bx - ax, by - ay2, bz - az).translate((ax + bx) / 2, (ay2 + by) / 2, (az + bz) / 2), T.step[k % 3], TOR.x, 0, TOR.z, s.yaw);
    if (T.snow) rocks.as('plain').add(new THREE.BoxGeometry(bx - ax - 0.12, 0.1, bz - az - 0.3).translate((ax + bx) / 2, by + 0.05, (az + bz) / 2 + 0.1), T.snow, TOR.x, 0, TOR.z, s.yaw);
  });
  solids.push(...ts);
  const dark = greatLantern(false), lit = greatLantern(true);
  for (const g of [dark, lit]) { g.position.set(TOR.x, TOR_TOP, TOR.z); scene.add(g); }
  lit.visible = false;
  const glowLight = new THREE.PointLight('#ffb062', 0, 45, 1.3);
  glowLight.position.set(TOR.x, TOR_TOP + 6.4, TOR.z);
  scene.add(glowLight);
  updates.push((t) => { if (lit.visible) lit.userData.flicker(t); });
  // (the Volcano: no great lantern on its tor, but the First Flame's old hearth, all but out; and,
  // once the fog has let her go, Grandma Hazel beside it)
  let first = null, gran = null;
  if (L.id === 'volcano') {
    dark.visible = lit.visible = false;
    first = firstFlame(); gran = hazel();
    first.g.position.set(TOR.x, TOR_TOP, TOR.z);
    gran.g.position.set(TOR.x + HAZEL_AT.x, TOR_TOP, TOR.z + HAZEL_AT.z);
    gran.g.rotation.y = Math.atan2(HAZEL_AT.x, HAZEL_AT.z); // (facing the flame)
    gran.fog(0); gran.g.visible = false;
    scene.add(first.g, gran.g);
    updates.push((t) => { first.update(t); if (gran.g.visible) gran.update(t); });
    solids.push({ kind: 'cyl', x: TOR.x, z: TOR.z, r: 1.6, bottom: TOR_TOP - 1, top: TOR_TOP + 0.8 });
  }
  if (L.id !== 'volcano') solids.push({ kind: 'cyl', x: TOR.x, z: TOR.z, r: 0.6, bottom: TOR_TOP - 1, top: TOR_TOP + 8 });

  // --- Trees, and each land's own things -----------------------------------------------------------
  const plants = new Batch(), placed = [];
  const busy = (x, z, gap) => nearPath(x, z) < gap || Math.hypot(x - TOR.x, z - TOR.z) < TOR.r + 3.5 || L.GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < 4.5 + gap)
    || L.COINS.some((c) => Math.hypot(x - c.x, z - c.z) < 1.6) || L.ROCKS.some((r) => Math.hypot(x - r.x, z - r.z) < r.r + 2) || Math.hypot(x - L.ARRIVE.x, z - L.ARRIVE.z) < 4
    || placed.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + gap);
  if (T.trees) {
    for (let k = 0, tries = 0; k < T.nTrees && tries < 4000; tries++) {
      // (mostly round the edge, a few out in the basin)
      const a = rand() * Math.PI * 2, d = rand() < 0.75 ? R - 6 + rand() * 4.5 : 8 + rand() * (R - 14), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (busy(x, z, 2.2)) continue;
      T.trees(plants, rand, x, ground(x, z) - 0.1, z);
      solids.push({ kind: 'cyl', x, z, r: 0.45, bottom: -50, top: ground(x, z) + 8 });
      placed.push([x, z, 1.8]);
      k++;
    }
  }
  const extra = new Batch();
  if (L.id === 'mountain') {
    // Cairns of piled stones, and tufts of tough grass.
    for (let k = 0, tries = 0; k < 6 && tries < 2000; tries++) {
      const a = rand() * Math.PI * 2, d = 7 + rand() * (R - 12), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (busy(x, z, 1.5)) continue;
      const y = ground(x, z);
      for (let i = 0; i < 5; i++) extra.as('stone').add(new THREE.DodecahedronGeometry(0.42 - i * 0.06, 0).scale(1.3, 0.6, 1.1).rotateY(i * 1.3), T.cliff[i % 3], x + (i % 2) * 0.05, y + 0.2 + i * 0.36, z);
      solids.push({ kind: 'cyl', x, z, r: 0.55, bottom: -50, top: y + 1.8 });
      placed.push([x, z, 1]);
      k++;
    }
    extra.as('leaves');
    for (let k = 0, tries = 0; k < 70 && tries < 3000; tries++) {
      const a = rand() * Math.PI * 2, d = 3 + rand() * (R - 4), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (busy(x, z, 0.6)) continue;
      const y = ground(x, z);
      for (let i = 0; i < 5; i++) extra.add(new THREE.ConeGeometry(0.05, 0.5 + rand() * 0.3, 3).rotateZ((i - 2) * 0.3).translate(0, 0.25, 0), ['#8a9a5a', '#9aa86a', '#7a8a4e'][i % 3], x, y, z, (i / 5) * Math.PI * 2);
      k++;
    }
  } else if (L.id === 'snow') {
    // Snow drifts, and pools frozen over.
    for (let k = 0, tries = 0; k < 14 && tries < 2000; tries++) {
      const a = rand() * Math.PI * 2, d = 6 + rand() * (R - 9), x = Math.cos(a) * d, z = Math.sin(a) * d, s = 1 + rand() * 1.4;
      if (busy(x, z, s + 0.6)) continue;
      extra.as('plain').add(new THREE.SphereGeometry(s, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.6, 0.35, 1), '#f8fbfd', x, ground(x, z) - 0.15, z, rand() * 6);
      placed.push([x, z, s * 1.5]);
      k++;
    }
  } else if (L.id === 'volcano') {
    // Steaming vents, and spires of black glassy rock.
    const vents = [];
    for (let k = 0, tries = 0; k < 8 && tries < 2000; tries++) {
      const a = rand() * Math.PI * 2, d = 7 + rand() * (R - 11), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (busy(x, z, 1.6)) continue;
      const y = ground(x, z);
      extra.as('stone').add(new THREE.CylinderGeometry(0.5, 0.9, 0.6, 7).translate(0, 0.25, 0), '#2a2426', x, y, z);
      const ember = new THREE.Mesh(new THREE.CircleGeometry(0.42, 10).rotateX(-Math.PI / 2), glow('#ff7a30', 2));
      ember.position.set(x, y + 0.56, z);
      scene.add(ember);
      solids.push({ kind: 'cyl', x, z, r: 0.9, bottom: -50, top: y + 0.6 });
      vents.push([x, y + 0.6, z]);
      placed.push([x, z, 1.2]);
      k++;
    }
    for (let k = 0, tries = 0; k < 10 && tries < 2000; tries++) {
      const a = rand() * Math.PI * 2, d = 6 + rand() * (R - 9), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 2 + rand() * 3;
      if (busy(x, z, 1.4)) continue;
      extra.as('stone').add(new THREE.ConeGeometry(0.6 + rand() * 0.4, h, 5).translate(0, h / 2 - 0.2, 0).rotateY(rand() * 6), '#1e1a1e', x, ground(x, z), z);
      solids.push({ kind: 'cyl', x, z, r: 0.75, bottom: -50, top: ground(x, z) + h });
      placed.push([x, z, 1]);
      k++;
    }
    const steam = motes(scene, vents.length * 4, { color: ['rgba(230,224,220,0.8)', 'rgba(230,224,220,0)'], size: [2, 4], opacity: 0.35, drift: 1,
      place: (i) => { const [x, y, z] = vents[i % vents.length]; return [x, y + 1 + Math.floor(i / vents.length) * 1.2, z]; } });
    updates.push((t) => steam.update(t));
    // The fog itself, pouring in over the north rim, out of the north.
    const north = motes(scene, 24, { color: ['rgba(200,206,214,0.9)', 'rgba(200,206,214,0)'], size: [10, 18], opacity: 0.35, drift: 4,
      place: (i) => [(i - 12) * 4.5, BASE + 14 + (i % 4) * 2, -R - 6 - (i % 3) * 4] });
    updates.push((t) => north.update(t));
  }
  for (const [bt, name] of [[rocks, 'rocks'], [plants, 'trees'], [extra, 'things']]) if (bt.parts.length) scene.add(bt.mesh({}, `${L.id} ${name}`));

  // --- The games' archways ---------------------------------------------------------------------
  const entrances = L.GAMES.map((game) => {
    const en = archway(game, solids, ground);
    scene.add(en.group);
    updates.push(en.update);
    return en;
  });

  // --- Coins ------------------------------------------------------------------------------------
  const coins = L.COINS.map((cn) => {
    const mesh = flameCoin();
    mesh.position.set(cn.x, cn.y, cn.z);
    scene.add(mesh);
    return { ...cn, mesh };
  });

  // --- Snow falling, or embers drifting up, or blown grit -----------------------------------------
  const air = motes(scene, T.snowfall ? 60 : 28, { color: T.mote, size: T.embers ? [0.25, 0.5] : [0.3, 0.7], opacity: 0.85, additive: !!T.embers, drift: T.snowfall ? 2.5 : 3,
    place: (i) => { const a = i * 2.4, d = 3 + (i % 9) * 3; return [Math.cos(a) * d, BASE + 1 + (i % 5) * 1.4, Math.sin(a) * d]; } });
  updates.push((t) => air.update(t));

  // Solids into the world's measurements.
  for (const s of solids) {
    if (s.kind === 'cyl') { s.x += O.x; s.z += O.z; }
    else if (s.o) { s.o = [s.o[0] + O.x, s.o[1] + O.z]; }
    else { s.min[0] += O.x; s.max[0] += O.x; s.min[2] += O.z; s.max[2] += O.z; }
  }
  // The gate on, to the next land: in the world's measurements.
  const outer = new THREE.Group();
  outer.position.set(-O.x, 0, -O.z);
  scene.add(outer);
  const gates = {};
  if (gateTo && L.ONWARD) {
    gates[gateTo] = buildGate(solids, L.ONWARD.gate, false, 0.6);
    outer.add(gates[gateTo].group);
    updates.push(gates[gateTo].update);
  }

  return {
    first, hazel: gran,
    root: scene,
    world: { solids, groundAt: groundHeight },
    coins,
    entrances,
    gates,
    update(t, dt) {
      for (const u of updates) u(t, dt);
      for (const cn of coins) if (cn.mesh.visible) { cn.mesh.rotation.y = t * 2.4 + cn.x; cn.mesh.position.y = cn.y + Math.sin(t * 2 + cn.z) * 0.08; }
    },
    setTime(day) { return day ? T.day : T.night; },
    /** The great lantern lights once the land's games are won and its boss is freed. */
    setProgress(save) {
      const freed = !freedKey || !!save[freedKey];
      for (const en of entrances) en.set(save.embers[en.game.id] ?? {}, !!save.embers[en.game.id]?.finish);
      const all = L.GAMES.length > 0 && L.GAMES.every((g) => save.embers[g.id]?.finish) && freed;
      if (first) {
        first.size(freed ? 1 : 0.06);
        gran.g.visible = freed;
        return;
      }
      lit.visible = all;
      dark.visible = !all;
      glowLight.intensity = all ? 60 : 0;
    },
  };
}
