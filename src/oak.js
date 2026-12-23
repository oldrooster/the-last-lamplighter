// What the Hollow Oak looks like: draws a course built by course.js, seen from the side, up the
// inside of a vast dead oak. Shelves of pale bracket fungus and stubs of old branches jut from the
// dark wood; rotten shelves (soft, crumbling) give way; acorns roll down the shelves; light and
// draughts come in through knotholes; glow-worms speckle the walls; far above, the crown lets in
// the day.
import * as THREE from 'three';
import { Batch, seeded, glow, softDot, flameCoin, emberMesh, mat } from './build.js';
import { toWorld } from './physics.js';
import { LOG_RADIUS } from './course.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';

const frameOf = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });
const WOOD = ['#4a3426', '#3e2c20', '#55402e', '#3a281c'];
const FUNGUS = ['#d8c8a4', '#cbb890', '#e0d2b2'];

function boxAt(s) {
  const [x, z] = toWorld(frameOf(s), (s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2);
  return { x, z, w: s.max[0] - s.min[0], d: s.max[2] - s.min[2], top: s.max[1] };
}

export function buildOak(course) {
  const scene = new THREE.Scene(), rand = seeded(53), b = new Batch(), updates = [];
  scene.fog = new THREE.FogExp2('#2a2018', 0.028);
  scene.background = new THREE.Color('#1c1410');
  const hemi = new THREE.HemisphereLight('#f0d8b0', '#2a1a10', 1.25);
  scene.add(hemi);
  const sun = sunLight(scene);
  const top = course.finish.y, endZ = course.finish.z;
  const across = { yaw: course.sideYaw ?? 0 };
  const beside = (p, lx, lz = 0) => { const [x, z] = toWorld({ x: p.x, z: p.z, yaw: p.yaw ?? 0 }, 0, lz); return toWorld({ x, z, ...across }, lx, 0); };
  const sp = course.spine, zs = sp.map((p) => p.z), midZ = (Math.min(...zs) + Math.max(...zs)) / 2, spanZ = Math.max(...zs) - Math.min(...zs);

  // --- Shelves: old wood, a rim of pale fungus along the front -------------------------------------
  let nth = 0;
  for (const s of course.solids) {
    if (s.crumble || s.motion) continue;
    const { x, z, w, d, top: y } = boxAt(s), lift = (nth++ % 3) * 0.012;
    if (s.look === 'path' || s.look === 'ledgeRock' || s.look === 'ledge') {
      const deep = s.look === 'ledge' ? 0.4 : Math.min(3, y - s.min[1]);
      b.as('bark').add(new THREE.BoxGeometry(w, deep, d).translate(0, -deep / 2, 0), WOOD[nth % 4], x, y - 0.02 + lift, z, s.yaw);
      // (the fungus: a pale lip along the open side, and bracket shelves under it)
      const [fx, fz] = toWorld({ x, z, yaw: across.yaw }, w / 2 - 0.12, 0);
      b.as('plain').add(new THREE.BoxGeometry(0.3, 0.16, d + 0.06).translate(0, -0.06, 0), FUNGUS[nth % 3], fx, y + lift, fz, s.yaw);
      for (let k = 0; k < Math.max(1, Math.floor(d / 1.6)); k++) {
        const [bx, bz] = toWorld({ x, z, yaw: across.yaw }, w / 2 - 0.2, -d / 2 + 0.8 + k * 1.6 + rand() * 0.2);
        b.add(new THREE.CylinderGeometry(0.55, 0.3, 0.14, 10, 1, false, 0, Math.PI).translate(0, -Math.min(deep, 1.2) * (0.4 + rand() * 0.4), 0), FUNGUS[(nth + k) % 3], bx, y + lift, bz, across.yaw - Math.PI / 2 + (rand() - 0.5) * 0.3);
      }
      if (deep < 2.5) b.as('bark').add(new THREE.ConeGeometry(Math.min(w, d) * 0.3, 1.6, 6).rotateX(Math.PI).translate(0, -deep - 0.75, 0), WOOD[(nth + 1) % 4], x - 0.6, y + lift, z, rand() * 6);
    }
  }

  // --- The inside of the trunk behind: ridged dark wood, glow-worms, knotholes -------------------------
  for (let i = 0; i < sp.length; i += 6) {
    const p = sp[i], h = 9 + ((i / 6) % 13) * 0.46 + rand() * 0.03, [x, z] = beside(p, -course.width / 2 - 2.6 - ((i / 6) % 2) * 0.2 - rand() * 0.3), deep = 10 + (i % 7) * 0.13;
    b.as('bark').add(new THREE.BoxGeometry(4.2 + rand() * 0.8, h + deep, 3.4 + rand() * 0.6).translate(0, (h + deep) / 2 - deep, 0), WOOD[Math.floor(rand() * 4)], x, p.y, z, ((i / 6) % 2 ? 0.07 : -0.07) + (rand() - 0.5) * 0.06); // (neighbours turned opposite ways, so their faces never line up)
    // (ridges of grain running up it)
    for (let k = 0; k < 2; k++) b.add(new THREE.BoxGeometry(0.4, h + 6 + k * 0.3, 0.35).translate(0, (h + 6) / 2 - 5, 0).rotateX(0.025 * (k ? 1 : -1)).rotateZ(0.02), WOOD[3], x + 2.15 + k * 0.03, p.y, z - 1 + k * 2 + rand() * 0.3, 0.02 * (k ? 1 : -1));
  }
  // (and the far wall of the hollow, behind the camera's side, high and dim, so it closes in all round)
  b.as('bark');
  for (const side of [-1, 1]) b.add(new THREE.BoxGeometry(40, top + 40 + side, 4).translate(0, (top + 40 + side) / 2 - 15.5, 0), '#2e2016', -6, 0, midZ + side * (spanZ / 2 + 16), 0);
  b.add(new THREE.BoxGeometry(4, top + 40, spanZ + 40).translate(0, (top + 40) / 2 - 15, 0), '#2a1c14', -16, 0, midZ, 0);
  scene.add(b.mesh({}, 'hollow oak'));

  // Glow-worms: tiny green-blue lights all over the walls.
  const wormMat = new THREE.SpriteMaterial({ map: softDot('rgba(170,255,220,1)', 'rgba(120,220,200,0)'), depthWrite: false, transparent: true, fog: false });
  const worms = [];
  for (let i = 0; i < 260; i++) {
    const p = sp[Math.floor(rand() * sp.length)], [x, z] = beside(p, -course.width / 2 - 0.4 - rand() * 0.6, (rand() - 0.5) * 6), s = new THREE.Sprite(wormMat);
    s.scale.setScalar(0.12 + rand() * 0.1);
    s.position.set(x, p.y + 0.8 + rand() * 7, z);
    scene.add(s);
    worms.push({ s, ph: rand() * 6 });
  }
  updates.push((t) => { wormMat.opacity = 0.75 + Math.sin(t * 0.7) * 0.2; });

  // Knotholes where the draughts blow in: a bright hole in the wall, and leaves blown across.
  const holeMat = glow('#ffe8b8', 1.6), leafMat = new THREE.SpriteMaterial({ map: softDot('rgba(190,140,70,1)', 'rgba(150,100,50,0)'), depthWrite: false, transparent: true });
  const draughts = course.sprays.map((g) => {
    const [x, z] = beside(g.f, -course.width / 2 - 0.45, -g.len / 2), y = (sp.find((q) => q.dist >= g.from) ?? sp[sp.length - 1]).y;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14).scale(0.8, 1.2, 1), holeMat);
    hole.rotation.y = across.yaw + Math.PI / 2;
    hole.position.set(x, y + 2.3, z);
    scene.add(hole);
    const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,236,190,0.6)', 'rgba(255,236,190,0)'), depthWrite: false, transparent: true, opacity: 0.4 }));
    beam.scale.set(4, 3, 1);
    beam.position.set(x + 1.6, y + 1.8, z);
    scene.add(beam);
    const leaves = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Sprite(leafMat.clone()); s.scale.setScalar(0.22); scene.add(s); return { s, p: i / 12, side: ((i * 0.618) % 1) - 0.5 }; });
    return { g, x, y, z, leaves };
  });

  // The crown: daylight far above, through the broken top of the trunk.
  const crown = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,246,220,1)', 'rgba(255,240,210,0)'), depthWrite: false, transparent: true, fog: false }));
  crown.scale.set(30, 18, 1);
  crown.position.set(-4, top + 16, endZ - 4);
  scene.add(crown);
  const crownLight = new THREE.PointLight('#fff0d0', 60, 50, 1.4);
  crownLight.position.set(-2, top + 8, endZ - 4);
  scene.add(crownLight);

  // --- Rotten shelves that crumble ---------------------------------------------------------------------
  const fallers = course.solids.filter((s) => s.crumble).map((s) => {
    const fb = new Batch(), { x, z, w, d } = boxAt(s);
    fb.as('bark').add(new THREE.BoxGeometry(w * 0.92, 0.5, d * 0.9).translate(0, -0.27, 0), '#6a4a30');
    fb.add(new THREE.ConeGeometry(Math.min(w, d) * 0.35, 1.2, 6).rotateX(Math.PI).translate(0, -1.1, 0), '#5a3c26');
    fb.as('plain');
    for (let k = 0; k < 6; k++) fb.add(new THREE.SphereGeometry(0.12 + rand() * 0.08, 6, 4).scale(1, 0.5, 1), ['#c89a5a', '#a87a48'][k % 2], (rand() - 0.5) * w * 0.8, 0.0, (rand() - 0.5) * d * 0.8);
    const m = fb.mesh();
    m.rotation.y = s.yaw;
    scene.add(m);
    return { s, m, x, z };
  });

  // --- Acorns rolling down the shelves -----------------------------------------------------------------
  const acorn = (() => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(LOG_RADIUS * 0.9, 12, 8).scale(1, 1.2, 1), mat('#a8743c', { roughness: 0.5 })));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(LOG_RADIUS * 0.95, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#6a4a2e', { roughness: 1 }));
    cap.position.y = LOG_RADIUS * 0.3;
    g.add(cap);
    return g;
  })();
  const logs = course.logs.map((log) => {
    const holder = new THREE.Group();
    holder.position.set(log.f.x, 0, log.f.z);
    holder.rotation.y = log.f.yaw;
    scene.add(holder);
    return { log, pool: Array.from({ length: 8 }, () => { const m = acorn.clone(); holder.add(m); return m; }) };
  });

  // --- Coins, lanterns, the finish, the secret ---------------------------------------------------------
  const coins = course.coins.map((c) => { const m = flameCoin(); m.position.set(c.x, c.y, c.z); scene.add(m); return m; });
  const checkpoints = course.checkpoints.map((cp) => {
    if (cp.start) return null;
    const g = stoneLantern(), [x, z] = beside(cp, -(course.width / 2 - 0.5));
    g.position.set(x, cp.y, z);
    scene.add(g);
    return g;
  });
  const cpLight = new THREE.PointLight('#ffad5c', 0, 12, 1.6);
  scene.add(cpLight);
  const fin = course.finish, [lx, lz] = beside(fin.f, -(course.width / 2 + 0.4), -8);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const g of [dead, lit]) { g.position.set(lx, fin.y, lz); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(lx, fin.y + 6.4, lz);
  scene.add(finishLight);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  const [fx, fz] = toWorld(fin.f, 0, -3);
  line.position.set(fx, fin.y + 0.03, fz);
  scene.add(line);
  const secret = emberMesh('#ff5a3a');
  secret.position.set(course.secret.x, course.secret.y, course.secret.z);
  scene.add(secret);

  return {
    scene,
    coins,
    sun,
    cpOn: false,
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      for (const f of fallers) {
        const shake = f.s.crumble.state === 'shake' ? 0.05 : 0;
        f.m.visible = !f.s.off;
        f.m.position.set(f.x + (Math.random() - 0.5) * shake, f.s.max[1], f.z + (Math.random() - 0.5) * shake);
      }
      for (const { log, pool } of logs) {
        const now = sim.logsOf(log);
        pool.forEach((m, i) => { const l = now[i]; m.visible = !!l; if (l) { m.position.set(0, l.y, l.z); m.rotation.set(l.spin, 0, 0.3); } });
      }
      for (const dr of draughts) {
        const n = dr.g.now ?? { warn: 0, blow: 0 };
        dr.leaves.forEach((d) => {
          const k = (t * (n.blow > 0 ? 1.3 : 0.4) + d.p) % 1;
          d.s.visible = n.warn > 0;
          d.s.position.set(dr.x + 0.5 + k * (1 + n.blow * 3), dr.y + 1.6 + d.side * 1.6 + Math.sin(t * 6 + d.p * 9) * 0.2, dr.z + d.side * dr.g.len * 0.8 + n.blow * k * 3);
          d.s.material.opacity = n.blow > 0 ? 0.9 * n.blow : 0.8 * n.warn;
          d.s.material.rotation = t * 4 + d.p * 6;
        });
      }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) { secret.userData.spin(t); secret.position.y = course.secret.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
      cpLight.intensity = this.cpOn ? 16 * (0.9 + Math.sin(t * 9) * 0.05) : 0;
    },
    puff() {},
    setCleared(c) { this.cleared = c; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: '#4a3828', density: 0.02, hemi: ['#ffe4bc', '#4a3020', 1.85], sun: ['#ffe8c0', 1.1], crown: 60, exposure: 1.25 }
        : { fog: '#1e1a26', density: 0.026, hemi: ['#9a9ac0', '#241c26', 1.2], sun: ['#a9b0e0', 0.45], crown: 16, exposure: 1.3 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.75 : 1);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(10, 60, 10).normalize();
      crownLight.intensity = p.crown;
      return p.exposure;
    },
    lightCheckpoint(i) {
      const g = checkpoints[i];
      if (!g) return;
      g.userData.light();
      cpLight.position.set(g.position.x, g.position.y + 1.6, g.position.z);
      this.cpOn = true;
    },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      for (const g of checkpoints) g?.userData.douse();
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
      this.cpOn = false;
    },
  };
}
