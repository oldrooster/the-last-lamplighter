// What the Gloomwood looks like: draws forestWorld.js. A hollow of moss and roots in a dark forest,
// ringed by enormous old trees standing so close that nothing gets between them; more giants about
// the hollow; the great stump in the middle with the land's dark great lantern on it and its roots
// for a stair; a roofless woodcutter's hut; rings of pale glowing toadstools; old lanterns hanging
// dark from the branches; fog drifting low between the trunks; and, hidden in the roots at the back,
// Hazel's glove.
import * as THREE from 'three';
import { Batch, seeded, flameCoin, softDot } from './build.js';
import { archway, greatLantern, groundHeight } from './meadow.js';
import { nearLine } from './jungleWorld.js';
import { landGround, motes } from './landView.js';
import { FOREST_O, R, BASE, PATH, STUMP, STUMP_TOP, GIANTS, HUT, GLOVE, FOREST_GAMES, ARRIVE, FOREST_COINS, stumpSolids } from './forestWorld.js';
import { smooth, HIGH_GROUND } from './outlands.js';

const tilt = (x, z, i) => ((Math.abs(Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453) % 1) - 0.5) * 0.1;
const BARK = ['#3e342c', '#463a30', '#372e28', '#4a3e34'];
const CROWN = ['#22302a', '#283a2e', '#1e2a24', '#2e3e30'];

/**
 * A giant old tree: a huge trunk flaring into buttress roots at its foot, a few great boughs, and a
 * dark crown far overhead. `r` is the trunk's radius at head height.
 */
export function giantTree(b, rand, x, y, z, r, h = 24) {
  const was = b.kind, lean = (rand() - 0.5) * 0.06, col = BARK[Math.floor(rand() * BARK.length)];
  b.as('bark').add(new THREE.CylinderGeometry(r * 0.75, r * 1.08, h, 10).translate(0, h / 2 - 1, 0).rotateZ(lean).rotateX(tilt(x, z, 0) * 0.3), col, x, y, z, rand() * 6);
  // Buttress roots: thin fins of wood flaring out at the foot.
  const n = 5 + Math.floor(rand() * 2), sink = rand() * 0.3; // (and each tree's a little lower or higher than its neighbours')
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.4, len = r * (1.3 + rand() * 0.6), tall = r * (1.2 + rand() * 0.8);
    const fin = new THREE.BufferGeometry();
    // (a wedge: tall against the trunk, down to nothing out at its tip)
    const lo = -0.6 - sink - i * 0.05; // (each fin's foot a little lower than the last, so no two meet level)
    const v = [0, lo, -0.16, 0, tall, -0.08, len + r, lo - 0.5, -0.05, 0, lo, 0.16, 0, tall, 0.08, len + r, lo - 0.5, 0.05]; // (its underside sloping down into the ground, never level)
    fin.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    fin.setIndex([0, 1, 2, 3, 5, 4, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 0, 2, 5, 0, 5, 3]);
    fin.computeVertexNormals();
    b.add(fin.rotateX(tilt(x, z, i + 1) * 0.5), BARK[(i + 1) % BARK.length], x, y, z, a);
  }
  // Great boughs, high up.
  for (let i = 0; i < 4; i++) {
    const a = rand() * Math.PI * 2, at = h * (0.55 + rand() * 0.3), len = (4 + rand() * 4) * (r / 1.6);
    b.add(new THREE.CylinderGeometry(0.18 * r, 0.32 * r, len, 6).translate(0, len / 2, 0).rotateZ(-1.0 - rand() * 0.35).translate(-Math.sin(lean) * at, at - 1, 0), col, x, y, z, a);
  }
  b.as('leaves');
  for (let i = 0; i < 6; i++) {
    const cr = (3 + rand() * 2.5) * (r / 1.6), a = rand() * Math.PI * 2, d = rand() * 4 * (r / 1.6);
    b.add(new THREE.IcosahedronGeometry(cr, 0).rotateY(i * 1.9 + cr).rotateX(tilt(x, z, i + 7)).scale(1, 0.6, 1).translate(Math.cos(a) * d, h + (rand() - 0.3) * 4, Math.sin(a) * d), CROWN[i % CROWN.length], x, y, z, 0);
  }
  // Moss hanging from the boughs.
  b.as('moss');
  for (let i = 0; i < 5; i++) {
    const a = rand() * Math.PI * 2, len = 1.5 + rand() * 2.5, d = r * 2 + rand() * 3;
    b.add(new THREE.ConeGeometry(0.2, len, 4).rotateX(Math.PI).translate(Math.cos(a) * d, h * 0.6 + rand() * 4 - len / 2, Math.sin(a) * d), '#5e6a52', x, y, z, 0);
  }
  b.as(was);
}

/** A toadstool: a pale stalk and a round cap that glows a little. */
function toadstool(b, x, y, z, s, i) {
  b.add(new THREE.CylinderGeometry(0.05 * s, 0.07 * s, 0.3 * s, 6).translate(0, 0.15 * s, 0).rotateX(tilt(x, z, i)), '#d8d0c0', x, y, z);
  b.add(new THREE.SphereGeometry(0.16 * s, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.28 * s, 0).rotateX(tilt(x, z, i)), '#e8f0d8', x, y, z, i);
}

/** Hazel's glove: knitted, mustard yellow with a red stripe at the cuff. */
function gloveMesh() {
  const g = new THREE.Group(), wool = new THREE.MeshStandardMaterial({ color: '#c99a32', roughness: 1 }), red = new THREE.MeshStandardMaterial({ color: '#a8322a', roughness: 1 });
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.32), wool);
  g.add(palm);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 2, 6).rotateX(Math.PI / 2), wool); f.position.set(-0.11 + i * 0.075, 0, -0.26 - (i === 1 || i === 2 ? 0.02 : 0)); g.add(f); }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.12, 2, 6).rotateX(Math.PI / 2).rotateY(0.7), wool);
  thumb.position.set(0.19, 0, -0.08);
  g.add(thumb);
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.12), red);
  cuff.position.set(0, 0.005, 0.21);
  g.add(cuff);
  return g;
}

export function buildForest() {
  const scene = new THREE.Group();
  scene.position.set(FOREST_O.x, 0, FOREST_O.z);
  const rand = seeded(907), solids = [], updates = [];
  const ground = (x, z) => groundHeight(x + FOREST_O.x, z + FOREST_O.z); // (local)
  const pathIn = PATH.pts.map(([x, z]) => [x - FOREST_O.x, z - FOREST_O.z]);
  const rootFoot = [STUMP.x + Math.cos(0.35) * (STUMP.r + 2.4), STUMP.z + Math.sin(0.35) * (STUMP.r + 2.4)];
  const trails = [[[ARRIVE.x, ARRIVE.z], rootFoot], ...FOREST_GAMES.map((g) => [[STUMP.x, STUMP.z], [g.x * 0.6, g.z * 0.6], [g.x * 0.88, g.z * 0.88]])];
  const nearPath = (x, z) => Math.min(nearLine(pathIn, x, z).d, ...trails.map((t) => nearLine(t, x, z).d));
  const inDeg = (Math.atan2(ARRIVE.z, ARRIVE.x) * 180) / Math.PI;
  const off = (deg, g) => Math.abs(((deg - g + 540) % 360) - 180);

  // --- Ground: dark moss, leaf litter, bare earth on the paths ------------------------------------
  const moss = new THREE.Color('#3e5236'), deep = new THREE.Color('#2e4030'), litter = new THREE.Color('#5a4632'), earth = new THREE.Color('#4a3a2c'), rock = new THREE.Color('#545a52');
  scene.add(landGround(FOREST_O, [-46.75, 53, -44, 52], (c, x, z, y, slope) => {
    c.copy(moss).lerp(deep, (Math.sin(x * 0.21) * Math.cos(z * 0.19) + 1) / 2 * 0.8 + rand() * 0.1);
    const l = Math.max(0, Math.sin(x * 0.13 + 1) * Math.sin(z * 0.15 + 3));
    c.lerp(litter, l * 0.6);
    let stone = 0.05;
    const steep = smooth(0.6, 1.2, slope);
    if (steep > 0) { c.lerp(rock, steep * 0.8); stone = steep; }
    const p = nearPath(x, z);
    if (p < 1.5) c.lerp(earth, smooth(1.5, 0.6, p) * 0.7);
    return [stone, 0.4 + l * 0.4, 0.5 - l * 0.3];
  }, { under: [HIGH_GROUND.mountain] })); // (the Mountains' ground lies over its far corner)

  // --- The wall of giant trees all round, and more about the hollow ---------------------------------
  const trees = new Batch();
  for (const [ring, step, rMin, rMax, solid] of [[R + 2.2, 4.4, 1.4, 2.1, true], [R + 7.5, 5.2, 1.6, 2.6, false], [R + 13, 6.5, 1.8, 2.8, false]]) {
    for (let a = 0; a < Math.PI * 2; a += step / ring) {
      const deg = (a * 180) / Math.PI, aa = a + (rand() - 0.5) * 0.04;
      if (off(deg, inDeg) < (solid ? 8 : 6)) continue;
      const d = ring + (rand() - 0.5) * 1.4, x = Math.cos(aa) * d, z = Math.sin(aa) * d, r = rMin + rand() * (rMax - rMin);
      giantTree(trees, rand, x, ground(x, z), z, r, 22 + rand() * 6);
      if (solid) solids.push({ kind: 'cyl', x, z, r: r + 0.2, bottom: -50, top: 80 });
    }
  }
  // (and thickets of dark undergrowth between the trunks of the first ring, so there is no gap to see through)
  trees.as('leaves');
  for (let a = 0; a < Math.PI * 2; a += 1.6 / (R + 2)) {
    const deg = (a * 180) / Math.PI;
    if (off(deg, inDeg) < 9) continue;
    const d = R + 2.5 + rand() * 1.5, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 1.1 + rand() * 0.7;
    trees.add(new THREE.IcosahedronGeometry(s, 0).scale(1.3, 0.8, 1.3).rotateY(rand() * 6).rotateX(tilt(x, z, 3)), CROWN[Math.floor(rand() * 4)], x, ground(x, z) + s * 0.4, z);
  }
  // Along the cut down to the canyon: rocks and ferns.
  for (let i = 0; i < 24; i++) {
    const k = 1 + Math.floor(rand() * (pathIn.length - 1)), f = rand(), [ax, az] = pathIn[k - 1], [bx, bz] = pathIn[k];
    const px = ax + (bx - ax) * f, pz = az + (bz - az) * f, a = rand() * Math.PI * 2, o = 2.4 + rand() * 2.5, x = px + Math.cos(a) * o, z = pz + Math.sin(a) * o;
    if (nearPath(x, z) < 2.2 || Math.hypot(x, z) < R - 2) continue;
    const s = 0.5 + rand() * 0.8;
    trees.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.8, 1).rotateY(rand() * 6).rotateX(tilt(x, z, i)), ['#545a52', '#4a504a', '#5e6458'][i % 3], x, ground(x, z) + s * 0.25, z);
  }
  GIANTS.forEach((g) => {
    giantTree(trees, rand, g.x, ground(g.x, g.z), g.z, g.r, 20 + rand() * 5);
    solids.push({ kind: 'cyl', x: g.x, z: g.z, r: g.r * 1.05, bottom: -50, top: 80, cam: true });
  });

  // --- The great stump, its roots a stair, the great lantern on it -------------------------------
  const ss = stumpSolids();
  trees.as('bark').add(new THREE.CylinderGeometry(STUMP.r, STUMP.r * 1.12, STUMP.h + 1.5, 16, 1, true).translate(0, BASE + (STUMP.h - 1.5) / 2, 0), '#4a3c30', STUMP.x, 0, STUMP.z);
  trees.as('planks').add(new THREE.CircleGeometry(STUMP.r * 0.995, 24).rotateX(-Math.PI / 2).translate(0, STUMP_TOP - 0.01, 0), '#8a7458', STUMP.x, 0, STUMP.z);
  for (let k = 1; k < 6; k++) trees.add(new THREE.RingGeometry(STUMP.r * (k / 6) - 0.04, STUMP.r * (k / 6), 24).rotateX(-Math.PI / 2).translate(0, STUMP_TOP + 0.015, 0), '#6e5a44', STUMP.x, 0, STUMP.z); // its rings
  // (the broken edge round the top: jagged splinters)
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2, h = 0.3 + ((k * 7) % 5) * 0.16;
    trees.as('bark').add(new THREE.ConeGeometry(0.4, h, 4).translate(0, STUMP_TOP + h / 2 - 0.05, 0).rotateY(k), BARK[k % 4], STUMP.x + Math.cos(a) * (STUMP.r - 0.25), 0, STUMP.z + Math.sin(a) * (STUMP.r - 0.25));
  }
  ss.forEach((s, k) => {
    if (s.kind !== 'box') return;
    const [ax, ay, az] = s.min, [bx, by, bz] = s.max;
    // (each root a great hump of wood, humped up out of the moss)
    trees.as('bark').add(new THREE.BoxGeometry(bx - ax, by - ay, bz - az).translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), BARK[k % 4], STUMP.x, 0, STUMP.z, s.yaw);
    trees.as('moss').add(new THREE.BoxGeometry(bx - ax - 0.1, 0.12, bz - az - 0.3).translate((ax + bx) / 2, by + 0.04, (az + bz) / 2 + 0.1), '#4e6a3e', STUMP.x, 0, STUMP.z, s.yaw);
  });
  solids.push(...ss);
  const dark = greatLantern(false), lit = greatLantern(true);
  for (const g of [dark, lit]) { g.position.set(STUMP.x, STUMP_TOP, STUMP.z); scene.add(g); }
  lit.visible = false;
  const glow = new THREE.PointLight('#ffb062', 0, 45, 1.3);
  glow.position.set(STUMP.x, STUMP_TOP + 6.4, STUMP.z);
  scene.add(glow);
  updates.push((t) => { if (lit.visible) lit.userData.flicker(t); });
  solids.push({ kind: 'cyl', x: STUMP.x, z: STUMP.z, r: 0.6, bottom: STUMP_TOP - 1, top: STUMP_TOP + 8 });

  // --- The woodcutter's hut: log walls, the roof fallen in, the door gone ---------------------------
  {
    const y = ground(HUT.x, HUT.z), c = Math.cos(HUT.yaw), s = Math.sin(HUT.yaw), w = HUT.w, d = HUT.d;
    const at = (lx, lz) => [HUT.x + lx * c + lz * s, HUT.z - lx * s + lz * c];
    const wall = (lx, lz, len, along, tall, k) => {
      for (let i = 0; i < tall; i++) {
        const geo = new THREE.CylinderGeometry(0.17, 0.17, len + (i % 2 ? 0.3 : 0.1), 7).rotateZ(Math.PI / 2);
        if (!along) geo.rotateY(Math.PI / 2);
        trees.as('bark').add(geo.translate(0, 0.17 + i * 0.3 + (along ? 0 : 0.15), 0), BARK[(i + k) % 4], ...(() => { const [x, z] = at(lx, lz); return [x, y, z]; })(), HUT.yaw);
      }
    };
    wall(0, -d / 2, w, true, 7, 0); // back
    wall(-w / 2, 0, d, false, 6, 1); // sides (one lower, broken)
    wall(w / 2, 0, d, false, 4, 2);
    wall(-w / 2 + 0.7, d / 2, 1.4, true, 6, 3); // the front, either side of the doorway
    wall(w / 2 - 0.7, d / 2, 1.4, true, 3, 1);
    // A fallen roof beam, and a few planks.
    trees.as('planks');
    trees.add(new THREE.BoxGeometry(0.22, 0.22, d + 1.2).rotateX(0.5).translate(0.3, 1.2, 0), '#4e4034', HUT.x, y, HUT.z, HUT.yaw);
    for (let i = 0; i < 4; i++) trees.add(new THREE.BoxGeometry(1.5, 0.05, 0.3).rotateZ(0.2 + i * 0.1).translate(-0.8 + i * 0.5, 0.35 + i * 0.12, 0.6 - i * 0.4), '#5a4a3a', HUT.x, y, HUT.z, HUT.yaw + i * 0.3);
    for (const [lx, lz, len, along] of [[0, -d / 2, w, true], [-w / 2, 0, d, false], [w / 2, 0, d, false]]) {
      const [x, z] = at(lx, lz);
      solids.push({ kind: 'box', o: [x, z], yaw: HUT.yaw, min: along ? [-len / 2 - 0.2, y - 1, -0.2] : [-0.2, y - 1, -len / 2 - 0.2], max: along ? [len / 2 + 0.2, y + 2, 0.2] : [0.2, y + 2, len / 2 + 0.2] });
    }
    for (const side of [-1, 1]) { const [x, z] = at(side * (w / 2 - 0.7), d / 2); solids.push({ kind: 'box', o: [x, z], yaw: HUT.yaw, min: [-0.9, y - 1, -0.2], max: [0.9, y + 2, 0.2] }); }
  }

  // --- Toadstool rings, glowing faintly ------------------------------------------------------------
  const caps = new Batch();
  for (const [cx, cz, r] of [[9, 10, 1.6], [-10, -14, 1.3], [16, -2, 1.1], [-6, 20, 1.4], [6, -12, 1.2]]) {
    const n = Math.round(r * 7);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; toadstool(caps, x, ground(x, z) - 0.02, z, 0.8 + ((i * 7) % 5) * 0.1, i); }
  }
  const capMesh = caps.mesh({}, 'forest toadstools');
  capMesh.material.emissive = new THREE.Color('#9ad0a0');
  capMesh.material.emissiveIntensity = 0.35;
  scene.add(capMesh);

  // --- Old lanterns hanging dark from the giants' boughs: lit once all three games are won ----------
  const hangers = [];
  const lampOff = new THREE.MeshStandardMaterial({ color: '#2b2420', emissive: '#ffaa50', emissiveIntensity: 0 });
  GIANTS.forEach((g, i) => {
    const a = i * 2.1, d = g.r + 1.6, x = g.x + Math.cos(a) * d, z = g.z + Math.sin(a) * d, y = ground(x, z) + 3.4;
    trees.as('plain').add(new THREE.CylinderGeometry(0.02, 0.02, 4.2, 4).translate(0, y + 2.6, 0), '#2e2a26', x, 0, z);
    trees.add(new THREE.BoxGeometry(0.34, 0.06, 0.34).translate(0, y + 0.5, 0), '#2e2a26', x, 0, z);
    trees.add(new THREE.BoxGeometry(0.4, 0.06, 0.4).translate(0, y - 0.04, 0), '#2e2a26', x, 0, z);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.26), lampOff);
    f.position.set(x, y + 0.24, z);
    scene.add(f);
    hangers.push(f);
  });
  scene.add(trees.mesh({}, 'gloomwood trees'));

  // --- Hazel's glove, in the roots at the back of the hollow -----------------------------------------
  const glove = gloveMesh();
  glove.position.set(GLOVE.x, ground(GLOVE.x, GLOVE.z) + 0.06, GLOVE.z);
  glove.rotation.set(0.12, 2.3, -0.08);
  scene.add(glove);

  // --- The games' archways ---------------------------------------------------------------------
  const entrances = FOREST_GAMES.map((game) => {
    const en = archway(game, solids, ground);
    scene.add(en.group);
    updates.push(en.update);
    return en;
  });

  // --- Coins ------------------------------------------------------------------------------------
  const coins = FOREST_COINS.map((cn) => {
    const mesh = flameCoin();
    mesh.position.set(cn.x, cn.y, cn.z);
    scene.add(mesh);
    return { ...cn, mesh };
  });
  const coinNear = (x, z, gap) => coins.some((cn) => Math.hypot(x - cn.x, z - cn.z) < gap);

  // --- Ferns, fallen logs and mossy stones about the hollow ------------------------------------------
  const plants = new Batch(), placed = [];
  const room = (x, z, r) => placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > r + pr);
  const busy = (x, z, gap) => nearPath(x, z) < gap || Math.hypot(x - STUMP.x, z - STUMP.z) < STUMP.r + 3 || FOREST_GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < 4 + gap) || coinNear(x, z, 1.4)
    || GIANTS.some((g) => Math.hypot(x - g.x, z - g.z) < g.r + 2.6) || Math.hypot(x - HUT.x, z - HUT.z) < 4 || Math.hypot(x - ARRIVE.x, z - ARRIVE.z) < 4 || Math.hypot(x - GLOVE.x, z - GLOVE.z) < 1.5;
  for (let k = 0, tries = 0; k < 6 && tries < 3000; tries++) {
    const a = rand() * Math.PI * 2, d = 6 + rand() * (R - 9), x = Math.cos(a) * d, z = Math.sin(a) * d, len = 4 + rand() * 3, yaw = rand() * Math.PI;
    if (busy(x, z, len / 2 + 1) || !room(x, z, len / 2 + 0.5)) continue;
    const y = ground(x, z);
    plants.as('bark').add(new THREE.CylinderGeometry(0.42, 0.5, len, 9).rotateZ(Math.PI / 2).rotateX(tilt(x, z, k) * 0.3).translate(0, 0.38, 0), BARK[k % 4], x, y, z, yaw);
    plants.as('moss').add(new THREE.BoxGeometry(len * 0.7, 0.1, 0.5).translate(0, 0.86, 0).rotateX(tilt(x, z, k + 1) * 0.3), '#4e6a3e', x, y, z, yaw + 0.01);
    solids.push({ kind: 'box', o: [x, z], yaw, min: [-len / 2, y - 1, -0.5], max: [len / 2, y + 0.85, 0.5] });
    placed.push([x, z, len / 2]);
    k++;
  }
  for (let k = 0, tries = 0; k < 60 && tries < 4000; tries++) {
    const a = rand() * Math.PI * 2, d = 3 + rand() * (R - 3), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (busy(x, z, 1.2) || !room(x, z, 0.7)) continue;
    // A fern: fronds arching out from the middle.
    plants.as('leaves');
    const y = ground(x, z), n = 6 + (k % 3), s = 0.7 + rand() * 0.5;
    for (let i = 0; i < n; i++) plants.add(new THREE.ConeGeometry(0.16 * s, 1.1 * s, 3).scale(1, 1, 0.25).translate(0, 0.55 * s, 0).rotateZ(-0.9 - rand() * 0.4).rotateX(tilt(x, z, i)), ['#3e6a3a', '#4a7a42', '#365e34'][i % 3], x, y, z, (i / n) * Math.PI * 2 + rand() * 0.3);
    placed.push([x, z, 0.6]);
    k++;
  }
  scene.add(plants.mesh({}, 'gloomwood plants'));

  // --- Fog drifting low between the trunks, and glowing motes ---------------------------------------
  const fog = motes(scene, 30, { color: ['rgba(220,232,224,0.7)', 'rgba(220,232,224,0)'], size: [6, 12], opacity: 0.2, drift: 3,
    place: (i) => { const a = i * 2.4, d = 6 + (i % 8) * 3.2; return [Math.cos(a) * d, BASE + 0.8 + (i % 3) * 0.6, Math.sin(a) * d]; } });
  const sparks = motes(scene, 26, { color: ['rgba(200,255,210,1)', 'rgba(200,255,210,0)'], size: [0.3, 0.6], opacity: 0.8, additive: true, drift: 2,
    place: (i) => { const a = i * 1.7, d = 3 + (i % 9) * 3; return [Math.cos(a) * d, BASE + 1 + (i % 4) * 0.7, Math.sin(a) * d]; } });
  updates.push((t) => { fog.update(t); sparks.update(t); });

  // Solids into the world's measurements.
  for (const s of solids) {
    if (s.kind === 'cyl') { s.x += FOREST_O.x; s.z += FOREST_O.z; }
    else if (s.o) { s.o = [s.o[0] + FOREST_O.x, s.o[1] + FOREST_O.z]; }
    else { s.min[0] += FOREST_O.x; s.max[0] += FOREST_O.x; s.min[2] += FOREST_O.z; s.max[2] += FOREST_O.z; }
  }

  return {
    root: scene,
    world: { solids, groundAt: groundHeight },
    coins,
    entrances,
    gates: {},
    glove,
    update(t, dt) {
      for (const u of updates) u(t, dt);
      for (const cn of coins) if (cn.mesh.visible) { cn.mesh.rotation.y = t * 2.4 + cn.x; cn.mesh.position.y = cn.y + Math.sin(t * 2 + cn.z) * 0.08; }
    },
    /** Day or night. Returns how the Gloomwood's air and light look, for main.js to blend in. */
    setTime(day) {
      capMesh.material.emissiveIntensity = day ? 0.35 : 0.9;
      return day
        ? { fog: '#76867a', density: 0.036, hemi: ['#d0dcd0', '#1e2a20', 1.15], sun: ['#e0e6d0', 0.95], exposure: 1.08 }
        : { fog: '#0e1412', density: 0.045, hemi: ['#4a5a7a', '#080a08', 0.62], sun: ['#a0b0d0', 0.35], exposure: 1.2 };
    },
    setProgress(save) {
      for (const en of entrances) en.set(save.embers[en.game.id] ?? {}, !!save.embers[en.game.id]?.finish);
      const all = FOREST_GAMES.every((g) => save.embers[g.id]?.finish) && !!save.stagFreed; // (and its boss freed)
      lit.visible = all;
      dark.visible = !all;
      glow.intensity = all ? 60 : 0;
      lampOff.emissiveIntensity = all ? 2.2 : 0;
      lampOff.color.set(all ? '#ffcf80' : '#2b2420');
    },
  };
}
