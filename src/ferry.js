// What the Ferry Race looks like: draws ferryWorld.js. A dark channel winding through the
// fen between muddy, reedy banks, dead trees leaning over the water, lanterns on posts to
// mark the way, and the ferryman's raft.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, emberMesh, spookyTree } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { channelAt, RAFT, CURRENT } from './ferryWorld.js';
import { toWorld } from './physics.js';

export const FERRY_FOG = '#18201d';
const BED = -1.6;

/** The height of the ground: the channel's bed, its muddy banks, and the fen beyond. */
export function ferryGround(river, x, z, noise = 0) {
  const m = channelAt(river, x, z).margin;
  if (m < -1) return BED;
  if (m < 1.5) return BED + ((m + 1) / 2.5) * 2.1;
  return 0.5 + Math.min(1.2, (m - 1.5) * 0.12) + noise;
}

export function buildFerry(river) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(FERRY_FOG, 0.035);
  scene.background = new THREE.Color(FERRY_FOG);
  const rand = seeded(91), b = new Batch();
  const hemi = new THREE.HemisphereLight('#a9b8a8', '#1d241c', 0.9);
  scene.add(hemi);
  const sun = sunLight(scene);
  const all = [...river.main, ...river.loops.flat()];

  // --- The ground -----------------------------------------------------------------------
  const xs = all.map((s) => s.x), zs = all.map((s) => s.z), pad = 45;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
  const step = 1.25, nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step);
  const geo = new THREE.PlaneGeometry(nx * step, nz * step, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = ferryGround(river, pos.getX(i), pos.getZ(i), (rand() - 0.5) * 0.25);
    pos.setY(i, y);
    c.set(y > 0.45 ? (rand() < 0.5 ? '#4f5a37' : '#57613c') : y > -0.3 ? '#4a4030' : '#2a2a22');
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  ground.receiveShadow = true;
  scene.add(ground);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), new THREE.MeshStandardMaterial({ color: '#1f2c27', roughness: 0.12, metalness: 0.35 }));
  scene.add(water);

  // --- Reeds along the banks, and dead trees leaning over ---------------------------------
  const reedGeo = new THREE.ConeGeometry(0.05, 1, 4).translate(0, 0.5, 0);
  const reeds = new THREE.InstancedMesh(reedGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), 3000);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let count = 0;
  for (let tries = 0; tries < 30000 && count < reeds.count; tries++) {
    const s = all[Math.floor(rand() * all.length)], side = rand() < 0.5 ? -1 : 1;
    const [x, z] = toWorld(s, side * (s.w / 2 + (rand() - 0.3) * 3), (rand() - 0.5));
    const m = channelAt(river, x, z).margin;
    if (m < -0.4 || m > 2.4) continue;
    const y = Math.max(ferryGround(river, x, z), -0.3), h = 0.9 + rand() * 1.1;
    m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set((rand() - 0.5) * 0.4, 0, (rand() - 0.5) * 0.4)), new THREE.Vector3(1, h, 1));
    reeds.setMatrixAt(count, m4);
    reeds.setColorAt(count, c.set(['#5b6a3a', '#6f7a44', '#4c5a34', '#7d7a4a'][count % 4]));
    count++;
  }
  reeds.count = count;
  scene.add(reeds);

  const dull = ['#3d4a34', '#46503a', '#353f30', '#4f553c'];
  for (let i = 0, made = 0; i < 2000 && made < 90; i++) {
    const s = all[Math.floor(rand() * all.length)], side = rand() < 0.5 ? -1 : 1;
    const [x, z] = toWorld(s, side * (s.w / 2 + 3 + rand() * 14), 0);
    const m = channelAt(river, x, z).margin;
    if (m < 3 || Math.hypot(x - river.secret.pillar.x, z - river.secret.pillar.z) < 4) continue;
    spookyTree(b, rand, x, ferryGround(river, x, z) - 0.2, z, 0.7 + rand() * 0.5, dull);
    made++;
  }

  // --- Lanterns on posts marking the way ------------------------------------------------------
  const flames = [];
  const haloMap = softDot('rgba(255,200,120,0.9)', 'rgba(255,140,60,0)');
  for (let d = 20, k = 0; d < river.length - 20; d += 32, k++) {
    const s = river.main[Math.round(d / 0.5)], side = k % 2 ? 1 : -1;
    const [x, z] = toWorld(s, side * (s.w / 2 + 1.2), 0), y = ferryGround(river, x, z);
    b.as('bark');
    b.add(new THREE.CylinderGeometry(0.1, 0.13, 3.4, 6), '#3b2e22', x, y + 1.5, z);
    b.add(new THREE.BoxGeometry(0.08, 0.08, 0.7), '#3b2e22', x, y + 3.1, z, s.yaw + (side > 0 ? 0 : Math.PI) + Math.PI / 2);
    const [lx, lz] = toWorld(s, side * (s.w / 2 + 0.6), 0);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.18), glow('#ffb347', 3));
    f.position.set(lx, y + 2.85, lz);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.scale.setScalar(1.6);
    halo.position.copy(f.position);
    scene.add(f, halo);
    flames.push({ f, halo, p: d });
  }

  // --- Snags -----------------------------------------------------------------------------------
  for (const sn of river.snags) {
    if (sn.kind === 'stump') {
      b.as('bark');
      b.add(new THREE.CylinderGeometry(sn.r * 0.8, sn.r * 1.1, 2.4, 8), '#3e3024', sn.x, BED + 1.15, sn.z, rand());
      b.add(new THREE.ConeGeometry(sn.r * 0.5, 0.6, 6).translate(0, 1.55, 0), '#4a3a2c', sn.x, BED, sn.z, rand());
      b.as('moss').add(new THREE.CylinderGeometry(sn.r * 0.82, sn.r * 0.85, 0.15, 8), '#4b6040', sn.x, 0.08, sn.z);
    } else if (sn.kind === 'rock') {
      b.as('stone').add(new THREE.DodecahedronGeometry(sn.r * 1.15, 0).scale(1, 1.25, 1), '#5f625c', sn.x, BED + 1.8, sn.z, rand() * 6);
    } else {
      b.as('bark').add(new THREE.CylinderGeometry(sn.r, sn.r * 1.1, sn.len, 8).rotateZ(Math.PI / 2), '#4a3a2c', sn.x, 0.1, sn.z, sn.yaw);
      for (const end of [-1, 1]) b.add(new THREE.ConeGeometry(0.08, 0.9, 4).rotateZ(-end * 1.1).translate(end * sn.len * 0.3, 0.4, 0), '#3e3024', sn.x, 0.1, sn.z, sn.yaw);
    }
  }
  // Rocks along the edges of the rapids, and white water there.
  b.as('stone');
  for (const s of river.main) {
    if (s.flow < CURRENT.rapids || rand() > 0.12) continue;
    const side = rand() < 0.5 ? -1 : 1, [x, z] = toWorld(s, side * (s.w / 2 + 0.2), 0);
    b.add(new THREE.DodecahedronGeometry(0.4 + rand() * 0.4, 0), '#6a6c64', x, -0.1, z, rand() * 6);
  }

  // --- The high coins hang from a dead branch over the water ---------------------------------------
  for (const cn of river.coins.filter((x) => x.high)) {
    const { s } = channelAt(river, cn.x, cn.z);
    b.as('bark').add(new THREE.CylinderGeometry(0.1, 0.16, s.w + 6, 6).rotateZ(Math.PI / 2 + 0.06), '#3b2e22', cn.x, 4.6, cn.z, s.yaw + (cn.id % 2 ? 0.15 : -0.15));
    b.as('plain').add(new THREE.CylinderGeometry(0.015, 0.015, 4.6 - cn.y - 0.3, 4), '#2a2622', cn.x, (4.6 + cn.y + 0.3) / 2, cn.z);
  }

  // --- The secret ember, on a rock pillar beside the channel ----------------------------------------
  const sp = river.secret;
  // (the pillar on the bank, and a stone lip from its top reaching out over the water to the ember)
  const pl = sp.pillar, reach = Math.hypot(sp.x - pl.x, sp.z - pl.z), ang = Math.atan2(sp.x - pl.x, sp.z - pl.z);
  b.as('stone').add(new THREE.CylinderGeometry(0.8, 1.2, sp.y - 0.4 - BED, 7), '#5d5f58', pl.x, (sp.y - 0.4 + BED) / 2, pl.z, 0.4);
  b.add(new THREE.BoxGeometry(1.1, 0.4, reach + 0.6).translate(0, 0, (reach + 0.6) / 2 - 0.3), '#66685f', pl.x, sp.y - 0.67, pl.z, ang);
  const secret = emberMesh('#ff5a3a');
  secret.position.set(sp.x, sp.y, sp.z);
  scene.add(secret);

  // --- The start: the ferryman's jetty. The finish: the landing, and its lantern ------------------
  const st = river.start;
  b.as('planks');
  { const [x, z] = toWorld(st, 0, 7.5); b.add(new THREE.BoxGeometry(3, 0.2, 6), '#6c5038', x, 0.45, z, st.yaw); }
  b.as('bark');
  for (const [a, l] of [[-1.3, 5], [1.3, 5], [-1.3, 9.6], [1.3, 9.6]]) { const [x, z] = toWorld(st, a, l); b.add(new THREE.CylinderGeometry(0.13, 0.15, 2.4, 6), '#33281e', x, -0.6, z); }
  const fin = river.finish;
  b.as('planks');
  { const [x, z] = toWorld(fin, 0, -9.5); b.add(new THREE.BoxGeometry(10, 0.3, 5), '#6c5038', x, 0.6, z, fin.yaw); }
  const [lx, lz] = toWorld(fin, 0, -10.5);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.position.set(lx, 0.75, lz); scene.add(l); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(lx, 7, lz);
  scene.add(finishLight);

  scene.add(b.mesh({}, 'ferry race'));

  // --- The raft --------------------------------------------------------------------------------------
  const raft = new THREE.Group();
  const rb = new Batch().as('bark');
  for (let i = -2; i <= 2; i++) rb.add(new THREE.CylinderGeometry(0.24, 0.24, 2.7, 8).rotateX(Math.PI / 2), i % 2 ? '#4a3a2c' : '#54412f', i * 0.5, 0.05, 0);
  rb.as('planks');
  for (const z of [-0.9, 0.9]) rb.add(new THREE.BoxGeometry(2.7, 0.08, 0.3), '#7a5f42', 0, RAFT.deck - 0.04, z);
  rb.as('plain');
  rb.add(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 5), '#2f2c2a', 1.05, RAFT.deck + 0.6, 1.05);
  raft.add(rb.mesh({}, 'raft'));
  const raftLamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), glow('#ffb347', 3));
  raftLamp.position.set(1.05, RAFT.deck + 1.35, 1.05);
  const raftLight = new THREE.PointLight('#ffa860', 6, 10, 1.4);
  raftLight.position.copy(raftLamp.position);
  raft.add(raftLamp, raftLight);
  // The pole, held at her hands and pushed down into the water.
  const pole = new THREE.Group();
  pole.position.set(0.35, RAFT.deck + 1.0, 0);
  pole.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.2, 5).translate(0, -1.4, 0), mat('#8a6a44')));
  raft.add(pole);
  scene.add(raft);

  // --- Streaks of foam drifting downstream: they show which way the water flows ----------------------
    const foamMat = new THREE.MeshBasicMaterial({ map: softDot('rgba(225,240,232,0.9)', 'rgba(225,240,232,0)'), transparent: true, opacity: 0.16, depthWrite: false });
  const foamGeo = new THREE.PlaneGeometry(0.45, 1.6).rotateX(-Math.PI / 2);
  const foam = [];
  for (let i = 0; i < 300; i++) {
    const line = i < 240 ? river.main : river.loops[i % river.loops.length];
    const m = new THREE.Mesh(foamGeo, foamMat);
    scene.add(m);
    foam.push({ m, line, at: rand() * line.length, across: (rand() - 0.5) * 0.8 });
  }

  // --- Coins ------------------------------------------------------------------------------------------
  const coins = river.coins.map((cn) => {
    const m = flameCoin();
    m.position.set(cn.x, cn.y, cn.z);
    scene.add(m);
    return m;
  });

  return {
    scene,
    sun,
    coins,
    raft,
    update(t, dt, sim, push = 0) {
      raft.position.set(sim.x, Math.sin(t * 1.6) * 0.04, sim.z);
      raft.rotation.set(Math.sin(t * 1.3) * 0.02, sim.yaw, Math.sin(t * 1.1) * 0.025);
      // Poling: the pole swings back as she pushes, then comes forwards again.
      const k = push > 0.1 ? Math.sin(t * 4) : 0;
      pole.rotation.x += ((push > 0.1 ? -0.35 + k * 0.3 : -0.2) - pole.rotation.x) * (1 - Math.exp(-dt * 6));
      pole.position.y = RAFT.deck + 1.0 + sim.hop;
      coins.forEach((m, i) => { if (m.visible) m.rotation.y = t * 2.4 + i; });
      for (const f of foam) {
        const s = f.line[Math.floor(f.at)];
        f.at += (s.flow * dt * (0.9 + f.across)) / 0.5;
        if (f.at >= f.line.length - 1) f.at = 0;
        const [x, z] = toWorld(s, f.across * s.w, 0);
        f.m.position.set(x, 0.02, z);
        f.m.rotation.y = s.yaw + f.across;
        f.m.scale.set(1, 1, s.flow > CURRENT.calm ? 2.2 : 1);
      }
      for (const fl of flames) { const v = 0.85 + Math.sin(t * 9 + fl.p) * 0.1; fl.halo.material.opacity = v; }
      if (secret.visible) { secret.userData.spin(t); secret.position.y = sp.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
    },
    setCleared(cl) { this.cleared = cl; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: '#8f9b92', density: 0.026, hemi: ['#d6e0d2', '#3a4234', 1.3], sun: ['#f2efe0', 1.5], water: '#2f4038', exposure: 1.0 }
        : { fog: FERRY_FOG, density: 0.035, hemi: ['#55687a', '#141a16', 0.7], sun: ['#9fb2e2', 0.45], water: '#141d1a', exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.6 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      water.material.color.set(p.water);
      raftLight.intensity = day ? 0 : 6;
      return p.exposure;
    },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
    },
  };
}
