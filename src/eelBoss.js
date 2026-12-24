// What the Great Eel looks like: draws eelWorld.js. A black pool deep in the swamp, ringed with a
// boardwalk on stilts; three old bells on posts, three dark lamps at the ends of little piers, the
// swamp's great lantern dark on a rock in the middle, dead trees and reeds all round in the fog.
// And the eel: long, dark, trailing fog, pale eyes. Freed, it shines silver.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { WATER, BOTTOM, RING, POOL_R, ROCK, PIER, STATIONS, STRIKE, eelSolids } from './eelWorld.js';

export const EEL_FOG = '#46564a';
const SEGS = 18, GAP = 0.55; // the eel's body: how many pieces, how far apart along its trail

/** An old bell on a post with a crossbar, its rope hanging down to the boardwalk. */
function bellPost() {
  const g = new THREE.Group(), wood = mat('#4a3a2a', { roughness: 0.9 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 4.4, 7).translate(0, RING.top + 2.2 - 0.6, 0), wood));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.16).translate(0.55, RING.top + 3.6, 0), wood));
  const swing = new THREE.Group();
  swing.position.set(1.05, RING.top + 3.5, 0);
  const pts = [[0, 0], [0.18, -0.05], [0.26, -0.3], [0.32, -0.6], [0.4, -0.72], [0.38, -0.76], [0, -0.7]].map(([x, y]) => new THREE.Vector2(x, y));
  swing.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 12), mat('#7a6236', { metalness: 0.6, roughness: 0.45 })));
  swing.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 4).translate(0, -1.75, 0), mat('#b8a072')));
  g.add(swing);
  g.userData.swing = swing;
  return g;
}

/** A lamp on a post: dark, or lit. */
function lamp() {
  const g = new THREE.Group(), iron = mat('#2a2826', { metalness: 0.5, roughness: 0.6 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.4, 6).translate(0, RING.top + 1.2, 0), iron));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5).translate(0, RING.top + 2.42, 0), iron));
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 6, 1, true).translate(0, RING.top + 2.7, 0), mat('#3a3630', { metalness: 0.4, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
  g.add(cage);
  g.add(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.3, 6).translate(0, RING.top + 3.1, 0), iron));
  const fire = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6).scale(1, 1.5, 1).translate(0, 0.15, 0), glow('#ffc060', 4));
  fire.position.y = RING.top + 2.55; // (flickering from its base, not bobbing)
  fire.visible = false;
  g.add(fire);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,210,140,0.9)', 'rgba(255,160,60,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  halo.position.y = RING.top + 2.7;
  halo.scale.setScalar(2.6);
  halo.visible = false;
  g.add(halo);
  const light = new THREE.PointLight('#ffb060', 0, 14, 1.4);
  light.position.y = RING.top + 2.8;
  g.add(light);
  g.userData = {
    lit: false,
    set(on) { this.lit = on; fire.visible = halo.visible = on; light.intensity = on ? 18 : 0; },
    tick(t) { if (this.lit) { fire.scale.y = 0.9 + Math.sin(t * 13 + g.position.x) * 0.1; light.intensity = 18 * (0.92 + Math.sin(t * 9) * 0.08); } },
  };
  return g;
}

export function buildEelBoss() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(EEL_FOG, 0.032);
  scene.background = new THREE.Color(EEL_FOG);
  const rand = seeded(907), b = new Batch();
  const hemi = new THREE.HemisphereLight('#c8d8c4', '#24301c', 1.5);
  scene.add(hemi);
  const sun = sunLight(scene);

  // --- The water: black and still, a little sheen; mud and reeds round its edge -------------------
  const water = new THREE.Mesh(new THREE.CircleGeometry(70, 48).rotateX(-Math.PI / 2), mat('#18241e', { roughness: 0.12, metalness: 0.35 }));
  water.position.y = WATER;
  scene.add(water);
  b.as('earth').add(new THREE.CylinderGeometry(POOL_R + 40, POOL_R + 40, 1, 40, 1, false).translate(0, BOTTOM - 0.5, 0), '#1e2418');
  // (a muddy bank round the pool, just breaking the surface, then the swamp's hummocks beyond)
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + rand() * 0.1, r = POOL_R + 1.5 + rand() * 3;
    b.add(new THREE.DodecahedronGeometry(2.2 + rand() * 1.4, 0).scale(1, 0.25, 1), ['#3a3a26', '#34361f', '#40402a'][i % 3], Math.cos(a) * r, WATER - 0.25 + (i % 5) * 0.023, Math.sin(a) * r, rand() * 6);
  }
  // Reeds in clumps on the bank.
  b.as('plain');
  for (let i = 0; i < 160; i++) {
    const a = rand() * Math.PI * 2, r = POOL_R + 0.8 + rand() * 6, h = 1 + rand() * 1.4;
    b.add(new THREE.ConeGeometry(0.05, h, 3).translate(0, h / 2, 0).rotateX((rand() - 0.5) * 0.3), ['#5a6a3a', '#6a7444', '#4a5a30'][i % 3], Math.cos(a) * r, WATER - 0.1, Math.sin(a) * r, rand() * 6);
  }
  // Dead trees, leaning out over the water, grey in the fog.
  b.as('bark');
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rand() * 0.3, r = POOL_R + 4 + rand() * 7, h = 7 + rand() * 6, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const lean = new THREE.CylinderGeometry(0.16, 0.42, h, 6).translate(0, h / 2, 0).rotateZ(0.12 + rand() * 0.15);
    b.add(lean, ['#4a4438', '#3c382e', '#54493a'][i % 3], x, WATER - 0.4, z, a + Math.PI);
    for (let k = 0; k < 3; k++) b.add(new THREE.CylinderGeometry(0.04, 0.1, 2.4, 4).translate(0, 1.2, 0).rotateZ(0.9 + rand() * 0.5), '#3e382e', x - Math.cos(a) * (h * 0.15), WATER + h * (0.55 + k * 0.12), z - Math.sin(a) * (h * 0.15), rand() * 6);
  }

  // --- The boardwalk, its piers, and the stilts under them ---------------------------------------
  const solids = eelSolids();
  b.as('planks');
  for (const [i, s] of solids.entries()) {
    if (s.look === 'deck' || s.look === 'pier') {
      const [x0, y0, z0] = s.min, [x1, y1, z1] = s.max, w = x1 - x0, d = z1 - z0, lift = s.look === 'pier' ? -0.03 : (i % 2) * 0.012;
      const c = Math.cos(s.yaw), sn = Math.sin(s.yaw), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const px = s.o[0] + cx * c + cz * sn, pz = s.o[1] - cx * sn + cz * c;
      b.add(new THREE.BoxGeometry(w, y1 - y0, d).translate(0, -(y1 - y0) / 2, 0), s.look === 'pier' ? '#6e5a40' : '#7a6448', px, y1 + lift, pz, s.yaw);
      // (stilts: a pair at each end, down into the water)
      b.as('bark');
      for (const [lx, lz] of [[x0 + 0.15, z0 + 0.3], [x1 - 0.15, z0 + 0.3]]) {
        const sx = s.o[0] + lx * c + lz * sn, sz = s.o[1] - lx * sn + lz * c;
        b.add(new THREE.CylinderGeometry(0.1, 0.12, y0 - BOTTOM + 0.1, 5).translate(0, (y0 - BOTTOM) / 2 + BOTTOM - y0, 0), '#3a2c20', sx, y0 - 0.02 - (i % 3) * 0.01, sz);
      }
      b.as('planks');
    } else if (s.look === 'pierEnd') {
      b.add(new THREE.CylinderGeometry(s.r, s.r, s.top - s.bottom, 12).translate(0, -(s.top - s.bottom) / 2, 0), '#6a5640', s.x, s.top - 0.015, s.z);
      b.as('bark').add(new THREE.CylinderGeometry(0.14, 0.16, s.top - BOTTOM, 6).translate(0, -(s.top - BOTTOM) / 2, 0), '#3a2c20', s.x + 0.7, s.bottom - 0.01, s.z + 0.4);
      b.as('planks');
    }
  }
  // Low rails along the boardwalk's outer edge (not the inner: she looks in across the pool).
  b.as('bark');
  for (let i = 0; i < RING.segs; i++) {
    const a = (i / RING.segs) * Math.PI * 2, r = RING.r + RING.half - 0.1;
    b.add(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 5).translate(0, 0.45, 0), '#4a3a2a', Math.cos(a) * r, RING.top - 0.02, Math.sin(a) * r);
  }

  // --- The rock in the middle, and the great lantern on it ---------------------------------------
  b.as('stone').add(new THREE.CylinderGeometry(ROCK.r * 0.92, ROCK.r * 1.15, ROCK.top - BOTTOM, 9).translate(0, (ROCK.top + BOTTOM) / 2, 0), '#4a4a42', 0, 0, 0, 0.3);
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * Math.PI * 2;
    b.add(new THREE.DodecahedronGeometry(0.7 + (j % 3) * 0.15, 0).scale(1, 0.7, 1), ['#52524a', '#44443c', '#5a5a50'][j % 3], Math.cos(a) * (ROCK.r + 0.1), WATER + 0.1 + (j % 4) * 0.07, Math.sin(a) * (ROCK.r + 0.1), a);
  }
  scene.add(b.mesh({}, 'great eel'));
  const dark = greatLantern(false), lit = greatLantern(true);
  for (const g of [dark, lit]) { g.position.set(0, ROCK.top, 0); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 50, 1.3);
  finishLight.position.set(0, ROCK.top + 6.4, 0);
  scene.add(finishLight);

  // --- The bells and the lamps ----------------------------------------------------------------------
  const bells = STATIONS.map((st) => {
    const g = bellPost();
    // (the post just inside the boardwalk's inner edge, in the water; the bell hangs out over the boards)
    const r = RING.r - RING.half - 0.25;
    g.position.set(Math.cos(st.bell.a) * r, 0, Math.sin(st.bell.a) * r);
    g.rotation.y = -st.bell.a + Math.PI;
    scene.add(g);
    return { g, swing: 0 };
  });
  const lamps = STATIONS.map((st) => { const g = lamp(); g.position.set(st.lamp.x, 0, st.lamp.z); scene.add(g); return g; });

  // --- Fog: drifting over the pool, wrapped round the bells while they're muffled -------------------
  const fogMat = new THREE.SpriteMaterial({ map: softDot('rgba(200,214,204,0.55)', 'rgba(200,214,204,0)'), depthWrite: false, transparent: true });
  const drift = Array.from({ length: 40 }, (_, i) => {
    const s = new THREE.Sprite(fogMat.clone());
    s.userData = { a: rand() * Math.PI * 2, r: 2 + rand() * (POOL_R - 2), y: 0.4 + rand() * 1.6, sp: 0.03 + rand() * 0.05 };
    s.scale.setScalar(4 + rand() * 4);
    scene.add(s);
    return s;
  });
  const muffle = STATIONS.map((st) => Array.from({ length: 5 }, (_, i) => {
    const s = new THREE.Sprite(fogMat.clone());
    s.userData = { a: (i / 5) * Math.PI * 2 };
    s.scale.setScalar(1.4);
    scene.add(s);
    return s;
  }));

  // --- The eel: a chain of pieces following its head along a trail -----------------------------------
  const skin = mat('#1e2c26', { roughness: 0.35, metalness: 0.2, emissive: '#0c1612', emissiveIntensity: 0.4 });
  const belly = mat('#3a4a3a', { roughness: 0.5 });
  const finMatFrill = mat('#2e4236', { roughness: 0.6 });
  const eel = new THREE.Group();
  scene.add(eel);
  const parts = Array.from({ length: SEGS }, (_, i) => {
    if (i === 0) return eel.add(new THREE.Group()).children.at(-1); // (the head, below)
    const k = i / (SEGS - 1), r = 0.55 * (1 - k * 0.75) + 0.08;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8).scale(1, 0.85, 1.4), i % 4 === 3 ? belly : skin);
    eel.add(m);
    return m;
  });
  // Its head (facing -z): a long flat skull and snout, a lower jaw that drops open to strike,
  // teeth, big pale eyes under heavy brows, and ragged frills of gill behind.
  const head = parts[0], mouthMat = mat('#101814', { roughness: 0.8 }), toothMat = mat('#e8e4d0', { roughness: 0.4 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10).scale(1, 0.62, 1.5).translate(0, 0.08, -0.2), skin);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8).scale(1, 0.55, 1.4).translate(0, 0.04, -0.95), skin);
  head.add(skull, snout);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8).scale(0.9, 0.3, 1.5).translate(0, -0.08, -0.6), mouthMat); // (inside: seen when it gapes)
  head.add(mouth);
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.08, 0.1); // (hinged at the back)
  jaw.add(new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.5, 1.7).translate(0, 0.02, -0.65), belly));
  head.add(jaw);
  for (let i = 0; i < 6; i++) {
    for (const side of [-1, 1]) {
      const z = -0.3 - i * 0.17, x = side * (0.36 - i * 0.035);
      const up = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 5).rotateX(Math.PI), toothMat);
      up.position.set(x, -0.1, z);
      head.add(up);
      const lo = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.13, 5), toothMat);
      lo.position.set(x * 0.92, 0.07, z - 0.08);
      jaw.add(lo);
    }
  }
  const eyeMat = glow('#d8ffe0', 3), pupil = mat('#0a100c');
  for (const side of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), eyeMat);
    e.position.set(side * 0.4, 0.26, -0.55);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6).scale(0.5, 1.4, 0.5), pupil);
    pu.position.set(side * 0.13, 0, -0.04);
    e.add(pu);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.2), skin);
    brow.position.set(side * 0.38, 0.4, -0.55);
    brow.rotation.z = side * 0.35;
    head.add(e, brow);
    // (gill frills: three ragged fins fanning out behind the head)
    for (let k = 0; k < 3; k++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 4).scale(0.35, 1, 1).rotateZ(side * (1.1 + k * 0.35)), finMatFrill);
      f.position.set(side * 0.55, 0.05 + k * 0.08, 0.35 + k * 0.1);
      head.add(f);
    }
  }
  // Dazed: a ring of little stars spinning round over its head.
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.07 : 0.17; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02);
  const starMat = glow('#ffe060', 2.5);
  const stars = new THREE.Group();
  for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(starGeo, starMat); st.userData.a = (i / 6) * Math.PI * 2; stars.add(st); }
  stars.visible = false;
  scene.add(stars);
  // (a fin along its back)
  const finMat = mat('#2a3a30', { side: THREE.DoubleSide, roughness: 0.6 });
  for (let i = 2; i < SEGS - 2; i += 2) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.5 * (1 - i / SEGS)).translate(0, 0.45 * (1 - i / SEGS) + 0.2, 0), finMat);
    parts[i].add(f);
  }
  const wisps = Array.from({ length: 14 }, (_, i) => { const s = new THREE.Sprite(fogMat.clone()); s.scale.setScalar(1.6); s.userData = { i }; scene.add(s); return s; });
  const trail = [];

  // The swell where it's about to strike, and the waves.
  const swell = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8fff0', transparent: true, opacity: 0.5, depthWrite: false }));
  swell.visible = false;
  scene.add(swell);
  const waveMat = new THREE.MeshStandardMaterial({ color: '#a8c8ba', transparent: true, opacity: 0.5, roughness: 0.15, depthWrite: false });
  waveMat.side = THREE.DoubleSide;
  // (a wave: a low wall of water rolling outwards, a crest of foam on top)
  const waves = Array.from({ length: 4 }, () => {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), waveMat));
    m.visible = false;
    scene.add(m);
    return m;
  });

  let freedAt = -1;
  const view = {
    scene,
    sun,
    coins: [],
    reset() {
      lamps.forEach((l) => l.userData.set(false));
      lit.visible = false; dark.visible = true; finishLight.intensity = 0;
      skin.color.set('#1e2c26'); skin.emissive.set('#0c1612'); eyeMat.color.set('#d8ffe0'); eyeMat.emissive.set('#d8ffe0');
      eel.visible = true; freedAt = -1; trail.length = 0;
      for (const w of wisps) w.visible = true;
    },
    lightLamp(k) { lamps[k].userData.set(true); },
    ring(k) { bells[k].swing = 1; },
    lightFinish() { lit.visible = true; dark.visible = false; },
    setCleared() {},
    setTime(day) {
      const p = day
        ? { fog: EEL_FOG, density: 0.032, hemi: ['#c8d8c4', '#24301c', 1.5], sun: ['#e8eed8', 1.1], exposure: 1.15 }
        : { fog: '#1a2220', density: 0.04, hemi: ['#7a8aa8', '#141814', 0.9], sun: ['#a9b0e0', 0.35], exposure: 1.2 };
      scene.fog.color.set(p.fog); scene.fog.density = p.density; scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]); hemi.groundColor.set(p.hemi[1]); hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]); sun.intensity = p.sun[1];
      return p;
    },
    update(t, dt, sim) {
      for (const l of lamps) l.userData.tick(t);
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(60, finishLight.intensity + dt * 60); }
      for (const [k, bl] of bells.entries()) {
        bl.swing = Math.max(0, bl.swing - dt * 0.5);
        bl.g.userData.swing.rotation.z = Math.sin(t * 9) * 0.5 * bl.swing;
        // (fog round the bells while they're muffled; the open ones glint)
        const q = sim.lit[k] ? 0 : Math.min(1, sim.quiet / 2);
        for (const s of muffle[k]) {
          s.userData.a += dt * 0.7;
          const r = 0.55;
          s.position.set(bl.g.position.x + Math.cos(s.userData.a) * r, RING.top + 3.1 + Math.sin(s.userData.a * 2) * 0.2, bl.g.position.z + Math.sin(s.userData.a) * r);
          s.material.opacity = 0.9 * q;
        }
      }
      for (const s of drift) {
        s.userData.a += s.userData.sp * dt;
        s.position.set(Math.cos(s.userData.a) * s.userData.r, WATER + s.userData.y, Math.sin(s.userData.a) * s.userData.r);
        s.material.opacity = sim.free ? Math.max(0, s.material.opacity - dt * 0.3) : 0.26;
      }

      // The eel's head, and the body following its trail.
      const hx = sim.x, hz = sim.z, hy = sim.y;
      const last = trail[0];
      if (!last || Math.hypot(hx - last.x, hz - last.z) > 0.05 || Math.abs(hy - last.y) > 0.05) trail.unshift({ x: hx, y: hy, z: hz });
      if (trail.length > 400) trail.length = 400;
      let along = 0, ti = 0;
      for (let i = 0; i < SEGS; i++) {
        const want = i * GAP;
        while (ti < trail.length - 1 && along + Math.hypot(trail[ti + 1].x - trail[ti].x, trail[ti + 1].z - trail[ti].z) < want) {
          along += Math.hypot(trail[ti + 1].x - trail[ti].x, trail[ti + 1].z - trail[ti].z);
          ti++;
        }
        const p = trail[ti] ?? { x: hx, y: hy, z: hz }, q = trail[Math.min(trail.length - 1, ti + 1)] ?? p;
        // (rearing up to strike or thrash: the front of it lifts, the rest stays down in the water)
        const lift = Math.max(0, hy) * Math.max(0, 1 - i / 7), y = Math.min(hy, -0.25) * (i ? 1 : 0) + (i ? lift : hy);
        parts[i].position.set(p.x, i ? Math.max(BOTTOM + 0.5, y + Math.sin(t * 4 - i * 0.6) * 0.06) : hy, p.z);
        parts[i].rotation.y = Math.atan2(p.x - q.x, p.z - q.z) + Math.PI;
      }
      // (rearing to strike, it turns to face out at the boardwalk, jaws first; dazed, it looks at the pier)
      if (sim.state === 'strike' || sim.state === 'warn' || sim.state === 'dazed') head.rotation.y = Math.atan2(hx, hz) + Math.PI;
      head.rotation.x = sim.state === 'strike' ? -0.45 : sim.state === 'dazed' ? 0.15 : 0;
      // (the jaw gapes as it rears to strike, hangs a little slack when dazed)
      const gape = sim.state === 'strike' ? 0.75 : sim.state === 'warn' ? 0.25 : sim.state === 'dazed' ? 0.3 + Math.sin(t * 2) * 0.08 : 0.05;
      jaw.rotation.x += (gape - jaw.rotation.x) * Math.min(1, dt * 12);
      // (dazed: its head lolls, and stars spin round above it)
      if (sim.state === 'dazed') head.rotation.z = Math.sin(t * 2.4) * 0.25; else head.rotation.z = 0;
      stars.visible = sim.state === 'dazed';
      if (stars.visible) {
        const hp = head.position;
        stars.position.set(hp.x, Math.max(hp.y, WATER) + 1.15, hp.z);
        stars.children.forEach((st, i) => {
          const a = st.userData.a + t * 2.6;
          st.position.set(Math.cos(a) * 0.75, Math.sin(t * 5 + i) * 0.08, Math.sin(a) * 0.75);
          st.rotation.set(0, -a + t * 3, Math.sin(t * 4 + i) * 0.3);
        });
      }
      // (fog streaming off its head and back: less with each lamp, none once free)
      const fogK = sim.free ? 0 : 1 - sim.lamps / 3.5;
      wisps.forEach((s, i) => {
        const p = parts[Math.min(SEGS - 1, (i * 3) % SEGS)].position;
        s.position.set(p.x + Math.sin(t * 2 + i) * 0.3, Math.max(WATER + 0.3, p.y + 0.5 + ((t * 0.8 + i * 0.3) % 1.4)), p.z + Math.cos(t * 2 + i) * 0.3);
        s.material.opacity = 0.55 * fogK * (1 - ((t * 0.8 + i * 0.3) % 1.4) / 1.4);
      });
      if (sim.state === 'hurt') skin.emissive.set('#3a4a40').multiplyScalar(0.5 + Math.abs(Math.sin(t * 9)) * 0.5);
      else if (!sim.free) skin.emissive.set('#0c1612');

      // Freed: it shines silver, circles once, and slips away under the water.
      if (sim.free) {
        if (freedAt < 0) { freedAt = t; skin.color.set('#b8ccd4'); skin.emissive.set('#3a5a6a'); eyeMat.color.set('#ffd890'); eyeMat.emissive.set('#ffb860'); }
        const k = t - freedAt;
        if (k > 6) eel.visible = false;
      }

      // The swell before a strike.
      if (sim.state === 'warn' && sim.at) {
        const ph = sim.phase, k = Math.min(1, sim.t / ph.warn);
        swell.visible = true;
        swell.position.set(sim.at.x, RING.top + 0.04, sim.at.z); // (on the boards, where it'll come down)
        swell.scale.setScalar(STRIKE.r * (0.5 + k * 0.8) * (1 + Math.sin(t * 20) * 0.04));
        swell.material.opacity = 0.25 + k * 0.5;
      } else swell.visible = false;
      waves.forEach((m, i) => {
        const w = sim.waves[i];
        m.visible = !!w;
        if (w) { m.position.set(0, WATER - 0.1, 0); m.scale.set(w.r, RING.top + 0.45, w.r); }
      });
    },
  };
  return view;
}
