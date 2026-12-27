// What the Cliff Dwellings look like: draws a course built by course.js, seen from behind. The way is
// the flat roofs and terraces of little houses of mud brick, each built on a shelf of the canyon's
// banded rock, with dark doorways and beams poking out of their walls; rock ledges up the wall
// between them; old roofs of beams that crack and fall; clay pots swinging on ropes; boulders rolling
// down the ramps; a basket on ropes; and the canyon's walls all round, its floor and stream far below.
// (The rope bridges are drawn by canopyBridges.js.)
import * as THREE from 'three';
import { Batch, seeded, glow, flameCoin, emberMesh, mat } from './build.js';
import { toWorld } from './physics.js';
import { LOG_RADIUS, SWING } from './course.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';
import { CANYON_BANDS } from './canyon.js';
import { cottonwood } from './canyon.js';

const frameOf = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });
const MUD = ['#c48a5c', '#b87e52', '#cc9466'];
const ROCK = ['#9a4a34', '#8a4a48', '#a65a3c'];
const BAND = 1.3; // how tall each band of colour in the rock is

function boxAt(s) {
  const [x, z] = toWorld(frameOf(s), (s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2);
  return { x, z, w: s.max[0] - s.min[0], d: s.max[2] - s.min[2], top: s.max[1] };
}

export function buildDwellings(course) {
  const scene = new THREE.Scene(), rand = seeded(311), b = new Batch(), updates = [];
  scene.fog = new THREE.FogExp2('#dcae90', 0.012);
  scene.background = new THREE.Color('#dcae90');
  const hemi = new THREE.HemisphereLight('#ffe8d8', '#5a3024', 1.3);
  scene.add(hemi);
  const sun = sunLight(scene);
  const FLOOR = course.killY - 8; // the canyon's floor, far below

  /** Banded rock from `top` down to the floor, w by d, turned by yaw: bands set by height (see hoodoos.js). */
  const column = (x, z, top, w, d, yaw) => {
    b.as('stone');
    let n = Math.floor((top - FLOOR) / BAND);
    if (top - (FLOOR + n * BAND) < 0.15) n--;
    for (let y1 = top; n >= 0; n--) {
      const y0 = FLOOR + n * BAND, wob = 0.985 - ((n * 7) % 5) * 0.035; // (never wider than the top: no lip that looks like a step)
      b.add(new THREE.BoxGeometry(w * wob, y1 - y0, d * wob).translate(0, (y1 + y0) / 2, 0), CANYON_BANDS[n % CANYON_BANDS.length], x, 0, z, yaw);
      y1 = y0;
    }
  };

  // --- Roofs and terraces: a house of mud brick under each, on banded rock -------------------------
  for (const s of course.solids) {
    if (s.crumble || s.motion || s.plank || s.look === 'rail') continue;
    const { x, z, w, d, top } = boxAt(s), f = frameOf(s);
    if (s.look === 'path') {
      // (every slice of a bend the same, so where they overlap their faces match and never flicker)
      b.as('blocks').add(new THREE.BoxGeometry(w, 0.3, d).translate(0, -0.15, 0), '#d6a274', x, top, z, s.yaw);
      b.as('blocks').add(new THREE.BoxGeometry(w - 0.3, 2.6, d).translate(0, -1.6, 0), MUD[0], x, top, z, s.yaw);
      column(x, z, top - 2.9, w - 0.3, d, s.yaw);
      if (d >= 5) {
        // Doorways and windows, dark, on the outer wall; beams poking out under the roof.
        const out = (w - 0.3) / 2;
        for (let k = 0; k < Math.floor(d / 4); k++) {
          const lz = s.min[2] + 2 + k * 4 + rand() * 0.6;
          for (const side of [-1, 1]) {
            if (rand() < 0.35) continue;
            const [px, pz] = toWorld(f, side * (out + 0.02), lz), door = rand() < 0.5;
            b.as('plain').add(new THREE.BoxGeometry(0.06, door ? 1.3 : 0.45, door ? 0.7 : 0.5).translate(0, door ? -2.25 : -1.3, 0), '#2a1810', px, top, pz, s.yaw);
          }
          b.as('bark');
          for (const side of [-1, 1]) {
            const [px, pz] = toWorld(f, side * (out + 0.25), lz + 1.2);
            b.add(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 5).rotateZ(Math.PI / 2).translate(0, -0.55, 0), '#5a4030', px, top, pz, s.yaw);
          }
        }
      }
    } else if (s.look === 'ledgeRock' || s.look === 'ledge') {
      b.as('stone').add(new THREE.BoxGeometry(w + 0.1, 0.55, d + 0.1).translate(0, -0.275, 0), ROCK[0], x, top, z, s.yaw);
      b.add(new THREE.BoxGeometry(w * 0.7, 1.2, d * 0.6).translate(0, -1.15, 0).rotateX(0.03), ROCK[1], x, top, z, s.yaw + 0.05);
      column(x, z, top - 1.75, w * 0.45, d * 0.45, s.yaw + 0.3);
    } else if (s.look === 'stone') {
      b.as('planks').add(new THREE.BoxGeometry(w, 0.25, d).translate(0, -0.125, 0), '#7a5a3e', x, top, z, s.yaw);
      column(x, z, top - 0.25, 0.5, 0.5, s.yaw);
    }
  }

  // --- The canyon all round: walls both sides, its floor and stream far below -----------------------
  const sp = course.spine, xs = sp.map((p) => p.x), zs = sp.map((p) => p.z);
  const mid = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 160;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(span, span).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c99272', roughness: 1 }));
  floor.position.set(mid.x, FLOOR, mid.z);
  scene.add(floor);
  const near = (x, z) => { let d = Infinity; for (let i = 0; i < sp.length; i += 2) d = Math.min(d, Math.hypot(sp[i].x - x, sp[i].z - z)); return d; };
  const placed = [];
  for (let i = 0; i < sp.length; i += 4) {
    const p = sp[i];
    for (const side of [-1, 1]) {
      // The wall: great blocks of banded rock rising far above the way, on the left close by, on the right across the canyon.
      const off = side < 0 ? 9 + rand() * 4 : 26 + rand() * 10, [x, z] = toWorld(p, side * off, (rand() - 0.5) * 3), r = 3 + rand() * 2.5;
      if (near(x, z) < course.width / 2 + r * 1.3 + 2.5 || placed.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r + r) * 0.9 + 0.5)) continue;
      placed.push({ x, z, r });
      column(x, z, p.y + 10 + rand() * 12, r * 2, r * 1.6, rand() * 6);
    }
  }
  // Cottonwoods by the stream, far below.
  for (let i = 0; i < 50; i++) {
    const x = mid.x + (rand() - 0.5) * span * 0.6, z = mid.z + (rand() - 0.5) * span * 0.6;
    if (near(x, z) < 10 || placed.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 3)) continue;
    cottonwood(b, rand, x, FLOOR, z, 1.4);
  }
  scene.add(b.mesh({}, 'cliff dwellings'));
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(6, span * 0.9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5a9090', roughness: 0.2, metalness: 0.2 }));
  stream.position.set(mid.x + 14, FLOOR + 0.05, mid.z);
  stream.rotation.y = 0.4;
  scene.add(stream);

  // --- Old roofs of beams, that crack and fall ----------------------------------------------------
  const fallers = course.solids.filter((s) => s.crumble).map((s) => {
    const fb = new Batch(), { x, z, w, d } = boxAt(s);
    fb.as('planks');
    for (let k = 0; k < 5; k++) fb.add(new THREE.CylinderGeometry(0.12, 0.13, w + 0.3, 6).rotateZ(Math.PI / 2).translate(0, -0.42, -d / 2 + 0.25 + (k * (d - 0.5)) / 4), '#5e4430');
    fb.as('blocks').add(new THREE.BoxGeometry(w, 0.3, d).translate(0, -0.15, 0), '#b8885c');
    fb.as('plain');
    for (let k = 0; k < 3; k++) fb.add(new THREE.BoxGeometry(w * 0.8, 0.02, 0.06), '#3a2216', 0, 0.006 + k * 0.002, (k - 1) * d * 0.28, (k - 1) * 0.5);
    const m = fb.mesh();
    m.rotation.y = s.yaw;
    scene.add(m);
    return { s, m, x, z };
  });
  {
    // (the walls they sat on stay, lower down)
    const pb = new Batch();
    for (const f of fallers) {
      const { x, z, w, d, top } = boxAt(f.s);
      pb.as('stone');
      for (let k = 0; ; k++) {
        const y1 = top - 2.4 - k * BAND, y0 = Math.max(FLOOR, y1 - BAND);
        if (y1 <= FLOOR) break;
        const band = Math.floor((y1 - FLOOR) / BAND + 1000);
        pb.add(new THREE.BoxGeometry(w * 0.7, y1 - y0, d * 0.7).translate(0, (y1 + y0) / 2, 0), CANYON_BANDS[band % CANYON_BANDS.length], x, 0, z, f.s.yaw + 0.4);
      }
      // A broken, jagged top (not solid, so not flat: nothing that looks like somewhere to land).
      pb.add(new THREE.ConeGeometry(Math.min(w, d) * 0.5, 1.1, 5).translate(0, top - 2.4 + 0.5, 0), CANYON_BANDS[1], x, 0, z, f.s.yaw);
      pb.add(new THREE.ConeGeometry(Math.min(w, d) * 0.22, 0.9, 4).translate(w * 0.18, top - 2.4 + 0.9, d * 0.1), CANYON_BANDS[2], x, 0, z, f.s.yaw + 0.7);
    }
    scene.add(pb.mesh({}, 'dwelling stumps'));
  }

  // --- Clay pots swinging on ropes from beams across the way ----------------------------------------
  const potMat = mat('#b0603a', { roughness: 0.85 }), ropeMat = mat('#9a8458', { roughness: 0.95 });
  const swings = course.swings.map((sw) => {
    const [px, pz] = toWorld(sw.f, 0, sw.lz), span2 = course.width / 2 + 0.6;
    const bb = new Batch().as('bark');
    bb.add(new THREE.CylinderGeometry(0.18, 0.18, span2 * 2 + 0.6, 7).rotateZ(Math.PI / 2), '#5a4030', 0, 0.1, 0);
    for (const side of [-1, 1]) bb.add(new THREE.CylinderGeometry(0.16, 0.2, SWING.length + 1.3, 7).translate(side * span2, -(SWING.length + 1.3) / 2, 0), '#5a4030', 0, 0.1, 0);
    const beam = bb.mesh();
    beam.position.set(px, sw.y, pz);
    beam.rotation.y = sw.f.yaw;
    scene.add(beam);
    const pivot = new THREE.Group();
    pivot.position.set(px, sw.y, pz);
    pivot.rotation.y = sw.f.yaw;
    scene.add(pivot);
    const arm = new THREE.Group();
    arm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, SWING.length, 4).translate(0, -SWING.length / 2, 0), ropeMat));
    const pot = new THREE.Mesh(new THREE.SphereGeometry(SWING.weight * 1.15, 10, 8).scale(1, 1.1, 1), potMat);
    pot.position.y = -SWING.length;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.3, 10), potMat);
    neck.position.y = -SWING.length + SWING.weight * 1.15;
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(SWING.weight * 1.12, 0.04, 4, 16).rotateX(Math.PI / 2), mat('#3a2218'));
    stripe.position.y = -SWING.length + 0.1;
    arm.add(pot, neck, stripe);
    pivot.add(arm);
    return { sw, arm };
  });

  // --- Baskets on ropes ----------------------------------------------------------------------------
  const movers = course.solids.filter((s) => s.motion && !s.plank).map((s) => {
    const m = new THREE.Group(), mb = new Batch().as('planks');
    mb.add(new THREE.BoxGeometry(s.size, 0.3, s.size).translate(0, -0.15, 0), '#8a6a3e');
    for (const side of [-1, 1]) {
      mb.add(new THREE.BoxGeometry(s.size + 0.1, 0.5, 0.12).translate(0, -0.45, side * (s.size / 2)), '#9a7a48');
      mb.add(new THREE.BoxGeometry(0.12, 0.5, s.size - 0.1).translate(side * (s.size / 2), -0.45, 0), '#7a5a34');
    }
    m.add(mb.mesh());
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 14, 4).translate(0, 7, 0), ropeMat);
      r.position.set(x * (s.size / 2 - 0.1), 0, z * (s.size / 2 - 0.1));
      m.add(r);
    }
    m.rotation.y = s.yaw;
    scene.add(m);
    return { s, m };
  });

  // --- Boulders rolling down the ramps --------------------------------------------------------------
  const rockGeo = new THREE.DodecahedronGeometry(LOG_RADIUS * 1.2, 1), rockMat = mat('#8e4634', { roughness: 0.95, flatShading: true });
  const logs = course.logs.map((log) => {
    const holder = new THREE.Group();
    holder.position.set(log.f.x, 0, log.f.z);
    holder.rotation.y = log.f.yaw;
    scene.add(holder);
    const n = Math.max(2, Math.round(log.width / 1.2));
    const pool = Array.from({ length: 10 }, () => {
      const g = new THREE.Group();
      for (let k = 0; k < n; k++) {
        const r = new THREE.Mesh(rockGeo, rockMat);
        r.position.x = ((k + 0.5) / n - 0.5) * log.width;
        r.scale.setScalar(0.9 + ((k * 37) % 5) * 0.05);
        g.add(r);
      }
      holder.add(g);
      return g;
    });
    return { log, pool };
  });

  // --- Coins, lanterns, the finish, the secret -------------------------------------------------------
  const coins = course.coins.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });
  const checkpoints = course.checkpoints.map((cp) => {
    if (cp.start) return null;
    const g = stoneLantern(), [x, z] = toWorld(cp, course.width / 2 - 0.5, 0);
    g.position.set(x, cp.y, z);
    scene.add(g);
    return g;
  });
  const cpLight = new THREE.PointLight('#ffad5c', 0, 12, 1.6);
  scene.add(cpLight);
  const fin = course.finish, [lx, lz] = toWorld(fin.f, 2.6, -7);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const g of [dead, lit]) { g.position.set(lx, fin.y, lz); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(lx, fin.y + 6.4, lz);
  scene.add(finishLight);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  const [fx, fz] = toWorld(fin.f, 0, -3);
  line.position.set(fx, fin.y + 0.03, fz);
  line.rotation.y = fin.f.yaw;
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
        const c = f.s.crumble, shake = c.state === 'shake' ? 0.06 : 0;
        f.m.visible = !f.s.off;
        f.m.position.set(f.x + (Math.random() - 0.5) * shake, f.s.max[1], f.z + (Math.random() - 0.5) * shake);
      }
      for (const { sw, arm } of swings) arm.rotation.z = sim.swingOf(sw).angle;
      for (const { s, m } of movers) {
        const { x, z } = boxAt(s);
        m.position.set(x, s.max[1], z);
      }
      for (const { log, pool } of logs) {
        const now = sim.logsOf(log);
        pool.forEach((m, i) => {
          const l = now[i];
          m.visible = !!l;
          if (l) { m.position.set(0, l.y, l.z); m.children.forEach((r, k) => r.rotation.set(l.spin, k * 0.9, 0)); }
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
        ? { fog: '#dcae90', density: 0.012, hemi: ['#ffe8d8', '#5a3024', 1.3], sun: ['#ffd8b0', 1.65], exposure: 1.0 }
        : { fog: '#2c2230', density: 0.022, hemi: ['#8a7aa0', '#2a1a18', 0.8], sun: ['#b9b0e0', 0.5], exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.7 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(-25, 45, 25).normalize();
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
