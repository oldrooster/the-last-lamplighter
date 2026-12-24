// What the Sunken Bell Tower looks like: draws bellWorld.js. A tall ruined stone tower,
// open to the sky, flooded with dark water. Three bells hang inside, each with its rope,
// and each bell's mark is painted round the walls in its colour.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, emberMesh } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { TOWER, BELLS, LEDGES, POSTS, STAIR, COINS, BARREL, LANTERN, SECRET, EEL } from './bellWorld.js';
import { drawStair } from './stair.js';

export const BELL_FOG = '#1d2426';
const H = TOWER.half, WALL_TOP = 24;

export function buildBellTower() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BELL_FOG, 0.03);
  scene.background = new THREE.Color(BELL_FOG);
  const rand = seeded(53), b = new Batch();

  const hemi = new THREE.HemisphereLight('#b7c4c0', '#1f2624', 1.0);
  scene.add(hemi);
  const sun = sunLight(scene);

  // --- The walls: thick stone, open at the top, with a ragged broken rim -----------------
  b.as('blocks');
  const wallCol = '#6e6a62';
  b.add(new THREE.BoxGeometry(1, WALL_TOP + 4, 2 * H + 2), wallCol, -H - 0.5, (WALL_TOP - 4) / 2, 0);
  b.add(new THREE.BoxGeometry(1, WALL_TOP + 4, 2 * H + 2), wallCol, H + 0.5, (WALL_TOP - 4) / 2, 0);
  b.add(new THREE.BoxGeometry(2 * H, WALL_TOP + 4, 1), wallCol, 0, (WALL_TOP - 4) / 2, -H - 0.5);
  b.add(new THREE.BoxGeometry(2 * H, WALL_TOP + 4, 1), wallCol, 0, (WALL_TOP - 4) / 2, H + 0.5);
  // Broken stones along the top, uneven.
  for (let i = 0; i < 26; i++) {
    const side = i % 4, u = -H + 0.9 + (Math.floor(i / 4) / 6) * (2 * H - 1.8) + rand() * 0.4, h = 0.5 + rand() * 2.2;
    const [x, z] = side === 0 ? [-H - 0.5, u] : side === 1 ? [H + 0.5, u] : side === 2 ? [u, -H - 0.5] : [u, H + 0.5];
    const along = side < 2 ? [0.9, 1.4] : [1.4, 0.9];
    b.add(new THREE.BoxGeometry(along[0], h, along[1]), i % 2 ? '#77726a' : '#625e57', x, WALL_TOP + h / 2 + 0.01, z);
  }

  // --- Ledges, steps, the fallen beam and the belfry floor ------------------------------
  const looks = { floor: ['stone', '#3a3a36'], ledge: ['stone', '#7a766d'], step: ['planks', '#6e5238'], beam: ['bark', '#4d3826'], belfry: ['planks', '#7a5c3e'] };
  for (const l of LEDGES) {
    const [kind, col] = looks[l.look];
    const [x0, y0, z0] = l.min, [x1, y1, z1] = l.max;
    const bottom = l.look === 'floor' ? -3.6 : y0;
    b.as(kind).add(new THREE.BoxGeometry(x1 - x0, y1 - bottom, z1 - z0), col, (x0 + x1) / 2, (y1 + bottom) / 2, (z0 + z1) / 2);
  }
  // Joists under the belfry floor, and posts holding up the steps.
  b.as('bark');
  for (let x = -5.5; x <= 5.5; x += 2.75) b.add(new THREE.BoxGeometry(0.3, 0.4, 5.2), '#3e2d1f', x, 18.7, -4.65);
  for (const [x, z, top] of [[4.7, 4.2, 12], [2.7, 4.7, 12.8]]) b.add(new THREE.BoxGeometry(0.24, top - 0.02, 0.24), '#3e2d1f', x, (top + 0.02) / 2, z); // (standing on the doorway ledge)
  // Mossy stone posts in the flooded floor.
  drawStair(b, STAIR, { stone: '#7a7c74', dark: '#6a6c64', moss: '#55703f' });
  b.as('stone');
  for (const p of POSTS) b.add(new THREE.CylinderGeometry(p.r * 0.92, p.r, p.top - p.bottom, 8), '#6a6c64', p.x, (p.top + p.bottom) / 2, p.z, rand());
  b.as('moss');
  for (const p of POSTS.slice(0, 3)) b.add(new THREE.CylinderGeometry(p.r * 0.7, p.r * 0.8, 0.06, 8), '#4b6040', p.x, p.top + 0.02, p.z);

  // The way in: a heavy door behind the doorway ledge.
  b.as('planks');
  b.add(new THREE.BoxGeometry(2.2, 3.3, 0.16), '#4a3423', 0, 1.67, H - 0.08);
  b.as('plain');
  b.add(new THREE.BoxGeometry(2.5, 0.25, 0.22), '#2c2a2a', 0, 3.42, H - 0.1);
  for (const y of [0.8, 2.5]) b.add(new THREE.BoxGeometry(2.0, 0.1, 0.2), '#2c2a2a', 0, y, H - 0.09);

  // Yokes and a bracket for the bells.
  b.as('bark');
  b.add(new THREE.BoxGeometry(0.3, 0.3, 2.3), '#3e2d1f', BELLS[2].x, BELLS[2].hang + 0.15, H - 1.15);
  b.as('plain');
  b.add(new THREE.BoxGeometry(0.16, 12 - BELLS[0].hang, 0.16), '#2f2c2a', BELLS[0].x, (12 + BELLS[0].hang) / 2, BELLS[0].z);
  b.add(new THREE.BoxGeometry(0.16, 18.9 - BELLS[1].hang, 0.16), '#2f2c2a', BELLS[1].x, (18.9 + BELLS[1].hang) / 2, BELLS[1].z);

  scene.add(b.mesh({}, 'bell tower'));

  // --- Windows: tall slits of pale daylight in the walls ---------------------------------
  const windowMat = new THREE.MeshBasicMaterial({ color: '#a9b7b1', fog: false });
  const windowGeo = new THREE.PlaneGeometry(0.9, 2.6);
  for (const [x, y, z, ry] of [[-H + 0.02, 9, -1, Math.PI / 2], [H - 0.02, 16, 1, -Math.PI / 2], [0, 21, -H + 0.02, 0], [-3.5, 8, H - 0.02, Math.PI], [3, 3, -H + 0.02, 0]]) {
    const w = new THREE.Mesh(windowGeo, windowMat);
    w.position.set(x, y, z);
    w.rotation.y = ry;
    scene.add(w);
  }

  // --- Each bell's mark round the walls, glowing in its colour ---------------------------
  for (const bell of BELLS) {
    const m = glow(bell.colour, 1.1), y = bell.level;
    for (const [w, d, x, z] of [[0.04, 2 * H, -H + 0.03, 0], [0.04, 2 * H, H - 0.03, 0], [2 * H - 0.1, 0.04, 0, -H + 0.03], [2 * H - 0.1, 0.04, 0, H - 0.03]]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), m);
      strip.position.set(x, y, z);
      scene.add(strip);
    }
  }

  // --- The bells, and their ropes ----------------------------------------------------------
  const bronze = mat('#9a6b2f', { metalness: 0.75, roughness: 0.35 });
  const profile = [[0.05, 0], [0.42, -0.05], [0.5, -0.3], [0.56, -0.75], [0.72, -1.05], [0.78, -1.2], [0.7, -1.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const bellGeo = new THREE.LatheGeometry(profile, 20);
  const bells = BELLS.map((bell) => {
    const g = new THREE.Group();
    g.position.set(bell.x, bell.hang, bell.z);
    const shell = new THREE.Mesh(bellGeo, new THREE.MeshStandardMaterial({ color: '#9a6b2f', metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide }));
    shell.castShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.04, 6, 24).rotateX(Math.PI / 2).translate(0, -0.78, 0), glow(bell.colour, 1.4));
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6).translate(0, -1.05, 0), mat('#3a2c22'));
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.05, 6, 12).translate(0, 0.08, 0), bronze);
    g.add(shell, band, clapper, crown);
    // The rope: from inside the bell down to just above its ledge, with a coloured tuft to grab.
    const len = bell.hang - 1.1 - (bell.ledge + 0.35);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 5).translate(0, -1.1 - len / 2, 0), mat('#c7b48a'));
    const tuft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.45, 8).translate(0, -1.1 - len + 0.9, 0), mat(bell.colour, { emissive: bell.colour, emissiveIntensity: 0.6 }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)'), color: bell.colour, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true }));
    halo.scale.setScalar(1.4);
    halo.position.y = -1.1 - len + 0.9;
    g.add(rope, tuft, halo);
    scene.add(g);
    return { g, halo, swing: 0, t: 0 };
  });

  // --- Water ---------------------------------------------------------------------------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2 * H, 2 * H).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#203430', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.88 }));
  scene.add(water);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#cfe3dc', transparent: true, opacity: 0, depthWrite: false });
  const ripples = Array.from({ length: 8 }, () => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 24).rotateX(-Math.PI / 2), ringMat.clone());
    r.visible = false;
    scene.add(r);
    return { r, age: 1 };
  });
  let nextRipple = 0;

  // --- Barrels ---------------------------------------------------------------------------------
  const bb = new Batch().as('planks');
  bb.add(new THREE.CylinderGeometry(BARREL.r * 0.9, BARREL.r * 0.9, BARREL.h, 14).translate(0, -BARREL.h / 2, 0), '#7a5232');
  bb.add(new THREE.CylinderGeometry(BARREL.r, BARREL.r * 0.9, BARREL.h * 0.3, 14).translate(0, -BARREL.h * 0.35, 0), '#835a37');
  bb.as('plain');
  for (const y of [-0.12, -BARREL.h + 0.12]) bb.add(new THREE.CylinderGeometry(BARREL.r * 0.93, BARREL.r * 0.93, 0.07, 14).translate(0, y, 0), '#38332e');
  const barrelMesh = bb.mesh({}, 'barrel');
  const barrels = [0, 1].map(() => { const m = barrelMesh.clone(); scene.add(m); return m; });

  // --- Torches on the walls --------------------------------------------------------------------
  const torch = (x, y, z) => {
    const t = new THREE.Group();
    t.position.set(x, y, z);
    t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.5, 6), mat('#2f2c2a')));
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 1.6, 1).translate(0, 0.35, 0), glow('#ffb347', 4));
    t.add(f);
    const light = new THREE.PointLight('#ffa860', 9, 14, 1.4);
    light.position.y = 0.5;
    t.add(light);
    scene.add(t);
    return { f, light };
  };
  const torches = [torch(-3, 1.6, H - 0.2), torch(H - 0.2, 14.2, -2.5)];

  // --- The great lantern at the top, and the secret ember ---------------------------------------
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.position.set(LANTERN.x, LANTERN.y, LANTERN.z); scene.add(l); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(LANTERN.x, LANTERN.y + 6.4, LANTERN.z);
  scene.add(finishLight);
  const secret = emberMesh('#ff5a3a');
  secret.position.set(SECRET.x, SECRET.y, SECRET.z);
  scene.add(secret);

  // --- Coins ---------------------------------------------------------------------------------------
  const coins = COINS.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });

  // --- The eel: a dark, rippling body just under the surface, its back fin and yellow eyes above ----------
  const SEGS = 12, GAP = EEL.length / SEGS;
  const eelSkin = mat('#3d5a34', { roughness: 0.3, metalness: 0.15 }), eelFin = mat('#7a8a48', { roughness: 0.6 });
  const eyeMat = glow('#ffd23a', 2.2);
  const segs = Array.from({ length: SEGS }, (_, k) => {
    const g = new THREE.Group(), r = 0.38 * (k === 0 ? 1.05 : 1 - (k / SEGS) * 0.75);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), eelSkin);
    body.scale.set(r, r * 0.85, GAP * 0.95);
    g.add(body);
    if (k > 0 && k < SEGS - 2) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34 * (1 - k / SEGS), GAP * 1.05), eelFin);
      fin.position.y = r * 0.8;
      g.add(fin);
    }
    if (k === 0) {
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeMat);
        eye.position.set(side * 0.21, 0.24, -0.2);
        g.add(eye);
      }
    }
    g.userData.r = r;
    scene.add(g);
    return g;
  });
  const eelPts = segs.map(() => ({ x: 0, z: 0 }));
  let eelReady = false, eelRipple = 0;

  const view = {
    scene,
    sun,
    coins,
    update(t, dt, sim, eel) {
      if (eel) {
        // Each bit of the body follows the one in front of it, a fixed gap behind.
        if (!eelReady) { eelPts.forEach((p, k) => { p.x = eel.x + Math.sin(eel.yaw) * GAP * k; p.z = eel.z + Math.cos(eel.yaw) * GAP * k; }); eelReady = true; }
        eelPts[0].x = eel.x; eelPts[0].z = eel.z;
        for (let k = 1; k < SEGS; k++) {
          const a = eelPts[k - 1], p = eelPts[k], dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1e-6;
          if (d > GAP) { p.x = a.x + (dx / d) * GAP; p.z = a.z + (dz / d) * GAP; }
        }
        const fast = eel.hunting ? 13 : 8;
        segs.forEach((g, k) => {
          const a = eelPts[Math.max(0, k - 1)], p = eelPts[k], b = eelPts[Math.min(SEGS - 1, k + 1)];
          const yaw = Math.atan2(b.x - a.x, b.z - a.z) || eel.yaw, wig = Math.sin(t * fast - k * 0.8) * 0.12 * Math.min(1, k / 3);
          g.position.set(p.x + Math.cos(yaw) * wig, sim.water - 0.07, p.z - Math.sin(yaw) * wig);
          g.rotation.y = yaw;
        });
        eyeMat.emissiveIntensity = eel.hunting ? 4 : 2;
        if ((eelRipple -= dt) <= 0) { eelRipple = eel.hunting ? 0.25 : 0.5; view.splash(eel.x, eel.z); }
      }
      water.position.y = sim.water;
      sim.barrels.forEach((s, i) => barrels[i].position.set(s.x, s.top + Math.sin(t * 1.7 + i) * 0.02, s.z));
      bells.forEach((bl, i) => {
        bl.t += dt;
        bl.swing *= Math.exp(-dt * 0.9);
        bl.g.rotation.x = bl.swing * Math.sin(bl.t * 5.5);
        bl.g.rotation.z = bl.swing * 0.4 * Math.sin(bl.t * 4.1);
        // The tuft glows while ringing it would change something.
        const live = sim.target !== BELLS[i].level;
        bl.halo.material.opacity = live ? 0.55 + Math.sin(t * 4 + i) * 0.25 : 0.12;
      });
      coins.forEach((m, i) => { if (m.visible) m.rotation.y = t * 2.4 + i; });
      for (const p of ripples) {
        if (!p.r.visible) continue;
        p.age += dt;
        p.r.position.y = sim.water + 0.02;
        p.r.scale.setScalar(0.3 + p.age * 1.6);
        p.r.material.opacity = Math.max(0, 0.45 * (1 - p.age / 1.2));
        if (p.age > 1.2) p.r.visible = false;
      }
      for (const tc of torches) { const k = 0.9 + Math.sin(t * 11 + tc.light.position.x) * 0.06 + Math.sin(t * 17) * 0.04; tc.f.scale.set(1, k, 1); tc.light.intensity = 9 * k; }
      if (secret.visible) { secret.userData.spin(t); secret.position.y = SECRET.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
    },
    /** A ring spreading out on the water where she swims. */
    splash(x, z) {
      const p = ripples[nextRipple++ % ripples.length];
      p.age = 0;
      p.r.visible = true;
      p.r.position.set(x, water.position.y + 0.02, z);
    },
    ring(i) { bells[i].swing = 0.28; bells[i].t = 0; },
    setCleared(c) { this.cleared = c; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: '#76807b', density: 0.02, hemi: ['#d9e2dc', '#3a403a', 1.25], sun: ['#fff1d6', 1.9], water: '#2c4a44', exposure: 1.0 }
        : { fog: BELL_FOG, density: 0.03, hemi: ['#5a6a80', '#161c1a', 0.75], sun: ['#9fb2e2', 0.5], water: '#16241f', exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.6 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(8, 60, 5).normalize(); // high overhead, so it shines down inside the tower
      water.material.color.set(p.water);
      return p.exposure;
    },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      eelReady = false;
      for (const m of coins) m.visible = true;
      for (const bl of bells) bl.swing = 0;
      for (const p of ripples) p.r.visible = false;
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
    },
  };
  return view;
}
