// What the Echo Stones look like: draws echoWorld.js. A slot canyon of banded red rock, the sky a
// thin bright crack far above; round chambers along it, joined by narrow passages, each with a
// ring of old carved stones in its sandy floor (each with its own colour and sign), a flat
// listening stone just inside the way in, and a great slab of stone across the way out, carved
// with a spiral, that sinks into the floor when the tune is stepped.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, canvasTexture, flameCoin, emberMesh } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { setSurface, textured } from './surfaces.js';
import { cliffRing } from './landView.js';
import { CANYON_BANDS } from './canyon.js';
import { ROOMS, PASSAGES, LANTERN, START, STACK, STEP, SECRET, COINS, DAIS, inside } from './echoWorld.js';

export const ECHO_FOG = '#c8987a';
/** Each stone's colour, by its note (the lowest first). */
export const STONE_COLORS = ['#e0503a', '#e89a3a', '#e8d04a', '#5ab86a', '#4a8ae0', '#a46ad8'];
const HALF = 2.1;

/** A sign carved in a stone's top: a different one for each note. */
function signTexture(j) {
  return canvasTexture(128, 128, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round';
    const c = w / 2;
    g.beginPath();
    if (j === 0) { g.arc(c, c, 34, 0, Math.PI * 2); g.moveTo(c + 10, c); g.arc(c, c, 10, 0, Math.PI * 2); } // a circle round a dot
    else if (j === 1) { for (let k = 0; k < 3; k++) { g.moveTo(30, 40 + k * 24); g.quadraticCurveTo(64, 20 + k * 24, 98, 40 + k * 24); } } // waves
    else if (j === 2) { for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) { g.moveTo(c + Math.cos(a) * 14, c + Math.sin(a) * 14); g.lineTo(c + Math.cos(a) * 40, c + Math.sin(a) * 40); } } // a sun
    else if (j === 3) { g.moveTo(c, 24); g.lineTo(c, 104); for (const y of [44, 64, 84]) { g.moveTo(c, y); g.lineTo(c - 26, y - 16); g.moveTo(c, y); g.lineTo(c + 26, y - 16); } } // a fern
    else if (j === 4) { for (let a = 0; a < 12; a += 0.1) { const r = 4 + a * 3.2, x = c + Math.cos(a) * r, y = c + Math.sin(a) * r; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); } } // a spiral
    else { g.moveTo(c, 22); g.lineTo(100, c); g.lineTo(c, 106); g.lineTo(28, c); g.closePath(); g.moveTo(c, 44); g.lineTo(c, 84); } // a diamond
    g.stroke();
  });
}

/** A run of banded wall along one side of a passage, from (ax, az) to (bx, bz), blocks only where they're outside the chambers. */
function wallRun(b, rand, a, bb, side, seed) {
  const len = Math.hypot(bb[0] - a[0], bb[1] - a[1]), ux = (bb[0] - a[0]) / len, uz = (bb[1] - a[1]) / len, nx = -uz * side, nz = ux * side;
  let k = seed;
  for (let d = 0; d <= len; d += 2.1) {
    const out = HALF + 0.15, x = a[0] + ux * d + nx * out, z = a[1] + uz * d + nz * out;
    if (ROOMS.some((r) => Math.hypot(x - r.x, z - r.z) < r.r + 1.6) || Math.hypot(x - LANTERN.x, z - LANTERN.z) < LANTERN.r + 1.6) continue;
    const yaw = Math.atan2(nx, nz) + ((k % 3) - 1) * 0.03, deep = 5, w = 2.6;
    const dip = ((k % 3) - 1) * 0.035, top = 12 + ((k * 7) % 5) * 1.1;
    let at = -1.5 - (k % 4) * 0.25, i = 0;
    while (at < top - 0.3) {
      const h = Math.min(top - at, 1.2 + rand() * 1.1), s = 1 - i * 0.03;
      b.as('stone').add(new THREE.BoxGeometry(w * s, h + 0.06, deep * s).translate(0, at + h / 2, deep / 2 - i * 0.05).rotateZ(dip), CANYON_BANDS[(i + k) % CANYON_BANDS.length], x, 0, z, yaw);
      at += h;
      i++;
    }
    k++;
  }
}

export function buildEcho() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(ECHO_FOG, 0.03);
  scene.background = new THREE.Color('#f0d8b8');
  const rand = seeded(97), b = new Batch();
  const hemi = new THREE.HemisphereLight('#ffe8d4', '#6a3424', 1.2);
  scene.add(hemi);
  const sun = sunLight(scene);
  const zs = [START.z, ...ROOMS.map((r) => r.z), LANTERN.z], z0 = Math.max(...zs) + 14, z1 = Math.min(...zs) - 14;

  // --- The floor: sand, paler in the middle of the chambers, with rippled drifts -----------------
  const W = 46, L = z0 - z1, geo = setSurface(new THREE.PlaneGeometry(W, L, 92, Math.round(L * 2)).rotateX(-Math.PI / 2).translate(0, 0, (z0 + z1) / 2), 'turf');
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), surf = geo.attributes.surfA, c = new THREE.Color();
  const sandA = new THREE.Color('#c89068'), sandB = new THREE.Color('#dcae84');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    c.copy(sandA).lerp(sandB, 0.5 + Math.sin(x * 1.3 + z * 0.4) * 0.15 + rand() * 0.25);
    surf.setXYZW(i, 0, 0, 0.3, 0.1);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const ground = new THREE.Mesh(geo, textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  ground.receiveShadow = true;
  scene.add(ground);

  // --- The walls: a ring of banded rock round each chamber, and the passages' walls between -------
  const ringAt = (r, rr) => {
    const rb = new Batch(), gaps = [];
    for (const [px, pz] of [PASSAGES[r.k].a, PASSAGES[r.k + 1]?.b].filter(Boolean)) gaps.push([(Math.atan2(pz - r.z, px - r.x) * 180) / Math.PI, (Math.asin((HALF + 1.4) / (rr + 0.5)) * 180) / Math.PI + 6]);
    cliffRing(rb, rand, { r: rr + 0.5, ground: () => 0, bands: CANYON_BANDS, cap: '#b07858', deep: 6, gaps, height: () => [12, 17] });
    const m = rb.mesh({}, 'echo chamber');
    m.position.set(r.x, 0, r.z);
    scene.add(m);
  };
  for (const r of ROOMS) ringAt(r, r.r);
  ringAt({ ...LANTERN, k: ROOMS.length }, LANTERN.r);
  {
    // (and behind the start, closing the canyon off)
    const sb = new Batch();
    cliffRing(sb, rand, { r: 3.5, ground: () => 0, bands: CANYON_BANDS, cap: '#b07858', deep: 6, gaps: [[-90, 40]], height: () => [12, 15] });
    const m = sb.mesh({}, 'echo start');
    m.position.set(START.x, 0, START.z);
    scene.add(m);
  }
  PASSAGES.forEach(({ a, b: e }, i) => {
    const pb = new Batch();
    for (const side of [-1, 1]) wallRun(pb, rand, a, e, side, i * 7 + (side > 0 ? 3 : 0));
    scene.add(pb.mesh({}, 'echo passage'));
  });

  // --- Each chamber: its stones, its listening stone, its shelves, its slab --------------------------
  const stoneMats = [], doors = [];
  // (two lights, moved to whichever stones are glowing: one for each would be too many)
  const glows = [0, 1].map(() => { const l = new THREE.PointLight('#fff', 0, 9, 1.6); scene.add(l); return l; });
  for (const r of ROOMS) {
    const ms = r.stones.map((s) => {
      // A round stone, its top carved with the note's sign, glowing in the note's colour as it rings.
      b.as('stone').add(new THREE.CylinderGeometry(s.r, s.r + 0.08, s.top + 1, 14).translate(0, (s.top - 1) / 2, 0), s.top > 0.5 ? '#9a6a54' : '#a87a62', s.x, 0, s.z);
      const top = new THREE.MeshStandardMaterial({ map: signTexture(s.j), transparent: true, color: STONE_COLORS[s.j], emissive: STONE_COLORS[s.j], emissiveIntensity: 0.15, roughness: 0.7, depthWrite: false });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(s.r * 0.86, 24).rotateX(-Math.PI / 2), top);
      disc.position.set(s.x, s.top + 0.012, s.z);
      scene.add(disc);
      return { top, j: s.j, s };
    });
    stoneMats.push(ms);
    // The listening stone: flat and pale, a ring cut in it.
    b.as('stone').add(new THREE.CylinderGeometry(DAIS.r, DAIS.r + 0.1, DAIS.top + 1, 16).translate(0, (DAIS.top - 1) / 2, 0), '#c8a88c', r.dais.x, 0, r.dais.z);
    b.as('plain').add(new THREE.RingGeometry(0.55, 0.68, 24).rotateX(-Math.PI / 2), '#6a4434', r.dais.x, DAIS.top + 0.012, r.dais.z);
    for (const s of r.shelves) b.as('stone').add(new THREE.CylinderGeometry(s.r, s.r + 0.25, s.top + 1, 9).translate(0, (s.top - 1) / 2, 0), '#8a4a3a', s.x, 0, s.z, rand() * 6);
    // The slab: a great block across the way out, carved with a spiral.
    const g = new THREE.Group(), w = (HALF + 1.2) * 2;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w, 5.5, 0.9).translate(0, 1.75, 0), mat('#9a5a42', { roughness: 0.95 })));
    const spiral = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshStandardMaterial({ map: signTexture(4), transparent: true, color: '#3a2018', depthWrite: false }));
    for (const side of [-1, 1]) {
      const sp = spiral.clone();
      sp.position.set(0, 2.2, side * 0.46);
      if (side < 0) sp.rotation.y = Math.PI;
      g.add(sp);
    }
    g.position.set(r.door.x, 0, r.door.z);
    g.rotation.y = r.door.yaw;
    scene.add(g);
    doors.push({ g, sink: 0 });
  }

  // --- The secret's column of rock, the ember down in a hollow of rocks on its top -----------------
  b.as('stone').add(new THREE.CylinderGeometry(STACK.r, STACK.r + 0.4, STACK.top + 1, 9).translate(0, (STACK.top - 1) / 2, 0), '#8a4a3a', STACK.x, 0, STACK.z, 0.3);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    b.add(new THREE.DodecahedronGeometry(0.34, 0).scale(1, 1.4, 1), CANYON_BANDS[k % 3], STACK.x + Math.cos(a) * (STACK.r - 0.2), STACK.top + 0.32 + (k % 3) * 0.013, STACK.z + Math.sin(a) * (STACK.r - 0.2), a);
  }
  b.add(new THREE.CylinderGeometry(STEP.r, STEP.r + 0.2, STEP.top + 1.2, 8).translate(0, (STEP.top - 1.2) / 2, 0), '#9a5a42', STEP.x, 0, STEP.z, 1.1);
  const secret = emberMesh('#ff5a3a');
  secret.position.set(SECRET.x, SECRET.y, SECRET.z);
  scene.add(secret);

  // --- Stones and drifts of sand about the floor, out of the way ------------------------------------
  for (let i = 0; i < 160; i++) {
    const x = (rand() - 0.5) * W, z = z1 + rand() * L;
    if (!inside(x, z, -0.2) || inside(x, z, 1.4)) continue; // (only along the foot of the walls)
    b.as('stone').add(new THREE.DodecahedronGeometry(0.2 + rand() * 0.35, 0).scale(1, 0.6, 1), CANYON_BANDS[Math.floor(rand() * 7)], x, 0.05, z, rand() * 6);
  }
  b.as('plain');
  scene.add(b.mesh({}, 'echo stones'));

  // Shafts of light down from the crack of sky, and dust in them.
  const shaftMat = new THREE.SpriteMaterial({ map: softDot('rgba(255,236,200,0.5)', 'rgba(255,236,200,0)'), depthWrite: false, transparent: true, fog: false, opacity: 0.35 });
  for (const r of ROOMS) {
    const s = new THREE.Sprite(shaftMat);
    s.scale.set(5, 16, 1);
    s.position.set(r.x + 1, 8, r.z);
    scene.add(s);
  }

  // --- Coins, and the lantern at the end ---------------------------------------------------------
  const coins = COINS.map((cn) => {
    const m = flameCoin();
    m.position.set(cn.x, cn.y, cn.z);
    scene.add(m);
    return m;
  });
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.scale.setScalar(0.7); l.position.set(LANTERN.x, 0, LANTERN.z - 1.5); scene.add(l); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 30, 1.3);
  finishLight.position.set(LANTERN.x, 4.5, LANTERN.z - 1.5);
  scene.add(finishLight);
  const daisGlow = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 24).rotateX(-Math.PI / 2), glow('#ffd8a0', 1.2));
  scene.add(daisGlow);

  const view = {
    scene,
    coins,
    sun,
    update(t, dt, sim) {
      let g = 0;
      for (const l of glows) l.intensity = 0;
      stoneMats.forEach((ms, k) => {
        for (const m of ms) {
          const on = k === sim.litRoom && sim.lit.has(m.j), crack = k === sim.room && sim.cracked === m.j && sim.wait > 0;
          m.top.emissiveIntensity += ((on ? 2.2 : crack ? 0 : 0.15) - m.top.emissiveIntensity) * Math.min(1, dt * 14);
          m.top.color.set(crack ? '#3a1a14' : STONE_COLORS[m.j]);
          if (on && g < glows.length) { const l = glows[g++]; l.color.set(STONE_COLORS[m.j]); l.position.set(m.s.x, m.s.top + 1.2, m.s.z); l.intensity = 14; }
        }
      });
      doors.forEach((d, k) => {
        if (sim.doors[k].off) d.sink = Math.min(1, d.sink + dt / 1.6);
        else d.sink = 0;
        d.g.position.y = -5.6 * d.sink * d.sink;
        d.g.position.x = ROOMS[k].door.x + (d.sink > 0 && d.sink < 1 ? Math.sin(t * 40) * 0.03 : 0);
      });
      // (the listening stone's ring glows softly, in the chamber she's working on)
      const r = ROOMS[sim.room];
      daisGlow.visible = !!r && sim.phase !== 'playing';
      if (r) { daisGlow.position.set(r.dais.x, DAIS.top + 0.02, r.dais.z); daisGlow.material.opacity = 0.4 + Math.sin(t * 2.5) * 0.25; }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) { secret.userData.spin(t); secret.position.y = SECRET.y + Math.sin(t * 1.5) * 0.1; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(80, finishLight.intensity + dt * 120); }
    },
    setCleared(cl) { this.cleared = cl; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: ECHO_FOG, sky: '#f0d8b8', density: 0.03, hemi: ['#ffe8d4', '#6a3424', 1.2], sun: ['#ffd8b0', 1.3], exposure: 1.0 }
        : { fog: '#2c2230', sky: '#2c2836', density: 0.04, hemi: ['#8a7aa0', '#2a1a18', 0.8], sun: ['#b9b0e0', 0.45], exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.8 : 1);
      scene.background.set(p.sky);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(0.2, 1, 0.1).normalize(); // (from high above: down into the slot)
      shaftMat.opacity = day ? 0.35 : 0.08;
      return p.exposure;
    },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      for (const d of doors) d.sink = 0;
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
    },
  };
  view.setTime(true);
  return view;
}
