// What the runs of the far north look like: draws a run built by runner.js, the way running from
// z = 0 towards -z. Two looks:
//   'rockslide'  a steep pass between grey crags: ridges of fallen rock, boulders, cracks, overhangs
//                and patches of ice on it, and behind Wren a rockslide thundering after her: a cloud
//                of dust with boulders bouncing out of it.
//   'sled'       a long snowy slope between frosted firs, Wren on an old wooden sled: drifts, firs,
//                crevasses, low snowy boughs and sheets of ice on it. Nothing chases her.
import * as THREE from 'three';
import { Batch, seeded, glow, softDot, canvasTexture, flameCoin, emberMesh } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { snowFir } from './highland.js';

const HALF = 3.2; // half the way's width
const LOOKS = {
  rockslide: {
    seed: 83, ground: '#8a8a84', specks: ['#9a9a92', '#7a7a74', '#a8a8a0', '#6e706c', '#b4b4ac'], side: '#6e726e', rock: ['#7a7e82', '#6e7276', '#868a8e'],
    day: { fog: '#b8c2c8', density: 0.022, hemi: ['#eef2f6', '#4a4a40', 1.3], sun: 1.2 }, night: { fog: '#1e242c', density: 0.03, hemi: ['#7a8ab0', '#141410', 1.0], sun: 0.35 },
  },
  sled: {
    seed: 89, ground: '#eef3f6', specks: ['#ffffff', '#e2eaf0', '#f4f8fa', '#d8e2ea', '#fafcfd'], side: '#e8eef2', rock: ['#9aa8b4', '#8a98a6', '#a8b6c2'],
    day: { fog: '#d8e4ec', density: 0.02, hemi: ['#f6f9ff', '#8a96a4', 1.15], sun: 1.1 }, night: { fog: '#1a2232', density: 0.028, hemi: ['#7a8ab8', '#2a3040', 0.9], sun: 0.35 },
  },
};

export function buildTrailRun(dash, look = 'rockslide') {
  const K = LOOKS[look], scene = new THREE.Scene(), rand = seeded(K.seed), b = new Batch(), updates = [];
  const end = -dash.length, far = end - 40, mid = (30 + far) / 2, L = dash.length + 80, sled = look === 'sled';
  scene.fog = new THREE.FogExp2(K.day.fog, K.day.density);
  scene.background = new THREE.Color(K.day.fog);
  const hemi = new THREE.HemisphereLight(K.day.hemi[0], K.day.hemi[1], K.day.hemi[2]);
  scene.add(hemi);
  const sun = sunLight(scene);
  sun.intensity = K.day.sun;

  // --- The way: gravel and scree, or packed snow with the tracks of runners -------------------------
  const tex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = K.ground; g.fillRect(0, 0, w, h);
    const r2 = seeded(7);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = K.specks[Math.floor(r2() * 5)];
      g.beginPath(); g.ellipse(r2() * w, r2() * h, 2 + r2() * 5, 1.5 + r2() * 3, r2() * 6, 0, Math.PI * 2); g.fill();
    }
    if (sled) { g.strokeStyle = 'rgba(170,190,205,0.5)'; g.lineWidth = 3; for (const x of [0.22, 0.5, 0.78]) { g.beginPath(); g.moveTo(x * w, 0); g.lineTo(x * w, h); g.stroke(); } }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, L / 8);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 1, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  path.position.set(0, 0, mid);
  path.receiveShadow = true;
  scene.add(path);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: K.side, roughness: 1 }));
  floor.position.set(0, -0.03, mid);
  scene.add(floor);

  // --- Either side: crags of grey rock, or frosted firs and drifts; peaks beyond ---------------------
  let n = 0;
  for (let z = 26; z > far; z -= sled ? 4 + rand() * 3 : 5 + rand() * 3) {
    for (const side of [-1, 1]) {
      if (sled) {
        snowFir(b, rand, side * (HALF + 2.4 + rand() * 4), -0.05, z + (rand() - 0.5) * 2, 1 + rand() * 0.5, 1);
        if (rand() < 0.6) snowFir(b, rand, side * (HALF + 9 + rand() * 10), -0.05, z + rand() * 3, 1.1 + rand() * 0.5, 1);
        b.as('plain').add(new THREE.SphereGeometry(1 + rand(), 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.8, 0.4, 1.2), '#f8fbfd', side * (HALF + 1.4 + rand()), -0.1 - (n++ % 5) * 0.03, z);
      } else {
        // A wall of crags: tall blocks of rock, each a little turned, their bottoms all at different depths.
        const h = 6 + rand() * 9, w = 3 + rand() * 2;
        b.as('stone').add(new THREE.BoxGeometry(w, h + 2, 3 + rand() * 2).translate(0, h / 2 - 1 - (n++ % 5) * 0.07, 0), K.rock[n % 3], side * (HALF + 2.6 + w / 2 + rand()), 0, z, (rand() - 0.5) * 0.5);
        if (rand() < 0.5) b.as('plain').add(new THREE.BoxGeometry(w * 0.8, 0.3, 2.2).translate(0, h + 1.15 - (n % 5) * 0.07, 0), '#eef2f4', side * (HALF + 2.6 + w / 2), 0, z, (rand() - 0.5) * 0.5);
        if (rand() < 0.4) b.as('stone').add(new THREE.DodecahedronGeometry(0.5 + rand() * 0.6, 0).scale(1.3, 0.7, 1), K.rock[(n + 1) % 3], side * (HALF + 1 + rand()), 0.15, z + rand() * 3);
      }
    }
  }
  b.as('stone');
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1, z = 20 - (i / 18) * (L - 20), x = side * (40 + rand() * 25), h = 30 + rand() * 30, r = 14 + rand() * 10;
    b.add(new THREE.ConeGeometry(r, h, 6).translate(0, h / 2 - 2 - i * 0.09, 0).rotateY(rand() * 6), K.rock[i % 3], x, 0, z);
    b.as('plain').add(new THREE.ConeGeometry(r * 0.4, h * 0.4, 6).translate(0, h * 0.8 - 1.7 - i * 0.09, 0).rotateY(rand() * 6), '#f4f7f9', x, 0, z);
    b.as('stone');
  }

  // --- Things on the way ------------------------------------------------------------------------
  const iceMat = new THREE.MeshStandardMaterial({ color: '#c8e4f4', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: sled ? '#4a6a84' : '#2a2a2c', roughness: 0.9 });
  const sheens = [];
  for (const t of dash.things) {
    const z = (t.near + t.far) / 2, len = t.near - t.far;
    if (t.kind === 'L') {
      if (sled) b.as('plain').add(new THREE.CylinderGeometry(0.42, 0.42, 1.7, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1.4, 1), '#f6f9fb', t.x, 0, z); // a drift
      else {
        for (let k = 0; k < 4; k++) b.as('stone').add(new THREE.DodecahedronGeometry(0.32 + (k % 2) * 0.1, 0).scale(1.2, 0.85, 1), K.rock[k % 3], t.x - 0.65 + k * 0.43, 0.28, z + (k % 2 ? 0.08 : -0.08), k);
      }
    } else if (t.kind === 'T') {
      if (sled) snowFir(b, rand, t.x, 0, z, 0.55, 1);
      else b.as('stone').add(new THREE.DodecahedronGeometry(0.95, 1).scale(1, 0.95, 0.9), K.rock[Math.floor(rand() * 3)], t.x, 0.85, z, rand() * 6);
    } else if (t.kind === 'U') {
      if (sled) {
        b.as('bark').add(new THREE.CylinderGeometry(0.14, 0.2, 2.6, 7).rotateZ(Math.PI / 2 + 0.05).translate(0, 1.25, 0), '#4a3e34', t.x, 0, z);
        b.as('plain').add(new THREE.BoxGeometry(2.2, 0.18, 0.4).translate(0, 1.43, 0), '#f6f9fb', t.x, 0, z);
        b.as('leaves').add(new THREE.ConeGeometry(0.4, 0.6, 5).rotateX(Math.PI).translate(0.5, 1.0, 0), '#2c4a3e', t.x, 0, z);
      } else {
        // An overhang: a slab of rock jutting out over the lane at head height, from a crag at the side.
        const side = t.x < 0 ? -1 : t.x > 0 ? 1 : (rand() < 0.5 ? -1 : 1), reach = Math.abs(t.x - side * (HALF + 1.6));
        b.as('stone').add(new THREE.BoxGeometry(reach + 1.2, 0.5, 1.2).translate(0, 1.5, 0), K.rock[1], (t.x + side * (HALF + 1.6)) / 2 - side * 0.35, 0, z, 0.02);
        b.add(new THREE.BoxGeometry(1.4, 3.2, 1.6).translate(0, 1.4, 0), K.rock[2], side * (HALF + 1.9), 0, z, 0.1);
      }
    } else if (t.kind === 'B') {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, len).rotateX(-Math.PI / 2), iceMat);
      m.position.set(t.x, 0.02, z);
      scene.add(m);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, len * 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot('rgba(220,245,255,0.8)', 'rgba(220,245,255,0)'), transparent: true, depthWrite: false }));
      s.position.set(t.x, 0.03, z);
      scene.add(s);
      sheens.push(s);
    } else if (t.kind === 'P') {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, len * 0.85).rotateX(-Math.PI / 2), darkMat);
      m.position.set(t.x, 0.015, z);
      scene.add(m);
      for (const e of [-1, 1]) b.as(sled ? 'plain' : 'stone').add(new THREE.BoxGeometry(1.7, 0.12, 0.25).translate(0, 0.05, 0), sled ? '#dfe9f0' : K.rock[0], t.x, 0, z + e * len * 0.45, e * 0.05);
    }
  }
  updates.push((t) => { for (const s of sheens) s.material.opacity = 0.6 + Math.sin(t * 4) * 0.3; });

  // --- The rockslide behind her: a churning cloud of dust, boulders bouncing out of it -------------------
  const bank = new THREE.Group(), puffs = [], rollers = [];
  if (!sled) {
    const dust = softDot('rgba(170,164,154,0.95)', 'rgba(150,146,138,0)'), dark = softDot('rgba(96,92,88,0.9)', 'rgba(96,92,88,0)');
    for (let i = 0; i < 30; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 3 ? dust : dark, depthWrite: false, transparent: true, opacity: 0.85 }));
      bank.add(s);
      puffs.push({ s, x: ((i * 0.618) % 1) * 9 - 4.5, y: 0.5 + ((i * 0.37) % 1) * 5, z: ((i * 0.29) % 1) * 5, size: 3 + ((i * 0.53) % 1) * 3.5, ph: i });
    }
    const rb = new Batch().as('stone');
    rb.add(new THREE.DodecahedronGeometry(0.8, 0), K.rock[0]);
    const proto = rb.mesh();
    for (let i = 0; i < 6; i++) { const m = proto.clone(); m.scale.setScalar(0.6 + (i % 3) * 0.3); bank.add(m); rollers.push({ m, x: (i - 2.5) * 1.6, ph: i * 1.3 }); }
    scene.add(bank);
  }

  // --- The sled under her ---------------------------------------------------------------------------
  const sledMesh = (() => {
    if (!sled) return null;
    const sb = new Batch();
    sb.as('planks').add(new THREE.BoxGeometry(0.8, 0.08, 1.5).translate(0, 0.22, 0), '#9a6a3e');
    for (const x of [-0.34, 0.34]) {
      sb.as('plain').add(new THREE.BoxGeometry(0.06, 0.06, 1.7).translate(x, 0.03, 0.05), '#5a4a3e');
      sb.add(new THREE.TorusGeometry(0.16, 0.03, 5, 8, Math.PI / 2).rotateY(Math.PI / 2).translate(x, 0.19, -0.8), '#5a4a3e');
      for (const z of [-0.5, 0.5]) sb.add(new THREE.BoxGeometry(0.05, 0.18, 0.05).translate(x, 0.12, z), '#7a5a3e');
    }
    const m = sb.mesh();
    scene.add(m);
    return m;
  })();

  // --- Coins, the secret ember up its ledges, and the lantern at the end ---------------------------
  const coins = dash.coins.map((c) => { const m = flameCoin(); m.position.set(c.x, c.y, c.z); scene.add(m); return m; });
  const secret = emberMesh('#ff5a3a');
  secret.position.set(dash.secret.x, dash.secret.y, dash.secret.z);
  scene.add(secret);
  // The secret's perches: ledges of rock jutting out over the lane from a crag beside the way, one
  // above another (or, on the slope, great snowy boughs of an old fir), the ember on the top one.
  const side = Math.sign(dash.secret.x) || 1, P = dash.perches;
  if (P.length) {
    const z0 = P[0].near, z1 = P.at(-1).far, backX = side * (HALF + 3.0), h = P.at(-1).top + 6;
    if (sled) for (const [k, zz] of [[0, z0 - 3], [1, (z0 + z1) / 2], [2, z1 + 3]]) b.as('bark').add(new THREE.CylinderGeometry(0.9, 1.4, h, 8).translate(0, h / 2 - 1, 0), '#3e332b', backX + side * k * 0.6, 0, zz, k);
    else b.as('stone').add(new THREE.BoxGeometry(4, h, z0 - z1 + 6).translate(0, h / 2 - 1.2, 0), K.rock[2], backX + side * 1.4, 0, (z0 + z1) / 2, 0.02);
    for (const p of P) {
      const zc = (p.near + p.far) / 2, len = p.near - p.far, inner = side * (Math.abs(p.x) - 0.9);
      b.as(sled ? 'bark' : 'stone').add(new THREE.BoxGeometry(1.7, 0.4, len), sled ? '#463a30' : K.rock[0], p.x, p.top - 0.2, zc);
      b.add(new THREE.BoxGeometry(Math.abs(backX - inner), 0.45, 1.1), sled ? '#463a30' : K.rock[1], (inner + backX) / 2, p.top - 0.3, zc);
      b.as('plain').add(new THREE.BoxGeometry(1.4, 0.06, len * 0.8), '#f2f6f8', p.x, p.top + 0.02, zc);
    }
  }
  b.as('plain');
  scene.add(b.mesh({}, look));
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
  const tone = () => {
    const p = day ? K.day : K.night;
    scene.fog.color.set(p.fog);
    scene.background.set(p.fog);
    scene.fog.density = p.density * (cleared ? 0.75 : 1);
    hemi.color.set(p.hemi[0]);
    hemi.groundColor.set(p.hemi[1]);
    hemi.intensity = p.hemi[2];
    sun.intensity = p.sun;
  };
  tone();
  return {
    scene,
    coins,
    sun,
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      if (!sled) {
        // The rockslide, sim.gap behind her, churning; boulders bouncing out ahead of it.
        const fz = sim.z + sim.gap + 1;
        bank.position.set(0, 0, fz);
        for (const p of puffs) {
          p.s.position.set(p.x + Math.sin(t * 0.8 + p.ph) * 0.6, p.y + Math.sin(t * 1.1 + p.ph * 1.3) * 0.4, p.z);
          p.s.scale.setScalar(p.size * (1 + Math.sin(t * 1.3 + p.ph) * 0.12));
          p.s.material.rotation = t * 0.3 * (p.ph % 2 ? 1 : -1);
        }
        for (const r of rollers) {
          const k = (t * 0.9 + r.ph) % 1;
          r.m.position.set(r.x, 0.6 + Math.abs(Math.sin(k * Math.PI * 2)) * 1.2, -k * Math.min(3, sim.gap * 0.4));
          r.m.rotation.set(t * 4 + r.ph, r.ph, 0);
        }
      } else if (sledMesh) {
        // (under her feet, on the snow; tipping up a little in the air)
        sledMesh.position.set(sim.x, Math.max(0, sim.y - 0.05), sim.z);
        sledMesh.rotation.x = sim.grounded ? 0 : Math.max(-0.25, Math.min(0.25, sim.vy * 0.03));
      }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) secret.userData.spin(t);
      if (lit.visible) { lit.userData.flicker(t); endLight.intensity = Math.min(70, endLight.intensity + dt * 100); }
    },
    setTime(d) { day = d; tone(); return 1.0; },
    setCleared(c) { cleared = c; tone(); },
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
