// What the Echoing Canyon looks like: draws canyonWorld.js. A deep canyon floor of pink sand and
// stones, walls of banded red and violet rock standing sheer all round, a shallow stream winding
// across between cottonwood trees, the tall spire in the middle with its stair and the land's dark
// great lantern on top, old cliff dwellings in a hollow high in the wall, a rope bridge far overhead,
// and old paintings on the rock.
import * as THREE from 'three';
import { Batch, seeded, flameCoin, canvasTexture, softDot } from './build.js';
import { archway, greatLantern, groundHeight, buildGate } from './meadow.js';
import { nearLine } from './jungleWorld.js';
import { landGround, cliffRing, motes } from './landView.js';
import {
  CANYON_O, R, BASE, PATH, ONWARD, NORTH, WALL, SPIRE, SPIRE_TOP, BROOCH, NEEDLE, STREAM, STREAM_HALF, WATER, DWELLINGS, CANYON_GAMES, ARRIVE, BOULDERS, CANYON_COINS, spireSolids, fromStream,
} from './canyonWorld.js';
import { smooth } from './outlands.js';

const tilt = (x, z, i) => ((Math.abs(Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453) % 1) - 0.5) * 0.1;
export const CANYON_BANDS = ['#9a3f2a', '#b5583a', '#7d4a5a', '#c98a5a', '#8a3a30', '#a8665a', '#6e4458'];
const ROCKS = ['#9a4a34', '#8a4a48', '#a65a3c', '#7a4446'];

/** A cottonwood: a pale grey trunk forking low, and a broad, light-green crown. */
export function cottonwood(b, rand, x, y, z, s = 1) {
  const was = b.kind, h = (3.6 + rand() * 1.6) * s, lean = (rand() - 0.5) * 0.2;
  b.as('bark').add(new THREE.CylinderGeometry(0.2 * s, 0.4 * s, h, 7).translate(0, h / 2, 0).rotateZ(lean).rotateX(tilt(x, z, 0)), '#8a8274', x, y, z, rand() * 6);
  for (let i = 0; i < 3; i++) {
    const len = (1.4 + rand()) * s;
    b.add(new THREE.CylinderGeometry(0.07 * s, 0.16 * s, len, 5).translate(0, len / 2, 0).rotateZ(-0.6 - rand() * 0.4).translate(-Math.sin(lean) * h * 0.7, h * 0.7, 0).rotateX(tilt(x, z, i + 1)), '#857c6e', x, y, z, i * 2.1 + rand());
  }
  b.as('leaves');
  for (let i = 0; i < 5; i++) {
    const r = (1.1 + rand() * 0.8) * s, a = (i / 5) * Math.PI * 2;
    b.add(new THREE.IcosahedronGeometry(r, 0).rotateY(i * 1.3 + r * 3).rotateX(tilt(x, z, i + 4)).scale(1, 0.7, 1).translate(Math.cos(a) * 1.3 * s - Math.sin(lean) * h, h + 0.4 * s + (i % 2) * 0.5 * s, Math.sin(a) * 1.3 * s), ['#7d9a4a', '#8aa656', '#6e8c42', '#94ae62'][i % 4], x, y, z, 0);
  }
  b.as(was);
}

/** The canyon's paintings on the rock: spirals, hands, and a flame in a ring. */
function paintingTexture() {
  return canvasTexture(256, 128, (g) => {
    g.clearRect(0, 0, 256, 128);
    g.strokeStyle = g.fillStyle = 'rgba(240,226,200,0.85)';
    g.lineWidth = 4;
    // a spiral
    g.beginPath();
    for (let t = 0; t < 18; t += 0.1) { const r = t * 1.9; g.lineTo(50 + Math.cos(t) * r, 64 + Math.sin(t) * r); }
    g.stroke();
    // a flame in a ring
    g.beginPath(); g.arc(140, 60, 30, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(140, 36); g.quadraticCurveTo(156, 62, 140, 80); g.quadraticCurveTo(124, 62, 140, 36); g.fill();
    // hands
    g.fillStyle = 'rgba(200,90,60,0.8)';
    for (const [hx, hy] of [[208, 40], [228, 82]]) {
      g.beginPath(); g.ellipse(hx, hy, 9, 11, 0, 0, Math.PI * 2); g.fill();
      for (let f = 0; f < 5; f++) { const a = -2.5 + f * 0.42; g.beginPath(); g.ellipse(hx + Math.cos(a) * 15, hy + Math.sin(a) * 15, 3, 6, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); }
    }
  });
}

export function buildCanyon() {
  const scene = new THREE.Group();
  scene.position.set(CANYON_O.x, 0, CANYON_O.z);
  const rand = seeded(417), solids = [], updates = [];
  const ground = (x, z) => groundHeight(x + CANYON_O.x, z + CANYON_O.z); // (local)
  const toLocal = (pts) => pts.map(([x, z]) => [x - CANYON_O.x, z - CANYON_O.z]);
  const pathIn = toLocal(PATH.pts), pathOn = toLocal(ONWARD.pts), pathNorth = toLocal(NORTH.pts);
  const spireFoot = [SPIRE.x + Math.cos(SPIRE.a0) * (SPIRE.r + 1.6), SPIRE.z + Math.sin(SPIRE.a0) * (SPIRE.r + 1.6)];
  const trails = [[[ARRIVE.x, ARRIVE.z], [10, -8], spireFoot], ...CANYON_GAMES.map((g) => [[SPIRE.x, SPIRE.z], [g.x * 0.6, g.z * 0.6], [g.x * 0.88, g.z * 0.88]]), [[SPIRE.x, SPIRE.z], [-14, -5], pathOn[0]]];
  const nearPath = (x, z) => Math.min(nearLine(pathIn, x, z).d, nearLine(pathOn, x, z).d, nearLine(pathNorth, x, z).d, ...trails.map((t) => nearLine(t, x, z).d));
  const inDeg = (Math.atan2(ARRIVE.z, ARRIVE.x) * 180) / Math.PI, onDeg = ONWARD.deg, upDeg = NORTH.deg;
  const off = (deg, g) => Math.abs(((deg - g + 540) % 360) - 180);

  // --- Ground: pink sand, pale stones, grass by the stream, red rock on the steep -----------------
  const sand = new THREE.Color('#c99272'), pink = new THREE.Color('#d6a488'), rust = new THREE.Color('#a8603e'), grass = new THREE.Color('#7f8c48'),
    rock = new THREE.Color('#8e4634'), pebbles = new THREE.Color('#b8a48e'), dirt = new THREE.Color('#9c6a50');
  const paint = (c, x, z, y, slope) => {
    c.copy(sand).lerp(pink, (Math.sin(x * 0.19) * Math.cos(z * 0.23) + 1) / 2 * 0.7 + rand() * 0.12);
    c.lerp(rust, Math.max(0, Math.sin(x * 0.08 + 1) * Math.sin(z * 0.1 + 2)) * 0.5);
    let stone = 0.12, leaves = 0;
    const s = fromStream(x, z), wet = 1 - smooth(STREAM_HALF + 0.5, STREAM_HALF + 4.5, s);
    if (wet > 0 && Math.hypot(x, z) < R) { c.lerp(grass, wet * 0.75); leaves = wet * 0.6; }
    const bed = 1 - smooth(STREAM_HALF - 0.4, STREAM_HALF + 0.4, s);
    if (bed > 0) { c.lerp(pebbles, bed * 0.85); stone = Math.max(stone, bed); }
    const steep = smooth(0.6, 1.2, slope);
    if (steep > 0) { c.lerp(rock, steep * 0.9); stone = Math.max(stone, steep); }
    const p = nearPath(x, z);
    if (p < 1.6) c.lerp(dirt, smooth(1.6, 0.7, p) * 0.6);
    return [stone, 1 - stone * 0.5 - leaves * 0.5, leaves];
  };
  scene.add(landGround(CANYON_O, [-32, 46, -30, 52.5], paint));
  scene.add(landGround(CANYON_O, [-32, -9.5, -45, -30], paint)); // (the north-west rim, where the Badlands' ground stops)

  // --- The walls: sheer and banded, all round, with ways out to the Badlands and the Gloomwood ------
  const rocks = new Batch();
  const dw = DWELLINGS.deg;
  cliffRing(rocks, rand, { r: R + 1, ground, bands: CANYON_BANDS, cap: '#b0785a', deep: 6, gaps: [[inDeg, 7], [onDeg, 7], [upDeg, 7], [dw, 9]], height: () => [WALL - 5, WALL - 1] });
  cliffRing(rocks, rand, { r: R + 6.5, ground, bands: CANYON_BANDS, cap: '#a87050', deep: 9, seg: 3, lift: 0.13, gaps: [[inDeg, 9], [onDeg + 2, 9], [upDeg, 9]], height: () => [WALL - 2, WALL + 3] });
  // Boulders along the foot of the walls.
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2, d = R - 0.5 + rand() * 1.4, x = Math.cos(a) * d, z = Math.sin(a) * d, deg = (a * 180) / Math.PI;
    if (off(deg, inDeg) < 9 || off(deg, onDeg) < 9 || off(deg, upDeg) < 9 || off(deg, dw) < 11 || CANYON_GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < 4) || fromStream(x, z) < STREAM_HALF + 1) continue;
    const s = 0.6 + rand() * 1.0;
    rocks.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.3, 0.75, 1.1).rotateY(rand() * 6).rotateX(tilt(x, z, i)), ROCKS[i % ROCKS.length], x, ground(x, z) + s * 0.2, z);
    solids.push({ kind: 'cyl', x, z, r: s * 1.15, bottom: -50, top: ground(x, z) + s * 0.8 });
  }
  // Fallen boulders about the floor.
  BOULDERS.forEach((bo, i) => {
    const y = ground(bo.x, bo.z);
    rocks.as('stone').add(new THREE.DodecahedronGeometry(bo.s, 1).scale(1.25, 0.8, 1.05).rotateY(i * 1.7).rotateX(tilt(bo.x, bo.z, i)), ROCKS[(i + 1) % ROCKS.length], bo.x, y + bo.s * 0.2, bo.z);
    solids.push({ kind: 'cyl', x: bo.x, z: bo.z, r: bo.s * 1.1, bottom: -50, top: y + bo.s * 0.8 + 0.1, cam: true });
  });
  // The cuts in and out: tumbled rocks along their sides.
  for (const [line, n] of [[pathIn, 22], [pathOn, 26], [pathNorth, 26]]) {
    for (let i = 0; i < n; i++) {
      const k = 1 + Math.floor(rand() * (line.length - 1)), f = rand(), [ax, az] = line[k - 1], [bx, bz] = line[k];
      const px = ax + (bx - ax) * f, pz = az + (bz - az) * f, a = rand() * Math.PI * 2, o = 2.6 + rand() * 2.5, x = px + Math.cos(a) * o, z = pz + Math.sin(a) * o;
      if (nearPath(x, z) < 2.3 || Math.hypot(x, z) < R - 2 || Math.hypot(x, z) > R + 13) continue; // (the far end of each cut is the next land's)
      const s = 0.5 + rand() * 0.9;
      rocks.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.8, 1).rotateY(rand() * 6).rotateX(tilt(x, z, i + 50)), ROCKS[i % ROCKS.length], x, ground(x, z) + s * 0.25, z);
    }
  }

  // --- The cliff dwellings: a shelf of rock in a hollow high in the wall, little houses on it --------
  {
    const a = (dw * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), yaw = Math.atan2(-ca, -sa); // (local +z faces the canyon's middle)
    const at = (along, out) => [ca * (R + 3.6 - out) + -sa * along, sa * (R + 3.6 - out) + ca * along]; // along the wall, and out from the back of the hollow
    const shelf = ground(ca * (R + 4), sa * (R + 4)) + 0, top = Math.max(7.2, shelf) + 0.03;
    const [sx, sz] = at(0, 0);
    rocks.as('stone').add(new THREE.BoxGeometry(11.6, top + 2, 5.6).translate(0, (top - 2) / 2, 0), '#8a4434', sx, 0, sz, yaw);
    rocks.as('stone').add(new THREE.BoxGeometry(11.0, 0.35, 5.2).translate(0, top + 0.16, 0.1), '#a35c40', sx, 0, sz, yaw);
    const rooms = [[-4, 0.6, 2.2, 2.0], [-1.6, 0.9, 2.4, 3.1], [1.1, 0.5, 2.6, 2.4], [3.7, 0.8, 2.0, 1.9], [-0.3, 0.6, 2.0, 1.4]];
    rooms.slice(0, DWELLINGS.rooms).forEach(([along, out, w, h], i) => {
      const [x, z] = at(along, out), y = top + 0.33 + (i === 4 ? 3.1 : 0);
      rocks.as('blocks').add(new THREE.BoxGeometry(w, h, 2.2 - (i % 2) * 0.1).translate(0, h / 2, 0), ['#c48a5c', '#b87e52', '#cc9466'][i % 3], x, y, z, yaw + (i % 2 ? 0.02 : -0.02));
      // a dark doorway (T-shaped, some of them) and a window
      rocks.as('plain').add(new THREE.BoxGeometry(0.6, Math.min(1.3, h - 0.4), 0.06).translate(0, Math.min(1.3, h - 0.4) / 2 + 0.02, 1.11 - (i % 2) * 0.05), '#2a1810', x, y, z, yaw + (i % 2 ? 0.02 : -0.02));
      if (i % 2 === 0) rocks.add(new THREE.BoxGeometry(1.0, 0.3, 0.06).translate(0, Math.min(1.3, h - 0.4) - 0.1, 1.115), '#2a1810', x, y, z, yaw - 0.02);
      if (w > 2.1) rocks.add(new THREE.BoxGeometry(0.34, 0.3, 0.06).translate(w * 0.3, h * 0.62, 1.12 - (i % 2) * 0.05), '#2a1810', x, y, z, yaw + (i % 2 ? 0.02 : -0.02));
      // beams poking out under the roof
      rocks.as('bark');
      for (let k = 0; k < 3; k++) rocks.add(new THREE.CylinderGeometry(0.06, 0.07, 0.6, 5).rotateX(Math.PI / 2).translate((k - 1) * w * 0.3, h - 0.2 - k * 0.01, 1.3 - (i % 2) * 0.05), '#5a4030', x, y, z, yaw + (i % 2 ? 0.02 : -0.02));
    });
    // A ladder leaning up to the upper room.
    {
      const [x, z] = at(0.9, 1.6);
      rocks.as('bark');
      for (const s of [-0.28, 0.28]) rocks.add(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 5).translate(s, 1.8, 0).rotateX(-0.25), '#6a4c34', x, top + 0.33, z, yaw);
      for (let k = 0; k < 8; k++) rocks.add(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 4).rotateZ(Math.PI / 2).translate(0, 0.3 + k * 0.42, 0).rotateX(-0.25), '#7a5a3e', x, top + 0.33, z, yaw);
    }
  }

  // --- The spire: banded rock, its stair winding up, the great lantern on top ----------------------
  const ms = spireSolids();
  const layers = 11;
  for (let i = 0; i < layers; i++) {
    const y0 = BASE - 0.6 + (i * (SPIRE_TOP + 0.62 - BASE)) / layers - (i ? 0.05 : 0), y1 = BASE - 0.6 + ((i + 1) * (SPIRE_TOP + 0.62 - BASE)) / layers;
    const r = SPIRE.r * (1.02 + (i % 2) * 0.03), top = i === layers - 1;
    rocks.as('stone').add(new THREE.CylinderGeometry(r * (top ? 0.99 : 1), r * 1.01, y1 - y0, 12, 1, !top).translate(0, (y0 + y1) / 2, 0).rotateY(i * 0.7), CANYON_BANDS[i % CANYON_BANDS.length], SPIRE.x, 0, SPIRE.z);
  }
  ms.forEach((s, k) => {
    if (s.kind !== 'box') return;
    const [ax, ay, az] = s.min, [bx, by, bz] = s.max;
    rocks.as('stone').add(new THREE.BoxGeometry(bx - ax, by - ay, bz - az).translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), ROCKS[k % ROCKS.length], SPIRE.x, 0, SPIRE.z, s.yaw);
  });
  solids.push(...ms);
  const dark = greatLantern(false), lit = greatLantern(true);
  for (const g of [dark, lit]) { g.position.set(SPIRE.x, SPIRE_TOP + 0.02, SPIRE.z); scene.add(g); }
  lit.visible = false;
  const glow = new THREE.PointLight('#ffb062', 0, 50, 1.3);
  glow.position.set(SPIRE.x, SPIRE_TOP + 6.4, SPIRE.z);
  scene.add(glow);
  updates.push((t) => { if (lit.visible) lit.userData.flicker(t); });
  solids.push({ kind: 'cyl', x: SPIRE.x, z: SPIRE.z, r: 0.6, bottom: SPIRE_TOP - 1, top: SPIRE_TOP + 8 });

  // --- The needle: a slender column of banded rock, out on its own, a flat top ----------------------
  {
    const layers = 6;
    for (let i = 0; i < layers; i++) {
      const y0 = BASE - 0.8 + (i * (NEEDLE.top + 0.8 - BASE)) / layers - (i ? 0.04 : 0), y1 = BASE - 0.8 + ((i + 1) * (NEEDLE.top + 0.8 - BASE)) / layers, top = i === layers - 1;
      const r = NEEDLE.r * (1.18 - i * 0.03) * (1 + (i % 2) * 0.03);
      rocks.as('stone').add(new THREE.CylinderGeometry(top ? NEEDLE.r * 1.02 : r * 0.97, r, y1 - y0, 9, 1, !top).translate(0, (y0 + y1) / 2, 0).rotateY(i * 0.9 + 0.3), CANYON_BANDS[(i + 3) % CANYON_BANDS.length], NEEDLE.x, 0, NEEDLE.z);
    }
    solids.push({ kind: 'cyl', x: NEEDLE.x, z: NEEDLE.z, r: NEEDLE.r, bottom: -50, top: NEEDLE.top, look: 'mesa' });
  }

  // --- Hazel's swift brooch, beside the great lantern: a little silver bird, glinting ----------------
  const brooch = new THREE.Group();
  {
    const silver = new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 0.9, roughness: 0.25, emissive: '#c8d8ff', emissiveIntensity: 0.35 });
    const bodyM = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8).scale(1, 0.7, 2.1), silver);
    brooch.add(bodyM);
    for (const side of [-1, 1]) {
      // (long swept-back wings, a swift's)
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.62, 4).scale(1, 1, 0.25).rotateZ(side * (Math.PI / 2 - 0.25)).translate(side * 0.3, 0, 0.12), silver);
      wing.rotation.y = side * 0.5;
      brooch.add(wing);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 4).scale(1, 1, 0.3).rotateX(-Math.PI / 2).translate(0, 0, 0.32), silver);
    brooch.add(tail);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: '#c8323a', emissive: '#ff4050', emissiveIntensity: 0.9 }));
    gem.position.set(0, 0.06, -0.12);
    brooch.add(gem);
    const shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(230,240,255,0.9)', 'rgba(200,220,255,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    shine.scale.setScalar(0.9);
    brooch.add(shine);
    brooch.position.set(BROOCH.x, BROOCH.y, BROOCH.z);
    brooch.visible = false;
    scene.add(brooch);
    updates.push((t) => {
      if (brooch.parent !== scene) return; // (taken: flying onto her)
      brooch.rotation.y = t * 1.2;
      brooch.position.y = BROOCH.y + Math.sin(t * 2) * 0.08;
      shine.material.opacity = 0.5 + Math.sin(t * 5) * 0.3;
    });
  }

  // --- The rope bridge, far overhead, from rim to rim ------------------------------------------------
  {
    const a0 = (-28 * Math.PI) / 180, a1 = a0 + Math.PI, y0 = WALL + 1.5, rr = R + 3;
    const p0 = new THREE.Vector3(Math.cos(a0) * rr, y0, Math.sin(a0) * rr), p1 = new THREE.Vector3(Math.cos(a1) * rr, y0 - 0.6, Math.sin(a1) * rr);
    const dir = p1.clone().sub(p0), len = dir.length(), yaw = Math.atan2(dir.x, dir.z), n = Math.round(len / 0.55);
    const sag = (t) => -Math.sin(t * Math.PI) * 4.2;
    rocks.as('planks');
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = p0.clone().lerp(p1, t);
      rocks.add(new THREE.BoxGeometry(1.5, 0.07, 0.36).rotateZ(tilt(p.x, p.z, i) * 0.6), ['#6a4c34', '#5e4430', '#74563a'][i % 3], p.x, p.y + sag(t), p.z, yaw);
    }
    rocks.as('plain');
    for (const side of [-1, 1]) for (const up of [0.05, 0.95]) {
      for (let i = 0; i < 24; i++) {
        const t0 = i / 24, t1 = (i + 1) / 24, q0 = p0.clone().lerp(p1, t0), q1 = p0.clone().lerp(p1, t1);
        q0.y += sag(t0) + up; q1.y += sag(t1) + up;
        const ox = Math.cos(yaw) * 0.75 * side, oz = -Math.sin(yaw) * 0.75 * side, mid = q0.clone().add(q1).multiplyScalar(0.5), seg = q1.clone().sub(q0);
        const geo = new THREE.CylinderGeometry(0.03, 0.03, seg.length(), 4).translate(0, seg.length() / 2, 0);
        geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), seg.clone().normalize()));
        rocks.add(geo.translate(q0.x - mid.x, q0.y - mid.y, q0.z - mid.z), '#8a7a5e', mid.x + ox, mid.y, mid.z + oz);
      }
    }
  }
  scene.add(rocks.mesh({}, 'canyon rocks'));

  // --- Paintings on the rock, near the way in ----------------------------------------------------
  {
    const a = ((inDeg + 26) * Math.PI) / 180, d = R + 0.85, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), new THREE.MeshStandardMaterial({ map: paintingTexture(), transparent: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, ground(x, z) + 3.2, z);
    m.rotation.y = Math.atan2(-x, -z);
    scene.add(m);
  }

  // --- The stream: shallow water over pale stones ------------------------------------------------
  {
    const pts = [];
    for (let k = 1; k < STREAM.length; k++) {
      const [ax, az] = STREAM[k - 1], [bx, bz] = STREAM[k], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8);
      for (let i = k === 1 ? 0 : 1; i <= n; i++) pts.push([ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]);
    }
    const pos = [], idx = [], uv = [], w = STREAM_HALF + 0.35;
    let run = 0;
    pts.forEach(([x, z], i) => {
      const [px, pz] = pts[Math.max(0, i - 1)], [nx, nz] = pts[Math.min(pts.length - 1, i + 1)], dx = nx - px, dz = nz - pz, l = Math.hypot(dx, dz);
      if (i) run += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      pos.push(x - (dz / l) * w, WATER, z + (dx / l) * w, x + (dz / l) * w, WATER, z - (dx / l) * w);
      uv.push(0, run / 4, 1, run / 4);
      if (i) { const o = (i - 1) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const tex = canvasTexture(64, 128, (g) => {
      g.fillStyle = '#4f8a8a'; g.fillRect(0, 0, 64, 128);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(220,240,240,${0.15 + (i % 4) * 0.06})`; g.fillRect((i * 37) % 64, (i * 53) % 128, 2 + (i % 3) * 3, 1 + (i % 2)); }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const water = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#7ab0b0', map: tex, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.78, side: THREE.DoubleSide }));
    water.name = 'canyon stream';
    scene.add(water);
    updates.push((t) => { tex.offset.y = -t * 0.35; });
  }

  // --- The games' archways ---------------------------------------------------------------------
  const entrances = CANYON_GAMES.map((game) => {
    const en = archway(game, solids, ground);
    scene.add(en.group);
    updates.push(en.update);
    return en;
  });
  const arch = (x, z, gap) => CANYON_GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < gap);

  // --- Coins ------------------------------------------------------------------------------------
  const coins = CANYON_COINS.map((cn) => {
    const mesh = flameCoin();
    mesh.position.set(cn.x, cn.y, cn.z);
    scene.add(mesh);
    return { ...cn, mesh };
  });
  const coinNear = (x, z, gap) => coins.some((cn) => Math.hypot(x - cn.x, z - cn.z) < gap);

  // --- Cottonwoods along the stream, scrub and grass about the floor --------------------------------
  const plants = new Batch(), placed = [];
  const room = (x, z, r) => placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > r + pr);
  const busy = (x, z, gap) => nearPath(x, z) < gap || Math.hypot(x - SPIRE.x, z - SPIRE.z) < SPIRE.r + 3 || arch(x, z, 4 + gap) || coinNear(x, z, 1.4)
    || BOULDERS.some((b) => Math.hypot(x - b.x, z - b.z) < b.s + 1.5) || Math.hypot(x - ARRIVE.x, z - ARRIVE.z) < 4;
  for (let k = 0, tries = 0; k < 14 && tries < 3000; tries++) {
    const a = rand() * Math.PI * 2, d = 4 + rand() * (R - 6), x = Math.cos(a) * d, z = Math.sin(a) * d, s = fromStream(x, z);
    if (s < STREAM_HALF + 1.2 || s > STREAM_HALF + 4.5 || busy(x, z, 2.2) || !room(x, z, 3)) continue;
    cottonwood(plants, rand, x, ground(x, z) - 0.1, z, 0.9 + rand() * 0.4);
    solids.push({ kind: 'cyl', x, z, r: 0.42, bottom: -50, top: 60 });
    placed.push([x, z, 2]);
    k++;
  }
  for (let k = 0, tries = 0; k < 30 && tries < 3000; tries++) {
    const a = rand() * Math.PI * 2, d = 4 + rand() * (R - 5), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (fromStream(x, z) < STREAM_HALF + 0.8 || busy(x, z, 1.6) || !room(x, z, 0.9)) continue;
    // A low, grey-green shrub: a few rounded clumps.
    plants.as('leaves');
    const y = ground(x, z);
    for (let i = 0; i < 3; i++) plants.add(new THREE.IcosahedronGeometry(0.4 + rand() * 0.25, 0).scale(1, 0.7, 1).rotateY(i + k).rotateX(tilt(x, z, i)), ['#8a9a6a', '#7a8a5e', '#9aa878'][i], x + (rand() - 0.5) * 0.7, y + 0.2, z + (rand() - 0.5) * 0.7);
    placed.push([x, z, 0.7]);
    k++;
  }
  scene.add(plants.mesh({}, 'canyon plants'));
  const tuftGeo = new THREE.ConeGeometry(0.1, 0.5, 3).scale(1, 1, 0.3).translate(0, 0.22, 0);
  const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }), 700);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), at = new THREE.Vector3(), c = new THREE.Color();
  let nt = 0;
  for (let tries = 0; tries < 12000 && nt < tufts.count; tries++) {
    const a = rand() * Math.PI * 2, d = rand() * (R + 1), x = Math.cos(a) * d, z = Math.sin(a) * d, s = fromStream(x, z);
    if (busy(x, z, 1.2) || s < STREAM_HALF + 0.3 || (s > STREAM_HALF + 6 && rand() < 0.7)) continue;
    e.set((rand() - 0.5) * 0.5, rand() * 6, (rand() - 0.5) * 0.5);
    const k = 0.6 + rand() * 0.8;
    tufts.setMatrixAt(nt, m4.compose(at.set(x, ground(x, z), z), q.setFromEuler(e), sc.set(k, k, k)));
    tufts.setColorAt(nt, c.set(['#8a9a50', '#a0a860', '#b8a868', '#7a8a48'][nt % 4]));
    nt++;
  }
  tufts.count = nt;
  scene.add(tufts);

  // --- Dust drifting in the light, and swifts wheeling high between the walls ------------------------
  const dust = motes(scene, 22, { color: ['rgba(255,226,200,0.8)', 'rgba(255,226,200,0)'], size: [3, 8], opacity: 0.14, drift: 3,
    place: (i) => { const a = i * 2.4, d = 4 + (i % 7) * 3.4; return [Math.cos(a) * d, BASE + 2 + (i % 4) * 2.5, Math.sin(a) * d]; } });
  const birdMat = new THREE.MeshBasicMaterial({ color: '#2a2020', side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.12).translate(0.25 * s, 0, 0), birdMat); g.add(w); }
    scene.add(g);
    birds.push({ g, r: 8 + i * 3, h: WALL - 6 + (i % 3) * 2.5, k: i * 1.7, sp: 0.25 + (i % 3) * 0.06 });
  }
  updates.push((t) => {
    dust.update(t);
    for (const b of birds) {
      const a = t * b.sp + b.k;
      b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(t + b.k) * 1.2, Math.sin(a) * b.r);
      b.g.rotation.set(0, -a, 0);
      const flap = Math.sin(t * 9 + b.k) * 0.5;
      b.g.children[0].rotation.z = flap; b.g.children[1].rotation.z = -flap;
    }
  });

  // Solids into the world's measurements.
  for (const s of solids) {
    if (s.kind === 'cyl') { s.x += CANYON_O.x; s.z += CANYON_O.z; }
    else if (s.o) { s.o = [s.o[0] + CANYON_O.x, s.o[1] + CANYON_O.z]; }
    else { s.min[0] += CANYON_O.x; s.max[0] += CANYON_O.x; s.min[2] += CANYON_O.z; s.max[2] += CANYON_O.z; }
  }

  // --- The gate on, up into the Gloomwood, with its ember bowl (built in the world's measurements) ---
  const outer = new THREE.Group();
  outer.position.set(-CANYON_O.x, 0, -CANYON_O.z);
  scene.add(outer);
  const gates = { forest: buildGate(solids, ONWARD.gate, false, 0.6), mountain: buildGate(solids, NORTH.gate, false, 0.6) };
  for (const g of Object.values(gates)) { outer.add(g.group); updates.push(g.update); }

  return {
    root: scene,
    world: { solids, groundAt: groundHeight },
    coins,
    entrances,
    gates,
    update(t, dt) {
      for (const u of updates) u(t, dt);
      for (const cn of coins) if (cn.mesh.visible) { cn.mesh.rotation.y = t * 2.4 + cn.x; cn.mesh.position.y = cn.y + Math.sin(t * 2 + cn.z) * 0.08; }
    },
    /** Day or night. Returns how the canyon's air and light look, for main.js to blend in. */
    setTime(day) {
      for (const b of birds) b.g.visible = day;
      return day
        ? { fog: '#cfa48c', density: 0.017, hemi: ['#ffeadc', '#5a3024', 1.35], sun: ['#ffd8b0', 1.6], exposure: 1.0 }
        : { fog: '#1f1824', density: 0.028, hemi: ['#665c8c', '#120c12', 0.7], sun: ['#aab4e0', 0.5], exposure: 1.15 };
    },
    setProgress(save) {
      for (const en of entrances) en.set(save.embers[en.game.id] ?? {}, !!save.embers[en.game.id]?.finish);
      const all = CANYON_GAMES.every((g) => save.embers[g.id]?.finish) && !!save.eagleFreed; // (and its boss freed)
      lit.visible = all;
      dark.visible = !all;
      glow.intensity = all ? 60 : 0;
      // (the brooch: there once the great lantern is lit, until she takes it)
      if (brooch.parent === scene) brooch.visible = all && !save.glide;
    },
    brooch,
    /** Hands the brooch over, to fly onto her. */
    takeBrooch() { return brooch; },
  };
}
