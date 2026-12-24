// What the Sled Run looks like: draws slopeWorld.js. A long open mountainside of snow running down
// between banks of deep drifts and frosted firs, groves of firs to weave through, grey rocks with
// snow on their backs, kickers of packed snow with little flags at their lips, dark crevasses right
// across the slope (each with its thin bridge of snow), the steps of ice on the shelf, lantern
// posts on either side of the run, peaks all round, and the great lantern at the bottom.
import * as THREE from 'three';
import { Batch, seeded, flameCoin, emberMesh, glow } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';
import { snowFir } from './highland.js';
import { LENGTH, base, cx, hw, edges, ground, gradeAt, KICKERS, CREVASSES, TREES, ROCKS, STEPS, COINS, CHECKPOINTS, FINISH, SECRET } from './slopeWorld.js';

/** A box whose top and bottom follow the slope: x0..x1 across, s0..s1 down, its top at top(s) and its bottom at bottom(s). */
function sloped(x0, x1, s0, s1, top, bottom) {
  const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const s = s0 + (0.5 - p.getZ(i)) * (s1 - s0);
    p.setXYZ(i, x0 + (p.getX(i) + 0.5) * (x1 - x0), p.getY(i) > 0 ? top(s) : bottom(s), -s);
  }
  g.computeVertexNormals();
  return g;
}

export function buildSlope() {
  const scene = new THREE.Scene(), rand = seeded(53), b = new Batch(), updates = [];
  scene.fog = new THREE.FogExp2('#dfe8f0', 0.009);
  scene.background = new THREE.Color('#dfe8f0');
  const hemi = new THREE.HemisphereLight('#f4f8ff', '#8a96a4', 1.2);
  scene.add(hemi);
  const sun = sunLight(scene);

  // --- The mountainside: rows down the slope, deep where a crevasse cuts across -------------------
  const rows = [];
  for (let s = -30; s <= LENGTH + 50; s += 1) {
    const c = CREVASSES.find((q) => s > q.s && s < q.s + q.len);
    if (c) continue;
    rows.push({ s, deep: false });
    for (const q of CREVASSES) if (q.s >= s && q.s < s + 1) rows.push({ s: q.s, deep: false }, { s: q.s, deep: true }, { s: q.s + q.len, deep: true }, { s: q.s + q.len, deep: false });
  }
  const U = []; // (across: from the middle of the run, out past the banks either side)
  for (let u = -60; u <= 60; u += 1.25) U.push(u);
  const pos = [], col = [], idx = [], c3 = new THREE.Color();
  for (const r of rows) {
    const [eL, eR] = edges(r.s), mid = cx(r.s);
    for (const u of U) {
      const x = mid + u, beyond = Math.max(eL - x, x - eR, 0);
      let y;
      if (r.deep) y = base(r.s) - 9;
      else if (beyond > 0) y = base(r.s) + Math.min(14, beyond * 0.7 + beyond * beyond * 0.05);
      else y = ground(x, r.s) ?? base(r.s);
      // (the kickers are drawn on their own; leave the snow under them flat)
      if (!r.deep && beyond === 0) for (const k of KICKERS) if (r.s >= k.s && r.s <= k.s + k.len && Math.abs(x - (cx(k.s) + k.off)) <= k.w / 2) y = base(r.s);
      pos.push(x, y, -r.s);
      const n = (Math.sin(x * 1.7 + r.s * 0.9) + Math.sin(x * 0.4 - r.s * 1.3)) * 0.012;
      if (r.deep) c3.set('#3c5a76');
      else if (beyond > 0) c3.setRGB(0.9 + n, 0.93 + n, 0.97 + n);
      else c3.setRGB(0.95 + n, 0.97 + n, 0.99 + n);
      col.push(c3.r, c3.g, c3.b);
    }
  }
  const nu = U.length;
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < nu - 1; j++) {
    const a = i * nu + j, c = a + nu;
    idx.push(a, a + 1, c, a + 1, c + 1, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const slope = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  slope.receiveShadow = true;
  scene.add(slope);

  // --- Kickers, with a flag either side of the lip ----------------------------------------------
  for (const k of KICKERS) {
    const x = cx(k.s) + k.off;
    b.as('plain').add(sloped(x - k.w / 2, x + k.w / 2, k.s, k.s + k.len, (s) => base(s) + (k.h * (s - k.s)) / k.len + 0.01, (s) => base(s) - 0.4), '#e6f0f7', 0, 0, 0);
    for (const side of [-1, 1]) {
      const fx = x + side * (k.w / 2 + 0.4), fs = k.s + k.len, fy = base(fs);
      b.as('bark').add(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5).translate(0, 0.8, 0), '#5a4a3e', fx, fy, -fs);
      b.as('plain').add(new THREE.BoxGeometry(0.03, 0.3, 0.45).translate(0, 1.42, 0.22), side < 0 ? '#2f6db0' : '#c03a32', fx, fy, -fs);
    }
  }
  // --- The crevasses' bridges, and a lip of snow along each edge ----------------------------------
  for (const c of CREVASSES) {
    const x = cx(c.s) + c.bridge.off, w = c.bridge.w;
    b.as('plain').add(sloped(x - w / 2, x + w / 2, c.s - 0.05, c.s + c.len + 0.05, (s) => base(s) + 0.01, (s) => base(s) - 1.4), '#eef4f8', 0, 0, 0);
    b.add(sloped(x - w / 2 + 0.3, x + w / 2 - 0.3, c.s + 0.5, c.s + c.len - 0.5, (s) => base(s) - 1.39, (s) => base(s) - 2.2), '#a8c4d8', 0, 0, 0);
    // (icicles hanging under the bridge)
    for (let k = 0; k < 6; k++) { const s = c.s + 0.6 + k * (c.len - 1.2) / 5; b.add(new THREE.ConeGeometry(0.12, 0.9, 5).rotateX(Math.PI), '#cfe4f2', x + (k % 2 ? 0.5 : -0.5), base(s) - 2.6, -s); }
  }
  // --- The steps of ice ---------------------------------------------------------------------------
  for (const t of STEPS) {
    b.as('stone').add(sloped(t.x0, t.x1, t.s0, t.s1, () => t.top - 0.02, (s) => base(s) - 1), ['#9cc4dc', '#a8cce2', '#92bcd6', '#a2c8de'][t.i], 0, 0, 0);
    b.as('plain').add(sloped(t.x0 + 0.08, t.x1 - 0.08, t.s0 + 0.08, t.s1 - 0.08, () => t.top + 0.1, () => t.top - 0.06), '#f4f8fa', 0, 0, 0);
  }
  const secret = emberMesh('#ff5a3a');
  secret.position.set(SECRET.x, SECRET.y, -SECRET.s);
  scene.add(secret);

  // --- Firs and rocks on the run, and firs thick on the banks ---------------------------------------
  for (const t of TREES) snowFir(b, rand, t.x, ground(t.x, t.s) - 0.1, -t.s, 1.15 + rand() * 0.35, 1);
  for (const r of ROCKS) {
    const y = ground(r.x, r.s);
    b.as('stone').add(new THREE.DodecahedronGeometry(1, 0).scale(r.r, r.h, r.r * 0.9).rotateY(rand() * 3), ['#7e8890', '#8a949c', '#747e86'][Math.floor(rand() * 3)], r.x, y, -r.s);
    b.as('plain').add(new THREE.DodecahedronGeometry(1, 0).scale(r.r * 0.7, r.h * 0.45, r.r * 0.6), '#f4f8fa', r.x - 0.1, y + r.h * 0.72, -r.s + 0.2);
  }
  for (let s = -20; s < LENGTH + 40; s += 3.5) for (const side of [-1, 1]) {
    if (rand() < 0.25) continue;
    const [eL, eR] = edges(s), beyond = 2 + rand() * 30, x = side < 0 ? eL - beyond : eR + beyond;
    snowFir(b, rand, x, base(s) + Math.min(14, beyond * 0.7 + beyond * beyond * 0.05) - 0.2, -s - rand() * 2, 1.1 + rand() * 0.6, 1);
  }
  // --- Peaks all round ----------------------------------------------------------------------------------
  b.as('stone');
  for (let i = 0; i < 16; i++) {
    const s = -60 + (i / 15) * (LENGTH + 160), side = i % 2 ? 1 : -1, x = cx(s) + side * (110 + rand() * 50), h = 60 + rand() * 50, r = 30 + rand() * 18, y = base(s) - 10 - i * 0.13;
    b.add(new THREE.ConeGeometry(r, h, 6).translate(0, h / 2, 0), ['#8a98a6', '#9aa8b4', '#7e8c9a'][i % 3], x, y, -s);
    b.as('plain').add(new THREE.ConeGeometry(r * 0.44, h * 0.44, 6).translate(0, h * 0.78 + 0.3, 0), '#f4f7f9', x, y, -s);
    b.as('stone');
  }
  scene.add(b.mesh({}, 'sled run'));

  // --- Lantern posts either side of the run, and the great lantern at the bottom ------------------
  const posts = CHECKPOINTS.map((cp) => [-1, 1].map((side) => {
    const [eL, eR] = edges(cp.s), x = side < 0 ? eL + 1.2 : eR - 1.2, g = stoneLantern();
    g.position.set(x, base(cp.s), -cp.s);
    scene.add(g);
    return g;
  }));
  const cpLight = new THREE.PointLight('#ffad5c', 0, 16, 1.6);
  scene.add(cpLight);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const g of [dead, lit]) { g.position.set(FINISH.x, base(FINISH.s + 6), -(FINISH.s + 6)); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 50, 1.3);
  finishLight.position.set(FINISH.x, base(FINISH.s) + 6, -(FINISH.s + 6));
  scene.add(finishLight);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw(FINISH.s), 0.4).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  line.position.set(FINISH.x, base(FINISH.s) + 0.03, -FINISH.s);
  scene.add(line);

  // --- Coins ------------------------------------------------------------------------------------------
  const coins = COINS.map((c) => { const m = flameCoin(); m.position.set(c.x, c.y, -c.s); scene.add(m); return m; });

  // --- The sled, and the snow it throws up -------------------------------------------------------
  const sb = new Batch();
  sb.as('planks').add(new THREE.BoxGeometry(0.8, 0.08, 1.5).translate(0, 0.22, 0), '#9a6a3e');
  for (const x of [-0.34, 0.34]) {
    sb.as('plain').add(new THREE.BoxGeometry(0.06, 0.06, 1.7).translate(x, 0.03, 0.05), '#5a4a3e');
    sb.add(new THREE.TorusGeometry(0.16, 0.03, 5, 8, Math.PI / 2).rotateY(Math.PI / 2).translate(x, 0.19, -0.8), '#5a4a3e');
    for (const z of [-0.5, 0.5]) sb.add(new THREE.BoxGeometry(0.05, 0.18, 0.05).translate(x, 0.12, z), '#7a5a3e');
  }
  sb.add(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 4).rotateZ(Math.PI / 2).translate(0, 0.32, -0.62), '#c8a878'); // (the rope she holds)
  const sledMesh = sb.mesh({}, 'sled');
  sledMesh.rotation.order = 'YXZ';
  scene.add(sledMesh);
  const puffs = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 5, 4), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return { m, life: 0, vx: 0, vy: 0, vz: 0 }; });
  let puffAt = 0, puffI = 0;

  let day = true, cleared = false;
  return {
    scene,
    coins,
    sun,
    sled: sledMesh,
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) { secret.userData.spin(t); secret.position.y = SECRET.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(120, finishLight.intensity + dt * 150); }
      if (!sim) return;
      // The sled: turned the way she's going, tipped with the slope (or nose up in the air).
      sledMesh.position.set(sim.x, sim.y, -sim.s);
      sledMesh.rotation.y = -sim.heading;
      const pitch = sim.grounded ? -Math.atan(gradeAt(sim.s)) : Math.max(-0.5, Math.min(0.35, Math.atan2(sim.vy, sim.speed + 0.1)));
      sledMesh.rotation.x += (pitch - sledMesh.rotation.x) * Math.min(1, dt * 10);
      sledMesh.rotation.z = sim.grounded ? -sim.heading * 0.15 : 0;
      // Snow spraying up off the runners, more when she carves.
      puffAt -= dt;
      if (sim.grounded && sim.speed > 5 && puffAt <= 0) {
        puffAt = 0.03;
        const p = puffs[puffI++ % puffs.length];
        p.m.position.set(sim.x + (rand() - 0.5) * 0.6, sim.y + 0.1, -sim.s + 0.8);
        Object.assign(p, { life: 0.6, vx: (rand() - 0.5) * 2 - Math.sin(sim.heading) * 2, vy: 1 + rand() * 1.5, vz: 1 + rand() });
      }
      for (const p of puffs) {
        if (p.life <= 0) { p.m.material.opacity = 0; continue; }
        p.life -= dt;
        p.vy -= 6 * dt;
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
        p.m.material.opacity = Math.max(0, p.life) * 1.2;
        p.m.scale.setScalar(1 + (0.6 - p.life) * 2);
      }
    },
    setCleared(c) { cleared = c; this.setTime(day); },
    setTime(d) {
      day = d;
      const p = d ? { fog: '#dfe8f0', density: 0.009, hemi: ['#f4f8ff', '#8a96a4', 1.2], sun: ['#fff8ee', 1.35], exposure: 0.95 }
        : { fog: '#1a2232', density: 0.016, hemi: ['#7a8ab8', '#2a3040', 0.85], sun: ['#c0d0f0', 0.5], exposure: 1.15 };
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
      for (const g of posts[i] ?? []) g.userData.light();
      const g = posts[i]?.[0];
      if (g) cpLight.position.set(CHECKPOINTS[i].x, g.position.y + 2, g.position.z);
      cpLight.intensity = 18;
    },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      for (const pair of posts) for (const g of pair) g.userData.douse();
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
      cpLight.intensity = 0;
    },
  };
}
