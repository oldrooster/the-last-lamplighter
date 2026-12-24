// What the Thorn Maze looks like: draws mazeWorld.js. Walls of thorn hedge far taller than Wren,
// dark and tangled, spiked with long thorns; a mossy floor; old lamp stones in three dead ends;
// shapeless fog wraiths hanging in the passages, thickening and thinning; the clearing in the
// middle with the lantern, three little bowls round its foot that light as the lamp stones do;
// and thick dark undergrowth all round.
import * as THREE from 'three';
import { Batch, seeded, glow, softDot, flameCoin, emberMesh, mat } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { GRID, B, HEDGE, at, LAMPS, LAMP, WRAITHS, LANTERN, STACK, STEP, SECRET, COINS, START } from './mazeWorld.js';

const LEAF = ['#3a4e34', '#425638', '#344a30', '#48583a'];
const N = GRID.length;

/** An old lamp stone: a stone post with an iron bowl on top. Dark, or lit. */
function lampStone() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(LAMP.r * 0.8, LAMP.r, LAMP.top, 7).translate(0, LAMP.top / 2, 0), mat('#7a7a6e', { roughness: 0.95 })));
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.3, 9, 1, true).translate(0, LAMP.top + 0.15, 0), mat('#2c2622', { metalness: 0.5, roughness: 0.6 }));
  bowl.material.side = THREE.DoubleSide;
  g.add(bowl);
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 7).translate(0, 0.3, 0), glow('#ffb040', 3.5));
  fire.position.y = LAMP.top + 0.2; // (flickering from its base, not bobbing)
  fire.visible = false;
  g.add(fire);
  const light = new THREE.PointLight('#ffa040', 0, 16, 1.4);
  light.position.y = LAMP.top + 0.9;
  g.add(light);
  g.userData = {
    lit: false,
    light() { this.lit = true; fire.visible = true; },
    douse() { this.lit = false; fire.visible = false; light.intensity = 0; },
    tick(t) { fire.scale.set(1, 0.85 + Math.sin(t * 11 + g.position.x) * 0.15, 1); light.intensity = this.lit ? 24 * (0.9 + Math.sin(t * 9) * 0.1) : 0; },
  };
  return g;
}

export function buildMaze() {
  const scene = new THREE.Scene(), rand = seeded(131), b = new Batch();
  scene.fog = new THREE.FogExp2('#4a5850', 0.03);
  scene.background = new THREE.Color('#4a5850');
  const hemi = new THREE.HemisphereLight('#d0e0d0', '#2a2a20', 1.5);
  scene.add(hemi);
  const sun = sunLight(scene);
  const size = N * B, corner = at(0, 0);

  // --- The floor: dark moss and earth -------------------------------------------------------------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size + 80, size + 80, 40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5a6446', roughness: 1 }));
  scene.add(floor);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(8, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4e4434', roughness: 1 }));
  path.position.set(START.x, 0.01, START.z + 2);
  scene.add(path);

  // --- The hedges: a run of tangled green-black along each row, thorns sticking out into the passages ----
  let k = 0;
  for (let gy = 0; gy < N; gy++) {
    for (let gx = 0; gx < N;) {
      if (GRID[gy][gx] !== '#') { gx++; continue; }
      let e = gx;
      while (e + 1 < N && GRID[gy][e + 1] === '#') e++;
      const a = at(gx, gy), c = at(e, gy), w = c.x - a.x + B, h = HEDGE + (k % 5) * 0.17 + (gy % 2) * 0.05; // (each run its own height)
      b.as('leaves').add(new THREE.BoxGeometry(w, h, B).translate(0, h / 2, 0), LEAF[k % 4], (a.x + c.x) / 2, 0, a.z);
      // Tangles on top, and lumps along the sides.
      for (let x = gx; x <= e; x++) {
        const p = at(x, gy);
        b.add(new THREE.DodecahedronGeometry(1.1 + rand() * 0.5, 0).scale(1, 0.6, 1), LEAF[(k + x) % 4], p.x + (rand() - 0.5), h + 0.1 + rand() * 0.4, p.z + (rand() - 0.5), rand() * 6);
        // Thorns: long pale spikes into each open block beside it.
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (GRID[gy + dy]?.[x + dx] !== '.') continue;
          b.as('bark');
          for (let t = 0; t < 5; t++) {
            const along = (rand() - 0.5) * (B - 0.6), y = 0.4 + rand() * (HEDGE - 1), len = 0.35 + rand() * 0.3;
            const geo = new THREE.ConeGeometry(0.045, len, 4).rotateZ(-Math.PI / 2).translate(len / 2, 0, 0).rotateY(Math.atan2(-dy, dx) + (rand() - 0.5) * 0.5);
            b.add(geo, '#a8a08a', p.x + dx * (B / 2) + (dy ? along : 0), y, p.z + dy * (B / 2) + (dx ? along : 0));
          }
          b.as('leaves');
          if (rand() < 0.5) b.add(new THREE.DodecahedronGeometry(0.5 + rand() * 0.3, 0), LEAF[(k + x + 1) % 4], p.x + dx * (B / 2 + 0.05), 0.6 + rand() * 3.5, p.z + dy * (B / 2 + 0.05), rand() * 6);
        }
      }
      k++;
      gx = e + 1;
    }
  }

  // --- Thick dark undergrowth all round (the maze is seen from high above, so nothing tall) -------------
  b.as('leaves');
  for (let i = 0; i < 260; i++) {
    const a = rand() * Math.PI * 2, r = size / 2 + 3.5 + rand() * 16, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x - START.x) < 3.5 && z > size / 2) continue; // (the way in)
    const sz = 1.2 + rand() * 1.6;
    b.add(new THREE.DodecahedronGeometry(sz, 0).scale(1, 0.55 + rand() * 0.3, 1), ['#1e3020', '#24382a', '#2a3c26', '#1a2a1e'][i % 4], x, sz * 0.25 + (i % 7) * 0.031, z, rand() * 6);
  }

  // --- The secret's column, and the lantern's clearing ------------------------------------------------
  b.as('stone').add(new THREE.CylinderGeometry(STACK.r, STACK.r + 0.4, STACK.top + 1, 9).translate(0, (STACK.top - 1) / 2, 0), '#6a6a5e', STACK.x, 0, STACK.z, 0.3);
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2;
    b.add(new THREE.DodecahedronGeometry(0.34, 0).scale(1, 1.4, 1), ['#5e6a52', '#6a6a5e', '#4e5a46'][j % 3], STACK.x + Math.cos(a) * (STACK.r - 0.2), STACK.top + 0.32 + (j % 3) * 0.013, STACK.z + Math.sin(a) * (STACK.r - 0.2), a);
  }
  b.add(new THREE.CylinderGeometry(STEP.r, STEP.r + 0.2, STEP.top + 1.2, 8).translate(0, (STEP.top - 1.2) / 2, 0), '#7a7a6e', STEP.x, 0, STEP.z, 1.1);
  b.add(new THREE.CylinderGeometry(LANTERN.r + 0.5, LANTERN.r + 0.7, 0.5, 12).translate(0, 0.25, 0), '#7a7a6e', LANTERN.x, 0, LANTERN.z);
  b.as('plain');
  scene.add(b.mesh({}, 'thorn maze'));
  const secret = emberMesh('#ff5a3a');
  secret.position.set(SECRET.x, SECRET.y, SECRET.z);
  scene.add(secret);

  // --- Lamp stones, the lantern and its three bowls -------------------------------------------------------
  const lamps = LAMPS.map((l) => { const g = lampStone(); g.position.set(l.x, 0, l.z); scene.add(g); return g; });
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.scale.setScalar(0.6); l.position.set(LANTERN.x, 0.5, LANTERN.z); scene.add(l); }
  lit.visible = false;
  const bowls = LAMPS.map((_, i) => {
    const a = (i / 3) * Math.PI * 2 + 0.5, g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.2, 8), mat('#2c2622', { metalness: 0.5 })));
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 6).translate(0, 0.25, 0), glow('#ffb040', 3));
    f.visible = false;
    g.add(f);
    g.position.set(LANTERN.x + Math.cos(a) * 1.75, 0.6, LANTERN.z + Math.sin(a) * 1.75);
    scene.add(g);
    return f;
  });
  const finishLight = new THREE.PointLight('#ffb062', 0, 30, 1.3);
  finishLight.position.set(LANTERN.x, 5, LANTERN.z);
  scene.add(finishLight);

  // --- The wraiths: shapeless churning fog, a darker heart ------------------------------------------------
  const pale = softDot('rgba(214,224,222,0.9)', 'rgba(190,204,200,0)'), darkDot = softDot('rgba(60,70,74,0.9)', 'rgba(60,70,74,0)');
  const wraiths = WRAITHS.map((w) => {
    const g = new THREE.Group(), puffs = [];
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: i < 2 ? darkDot : pale, depthWrite: false, transparent: true }));
      g.add(s);
      puffs.push({ s, ph: i * 0.9 + w.i, y: 0.6 + (i % 4) * 0.45, big: i < 2 ? 1.2 : 1.6 });
    }
    scene.add(g);
    return { g, puffs };
  });

  const coins = COINS.map((c) => { const m = flameCoin(); m.position.set(c.x, c.y, c.z); scene.add(m); return m; });

  const view = {
    scene,
    coins,
    sun,
    update(t, dt, sim) {
      lamps.forEach((l, i) => { if (sim.lit.includes(i) && !l.userData.lit) l.userData.light(); l.userData.tick(t); });
      bowls.forEach((f, i) => { f.visible = sim.lit.includes(i); f.scale.y = 0.85 + Math.sin(t * 10 + i) * 0.15; });
      wraiths.forEach((w, i) => {
        const n = sim.now[i];
        w.g.position.set(n.x, 0, n.z);
        for (const p of w.puffs) {
          p.s.position.set(Math.sin(t * 1.3 + p.ph) * 0.35, p.y + Math.sin(t * 0.9 + p.ph) * 0.2, Math.cos(t * 1.1 + p.ph) * 0.35);
          p.s.scale.setScalar(p.big * (0.6 + n.thick * 0.6));
          p.s.material.opacity = 0.08 + n.thick * 0.8;
          p.s.material.rotation = t * 0.5 + p.ph;
        }
      });
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) { secret.userData.spin(t); secret.position.y = SECRET.y + Math.sin(t * 1.5) * 0.1; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(70, finishLight.intensity + dt * 100); }
    },
    setCleared(cl) { this.cleared = cl; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: '#5a6a60', density: 0.024, hemi: ['#e0eedd', '#3a3a2c', 1.9], sun: ['#e8f0d8', 1.2], exposure: 1.2 }
        : { fog: '#1a2024', density: 0.035, hemi: ['#8a9ab8', '#181818', 1.05], sun: ['#a9b0e0', 0.35], exposure: 1.2 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.8 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(0.3, 1, 0.2).normalize();
      return p.exposure;
    },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      for (const l of lamps) l.userData.douse();
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
    },
  };
  view.setTime(true);
  return view;
}
