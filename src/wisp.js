// What the Wisp Chase looks like: draws wispWorld.js. A misty marsh at dusk: grassy islands and
// tussocks in black water, fallen trunks, stepping stones, moss mats, pale stones that rise and fall,
// drowned trees, reeds everywhere, and a will-o'-wisp leaving a trail of sparks.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, emberMesh, spookyTree } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { setSurface, textured } from './surfaces.js';
import {
  ISLANDS, TUSSOCKS, LOGS, LOG, STONES, STONE, MATS, MAT, BOBBERS, BOB, STANDING, PILLAR, LANTERN, SECRET,
  COINS, BOTTOM, groundAt, LEGS,
} from './wispWorld.js';

export const WISP_FOG = '#141c1b';

/** How far (x, z) is from the way through (the islands and everything between them). */
const ROUTE = [{ x: 0, z: 6 }, ...LEGS.flat()];
function fromRoute(x, z) {
  let best = Infinity;
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const a = ROUTE[i], b = ROUTE[i + 1], dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
}

export function buildWisp() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(WISP_FOG, 0.035);
  scene.background = new THREE.Color(WISP_FOG);
  const rand = seeded(97), b = new Batch();
  const hemi = new THREE.HemisphereLight('#c3d1c8', '#20281f', 1.1);
  scene.add(hemi);
  const sun = sunLight(scene);

  // --- The ground (under the water too), painted like the Meadow's and the Fen's -----------------
  const W = 130, L = 180, geo = setSurface(new THREE.PlaneGeometry(W, L, 200, 280).rotateX(-Math.PI / 2).translate(0, 0, -62), 'turf');
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), surf = geo.attributes.surfA, c = new THREE.Color();
  const grassA = new THREE.Color('#3d5a31'), grassB = new THREE.Color('#5a6d3c'), sedge = new THREE.Color('#66683f'), mud = new THREE.Color('#4f4636'), silt = new THREE.Color('#25261f');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = groundAt(x, z) + (rand() - 0.5) * 0.05;
    pos.setY(i, y);
    c.copy(grassA).lerp(grassB, (Math.sin(x * 0.4) * Math.cos(z * 0.33) + 1) / 2 * 0.8 + rand() * 0.2);
    c.lerp(sedge, Math.max(0, Math.sin(x * 0.13 + 1) * Math.sin(z * 0.1)) * 0.6);
    const wet = 1 - Math.min(1, Math.max(0, (y - 0.12) / 0.2));
    c.lerp(mud, wet);
    if (y < -0.6) c.lerp(silt, Math.min(1, (-0.6 - y) / 0.8));
    surf.setXYZW(i, 0, 0, 0.45 + wet * 0.55, 0.45 * (1 - wet));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  ground.receiveShadow = true;
  scene.add(ground);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2).translate(0, 0, -62), new THREE.MeshStandardMaterial({ color: '#1d2a26', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.93 }));
  scene.add(water);

  // --- Fallen trunks ---------------------------------------------------------------------------------
  const R = LOG.w / 2;
  for (const l of LOGS) {
    const mx = (l.a[0] + l.b[0]) / 2, mz = (l.a[1] + l.b[1]) / 2;
    b.as('bark').add(new THREE.CylinderGeometry(R, R * 1.08, l.len + 1.2, 9).rotateX(Math.PI / 2), '#4d3b2b', mx, LOG.top - R, mz, l.yaw);
    b.add(new THREE.CylinderGeometry(R * 1.15, R * 1.3, 0.5, 9).rotateX(Math.PI / 2).translate(0, 0, (l.len + 1.2) / 2 + 0.2), '#3f3024', mx, LOG.top - R - 0.05, mz, l.yaw); // the root end
    b.as('moss').add(new THREE.BoxGeometry(0.5, 0.05, l.len * 0.5).translate(0.06, 0, 0), '#4f6b3e', mx, LOG.top + 0.005, mz, l.yaw);
    for (const k of [-0.3, 0.25]) b.as('bark').add(new THREE.CylinderGeometry(0.06, 0.1, 1.1, 5).rotateZ(1.1).translate(0.55, 0.2, k * l.len), '#4d3b2b', mx, LOG.top - R, mz, l.yaw);
  }

  // --- Stepping stones, standing stones, the tall stone with the secret ember -------------------------
  for (const s of STONES) {
    b.as('stone').add(new THREE.CylinderGeometry(STONE.r * 0.92, STONE.r * 1.15, STONE.top - BOTTOM, 8), '#6a6d66', s.x, (STONE.top + BOTTOM) / 2, s.z, rand() * 6);
    b.as('moss').add(new THREE.CylinderGeometry(STONE.r * 0.6, STONE.r * 0.75, 0.05, 8), '#4b6040', s.x + 0.08, STONE.top + 0.02, s.z, rand() * 6);
  }
  for (const [x, z] of STANDING) {
    const h = 2.8 + rand() * 0.7, lean = (rand() - 0.5) * 0.14;
    b.as('stone').add(new THREE.BoxGeometry(1.0, h + 3, 0.6).translate(0, (h - 3) / 2, 0).rotateZ(lean), '#6c6f69', x, 0, z, Math.atan2(x, z) + (rand() - 0.5) * 0.3);
  }
  b.as('stone').add(new THREE.CylinderGeometry(PILLAR.r * 0.85, PILLAR.r * 1.1, PILLAR.top - BOTTOM, 9), '#727570', PILLAR.x, (PILLAR.top + BOTTOM) / 2, PILLAR.z);
  b.as('moss').add(new THREE.CylinderGeometry(PILLAR.r * 0.7, PILLAR.r * 0.8, 0.06, 9), '#4b6040', PILLAR.x, PILLAR.top + 0.02, PILLAR.z, 0.3);

  // --- Trees: twisted ones on the islands, drowned ones standing in the water ------------------------
  ISLANDS.forEach((isl, i) => {
    const out = LEGS[i + 1]?.[0] ?? { x: isl.x, z: isl.z - 5 }, back = LEGS[i]?.at?.(-2) ?? { x: isl.x, z: isl.z + 5 };
    // Off to the side, away from the ways in and out.
    const ax = out.x - back.x, az = out.z - back.z, n = Math.hypot(ax, az) || 1, side = i % 2 ? 1 : -1;
    // (Right out at the island's edge, off to one side, so it's never in the way of the camera.)
    const x = isl.x + (-az / n) * side * (isl.r - 0.3), z = isl.z + (ax / n) * side * (isl.r - 0.3);
    if (i > 0 && i < ISLANDS.length - 1) spookyTree(b, rand, x, groundAt(x, z) - 0.15, z, 0.7 + rand() * 0.2);
  });
  for (let n = 0, tries = 0; n < 34 && tries < 600; tries++) {
    const x = (rand() - 0.5) * 110, z = 15 - rand() * 160;
    if (fromRoute(x, z) < 7 || groundAt(x, z) > -1) continue;
    const h = 3 + rand() * 5, lean = (rand() - 0.5) * 0.3;
    b.as('bark').add(new THREE.CylinderGeometry(0.12, 0.32, h - BOTTOM, 6).translate(0, (h + BOTTOM) / 2, 0).rotateZ(lean), ['#3b2f25', '#43362a', '#33291f'][n % 3], x, 0, z, rand() * 6);
    for (let k = 0; k < 2; k++) b.add(new THREE.CylinderGeometry(0.03, 0.08, 1.6, 4).rotateZ(0.9 + rand() * 0.6).translate(0.5, h * (0.6 + k * 0.2), 0), '#3b2f25', x, 0, z, rand() * 6);
    n++;
  }
  scene.add(b.mesh({}, 'wisp'));

  // --- Reeds round every shore, and in clumps out in the water -------------------------------------------
  const reeds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 1, 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), 4200);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let count = 0;
  const pieces = [...STONES.map((s) => [s.x, s.z, STONE.r]), ...MATS.map((m) => [m.x, m.z, MAT.r]), ...BOBBERS.map((p) => [p.x, p.z, BOB.r]), [PILLAR.x, PILLAR.z, PILLAR.r]];
  for (let tries = 0; tries < 60000 && count < reeds.count; tries++) {
    const x = (rand() - 0.5) * 120, z = 18 - rand() * 165, y = groundAt(x, z), d = fromRoute(x, z);
    const shore = y > -0.9 && y < 0.2, clump = y < -0.9 && d > 5 && Math.sin(x * 0.35) * Math.cos(z * 0.29) > 0.55;
    if (!(shore || clump) || d < 1.6 || pieces.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + 0.5) || COINS.some((cn) => Math.hypot(x - cn.x, z - cn.z) < 0.9)) continue;
    const h = clump ? 1.6 + rand() * 1.8 : 0.9 + rand() * 1.1;
    e.set((rand() - 0.5) * 0.3, 0, (rand() - 0.5) * 0.3);
    m4.compose(new THREE.Vector3(x, Math.max(y, -1.1) - 0.1, z), q.setFromEuler(e), new THREE.Vector3(1 + rand(), h + (clump ? 1.1 : 0), 1 + rand()));
    reeds.setMatrixAt(count, m4);
    reeds.setColorAt(count, c.set(['#5b6a3a', '#6f7a44', '#4c5a34', '#7d7a4a'][count % 4]));
    count++;
  }
  reeds.count = count;
  scene.add(reeds);

  // --- Moss mats (they sink) and the pale wisp stones (they rise and fall) --------------------------------
  const mats = MATS.map((m) => {
    const g = new THREE.Group(), mb = new Batch().as('moss');
    mb.add(new THREE.CylinderGeometry(MAT.r, MAT.r * 0.92, MAT.thick, 12).translate(0, -MAT.thick / 2, 0), '#4a6a38');
    for (let k = 0; k < 6; k++) {
      const a = k * 1.1 + rand(), r = 0.3 + rand() * 0.6;
      mb.add(new THREE.IcosahedronGeometry(0.16 + rand() * 0.1, 0).scale(1, 0.45, 1), k % 2 ? '#56763f' : '#3f5c31', Math.cos(a) * r, 0.02, Math.sin(a) * r);
    }
    mb.as('plain');
    for (let k = 0; k < 5; k++) { const a = rand() * 6, r = rand() * 0.9; mb.add(new THREE.IcosahedronGeometry(0.06, 0), '#f1ede0', Math.cos(a) * r, 0.07, Math.sin(a) * r); }
    g.add(mb.mesh({ flatShading: true }));
    g.position.set(m.x, MAT.top, m.z);
    scene.add(g);
    return g;
  });
  const runeMat = glow('#7fe8d2', 1.4);
  const bobbers = BOBBERS.map((p) => {
    const g = new THREE.Group(), bb = new Batch().as('stone');
    bb.add(new THREE.CylinderGeometry(BOB.r * 0.93, BOB.r * 1.08, 3.2, 9).translate(0, -1.6, 0), '#9a9e98');
    g.add(bb.mesh());
    const rune = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.47, 20).rotateX(-Math.PI / 2), runeMat);
    rune.position.y = 0.012;
    g.add(rune);
    g.position.set(p.x, 0, p.z);
    scene.add(g);
    return g;
  });
  // Bubbles over a mat while it sinks.
  const bubbleMap = softDot('rgba(230,255,240,0.9)', 'rgba(230,255,240,0)');
  const bubbles = Array.from({ length: 24 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleMap, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.setScalar(0.18);
    scene.add(s);
    return { s, age: 9 };
  });
  let nextBubble = 0, bubbleAt = 0;

  // --- The wisp, and its trail of sparks -----------------------------------------------------------------
  const wispMap = softDot('rgba(200,255,240,1)', 'rgba(70,210,180,0)');
  const wisp = new THREE.Group();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: wispMap, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.setScalar(1.6);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,255,255,1)', 'rgba(220,255,250,0)'), depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  core.scale.setScalar(0.5);
  const wispLight = new THREE.PointLight('#8ff5dc', 8, 12, 1.6);
  wisp.add(halo, core, wispLight);
  scene.add(wisp);
  const sparkMat = new THREE.SpriteMaterial({ map: wispMap, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = Array.from({ length: 90 }, () => {
    const s = new THREE.Sprite(sparkMat.clone());
    s.visible = false;
    scene.add(s);
    return { s, age: 9, life: 1, vy: 0 };
  });
  let nextSpark = 0, sparkAt = 0;

  // --- The great lantern, the secret ember, the coins -------------------------------------------------
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.position.set(LANTERN.x, LANTERN.y - 0.1, LANTERN.z); scene.add(l); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(LANTERN.x, LANTERN.y + 6.4, LANTERN.z);
  scene.add(finishLight);
  const secret = emberMesh('#ff5a3a');
  secret.position.set(SECRET.x, SECRET.y, SECRET.z);
  scene.add(secret);
  const coins = COINS.map((cn) => {
    const m = flameCoin();
    m.position.set(cn.x, cn.y, cn.z);
    scene.add(m);
    return m;
  });

  return {
    scene,
    sun,
    coins,
    update(t, dt, sim, guide) {
      sim.mats.forEach((m, i) => { mats[i].position.y = m.top; mats[i].rotation.y = Math.sin(t * 0.3 + i) * 0.05; });
      sim.bobbers.forEach((s, i) => { bobbers[i].position.y = s.top; });
      runeMat.emissiveIntensity = 1.2 + Math.sin(t * 2.2) * 0.4;
      // Bubbles rise from any mat that's sinking.
      bubbleAt -= dt;
      for (const m of sim.mats) {
        if (m.delta?.[1] < -1e-5 && bubbleAt <= 0) {
          bubbleAt = 0.08;
          const bu = bubbles[nextBubble++ % bubbles.length], a = Math.random() * 6.3, r = MAT.r + 0.1;
          bu.age = 0;
          bu.s.position.set(m.x + Math.cos(a) * r, 0.02, m.z + Math.sin(a) * r);
        }
      }
      for (const bu of bubbles) {
        bu.age += dt;
        bu.s.material.opacity = bu.age < 0.7 ? 0.8 * (1 - bu.age / 0.7) : 0;
        bu.s.position.y += dt * 0.25;
      }
      // The wisp, and sparks falling from it (lots while it flies, a few while it waits).
      wisp.position.set(guide.pos.x, guide.pos.y, guide.pos.z);
      const pulse = 1 + Math.sin(t * 6) * 0.08;
      halo.scale.setScalar(1.6 * pulse);
      wispLight.intensity = 8 * pulse;
      sparkAt -= dt;
      if (sparkAt <= 0) {
        sparkAt = guide.waiting ? 0.12 : 0.025;
        const sp = sparks[nextSpark++ % sparks.length];
        sp.age = 0;
        sp.life = guide.waiting ? 1.2 : 3.5;
        sp.vy = -0.15 - Math.random() * 0.2;
        sp.s.visible = true;
        sp.s.position.set(guide.pos.x + (Math.random() - 0.5) * 0.3, guide.pos.y + (Math.random() - 0.5) * 0.3, guide.pos.z + (Math.random() - 0.5) * 0.3);
      }
      for (const sp of sparks) {
        if (!sp.s.visible) continue;
        sp.age += dt;
        if (sp.age > sp.life) { sp.s.visible = false; continue; }
        const k = sp.age / sp.life;
        sp.s.position.y = Math.max(0.15, sp.s.position.y + sp.vy * dt);
        sp.s.scale.setScalar(0.32 * (1 - k * 0.6));
        sp.s.material.opacity = (1 - k) * (0.6 + Math.sin(t * 20 + sp.age * 9) * 0.3);
      }
      coins.forEach((m, i) => { if (m.visible) m.rotation.y = t * 2.4 + i; });
      if (secret.visible) { secret.userData.spin(t); secret.position.y = SECRET.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
    },
    setCleared(cl) { this.cleared = cl; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: '#6f7a74', density: 0.03, hemi: ['#d0dbd2', '#323a30', 1.15], sun: ['#ffe6c4', 1.5], water: '#26382f', exposure: 1.0 }
        : { fog: WISP_FOG, density: 0.04, hemi: ['#55687a', '#141a16', 0.7], sun: ['#9fb2e2', 0.45], water: '#111a17', exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.7 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(-30, 25, -40).normalize(); // low, over the lantern: dusk
      water.material.color.set(p.water);
      return p.exposure;
    },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      for (const sp of sparks) sp.s.visible = false;
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
    },
  };
}
