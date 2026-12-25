// What the Frozen Lake looks like: draws lakeWorld.js, seen from above and behind. Smooth blue ice
// with the snow blown across it in streaks, banks of deep snow between the ponds, rocks of ice
// standing up out of it with snow on their tops, black open water where the ice has broken, the
// cliffs of snow and rock all round, frosted firs beyond, a lantern on each bank and the great
// lantern at the far end, and, in the corner of the middle bank, the secret's stair.
import * as THREE from 'three';
import { Batch, seeded, flameCoin, emberMesh, glow, canvasTexture } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';
import { drawStair } from './stair.js';
import { snowFir } from './highland.js';
import { MAP, W, H, CELL, ROCK, WALL, LOW, wallHigh, at, isSnow, isRock, centre, COINS, START, FINISH, BANKS, STAIR } from './lakeWorld.js';

export function buildLake() {
  const scene = new THREE.Scene(), rand = seeded(97), b = new Batch(), updates = [];
  scene.fog = new THREE.FogExp2('#dce6ee', 0.014);
  scene.background = new THREE.Color('#dce6ee');
  const hemi = new THREE.HemisphereLight('#f4f8ff', '#8a96a4', 1.2);
  scene.add(hemi);
  const sun = sunLight(scene);
  const x0 = centre(0, 0).x - CELL / 2, x1 = centre(W - 1, 0).x + CELL / 2, z0 = centre(0, 0).z - CELL / 2, z1 = centre(0, H - 1).z + CELL / 2;

  // --- The ice: one sheet under everything, streaked with blown snow ------------------------------
  const streaks = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#a8cce2'; g.fillRect(0, 0, w, h);
    const r2 = seeded(3);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(255,255,255,${0.15 + r2() * 0.3})`; g.lineWidth = 1 + r2() * 3; g.beginPath(); const y = r2() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r2() - 0.5) * 30, w * 0.6, y + (r2() - 0.5) * 30, w, y + (r2() - 0.5) * 20); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(70,110,140,0.25)'; g.lineWidth = 1; g.beginPath(); const x = r2() * w, y = r2() * h; g.moveTo(x, y); g.lineTo(x + (r2() - 0.5) * 40, y + (r2() - 0.5) * 40); g.stroke(); }
  });
  streaks.wrapS = streaks.wrapT = THREE.RepeatWrapping;
  streaks.repeat.set((x1 - x0) / 8, (z1 - z0) / 8);
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: streaks, roughness: 0.12, metalness: 0.15 }));
  ice.position.set((x0 + x1) / 2, -0.02, (z0 + z1) / 2);
  ice.receiveShadow = true;
  scene.add(ice);
  // (and snow all round, far out)
  // (snowfields on the cliff tops either side and beyond the far end, and a low one behind her at the near end)
  const fieldM = new THREE.MeshStandardMaterial({ color: '#eef3f6', roughness: 1 });
  for (const [w, d, x, y, z] of [[120, z1 - z0 + 120, x0 - 60, WALL - 0.5, (z0 + z1) / 2], [120, z1 - z0 + 120, x1 + 60, WALL - 0.5, (z0 + z1) / 2], [x1 - x0, 60, (x0 + x1) / 2, WALL - 0.5, z0 - 30], [x1 - x0, 60, (x0 + x1) / 2, LOW - 0.3, z1 + 30]]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), fieldM);
    f.position.set(x, y, z);
    scene.add(f);
  }

  // --- Squares: snow, rocks of ice, the cliffs, open water -----------------------------------------
  const water = new THREE.MeshStandardMaterial({ color: '#16283a', roughness: 0.05, metalness: 0.3 });
  MAP.forEach((row, r) => [...row].forEach((ch, c) => {
    const m = centre(c, r), k = (c * 7 + r * 3) % 5;
    if (isSnow(ch)) {
      // A bank of snow: a soft white slab, its edges rounded where it meets the ice.
      b.as('plain').add(new THREE.BoxGeometry(CELL, 0.2, CELL).translate(0, -0.1, 0), ['#f6f9fb', '#f2f6f9', '#fafcfd'][k % 3], m.x, 0, m.z);
      if (!isSnow(at(c, r - 1)) && !isRock(at(c, r - 1))) b.add(new THREE.CylinderGeometry(0.1, 0.1, CELL, 6).rotateZ(Math.PI / 2).translate(0, -0.02, -CELL / 2), '#e8f0f5', m.x, 0, m.z);
      if (!isSnow(at(c, r + 1)) && !isRock(at(c, r + 1))) b.add(new THREE.CylinderGeometry(0.1, 0.1, CELL, 6).rotateZ(Math.PI / 2).translate(0, -0.02, CELL / 2), '#e8f0f5', m.x, 0, m.z);
    } else if (ch === '#') {
      // A rock of ice: a tall, rough block, bluer at the foot, snow on top.
      const h = ROCK.high, lean = (rand() - 0.5) * 0.06;
      b.as('stone').add(new THREE.BoxGeometry(CELL * 0.94, h, CELL * 0.94).translate(0, h / 2, 0).rotateY(lean), ['#8fb4cc', '#9cbed4', '#86aac2'][k % 3], m.x, 0, m.z);
      b.add(new THREE.BoxGeometry(CELL * 0.98, h * 0.35, CELL * 0.98).translate(0, h * 0.175 - 0.05, 0).rotateY(lean + 0.03), '#7a9eb8', m.x, 0, m.z);
      b.as('plain').add(new THREE.BoxGeometry(CELL * 0.9, 0.3, CELL * 0.9).translate(0, h + 0.1, 0).rotateY(lean), '#f6f9fb', m.x, 0, m.z);
    } else if (ch === '=') {
      // The cliffs: tall blocks of grey rock, snow on top, each a different height.
      const h = wallHigh(c, r) + (wallHigh(c, r) === WALL ? k * 0.35 + (r % 2) * 0.17 : k * 0.05);
      b.as('stone').add(new THREE.BoxGeometry(CELL, h + 3, CELL).translate(0, (h - 3) / 2, 0), '#7e8890', m.x, 0, m.z);
      b.as('plain').add(new THREE.BoxGeometry(CELL + 0.06, 0.5, CELL + 0.06).translate(0, h, 0), '#f4f7f9', m.x, 0, m.z);
    } else if (ch === 'O') {
      // Open water, its broken edges ragged.
      const hole = new THREE.Mesh(new THREE.CircleGeometry(CELL * 0.48, 9).rotateX(-Math.PI / 2), water);
      hole.position.set(m.x, -0.005, m.z);
      hole.rotation.y = rand();
      scene.add(hole);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + rand(); b.as('plain').add(new THREE.BoxGeometry(0.5, 0.06, 0.3).rotateY(a), '#d8eaf4', m.x + Math.cos(a) * 0.95, 0.0, m.z + Math.sin(a) * 0.95); }
    }
  }));

  // --- Frosted firs beyond the cliffs, and peaks ----------------------------------------------------
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1, z = z0 - 6 + rand() * (z1 - z0 + 12), x = side * (x1 + 3 + rand() * 18);
    snowFir(b, rand, x, WALL - 0.6, z, 1.1 + rand() * 0.5, 1);
  }
  b.as('stone');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, d = 90 + rand() * 30, x = Math.cos(a) * d, z = (z0 + z1) / 2 + Math.sin(a) * d, h = 40 + rand() * 30, r = 18 + rand() * 10;
    b.add(new THREE.ConeGeometry(r, h, 6).translate(0, h / 2 - i * 0.1, 0), ['#8a98a6', '#9aa8b4', '#7e8c9a'][i % 3], x, WALL - 2, z);
    b.as('plain').add(new THREE.ConeGeometry(r * 0.42, h * 0.42, 6).translate(0, h * 0.79 + 0.3 - i * 0.1, 0), '#f4f7f9', x, WALL - 2, z);
    b.as('stone');
  }

  // --- The secret's stair: ledges of ice round a column of it ------------------------------------
  drawStair(b, STAIR, { stone: '#a8cadc', dark: '#86aac2', moss: '#f4f8fa', kind: 'stone' });
  const secret = emberMesh('#ff5a3a');
  secret.position.set(STAIR.secret.x, STAIR.secret.y, STAIR.secret.z);
  scene.add(secret);
  scene.add(b.mesh({}, 'frozen lake'));

  // --- Lanterns: one on each bank, the great one at the far end --------------------------------------
  const checkpoints = BANKS.map((k) => {
    const g = stoneLantern();
    g.position.set(k.x + 1.2, 0, k.z - 0.6);
    scene.add(g);
    return g;
  });
  const cpLight = new THREE.PointLight('#ffad5c', 0, 12, 1.6);
  scene.add(cpLight);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const g of [dead, lit]) { g.scale.setScalar(0.7); g.position.set(FINISH.x, 0, FINISH.z - 1.4); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(FINISH.x, 5, FINISH.z - 1.4);
  scene.add(finishLight);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.3).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  line.position.set(START.x, 0.02, START.z - 1.2);
  line.visible = false;
  scene.add(line);

  // --- Coins, out on the ice -----------------------------------------------------------------------
  const coins = COINS.map((c) => { const m = flameCoin(); m.position.set(c.x, c.y, c.z); scene.add(m); return m; });

  // --- Snow blowing across ----------------------------------------------------------------------------
  const flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 600 }, (_, i) => [x0 + rand() * (x1 - x0), rand() * 14, z0 + rand() * (z1 - z0)][i % 3] ?? 0), 3)),
    new THREE.PointsMaterial({ color: '#ffffff', size: 0.12, transparent: true, opacity: 0.8 }));
  scene.add(flakes);
  updates.push((t) => { flakes.position.x = Math.sin(t * 0.3) * 2; flakes.position.y = -((t * 1.2) % 14) + 7; });

  let day = true, cleared = false;
  const view = {
    scene,
    coins,
    sun,
    cpOn: false,
    update(t, dt) {
      for (const u of updates) u(t, dt);
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) { secret.userData.spin(t); secret.position.y = STAIR.secret.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
      cpLight.intensity = this.cpOn ? 16 * (0.9 + Math.sin(t * 9) * 0.05) : 0;
    },
    setCleared(c) { cleared = c; this.setTime(day); },
    setTime(d) {
      day = d;
      const p = d ? { fog: '#dce6ee', density: 0.014, hemi: ['#f4f8ff', '#8a96a4', 1.2], sun: ['#fff8ee', 1.3], exposure: 0.95 }
        : { fog: '#1a2232', density: 0.022, hemi: ['#7a8ab8', '#2a3040', 0.8], sun: ['#c0d0f0', 0.45], exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (cleared ? 0.7 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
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
      for (const g of checkpoints) g.userData.douse();
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
      this.cpOn = false;
    },
  };
  return view;
}
