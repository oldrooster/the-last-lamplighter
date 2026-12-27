// What the Hoodoo Hop looks like: draws a course built by course.js, seen from behind, across the
// tops of the hoodoos, tall pillars of banded red rock, high over a dry wash. The ridges between
// them are fins of the same rock. Crumbling caps shake and drop, tumbleweeds roll along the fins,
// and gusts of dusty wind blow along them. All round, more hoodoos, and the mesa far off.
import * as THREE from 'three';
import { Batch, seeded, glow, softDot, flameCoin, emberMesh } from './build.js';
import { toWorld } from './physics.js';
import { LOG_RADIUS } from './course.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';
import { BANDS as RED_BANDS, REDS as RED_ROCK, deadTree, cactus, agave } from './badlands.js';
import { snowFir } from './highland.js';

const frameOf = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });
// Two looks: the Badlands' red rock, and the Mountains' grey granite under snow (the Goat Path, the Windy Ridge).
const LOOKS = {
  hoodoos: { bands: RED_BANDS, reds: RED_ROCK, cap: ['#7a3e24', '#6e3820', '#84462a'], tuft: ['#b8a060', '#a89050', '#c4ac6c'], floor: '#c99a6a', crack: '#3a1e12', weed: '#a8884e', core: '#8a6a3a', wire: true, dust: ['rgba(226,184,130,0.85)', 'rgba(214,170,120,0)'],
    day: { fog: '#e3c39a', density: 0.012, hemi: ['#fbe6c8', '#6a3a24', 1.3], sun: ['#ffe2b0', 1.7], exposure: 1.0 }, night: { fog: '#3a2c34', density: 0.022, hemi: ['#8a7aa0', '#2a1a18', 0.8], sun: ['#b9b0e0', 0.5], exposure: 1.15 } },
  granite: { bands: ['#7a7e82', '#6e7276', '#868a8e', '#74787c', '#80848a'], reds: ['#7c8084', '#72767a', '#888c90', '#6a6e72'], cap: ['#eef2f4', '#e4eaee', '#f4f7f9'], tuft: ['#8a9a5a', '#9aa86a', '#7a8a4e'], floor: '#e8eef2', crack: '#3a3e42', weed: '#f2f6f8', core: '#dfe8ee', wire: false, dust: ['rgba(250,252,255,0.9)', 'rgba(240,246,250,0)'], snowy: true,
    day: { fog: '#c4d2dc', density: 0.014, hemi: ['#eef4fa', '#4a5048', 1.3], sun: ['#fff4e0', 1.6], exposure: 1.0 }, night: { fog: '#1c2430', density: 0.024, hemi: ['#6a7aa0', '#141814', 0.75], sun: ['#b0c0e0', 0.45], exposure: 1.15 } },
  // (the Volcano's Cinder Crossing: columns of black basalt standing up out of a lake of lava)
  basalt: { bands: ['#2e292b', '#373133', '#29242a', '#3a3335', '#322c2e'], reds: ['#3a3234', '#302a2c', '#443a3a', '#2a2426'], cap: ['#4a3e3a', '#54463e', '#443834'], tuft: ['#6a4030', '#7a4a34', '#5e3a2c'], floor: '#ff5a18', crack: '#ff7a30', weed: '#3a2a26', core: '#ff6a20', wire: false, dust: ['rgba(214,206,200,0.85)', 'rgba(200,194,190,0)'], lava: true,
    day: { fog: '#8a6e62', density: 0.014, hemi: ['#ffdcc8', '#5a2818', 1.25], sun: ['#ffcaa0', 1.3], exposure: 1.05 }, night: { fog: '#2a1614', density: 0.026, hemi: ['#c07060', '#300c08', 0.85], sun: ['#ff9a6a', 0.5], exposure: 1.2 } },
};
const BAND = 1.3; // how tall each band of colour in the rock is

/** The middle of a turned box, in the world, and its size. */
function boxAt(s) {
  const [x, z] = toWorld(frameOf(s), (s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2);
  return { x, z, w: s.max[0] - s.min[0], d: s.max[2] - s.min[2], top: s.max[1] };
}

export function buildHoodoos(course, look = 'hoodoos') {
  const K = LOOKS[look], BANDS = K.bands, REDS = K.reds, CAP = K.cap;
  const scene = new THREE.Scene(), rand = seeded(73), b = new Batch(), updates = [];
  scene.fog = new THREE.FogExp2(K.day.fog, K.day.density);
  scene.background = new THREE.Color(K.day.fog);
  const hemi = new THREE.HemisphereLight('#fbe6c8', '#6a3a24', 1.3);
  scene.add(hemi);
  const sun = sunLight(scene);
  const FLOOR = course.killY - 5; // the floor of the wash, far below (she's gone before she reaches it)

  /**
   * A column of banded rock under (x, z) from `top` down to the floor, w by d, turned by yaw. Each
   * band is set by its height, not its column, so where two columns overlap (the slices of a
   * bend) their faces match colour and never flicker; each band is a little narrower or wider.
   */
  let cols = 0;
  const column = (x, z, top, w, d, yaw) => {
    b.as('stone');
    let n = Math.floor((top - FLOOR) / BAND);
    if (top - (FLOOR + n * BAND) < 0.15) n--; // (no thin slivers at the top)
    const sink = (cols++ % 5) * 0.013; // (their feet, down in the wash, never quite level with each other)
    for (let y1 = top; n >= 0; n--) {
      const y0 = FLOOR + n * BAND - (n ? 0 : sink), wob = 0.985 - ((n * 7) % 5) * 0.035; // (never wider than the top: no lip that looks like a step)
      b.add(new THREE.BoxGeometry(w * wob, y1 - y0, d * wob).translate(0, (y1 + y0) / 2, 0), BANDS[n % BANDS.length], x, 0, z, yaw);
      y1 = y0;
    }
  };

  // --- The fins and hoodoo tops: caprock on top, banded rock all the way down --------------------
  const r2 = seeded(97); // (its own dice for the crag ledges and the secret's: so the scenery after is laid out just as it was)
  course.solids.forEach((s, si) => {
    if (s.crumble || s.motion) return;
    const rnd = s.look === 'ledgeRock' || s.look === 'ledge' ? r2 : rand;
    const { x, z, w, d } = boxAt(s), top = boxAt(s).top + (si % 3) * 0.012; // (tops that touch never quite level with each other)
    if (s.look === 'path') {
      b.as('stone').add(new THREE.BoxGeometry(w, 0.6, d).translate(0, -0.3, 0), CAP[0], x, top, z, s.yaw);
      column(x, z, top - 0.6, w - 0.5, d, s.yaw);
      // Pebbles and dry grass on the fin's top.
      b.as('leaves');
      for (let k = 0; k < d / 3; k++) {
        const [px, pz] = toWorld(frameOf(s), (rand() > 0.5 ? 1 : -1) * (w / 2 - 0.3), s.min[2] + rand() * d);
        b.add(new THREE.ConeGeometry(0.1, 0.4, 4).translate(0, 0.2, 0), K.tuft[k % 3], px, top, pz, rand() * 3);
      }
    } else if (s.look === 'stone' || s.look === 'ledgeRock') {
      // A hoodoo (or a ledge up the crag, drawn the same): a wide cap of dark rock, a narrow neck under it, then the pillar.
      b.as('stone').add(new THREE.BoxGeometry(w + 0.1, 0.55, d + 0.1).translate(0, -0.275, 0), CAP[1], x, top, z, s.yaw);
      b.add(new THREE.CylinderGeometry(w * 0.42, w * 0.3, 1.2, 7).translate(0, -1.15, 0), REDS[1], x, top, z, rnd() * 6);
      b.add(new THREE.CylinderGeometry(w * 0.3, w * 0.55, 1.6, 7).translate(0, -2.5, 0), REDS[2], x, top, z, rnd() * 6);
      column(x, z, top - 3.3, w * 1.05, d * 1.05, s.yaw + 0.3);
    } else if (s.look === 'ledge') {
      // The secret's hoodoo tops. Everything drawn is under the ledge itself, which is all that's
      // solid: nothing that looks like somewhere to stand where she'd fall through, and nothing out
      // over the way. Off to one side of the way, a pillar straight down under it; up over the way,
      // just a cap with a short neck hanging under it (a pillar would stand in the path).
      b.as('stone').add(new THREE.BoxGeometry(w, 0.5, d).translate(0, -0.25, 0), CAP[2], x, top, z, s.yaw);
      const offSide = Math.min(Math.abs(s.min[0]), Math.abs(s.max[0])) > course.width / 2 && Math.sign(s.min[0]) === Math.sign(s.max[0]);
      if (offSide) column(x, z, top - 0.5, w * 0.6, d * 0.6, s.yaw + 0.2);
      else b.add(new THREE.CylinderGeometry(w * 0.3, w * 0.12, 1.4, 7).translate(0, -1.2, 0), REDS[1], x, top, z, rnd() * 6);
    }
  });

  // --- The wash far below, and more hoodoos all round ---------------------------------------------
  const sp = course.spine, xs = sp.map((p) => p.x), zs = sp.map((p) => p.z);
  const mid = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 160;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(span, span).rotateX(-Math.PI / 2), K.lava ? glow(K.floor, 1.7) : new THREE.MeshStandardMaterial({ color: K.floor, roughness: 1 }));
  floor.position.set(mid.x, FLOOR, mid.z);
  scene.add(floor);
  const placed = []; // (the hoodoos round about, kept apart from one another)
  const near = (x, z) => { let d = Infinity; for (let i = 0; i < sp.length; i += 2) d = Math.min(d, Math.hypot(sp[i].x - x, sp[i].z - z)); return d; };
  for (let i = 0; i < sp.length; i += 5) {
    const p = sp[i];
    for (const side of [-1, 1]) {
      if (rand() < 0.25) continue;
      const [x, z] = toWorld(p, side * (6 + rand() * 22), (rand() - 0.5) * 4);
      const top = p.y - 1 + rand() * 7, r = 0.9 + rand() * 1.4;
      if (near(x, z) < course.width / 2 + 3.5 || placed.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r + r) * 1.4 + 0.6)) continue;
      placed.push({ x, z, r });
      b.as('stone').add(new THREE.CylinderGeometry(r * 1.3, r * 1.2, 0.6, 7).translate(0, -0.3, 0), CAP[Math.floor(rand() * 3)], x, top, z, rand() * 6);
      b.add(new THREE.CylinderGeometry(r * 0.6, r * 0.75, 1.4, 7).translate(0, -1.3, 0), REDS[Math.floor(rand() * 4)], x, top, z, rand() * 6);
      column(x, z, top - 2.0, r * 1.6, r * 1.6, rand() * 6);
    }
  }
  // Scrub on the wash's floor, and a few dead trees.
  for (let i = 0; i < 90; i++) {
    const x = mid.x + (rand() - 0.5) * span * 0.6, z = mid.z + (rand() - 0.5) * span * 0.6;
    if (near(x, z) < course.width) continue;
    const k = rand();
    if (K.lava) { b.as('stone').add(k < 0.5 ? new THREE.ConeGeometry(0.6 + rand(), 2 + rand() * 4, 5).translate(0, 1, 0) : new THREE.CylinderGeometry(1 + rand() * 2, 1.4 + rand() * 2, 0.4, 6), BANDS[i % 5], x, FLOOR, z, rand() * 6); }
    else if (K.snowy) { if (k < 0.6) snowFir(b, rand, x, FLOOR, z, 1.1 + rand() * 0.4, 1); else b.as('stone').add(new THREE.DodecahedronGeometry(1 + rand(), 0).scale(1.3, 0.7, 1.1), BANDS[i % 5], x, FLOOR + 0.3, z); }
    else if (k < 0.4) agave(b, rand, x, FLOOR, z, 1.2);
    else if (k < 0.7) cactus(b, rand, x, FLOOR, z, 1.3);
    else deadTree(b, rand, x, FLOOR, z, 1.3);
  }
  // The mesa, far off, and a ring of distant buttes.
  b.as('stone');
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = span * 0.42, h = 14 + rand() * 16, w = 18 + rand() * 20;
    const x = mid.x + Math.cos(a) * r, z = mid.z + Math.sin(a) * r;
    if (K.lava) b.add(new THREE.ConeGeometry(w * 0.8, h * 2.4, 7).translate(0, h * 1.2, 0), BANDS[i % 5], x, FLOOR - i * 0.11, z, a);
    else if (K.snowy) { b.add(new THREE.ConeGeometry(w * 0.7, h * 2.2, 6).translate(0, h * 1.1, 0), BANDS[i % 5], x, FLOOR - i * 0.11, z, a); b.as('plain').add(new THREE.ConeGeometry(w * 0.36, h * 0.95, 6).translate(0, h * 1.75 + 0.3, 0), '#f4f7f9', x, FLOOR - i * 0.11, z, a); b.as('stone'); }
    else for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(w - k * 1.5, h / 4, w * 0.6 - k), BANDS[(i + k) % BANDS.length], x, FLOOR + (k + 0.5) * (h / 4), z, a + k * 0.01);
  }
  scene.add(b.mesh({}, 'hoodoo hop'));

  // --- Crumbling caps --------------------------------------------------------------------------
  const fallers = course.solids.filter((s) => s.crumble).map((s) => {
    const fb = new Batch(), { x, z, w, d } = boxAt(s);
    fb.as('stone').add(new THREE.BoxGeometry(w, 0.5, d).translate(0, -0.25, 0), CAP[2]);
    fb.add(new THREE.CylinderGeometry(w * 0.38, w * 0.18, 1.6, 6).translate(0, -1.3, 0), REDS[3]);
    // Cracks across its top.
    fb.as('plain');
    for (let k = 0; k < 3; k++) fb.add(new THREE.BoxGeometry(w * 0.8, 0.02, 0.07), K.crack, 0, 0.006 + k * 0.002, (k - 1) * d * 0.28, (k - 1) * 0.5);
    const m = fb.mesh();
    m.rotation.y = s.yaw;
    scene.add(m);
    // The pillar it sat on stays, lower down.
    return { s, m, x, z };
  });
  {
    const pb = new Batch();
    for (const f of fallers) {
      const { x, z, w, d, top } = boxAt(f.s);
      pb.as('stone');
      for (let k = 0; ; k++) {
        const y1 = top - 2.4 - k * BAND, y0 = Math.max(FLOOR, y1 - BAND);
        if (y1 <= FLOOR) break;
        const band = Math.floor((y1 - FLOOR) / BAND + 1000);
        pb.add(new THREE.BoxGeometry(w * 0.7, y1 - y0, d * 0.7).translate(0, (y1 + y0) / 2, 0), BANDS[band % BANDS.length], x, 0, z, f.s.yaw + 0.4);
      }
      // Its broken top: jagged points, not a flat top (it isn't solid, so it mustn't look like
      // somewhere to land).
      pb.add(new THREE.ConeGeometry(Math.min(w, d) * 0.5, 1.1, 5).translate(0, top - 2.4 + 0.5, 0), BANDS[1], x, 0, z, f.s.yaw);
      pb.add(new THREE.ConeGeometry(Math.min(w, d) * 0.22, 0.9, 4).translate(w * 0.18, top - 2.4 + 0.9, d * 0.1), BANDS[2], x, 0, z, f.s.yaw + 0.7);
    }
    scene.add(pb.mesh({}, 'hoodoo stumps'));
  }

  // --- Tumbleweeds: a row of them across the fin, bouncing as they roll ----------------------------
  const weedGeo = new THREE.IcosahedronGeometry(LOG_RADIUS * 1.15, 1);
  const weedMat = new THREE.MeshStandardMaterial({ color: K.weed, roughness: 1, wireframe: K.wire });
  const weedCore = new THREE.MeshStandardMaterial({ color: K.core, roughness: 1, transparent: K.wire, opacity: K.wire ? 0.55 : 1 }); // (snowballs: solid)
  const logs = course.logs.map((log) => {
    const holder = new THREE.Group();
    holder.position.set(log.f.x, 0, log.f.z);
    holder.rotation.y = log.f.yaw;
    scene.add(holder);
    const n = Math.max(2, Math.round(log.width / 1.15));
    const pool = Array.from({ length: 10 }, () => {
      const g = new THREE.Group();
      for (let k = 0; k < n; k++) {
        const w = new THREE.Group();
        w.add(new THREE.Mesh(weedGeo, weedMat));
        w.add(new THREE.Mesh(weedGeo, weedCore).rotateY(0.6));
        w.position.x = ((k + 0.5) / n - 0.5) * log.width;
        w.scale.setScalar(0.9 + ((k * 37) % 5) * 0.05);
        g.add(w);
      }
      holder.add(g);
      return g;
    });
    return { log, pool };
  });

  // --- Gusts: dust drifting along the fin first (the warning), then a cloud of it blowing --------
  const dustMat = new THREE.SpriteMaterial({ map: softDot(...K.dust), depthWrite: false, transparent: true });
  const gusts = course.sprays.map((g) => {
    const y = (course.spine.find((q) => q.dist >= g.from) ?? course.spine[course.spine.length - 1]).y;
    const drops = Array.from({ length: 18 }, (_, i) => {
      const s = new THREE.Sprite(dustMat.clone());
      scene.add(s);
      return { s, p: i / 18, side: ((i * 0.618) % 1) - 0.5 };
    });
    return { g, y, drops };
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

  const view = {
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
      for (const { log, pool } of logs) {
        const now = sim.logsOf(log);
        pool.forEach((m, i) => {
          const l = now[i];
          m.visible = !!l;
          if (l) {
            m.position.set(0, l.y + Math.abs(Math.sin(l.spin * 0.8)) * 0.25, l.z);
            m.children.forEach((w, k) => w.rotation.set(l.spin + k, k * 0.7, l.spin * 0.4));
          }
        });
      }
      for (const { g, y, drops } of gusts) {
        const n = g.now ?? { warn: 0, blow: 0 };
        drops.forEach((d) => {
          const k = (t * (n.blow > 0 ? 1.3 : 0.4) + d.p) % 1, blow = n.blow;
          d.s.visible = n.warn > 0;
          // (blowing back along the fin, towards where she came from)
          const [x, z] = toWorld(g.f, d.side * course.width * (1 + blow), -g.len * (1 - k));
          d.s.position.set(x, y + 0.5 + Math.abs(d.side) * 1.4 + blow * 0.8, z);
          d.s.scale.setScalar(blow > 0 ? 1.4 + blow * 2.6 : 0.5);
          d.s.material.opacity = blow > 0 ? 0.7 * blow : 0.7 * n.warn;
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
      const p = day ? K.day : K.night;
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.7 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(-30, 45, 20).normalize();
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
  return view;
}
