// What the Tangled Jungle looks like: draws jungleWorld.js. A round clearing of deep green shade
// under giant trees, palms, ferns and hanging vines, a ruined stepped temple in the middle with the
// jungle's dark great lantern on top, and the games' archways, overgrown, round the edge. Out on
// the marsh between it and the West Gate, the swamp's reeds and dead trees give way to it.
import * as THREE from 'three';
import { Batch, seeded, mat, softDot, flameCoin, spookyTree, firTree } from './build.js';
import { archway, greatLantern, westGround, buildGate } from './meadow.js';
import { EXITS } from './outlands.js';
import { setSurface, textured } from './surfaces.js';
import { fenGroundWorld } from './fenWorld.js';
import {
  JUNGLE_O, R, WATER_FLOOR, PATH_LOCAL, TEMPLE, TEMPLE_TOP, JUNGLE_GAMES, JUNGLE_COINS, ARRIVE,
  groundLocal, templeSolids, nearLine,
} from './jungleWorld.js';

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A slight lean for each piece, worked out from where it stands (so no two faces line up and flicker). */
const tilt = (x, z, i) => ((Math.abs(Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453) % 1) - 0.5) * 0.1;

const LEAVES = ['#2f5a2c', '#3a6a30', '#2a4f2a', '#467a36', '#355f2e'];

/**
 * A giant jungle tree: a tall straight trunk on flared buttress roots, a few thick boughs, a wide
 * umbrella of leaves at the top, and vines hanging down. Returns the trunk's radius at the foot.
 */
export function giantTree(b, rand, x, y, z, s = 1) {
  const h = (12 + rand() * 5) * s, r = 0.75 * s, bark = ['#6b5a44', '#5e5040', '#74624a'][Math.floor(rand() * 3)];
  b.as('bark');
  b.add(new THREE.CylinderGeometry(r * 0.55, r, h, 9).translate(0, h / 2, 0).rotateX(tilt(x, z, 0)), bark, x, y, z, rand() * 6);
  // Buttress roots: thin triangular fins flaring out from the trunk.
  const fin = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2.1 * s, 0), new THREE.Vector2(0, 3.2 * s)]);
  const fins = 5 + Math.floor(rand() * 2);
  for (let i = 0; i < fins; i++) {
    const a = (i / fins) * Math.PI * 2 + rand() * 0.4;
    b.add(new THREE.ExtrudeGeometry(fin, { depth: 0.22 * s, bevelEnabled: false }).translate(r * 0.6, -0.3, -0.11 * s).rotateY(a).rotateX(tilt(x, z, i + 1)), bark, x, y, z, 0);
  }
  // Boughs, and the crown: big flattened clumps spread wide over the top.
  for (let i = 0; i < 4; i++) {
    const a = rand() * Math.PI * 2, len = (3 + rand() * 2) * s;
    b.add(new THREE.CylinderGeometry(0.12 * s, 0.3 * s, len, 6).translate(0, len / 2, 0).rotateZ(-1.0 - rand() * 0.3).translate(0, h * (0.78 + rand() * 0.12), 0), bark, x, y, z, a);
  }
  b.as('leaves');
  const clumps = 6 + Math.floor(rand() * 3), vines = [];
  for (let i = 0; i < clumps; i++) {
    const a = (i / clumps) * Math.PI * 2 + rand(), d = i === 0 ? 0 : (2.5 + rand() * 2.5) * s, cr = (2.4 + rand() * 1.4) * s;
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d, cy = h + (rand() - 0.2) * 1.2 * s;
    b.add(new THREE.IcosahedronGeometry(cr, 0).rotateY(i * 1.3 + cr).rotateX(tilt(x, z, i + 9)).scale(1, 0.5, 1).translate(cx, cy, cz), LEAVES[Math.floor(rand() * LEAVES.length)], x, y, z, 0);
    if (i) vines.push([cx * 0.8, cy - cr * 0.3, cz * 0.8]);
  }
  // Vines and creepers hanging from the crown.
  b.as('moss');
  for (const [vx, vy, vz] of vines) {
    if (rand() < 0.3) continue;
    const len = (4 + rand() * 5) * s;
    b.add(new THREE.CylinderGeometry(0.035, 0.05, len, 4).translate(vx, vy - len / 2, vz).rotateX(tilt(x, z, vx)), '#4a6a32', x, y, z, 0);
    for (let k = 0; k < 2; k++) b.add(new THREE.ConeGeometry(0.16, 0.4, 3).rotateZ(1.2).translate(vx + 0.12, vy - len * (0.25 + k * 0.25), vz).rotateY(k), '#3f7a34', x, y, z, 0);
  }
  return r;
}

/** A palm: a ringed trunk that curves as it rises, a crown of drooping fronds, and coconuts. */
export function palm(b, rand, x, y, z, s = 1) {
  const segs = 5, seg = (1.25 + rand() * 0.45) * s, lean = (rand() - 0.5) * 0.5 + 0.25, dir = rand() * Math.PI * 2;
  let px = 0, py = 0, ang = 0;
  b.as('bark');
  for (let i = 0; i < segs; i++) {
    ang = lean * (i / segs) ** 1.4;
    const g = new THREE.CylinderGeometry(0.16 * s, 0.2 * s, seg + 0.05, 6, 1, i < segs - 1).rotateY(i * 0.5).translate(0, seg / 2, 0).rotateZ(-ang).translate(px, py, 0);
    b.add(g, i % 2 ? '#7a6648' : '#6c5a40', x, y, z, dir);
    px += Math.sin(ang) * seg;
    py += Math.cos(ang) * seg;
  }
  b.as('leaves');
  const fronds = 8;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + rand() * 0.3, len = (2.6 + rand() * 0.8) * s;
    const f = new THREE.ConeGeometry(0.42 * s, len, 4, 1).scale(1, 1, 0.18).rotateX(Math.PI / 2).translate(0, 0, len / 2).rotateZ(tilt(x, z, i)).rotateX(0.35 + rand() * 0.3).rotateY(a);
    b.add(f.translate(px, py, 0), ['#3f7a36', '#4a8a3c', '#35692f'][i % 3], x, y, z, dir);
  }
  b.as('plain');
  for (let i = 0; i < 3; i++) b.add(new THREE.IcosahedronGeometry(0.14 * s, 0).translate(px + Math.cos(i * 2.1) * 0.22 * s, py - 0.2 * s, Math.sin(i * 2.1) * 0.22 * s), '#5a4a2a', x, y, z, dir);
}

/** A clump of ferns: long fronds arching out from the middle. */
export function fern(b, rand, x, y, z, s = 1) {
  b.as('leaves');
  const n = 6 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.5, len = (0.9 + rand() * 0.6) * s;
    b.add(new THREE.ConeGeometry(0.22 * s, len, 3).scale(1, 1, 0.25).rotateX(Math.PI / 2).translate(0, 0, len / 2).rotateZ(tilt(x, z, i)).rotateX(-0.55 - rand() * 0.35).rotateY(a), ['#4c8a3a', '#3e7a32', '#5a9a44'][i % 3], x, y + 0.05, z, 0);
  }
}

/** Big heart-shaped leaves on long stalks (elephant ears). */
export function bigLeaves(b, rand, x, y, z, s = 1) {
  const n = 3 + Math.floor(rand() * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(), stalk = (0.7 + rand() * 0.6) * s, lean = 0.35 + rand() * 0.3;
    b.as('bark').add(new THREE.CylinderGeometry(0.03 * s, 0.05 * s, stalk, 4).translate(0, stalk / 2, 0).rotateZ(-lean), '#4f7a36', x, y, z, a);
    const tipX = Math.sin(lean) * stalk, tipY = Math.cos(lean) * stalk;
    b.as('leaves').add(new THREE.SphereGeometry(0.55 * s, 7, 4).scale(1, 0.06, 0.7).rotateZ(-0.5).translate(tipX + 0.35 * s, tipY, 0), ['#3c7a30', '#4a8c38'][i % 2], x, y, z, a);
  }
}

/** A clump of bamboo: tall jointed canes with leaves at the top. */
export function bamboo(b, rand, x, y, z) {
  const n = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = rand() * 0.7, h = 5 + rand() * 3, cx = Math.cos(a) * d, cz = Math.sin(a) * d, lean = (rand() - 0.5) * 0.12;
    const tx = tilt(x + cx, z + cz, i), phase = rand() * 0.6; // (each cane its own lean, and its joints at their own heights)
    b.as('bark').add(new THREE.CylinderGeometry(0.07, 0.09, h, 5, 1, true).translate(0, h / 2 - 0.05 - i * 0.03, 0).rotateY(i * 0.37).rotateZ(lean).rotateX(tx), i % 2 ? '#7d9a4a' : '#6f8c42', x + cx, y, z + cz, 0);
    for (let k = 1; k < h / 1.3 - 0.5; k++) b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 5, 1, true).translate(0, k * 1.3 + phase, 0).rotateY(i * 0.37).rotateZ(lean).rotateX(tx), '#5a7236', x + cx, y, z + cz, 0);
    b.as('leaves');
    for (let k = 0; k < 4; k++) b.add(new THREE.ConeGeometry(0.1, 0.8, 3).scale(1, 1, 0.3).rotateZ(1.1).rotateY(k * 1.6 + i).translate(-Math.sin(lean) * h, h - k * 0.5, 0), '#5a8a3c', x + cx, y, z + cz, 0);
  }
}

/** A mangrove at the water's edge: a short trunk standing on arching stilt roots. */
function mangrove(b, rand, x, y, z, s = 1) {
  b.as('bark');
  const h = (2.6 + rand()) * s;
  b.add(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, h, 6).translate(0, h / 2 + 0.6, 0), '#4e4234', x, y, z, rand() * 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rand() * 0.4;
    b.add(new THREE.TorusGeometry(0.8 * s, 0.06 * s, 3, 6, Math.PI).rotateY(Math.PI / 2).translate(0, 0.1, 0.8 * s).rotateY(a).rotateX(tilt(x, z, i)), '#57493a', x, y - 0.2, z, 0);
  }
  b.as('leaves');
  for (let i = 0; i < 3; i++) b.add(new THREE.IcosahedronGeometry((1.2 + rand() * 0.6) * s, 0).rotateY(i * 1.9).rotateX(tilt(x, z, i + 4)).scale(1, 0.6, 1).translate((rand() - 0.5) * 1.6 * s, h + 0.6 + rand() * 0.6, (rand() - 0.5) * 1.6 * s), ['#3a5a30', '#45663a', '#33522c'][i], x, y, z, 0);
}

/**
 * Builds the jungle: a group placed at JUNGLE_O, everything inside it measured from there. Returns
 * its root, its world (solids in WORLD measurements, ground from meadow.js), and its parts.
 */
export function buildJungle() {
  const scene = new THREE.Group();
  scene.position.set(JUNGLE_O.x, 0, JUNGLE_O.z);
  const rand = seeded(97), b = new Batch(), solids = [], updates = [];
  const W = (x, z) => [x + JUNGLE_O.x, z + JUNGLE_O.z];
  const ground = (x, z) => westGround(...W(x, z)); // the jungle's own ground (local)
  const swampy = (x, z) => fenGroundWorld(...W(x, z)) > -1.6; // the swamp's islands and shores: leave them be
  const temple = { x: TEMPLE.x, z: TEMPLE.z };
  const trails = [[ARRIVE.x, ARRIVE.z], [TEMPLE.x + TEMPLE.tiers[0] / 2 + 2, TEMPLE.z]];
  const exits = Object.values(EXITS).map((e) => e.pts.map(([x, z]) => [x - JUNGLE_O.x, z - JUNGLE_O.z])); // the paths out, to the Misty Falls and the Badlands
  const nearPath = (x, z) => Math.min(nearLine(PATH_LOCAL, x, z).d, nearLine(trails, x, z).d, ...exits.map((e) => nearLine(e, x, z).d));

  // --- Ground: deep green under the trees, leaf litter, mud at the water, the paths of earth --------
  // (where it meets the Meadow's bank and the swamp's shores, it takes their colours, so no seam shows)
  const x0 = -46, x1 = 48.5, z0 = -44, z1 = 41, gw = x1 - x0, gd = z1 - z0;
  const geo = setSurface(new THREE.PlaneGeometry(gw, gd, Math.round(gw / 0.75), Math.round(gd / 0.75)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), 'turf');
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), surf = geo.attributes.surfA;
  const deep = new THREE.Color('#2b4a26'), lush = new THREE.Color('#3f6a2e'), litter = new THREE.Color('#5d4f33'), moss = new THREE.Color('#4f6e34'),
    meadowA = new THREE.Color('#3b5a31'), meadowB = new THREE.Color('#56703c'), mud = new THREE.Color('#4f4636'), silt = new THREE.Color('#3f4a3c'),
    dirt = new THREE.Color('#6a5640'), c = new THREE.Color(), m = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), [wx, wz] = W(x, z);
    let y = ground(x, z);
    if (y <= WATER_FLOOR + 0.05) y = WATER_FLOOR - 0.6; // (out in the swamp's water, under the swamp's own bottom)
    pos.setY(i, y);
    c.copy(deep).lerp(lush, (Math.sin(x * 0.35) * Math.cos(z * 0.29) + 1) / 2 * 0.7 + rand() * 0.25);
    c.lerp(moss, Math.max(0, Math.sin(x * 0.12 + 1) * Math.sin(z * 0.15)) * 0.6);
    c.lerp(litter, Math.max(0, Math.sin(x * 0.21 + 3) * Math.cos(z * 0.18 + 1)) * 0.55);
    // Near the Meadow (south) and out on the marsh by the gate (east), its grass.
    const toMeadow = Math.max(smooth(-38, -34, wz), smooth(-44, -34, wx) * smooth(-50, -40, wz));
    c.lerp(m.copy(meadowA).lerp(meadowB, (Math.sin(wx * 0.4) * Math.cos(wz * 0.33) + 1) / 2), toMeadow * 0.85);
    let earth = 0;
    const wet = 1 - Math.min(1, Math.max(0, (y - 0.1) / 0.4));
    if (wet > 0) { c.lerp(mud, wet * 0.8); c.lerp(silt, smooth(-0.3, -1.2, y)); earth = wet; }
    const p = nearPath(x, z);
    if (p < 1.7) { const k = smooth(1.7, 0.8, p); c.lerp(dirt, k); earth = Math.max(earth, k); }
    surf.setXYZW(i, 0, 0, 0.45 + earth * 0.55, 0.45 * (1 - earth));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const groundMesh = new THREE.Mesh(geo, textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // --- The temple: four tiers of old stone, a stair up the east face, the great lantern on top ------
  const y0 = groundLocal(TEMPLE.x, TEMPLE.z), tb = new Batch();
  const tsol = templeSolids(y0);
  tsol.forEach((s, i) => {
    const [ax, , az] = s.min, [bx, top, bz] = s.max, w = bx - ax, d = bz - az, cx = (ax + bx) / 2, cz = (az + bz) / 2;
    if (s.look === 'tier') {
      const bottom = i === 0 ? y0 - 0.6 : y0 + i * TEMPLE.rise - 0.25;
      tb.as('blocks').add(new THREE.BoxGeometry(w, top - bottom, d).translate(0, (top + bottom) / 2, 0), ['#7a7868', '#727060', '#7e7a6a', '#76735f'][i], cx, 0, cz);
      // A carved band round each tier, and a row of dark notches in it.
      tb.as('stone').add(new THREE.BoxGeometry(w + 0.12, 0.26, d + 0.12).translate(0, top - TEMPLE.rise / 2, 0), '#5f5d50', cx, 0, cz);
      tb.as('plain');
      for (let k = -2; k <= 2; k++) for (const face of [0, 1, 2, 3]) {
        if (face === 0 && Math.abs(k) < 1) continue; // (the stair goes up the east face)
        const along = (k * w) / 6, out = w / 2 + 0.08;
        tb.add(new THREE.BoxGeometry(0.3, 0.16, 0.05).translate(along, top - TEMPLE.rise / 2, out).rotateY(Math.PI / 2 - (face * Math.PI) / 2), '#2e2c26', cx, 0, cz);
      }
    } else {
      tb.as('blocks').add(new THREE.BoxGeometry(w, top - (y0 - 0.45), d).translate(0, (top + y0 - 0.45) / 2, 0), '#8a8676', cx, 0, cz);
    }
  });
  // Moss and creepers over the stone, and a brazier at each corner of the top.
  tb.as('moss');
  for (let i = 0; i < 26; i++) {
    const t = Math.floor(rand() * 4), w = TEMPLE.tiers[t], a = rand() * Math.PI * 2, side = Math.floor(rand() * 4);
    const along = (rand() - 0.5) * (w - 1), out = w / 2 + 0.04;
    const [mx, mz] = [[out, along], [along, out], [-out, along], [along, -out]][side];
    if (side === 0 && Math.abs(mz) < TEMPLE.stair / 2 + 0.3) continue;
    tb.add(new THREE.SphereGeometry(0.5 + rand() * 0.4, 6, 4).scale(side % 2 ? 1.4 : 0.25, 0.9 + rand() * 0.6, side % 2 ? 0.25 : 1.4).rotateY(tilt(mx, mz, i)), ['#4f6e34', '#5a7a3a', '#3f5e2e'][i % 3], TEMPLE.x + mx, y0 + (t + 0.5) * TEMPLE.rise, TEMPLE.z + mz, a * 0);
  }
  const topY = y0 + TEMPLE_TOP, half = TEMPLE.tiers[TEMPLE.tiers.length - 1] / 2 - 0.5;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    tb.as('stone').add(new THREE.CylinderGeometry(0.28, 0.4, 0.9, 8).translate(0, 0.45, 0), '#6a675c', TEMPLE.x + sx * half, topY, TEMPLE.z + sz * half);
    tb.add(new THREE.CylinderGeometry(0.42, 0.26, 0.28, 8).translate(0, 1.04, 0), '#4a4840', TEMPLE.x + sx * half, topY, TEMPLE.z + sz * half);
    solids.push({ kind: 'cyl', x: TEMPLE.x + sx * half, z: TEMPLE.z + sz * half, r: 0.42, bottom: topY - 1, top: topY + 1.2 });
  }
  scene.add(tb.mesh({}, 'jungle temple'));
  solids.push(...tsol);
  const great = greatLantern(false), greatLit = greatLantern(true);
  for (const g of [great, greatLit]) { g.position.set(TEMPLE.x, topY, TEMPLE.z); scene.add(g); }
  greatLit.visible = false;
  // (lit once all three of the jungle's games are done)
  const greatGlow = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  greatGlow.position.set(TEMPLE.x, topY + 6.4, TEMPLE.z);
  scene.add(greatGlow);
  updates.push((t) => { if (greatLit.visible) greatLit.userData.flicker(t); });
  // (fog gathered round the great lantern, once the jungle's games are won, until the ape is freed)
  const gather = Array.from({ length: 16 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(200,214,200,0.7)', 'rgba(200,214,200,0)'), depthWrite: false, transparent: true }));
    s.userData = { a: (i / 16) * Math.PI * 2, r: 1.6 + (i % 4) * 0.6, y: 0.6 + (i % 5) * 1.1 };
    s.scale.setScalar(2.4 + (i % 3));
    s.visible = false;
    scene.add(s);
    return s;
  });
  updates.push((t, dt) => {
    for (const s of gather) {
      if (!s.visible) continue;
      s.userData.a += dt * (0.5 + s.userData.r * 0.1);
      s.position.set(TEMPLE.x + Math.cos(s.userData.a) * s.userData.r, topY + s.userData.y + Math.sin(t + s.userData.a) * 0.3, TEMPLE.z + Math.sin(s.userData.a) * s.userData.r);
    }
  });
  solids.push({ kind: 'cyl', x: TEMPLE.x, z: TEMPLE.z, r: 0.6, bottom: topY - 1, top: topY + 8 });

  // --- The games' archways, overgrown ----------------------------------------------------------
  const entrances = JUNGLE_GAMES.map((game) => {
    const en = archway(game, solids, groundLocal);
    scene.add(en.group);
    updates.push(en.update);
    return en;
  });
  const arch = (x, z, gap) => JUNGLE_GAMES.some((g) => Math.hypot(x - g.x, z - g.z) < gap);

  // --- Coins ---------------------------------------------------------------------------------
  const coins = JUNGLE_COINS.map((cn) => {
    const mesh = flameCoin();
    mesh.position.set(cn.x, cn.y, cn.z);
    scene.add(mesh);
    return { ...cn, mesh };
  });
  const coinNear = (x, z, gap) => coins.some((cn) => Math.hypot(x - cn.x, z - cn.z) < gap);

  // --- Trees and plants ------------------------------------------------------------------------
  const tree = new Batch(), plants = new Batch();
  const free = (x, z, gap) => nearPath(x, z) > gap && Math.hypot(x - temple.x, z - temple.z) > TEMPLE.tiers[0] / 2 + 2 + gap * 0.5 && !arch(x, z, 4 + gap) && !coinNear(x, z, 1.4 + gap * 0.3)
    && Math.hypot(x - ARRIVE.x, z - ARRIVE.z) > 3.5;
  const placed = [];
  const room = (x, z, r) => placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > r + pr);
  // Inside the clearing: a few giants, with room between them, and palms.
  for (let n = 0, tries = 0; n < 11 && tries < 600; tries++) {
    const a = rand() * Math.PI * 2, d = 14 + rand() * 17, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 3) || !room(x, z, 6)) continue;
    const r = giantTree(tree, rand, x, ground(x, z) - 0.2, z, 0.85 + rand() * 0.3);
    solids.push({ kind: 'cyl', x, z, r: r + 0.25, bottom: -5, top: 30 });
    placed.push([x, z, 3]);
    n++;
  }
  for (let n = 0, tries = 0; n < 24 && tries < 800; tries++) {
    const a = rand() * Math.PI * 2, d = 7 + rand() * 25, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 2) || !room(x, z, 1.5)) continue;
    palm(tree, rand, x, ground(x, z) - 0.1, z, 0.9 + rand() * 0.35);
    solids.push({ kind: 'cyl', x, z, r: 0.32, bottom: -5, top: 30 });
    placed.push([x, z, 0.8]);
    n++;
  }
  for (let n = 0, tries = 0; n < 5 && tries < 300; tries++) {
    const a = rand() * Math.PI * 2, d = 18 + rand() * 13, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 3) || !room(x, z, 2)) continue;
    bamboo(tree, rand, x, ground(x, z) - 0.1, z);
    solids.push({ kind: 'cyl', x, z, r: 0.9, bottom: -5, top: 30 });
    placed.push([x, z, 1.2]);
    n++;
  }
  // Mossy rocks.
  plants.as('stone');
  for (let n = 0, tries = 0; n < 9 && tries < 300; tries++) {
    const a = rand() * Math.PI * 2, d = 6 + rand() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 1.5) || !room(x, z, 1)) continue;
    const s = 0.5 + rand() * 0.6, y = ground(x, z);
    plants.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1.3, 0.75, 1).rotateY(rand() * 6), ['#6d6f66', '#5f625a'][n % 2], x, y + s * 0.2, z);
    plants.as('moss').add(new THREE.SphereGeometry(s * 0.9, 6, 4).scale(1.3, 0.25, 1).rotateY(tilt(x, z, n)), '#4f6e34', x, y + s * 0.62, z);
    solids.push({ kind: 'cyl', x, z, r: s * 1.1, bottom: -5, top: y + s * 0.65 });
    placed.push([x, z, s]);
    n++;
  }
  // Ferns and big leaves all through the clearing (no solids: she pushes through them).
  for (let n = 0, tries = 0; n < 150 && tries < 3000; tries++) {
    const a = rand() * Math.PI * 2, d = 3 + rand() * 31, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (nearPath(x, z) < 1.8 || Math.hypot(x - temple.x, z - temple.z) < TEMPLE.tiers[0] / 2 + 0.6 || arch(x, z, 2.6) || coinNear(x, z, 0.9)) continue;
    if (rand() < 0.7) fern(plants, rand, x, ground(x, z), z, 0.8 + rand() * 0.6);
    else bigLeaves(plants, rand, x, ground(x, z), z, 0.8 + rand() * 0.5);
    n++;
  }
  // Round the edge, and out over the hills: a wall of giants, palms, bamboo and ferns. Out to the
  // east, where the ground runs down into the water: mangroves at the shore, then the swamp's reeds
  // and dead trees. Nearer the Meadow (south), some of its firs and old trees too.
  for (let n = 0, tries = 0; n < 230 && tries < 6000; tries++) {
    const a = rand() * Math.PI * 2, d = R + 1 + rand() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d, [wx, wz] = W(x, z);
    if (x < x0 + 1 || x > x1 - 1 || z < z0 + 1 || z > z1 - 1 || nearPath(x, z) < 2.6 || arch(x, z, 3.5) || swampy(x, z)) continue;
    if (Math.hypot(wx, wz + 97) < 47) continue; // (not into the swamp)
    const y = ground(x, z);
    if (!room(x, z, 1.2)) continue;
    placed.push([x, z, 0.6]);
    if (y > 0.4) {
      const meadowSide = smooth(-40, -35, wz);
      if (rand() < meadowSide * 0.6) { if (rand() < 0.5) firTree(tree, rand, x, y - 0.2, z, 0.9 + rand() * 0.4); else spookyTree(tree, rand, x, y - 0.2, z, 0.9 + rand() * 0.5); }
      else if (rand() < 0.38 && room(x, z, 3)) { giantTree(tree, rand, x, y - 0.2, z, 0.9 + rand() * 0.35); placed.push([x, z, 2.5]); }
      else if (rand() < 0.55) palm(tree, rand, x, y - 0.1, z, 0.9 + rand() * 0.4);
      else if (rand() < 0.3) bamboo(tree, rand, x, y - 0.1, z);
      else fern(plants, rand, x, y, z, 1 + rand() * 0.6);
    } else if (y > -0.9) {
      if (rand() < 0.5) mangrove(tree, rand, x, Math.max(y, -0.4), z, 0.8 + rand() * 0.4);
    } else if (y > WATER_FLOOR + 0.05 && rand() < 0.16) {
      spookyTree(tree, rand, x, y - 0.3, z, 0.8 + rand() * 0.5, ['#3a4232', '#343c2e', '#41483a']);
    }
  }
  // Along the path over the marsh: palms and ferns on its banks.
  for (let n = 0, tries = 0; n < 40 && tries < 2000; tries++) {
    const t = rand(), seg = Math.min(PATH_LOCAL.length - 2, Math.floor(t * (PATH_LOCAL.length - 1))), k = t * (PATH_LOCAL.length - 1) - seg;
    const [ax, az] = PATH_LOCAL[seg], [bx, bz] = PATH_LOCAL[seg + 1], len = Math.hypot(bx - ax, bz - az), side = rand() < 0.5 ? -1 : 1, off = 2.2 + rand() * 3;
    const x = ax + (bx - ax) * k + (-(bz - az) / len) * side * off, z = az + (bz - az) * k + ((bx - ax) / len) * side * off, y = ground(x, z);
    if (nearPath(x, z) < 2 || y < -0.5) continue;
    if (y > 0.3 && rand() < 0.4) palm(tree, rand, x, y - 0.1, z, 0.8 + rand() * 0.3);
    else if (y > 0.2) fern(plants, rand, x, y, z, 0.9 + rand() * 0.4);
    else mangrove(tree, rand, x, Math.max(y, -0.4), z, 0.7);
    n++;
  }
  scene.add(tree.mesh({}, 'jungle trees'));
  scene.add(plants.mesh({}, 'jungle plants'));

  // --- Reeds at the shores (as in the swamp), and leafy ground cover in the clearing ----------------
  const reedGeo = new THREE.ConeGeometry(0.05, 1, 4).translate(0, 0.5, 0);
  const reeds = new THREE.InstancedMesh(reedGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), 1600);
  const tuftGeo = new THREE.ConeGeometry(0.16, 0.5, 3).scale(1, 1, 0.3).translate(0, 0.22, 0);
  const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), 2600);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), at = new THREE.Vector3();
  let nr = 0, nt = 0;
  for (let tries = 0; tries < 40000 && (nr < reeds.count || nt < tufts.count); tries++) {
    const x = x0 + rand() * gw, z = z0 + rand() * gd, y = ground(x, z), [wx, wz] = W(x, z);
    if (nearPath(x, z) < 1.6 || swampy(x, z) || Math.hypot(wx, wz + 97) < 47) continue;
    if (y > -1.3 && y < 0.35 && nr < reeds.count && Math.hypot(x, z) > R - 1) {
      const h = 1.2 + rand() * 1.5;
      e.set((rand() - 0.5) * 0.3, rand() * 6, (rand() - 0.5) * 0.3);
      reeds.setMatrixAt(nr, m4.compose(at.set(x, y, z), q.setFromEuler(e), sc.set(1, h, 1)));
      reeds.setColorAt(nr, c.set(['#5b6a3a', '#6f7a44', '#4c5a34', '#7d7a4a'][nr % 4]));
      nr++;
    } else if (y >= 0.35 && nt < tufts.count && Math.hypot(x, z) < R + 6 && Math.hypot(x - temple.x, z - temple.z) > TEMPLE.tiers[0] / 2 + 0.3) {
      e.set((rand() - 0.5) * 0.4, rand() * 6, (rand() - 0.5) * 0.4);
      const s = 0.7 + rand() * 0.8;
      tufts.setMatrixAt(nt, m4.compose(at.set(x, y, z), q.setFromEuler(e), sc.set(s, s, s)));
      tufts.setColorAt(nt, c.set(['#3f7a32', '#4c8a3a', '#356a2c', '#5a8a3e'][nt % 4]));
      nt++;
    }
  }
  reeds.count = nr;
  tufts.count = nt;
  scene.add(reeds, tufts);

  // --- Flowers: bright splashes of colour low among the ferns ------------------------------------
  // (each a little open cup of five petals, facing up)
  const cup = new THREE.CylinderGeometry(0.13, 0.025, 0.09, 5, 1, true);
  const bloom = new THREE.InstancedMesh(cup, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide, emissive: '#331a10', emissiveIntensity: 0.3 }), 420);
  let nb = 0;
  for (let tries = 0; tries < 6000 && nb < bloom.count; tries++) {
    const a = rand() * Math.PI * 2, d = 2 + rand() * 33, cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    if (nearPath(cx, cz) < 1.4 || Math.hypot(cx - temple.x, cz - temple.z) < TEMPLE.tiers[0] / 2 + 0.4 || arch(cx, cz, 2.4)) continue;
    const col = ['#e8402a', '#ff8a20', '#d63a8a', '#ffd23a', '#9a4ae0'][Math.floor(rand() * 5)];
    for (let k = 0; k < 3 && nb < bloom.count; k++) {
      const x = cx + (rand() - 0.5) * 0.8, z = cz + (rand() - 0.5) * 0.8;
      e.set((rand() - 0.5) * 0.5, rand() * 6, (rand() - 0.5) * 0.5);
      bloom.setMatrixAt(nb, m4.compose(at.set(x, ground(x, z) + 0.25 + rand() * 0.35, z), q.setFromEuler(e), sc.setScalar(0.7 + rand() * 0.5)));
      bloom.setColorAt(nb, c.set(col));
      nb++;
    }
  }
  bloom.count = nb;
  scene.add(bloom);

  // --- A plank bridge just beyond the West Gate, where the Meadow's path becomes the jungle's -------
  const [gx, gz] = [PATH_LOCAL[0][0] + 8, PATH_LOCAL[0][1]];
  const bridge = new Batch().as('planks');
  for (let k = 0; k < 9; k++) bridge.add(new THREE.BoxGeometry(0.42, 0.12, 3.0 + (k % 2) * 0.12).rotateX(tilt(k, 0, 1) * 0.3), k % 2 ? '#7a5c3e' : '#6e5236', gx - 1 - k * 0.46, ground(gx - 1 - k * 0.46, gz) + 0.06, gz);
  bridge.as('bark');
  for (const sz of [-1, 1]) bridge.add(new THREE.BoxGeometry(4.3, 0.16, 0.16), '#4a3826', gx - 2.85, ground(gx - 2.85, gz) + 0.1, gz + sz * 1.62);
  scene.add(bridge.mesh({}, 'jungle bridge'));

  // --- Butterflies by day, fireflies by night ----------------------------------------------------
  const wingGeo = new THREE.PlaneGeometry(0.16, 0.12).translate(0.08, 0, 0);
  const flutter = [];
  for (let i = 0; i < 16; i++) {
    const col = ['#ffb020', '#3aa0ff', '#ff5a8a', '#f4f0e0'][i % 4], wm = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const fly = new THREE.Group(), l = new THREE.Mesh(wingGeo, wm), r2 = new THREE.Mesh(wingGeo, wm);
    r2.scale.x = -1;
    fly.add(l, r2);
    const a = rand() * Math.PI * 2, d = 6 + rand() * 24;
    flutter.push({ fly, l, r: r2, x: Math.cos(a) * d, z: Math.sin(a) * d, p: rand() * 10 });
    scene.add(fly);
  }
  const fireMat = new THREE.SpriteMaterial({ map: softDot('rgba(220,255,140,1)', 'rgba(140,220,80,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  const fireflies = [];
  for (let i = 0; i < 40; i++) {
    const s = new THREE.Sprite(fireMat);
    s.scale.setScalar(0.35);
    const a = rand() * Math.PI * 2, d = 4 + rand() * 30;
    fireflies.push({ s, x: Math.cos(a) * d, z: Math.sin(a) * d, p: rand() * 10 });
    scene.add(s);
  }
  updates.push((t) => {
    for (const f of flutter) {
      const x = f.x + Math.sin(t * 0.3 + f.p) * 3, z = f.z + Math.cos(t * 0.23 + f.p * 1.3) * 3;
      f.fly.position.set(x, ground(x, z) + 1 + Math.sin(t * 1.3 + f.p) * 0.5, z);
      f.fly.rotation.y = t * 0.3 + f.p;
      const flap = Math.sin(t * 16 + f.p) * 0.9;
      f.l.rotation.y = flap;
      f.r.rotation.y = -flap;
    }
    for (const f of fireflies) {
      const x = f.x + Math.sin(t * 0.25 + f.p) * 2, z = f.z + Math.cos(t * 0.2 + f.p) * 2;
      f.s.position.set(x, ground(x, z) + 0.8 + Math.sin(t * 0.9 + f.p) * 0.5, z);
      f.s.material.opacity = 0.6 + Math.sin(t * 3 + f.p) * 0.4;
    }
  });

  // Solids into the world's measurements.
  for (const s of solids) {
    if (s.kind === 'cyl') { s.x += JUNGLE_O.x; s.z += JUNGLE_O.z; }
    else if (s.o) { s.o = [s.o[0] + JUNGLE_O.x, s.o[1] + JUNGLE_O.z]; }
    else { s.min[0] += JUNGLE_O.x; s.max[0] += JUNGLE_O.x; s.min[2] += JUNGLE_O.z; s.max[2] += JUNGLE_O.z; }
  }

  // --- The gates out: to the Misty Falls and the Badlands, each with its ember bowl -----------------
  // (built in the world's measurements, like the Meadow's gates)
  const outer = new THREE.Group();
  outer.position.set(-JUNGLE_O.x, 0, -JUNGLE_O.z);
  scene.add(outer);
  const gates = {};
  for (const e of Object.values(EXITS)) {
    gates[e.id] = buildGate(solids, e.gate, false, 0.6);
    outer.add(gates[e.id].group);
    updates.push(gates[e.id].update);
  }

  return {
    root: scene,
    world: { solids, groundAt: (x, z) => westGround(x, z) },
    coins,
    entrances,
    gates,
    update(t, dt) {
      for (const u of updates) u(t, dt);
      for (const cn of coins) if (cn.mesh.visible) { cn.mesh.rotation.y = t * 2.4 + cn.x; cn.mesh.position.y = cn.y + Math.sin(t * 2 + cn.z) * 0.08; }
    },
    /** Day or night. Returns how the jungle's air and light look, for main.js to blend into the Meadow's. */
    setTime(day) {
      for (const f of flutter) f.fly.visible = day;
      for (const f of fireflies) f.s.visible = !day;
      return day
        ? { fog: '#9db596', density: 0.03, hemi: ['#e2f0d0', '#2f4a2a', 1.35], sun: ['#fff0c8', 1.55], exposure: 1.0 }
        : { fog: '#1c2a22', density: 0.038, hemi: ['#5a7a6a', '#101a12', 0.7], sun: ['#a8c0e0', 0.45], exposure: 1.15 };
    },
    /** The games' archways show the embers earned. */
    setProgress(save) {
      for (const en of entrances) en.set(save.embers[en.game.id] ?? {}, !!save.embers[en.game.id]?.finish);
      // (the games all won, the fog gathers round the great lantern: it lights once the ape is free)
      const all = JUNGLE_GAMES.every((g) => save.embers[g.id]?.finish), on = all && !!save.apeFreed;
      greatLit.visible = on;
      great.visible = !on;
      greatGlow.intensity = on ? 60 : 0;
      for (const s of gather) s.visible = all && !on;
    },
  };
}
