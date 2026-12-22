// Draws the Lost Temple (templeWorld.js has the rules): sandstone rooms open to the sky, carved
// stone blocks, plates and doors that glow and sink, pits, a sand pit with a stone raft in its
// groove, reset runes, lanterns, and the jungle's great lantern on the top dais.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, emberMesh } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';
import { giantTree, palm, fern } from './jungle.js';
import { TILE, BLOCK, WALL, PILLAR, SAND, DART, tileAt } from './templeWorld.js';

const H = TILE / 2;

export function buildTempleView(temple) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#9aae8a', 0.02);
  scene.background = new THREE.Color('#9aae8a');
  const hemi = new THREE.HemisphereLight('#f0f0d8', '#4a5a3a', 1.3);
  scene.add(hemi);
  const sun = sunLight(scene);
  const rand = seeded(41), b = new Batch(), updates = [];
  const { cols, rows, cell } = temple;
  const sandstone = ['#b49a72', '#a88f68', '#bca37a', '#9f8760'];

  // --- The ground outside, and the jungle round the walls --------------------------------
  const W = cols * TILE, D = rows * TILE;
  // (a frame round the temple, not under it, so the pits look deep and dark)
  const M = 60, x0 = -H, x1 = W - H, z0 = -H, z1 = D - H;
  for (const [ax, az, bx, bz] of [[x0 - M, z0 - M, x1 + M, z0], [x0 - M, z1, x1 + M, z1 + M], [x0 - M, z0, x0, z1], [x1, z0, x1 + M, z1]]) {
    b.as('turf').add(new THREE.BoxGeometry(bx - ax, 1, bz - az).translate(0, -1.9, 0), '#4f6a3a', (ax + bx) / 2, 0, (az + bz) / 2);
  }
  for (let i = 0; i < 70; i++) {
    const side = i % 4, k = rand();
    const x = side === 0 ? -8 - rand() * 18 : side === 1 ? W + 6 + rand() * 18 : -10 + k * (W + 20);
    const z = side === 2 ? -8 - rand() * 18 : side === 3 ? D + 6 + rand() * 18 : -10 + k * (D + 20);
    if (rand() < 0.4) giantTree(b, rand, x, -1.4, z, 0.9 + rand() * 0.3);
    else if (rand() < 0.6) palm(b, rand, x, -1.4, z, 1 + rand() * 0.4);
    else fern(b, rand, x, -1.4, z, 1.3);
  }

  // --- Floors, walls, pits and sand -------------------------------------------------------
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const ch = cell(i, j), { x, z } = tileAt(i, j);
    const open = (di, dj) => !'#<>'.includes(cell(i + di, j + dj));
    if ('#<>'.includes(ch)) {
      if (![[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([di, dj]) => open(di, dj))) continue;
      // A wall block: courses of sandstone, a carved band, mossy on top.
      b.as('blocks').add(new THREE.BoxGeometry(TILE, WALL.tall + 1.4, TILE).translate(0, (WALL.tall - 1.4) / 2, 0), sandstone[(i * 7 + j * 3) % 4], x, 0, z);
      b.as('stone').add(new THREE.BoxGeometry(TILE + 0.08, 0.32, TILE + 0.08), '#8a7350', x, 2.2, z);
      b.as('stone').add(new THREE.BoxGeometry(TILE + 0.12, 0.22, TILE + 0.12).translate(0, 0.11, 0), '#8f7a58', x, WALL.tall + 0.012 * ((i + j) % 3), z);
      if (rand() < 0.3) b.as('moss').add(new THREE.BoxGeometry(0.7 + rand() * 0.6, 0.12, 0.6 + rand() * 0.5).translate(0, 0.27, 0), rand() < 0.5 ? '#4d6a34' : '#5a7a3c', x + (rand() - 0.5) * 0.8, WALL.tall + 0.013 * ((i + 2 * j) % 3), z + (rand() - 0.5) * 0.8);
      if (rand() < 0.15) { // a hanging vine
        b.as('leaves').add(new THREE.BoxGeometry(0.08, 1.8 + rand(), 0.08).translate(0, -0.9, 0), '#3f6a2c', x + (rand() - 0.5) * 1.4, WALL.tall, z + (rand() - 0.5) * 1.4);
      }
      continue;
    }
    if (ch === '_') continue; // (a pit: the floors round it show its stone sides)
    if (ch === '~' || ch === '=' || ch === 'R') {
      b.as('earth').add(new THREE.BoxGeometry(TILE, 1.2, TILE).translate(0, -0.6 - SAND.depth - 0.02, 0), ch === '~' ? '#c9a86a' : '#a88a52', x, 0, z);
      if (ch !== '~') b.as('stone').add(new THREE.BoxGeometry(0.16, 0.1, TILE).translate(0, -SAND.depth - 0.02, 0), '#6a5a44', x + 1.02 - 0.08, 0, z);
      continue;
    }
    // Floor: a slab with a little gap round it, thick enough to make a pit's walls.
    b.as('blocks').add(new THREE.BoxGeometry(TILE - 0.06, 6, TILE - 0.06).translate(0, -3, 0), ['#a8946e', '#9c8862', '#b09c74'][(i + j * 2) % 3], x, 0, z);
  }
  // Pit bottoms: dark, far down.
  for (const p of temple.pits) {
    const { x, z } = tileAt(p.i, p.j);
    b.as('plain').add(new THREE.BoxGeometry(TILE - 0.08, 5.4, TILE - 0.08).translate(0, -3.3, 0), '#0c0a08', x, 0, z);
  }
  // The secret's pillar.
  if (temple.secret) {
    const { x, z } = temple.secret;
    b.as('blocks').add(new THREE.CylinderGeometry(0.75, 0.85, PILLAR, 10).translate(0, PILLAR / 2, 0), '#b7a079', x, 0, z);
    b.as('stone').add(new THREE.BoxGeometry(1.8, 0.24, 1.8).translate(0, PILLAR - 0.12 + 0.12, 0), '#9a8460', x, 0, z);
  }
  // The finish dais: steps up to the great lantern.
  const fin = temple.finish;
  b.as('stone').add(new THREE.BoxGeometry(1.6, 0.12, 1.6).translate(0, 0.06, 0), '#c9b086', fin.x, 0.001, fin.z);
  scene.add(b.mesh({}, 'lost temple'));

  // --- Things that move or glow ---------------------------------------------------------
  const blockMat = mat('#b9a27a', { roughness: 0.85 }), carve = mat('#7e6848'), runeGlow = glow('#7fd6ff', 0), plateOn = glow('#ffc070', 0);
  const blocks = temple.blocks.map((bl, n) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(BLOCK.half * 2, BLOCK.tall, BLOCK.half * 2).translate(0, BLOCK.tall / 2, 0), blockMat);
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    // A carved sun on each side, and a band round the top.
    for (let s = 0; s < 4; s++) {
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 12).rotateX(Math.PI / 2).translate(0, BLOCK.tall / 2, BLOCK.half + 0.015), carve);
      face.rotation.y = (s * Math.PI) / 2;
      g.add(face);
    }
    g.add(new THREE.Mesh(new THREE.BoxGeometry(BLOCK.half * 2 + 0.04, 0.12, BLOCK.half * 2 + 0.04).translate(0, BLOCK.tall - 0.18, 0), carve));
    g.rotation.y = (n % 4) * (Math.PI / 2);
    scene.add(g);
    return { bl, g };
  });
  const plates = temple.plates.map((p) => {
    const { x, z } = tileAt(p.i, p.j), g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.5).translate(0, 0.04, 0), mat('#8a7a5e')));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 20).rotateX(Math.PI / 2).translate(0, 0.09, 0), plateOn.clone());
    g.add(ring);
    g.position.set(x, 0.001, z);
    scene.add(g);
    return { p, g, ring };
  });
  const doorMat = mat('#a48d66', { roughness: 0.85 });
  const doors = temple.doors.map((d) => {
    const { x, z } = tileAt(d.i, d.j), g = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(TILE - 0.04, WALL.tall + 1.38, 0.9).translate(0, (WALL.tall - 1.4) / 2, 0), doorMat);
    slab.castShadow = true;
    g.add(slab);
    // A carved flame, glowing faintly (a timed door's glows while it's open).
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 6).translate(0, 1.6, s * 0.46), d.id === 'T' ? glow('#ffb347', 0.4) : glow('#ffb347', 0.25));
      g.add(f);
    }
    g.position.set(x, 0, z);
    scene.add(g);
    return { d, g };
  });
  const buttons = temple.buttons.map((btn) => {
    const { x, z } = tileAt(btn.i, btn.j), g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.14, 14).translate(0, 0.07, 0), mat('#8f7a58')));
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14).translate(0, 0.17, 0), glow('#ffb347', 0.3));
    g.add(top);
    g.position.set(x, 0.001, z);
    scene.add(g);
    return { btn, top };
  });
  const runes = temple.runes.map((r) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.62, 6).rotateX(-Math.PI / 2), runeGlow.clone());
    ring.material.side = THREE.DoubleSide;
    ring.position.set(r.x, 0.02, r.z);
    const arrow = new THREE.Mesh(new THREE.CircleGeometry(0.2, 3).rotateX(-Math.PI / 2), ring.material);
    arrow.position.set(r.x, 0.021, r.z);
    scene.add(ring, arrow);
    return { r, ring, flash: 0 };
  });
  const rafts = temple.rafts.map((r) => {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(BLOCK.half * 2, 0.45, BLOCK.half * 2).translate(0, -0.225, 0), mat('#9a8662'));
    slab.castShadow = slab.receiveShadow = true;
    g.add(slab);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 20).rotateX(Math.PI / 2).translate(0, 0.005, 0), carve));
    scene.add(g);
    return { r, g };
  });

  // Trap tiles: a cracked slab, a little lower than the floor, that sinks when she steps on it.
  const trapMat = mat('#8a7252', { roughness: 0.95 }), crackMat = mat('#4a3a28');
  const traps = temple.traps.map((tr) => {
    const { x, z } = tileAt(tr.i, tr.j), g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.7).translate(0, -0.04, 0), trapMat));
    for (const a of [0.5, -0.7, 1.9]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 1.1).rotateY(a).translate(0, 0.02, 0), crackMat));
    g.position.set(x, 0, z);
    scene.add(g);
    return { tr, g };
  });
  // Dart slots: a stone mask with a dark mouth, on the wall's face.
  for (const sh of temple.shooters) {
    const g = new THREE.Group(), face = sh.dir * (TILE / 2);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 1.1).translate(face + sh.dir * 0.06, 1.05, 0), mat('#7e6a4a')));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.34).translate(face + sh.dir * 0.14, DART.y, 0), mat('#120e0a')));
    for (const e of [-0.2, 0.2]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.14).translate(face + sh.dir * 0.14, 1.35, e), glow('#ff6040', 0.6)));
    g.position.set(sh.x, 0, sh.z);
    scene.add(g);
  }
  // Darts: thin shafts with red flights.
  const dartPool = Array.from({ length: 6 }, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 5).rotateZ(Math.PI / 2), mat('#3a2e22')));
    g.add(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5).rotateZ(-Math.PI / 2).translate(0.36, 0, 0), mat('#9a9a9e', { metalness: 0.6 })));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.02).translate(-0.28, 0, 0), mat('#b83a2a')));
    g.visible = false;
    scene.add(g);
    return g;
  });

  const coins = temple.coins.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });
  const checkpoints = temple.checkpoints.map((cp) => {
    if (cp.start) return null;
    const g = stoneLantern();
    g.position.set(cp.x - 0.75, 0, cp.z + 0.6);
    scene.add(g);
    return g;
  });
  const cpLight = new THREE.PointLight('#ffad5c', 0, 12, 1.6);
  scene.add(cpLight);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const g of [dead, lit]) { g.position.set(fin.x, 0.12, fin.z - 0.6); g.scale.setScalar(0.8); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(fin.x, 5, fin.z);
  scene.add(finishLight);
  const secret = emberMesh('#ff5a3a');
  if (temple.secret) secret.position.set(temple.secret.x, temple.secret.y, temple.secret.z);
  else secret.visible = false;
  scene.add(secret);

  // Dust motes in the sun.
  const moteMat = new THREE.SpriteMaterial({ map: softDot('rgba(255,240,190,1)', 'rgba(255,220,150,0)'), depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 });
  const motes = Array.from({ length: 30 }, () => {
    const s = new THREE.Sprite(moteMat);
    s.scale.setScalar(0.18);
    const m = { s, x: rand() * W, z: rand() * D, y: 0.5 + rand() * 2.5, p: rand() * 10 };
    scene.add(s);
    return m;
  });
  updates.push((t) => { for (const m of motes) m.s.position.set(m.x + Math.sin(t * 0.3 + m.p), m.y + Math.sin(t * 0.7 + m.p) * 0.4, m.z + Math.cos(t * 0.25 + m.p)); });

  return {
    scene,
    coins,
    sun,
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      for (const { bl, g } of blocks) {
        const s = bl.solid;
        g.position.set((s.min[0] + s.max[0]) / 2, s.min[1], (s.min[2] + s.max[2]) / 2);
      }
      for (const { p, ring } of plates) ring.material.emissiveIntensity += ((p.held ? 3 : 0.15) - ring.material.emissiveIntensity) * Math.min(1, dt * 6);
      for (const { d, g } of doors) g.position.y = -d.open * (WALL.tall + 0.2);
      for (const { btn, top } of buttons) {
        const on = sim.t.doors.some((d) => d.id === 'T' && d.timer > 0);
        top.position.y = btn.down ? -0.08 : 0;
        top.material.emissiveIntensity = on ? 1.5 + Math.sin(t * 10) * 0.8 : 0.3;
      }
      for (const r of runes) {
        r.flash = Math.max(0, r.flash - dt);
        r.ring.material.emissiveIntensity = 0.8 + Math.sin(t * 2 + r.r.x) * 0.3 + r.flash * 4;
      }
      for (const { r, g } of rafts) g.position.set((r.solid.min[0] + r.solid.max[0]) / 2, 0, (r.solid.min[2] + r.solid.max[2]) / 2);
      for (const { tr, g } of traps) g.position.y = tr.down ? -0.06 : 0;
      dartPool.forEach((g, n) => {
        const d = sim.darts[n];
        g.visible = !!d;
        if (d) { g.position.set(d.x, DART.y, d.z); g.rotation.y = d.dir > 0 ? 0 : Math.PI; }
      });
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible && temple.secret) { secret.userData.spin(t); secret.position.y = temple.secret.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
      cpLight.intensity = this.cpOn ? 16 * (0.9 + Math.sin(t * 9) * 0.05) : 0;
    },
    /** A reset rune flashes as the stones slide home. */
    flashRune(x, z) { for (const r of runes) if (r.r.x === x && r.r.z === z) r.flash = 1; },
    setCleared(c) { this.cleared = c; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: '#9aae8a', density: 0.02, hemi: ['#f0f0d8', '#4a5a3a', 1.3], sun: ['#fff0c8', 1.7], exposure: 1.0 }
        : { fog: '#1c2620', density: 0.03, hemi: ['#6a7a8a', '#141a14', 0.75], sun: ['#a8c0e0', 0.5], exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.6 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(...(day ? [30, 60, 20] : [20, 40, 10])).normalize();
      moteMat.opacity = day ? 0.6 : 0;
      return p.exposure;
    },
    lightCheckpoint(i) {
      const g = checkpoints[i];
      if (!g) return;
      g.userData.light();
      cpLight.position.set(g.position.x, 1.6, g.position.z);
      this.cpOn = true;
    },
    lightFinish() {
      lit.visible = true;
      dead.visible = false;
    },
    hideSecret() { secret.visible = false; },
  };
}
