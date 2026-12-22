// Draws the Hidden Grotto (grottoWorld.js has the rules): a cave behind the great waterfall. Dark
// wet rock and glowing crystals, old stone lamps, bronze mirrors on pivots and on sleds, sun-gems on
// pedestals, stone doors, beams of warm light, and fog creatures that melt away in them. The
// waterfall pours past the mouth of the cave, at the south end, where Wren comes in.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, emberMesh } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';
import { waterSheet } from './landView.js';
import { TILE, WALL, MIRROR, SLED, LAMP, GEM, BEAM_Y, PILLAR, tileAt } from './grottoWorld.js';

const H = TILE / 2;
const ROCK = ['#4a5058', '#424850', '#525860', '#3c4148'];
const angleOf = (kind) => (kind === '/' ? Math.PI / 4 : -Math.PI / 4); // (a mirror's face, turned about y)

/** A bronze mirror: a round disc in a frame, on a short post. Faces along its group's x axis. */
function mirrorMesh(bronze, glass) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 20).rotateX(Math.PI / 2).translate(0, BEAM_Y, 0), glass));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 20).translate(0, BEAM_Y, 0), bronze));
  for (const s of [-1, 1]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, BEAM_Y + 0.3, 0.08).translate(s * 0.66, (BEAM_Y + 0.3) / 2, 0), bronze));
  g.rotation.order = 'YXZ';
  return g;
}

export function buildGrottoView(grotto) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#0f141a', 0.035);
  scene.background = new THREE.Color('#0f141a');
  const hemi = new THREE.HemisphereLight('#8fa6c0', '#2a3038', 1.5);
  scene.add(hemi);
  const sun = sunLight(scene);
  sun.intensity = 0.35;
  sun.castShadow = false;
  const rand = seeded(73), b = new Batch(), updates = [];
  const { cols, rows, cell } = grotto;
  const W = cols * TILE, D = rows * TILE;
  // A warm light that goes with Wren (her lantern), so the cave round her is always lit.
  const carry = new THREE.PointLight('#ffb070', 18, 12, 1.3);
  scene.add(carry);

  // --- Rock walls, wet floors, crystals ----------------------------------------------------
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const ch = cell(i, j), { x, z } = tileAt(i, j);
    if (ch === '#') {
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([di, dj]) => cell(i + di, j + dj) !== '#');
      if (!open) continue;
      const h = WALL.tall + rand() * 0.5;
      b.as('stone').add(new THREE.BoxGeometry(TILE, h + 1, TILE).translate(0, (h - 1) / 2, 0), ROCK[(i * 7 + j * 3) % 4], x, 0, z);
      b.add(new THREE.DodecahedronGeometry(0.5 + rand() * 0.3, 0).scale(1, 0.5, 1), ROCK[(i + j) % 4], x + (rand() - 0.5) * 0.6, h + 0.1, z + (rand() - 0.5) * 0.6, rand() * 6);
      if (rand() < 0.25) b.add(new THREE.ConeGeometry(0.22 + rand() * 0.15, 1 + rand(), 5).translate(0, 0.5, 0), ROCK[2], x + (rand() - 0.5), h + 0.3, z + (rand() - 0.5), rand() * 6);
      continue;
    }
    b.as('stone').add(new THREE.BoxGeometry(TILE - 0.05, 1, TILE - 0.05).translate(0, -0.5, 0), ['#3a4048', '#353b42', '#40464e'][(i + j * 2) % 3], x, 0, z);
    if (rand() < 0.18) b.as('plain').add(new THREE.CylinderGeometry(0.3 + rand() * 0.4, 0.3 + rand() * 0.4, 0.02, 10), '#5b6e7e', x + (rand() - 0.5), 0.005 + rand() * 0.004, z + (rand() - 0.5)); // a puddle
  }
  // Crystals on the walls, glowing pale blue and violet.
  const crystals = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (cell(i, j) !== '#' || rand() > 0.12) continue;
    const face = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([di, dj]) => !'#'.includes(cell(i + di, j + dj)));
    if (!face) continue;
    const { x, z } = tileAt(i, j), col = ['#7fd8ff', '#b79cff', '#8fffe0'][Math.floor(rand() * 3)], cl = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 + rand() * 0.12, 0).scale(0.6, 2.2, 0.6), glow(col, 1.6));
      c.position.set((rand() - 0.5) * 0.4, rand() * 0.3, (rand() - 0.5) * 0.4);
      c.rotation.set((rand() - 0.5) * 0.8, rand() * 3, (rand() - 0.5) * 0.8);
      cl.add(c);
    }
    cl.position.set(x + face[0] * (H + 0.05), 1.0 + rand() * 1.0, z + face[1] * (H + 0.05));
    scene.add(cl);
    crystals.push(cl);
  }
  // The secret's pillar, and the dais under the grotto's lantern.
  if (grotto.secret) {
    const { x, z } = grotto.secret;
    b.as('stone').add(new THREE.CylinderGeometry(0.7, 0.85, PILLAR + 1.3, 8).translate(0, (PILLAR + 1.3) / 2 - 1.4, 0), ROCK[2], x, 0, z); // (top hidden in the cap, foot below the walls')
    b.add(new THREE.CylinderGeometry(0.9, 0.8, 0.24, 8).translate(0, PILLAR - 0.12, 0), ROCK[0], x, 0, z);
  }
  const fin = grotto.finish;
  b.as('stone').add(new THREE.CylinderGeometry(1.3, 1.5, 0.16, 10).translate(0, 0.08, 0), '#5a6068', fin.x, 0, fin.z);

  // --- The way in: the back of the great waterfall, pouring past the cave's mouth -------------
  const st = grotto.start, flows = [];
  const curtain = waterSheet(W + 8, 14, -1, 0.5);
  curtain.mesh.position.set(W / 2 - H, 0, D - H + 3);
  curtain.mesh.rotation.y = Math.PI;
  scene.add(curtain.mesh);
  flows.push(curtain);
  const daylight = new THREE.PointLight('#cfe6ff', 30, 22, 1.2);
  daylight.position.set(st.x, 4, D - H + 1);
  scene.add(daylight);
  b.as('stone').add(new THREE.BoxGeometry(W + 30, 1, 10).translate(0, -0.5, 0), '#3a4048', W / 2 - H, 0, D - H + 5);
  scene.add(b.mesh({}, 'hidden grotto'));

  // --- Lamps, mirrors, sleds, gems, doors, runes ------------------------------------------------
  const stoneM = mat('#6a6e72'), bronze = mat('#b07a3a', { metalness: 0.75, roughness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ color: '#e8d8b0', metalness: 0.95, roughness: 0.08, emissive: '#3a2c14', emissiveIntensity: 0.4 });
  const flameMat = new THREE.SpriteMaterial({ map: softDot('rgba(255,220,150,1)', 'rgba(255,140,40,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  const lamps = grotto.lamps.map((l) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.75, 8).translate(0, 0.375, 0), stoneM));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.3, 8).translate(0, 0.9, 0), stoneM));
    // Its lens, on the side the beam will come out of.
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.2, 10).rotateX(Math.PI / 2).translate(0, BEAM_Y - 0.1, -0.48), mat('#8f7a50', { metalness: 0.6 }));
    g.add(lens);
    g.rotation.y = Math.atan2(-l.dir[0], -l.dir[1]);
    const flame = new THREE.Sprite(flameMat);
    flame.scale.setScalar(0.9);
    flame.position.set(0, 1.15, 0);
    flame.visible = false;
    g.add(flame);
    g.position.set(l.x, 0, l.z);
    scene.add(g);
    const light = new THREE.PointLight('#ffc27a', 0, 9, 1.5);
    light.position.set(l.x, 1.8, l.z);
    scene.add(light);
    return { l, flame, light };
  });
  const mirrors = grotto.mirrors.map((m) => {
    const g = new THREE.Group(), face = mirrorMesh(bronze, glass);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.2, 10).translate(0, 0.1, 0), stoneM));
    g.add(face);
    g.position.set(m.x, 0, m.z);
    scene.add(g);
    return { m, face, a: angleOf(m.kind) };
  });
  const sleds = grotto.sleds.map((s) => {
    const g = new THREE.Group(), face = mirrorMesh(bronze, glass);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(SLED.half * 2, SLED.tall, SLED.half * 2).translate(0, SLED.tall / 2, 0), mat('#5a5048')));
    for (const side of [-1, 1]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, SLED.half * 2 + 0.2).translate(side * (SLED.half - 0.15), 0.06, 0), mat('#3a3028')));
    face.position.y = SLED.tall - 0.25;
    face.rotation.y = angleOf(s.kind);
    g.add(face);
    scene.add(g);
    return { s, g };
  });
  const gems = grotto.gems.map((q) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, GEM.tall - 0.35, 6).translate(0, (GEM.tall - 0.35) / 2, 0), stoneM));
    const gemMat = new THREE.MeshStandardMaterial({ color: '#ffd56a', emissive: '#ffb030', emissiveIntensity: 0.15, roughness: 0.2, metalness: 0.2 });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.3, 1), gemMat);
    crystal.position.y = BEAM_Y;
    g.add(crystal);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,220,120,0.9)', 'rgba(255,160,40,0)'), depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    halo.scale.setScalar(2.6);
    halo.position.y = BEAM_Y;
    g.add(halo);
    g.position.set(q.x, 0, q.z);
    scene.add(g);
    return { q, crystal, gemMat, halo, k: 0 };
  });
  const doors = grotto.doors.map((d) => {
    const db = new Batch().as('stone');
    db.add(new THREE.BoxGeometry(TILE - 0.1, WALL.tall + 0.3, 0.7).translate(0, (WALL.tall + 0.3) / 2, 0), '#5c5850');
    // A sun carved on it, and a groove round the edge.
    db.as('plain').add(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 12).rotateX(Math.PI / 2).translate(0, 1.8, 0.37), '#c9a55a');
    for (let k = 0; k < 8; k++) db.add(new THREE.BoxGeometry(0.08, 0.32, 0.04).translate(0, 0.62, 0).rotateZ((k / 8) * Math.PI * 2).translate(0, 1.8, 0.37), '#c9a55a');
    const g = db.mesh();
    g.position.set(d.x, 0, d.z);
    scene.add(g);
    return { d, g };
  });
  const runes = grotto.runes.map((r) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.6, 6).rotateX(-Math.PI / 2), glow('#7fb8ff', 0.8));
    ring.position.set(r.x, 0.02, r.z);
    scene.add(ring);
    return { r, ring, flash: 0 };
  });

  // --- Beams of light ----------------------------------------------------------------------------
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe8b0', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffb560', transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
  const unit = new THREE.CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2);
  const segPool = Array.from({ length: 40 }, () => {
    const core = new THREE.Mesh(unit, beamMat), soft = new THREE.Mesh(unit, glowMat);
    core.visible = soft.visible = false;
    scene.add(core, soft);
    return { core, soft };
  });
  const sparkMat = new THREE.SpriteMaterial({ map: softDot('rgba(255,240,200,1)', 'rgba(255,190,90,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(sparkMat); s.visible = false; scene.add(s); return s; });

  // --- Fog creatures -------------------------------------------------------------------------------
  const fogTex = softDot('rgba(170,165,200,0.85)', 'rgba(120,110,160,0)');
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#c8a0ff' });
  const fogs = grotto.fogs.map((f, n) => {
    const g = new THREE.Group(), puffs = [];
    for (let k = 0; k < 7; k++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, depthWrite: false, transparent: true }));
      g.add(s);
      puffs.push({ s, p: k * 0.9 + n, y: 0.4 + (k % 4) * 0.55 });
    }
    const eyes = [-0.16, 0.16].map((e) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), eyeMat); m.position.set(e, 1.6, 0.35); g.add(m); return m; });
    scene.add(g);
    return { f, g, puffs, eyes };
  });

  // --- Coins, lanterns, the finish, the secret -----------------------------------------------------
  const coins = grotto.coins.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });
  const checkpoints = grotto.checkpoints.map((cp) => {
    if (cp.start) return null;
    const g = stoneLantern();
    g.position.set(cp.x, 0, cp.z);
    scene.add(g);
    return g;
  });
  const cpLight = new THREE.PointLight('#ffad5c', 0, 12, 1.6);
  scene.add(cpLight);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const g of [dead, lit]) { g.position.set(fin.x, 0.16, fin.z); g.scale.setScalar(0.75); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(fin.x, 5, fin.z);
  scene.add(finishLight);
  const secret = emberMesh('#ff5a3a');
  if (grotto.secret) secret.position.set(grotto.secret.x, grotto.secret.y, grotto.secret.z);
  else secret.visible = false;
  scene.add(secret);
  // Drips of water catching the light.
  const dripMat = new THREE.SpriteMaterial({ map: softDot('rgba(200,230,255,1)', 'rgba(150,200,255,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  const drips = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(dripMat); s.scale.setScalar(0.12); scene.add(s); return { s, x: rand() * (W - 4) + 1, z: rand() * (D - 4) + 1, p: rand() }; });
  updates.push((t) => { for (const d of drips) { const k = (t * 0.5 + d.p) % 1; d.s.position.set(d.x, 5 - k * 5, d.z); } });

  return {
    scene,
    coins,
    sun,
    cpOn: false,
    update(t, dt, sim, body) {
      for (const u of updates) u(t, dt);
      for (const f of flows) f.flow(t);
      if (body) carry.position.set(body.pos.x, body.pos.y + 1.6, body.pos.z);
      for (const { l, flame, light } of lamps) {
        flame.visible = l.lit;
        if (l.lit) flame.scale.setScalar(0.8 + Math.sin(t * 13 + l.x) * 0.08);
        light.intensity = l.lit ? 8 : 0;
      }
      for (const mm of mirrors) {
        const want = angleOf(mm.m.kind);
        let d = want - mm.a;
        if (Math.abs(d) > 0.001) mm.a += Math.sign(d) * Math.min(Math.abs(d), (Math.PI / 2) * (dt / MIRROR.swing));
        mm.face.rotation.y = mm.a;
      }
      for (const { s, g } of sleds) g.position.set((s.solid.min[0] + s.solid.max[0]) / 2, 0, (s.solid.min[2] + s.solid.max[2]) / 2);
      for (const gg of gems) {
        gg.k += ((gg.q.lit ? 1 : 0) - gg.k) * Math.min(1, dt * 8);
        gg.gemMat.emissiveIntensity = 0.15 + gg.k * 3;
        gg.halo.material.opacity = gg.k;
        gg.crystal.rotation.y = t * (0.4 + gg.k * 2);
      }
      for (const { d, g } of doors) g.position.y = -d.open * (WALL.tall + 0.4);
      for (const r of runes) {
        r.flash = Math.max(0, r.flash - dt);
        r.ring.material.emissiveIntensity = 0.8 + Math.sin(t * 2 + r.r.x) * 0.3 + r.flash * 4;
      }
      // Beams: a bright core in a soft glow, one segment between each bend.
      let n = 0, sp = 0;
      for (const beam of sim.beams) {
        for (let k = 0; k + 1 < beam.pts.length && n < segPool.length; k++) {
          const a = beam.pts[k], c = beam.pts[k + 1], len = Math.hypot(c.x - a.x, c.z - a.z);
          if (len < 0.01) continue;
          const seg = segPool[n++], yaw = Math.atan2(c.x - a.x, c.z - a.z), mid = [(a.x + c.x) / 2, BEAM_Y, (a.z + c.z) / 2];
          seg.core.visible = seg.soft.visible = true;
          seg.core.position.set(...mid);
          seg.soft.position.set(...mid);
          seg.core.rotation.set(0, yaw, 0);
          seg.soft.rotation.set(0, yaw, 0);
          seg.core.scale.set(0.05, 0.05, len);
          const w = 0.18 + Math.sin(t * 9 + k) * 0.02;
          seg.soft.scale.set(w, w, len);
        }
        // Sparkles where it ends.
        const end = beam.pts.at(-1);
        for (let k = 0; k < 4 && sp < sparks.length; k++) {
          const s = sparks[sp++], a = t * 3 + k * 1.6;
          s.visible = true;
          s.position.set(end.x + Math.cos(a) * 0.15, BEAM_Y + Math.sin(t * 7 + k) * 0.12, end.z + Math.sin(a) * 0.15);
          s.scale.setScalar(0.35 + Math.sin(t * 11 + k) * 0.1);
        }
      }
      for (; n < segPool.length; n++) segPool[n].core.visible = segPool[n].soft.visible = false;
      for (; sp < sparks.length; sp++) sparks[sp].visible = false;
      for (const { f, g, puffs, eyes } of fogs) {
        const fade = f.gone ? f.fade : 0;
        g.visible = fade < 1;
        if (!g.visible) continue;
        g.position.set(f.x, 0, f.z);
        g.rotation.y = f.drift ? (f.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : body ? Math.atan2(body.pos.x - f.x, body.pos.z - f.z) : 0;
        for (const p of puffs) {
          p.s.position.set(Math.sin(t * 1.3 + p.p) * 0.25, p.y + Math.sin(t * 1.7 + p.p) * 0.12 + fade * 1.5, Math.cos(t * 1.1 + p.p) * 0.25);
          p.s.scale.setScalar((1.1 + Math.sin(t * 2 + p.p) * 0.15) * (1 - fade * 0.5));
          p.s.material.opacity = 0.85 * (1 - fade);
        }
        for (const e of eyes) e.visible = !f.gone;
      }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      crystals.forEach((c, i) => { c.rotation.y = Math.sin(t * 0.3 + i) * 0.1; });
      if (secret.visible && grotto.secret) { secret.userData.spin(t); secret.position.y = grotto.secret.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
      cpLight.intensity = this.cpOn ? 16 * (0.9 + Math.sin(t * 9) * 0.05) : 0;
    },
    /** A reset rune flashes as the mirrors swing back. */
    flashRune(x, z) { for (const r of runes) if (r.r.x === x && r.r.z === z) r.flash = 1; },
    setCleared(c) { this.cleared = c; scene.fog.density = c ? 0.025 : 0.035; },
    setTime() { return 1.0; }, // (deep in the cave, it is the same by day or night)
    lightCheckpoint(i) {
      const g = checkpoints[i];
      if (!g) return;
      g.userData.light();
      cpLight.position.set(g.position.x, 1.6, g.position.z);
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
      for (const mm of mirrors) mm.a = angleOf(mm.m.kind);
    },
  };
}
