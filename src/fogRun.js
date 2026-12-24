// What the Fog Chase looks like: an old path through the deepest part of the Gloomwood, three lanes
// wide, between giant trees; fallen logs, roots, bog holes, low boughs and rings of glowing
// toadstools on it, and behind Wren a great bank of fog rolling after her. Draws a run built by
// runner.js; the path runs from z = 0 towards -z.
import * as THREE from 'three';
import { Batch, seeded, glow, softDot, canvasTexture, flameCoin, emberMesh, mat } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { giantTree } from './forest.js';

const HALF = 3.2; // half the path's width

export function buildFogRun(dash) {
  const scene = new THREE.Scene(), rand = seeded(71), b = new Batch(), updates = [];
  const end = -dash.length, far = end - 40, mid = (30 + far) / 2, L = dash.length + 80;
  scene.fog = new THREE.FogExp2('#5a6a64', 0.035);
  scene.background = new THREE.Color('#5a6a64');
  const hemi = new THREE.HemisphereLight('#c8dcd0', '#2a2a22', 1.4);
  scene.add(hemi);
  const sun = sunLight(scene);
  sun.intensity = 0.8;

  // --- The path: dark earth and leaf litter, mossy edges ---------------------------------------
  const litter = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#4a3e30'; g.fillRect(0, 0, w, h);
    const r2 = seeded(5);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = ['#5e4a34', '#6a5236', '#3e3428', '#74603e', '#4e5a3a'][Math.floor(r2() * 5)];
      g.beginPath(); g.ellipse(r2() * w, r2() * h, 3 + r2() * 6, 2 + r2() * 3, r2() * 6, 0, Math.PI * 2); g.fill();
    }
  });
  litter.wrapS = litter.wrapT = THREE.RepeatWrapping;
  litter.repeat.set(2, L / 8);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 1, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: litter, roughness: 1 }));
  path.position.set(0, 0, mid);
  path.receiveShadow = true;
  scene.add(path);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#34402e', roughness: 1 }));
  floor.position.set(0, -0.03, mid);
  scene.add(floor);

  // --- Giant trees either side, ferns and roots between ------------------------------------------
  let n = 0;
  for (let z = 26; z > far; z -= 7 + rand() * 4) {
    for (const side of [-1, 1]) {
      const r = 1.3 + rand() * 0.7, x = side * (HALF + 3.2 + r + rand() * 3);
      giantTree(b, rand, x, -0.1 - (n++ % 5) * 0.07, z + (rand() - 0.5) * 3, r, 20 + rand() * 6);
      // (and more behind, further off in the gloom)
      if (rand() < 0.7) giantTree(b, rand, side * (HALF + 14 + rand() * 8), -0.12 - (n++ % 5) * 0.07, z + rand() * 4, 1.4 + rand() * 0.8, 22);
    }
  }
  b.as('leaves');
  for (let z = 24; z > far; z -= 1.2 + rand()) {
    for (const side of [-1, 1]) {
      const x = side * (HALF + 0.9 + rand() * 2);
      for (let k = 0; k < 4; k++) b.add(new THREE.ConeGeometry(0.12, 0.9 + rand() * 0.4, 3).rotateZ((k - 1.5) * 0.5).translate(0, 0.4, 0), ['#4e6a3e', '#5a7646', '#44603a'][k % 3], x, 0, z, rand() * 6);
    }
  }

  // --- Things on the path -------------------------------------------------------------------------
  const ringMat = glow('#b8f0c8', 2.2), bogMat = new THREE.MeshStandardMaterial({ color: '#1e2a26', roughness: 0.15, metalness: 0.2 });
  const rings = [];
  for (const t of dash.things) {
    const z = (t.near + t.far) / 2, len = t.near - t.far;
    if (t.kind === 'L') {
      b.as('bark').add(new THREE.CylinderGeometry(0.36, 0.4, 1.7, 9).rotateZ(Math.PI / 2).translate(0, 0.36, 0), '#4e3e2e', t.x, 0, z, (rand() - 0.5) * 0.2);
      b.as('moss').add(new THREE.BoxGeometry(1.2, 0.08, 0.3).translate(0, 0.74, 0), '#5e7a46', t.x, 0, z, (rand() - 0.5) * 0.2);
    } else if (t.kind === 'T') {
      // A great root arching up out of the path, or a young trunk.
      b.as('bark').add(new THREE.CylinderGeometry(0.4, 0.62, 3.2, 8).translate(0, 1.6, 0), '#463a30', t.x, 0, z, rand() * 6);
      b.add(new THREE.TorusGeometry(0.7, 0.22, 6, 10, Math.PI).translate(0, 0, 0), '#3e342c', t.x, 0.05, z + 0.1, Math.PI / 2 + (rand() - 0.5) * 0.4);
    } else if (t.kind === 'U') {
      // A low bough, sagging across the lane at head height.
      b.as('bark').add(new THREE.CylinderGeometry(0.16, 0.22, 2.4, 7).rotateZ(Math.PI / 2 + 0.06).translate(0, 1.25, 0), '#4a3e34', t.x, 0, z);
      b.as('moss').add(new THREE.ConeGeometry(0.1, 0.5, 4).rotateX(Math.PI).translate(0.3, 0.92, 0), '#6a7a5a', t.x, 0, z);
      b.add(new THREE.ConeGeometry(0.1, 0.4, 4).rotateX(Math.PI).translate(-0.45, 0.96, 0), '#6a7a5a', t.x, 0, z);
    } else if (t.kind === 'B') {
      // A ring of glowing toadstools.
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2, x = t.x + Math.cos(a) * 0.6, zz = z + Math.sin(a) * len * 0.35;
        b.as('plain').add(new THREE.CylinderGeometry(0.04, 0.05, 0.22, 5).translate(0, 0.11, 0), '#d8d0c0', x, 0, zz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1), ringMat);
        cap.position.set(x, 0.21, zz);
        scene.add(cap);
      }
      const r = new THREE.Mesh(new THREE.CircleGeometry(0.75, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot('rgba(190,255,210,0.7)', 'rgba(190,255,210,0)'), transparent: true, depthWrite: false }));
      r.scale.set(1, 1, len / 1.5);
      r.position.set(t.x, 0.02, z);
      scene.add(r);
      rings.push(r);
    } else if (t.kind === 'P') {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale(0.95, 1, len / 2), bogMat);
      m.position.set(t.x, 0.015, z);
      scene.add(m);
      b.as('leaves').add(new THREE.ConeGeometry(0.06, 0.8, 3).translate(0, 0.4, 0), '#5a6a3e', t.x + 0.8, 0, z, 0);
    }
  }
  updates.push((t) => { for (const r of rings) r.material.opacity = 0.6 + Math.sin(t * 3) * 0.3; });

  // --- The fog: a great bank of it behind her, rolling and churning -----------------------------------
  const fogTex = softDot('rgba(200,212,206,0.95)', 'rgba(170,184,178,0)'), darkTex = softDot('rgba(70,80,82,0.9)', 'rgba(70,80,82,0)');
  const bank = new THREE.Group();
  const puffs = Array.from({ length: 34 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 3 ? fogTex : darkTex, depthWrite: false, transparent: true, opacity: 0.85 }));
    bank.add(s);
    return { s, x: ((i * 0.618) % 1) * 9 - 4.5, y: 0.5 + ((i * 0.37) % 1) * 5, z: ((i * 0.29) % 1) * 5, size: 3 + ((i * 0.53) % 1) * 3.5, ph: i };
  });
  scene.add(bank);
  // (tendrils reaching ahead along the ground)
  const tendrils = Array.from({ length: 8 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, depthWrite: false, transparent: true, opacity: 0.5 }));
    scene.add(s);
    return { s, x: (i - 3.5) * 1.1, ph: i * 0.8 };
  });

  // --- Coins, the secret ember on its bough, and the lantern at the end -----------------------------
  const coins = dash.coins.map((c) => { const m = flameCoin(); m.position.set(c.x, c.y, c.z); scene.add(m); return m; });
  const secret = emberMesh('#ff5a3a');
  secret.position.set(dash.secret.x, dash.secret.y, dash.secret.z);
  scene.add(secret);
  // The secret's perches: great flat boughs of an old tree beside the path, one above another,
  // reaching out over it, the ember on the top one.
  const side = Math.sign(dash.secret.x) || 1, P = dash.perches;
  if (P.length) {
    const z0 = P[0].near, z1 = P.at(-1).far, trunkX = side * (HALF + 3.2), h = P.at(-1).top + 6;
    for (const [k, zz] of [[0, z0 - 3], [1, (z0 + z1) / 2], [2, z1 + 3]]) b.as('bark').add(new THREE.CylinderGeometry(0.9, 1.4, h, 8).translate(0, h / 2 - 1, 0), '#3e332b', trunkX + side * k * 0.6, 0, zz, k);
    for (const p of P) {
      const zc = (p.near + p.far) / 2, len = p.near - p.far, inner = side * (Math.abs(p.x) - 0.9);
      b.as('bark').add(new THREE.BoxGeometry(1.7, 0.4, len), '#463a30', p.x, p.top - 0.2, zc);
      b.add(new THREE.BoxGeometry(Math.abs(trunkX - inner), 0.45, 1.1), '#463a30', (inner + trunkX) / 2, p.top - 0.3, zc);
      b.as('moss').add(new THREE.BoxGeometry(1.4, 0.06, len * 0.8), '#3d5236', p.x, p.top + 0.02, zc);
      b.as('leaves').add(new THREE.DodecahedronGeometry(1, 0).scale(1.6, 0.5, 1.6), '#2e3e30', p.x + side * 1.9, p.top + 2.0, zc, p.top); // (out over the trunk side, clear of the way up)
    }
  }
  b.as('plain');
  scene.add(b.mesh({}, 'fog chase'));
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.scale.setScalar(0.65); l.position.set(0, 0, end - 6); scene.add(l); }
  lit.visible = false;
  const line = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  line.position.set(0, 0.03, end);
  scene.add(line);
  const endLight = new THREE.PointLight('#ffb062', 0, 30, 1.3);
  endLight.position.set(0, 4, end - 6);
  scene.add(endLight);

  let cleared = false, day = true;
  const look = () => {
    const fog = day ? '#5a6a64' : '#1c2226';
    scene.fog.color.set(fog);
    scene.background.set(fog);
    scene.fog.density = cleared ? 0.028 : 0.035;
    hemi.color.set(day ? '#c8dcd0' : '#7a8ab0');
    hemi.intensity = day ? 1.4 : 1.0;
    sun.intensity = day ? 0.8 : 0.3;
  };
  look();
  return {
    scene,
    coins,
    sun,
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      // The fog bank, sim.gap behind her, churning.
      const fz = sim.z + sim.gap + 1;
      bank.position.set(0, 0, fz);
      for (const p of puffs) {
        p.s.position.set(p.x + Math.sin(t * 0.7 + p.ph) * 0.6, p.y + Math.sin(t * 0.9 + p.ph * 1.3) * 0.4, p.z);
        p.s.scale.setScalar(p.size * (1 + Math.sin(t * 1.1 + p.ph) * 0.12));
        p.s.material.rotation = t * 0.2 * (p.ph % 2 ? 1 : -1);
      }
      for (const tn of tendrils) {
        const k = (t * 0.6 + tn.ph) % 1;
        tn.s.position.set(tn.x, 0.35, fz - 0.5 - k * Math.min(3.5, sim.gap * 0.5));
        tn.s.scale.set(2.2, 0.9, 1);
        tn.s.material.opacity = 0.5 * (1 - k);
      }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) secret.userData.spin(t);
      if (lit.visible) { lit.userData.flicker(t); endLight.intensity = Math.min(70, endLight.intensity + dt * 100); }
    },
    setTime(d) { day = d; look(); return 1.05; },
    setCleared(c) { cleared = c; look(); },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      lit.visible = false;
      dead.visible = true;
      endLight.intensity = 0;
    },
  };
}
