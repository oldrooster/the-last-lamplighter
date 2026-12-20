// The Meadow: the last safe place, ringed by fog. Hazel's cottage, the last lit
// lantern, stumps to practise jumping on, the way into the Whispering Wood, and
// the sealed gate out to the rest of the world.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, canvasTexture, flameCoin, emberMesh, spookyTree, firTree } from './build.js';
import { setSurface, textured } from './surfaces.js';

export const RADIUS = 43; // how far Wren can go before the fog stops her
export const FOG = '#232a3a';
export const COTTAGE = { x: 7, z: 21 };
export const LANTERN = { x: 0, z: 2 };
export const WOOD = { x: -35, z: -5 }; // the way into the Whispering Wood
export const GATE = { x: 0, z: -34 };
export const START = { x: 4.4, z: 12, heading: Math.PI * 0.95 };

const FLAT = [
  { ...COTTAGE, r: 8 }, { ...GATE, r: 9 }, { ...WOOD, r: 6 }, { x: -9, z: 6, r: 9 },
];
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Shortest distance from (x, z) to a line of points. */
function lineDistance(line, x, z) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

// --- The river: runs west to east across the meadow, south of the great lantern.
export const WATER_Y = -0.4; // the water's surface. The river is shallow enough to wade.
const RIVER_HALF = 2.5; // half the width of the river bed
const RIVER = new THREE.CatmullRomCurve3([[-52, -25], [-25, -18], [-8, -15], [8, -18], [25, -10], [52, -1]]
  .map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(170).map((p) => [p.x, p.z]);

/** How far (x, z) is from the middle of the river. */
export function riverDistance(x, z) {
  if (z > 5 || z < -33) return 99;
  return lineDistance(RIVER, x, z);
}

/** The point in the middle of the river nearest to `x`, and which way the river runs there. */
function riverAt(x) {
  let i = 1;
  while (i < RIVER.length - 2 && RIVER[i][0] < x) i++;
  const [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i + 1], l = Math.hypot(bx - ax, bz - az);
  return { x: RIVER[i][0], z: RIVER[i][1], tx: (bx - ax) / l, tz: (bz - az) / l };
}

/** Height of the water at (x, z): flat, rising only where the ground rises into the fog. */
const waterHeight = (x, z) => WATER_Y + Math.max(0, Math.hypot(x, z) - 40) * 0.25;

/** Height of the ground. */
export function groundHeight(x, z) {
  let h = 0.7 * Math.sin(x * 0.08) * Math.cos(z * 0.07) + 0.45 * Math.sin(x * 0.15 + 1) * Math.sin(z * 0.12 + 2);
  const dr = riverDistance(x, z);
  h *= smooth(3, 10, dr); // the river's banks are level
  for (const f of FLAT) h *= smooth(f.r * 0.6, f.r, Math.hypot(x - f.x, z - f.z));
  h += 1.4 * Math.exp(-((x - LANTERN.x) ** 2 + (z - LANTERN.z) ** 2) / 50);
  h -= 0.95 * (1 - smooth(RIVER_HALF * 0.5, RIVER_HALF + 0.8, dr)); // the river bed
  const r = Math.hypot(x, z);
  h += Math.max(0, r - 40) * 0.25;
  return h;
}

// Dirt paths between the places that matter.
const PATHS = [
  [[COTTAGE.x - 1.5, COTTAGE.z - 4], [3, 9], [1.5, 4.5]],
  [[-1, 0], [-1, -14], [0, -26], [GATE.x, GATE.z + 1]],
  [[-2.5, 2], [-14, 0], [-25, -4], [WOOD.x + 1, WOOD.z]],
];
function pathDistance(x, z) {
  return Math.min(...PATHS.map((line) => lineDistance(line, x, z)));
}

/** The tree stumps for practising jumps, lowest first: [x, z, height]. */
const STUMPS = [[-5.5, 9, 0.55], [-8, 7.2, 1.0], [-10.6, 5.6, 1.5], [-13.4, 4.2, 1.95]];

export function buildMeadow() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(FOG, 0.028);
  scene.background = new THREE.Color(FOG);
  const rand = seeded(7);
  const solids = [];
  const world = { solids, groundAt: groundHeight };
  const updates = [];

  const heavens = sky(scene);

  const hemi = new THREE.HemisphereLight('#6d80ad', '#1b2120', 0.75);
  scene.add(hemi);
  const sun = sunLight(scene); // the sun by day, the moon by night

  // --- Ground -------------------------------------------------------------
  const size = 150, seg = 210;
  const geo = setSurface(new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), 'turf');
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), surf = geo.attributes.surfA;
  const grassA = new THREE.Color('#3b5a31'), grassB = new THREE.Color('#56703c'), dry = new THREE.Color('#6d7444'),
    dirt = new THREE.Color('#6a5640'), mud = new THREE.Color('#4f4636'), bed = new THREE.Color('#3f4a3c'), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, groundHeight(x, z));
    c.copy(grassA).lerp(grassB, (Math.sin(x * 0.4) * Math.cos(z * 0.33) + 1) / 2 * 0.8 + rand() * 0.2);
    c.lerp(dry, Math.max(0, Math.sin(x * 0.11 + 2) * Math.sin(z * 0.09)) * 0.5);
    const p = pathDistance(x, z), dr = riverDistance(x, z);
    let earth = 0;
    if (p < 1.6) { earth = smooth(1.6, 0.7, p); c.lerp(dirt, earth); }
    if (dr < 3.6) { const k = smooth(3.6, 2.7, dr); c.lerp(mud, k); earth = Math.max(earth, k); }
    if (dr < 2.4) c.lerp(bed, smooth(2.4, 1.4, dr));
    surf.setXYZW(i, 0, 0, 0.45 + earth * 0.55, 0.45 * (1 - earth));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  ground.receiveShadow = true;
  scene.add(ground);

  // --- The river, its bridge and stepping stones ------------------------------
  const water = river(scene);
  updates.push((t) => water.update(t));

  // --- Grass and ghost flowers -------------------------------------------
  const grass = swayingGrass(rand, (x, z) => pathDistance(x, z) < 1.3 || Math.hypot(x - COTTAGE.x, z - COTTAGE.z) < 4.5 || riverDistance(x, z) < 2.9);
  scene.add(grass);
  updates.push((t) => { grass.material.userData.time.value = t; });
  const m4 = new THREE.Matrix4();

  // Wildflowers grow in little patches.
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.012, 0.32, 3).translate(0, 0.16, 0), new THREE.MeshStandardMaterial({ color: '#4d6a34', roughness: 1 }), 720);
  const heads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 0).scale(1, 0.45, 1).translate(0, 0.33, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }), stems.count);
  const petals = ['#f3f1e7', '#f4cf4a', '#b38ae0', '#e8738f', '#86a9ea', '#f3f1e7'];
  for (let i = 0; i < stems.count;) {
    const a = rand() * Math.PI * 2, r = 6 + Math.sqrt(rand()) * 34, cx = Math.cos(a) * r, cz = Math.sin(a) * r, col = petals[Math.floor(rand() * petals.length)];
    if (pathDistance(cx, cz) < 2 || riverDistance(cx, cz) < 3.4 || Math.hypot(cx - COTTAGE.x, cz - COTTAGE.z) < 5) continue;
    for (let k = 0; k < 9 && i < stems.count; k++, i++) {
      const x = cx + (rand() - 0.5) * 2.4, z = cz + (rand() - 0.5) * 2.4, s = 0.7 + rand() * 0.6;
      m4.makeRotationY(rand() * 6).scale(new THREE.Vector3(s, s, s)).setPosition(x, groundHeight(x, z) - 0.03, z);
      stems.setMatrixAt(i, m4);
      heads.setMatrixAt(i, m4);
      heads.setColorAt(i, c.set(col).offsetHSL(0, 0, (rand() - 0.5) * 0.1));
    }
  }
  scene.add(stems, heads);

  // Ghost flowers glow faintly, only at night.
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 160);
  for (let i = 0; i < flowers.count; i++) {
    const a = rand() * Math.PI * 2, r = 6 + Math.sqrt(rand()) * 34, x = Math.cos(a) * r, z = Math.sin(a) * r;
    m4.makeTranslation(x, groundHeight(x, z) + 0.25 + rand() * 0.15, z);
    flowers.setMatrixAt(i, m4);
    flowers.setColorAt(i, c.set(['#bfe4ff', '#d8ccff', '#e8f6ff'][i % 3]));
  }
  scene.add(flowers);

  // --- Trees, rocks --------------------------------------------------------
  const trees = new Batch();
  const clear = (x, z) => Math.hypot(x - GATE.x, z - GATE.z) > 14 && Math.hypot(x - WOOD.x, z - WOOD.z) > 5 && Math.hypot(x - COTTAGE.x, z - COTTAGE.z) > 9 && riverDistance(x, z) > 5;
  for (let i = 0; i < 190; i++) {
    const a = rand() * Math.PI * 2;
    // The west is the forest's edge, so trees crowd in closer there.
    const west = Math.max(0, -Math.cos(a));
    const r = 31 + rand() * 32 - west * 10;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z) || pathDistance(x, z) < 3) continue;
    if (rand() < 0.35) firTree(trees, rand, x, groundHeight(x, z) - 0.2, z, 0.9 + rand() * 0.5);
    else spookyTree(trees, rand, x, groundHeight(x, z) - 0.2, z, 0.9 + rand() * 0.6);
    if (r < RADIUS + 2) solids.push({ kind: 'cyl', x, z, r: 0.6, bottom: -5, top: 30 });
  }
  // A few lone trees inside the meadow.
  for (const [x, z] of [[-18, 14], [15, 4], [21, -3], [-18, -28], [12, -25], [-24, 20]]) {
    spookyTree(trees, rand, x, groundHeight(x, z) - 0.2, z, 1.2);
    solids.push({ kind: 'cyl', x, z, r: 0.65, bottom: -5, top: 30 });
  }
  trees.as('stone');
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2, r = 10 + rand() * 30, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z) || pathDistance(x, z) < 2.5 || Math.hypot(x - LANTERN.x, z - LANTERN.z) < 4) continue;
    const s = 0.4 + rand() * 0.9;
    trees.add(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.7, 1), ['#6f7277', '#5d6066', '#7c7a74'][i % 3], x, groundHeight(x, z) + s * 0.25, z, rand() * 6);
    if (s > 0.7) solids.push({ kind: 'cyl', x, z, r: s, bottom: -5, top: groundHeight(x, z) + s * 0.6 });
  }

  // Bushes, some with berries.
  for (let i = 0; i < 60; i++) {
    const a = rand() * Math.PI * 2, r = 8 + rand() * 30, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z) || pathDistance(x, z) < 2.5 || Math.hypot(x - LANTERN.x, z - LANTERN.z) < 5 || Math.hypot(x + 9, z - 6.5) < 7 || Math.hypot(x - START.x, z - START.z) < 4) continue;
    const s = 0.6 + rand() * 0.5, y = groundHeight(x, z);
    trees.as('leaves');
    for (let k = 0; k < 4; k++) {
      const ox = (rand() - 0.5) * 1.2 * s, oz = (rand() - 0.5) * 1.2 * s;
      trees.add(new THREE.IcosahedronGeometry((0.45 + rand() * 0.3) * s, 1).scale(1, 0.8, 1), ['#3e5f34', '#4a6b3a', '#355430'][k % 3], x + ox, y + 0.35 * s, z + oz, rand() * 6);
    }
    if (rand() < 0.4) {
      trees.as('plain');
      for (let k = 0; k < 6; k++) { const b = rand() * 6; trees.add(new THREE.IcosahedronGeometry(0.06, 0), '#b8323a', x + Math.cos(b) * 0.6 * s, y + (0.4 + rand() * 0.3) * s, z + Math.sin(b) * 0.6 * s); }
    }
    solids.push({ kind: 'cyl', x, z, r: 0.75 * s, bottom: y - 1, top: y + 0.8 * s });
  }

  // --- Stumps for jump practice -------------------------------------------
  const coins = [];
  STUMPS.forEach(([x, z, h], i) => {
    const y0 = groundHeight(x, z);
    trees.as('bark').add(new THREE.CylinderGeometry(0.62, 0.75, h + 0.3, 10).translate(0, (h + 0.3) / 2 - 0.3, 0), '#5a4130', x, y0, z);
    trees.as('plain').add(new THREE.CylinderGeometry(0.6, 0.6, 0.04, 10).translate(0, h + 0.01, 0), '#b08a5a', x, y0, z);
    solids.push({ kind: 'cyl', x, z, r: 0.66, bottom: y0 - 1, top: y0 + h });
    coins.push({ id: `stump-${i + 1}`, x, y: y0 + h + 0.9, z });
  });
  // Coins around the great lantern's hill, and one on a rock.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, x = LANTERN.x + Math.cos(a) * 4.5, z = LANTERN.z + Math.sin(a) * 4.5;
    coins.push({ id: `hill-${i + 1}`, x, y: groundHeight(x, z) + 1, z });
  }
  {
    const x = 16, z = 14, y0 = groundHeight(x, z);
    trees.as('stone').add(new THREE.DodecahedronGeometry(1.2, 0).scale(1.3, 1.1, 1.1), '#6d7076', x, y0 + 0.5, z, 1);
    solids.push({ kind: 'cyl', x, z, r: 1.35, bottom: y0 - 2, top: y0 + 1.6 });
    coins.push({ id: 'rock-1', x, y: y0 + 2.5, z });
  }

  // --- The bridge and the stepping stones ---------------------------------------
  bridge(trees, solids);
  stepStones(trees, solids, coins);
  reeds(trees, rand);

  // --- Hazel's cottage -----------------------------------------------------
  cottage(trees, solids);
  scene.add(trees.mesh());
  const smoke = chimneySmoke(scene);
  updates.push(smoke);
  const window = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.8), glow('#ffb75e', 2.2));
  window.position.set(COTTAGE.x - 1.6, groundHeight(COTTAGE.x, COTTAGE.z) + 1.6, COTTAGE.z - 2.51);
  window.rotation.y = Math.PI;
  scene.add(window);
  const window2 = window.clone();
  window2.position.x = COTTAGE.x + 1.6;
  scene.add(window2);

  // --- The last lit lantern ------------------------------------------------
  const great = greatLantern(true);
  great.position.set(LANTERN.x, groundHeight(LANTERN.x, LANTERN.z) - 0.1, LANTERN.z);
  scene.add(great);
  solids.push({ kind: 'cyl', x: LANTERN.x, z: LANTERN.z, r: 0.45, bottom: -5, top: 30 });
  const greatLight = new THREE.PointLight('#ffb062', 90, 45, 1.3);
  greatLight.position.set(LANTERN.x, great.position.y + 6.4, LANTERN.z);
  scene.add(greatLight);
  updates.push((t) => { greatLight.intensity = 90 * (0.92 + Math.sin(t * 5.3) * 0.04 + Math.sin(t * 12.1) * 0.03); great.userData.flicker(t); });

  // --- Dead lanterns out in the fog (seen in the intro) ---------------------
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.5, r = 56 + (i % 2) * 8, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const dead = greatLantern(false);
    dead.position.set(x, groundHeight(x, z) - 0.1, z);
    dead.rotation.z = (rand() - 0.5) * 0.15;
    scene.add(dead);
  }

  // --- The way into the Whispering Wood ------------------------------------
  const wood = woodEntrance();
  wood.position.set(WOOD.x, groundHeight(WOOD.x, WOOD.z), WOOD.z);
  wood.rotation.y = Math.PI / 2;
  scene.add(wood);
  for (const dz of [-2.3, 2.3]) solids.push({ kind: 'cyl', x: WOOD.x, z: WOOD.z + dz, r: 0.8, bottom: -5, top: 30 });
  updates.push((t) => wood.userData.update(t));

  // --- The sealed gate ----------------------------------------------------
  const gate = buildGate(solids);
  scene.add(gate.group);
  updates.push((t, dt) => gate.update(t, dt));

  // Beyond the gate, for now: a signpost and thick fog.
  const sign = signpost(['The fog is too thick', 'to go any further.', '', 'Relight more lanterns', 'to push it back.']);
  sign.position.set(GATE.x + 1.5, groundHeight(GATE.x, GATE.z - 6), GATE.z - 6);
  sign.rotation.y = 0.15;
  scene.add(sign);
  solids.push({ kind: 'box', min: [-4, -5, GATE.z - 10.5], max: [4, 30, GATE.z - 9.5] }); // the fog is a wall, for now

  // --- Fog -------------------------------------------------------------------
  const fog = fogWall(46, 26, 0);
  const fog2 = fogWall(40, 14, 3.7);
  scene.add(fog.mesh, fog2.mesh);
  const puffs = fogPuffs(scene, rand);
  updates.push((t) => { fog.update(t); fog2.update(t); puffs(t); });

  // Fireflies drift about.
  const flies = fireflies(scene, rand);
  updates.push(flies);

  // --- Coins -----------------------------------------------------------------
  for (const coin of coins) {
    coin.mesh = flameCoin();
    coin.mesh.position.set(coin.x, coin.y, coin.z);
    scene.add(coin.mesh);
  }

  return {
    scene,
    world,
    coins,
    gate,
    sun,
    /** A ring of ripples on the water. */
    splash: (x, z) => water.splash(x, z),
    update(t, dt) { heavens.time(t); for (const u of updates) u(t, dt); for (const c of coins) if (c.mesh.visible) { c.mesh.rotation.y = t * 2.4 + c.x; c.mesh.position.y = c.y + Math.sin(t * 2 + c.z) * 0.08; } },
    /** Day or night: changes the sky, the light and the fog. */
    setTime(day) {
      const p = day ? DAY : NIGHT;
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density;
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(...p.sunAt).normalize();
      heavens.set(p);
      water.set(day);
      for (const f of [fog, fog2]) f.mesh.material.uniforms.color.value.set(p.wall);
      flies.points.visible = !day;
      flowers.visible = !day;
      return p.exposure;
    },
    /** Keeps Wren inside the fog. */
    inside: (x, z) => Math.hypot(x, z) < RADIUS,
  };
}

function sky(scene) {
  const geo = new THREE.SphereGeometry(400, 32, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color('#070b18') }, mid: { value: new THREE.Color('#1a2236') }, bottom: { value: new THREE.Color(FOG) },
      stars: { value: 1 }, cloud: { value: new THREE.Color('#ffffff') }, clouds: { value: 1 }, time: { value: 0 },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, mid, bottom, cloud; uniform float stars, clouds, time; varying vec3 vP;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + 3.1; a *= 0.5; } return v; }
      void main(){
        float h = vP.y;
        vec3 c = mix(bottom, mid, smoothstep(-0.02, 0.18, h));
        c = mix(c, top, smoothstep(0.18, 0.7, h));
        vec3 cell = floor(vP * 260.0);
        float s = step(0.9965, hash(cell)) * smoothstep(0.12, 0.4, h) * stars;
        c += vec3(0.8, 0.85, 1.0) * s * (0.5 + 0.5 * hash(cell + 1.0));
        // Soft clouds drifting slowly over.
        vec2 q = vP.xz / (h + 0.12) * 1.6 + vec2(time * 0.012, time * 0.004);
        float n = fbm(q);
        float cl = smoothstep(0.48, 0.78, n) * smoothstep(0.03, 0.25, h) * clouds;
        vec3 shade = cloud * mix(0.78, 1.05, smoothstep(0.45, 0.9, fbm(q * 1.7 + 4.0)));
        c = mix(c, shade, cl * 0.9);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(geo, m);
  dome.renderOrder = -1;
  scene.add(dome);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 10, 64, 64, 64);
    r.addColorStop(0, 'rgba(240,244,255,1)'); r.addColorStop(0.28, 'rgba(225,232,250,1)'); r.addColorStop(0.32, 'rgba(160,180,230,0.35)'); r.addColorStop(1, 'rgba(120,140,200,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(180,190,215,0.5)';
    for (const [x, y, s] of [[56, 54, 6], [72, 70, 4], [62, 76, 3]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  }), fog: false, depthWrite: false }));
  moon.position.set(-150, 170, -220);
  moon.scale.setScalar(90);
  scene.add(moon);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,250,235,1)', 'rgba(255,240,210,0)'), fog: false, depthWrite: false, opacity: 0.55 }));
  sun.position.set(160, 200, 120);
  sun.scale.setScalar(140);
  scene.add(sun);
  return {
    set(p) {
      m.uniforms.top.value.set(p.sky[0]);
      m.uniforms.mid.value.set(p.sky[1]);
      m.uniforms.bottom.value.set(p.fog);
      m.uniforms.stars.value = p.stars;
      m.uniforms.cloud.value.set(p.cloud[0]);
      m.uniforms.clouds.value = p.cloud[1];
      moon.visible = p.stars > 0;
      sun.visible = !moon.visible;
    },
    time(t) { m.uniforms.time.value = t; },
  };
}

/** How the Meadow looks by day and by night. */
const NIGHT = { fog: FOG, density: 0.028, hemi: ['#6d80ad', '#1b2120', 0.75], sun: ['#a9bde8', 0.55], sunAt: [-30, 40, -20], sky: ['#070b18', '#1a2236'], stars: 1, cloud: ['#283046', 0.55], wall: '#3a4356', exposure: 1.15 };
const DAY = { fog: '#b9c3cc', density: 0.02, hemi: ['#e8eff5', '#5d6b4c', 1.5], sun: ['#fff1d6', 2.4], sunAt: [40, 60, 30], sky: ['#5f87ba', '#a9bccd'], stars: 0, cloud: ['#f2f4f7', 1], wall: '#d3dae0', exposure: 1.0 };

function cottage(b, solids) {
  const { x, z } = COTTAGE, y = groundHeight(x, z), w = 7, d = 5, h = 3;
  b.as('blocks').add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), '#8f8576', x, y, z);
  b.as('stone').add(new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3).translate(0, 0.25, 0), '#625b52', x, y, z);
  // Corner stones, bigger and paler.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 5; k++) {
    b.add(new THREE.BoxGeometry(0.5, 0.42, 0.5).translate(sx * (w / 2 - 0.2), 0.6 + k * 0.5, sz * (d / 2 - 0.2)), k % 2 ? '#a39a8c' : '#958c7e', x, y, z);
  }
  // Roof: a long triangular prism of slate, with a ridge.
  const roof = new THREE.CylinderGeometry(0.01, 3.9, 2.4, 4, 1).rotateY(Math.PI / 4).scale(1.32, 1, 0.98).translate(0, h + 1.2, 0);
  b.as('slate').add(roof, '#4a4553', x, y, z);
  b.add(new THREE.BoxGeometry(w + 0.4, 0.16, 0.22).translate(0, h + 2.38, 0), '#35313b', x, y, z);
  b.as('blocks').add(new THREE.BoxGeometry(0.8, 2.4, 0.8).translate(2, h + 1.6, 0.8), '#7a6f66', x, y, z); // chimney
  b.add(new THREE.BoxGeometry(0.95, 0.18, 0.95).translate(2, h + 2.85, 0.8), '#5e564f', x, y, z);
  b.as('planks').add(new THREE.BoxGeometry(1.2, 2, 0.12).translate(0, 1, -d / 2 - 0.04), '#5a3d28', x, y, z); // door
  b.add(new THREE.BoxGeometry(1.5, 0.16, 0.5).translate(0, 2.08, -d / 2 - 0.2), '#3b2a1e', x, y, z);
  b.as('plain').add(new THREE.SphereGeometry(0.06, 6, 4).translate(0.4, 1, -d / 2 - 0.12), '#c9a44a', x, y, z); // door knob
  for (const s of [-1, 1]) {
    // Window frame, a cross of glazing bars, a sill and a box of flowers.
    b.as('planks');
    b.add(new THREE.BoxGeometry(1.36, 0.1, 0.12).translate(s * 1.6, 2.12, -d / 2 - 0.06), '#3b2a1e', x, y, z);
    b.add(new THREE.BoxGeometry(0.1, 1.1, 0.12).translate(s * 1.6 - 0.63, 1.6, -d / 2 - 0.06), '#3b2a1e', x, y, z);
    b.add(new THREE.BoxGeometry(0.1, 1.1, 0.12).translate(s * 1.6 + 0.63, 1.6, -d / 2 - 0.06), '#3b2a1e', x, y, z);
    b.add(new THREE.BoxGeometry(0.06, 0.95, 0.06).translate(s * 1.6, 1.6, -d / 2 - 0.08), '#3b2a1e', x, y, z);
    b.add(new THREE.BoxGeometry(1.2, 0.06, 0.06).translate(s * 1.6, 1.6, -d / 2 - 0.08), '#3b2a1e', x, y, z);
    b.add(new THREE.BoxGeometry(1.4, 0.3, 0.35).translate(s * 1.6, 0.98, -d / 2 - 0.2), '#6b4a30', x, y, z);
    b.as('leaves').add(new THREE.BoxGeometry(1.3, 0.14, 0.28).translate(s * 1.6, 1.18, -d / 2 - 0.2), '#3f6233', x, y, z);
    b.as('plain');
    for (let k = 0; k < 6; k++) b.add(new THREE.IcosahedronGeometry(0.08, 0).translate(s * 1.6 - 0.55 + k * 0.22, 1.28, -d / 2 - 0.2 + (k % 2 ? 0.06 : -0.06)), ['#e0485a', '#f2c14e', '#f2f0e8'][k % 3], x, y, z);
  }
  // A lamp-post by the door.
  b.add(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6).translate(-1.2, 1.3, -d / 2 - 1.2), '#2c2a2e', x, y, z);
  // A water barrel and a woodpile by the side wall.
  b.as('planks').add(new THREE.CylinderGeometry(0.42, 0.38, 0.95, 10).translate(w / 2 + 0.55, 0.47, -1.2), '#6b4a30', x, y, z);
  b.as('plain').add(new THREE.TorusGeometry(0.42, 0.03, 4, 12).rotateX(Math.PI / 2).translate(w / 2 + 0.55, 0.75, -1.2), '#3a3634', x, y, z);
  b.as('bark');
  for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) {
    b.add(new THREE.CylinderGeometry(0.17, 0.17, 1.4, 7).rotateX(Math.PI / 2).translate(w / 2 + 0.35, 0.17 + row * 0.3, 0.6 + k * 0.36 + row * 0.18), '#6a4c34', x, y, z);
  }
  solids.push({ kind: 'box', min: [x - w / 2, y - 2, z - d / 2], max: [x + w / 2, y + h + 3, z + d / 2] });
  solids.push({ kind: 'box', min: [x + w / 2, y - 2, z - 1.7], max: [x + w / 2 + 1, y + 1, z + 1.9] });
  // A garden fence.
  b.as('planks');
  for (let i = 0; i <= 10; i++) {
    const fx = x - 5 + i, fz = z - 6;
    if (Math.abs(fx - (x - 1.5)) < 1.2) continue; // gap for the path
    b.add(new THREE.BoxGeometry(0.12, 0.9, 0.12).translate(0, 0.45, 0), '#5e4a36', fx, groundHeight(fx, fz), fz);
    if (i < 10 && Math.abs(fx + 0.5 - (x - 1.5)) >= 1.2) {
      b.add(new THREE.BoxGeometry(1, 0.08, 0.06).translate(0.5, 0.65, 0), '#6c5640', fx, groundHeight(fx, fz), fz);
      b.add(new THREE.BoxGeometry(1, 0.08, 0.06).translate(0.5, 0.3, 0), '#6c5640', fx, groundHeight(fx, fz), fz);
    }
  }
  b.as('plain');
}

/** Wisps of grey smoke curling up from the cottage chimney. */
function chimneySmoke(scene) {
  const tex = softDot('rgba(220,222,226,0.7)', 'rgba(200,204,210,0)'), puffs = [];
  const top = new THREE.Vector3(COTTAGE.x + 2, groundHeight(COTTAGE.x, COTTAGE.z) + 6, COTTAGE.z + 0.8);
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
    scene.add(s);
    puffs.push(s);
  }
  return (t) => puffs.forEach((s, i) => {
    const age = (t * 0.18 + i / puffs.length) % 1;
    s.position.set(top.x + age * 2.2 + Math.sin(t * 0.7 + i) * 0.25 * age, top.y + age * 5, top.z - age * 0.8);
    s.scale.setScalar(0.6 + age * 2.6);
    s.material.opacity = Math.sin(age * Math.PI) * 0.45;
  });
}

/** The sun (or moon) light. It can cast shadows; main.js keeps the shadows near Wren. */
export function sunLight(scene) {
  const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
  sun.userData.from = new THREE.Vector3(40, 60, 30).normalize();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.intensity = 0.6; // a misty day: soft, pale shadows
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  return sun;
}

/** Grass tufts that sway in the wind, darker at the root. */
function swayingGrass(rand, skip) {
  const blades = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    blades.push(new THREE.ConeGeometry(0.045, 0.42, 3).translate(0, 0.21, 0).rotateZ(0.25).rotateY(a).translate(Math.cos(a) * 0.05, 0, -Math.sin(a) * 0.05));
  }
  const tuft = mergeAll(blades);
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  const time = { value: 0 };
  material.userData.time = time;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float time; varying float vTip;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTip = clamp(position.y / 0.42, 0.0, 1.0);
        vec3 root = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
        float gust = sin(time * 1.3 + root.x * 0.15 + root.z * 0.1) * 0.5 + 0.5;
        float wave = sin(time * 2.6 + root.x * 0.7 + root.z * 0.5);
        transformed.x += (wave * 0.05 + gust * 0.08) * vTip * vTip;
        transformed.z += wave * 0.03 * vTip * vTip;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTip;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(0.5, 1.2, vTip);');
  };
  material.customProgramCacheKey = () => 'grass';
  const grass = new THREE.InstancedMesh(tuft, material, 11000);
  grass.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), tip = new THREE.Color('#7d9a4c');
  for (let n = 0; n < grass.count;) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 41, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (skip(x, z)) continue;
    e.set((rand() - 0.5) * 0.3, rand() * 6, (rand() - 0.5) * 0.3);
    const s = 0.6 + rand() * 0.8;
    m4.compose(new THREE.Vector3(x, groundHeight(x, z) - 0.04, z), q.setFromEuler(e), new THREE.Vector3(s, s * (0.7 + rand() * 0.8), s));
    grass.setMatrixAt(n, m4);
    grass.setColorAt(n, c.set('#46693a').lerp(tip, rand() * 0.75));
    n++;
  }
  return grass;
}

function mergeAll(geos) {
  const g = new THREE.BufferGeometry(), parts = geos.map((x) => (x.index ? x.toNonIndexed() : x));
  const pos = [], nor = [];
  for (const p of parts) { pos.push(...p.attributes.position.array); nor.push(...p.attributes.normal.array); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** The river's water: a ribbon along its middle with ripples flowing downstream. */
function river(scene) {
  const n = RIVER.length, w = RIVER_HALF + 1.3, pos = [], uv = [], idx = [];
  let along = 0;
  for (let i = 0; i < n; i++) {
    const [x, z] = RIVER[i], [ax, az] = RIVER[Math.max(0, i - 1)], [bx, bz] = RIVER[Math.min(n - 1, i + 1)];
    const l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l;
    if (i) along += Math.hypot(x - RIVER[i - 1][0], z - RIVER[i - 1][1]);
    for (const s of [-1, 1]) {
      const px = x - tz * w * s, pz = z + tx * w * s;
      pos.push(px, waterHeight(px, pz), pz);
      uv.push(along, s);
    }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      time: { value: 0 }, deep: { value: new THREE.Color() }, shallow: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, glint: { value: 1 },
    }]),
    vertexShader: `varying vec2 vUv; varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time, glint; uniform vec3 deep, shallow, sky; varying vec2 vUv; varying vec3 vW;
      #include <fog_pars_fragment>
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.1 + 1.3; a *= 0.5; } return v; }
      void main(){
        float across = abs(vUv.y);
        float n = fbm(vec2(vUv.x * 0.6 - time * 0.45, vUv.y * 1.6));
        float r = noise(vec2(vUv.x * 2.2 - time * 1.2, vUv.y * 6.0 + sin(vUv.x * 0.8) * 0.5));
        vec3 c = mix(deep, shallow, smoothstep(0.15, 0.75, across) * 0.8 + (n - 0.5) * 0.35);
        // Ribbons of light flowing downstream, and foam along the banks.
        c = mix(c, sky, 0.12 + smoothstep(0.6, 0.85, r) * 0.35 * (1.0 - across * 0.5));
        c += vec3(0.9) * smoothstep(0.52, 0.7, across) * smoothstep(0.55, 0.8, n + r * 0.3) * 0.35;
        // Little glints of sun.
        float g = noise(vW.xz * 4.0 + vec2(-time * 1.4, time * 0.3)) * noise(vW.xz * 3.1 + vec2(time * 0.9, -time * 0.6));
        c += vec3(1.0, 0.98, 0.9) * smoothstep(0.62, 0.8, g) * glint;
        gl_FragColor = vec4(c, 0.86);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, m);
  mesh.renderOrder = 1;
  scene.add(mesh);

  // Rings of ripples where something falls in.
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2), ringMat);
  ring.visible = false;
  scene.add(ring);
  let splashAt = -10, now = 0;
  return {
    update(t) {
      now = t;
      m.uniforms.time.value = t;
      const age = t - splashAt;
      ring.visible = age < 0.9;
      if (ring.visible) { ring.scale.setScalar(0.3 + age * 1.4); ringMat.opacity = 0.5 * (1 - age / 0.9); }
    },
    splash(x, z) { splashAt = now; ring.position.set(x, waterHeight(x, z) + 0.03, z); },
    set(day) {
      m.uniforms.deep.value.set(day ? '#2c4f57' : '#0e1a26');
      m.uniforms.shallow.value.set(day ? '#5b8a84' : '#1c3040');
      m.uniforms.sky.value.set(day ? '#c9d8e2' : '#3a4a66');
      m.uniforms.glint.value = day ? 0.9 : 0.25;
    },
  };
}

/** A wooden bridge arching over the river where the path to the gate crosses it. */
function bridge(b, solids) {
  const bx = -1, half = 4.8, step = 0.5, w = 2.3;
  const z0 = riverAt(bx).z;
  const g0 = groundHeight(bx, z0 - half), g1 = groundHeight(bx, z0 + half);
  const topAt = (m) => g0 + (g1 - g0) * ((m + half) / (2 * half)) + 0.14 + 0.95 * (1 - (m / half) ** 2);
  b.as('planks');
  let i = 0;
  for (let s = -half; s < half - 1e-6; s += step, i++) {
    const m = s + step / 2, top = topAt(m);
    b.add(new THREE.BoxGeometry(w, 0.14, step - 0.04).translate(0, -0.07, 0), i % 3 ? '#7a5a3c' : '#6c4f35', bx, top, z0 + m);
    // The beams underneath, on each side.
    for (const side of [-1, 1]) b.add(new THREE.BoxGeometry(0.2, 0.3, step + 0.02).translate(0, -0.27, 0), '#4f3a28', bx + side * (w / 2 - 0.15), top, z0 + m);
    solids.push({ kind: 'box', min: [bx - w / 2, top - 0.35, z0 + s], max: [bx + w / 2, top, z0 + s + step] });
  }
  // Posts and hand rails.
  const posts = 9;
  for (const side of [-1, 1]) {
    const px = bx + side * (w / 2 - 0.08);
    for (let k = 0; k < posts; k++) {
      const m = -half + 0.35 + k * ((2 * half - 0.7) / (posts - 1)), top = topAt(m);
      b.add(new THREE.BoxGeometry(0.14, 1.0, 0.14).translate(0, 0.5, 0), '#5a4230', px, top - 0.05, z0 + m);
      if (k < posts - 1) {
        const m2 = -half + 0.35 + (k + 1) * ((2 * half - 0.7) / (posts - 1)), t2 = topAt(m2), len = Math.hypot(m2 - m, t2 - top);
        const rail = new THREE.BoxGeometry(0.1, 0.1, len).rotateX(-Math.atan2(t2 - top, m2 - m));
        b.add(rail, '#6c5038', px, (top + t2) / 2 + 0.9, z0 + (m + m2) / 2);
        solids.push({ kind: 'box', min: [px - 0.08, Math.min(top, t2) - 0.35, z0 + m], max: [px + 0.08, Math.max(top, t2) + 1, z0 + m2] });
      }
    }
  }
  b.as('plain');
}

/** Flat stones across the river, with coins over them. */
function stepStones(b, solids, coins) {
  const r = riverAt(16), nx = -r.tz, nz = r.tx;
  b.as('stone');
  [-2.4, -0.8, 0.8, 2.4].forEach((o, i) => {
    const x = r.x + nx * o, z = r.z + nz * o, rad = 0.58, top = WATER_Y + 0.38 + (i % 2) * 0.06;
    b.add(new THREE.CylinderGeometry(rad * 0.92, rad * 1.1, 1.4, 9).translate(0, top - 0.7, 0), ['#7d7f80', '#6f7273'][i % 2], x, 0, z, i);
    b.as('moss').add(new THREE.CylinderGeometry(rad * 1.12, rad * 1.12, 0.12, 9).translate(0, WATER_Y - 0.02, 0), '#4d6440', x, 0, z, i);
    b.as('stone');
    solids.push({ kind: 'cyl', x, z, r: rad, bottom: -5, top });
    if (Math.abs(o) < 1) coins.push({ id: `river-${i}`, x, y: top + 0.9, z });
  });
  b.as('plain');
}

/** Reeds and bulrushes along the banks, and lily pads on the water. */
function reeds(b, rand) {
  b.as('plain');
  for (let i = 0; i < 520; i++) {
    const [x, z] = RIVER[Math.floor(rand() * RIVER.length)];
    if (Math.abs(x + 1) < 3.2 || Math.abs(x - 16) < 3 || Math.hypot(x, z) > 44) continue;
    const a = rand() * Math.PI * 2, o = 2.4 + rand() * 0.9, px = x + Math.cos(a) * o, pz = z + Math.sin(a) * o;
    if (riverDistance(px, pz) < 2.3) continue;
    const h = 0.7 + rand() * 0.8, y = groundHeight(px, pz);
    b.add(new THREE.ConeGeometry(0.03, h, 3).translate(0, h / 2, 0).rotateX((rand() - 0.5) * 0.3).rotateZ((rand() - 0.5) * 0.3), rand() < 0.5 ? '#6c7f42' : '#7f8c4a', px, y - 0.05, pz);
    if (rand() < 0.25) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 5).translate(0, h * 0.85, 0), '#5a3c26', px, y - 0.05, pz);
  }
  for (let i = 0; i < 34; i++) {
    const [x, z] = RIVER[Math.floor(rand() * RIVER.length)];
    if (Math.abs(x + 1) < 4 || Math.abs(x - 16) < 3 || Math.hypot(x, z) > 42) continue;
    const a = rand() * Math.PI * 2, o = 0.6 + rand() * 1.4, px = x + Math.cos(a) * o, pz = z + Math.sin(a) * o, s = 0.25 + rand() * 0.2;
    b.add(new THREE.CylinderGeometry(s, s, 0.02, 9, 1, false, 0.4, Math.PI * 1.8), '#4f7a3a', px, WATER_Y + 0.02, pz, rand() * 6);
    if (rand() < 0.35) b.add(new THREE.IcosahedronGeometry(0.08, 0).scale(1, 0.6, 1), rand() < 0.5 ? '#f3eef0' : '#efb6c8', px, WATER_Y + 0.08, pz);
  }
}

/** A tall iron lantern post. Lit, it is the meadow's great lantern; unlit, it is a dead one in the fog. */
export function greatLantern(lit) {
  const g = new THREE.Group(), iron = mat('#26242a', { metalness: 0.5, roughness: 0.6 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.6, 8).translate(0, 0.3, 0), mat('#5c5a5e')));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 5.4, 8).translate(0, 3, 0), iron));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 16).rotateX(Math.PI / 2).translate(0, 5.6, 0), iron));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.15, 8).translate(0, 5.7, 0), iron));
  g.add(new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.8, 8).translate(0, 7.25, 0), iron));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6).translate(0, 7.7, 0), iron));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.06).translate(Math.cos(a) * 0.52, 6.35, Math.sin(a) * 0.52), iron));
  }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 1.15, 6, 1, true), lit
    ? new THREE.MeshBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    : mat('#3a4048', { transparent: true, opacity: 0.6, roughness: 0.3 }));
  glass.position.y = 6.35;
  g.add(glass);
  if (lit) {
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8).scale(1, 1.5, 1), glow('#ffb347', 6));
    flame.position.y = 6.3;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,190,110,0.9)', 'rgba(255,120,40,0)'), depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(3.6);
    halo.position.y = 6.35;
    g.add(flame, halo);
    g.userData.flicker = (t) => { const f = 0.9 + Math.sin(t * 9) * 0.06 + Math.sin(t * 17.3) * 0.04; flame.scale.set(1, f, 1); halo.material.opacity = 0.7 + f * 0.25; };
  }
  return g;
}

/** Two great leaning trees make an arch, with a sign and glowing mushrooms. Faces +z (rotated into place). */
function woodEntrance() {
  const g = new THREE.Group(), b = new Batch(), rand = seeded(31);
  for (const side of [-1, 1]) {
    const trunk = new THREE.CylinderGeometry(0.45, 0.95, 9, 8).translate(0, 4.5, 0).rotateZ(side * 0.22);
    b.as('bark').add(trunk, '#3d3027', side * 2.3, 0, 0);
    const arm = new THREE.CylinderGeometry(0.18, 0.4, 3.4, 6).translate(0, 1.7, 0).rotateZ(side * 1.1).translate(side * 1.4, 5.6, 0);
    b.add(arm, '#3d3027', 0, 0, 0);
    b.as('leaves');
    for (let i = 0; i < 4; i++) b.add(new THREE.IcosahedronGeometry(1.6 + rand(), 1), '#2b3d31', side * (1.5 + rand() * 2), 8 + rand() * 2, (rand() - 0.5) * 2);
  }
  // Signpost
  b.as('planks').add(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6).translate(3.4, 1.1, 1.3), '#4a3626');
  g.add(b.mesh());
  const board = signBoard(['The Whispering Wood']);
  board.position.set(3.4, 1.9, 1.38);
  g.add(board);
  // Mushrooms glow teal along the way in.
  const caps = [];
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1, z = 4 - i * 0.7, x = side * (1.3 + rand() * 0.8);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16 + rand() * 0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glow('#4fe0c8', 1.8));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.2, 6).translate(0, 0.1, 0), mat('#d8e6dc'));
    cap.position.set(x, 0.19, z);
    stem.position.set(x, 0, z);
    g.add(cap, stem);
    caps.push(cap);
  }
  // Wisps drift in the dark between the trees, beckoning.
  const wisps = [];
  const wispMat = new THREE.SpriteMaterial({ map: softDot('rgba(170,255,235,1)', 'rgba(80,200,190,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Sprite(wispMat);
    s.scale.setScalar(0.5);
    g.add(s);
    wisps.push(s);
  }
  g.userData.update = (t) => {
    wisps.forEach((s, i) => s.position.set(Math.sin(t * 0.6 + i * 2) * 1.6, 1.6 + Math.sin(t * 1.3 + i) * 0.6, -2 - i * 1.4 + Math.sin(t * 0.4 + i) * 0.8));
    caps.forEach((c, i) => { c.material.emissiveIntensity = 1.4 + Math.sin(t * 1.5 + i) * 0.5; });
  };
  return g;
}

function buildGate(solids) {
  const g = new THREE.Group(), b = new Batch(), y = groundHeight(GATE.x, GATE.z);
  g.position.set(GATE.x, y, GATE.z);
  // A long, mossy stone wall, the gateway in the middle.
  for (let x = -30; x <= 30; x += 2) {
    if (Math.abs(x) < 2.6) continue;
    const gy = groundHeight(GATE.x + x, GATE.z) - y, h = 2.4 + ((x * 13) % 5) * 0.08;
    b.as('blocks').add(new THREE.BoxGeometry(2.05, h + 1, 1.1).translate(0, (h - 1) / 2, 0), x % 4 ? '#6d7173' : '#646a6c', x, gy, 0);
    b.as('moss').add(new THREE.BoxGeometry(2.1, 0.18, 1.2).translate(0, h, 0), '#4b6a41', x, gy, 0);
    if ((x * 7) % 3 === 0) b.add(new THREE.BoxGeometry(0.9, 0.6, 0.06).translate(0.3, h - 0.4, 0.56), '#4b6a41', x, gy, 0);
  }
  for (const side of [-1, 1]) {
    b.as('blocks').add(new THREE.BoxGeometry(1.1, 4, 1.4).translate(0, 2, 0), '#7a7e80', side * 2.2, 0, 0);
    b.as('stone').add(new THREE.BoxGeometry(1.3, 0.3, 1.6).translate(0, 4.1, 0), '#5c6063', side * 2.2, 0, 0);
    solids.push({ kind: 'box', min: [GATE.x + side * 2.2 - 0.55, y - 2, GATE.z - 0.7], max: [GATE.x + side * 2.2 + 0.55, y + 8, GATE.z + 0.7] });
    solids.push({ kind: 'box', min: [GATE.x + (side < 0 ? -32 : 2.75), y - 4, GATE.z - 0.55], max: [GATE.x + (side < 0 ? -2.75 : 32), y + 4, GATE.z + 0.55] });
  }
  // The ember bowl in front of the gate.
  b.as('stone').add(new THREE.CylinderGeometry(0.35, 0.5, 1, 8).translate(0, 0.5, 0), '#6a6d70', 0, 0, 2.6);
  b.add(new THREE.CylinderGeometry(0.5, 0.3, 0.3, 10).translate(0, 1.15, 0), '#3c3a3e', 0, 0, 2.6);
  g.add(b.mesh());
  solids.push({ kind: 'cyl', x: GATE.x, z: GATE.z + 2.6, r: 0.5, bottom: y - 2, top: y + 1.3 });

  // Two iron doors that swing open.
  const iron = mat('#2a2830', { metalness: 0.6, roughness: 0.5 });
  const doors = [-1, 1].map((side) => {
    const hinge = new THREE.Group();
    hinge.position.set(side * 1.65, 0, 0);
    for (let i = 0; i < 5; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6), iron);
      bar.position.set(-side * (0.15 + i * 0.32), 1.6, 0);
      hinge.add(bar);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 6), iron);
      spike.position.set(-side * (0.15 + i * 0.32), 3.3, 0);
      hinge.add(spike);
    }
    for (const h of [0.5, 1.6, 2.7]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), iron);
      rail.position.set(-side * 0.8, h, 0);
      hinge.add(rail);
    }
    // A flame symbol where the doors meet: the lock.
    const lock = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), glow('#7a2c10', 0.4));
    lock.position.set(-side * 1.55, 1.6, 0.06);
    hinge.add(lock);
    g.add(hinge);
    return hinge;
  });
  const doorSolid = { kind: 'box', min: [GATE.x - 1.7, y - 2, GATE.z - 0.3], max: [GATE.x + 1.7, y + 8, GATE.z + 0.3] };
  solids.push(doorSolid);

  // Lanterns on the pillars, dark until the gate opens.
  const flames = [-1, 1].map((side) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8).scale(1, 1.4, 1), mat('#2b2420', { emissive: '#ff9a3a', emissiveIntensity: 0 }));
    f.position.set(side * 2.2, 4.6, 0);
    g.add(f);
    return f;
  });
  const ember = emberMesh();
  ember.position.set(0, 1.8, 2.6);
  ember.visible = false;
  g.add(ember);
  const light = new THREE.PointLight('#ff9a4a', 0, 18, 1.5);
  light.position.set(0, 3, 1.5);
  g.add(light);

  let opening = -1, open = false;
  return {
    group: g,
    get open() { return open; },
    near: (x, z) => Math.hypot(x - GATE.x, z - (GATE.z + 2.6)) < 3.2,
    /** Places an ember and swings the doors open. `instant` skips the animation (loading a save). */
    unlock(instant = false) {
      open = true;
      doorSolid.off = true;
      ember.visible = true;
      opening = instant ? 3 : 0;
    },
    update(t, dt) {
      if (ember.visible) ember.userData.spin(t);
      if (opening < 0) return;
      opening += dt;
      const k = smooth(0.6, 2.6, opening), lit = smooth(0, 0.8, opening);
      doors[0].rotation.y = -k * 1.7;
      doors[1].rotation.y = k * 1.7;
      for (const f of flames) f.material.emissiveIntensity = lit * (4 + Math.sin(t * 9) * 0.4);
      light.intensity = lit * 40;
    },
  };
}

function signBoard(lines) {
  const tex = canvasTexture(512, 64 + lines.length * 56, (g, w, h) => {
    g.fillStyle = '#5b4330'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 8; y < h; y += 22) g.fillRect(0, y, w, 3);
    g.strokeStyle = '#3a2a1e'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#f1dfbd'; g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, w / 2, 32 + 28 + i * 56));
  });
  const h = (64 + lines.length * 56) / 512 * 1.8;
  return new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 0.08), [mat('#4a3626'), mat('#4a3626'), mat('#4a3626'), mat('#4a3626'),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.12 }), mat('#4a3626')]);
}

function signpost(lines) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 6).translate(0, 1.3, 0), mat('#4a3626')));
  const board = signBoard(lines);
  board.position.set(0, 1.9, 0.08);
  g.add(board);
  return g;
}

/** A tall ring of drifting fog. */
function fogWall(radius, height, offset) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { time: { value: 0 }, color: { value: new THREE.Color('#3a4356') }, offset: { value: offset } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time, offset; uniform vec3 color; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 1.7; a *= 0.5; } return v; }
      void main(){
        vec2 p = vec2(vUv.x * 48.0, vUv.y * 5.0);
        float n = fbm(p + vec2(time * 0.07 + offset, -time * 0.03));
        float a = (0.55 + 0.6 * n) * (1.0 - smoothstep(0.25, 1.0, vUv.y + n * 0.25));
        gl_FragColor = vec4(color * (0.75 + n * 0.5), clamp(a, 0.0, 0.97));
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 96, 1, true).translate(0, height / 2 - 2, 0), m);
  mesh.renderOrder = 2;
  return { mesh, update: (t) => { m.uniforms.time.value = t; } };
}

/** Big soft puffs of fog rolling along the ground near the edge. */
function fogPuffs(scene, rand) {
  const tex = softDot('rgba(150,165,190,0.55)', 'rgba(120,135,160,0)');
  const items = [];
  for (let i = 0; i < 46; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true, opacity: 0.5 }));
    const a = rand() * Math.PI * 2, r = 33 + rand() * 9;
    s.scale.set(9 + rand() * 6, 3 + rand() * 2, 1);
    items.push({ s, a, r, speed: (rand() - 0.5) * 0.02, y: 0.6 + rand() * 1.4 });
    scene.add(s);
  }
  return (t) => {
    for (const p of items) {
      const a = p.a + t * p.speed, x = Math.cos(a) * p.r, z = Math.sin(a) * p.r;
      p.s.position.set(x, groundHeight(x, z) + p.y, z);
    }
  };
}

function fireflies(scene, rand) {
  const n = 60, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seeds = [];
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, r = 4 + rand() * 30;
    seeds.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, p: rand() * 10 });
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.22, map: softDot('rgba(255,240,160,1)', 'rgba(255,200,80,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#fff0a0' }));
  scene.add(pts);
  const update = (t) => {
    seeds.forEach((s, i) => {
      const x = s.x + Math.sin(t * 0.3 + s.p) * 2, z = s.z + Math.cos(t * 0.23 + s.p * 2) * 2;
      pos.set([x, groundHeight(x, z) + 0.8 + Math.sin(t * 0.9 + s.p) * 0.6, z], i * 3);
    });
    geo.attributes.position.needsUpdate = true;
    pts.material.opacity = 0.7 + Math.sin(t * 2) * 0.2;
  };
  update.points = pts;
  return update;
}

/** Camera shots for the intro: where the camera starts and ends, and what it looks at. */
export const INTRO = [
  { text: 'For a hundred years, the great lanterns of the valley kept the fog away.', from: [30, 22, 40], to: [18, 14, 30], look: [0, 4, 0], seconds: 7 },
  { text: 'Grandma Hazel was the Lamplighter. Every night she walked the hills and kept every flame alive.', from: [6, 4, 12], to: [3, 6.5, 7], look: [0, 6.2, 2], seconds: 7 },
  { text: 'Then, one autumn, the lanterns began to go out. One by one. And the fog crept in.', from: [10, 5, -10], to: [-6, 5, -16], look: [-30, 5, -50], seconds: 7 },
  { text: 'Hazel walked into the fog to relight them. She never came back.', from: [3, 2.5, -22], to: [1, 2.2, -28], look: [0, 2.4, -40], seconds: 7 },
  { text: 'All she left behind was her lantern. Still burning.', from: [START.x - 1.4, 1.5, START.z + 2.2], to: [START.x - 0.7, 1.3, START.z + 1.3], look: [START.x, 1.05, START.z], seconds: 6 },
  { text: 'Now only the meadow is safe. And Wren is the last Lamplighter.', from: [START.x - 1.6, 1.1, START.z - 2.6], to: [START.x - 3.5, 3.2, START.z - 6.5], look: [START.x, 1.4, START.z], seconds: 8 },
];
