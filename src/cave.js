// What the Rumbling Cave looks like: an old mine tunnel through the cliffs, three lanes
// wide, lit by glowing crystals, with a great boulder rolling down it. Draws a run
// built by runner.js; the tunnel runs from z = 0 towards -z.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, canvasTexture, flameCoin, emberMesh } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { LANES } from './runner.js';

const HALF = 3.3; // half the floor's width
export const BOULDER = 2.3; // the boulder's radius

export function buildCave(dash) {
  const scene = new THREE.Scene(), rand = seeded(23), b = new Batch(), updates = [];
  scene.fog = new THREE.FogExp2('#231d1b', 0.05);
  scene.background = new THREE.Color('#231d1b');
  const end = -dash.length;

  const hemi = new THREE.HemisphereLight('#c9b8a6', '#3a2a22', 1.3);
  scene.add(hemi);
  const sun = sunLight(scene);
  sun.intensity = 0.7; // a little light falling through cracks above
  sun.color.set('#ffd9b0');
  sun.userData.from.set(0.35, 1, 0.5).normalize();
  sun.castShadow = false; // no sunlight shadows under the cliff
  // A warm light that travels with Wren, so the tunnel around her is always lit.
  const glowLight = new THREE.PointLight('#ffb070', 14, 16, 1.4);
  scene.add(glowLight);

  // --- Floor: one strip per lane, with holes cut where the pits are ------------
  const pits = dash.things.filter((t) => t.kind === 'P');
  b.as('stone');
  LANES.forEach((x, lane) => {
    const holes = pits.filter((p) => p.lane === lane).sort((a, c) => c.near - a.near);
    let from = 12;
    for (const h of [...holes, { near: end - 14, far: end - 14 }]) {
      const len = from - h.near;
      if (len > 0.01) b.add(new THREE.BoxGeometry(1.7, 1, len).translate(0, -0.5, 0), lane === 1 ? '#7a6f63' : '#71675c', x, 0, from - len / 2); // edge to edge: overlapping tops would flicker
      from = h.far;
    }
  });
  for (const side of [-1, 1]) {
    b.add(new THREE.BoxGeometry(HALF - 2.55 + 0.6, 1, dash.length + 26).translate(0, -0.5, 0), '#5f564d', side * (2.55 + (HALF - 2.55 + 0.6) / 2), 0, (12 + end - 14) / 2);
  }
  // Dark lines between the lanes, so they are easy to see. (Flat and unlit: very long thin
  // boxes upset the lighting maths and the glow effect.)
  const lineMat = new THREE.MeshBasicMaterial({ color: '#2a231e' });
  for (const x of [-0.86, 0.86]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.08, dash.length + 26).rotateX(-Math.PI / 2), lineMat);
    l.position.set(x, 0.012, (12 + end - 14) / 2);
    scene.add(l);
  }
  b.as('plain');
  // Far below each hole, a dull red glow.
  for (const p of pits) b.add(new THREE.BoxGeometry(1.7, 0.1, p.near - p.far), '#5a1a0a', p.x, -6, (p.near + p.far) / 2);

  // --- Walls and roof: rough rock, timber props, glowing crystals --------------
  const rocks = ['#6b6158', '#5e554d', '#74695e', '#57504a'];
  b.as('stone');
  // (a chimney in the roof over the secret's perches: the tunnel opens up, high and narrow)
  const P = dash.perches, chim = P.length ? { near: P[0].near + 4, far: P.at(-1).far - 4, top: P.at(-1).top + 4 } : null;
  const inChimney = (z) => chim && z < chim.near && z > chim.far;
  for (let z = 16; z > end - 20; z -= 2.2 + rand() * 1.2) {
    for (const side of [-1, 1]) {
      const s = 1.6 + rand() * 1.3;
      b.add(new THREE.DodecahedronGeometry(s, 0).scale(1, 1.8 + rand(), 1.2), rocks[Math.floor(rand() * 4)], side * (HALF + 1.2 + rand() * 0.6), 1.6 + rand() * 1.5, z, rand() * 6);
    }
    const s = 2 + rand() * 1.5;
    b.add(new THREE.DodecahedronGeometry(s, 0).scale(2.2, 0.8, 1.3), rocks[Math.floor(rand() * 4)], (rand() - 0.5) * 3, inChimney(z) ? chim.top + 1.5 + rand() : 6.6 + rand(), z, rand() * 6);
    if (inChimney(z)) for (const side of [-1, 1]) for (let y = 5; y < chim.top; y += 3.2) {
      const s2 = 1.6 + rand() * 1.2;
      b.add(new THREE.DodecahedronGeometry(s2, 0).scale(1, 1.6, 1.2), rocks[Math.floor(rand() * 4)], side * (HALF + 1.3 + rand() * 0.5), y + rand(), z, rand() * 6);
    }
  }
  // The secret's perches: shelves of rock jutting from the chimney's wall, one above another.
  for (const p of P) {
    const side = Math.sign(p.x) || 1, zc = (p.near + p.far) / 2, len = p.near - p.far;
    b.add(new THREE.BoxGeometry(1.8, 0.35, len), '#6b6158', p.x, p.top - 0.175, zc);
    b.add(new THREE.BoxGeometry(HALF + 1.4 - Math.abs(p.x) + 0.7, 0.9, len * 0.9).translate(0, -0.45, 0), '#5e554d', side * ((Math.abs(p.x) - 0.7 + HALF + 1.4) / 2), p.top - 0.3, zc); // (its inner face set back from the shelf's)
  }
  for (let z = -6; z > end; z -= 12) {
    if (inChimney(z)) continue;
    b.as('bark');
    for (const side of [-1, 1]) b.add(new THREE.BoxGeometry(0.35, 5.4, 0.35).translate(0, 2.7, 0), '#5b4330', side * (HALF + 0.1), 0, z);
    b.add(new THREE.BoxGeometry(HALF * 2 + 0.8, 0.4, 0.4).translate(0, 5.5, 0), '#5b4330', 0, 0, z);
  }
  // Crystals glow in clusters on the walls.
  const crystalColours = ['#5fe8ff', '#b78cff', '#6dffc3'];
  const crystals = [];
  for (let z = 4; z > end; z -= 7 + rand() * 6) {
    const side = rand() < 0.5 ? -1 : 1, col = crystalColours[Math.floor(rand() * 3)], cl = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 + rand() * 0.2, 0).scale(0.6, 2.2, 0.6), glow(col, 2.2));
      c.position.set((rand() - 0.5) * 0.5, rand() * 0.4, (rand() - 0.5) * 0.6);
      c.rotation.set((rand() - 0.5) * 0.8, rand() * 3, side * (0.5 + rand() * 0.4));
      cl.add(c);
    }
    cl.position.set(side * (HALF + 0.2), 1.2 + rand() * 2.5, z);
    scene.add(cl);
    crystals.push(cl);
  }

  // --- Things in the way, and boost pads --------------------------------------
  const boostTex = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#0b2b33'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7ff6ff'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const y = 60 + i * 70; g.beginPath(); g.moveTo(24, y + 30); g.lineTo(64, y - 10); g.lineTo(104, y + 30); g.stroke(); }
  });
  boostTex.wrapT = THREE.RepeatWrapping;
  const boostMat = new THREE.MeshStandardMaterial({ map: boostTex, emissive: '#ffffff', emissiveMap: boostTex, emissiveIntensity: 1.6, roughness: 0.5 });
  updates.push((t) => { boostTex.offset.y = -t * 1.5; });
  for (const t of dash.things) {
    const z = (t.near + t.far) / 2, len = t.near - t.far;
    if (t.kind === 'L') {
      b.as('bark').add(new THREE.CylinderGeometry(0.34, 0.36, 1.6, 9).rotateZ(Math.PI / 2).translate(0, 0.34, 0), '#7a5638', t.x, 0, z, (rand() - 0.5) * 0.2);
      b.as('plain').add(new THREE.CircleGeometry(0.33, 9).rotateY(Math.PI / 2).translate(0.81, 0.34, 0), '#c9a070', t.x, 0, z);
    } else if (t.kind === 'T') {
      b.as('stone').add(new THREE.CylinderGeometry(0.25, 0.75, 2.8, 7).translate(0, 1.4, 0), rocks[Math.floor(rand() * 4)], t.x, 0, z, rand() * 6);
      b.add(new THREE.DodecahedronGeometry(0.55, 0), rocks[0], t.x + 0.2, 0.3, z + 0.3, rand() * 6);
    } else if (t.kind === 'B') {
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.5, len).rotateX(-Math.PI / 2), boostMat);
      pad.position.set(t.x, 0.02, z);
      scene.add(pad);
    }
  }
  b.as('plain');
  scene.add(b.mesh());

  // --- The boulder --------------------------------------------------------------
  const boulderGeo = new THREE.IcosahedronGeometry(BOULDER, 1);
  const pos = boulderGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); v.multiplyScalar(0.9 + ((Math.sin(v.x * 3.1) + Math.cos(v.y * 2.3 + v.z)) * 0.04 + 0.05)); pos.setXYZ(i, v.x, v.y, v.z); }
  boulderGeo.computeVertexNormals();
  const rb = new Batch().as('stone');
  rb.add(boulderGeo, '#8a7f73');
  const boulder = rb.mesh();
  const roll = new THREE.Group();
  roll.add(boulder);
  scene.add(roll);
  // Dust kicked up behind it.
  const dustMat = new THREE.SpriteMaterial({ map: softDot('rgba(190,170,150,0.6)', 'rgba(150,130,110,0)'), depthWrite: false, transparent: true });
  const dust = Array.from({ length: 10 }, (_, i) => { const s = new THREE.Sprite(dustMat); scene.add(s); return { s, p: i / 10 }; });

  // --- Coins, the secret ember, and the way out ----------------------------------
  const coins = dash.coins.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });
  const secret = emberMesh('#ff5a3a');
  secret.position.set(dash.secret.x, dash.secret.y, dash.secret.z);
  scene.add(secret);

  // Daylight at the end of the tunnel, and a lantern to light there.
  const exit = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 4, 8), new THREE.MeshBasicMaterial({ color: '#fff4dc', fog: false }));
  exit.position.set(0, 3, end - 14);
  scene.add(exit);
  const exitGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,240,210,0.9)', 'rgba(255,220,170,0)'), depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  exitGlow.scale.set(22, 14, 1);
  exitGlow.position.set(0, 3, end - 13);
  scene.add(exitGlow);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.scale.setScalar(0.6); l.position.set(HALF - 0.4, 0, end - 4); scene.add(l); }
  lit.visible = false;
  const line = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  line.position.set(0, 0.02, end);
  scene.add(line);

  let cleared = false, day = true;
  const applyFog = () => { scene.fog.density = cleared ? 0.028 : 0.05; };
  return {
    scene,
    coins,
    sun,
    /** Draw the boulder and the moving things. `sim` is the DashSim. */
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      const bz = sim.z + sim.gap + BOULDER * 0.4;
      roll.position.set(0, BOULDER, bz);
      boulder.rotation.x = -bz / BOULDER;
      boulder.position.y = Math.abs(Math.sin(t * 9)) * 0.06;
      dust.forEach((d) => {
        const k = (t * 0.9 + d.p) % 1;
        d.s.position.set(Math.sin(d.p * 40) * 2.6, 0.4 + k * 2.2, bz + BOULDER * 0.6 + k * 3);
        d.s.scale.setScalar(1 + k * 2.5);
        d.s.material.opacity = 0.5;
      });
      glowLight.position.set(sim.x, 3, sim.z - 2);
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) secret.userData.spin(t);
      if (lit.visible) lit.userData.flicker(t);
      crystals.forEach((c, i) => { c.rotation.y = Math.sin(t * 0.3 + i) * 0.1; });
    },
    setTime(d) { day = d; applyFog(); return day ? 1.0 : 1.0; },
    /** After the first win, the dust settles: the tunnel is clearer to see. */
    setCleared(c) { cleared = c; applyFog(); },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      lit.visible = false;
      dead.visible = true;
    },
  };
}
