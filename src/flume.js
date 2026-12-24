// What the Log Flume looks like: the river out of the Misty Falls' basin, running fast down a
// wooded gorge, three lanes wide, with Wren riding a log down the white water.
// Draws a run built by runner.js; the river runs from z = 0 towards -z.
import * as THREE from 'three';
import { Batch, seeded, glow, softDot, canvasTexture, flameCoin, emberMesh, firTree } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { LANES } from './runner.js';

const HALF = 3.4; // half the river's width
const WATER = -0.55; // the river's surface (Wren stands on the log, at 0)
export const LOG = { r: 0.42, len: 2.1 };

/** A texture of streaks of foam, for water to scroll. */
function streaks(seed, base, foam, n = 70) {
  const rand = seeded(seed);
  const t = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      g.strokeStyle = foam.replace('A', (0.15 + rand() * 0.45).toFixed(2));
      g.lineWidth = 1 + rand() * 3;
      const x = rand() * w, y = rand() * h, len = 20 + rand() * 60;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 6, y + len * 0.3, x - 6, y + len * 0.7, x + (rand() - 0.5) * 8, y + len); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** How the river looks: the Misty Falls' wooded gorge, unless told otherwise (the Echoing Canyon's rapids). */
export const GORGE = {
  fog: ['#a9bcc0', '#2a3a48'], hemi: ['#e3f0f0', '#3e5048', '#7d93b8'], sunColor: '#fff1d6', water: '#3f6e78',
  rocks: ['#7b827a', '#6d746c', '#848b80', '#646a63'], green: ['#4f6a3f', '#5a7646', '#46603a'], far: '#606a5e', bed: '#5d6658', tall: 1, trees: 'firs', raft: false, seed: 61,
};
export function buildFlume(dash, theme = GORGE) {
  const T = { ...GORGE, ...theme };
  const scene = new THREE.Scene(), rand = seeded(T.seed), b = new Batch(), updates = [];
  const end = -dash.length, far = end - 40;
  scene.fog = new THREE.FogExp2(T.fog[0], 0.022);
  scene.background = new THREE.Color(T.fog[0]);
  const hemi = new THREE.HemisphereLight(T.hemi[0], T.hemi[1], 1.35);
  scene.add(hemi);
  const sun = sunLight(scene);
  sun.intensity = 1.4;
  sun.color.set(T.sunColor);
  sun.userData.from.set(0.5, 1, 0.3).normalize();

  // --- The river: fast water, with foam lines between the lanes -----------------------------
  const flowTex = streaks(7, T.water, 'rgba(230,245,250,A)');
  flowTex.repeat.set(2, (dash.length + 80) / 12);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 3, dash.length + 80).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: flowTex, roughness: 0.25, metalness: 0.1, color: '#d6eef2' }));
  water.position.set(0, WATER, (30 + far) / 2);
  water.receiveShadow = true;
  scene.add(water);
  const laneTex = streaks(9, 'rgba(0,0,0,0)', 'rgba(255,255,255,A)', 40);
  laneTex.repeat.set(1, (dash.length + 80) / 6);
  const laneMat = new THREE.MeshBasicMaterial({ map: laneTex, transparent: true, opacity: 0.55, depthWrite: false, color: '#f4fbfc' });
  for (const x of [-0.86, 0.86]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.22, dash.length + 80).rotateX(-Math.PI / 2), laneMat);
    l.position.set(x, WATER + 0.015, (30 + far) / 2);
    scene.add(l);
  }
  updates.push((t) => { flowTex.offset.y = t * 0.55; laneTex.offset.y = t * 1.3; });
  // The riverbed shows through at the edges: a darker bank under the water.
  b.as('stone');
  for (const side of [-1, 1]) {
    b.add(new THREE.BoxGeometry(2.4, 2.9, dash.length + 80).translate(0, -1.45, 0), T.bed, side * (HALF + 1.7), WATER + 0.25, (30 + far) / 2);
  }

  // --- The banks: mossy rocks, a steep wooded gorge either side ----------------------------
  const rocks = T.rocks;
  let ledge = 0;
  for (let z = 24; z > far; z -= 2.6 + rand() * 1.6) {
    for (const side of [-1, 1]) {
      const s = 0.9 + rand() * 1.1;
      b.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.3, 0.8 + rand() * 0.5, 1.2), rocks[Math.floor(rand() * 4)], side * (HALF + 0.9 + rand() * 0.8), WATER + 0.25, z, rand() * 6);
      // Up the gorge's side: ledges of rock, getting higher further from the water.
      const step = ledge++ % 11, h = (3 + ((step * 7) % 11) * 0.37) * T.tall + rand() * 0.05; // (tops and bottoms all at different heights, so none share a face)
      const sink = 1 + step * 0.14;
      b.add(new THREE.BoxGeometry(4 + rand() * 2, h + sink, 3 + rand() * 2).translate(0, (h - sink) / 2, 0), rocks[Math.floor(rand() * 4)], side * (HALF + 4.6 + rand()), WATER, z, (rand() - 0.5) * 0.4);
      if (rand() < 0.7) b.as('leaves').add(new THREE.DodecahedronGeometry(0.7 + rand() * 0.5, 0).scale(1.4, 0.5, 1.2), T.green[Math.floor(rand() * 3)], side * (HALF + 3.4 + rand()), WATER + h * 0.35 + 0.2, z + (rand() - 0.5), rand() * 6 + 0.4);
    }
  }
  // Firs and birches above, on the gorge's rim.
  if (T.trees === 'firs') {
    for (let z = 30; z > far; z -= 4 + rand() * 3) {
      for (const side of [-1, 1]) {
        const x = side * (HALF + 8 + rand() * 6);
        firTree(b, rand, x, WATER + 6 + rand() * 2, z + (rand() - 0.5) * 2, 1.1 + rand() * 0.7);
      }
    }
  } else if (T.walls) {
    // (sheer walls of banded rock, far higher, each block its own height and depth so none share a face)
    let k = 0;
    // (each block apart from the next along the river, and turned a little, so their faces never line up)
    for (let z = 28; z > far; z -= 6) {
      for (const side of [-1, 1]) {
        const h = 16 + ((k * 7) % 9) * 1.3 + rand() * 0.1, d = 5.7, turn = side * (0.05 + (k % 4) * 0.03);
        b.as('stone');
        for (let y = 0, i = 0; y < h; i++) {
          let bh = Math.min(h - y, 1.6 + ((i + k) % 3) * 0.5);
          if (h - y - bh < 0.6) bh = h - y; // (no thin sliver on top)
          b.add(new THREE.BoxGeometry(6 - i * 0.02, bh, d).translate(0, WATER + 3 + (k % 5) * 0.23 + y + bh / 2, 0), T.walls[(i + k) % T.walls.length], side * (HALF + 9.5 + (k % 3) * 0.4), 0, z, turn);
          y += bh;
        }
        k++;
      }
    }
  }
  b.as('stone');
  for (const side of [-1, 1]) b.add(new THREE.BoxGeometry(30, 12, dash.length + 100).translate(0, 1 - side * 0.1, 0), T.far, side * (HALF + (T.walls ? 30 : 22)), WATER, (30 + far) / 2);

  // --- Things in the river ------------------------------------------------------------------
  const chuteTex = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(240,252,255,0.95)'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const y = 60 + i * 70; g.beginPath(); g.moveTo(24, y + 30); g.lineTo(64, y - 10); g.lineTo(104, y + 30); g.stroke(); }
  });
  chuteTex.wrapT = THREE.RepeatWrapping;
  const chuteMat = new THREE.MeshBasicMaterial({ map: chuteTex, transparent: true, depthWrite: false, color: '#e6fbff' });
  const swirlTex = canvasTexture(128, 128, (g, w) => {
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    r.addColorStop(0, 'rgba(10,30,36,1)'); r.addColorStop(0.55, 'rgba(30,70,80,0.9)'); r.addColorStop(1, 'rgba(60,110,120,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(220,240,245,0.7)'; g.lineWidth = 4;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      for (let a = 0; a < 9; a += 0.1) { const rr = 6 + a * 6.2, x = 64 + Math.cos(a + k * 2.1) * rr, y = 64 + Math.sin(a + k * 2.1) * rr; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
  });
  const swirls = [], foamMat = new THREE.SpriteMaterial({ map: softDot('rgba(255,255,255,0.8)', 'rgba(255,255,255,0)'), depthWrite: false, transparent: true });
  for (const t of dash.things) {
    const z = (t.near + t.far) / 2, len = t.near - t.far;
    if (t.kind === 'L') {
      // A branch lying across the lane, its ends on stones, a few leaves still on it.
      b.as('bark').add(new THREE.CylinderGeometry(0.22, 0.28, 1.9, 8).rotateZ(Math.PI / 2).translate(0, 0.3, 0), '#6e5236', t.x, 0, z, (rand() - 0.5) * 0.25);
      b.add(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 5).rotateZ(0.9).translate(0.3, 0.6, 0), '#6e5236', t.x, 0, z, rand() * 0.3);
      b.as('leaves').add(new THREE.DodecahedronGeometry(0.28, 0), '#58743f', t.x + 0.55, 0.85, z + 0.05, rand() * 6);
      b.as('stone').add(new THREE.DodecahedronGeometry(0.35, 0), rocks[1], t.x - 0.75, WATER + 0.15, z, rand() * 6);
    } else if (t.kind === 'T') {
      // A rock standing out of the water, with white water round it.
      b.as('stone').add(new THREE.DodecahedronGeometry(0.85, 0).scale(1, 1.6, 0.9), rocks[Math.floor(rand() * 4)], t.x, WATER + 0.7, z, rand() * 6);
      b.as('leaves').add(new THREE.DodecahedronGeometry(0.45, 0).scale(1.2, 0.3, 1), '#5f7a45', t.x + 0.1, WATER + 1.95, z, rand() * 6);
      const f = new THREE.Sprite(foamMat);
      f.scale.set(2.2, 0.8, 1);
      f.position.set(t.x, WATER + 0.2, z + 0.7);
      scene.add(f);
    } else if (t.kind === 'B') {
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.5, len).rotateX(-Math.PI / 2), chuteMat);
      pad.position.set(t.x, WATER + 0.03, z);
      scene.add(pad);
    } else if (t.kind === 'P') {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1.1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: swirlTex, transparent: true, depthWrite: false }));
      m.position.set(t.x, WATER + 0.025, z);
      scene.add(m);
      swirls.push(m);
    }
  }
  updates.push((t) => { chuteTex.offset.y = -t * 2.2; for (const s of swirls) s.rotation.y = t * 3; });

  // --- The log she rides ---------------------------------------------------------------------
  const lb = new Batch().as('bark');
  if (T.raft) {
    // A raft: five logs lashed side by side, running with the river, and two ropes round them.
    for (let i = 0; i < 5; i++) lb.add(new THREE.CylinderGeometry(0.19, 0.19, 2.2 - (i % 2) * 0.12, 9).rotateX(Math.PI / 2).translate(-0.8 + i * 0.4, LOG.r - 0.2, 0), ['#7a5a3a', '#6e5034', '#84643e'][i % 3]);
    lb.as('plain');
    for (const z of [-0.6, 0.6]) lb.add(new THREE.BoxGeometry(2.08, 0.06, 0.08).translate(0, LOG.r - 0.02, z), '#b8a070');
  } else {
    lb.add(new THREE.CylinderGeometry(LOG.r, LOG.r, LOG.len, 12, 1, true).rotateZ(Math.PI / 2), '#7a5a3a'); // (open: the cut ends close it)
    lb.add(new THREE.CylinderGeometry(0.06, 0.08, 0.35, 5).rotateZ(1.2).translate(0.5, LOG.r + 0.05, 0.1), '#6a4c30');
    lb.as('plain');
    for (const side of [-1, 1]) lb.add(new THREE.CircleGeometry(LOG.r - 0.01, 12).rotateY(side * Math.PI / 2).translate(side * (LOG.len / 2 + 0.005), 0, 0), '#c9a274');
  }
  const logMesh = lb.mesh(), log = new THREE.Group();
  log.add(logMesh);
  scene.add(log);
  const wake = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(foamMat); s.scale.setScalar(0.6); scene.add(s); return s; });

  // --- Coins, the secret ember on its bough, and the landing ----------------------------------
  const coins = dash.coins.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });
  const secret = emberMesh('#ff5a3a');
  secret.position.set(dash.secret.x, dash.secret.y, dash.secret.z);
  scene.add(secret);
  // The secret's perches: old timber platforms built out over the river from the bank, one above
  // another, on beams and struts, the ember on the top one.
  const side = Math.sign(dash.secret.x) || 1;
  for (const p of dash.perches) {
    const zc = (p.near + p.far) / 2, len = p.near - p.far, inner = side * (Math.abs(p.x) - 0.9), outer = side * (HALF + 2.4);
    b.as('planks').add(new THREE.BoxGeometry(1.8, 0.35, len), '#6e5238', p.x, p.top - 0.175, zc);
    b.as('bark');
    for (const dz of [-len * 0.38, len * 0.38]) {
      b.add(new THREE.BoxGeometry(Math.abs(outer - inner), 0.26, 0.26), '#4e3a28', (inner + outer) / 2, p.top - 0.48, zc + dz);
      const strut = Math.hypot(Math.abs(outer - inner) * 0.7, 2.2);
      b.add(new THREE.CylinderGeometry(0.11, 0.13, strut, 6).rotateZ(side * Math.atan2(Math.abs(outer - inner) * 0.7, 2.2)), '#4e3a28', outer - side * Math.abs(outer - inner) * 0.35, p.top - 0.6 - 1.1, zc + dz);
    }
  }

  // The landing: a flat rock in the middle of a calm pool, the lantern on it, and beyond, the
  // river pours over a lip into the mist.
  b.as('stone').add(new THREE.CylinderGeometry(2.6, 3, 1.2, 9).translate(0, -0.6, 0), '#7b827a', 0, 0.02, end - 6);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.scale.setScalar(0.6); l.position.set(0, 0, end - 6.5); scene.add(l); }
  lit.visible = false;
  const line = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  line.position.set(0, WATER + 0.04, end);
  scene.add(line);
  const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(250,252,255,0.95)', 'rgba(240,246,250,0)'), depthWrite: false, fog: false }));
  mist.scale.set(26, 12, 1);
  mist.position.set(0, 1, end - 24);
  scene.add(mist);
  b.as('plain');
  scene.add(b.mesh({}, 'flume'));

  let cleared = false, day = true;
  const look = () => {
    const fog = day ? T.fog[0] : T.fog[1];
    scene.fog.color.set(fog);
    scene.background.set(fog);
    scene.fog.density = cleared ? 0.016 : 0.022;
    hemi.color.set(day ? T.hemi[0] : T.hemi[2]);
    hemi.intensity = day ? 1.35 : 0.9;
    sun.intensity = day ? 1.4 : 0.5;
    sun.color.set(day ? T.sunColor : '#a9bde0');
  };
  look();
  return {
    scene,
    coins,
    sun,
    /** Draw the log and the moving water. `sim` is the DashSim. */
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      const bob = Math.sin(t * 5) * 0.03;
      log.position.set(sim.x, -LOG.r + bob, sim.z);
      if (!T.raft) logMesh.rotation.x = sim.z / LOG.r;
      else logMesh.rotation.x = Math.sin(t * 3.1) * 0.03;
      log.rotation.z = (LANES[sim.lane] - sim.x) * 0.12;
      wake.forEach((w, i) => {
        const k = (t * 1.6 + i / wake.length) % 1;
        w.position.set(sim.x + (i % 2 ? 1 : -1) * (LOG.len / 2 + k * 0.6), WATER + 0.12, sim.z + 0.2 + k * 2.4);
        w.material.opacity = 0.7;
        w.scale.setScalar(0.5 + k);
      });
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) secret.userData.spin(t);
      if (lit.visible) lit.userData.flicker(t);
    },
    setTime(d) { day = d; look(); return 1.0; },
    /** After the first win, the river's mist thins: easier to see what is coming. */
    setCleared(c) { cleared = c; look(); },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      lit.visible = false;
      dead.visible = true;
    },
  };
}
