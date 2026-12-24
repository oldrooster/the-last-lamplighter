// What the Misty Falls look like: draws fallsWorld.js. A high basin of moss and fern ringed by grey
// cliffs, a great waterfall roaring off the tallest of them into a deep green pool, mist and a
// rainbow in its spray, a rock in the pool with the land's great lantern on it, the river running
// away east under an old stone bridge, and firs dark against the cliffs.
import * as THREE from 'three';
import { Batch, seeded, flameCoin, firTree, spookyTree, canvasTexture } from './build.js';
import { archway, greatLantern, groundHeight, FALLS_LIP } from './meadow.js';
import { buildUpperRiver, upperRiver, JOIN_X } from './upperRiver.js';
import { fern, bigLeaves } from './jungle.js';
import { nearLine } from './jungleWorld.js';
import { landGround, cliffRing, waterSheet, motes } from './landView.js';
import {
  FALLS_O, R, BASE, WATER, PATH, POOL, ISLAND, GREAT_FALLS, STONES, RIVER, RIVER_HALF, RIVER_DROP, FORK, FORK_HALF, FORK_DEG, BRIDGE, FALLS_GAMES, FALLS_COINS, ARRIVE,
} from './fallsWorld.js';
import { smooth } from './outlands.js';

const tilt = (x, z, i) => ((Math.abs(Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453) % 1) - 0.5) * 0.1;
const GREYS = ['#7a7c78', '#6d706c', '#84857e', '#73756f', '#686b66'];

/** Light streaks on water, to slide along it. */
function streaks(seed) {
  const rand = seeded(seed);
  return canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(160,200,215,${0.25 + rand() * 0.35})`;
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 10, 10 + rand() * 40);
    }
  });
}

export function buildFalls() {
  const scene = new THREE.Group();
  scene.position.set(FALLS_O.x, 0, FALLS_O.z);
  const rand = seeded(311), solids = [], updates = [];
  const ground = (x, z) => groundHeight(x + FALLS_O.x, z + FALLS_O.z); // (local)
  const path = PATH.pts.map(([x, z]) => [x - FALLS_O.x, z - FALLS_O.z]);
  const bridgeEnds = [[BRIDGE.x, BRIDGE.z - BRIDGE.len / 2 - 1], [BRIDGE.x, BRIDGE.z + BRIDGE.len / 2 + 1]];
  const trails = [
    [[ARRIVE.x, ARRIVE.z], [8, -12], bridgeEnds[0]],
    [bridgeEnds[1], [11.5, 9.5], [FALLS_GAMES[2].x - 3.4, FALLS_GAMES[2].z + 1.6]], // (up the branch's bank, to the Log Flume)
    [[8, -12], [-4, -14], [FALLS_GAMES[1].x + 2.5, FALLS_GAMES[1].z + 2.5]],
    [[-4, -14], [-9, -8.5]], // (to the stepping stones)
    [bridgeEnds[1], [-6, 12], [FALLS_GAMES[0].x + 2.5, FALLS_GAMES[0].z - 0.5]],
  ];
  const nearPath = (x, z) => Math.min(nearLine(path, x, z).d, ...trails.map((t) => nearLine(t, x, z).d));
  const nearRiver = (x, z) => Math.min(nearLine(RIVER, x, z).d, nearLine(FORK, x, z).d);
  const pool = (x, z) => Math.hypot(x - POOL.x, z - POOL.z);

  // --- Ground: moss and wet grass, grey rock on the steep, dark silt under the water, paths -------
  const grassA = new THREE.Color('#3d6a3c'), grassB = new THREE.Color('#57804a'), moss = new THREE.Color('#5d7d40'), rock = new THREE.Color('#72766f'),
    wet = new THREE.Color('#3c4a40'), silt = new THREE.Color('#2e3d3a'), dirt = new THREE.Color('#6b5c47');
  scene.add(landGround(FALLS_O, [-46.5, 33, -35, 36.25], (c, x, z, y, slope) => {
    c.copy(grassA).lerp(grassB, (Math.sin(x * 0.4) * Math.cos(z * 0.33) + 1) / 2 * 0.7 + rand() * 0.2);
    c.lerp(moss, Math.max(0, Math.sin(x * 0.13 + 1) * Math.sin(z * 0.17)) * 0.6);
    let stone = 0, earth = 0;
    const steep = smooth(0.7, 1.3, slope);
    if (steep > 0) { c.lerp(rock, steep * 0.85); stone = steep; }
    const damp = 1 - smooth(WATER + 0.05, WATER + 0.5, y);
    if (damp > 0) { c.lerp(wet, damp * 0.8); c.lerp(silt, smooth(WATER - 0.2, WATER - 1, y)); earth = damp; }
    const p = nearPath(x, z);
    if (p < 1.6) { const k = smooth(1.6, 0.7, p) * (1 - damp); c.lerp(dirt, k); earth = Math.max(earth, k); }
    return [stone, earth * 0.8 + 0.2, 0.5 * (1 - stone) * (1 - earth)];
  }));

  // --- Cliffs all round: the tallest in the west, where the great waterfall pours off ------------
  const rocks = new Batch();
  const pathDeg = (Math.atan2(ARRIVE.z, ARRIVE.x) * 180) / Math.PI;
  cliffRing(rocks, rand, {
    r: R + 1, ground, colors: GREYS, cap: '#4f6c42', deep: 6,
    gaps: [[pathDeg, 7], [-3, 7.5], [FORK_DEG, 6.5]],
    height: (deg) => { const west = smooth(120, 175, Math.abs(deg)); return [9 + west * 10, 13 + west * 11]; },
  });
  cliffRing(rocks, rand, {
    r: R + 6.5, ground, colors: GREYS, cap: '#48633d', deep: 9, seg: 3, lift: 0.13,
    gaps: [[pathDeg, 9], [-6, 9], [FORK_DEG + 1, 8]],
    height: (deg) => { const west = smooth(120, 175, Math.abs(deg)); return [13 + west * 12, 17 + west * 12]; },
  });
  // The lip the great waterfall pours over: a notch in the west cliff, with the stream along its top.
  const lip = GREAT_FALLS.lip;
  for (const side of [-1, 1]) {
    rocks.as('stone').add(new THREE.BoxGeometry(5, lip + 2 - (BASE - 3), 3.4).translate(0, (lip + 2 + BASE - 3) / 2, 0).rotateY(tilt(side, 1, 2)), GREYS[1 + side], GREAT_FALLS.x - 1.8, 0, GREAT_FALLS.z + side * (GREAT_FALLS.half + 2.4));
  }
  rocks.add(new THREE.BoxGeometry(4.6, lip - (BASE - 3), GREAT_FALLS.half * 2 + 0.6).translate(0, (lip + BASE - 3) / 2, 0), '#62655f', GREAT_FALLS.x - 2.6, 0, GREAT_FALLS.z);
  // Mossy boulders along the cliff foot, half sunk.
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2, d = R - 0.6 + rand() * 1.4, x = Math.cos(a) * d, z = Math.sin(a) * d, deg = (a * 180) / Math.PI;
    if (Math.abs(((deg - pathDeg + 540) % 360) - 180) < 9 || nearRiver(x, z) < 3 || pool(x, z) < POOL.r + 1 || FALLS_GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < 4)) continue;
    const s = 0.7 + rand() * 1.1;
    rocks.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.3, 0.8, 1.1).rotateY(rand() * 6).rotateX(tilt(x, z, i)), GREYS[i % GREYS.length], x, ground(x, z) + s * 0.2, z);
    rocks.as('moss').add(new THREE.SphereGeometry(s * 0.95, 6, 4).scale(1.3, 0.22, 1.1).rotateY(tilt(x, z, i + 3)), '#4f6e34', x, ground(x, z) + s * 0.72, z);
    solids.push({ kind: 'cyl', x, z, r: s * 1.15, bottom: -50, top: ground(x, z) + s * 0.75 });
  }
  scene.add(rocks.mesh({}, 'falls cliffs'));

  // --- Water: the pool, the river, and the great waterfall ---------------------------------------
  const poolTex = streaks(5), riverTex = streaks(9);
  poolTex.wrapS = poolTex.wrapT = riverTex.wrapS = riverTex.wrapT = THREE.RepeatWrapping;
  const waterMat = (map) => new THREE.MeshStandardMaterial({ color: '#4f7f8a', map, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.86 });
  const poolMat = waterMat(poolTex), riverMat = waterMat(riverTex);
  poolTex.repeat.set(3, 3);
  const poolMesh = new THREE.Mesh(new THREE.CircleGeometry(POOL.r + 0.35, 48).rotateX(-Math.PI / 2), poolMat);
  poolMesh.position.set(POOL.x, WATER, POOL.z);
  scene.add(poolMesh);
  // The river: a ribbon from the pool's edge, east and away down the gorge.
  {
    const pts = [];
    for (let i = 1; i < RIVER.length; i++) {
      const [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8);
      for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    // (only as far as the gorge: from there on, the upper river carries on, down to the Meadow)
    const join = upperRiver(FALLS_LIP).pts[0];
    pts.splice(pts.findIndex(([x]) => x >= JOIN_X), Infinity, [join.x - FALLS_O.x, join.z - FALLS_O.z]);
    const start = pts.findIndex(([x, z]) => pool(x, z) > POOL.r + 0.3), w = RIVER_HALF + 0.8, pos = [], uv = [], idx = [];
    let along = 0;
    for (let i = start; i < pts.length; i++) {
      const [x, z] = pts[i], [ax, az] = pts[Math.max(start, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az);
      const nx = -(bz - az) / l, nz = (bx - ax) / l, y = WATER - Math.max(0, x - 26) * RIVER_DROP;
      if (i > start) along += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      pos.push(x + nx * w, y, z + nz * w, x - nx * w, y, z - nz * w);
      uv.push(0, along / 6, 1, along / 6);
      if (i > start) { const j = (i - start) * 2; idx.push(j - 2, j, j - 1, j - 1, j, j + 1); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, riverMat));
  }
  // The branch: a narrower ribbon, level, bearing off to the Log Flume's gap (a touch lower where
  // it leaves the river, so the two don't fight).
  {
    const pts = [];
    for (let i = 1; i < FORK.length; i++) {
      const [ax, az] = FORK[i - 1], [bx, bz] = FORK[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8);
      for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    const w = FORK_HALF + 0.7, pos = [], uv = [], idx = [];
    let along = 0;
    pts.forEach(([x, z], i) => {
      const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az);
      const nx = -(bz - az) / l, nz = (bx - ax) / l, y = WATER - 0.012;
      if (i) along += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      pos.push(x + nx * w, y, z + nz * w, x - nx * w, y, z - nz * w);
      uv.push(0, along / 6, 1, along / 6);
      if (i) { const j = i * 2; idx.push(j - 2, j, j - 1, j - 1, j, j + 1); }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, riverMat));
  }
  const upper = buildUpperRiver(scene, { lip: FALLS_LIP, ground: groundHeight, o: FALLS_O, solids }); // (its bed and banks can be walked, down to the lip)
  updates.push((t) => upper.update(t));
  const fallsGroup = new THREE.Group();
  fallsGroup.position.set(GREAT_FALLS.x, 0, GREAT_FALLS.z);
  fallsGroup.rotation.y = Math.PI / 2; // (facing east, into the basin)
  scene.add(fallsGroup);
  const great = waterSheet(GREAT_FALLS.half * 2, lip + 0.4, WATER);
  fallsGroup.add(great.mesh);
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(GREAT_FALLS.half * 2, 10).rotateX(-Math.PI / 2).translate(0, lip + 0.35, -5), riverMat);
  fallsGroup.add(stream);
  // Two thin falls down the cliffs either side, on their way to the pool.
  const thin = [[-150, 7.5, 0.9], [150, 8.5, 0.7]].map(([deg, h, w]) => {
    const a = (deg * Math.PI) / 180, x = Math.cos(a) * (R + 0.85), z = Math.sin(a) * (R + 0.85), foot = ground(Math.cos(a) * (R - 0.5), Math.sin(a) * (R - 0.5));
    const s = waterSheet(w, foot + h + 3.5, foot, 0.8), g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(-x, -z);
    g.add(s.mesh);
    scene.add(g);
    return s;
  });
  // Spray where the water lands, mist drifting over the pool, and a rainbow in it by day.
  const spray = motes(fallsGroup, 26, { size: [1.5, 4], opacity: 0.55, drift: 0.8, place: (i) => [(((i * 0.37) % 1) - 0.5) * GREAT_FALLS.half * 2.4, WATER + 0.6 + (i % 5) * 0.7, 1 + (i % 4) * 0.8] });
  const mist = motes(scene, 22, { size: [6, 12], opacity: 0.22, drift: 3, place: (i) => [POOL.x + Math.cos(i * 2.4) * (3 + (i % 5) * 2), WATER + 1.5 + (i % 4) * 1.6, POOL.z + Math.sin(i * 2.4) * (3 + (i % 5) * 2)] });
  updates.push((t) => { great.flow(t); for (const s of thin) s.flow(t * 1.3); spray.update(t * 2); mist.update(t); poolTex.offset.set(Math.sin(t * 0.05) * 0.2, t * 0.03); riverTex.offset.y = -t * 0.35; });
  const rainbow = new THREE.Group();
  ['#ff4a4a', '#ff9a3a', '#ffe24a', '#5ad04a', '#4aa0ff', '#7a5aff'].forEach((col, i) => {
    rainbow.add(new THREE.Mesh(new THREE.TorusGeometry(9 - i * 0.28, 0.14, 4, 48, Math.PI), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  });
  rainbow.position.set(POOL.x - 3, WATER - 1, POOL.z);
  rainbow.rotation.y = Math.PI / 2 - 0.25;
  scene.add(rainbow);

  // --- The island, its stepping stones, and the great lantern ------------------------------------
  const isle = new Batch();
  const bed = BASE - 3.6;
  isle.as('stone').add(new THREE.CylinderGeometry(ISLAND.r, ISLAND.r * 1.35, ISLAND.top - bed, 9).translate(0, (ISLAND.top + bed) / 2, 0).rotateY(0.3), '#6f726b', ISLAND.x, 0, ISLAND.z);
  isle.as('moss').add(new THREE.CylinderGeometry(ISLAND.r * 0.9, ISLAND.r * 1.02, 0.12, 9).translate(0, ISLAND.top + 0.03, 0).rotateY(0.6), '#4f6e34', ISLAND.x, 0, ISLAND.z);
  solids.push({ kind: 'cyl', x: ISLAND.x, z: ISLAND.z, r: ISLAND.r, bottom: bed, top: ISLAND.top });
  STONES.forEach((s, i) => {
    isle.as('stone').add(new THREE.CylinderGeometry(s.r, s.r * 1.25, s.top - bed, 7).translate(0, (s.top + bed) / 2, 0).rotateY(i), GREYS[i], s.x, 0, s.z);
    isle.as('moss').add(new THREE.CylinderGeometry(s.r * 0.8, s.r * 0.92, 0.06, 7).translate(0, s.top + 0.01, 0).rotateY(i + 0.4), '#4b6040', s.x, 0, s.z);
    solids.push({ kind: 'cyl', x: s.x, z: s.z, r: s.r, bottom: bed, top: s.top });
  });
  scene.add(isle.mesh({}, 'falls island'));
  const dark = greatLantern(false), lit = greatLantern(true);
  for (const g of [dark, lit]) { g.position.set(ISLAND.x, ISLAND.top, ISLAND.z); g.scale.setScalar(0.8); scene.add(g); }
  lit.visible = false;
  const glow = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  glow.position.set(ISLAND.x, ISLAND.top + 5.2, ISLAND.z);
  scene.add(glow);
  updates.push((t) => { if (lit.visible) lit.userData.flicker(t); });
  solids.push({ kind: 'cyl', x: ISLAND.x, z: ISLAND.z, r: 0.5, bottom: ISLAND.top - 1, top: ISLAND.top + 6.5 });

  // --- The old stone bridge over the river --------------------------------------------------------
  const br = new Batch(), n = BRIDGE.rise.length, L = BRIDGE.len / n, z0 = BRIDGE.z - BRIDGE.len / 2;
  BRIDGE.rise.forEach((r, k) => {
    const top = BASE + r, bottom = BASE - 1.4 - k * 0.05, half = BRIDGE.half - (k % 2) * 0.02, za = z0 + k * L - 0.01, zb = z0 + (k + 1) * L + 0.01;
    br.as('blocks').add(new THREE.BoxGeometry(half * 2, top - bottom, zb - za).translate(0, (top + bottom) / 2, 0), k % 2 ? '#8a8a80' : '#807f76', BRIDGE.x, 0, (za + zb) / 2);
    solids.push({ kind: 'box', min: [BRIDGE.x - BRIDGE.half, bottom, za], max: [BRIDGE.x + BRIDGE.half, top, zb] });
    for (const side of [-1, 1]) {
      const px = BRIDGE.x + side * (BRIDGE.half + 0.08 + (k % 2) * 0.015);
      br.as('stone').add(new THREE.BoxGeometry(0.28, 0.62, zb - za + 0.02).translate(0, top + 0.21, 0), k % 2 ? '#74746c' : '#6c6c64', px, 0, (za + zb) / 2);
      solids.push({ kind: 'box', min: [px - 0.14, top - 0.1, za], max: [px + 0.14, top + 0.52, zb] });
    }
  });
  // An arch under it, either side, and moss along its parapets.
  for (const side of [-1, 1]) br.as('stone').add(new THREE.TorusGeometry(2.3, 0.32, 5, 14, Math.PI).rotateY(Math.PI / 2).translate(0, BASE - 1.2, 0), '#6a6a62', BRIDGE.x + side * (BRIDGE.half - 0.12), 0, BRIDGE.z);
  scene.add(br.mesh({}, 'falls bridge'));

  // --- The games' archways -----------------------------------------------------------------------
  const entrances = FALLS_GAMES.map((game) => {
    const en = archway(game, solids, game.overRiver ? () => BASE : ground); // (over the river: stood on its banks)
    scene.add(en.group);
    updates.push(en.update);
    return en;
  });
  const arch = (x, z, gap) => FALLS_GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < gap);

  // --- Coins ---------------------------------------------------------------------------------
  const coins = FALLS_COINS.map((cn) => {
    const mesh = flameCoin();
    mesh.position.set(cn.x, cn.y, cn.z);
    scene.add(mesh);
    return { ...cn, mesh };
  });
  const coinNear = (x, z, gap) => coins.some((cn) => Math.hypot(x - cn.x, z - cn.z) < gap);

  // --- Firs and birches, ferns and big leaves by the water ------------------------------------------
  const trees = new Batch(), plants = new Batch(), placed = [];
  const room = (x, z, r) => placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > r + pr);
  const free = (x, z, gap) => nearPath(x, z) > gap && nearRiver(x, z) > 3 + gap * 0.3 && pool(x, z) > POOL.r + 1.5 && !arch(x, z, 4 + gap) && !coinNear(x, z, 1.4)
    && Math.hypot(x - BRIDGE.x, z - BRIDGE.z) > 7 && Math.hypot(x - ARRIVE.x, z - ARRIVE.z) > 4;
  const birch = ['#6f9a4a', '#7fa856', '#5f8a42', '#8ab060'];
  for (let k = 0, tries = 0; k < 13 && tries < 1500; tries++) {
    const a = rand() * Math.PI * 2, d = 14 + rand() * 11, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 2.2) || !room(x, z, 2.2)) continue;
    const y = ground(x, z) - 0.15;
    if (rand() < 0.6) firTree(trees, rand, x, y, z, 0.9 + rand() * 0.5);
    else spookyTree(trees, rand, x, y, z, 0.75 + rand() * 0.35, birch);
    solids.push({ kind: 'cyl', x, z, r: 0.4, bottom: -50, top: 60 });
    placed.push([x, z, 1.4]);
    k++;
  }
  // Up on the cliff tops and in the gorges: more firs, dark against the sky.
  for (let k = 0, tries = 0; k < 90 && tries < 3000; tries++) {
    const a = rand() * Math.PI * 2, d = R + 3 + rand() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (x < -46 || x > 32 || z < -34 || z > 35 || nearPath(x, z) < 3 || nearRiver(x, z) < 3.5 || Math.abs(z - GREAT_FALLS.z) < 6 && x < -20 || !room(x, z, 1.5)) continue;
    firTree(trees, rand, x, ground(x, z) - 0.2, z, 1 + rand() * 0.6);
    placed.push([x, z, 1]);
    k++;
  }
  for (let k = 0, tries = 0; k < 140 && tries < 3000; tries++) {
    const a = rand() * Math.PI * 2, d = 2 + rand() * 25, x = Math.cos(a) * d, z = Math.sin(a) * d, y = ground(x, z);
    if (nearPath(x, z) < 1.5 || y < WATER + 0.1 || arch(x, z, 2.8) || coinNear(x, z, 0.9) || Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 5.5) continue;
    if (nearRiver(x, z) < 4.5 || pool(x, z) < POOL.r + 2.5 ? rand() < 0.6 : rand() < 0.25) bigLeaves(plants, rand, x, y, z, 0.7 + rand() * 0.4);
    else fern(plants, rand, x, y, z, 0.8 + rand() * 0.6);
    k++;
  }
  scene.add(trees.mesh({}, 'falls trees'));
  scene.add(plants.mesh({}, 'falls plants'));

  // --- Grass tufts and little flowers ---------------------------------------------------------------
  const tuftGeo = new THREE.ConeGeometry(0.15, 0.45, 3).scale(1, 1, 0.3).translate(0, 0.2, 0);
  const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), 2200);
  const cup = new THREE.CylinderGeometry(0.11, 0.02, 0.08, 5, 1, true);
  const blooms = new THREE.InstancedMesh(cup, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide, emissive: '#1a1a2a', emissiveIntensity: 0.3 }), 300);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), at = new THREE.Vector3(), c = new THREE.Color();
  let nt = 0, nb = 0;
  for (let tries = 0; tries < 20000 && (nt < tufts.count || nb < blooms.count); tries++) {
    const a = rand() * Math.PI * 2, d = rand() * (R + 1), x = Math.cos(a) * d, z = Math.sin(a) * d, y = ground(x, z);
    if (nearPath(x, z) < 1.3 || y < WATER + 0.12 || arch(x, z, 2.4) || Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 5) continue;
    e.set((rand() - 0.5) * 0.4, rand() * 6, (rand() - 0.5) * 0.4);
    if (nb < blooms.count && rand() < 0.15) {
      blooms.setMatrixAt(nb, m4.compose(at.set(x, y + 0.2 + rand() * 0.2, z), q.setFromEuler(e), sc.setScalar(0.7 + rand() * 0.5)));
      blooms.setColorAt(nb, c.set(['#f4f4ff', '#8ab0ff', '#c08aff', '#ffe27a'][nb % 4]));
      nb++;
    } else if (nt < tufts.count) {
      const s = 0.7 + rand() * 0.8;
      tufts.setMatrixAt(nt, m4.compose(at.set(x, y, z), q.setFromEuler(e), sc.set(s, s, s)));
      tufts.setColorAt(nt, c.set(['#3f7a3a', '#4c8a44', '#356a30', '#5a8a4a'][nt % 4]));
      nt++;
    }
  }
  tufts.count = nt;
  blooms.count = nb;
  scene.add(tufts, blooms);

  // --- Dragonflies by day, fireflies by night ----------------------------------------------------
  const flies = motes(scene, 30, { color: ['rgba(220,255,140,1)', 'rgba(140,220,80,0)'], size: [0.3, 0.4], opacity: 0.9, additive: true, drift: 2,
    place: (i) => { const a = i * 2.4, d = 5 + (i % 7) * 3; return [Math.cos(a) * d, BASE + 0.8 + (i % 3) * 0.4, Math.sin(a) * d]; } });
  const wing = new THREE.PlaneGeometry(0.22, 0.05).translate(0.11, 0, 0), darters = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.MeshBasicMaterial({ color: ['#4ad0ff', '#7aff9a'][i % 2], side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.26), m), l = new THREE.Mesh(wing, m), r2 = new THREE.Mesh(wing, m);
    r2.scale.x = -1;
    g.add(body, l, r2);
    scene.add(g);
    const a = rand() * Math.PI * 2, d = 4 + rand() * 12;
    darters.push({ g, l, r: r2, x: RIVER[2][0] + Math.cos(a) * d, z: Math.sin(a) * d * 0.5, p: rand() * 10 });
  }
  updates.push((t) => {
    flies.update(t);
    for (const f of darters) {
      const x = f.x + Math.sin(t * 0.5 + f.p) * 4, z = f.z + Math.sin(t * 0.33 + f.p * 2) * 2.5;
      f.g.position.set(x, WATER + 0.7 + Math.sin(t * 1.7 + f.p) * 0.3, z);
      f.g.rotation.y = Math.cos(t * 0.5 + f.p) > 0 ? -Math.PI / 2 : Math.PI / 2;
      const flap = Math.sin(t * 40 + f.p) * 0.6;
      f.l.rotation.x = flap;
      f.r.rotation.x = -flap;
    }
  });

  // Solids into the world's measurements.
  for (const s of solids) {
    if (s.kind === 'cyl') { s.x += FALLS_O.x; s.z += FALLS_O.z; }
    else if (s.o) { s.o = [s.o[0] + FALLS_O.x, s.o[1] + FALLS_O.z]; }
    else { s.min[0] += FALLS_O.x; s.max[0] += FALLS_O.x; s.min[2] += FALLS_O.z; s.max[2] += FALLS_O.z; }
  }

  return {
    root: scene,
    world: { solids, groundAt: groundHeight },
    coins,
    entrances,
    /** Where the great waterfall lands, in the world (for its roar). */
    roar: { x: GREAT_FALLS.x + FALLS_O.x + 1, y: WATER + 1, z: GREAT_FALLS.z + FALLS_O.z },
    update(t, dt) {
      for (const u of updates) u(t, dt);
      for (const cn of coins) if (cn.mesh.visible) { cn.mesh.rotation.y = t * 2.4 + cn.x; cn.mesh.position.y = cn.y + Math.sin(t * 2 + cn.z) * 0.08; }
    },
    /** Day or night. Returns how the Falls' air and light look, for main.js to blend in. */
    setTime(day) {
      rainbow.visible = day;
      flies.visible = !day;
      for (const f of darters) f.g.visible = day;
      for (const s of [great, ...thin]) s.tint.set(day ? '#ffffff' : '#7f8fa8');
      upper.set(day);
      return day
        ? { fog: '#b4c9cc', density: 0.021, hemi: ['#e6f2f6', '#34483e', 1.3], sun: ['#fff4dc', 1.45], exposure: 1.0 }
        : { fog: '#17232a', density: 0.034, hemi: ['#6a8296', '#0e1616', 0.7], sun: ['#a8c0e0', 0.45], exposure: 1.15 };
    },
    setProgress(save) {
      for (const en of entrances) en.set(save.embers[en.game.id] ?? {}, !!save.embers[en.game.id]?.finish);
      const all = FALLS_GAMES.every((g) => save.embers[g.id]?.finish) && !!save.otterFreed; // (and its boss freed)
      lit.visible = all;
      dark.visible = !all;
      glow.intensity = all ? 60 : 0;
    },
  };
}
