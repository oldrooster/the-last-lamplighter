// What the Lantern Fen looks like: draws fenWorld.js. A drowned marsh of islands and
// boardwalks in thick fog, a ruined village, dark lantern posts standing in the water.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, spookyTree } from './build.js';
import { toWorld } from './physics.js';
import { archway, greatLantern, dykeNear } from './meadow.js';
import { setSurface, textured } from './surfaces.js';
import { cottage, ferryHut, boathouse, bellTower } from './fenBuildings.js';
import { jungleGround, WATER_FLOOR as JUNGLE_FLOOR } from './jungleWorld.js';
import {
  ISLANDS, HUMMOCKS, FEN_GAMES, PLACES, POSTS, FEN_COINS, BOTTOM, DECK, WALK_W, STONE,
  walks, tideStones, groundAt, fenSolids, waterAt, stonesUp, FEN_GATE, FEN_O, SEAM_LOCAL, fenGroundWorld,
} from './fenWorld.js';

export const FEN_FOG = '#18201d';

/**
 * The Fen is drawn in a group of its own, placed north of the Meadow (at FEN_O), and added to
 * the Meadow's scene: one world. Inside the group everything is measured from the Fen's middle,
 * as in fenWorld.js. Its light and fog come from the Meadow's (main.js blends them).
 */
export function buildFen() {
  const scene = new THREE.Group();
  scene.position.set(FEN_O.x, 0, FEN_O.z);
  const rand = seeded(71), b = new Batch(), updates = [];
  const solids = fenSolids();

  // --- Ground and water ------------------------------------------------------------
  // Painted like the Meadow's (the same grass and earth textures), but damper: olive grass, then mud at the shores.
  const size = 150, n = 150, geo = setSurface(new THREE.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2), 'turf');
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), surf = geo.attributes.surfA, c = new THREE.Color();
  const grassA = new THREE.Color('#3d5a31'), grassB = new THREE.Color('#5a6d3c'), sedge = new THREE.Color('#66683f'),
    mud = new THREE.Color('#4f4636'), silt = new THREE.Color('#2e2d25');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = groundAt(x, z) + (rand() - 0.5) * 0.06;
    // South of the wall is the Meadow's ground: the Fen's sinks away under it.
    pos.setY(i, y - Math.max(0, z - SEAM_LOCAL) * 0.6);
    c.copy(grassA).lerp(grassB, (Math.sin(x * 0.4) * Math.cos(z * 0.33) + 1) / 2 * 0.8 + rand() * 0.2);
    c.lerp(sedge, Math.max(0, Math.sin(x * 0.13 + 1) * Math.sin(z * 0.1)) * 0.6);
    const wet = 1 - Math.min(1, Math.max(0, (y - 0.05) / 0.35)); // 0 up on the grass, 1 at the water's edge and below
    c.lerp(mud, wet);
    if (y < -0.6) c.lerp(silt, Math.min(1, (-0.6 - y) / 0.8));
    surf.setXYZW(i, 0, 0, 0.45 + wet * 0.55, 0.45 * (1 - wet));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const groundMesh = new THREE.Mesh(geo, textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);
  // (The water reaches south to the Meadow's wall, either side of the causeway, and no further.)
  const reach = -FEN_O.z - 34.6;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(size, size / 2 + reach).rotateX(-Math.PI / 2).translate(0, 0, (reach - size / 2) / 2), new THREE.MeshStandardMaterial({ color: '#1f2c27', roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.92 }));
  scene.add(water);

  // --- Boardwalks on stilts -----------------------------------------------------------
  for (const w of walks) {
    const f = { x: w.a[0], z: w.a[1], yaw: w.yaw }, put = (g, col, lx, y, lz) => { const [x, z] = toWorld(f, lx, lz); b.add(g, col, x, y, z, w.yaw); };
    b.as('planks');
    put(new THREE.BoxGeometry(WALK_W, 0.2, w.len), '#7a5f42', 0, DECK - 0.1, -w.len / 2);
    b.as('bark');
    for (const side of [-1, 1]) put(new THREE.BoxGeometry(0.22, 0.3, w.len - 0.04), '#3b2e22', side * (WALK_W / 2 - 0.25), DECK - 0.36, -w.len / 2);
    for (let z = 0.6; z < w.len - 0.3; z += 2.6) {
      for (const side of [-1, 1]) put(new THREE.CylinderGeometry(0.12, 0.14, DECK - BOTTOM, 6), '#33281e', side * (WALK_W / 2 + 0.02), (DECK + BOTTOM) / 2 - 0.2, -z);
    }
  }
  b.as('plain');

  // --- The stepping stones, and a striped post that shows the tide ---------------------
  b.as('stone');
  for (const s of tideStones) b.add(new THREE.CylinderGeometry(STONE.size * 0.55, STONE.size * 0.7, STONE.top - BOTTOM, 7), '#6a6e66', s.x, (STONE.top + BOTTOM) / 2, s.z, rand() * 6);
  b.as('moss');
  for (const s of tideStones) b.add(new THREE.CylinderGeometry(STONE.size * 0.42, STONE.size * 0.5, 0.06, 7), '#4b6040', s.x, STONE.top + 0.01, s.z, rand() * 6);
  b.as('plain');
  for (let k = 0; k < 8; k++) b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 6), k % 2 ? '#e8e2d0' : '#b0372a', 6.9, -1.0 + k * 0.25 + 0.125, 8.4);
  b.add(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 6), '#3b2e22', 6.9, -1.6, 8.4);

  // --- The village: ruined cottages, half sunk, round the Fen's dark great lantern ----
  let k = 0;
  for (const [x, z, a] of [[-6, 8, 0.3], [6.5, -5.5, -0.4], [-6.5, -6, 0.9]]) {
    const y = groundAt(x, z) - 0.5, lean = (rand() - 0.5) * 0.12;
    const g = cottage(k++);
    g.position.set(x, y, z);
    g.rotation.set(lean, -a, -lean * 0.7);
    scene.add(g);
  }
  // (and its lit twin, shown once the swamp's three games are done, with its warm glow)
  const great = greatLantern(false), greatLit = greatLantern(true);
  for (const g of [great, greatLit]) { g.position.set(ISLANDS.village.x, groundAt(ISLANDS.village.x, ISLANDS.village.z), ISLANDS.village.z); scene.add(g); }
  greatLit.visible = false;
  const greatGlow = new THREE.PointLight('#ffb062', 0, 34, 1.3);
  greatGlow.position.set(great.position.x, great.position.y + 6.4, great.position.z);
  scene.add(greatGlow);
  // (fog gathered round the great lantern, once the swamp's games are won, until the eel is freed)
  const gather = Array.from({ length: 16 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(196,210,200,0.7)', 'rgba(196,210,200,0)'), depthWrite: false, transparent: true }));
    s.userData = { a: (i / 16) * Math.PI * 2, r: 1.6 + (i % 4) * 0.6, y: 0.6 + (i % 5) * 1.1 };
    s.scale.setScalar(2.4 + (i % 3));
    s.visible = false;
    scene.add(s);
    return s;
  });
  updates.push((t, dt) => {
    for (const s of gather) {
      if (!s.visible) continue;
      s.userData.a += dt * (0.5 + s.userData.r * 0.1);
      s.position.set(great.position.x + Math.cos(s.userData.a) * s.userData.r, great.position.y + s.userData.y + Math.sin(t + s.userData.a) * 0.3, great.position.z + Math.sin(s.userData.a) * s.userData.r);
    }
  });

  // --- The bell tower, leaning, its bell still hanging in the top ---------------------
  const tower = new THREE.Group();
  tower.position.set(PLACES.towerTop.x, groundAt(PLACES.towerTop.x, PLACES.towerTop.z) - 1, PLACES.towerTop.z);
  tower.rotation.z = 0.05;
  tower.add(bellTower());
  tower.rotation.y = Math.PI / 2; // its door faces the village
  scene.add(tower);

  // --- The ferryman's hut (Hazel's note is inside) ----------------------------------
  const hut = new THREE.Group(), hy = groundAt(PLACES.hut.x, PLACES.hut.z);
  hut.position.set(PLACES.hut.x, hy, PLACES.hut.z);
  hut.rotation.y = 0.7;
  hut.add(ferryHut());
  scene.add(hut);
  hut.rotation.y = Math.atan2(PLACES.hut.door.x - PLACES.hut.x, PLACES.hut.door.z - PLACES.hut.z); // door towards the stones
  const candle = new THREE.PointLight('#ffb062', 6, 8, 1.6);
  candle.position.set(PLACES.hut.door.x, hy + 1.6, PLACES.hut.door.z);
  scene.add(candle);

  // --- Hazel's boathouse: locked, until the swamp's three games are done ------------------
  const bh = new THREE.Group();
  bh.position.set(PLACES.boathouse.x, groundAt(PLACES.boathouse.x, PLACES.boathouse.z) - 0.3, PLACES.boathouse.z);
  bh.rotation.y = Math.atan2(PLACES.boathouse.door.x - PLACES.boathouse.x, PLACES.boathouse.door.z - PLACES.boathouse.z);
  const bhouse = boathouse(), doors = { k: 0, to: 0 };
  bh.add(bhouse);
  updates.push((t, dt) => {
    if (doors.k !== doors.to) { doors.k = Math.min(doors.to, doors.k + dt * 0.45); bhouse.userData.open(doors.k * doors.k * (3 - 2 * doors.k)); }
    bhouse.userData.update(t);
  });
  scene.add(bh);

  // --- The dock: a jetty out into the water, and a raft tied up ------------------
  const dock = ISLANDS.dock;
  b.as('planks').add(new THREE.BoxGeometry(6, 0.2, 1.8).translate(3, 0, 0), '#6e553b', dock.x + 4.5, 0.55, dock.z);
  b.as('bark');
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 6), '#33281e', dock.x + 5 + k * 1.8, -1.2, dock.z + s * 1.0);
  b.as('planks');
  for (let k = 0; k < 5; k++) b.add(new THREE.BoxGeometry(0.42, 0.16, 2.6), k % 2 ? '#7a5a3a' : '#6b4b30', dock.x + 9.3 + k * 0.45, -0.25, dock.z + 2.2);

  // --- The wisps' island: standing stones, and the fallen causeway north -----------
  b.as('stone');
  for (const s of solids) {
    if (s.kind === 'cyl' && s.r === 0.55) b.add(new THREE.BoxGeometry(0.9, 3 + rand() * 1.2, 0.7).translate(0, 1.2, 0).rotateZ((rand() - 0.5) * 0.15), '#6d6e68', s.x, groundAt(s.x, s.z) - 0.5, s.z, rand() * 3);
    if (s.look === 'causeway') b.add(new THREE.BoxGeometry(2.8, s.max[1] - BOTTOM, 1.8 - 0.02 * s.min[2]).translate(0, (s.max[1] + BOTTOM) / 2, 0), '#77746c', 0, 0, (s.min[2] + s.max[2]) / 2, (rand() - 0.5) * 0.1);
  }
  for (const [z, y, a] of [[-45, -0.9, 0.3], [-47.5, -1.3, -0.2]]) b.add(new THREE.BoxGeometry(2.6, 1.4, 1.7).rotateZ(a), '#68655e', 0.4, y, z); // sunk

  // --- The way back: a broken wall in the south, with its gate standing open --------
  b.as('blocks');
  for (let x = -14; x <= 14; x += 2) {
    if (Math.abs(x) < 2.5) continue;
    const h = 1.6 + ((x * 7) % 3) * 0.3;
    b.add(new THREE.BoxGeometry(2.04, h + 1, x % 4 ? 1 : 1.06).translate(0, (h - 1) / 2, 0), x % 4 ? '#6a6c66' : '#62645e', FEN_GATE.x + x, groundAt(x, FEN_GATE.z + 1.5) - (x % 4 ? 0.2 : 0.27), FEN_GATE.z + 1.5); // (bottoms on different steps too)
  }
  for (const side of [-1, 1]) b.add(new THREE.BoxGeometry(1, 3.6, 1.3).translate(0, 1.8, 0), '#747670', side * 2.2, groundAt(side * 2.2, FEN_GATE.z + 1.5) - 0.2, FEN_GATE.z + 1.5);

  // --- Dead trees in the water, and on the hummocks --------------------------------
  // (none on the jungle's land, or its shores: out there, jungle.js has its own)
  const jungly = (x, z) => x + FEN_O.x < -30 && jungleGround(x + FEN_O.x, z + FEN_O.z) > JUNGLE_FLOOR + 0.3;
  const crowns = ['#3a4232', '#343c2e', '#41483a'];
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2, r = 30 + rand() * 32, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Object.values(ISLANDS).some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 4) || Math.abs(x) < 5 || nearWalk(x, z, 4) || z > SEAM_LOCAL || jungly(x, z)) continue;
    spookyTree(b, rand, x, groundAt(x, z) - 0.3, z, 0.9 + rand() * 0.7, crowns);
  }
  for (const [x, z] of HUMMOCKS) spookyTree(b, rand, x, groundAt(x, z) - 0.3, z, 0.8 + rand() * 0.4, crowns);
  scene.add(b.mesh({}, 'fen'));

  // --- Reeds along every shore, and a thick wall of them round the edge -------------
  const reedGeo = new THREE.ConeGeometry(0.05, 1, 4).translate(0, 0.5, 0);
  const reeds = new THREE.InstancedMesh(reedGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), 3200);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let count = 0;
  for (let tries = 0; tries < 40000 && count < reeds.count; tries++) {
    const x = (rand() - 0.5) * 120, z = (rand() - 0.5) * 120, y = groundAt(x, z), r = Math.hypot(x, z);
    // (And out in the water beyond the Fen's wall, either side of the raised paths.)
    const strip = z > SEAM_LOCAL + 1.2 && z < reach - 1.2 && dykeNear(x + FEN_O.x, z + FEN_O.z).d > 3 && rand() < 0.5;
    const shore = (y > -1.4 && y < 0.35) || strip, edge = r > 45 && r < 58 && z < SEAM_LOCAL;
    if (!(shore || edge) || jungly(x, z) || nearWalk(x, z, 1.6) || tideStones.some((s) => Math.hypot(x - s.x, z - s.z) < 1.4) || POSTS.some((p) => Math.hypot(x - p.x, z - p.z) < 0.6)) continue;
    if (FEN_COINS.some((cn) => Math.hypot(x - cn.x, z - cn.z) < 0.8) || (Math.abs(x) < 3 && z > 38) || z > reach - 1 || (z > SEAM_LOCAL - 1 && !strip && Math.abs(x) < 16)) continue;
    const h = edge ? 2.2 + rand() * 1.8 : 1.1 + rand() * 1.2;
    e.set((rand() - 0.5) * 0.3, 0, (rand() - 0.5) * 0.3);
    m4.compose(new THREE.Vector3(x, Math.max(y, -1.2) - 0.1, z), q.setFromEuler(e), new THREE.Vector3(1 + rand(), h, 1 + rand()));
    reeds.setMatrixAt(count, m4);
    reeds.setColorAt(count, c.set(['#5b6a3a', '#6f7a44', '#4c5a34', '#7d7a4a'][count % 4]));
    count++;
  }
  reeds.count = count;
  scene.add(reeds);

  // --- Lantern posts: dark until Flicker (or Wren) lights them ------------------------
  const haloMap = softDot('rgba(255,200,120,0.9)', 'rgba(255,140,50,0)');
  const posts = POSTS.map((p) => {
    const g = new THREE.Group(), base = Math.max(groundAt(p.x, p.z), BOTTOM);
    g.position.set(p.x, 0, p.z);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.4 - base, 6).translate(0, (5.4 + base) / 2, 0), mat('#2e261f')));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.7).translate(0, 5.1, 0.3), mat('#2e261f')));
    const fire = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.36).translate(0, 4.75, 0.62), new THREE.MeshStandardMaterial({ color: '#1c1a16', emissive: '#ffa040', emissiveIntensity: 0 }));
    g.add(fire);
    g.add(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 4).rotateY(Math.PI / 4).translate(0, 5.12, 0.62), mat('#26242a', { metalness: 0.5 })));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(2.4);
    halo.position.set(0, 4.75, 0.62);
    halo.visible = false;
    g.add(halo);
    g.rotation.y = rand() * Math.PI * 2;
    scene.add(g);
    return { g, fire, halo, lit: false, top: new THREE.Vector3(p.x, 4.75, p.z) };
  });

  // --- The games' archways ----------------------------------------------------------------
  const entrances = FEN_GAMES.map((game) => {
    const en = archway(game, solids, groundAt);
    scene.add(en.group);
    updates.push(en.update);
    return en;
  });

  // --- Coins --------------------------------------------------------------------------
  const coins = FEN_COINS.map((cn) => {
    const mesh = flameCoin();
    mesh.position.set(cn.x, cn.y, cn.z);
    scene.add(mesh);
    return { ...cn, mesh };
  });

  // --- Will-o'-wisps drifting over the water, and fireflies ---------------------------
  const wispMat = new THREE.SpriteMaterial({ map: softDot('rgba(170,255,220,1)', 'rgba(80,200,170,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  const wisps = [];
  for (let i = 0; i < 30; i++) {
    const s = new THREE.Sprite(wispMat);
    s.scale.setScalar(0.35 + rand() * 0.3);
    scene.add(s);
    const near = i < 8, a = rand() * Math.PI * 2, r = near ? rand() * 5 : 12 + rand() * 30;
    wisps.push({ s, x: (near ? ISLANDS.wisp.x : 0) + Math.cos(a) * r, z: (near ? ISLANDS.wisp.z : 0) + Math.sin(a) * r, p: rand() * 10 });
  }

  // Wren walks about in the world, so the solids move out to where the Fen is.
  const move = ([x, z]) => [x + FEN_O.x, z + FEN_O.z];
  for (const s of solids) {
    if (s.kind === 'cyl') [s.x, s.z] = move([s.x, s.z]);
    else if (s.o) s.o = move(s.o);
    else { [s.min[0], s.min[2]] = move([s.min[0], s.min[2]]); [s.max[0], s.max[2]] = move([s.max[0], s.max[2]]); }
  }
  const world = { solids, groundAt: fenGroundWorld };

  let tide = waterAt(0);
  return {
    /** The Fen's group: everything in it, placed north of the Meadow. */
    root: scene,
    world,
    coins,
    entrances,
    /** The water's height now. */
    get water() { return tide; },
    update(t, dt) {
      for (const u of updates) u(t, dt);
      tide = waterAt(t);
      water.position.y = tide;
      const up = stonesUp(tide);
      for (const s of solids) if (s.look === 'tide') s.off = !up;
      for (const cn of coins) if (cn.mesh.visible) { cn.mesh.rotation.y = t * 2.4 + cn.x; cn.mesh.position.y = cn.y + Math.sin(t * 2 + cn.z) * 0.08; }
      for (const w of wisps) w.s.position.set(w.x + Math.sin(t * 0.4 + w.p) * 2, 0.9 + Math.sin(t * 0.9 + w.p) * 0.5 + (w.x === 0 ? 0 : 0.4), w.z + Math.cos(t * 0.3 + w.p) * 2);
      for (const p of posts) if (p.lit) { p.fire.material.emissiveIntensity = 3.2 + Math.sin(t * 11 + p.top.x) * 0.4; p.halo.material.opacity = 0.85 + Math.sin(t * 7 + p.top.z) * 0.1; }
    },
    posts: posts.map((p) => p.top),
    /** Light a lantern post. */
    lightPost(i) { const p = posts[i]; p.lit = true; p.halo.visible = true; p.fire.material.emissiveIntensity = 3.2; },
    isLit: (i) => posts[i].lit,
    /** The swamp's three games are done: every lantern post and the great lantern blaze into light. */
    lightAll(greatToo = true) {
      posts.forEach((p, i) => { if (!p.lit) this.lightPost(i); });
      this.setGreat(greatToo);
    },
    /** The great lantern: lit (the eel is free), or dark with the fog gathered round it. */
    setGreat(on) {
      great.visible = !on;
      greatLit.visible = on;
      greatGlow.intensity = on ? 60 : 0;
      for (const s of gather) s.visible = !on;
    },
    /** Opens Hazel's boathouse: the chains fall and the doors swing wide (at once, if `now`). `waiting`: the Boots are still inside. */
    openBoathouse(now, waiting) {
      doors.to = 1;
      if (now) { doors.k = 1; bhouse.userData.open(1); }
      bhouse.userData.showBoots(waiting);
    },
    /** She has taken the Boots. */
    /** She takes the Boots. Returns their model, for the flight onto her feet. */
    takeBoots() { return bhouse.userData.takeOff(); },
    /** Day or night. Returns how the Fen's air and light look, for main.js to blend into the Meadow's. */
    setTime(day) {
      const p = day
        ? { fog: '#8f9b92', density: 0.032, hemi: ['#d6e0d2', '#3a4234', 1.3], sun: ['#f2efe0', 1.5], water: '#2f4038', exposure: 1.0 }
        : { fog: FEN_FOG, density: 0.04, hemi: ['#55687a', '#141a16', 0.7], sun: ['#9fb2e2', 0.45], water: '#141d1a', exposure: 1.15 };
      water.material.color.set(p.water);
      return p;
    },
    /** The games' signs and lanterns show the embers earned. */
    setProgress(save) { for (const en of entrances) en.set(save.embers[en.game.id] ?? {}, !!save.embers[en.game.id]?.finish); },
  };
}

/** Is (x, z) within `gap` of any boardwalk? */
function nearWalk(x, z, gap) {
  return walks.some((w) => {
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], t = Math.max(0, Math.min(1, ((x - w.a[0]) * dx + (z - w.a[1]) * dz) / (w.len * w.len)));
    return Math.hypot(x - w.a[0] - dx * t, z - w.a[1] - dz * t) < gap + WALK_W / 2;
  });
}
