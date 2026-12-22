// What the Vine Swing looks like: draws a course built by course.js, high in the jungle canopy.
// Plank decks on the trunks of giant trees, a misty gorge far below, vines hanging from great
// boughs, and the fog-possessed monkeys (grey, with glowing violet eyes and fog streaming off
// them) until the lantern is lit and the fog leaves them.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, emberMesh } from './build.js';
import { clearOfPath } from './course.js';
import { toWorld } from './physics.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';
import { giantTree, palm, fern } from './jungle.js';

const frameOf = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });
/** A slight lean for each piece, worked out from where it stands (so no two faces line up and flicker). */
const tilt = (x, z, i) => ((Math.abs(Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453) % 1) - 0.5) * 0.08;

/** Adds a shape to a batch at a spot measured in a turned box's own frame. */
function put(b, s, geo, color, lx, ly, lz, spin = 0) {
  const [x, z] = toWorld(frameOf(s), lx, lz);
  b.add(geo, color, x, ly, z, s.yaw + spin);
}

/** A plank deck: boards across, beams under, a log along each side, and leaves spilling over. */
function deck(b, rand, s, trunk, lift) {
  // (lift: where a bend's slices overlap, each is a centimetre or so higher than the last, so no boards flicker)
  const w = s.max[0] - s.min[0], d = s.max[2] - s.min[2], cx = (s.min[0] + s.max[0]) / 2, cz = (s.min[2] + s.max[2]) / 2, y = s.max[1] + lift;
  b.as('planks');
  put(b, s, new THREE.BoxGeometry(w - 0.3, 0.3, d).translate(0, -0.3, 0), '#4a3626', cx, y, cz); // (under the boards)
  const n = Math.max(1, Math.round(d / 0.55)), bw = d / n;
  for (let i = 0; i < n; i++) {
    put(b, s, new THREE.BoxGeometry(w - 0.1 - (i % 3) * 0.06, 0.14, bw - 0.05), ['#7a5a3a', '#6e5034', '#83613f'][i % 3], cx, y - 0.07, cz - d / 2 + bw * (i + 0.5));
  }
  b.as('bark');
  for (const side of [-1, 1]) put(b, s, new THREE.CylinderGeometry(0.16, 0.16, d + 0.02, 7).rotateX(Math.PI / 2), '#5a4430', cx + side * (w / 2 - 0.05), y - 0.04, cz);
  // Beams underneath, across, resting on the trunk.
  for (let z = -d / 2 + 0.5; z < d / 2; z += 2.4) put(b, s, new THREE.BoxGeometry(w + 0.4, 0.26, 0.3).translate(0, -0.6, 0), '#3f2e20', cx, y, cz + z);
  if (trunk) {
    const depth = 26;
    put(b, s, new THREE.CylinderGeometry(1.2, 1.9, depth, 9).translate(0, -depth / 2 - 0.7, 0), '#5e4e3c', cx, y, cz, rand() * 6);
    // Struts from the trunk up to the deck's ends.
    for (const e of [-1, 1]) put(b, s, new THREE.CylinderGeometry(0.12, 0.16, 3.2, 6).translate(0, -1.6, 0).rotateX(e * 0.7), '#4a3a2a', cx, y - 0.6, cz + e * 0.2);
  }
  // Leaves over the edges, and vines dangling below.
  for (const side of [-1, 1]) {
    for (let z = -d / 2 + 0.6; z < d / 2 - 0.3; z += 1.6 + rand() * 2.2) {
      const [x, wz] = toWorld(frameOf(s), cx + side * (w / 2 + 0.15), cz + z);
      if (rand() < 0.6) fern(b, rand, x, y - 0.1, wz, 0.7 + rand() * 0.4);
      if (rand() < 0.4) { const len = 1.5 + rand() * 3; b.as('moss').add(new THREE.CylinderGeometry(0.03, 0.04, len, 4).translate(0, -len / 2, 0).rotateZ(tilt(x, wz, 2)), '#4a6a32', x, y - 0.2, wz); }
    }
  }
  b.as('plain');
}

/** A stump to hop across: the top of a tree trunk rising out of the mist. */
function stump(b, rand, s) {
  const w = s.max[0] - s.min[0], cx = (s.min[0] + s.max[0]) / 2, cz = (s.min[2] + s.max[2]) / 2, y = s.max[1];
  b.as('bark');
  put(b, s, new THREE.CylinderGeometry(w * 0.55, w * 0.75, 24, 8).translate(0, -12.3, 0), '#5e4e3c', cx, y, cz, rand() * 6);
  b.as('plain');
  put(b, s, new THREE.CylinderGeometry(w * 0.55, w * 0.55, 0.05, 8).translate(0, -0.2, 0), '#b08a5a', cx, y + 0.17, cz, rand() * 6); // (the cut top, with its rings)
  put(b, s, new THREE.CylinderGeometry(w * 0.3, w * 0.3, 0.05, 8).translate(0, -0.2, 0), '#8f6c44', cx, y + 0.19, cz, rand() * 6);
  b.as('moss');
  put(b, s, new THREE.CylinderGeometry(w * 0.58, w * 0.6, 0.12, 8).translate(0, -0.3, 0), '#55753f', cx, y, cz, rand() * 6);
  b.as('plain');
}

/** The secret's perch: a tall broken trunk beside the path, mossy on top. */
function perch(b, rand, s) {
  b.as('bark').add(new THREE.CylinderGeometry(s.r, s.r * 1.5, s.top - s.bottom, 9).translate(0, (s.top - s.bottom) / 2, 0), '#5e4e3c', s.x, s.bottom, s.z, rand() * 6);
  b.as('moss').add(new THREE.CylinderGeometry(s.r * 0.96, s.r * 1.02, 0.18, 9), '#55753f', s.x, s.top - 0.07, s.z);
  b.as('leaves');
  for (let i = 0; i < 4; i++) b.add(new THREE.IcosahedronGeometry(0.45, 0).scale(1, 0.5, 1).rotateY(i), '#3f7a34', s.x + Math.cos(i * 1.6) * s.r * 0.8, s.top + 0.05 + i * 0.03, s.z + Math.sin(i * 1.6) * s.r * 0.8);
  b.as('plain');
}

/** The secret's ledge: a little plank platform hung on ropes high over the path. */
function ledge(b, rand, s) {
  const [cx, cz] = [(s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2], w = s.max[0] - s.min[0], d = s.max[2] - s.min[2], y = s.max[1];
  b.as('planks');
  for (let i = 0; i < 5; i++) put(b, s, new THREE.BoxGeometry(w, 0.1, d / 5 - 0.04).translate(0, -0.05, 0), ['#8a6a46', '#7c5e3e', '#94724c'][i % 3], cx, y, s.min[2] + (i + 0.5) * (d / 5));
  b.as('bark');
  for (const sz of [-1, 1]) put(b, s, new THREE.BoxGeometry(w + 0.2, 0.16, 0.18).translate(0, -0.2, 0), '#5a4430', cx, y, cz + sz * (d / 2 - 0.2));
  b.as('plain');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(b, s, new THREE.CylinderGeometry(0.035, 0.035, 9, 5).translate(0, 4.5, 0), '#8a7a52', cx + sx * (w / 2 - 0.1), y - 0.1, cz + sz * (d / 2 - 0.25));
}

/** A fog-possessed monkey. Its fur and eyes are shared materials, so freeing them changes them all. */
function monkey(fur, face, eyes, fogMat, brow) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const add = (geo, m, x, y, z, parent = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  add(new THREE.SphereGeometry(0.26, 10, 8).scale(1, 1.15, 0.9), fur, 0, 0.45, 0);
  add(new THREE.SphereGeometry(0.17, 8, 6).scale(1, 1.2, 0.6), face, 0, 0.43, 0.15);
  const head = new THREE.Group();
  head.position.set(0, 0.86, 0.02);
  body.add(head);
  add(new THREE.SphereGeometry(0.21, 10, 8), fur, 0, 0, 0, head);
  add(new THREE.SphereGeometry(0.15, 8, 6).scale(1.1, 0.8, 0.6), face, 0, -0.04, 0.13, head);
  for (const sx of [-1, 1]) {
    add(new THREE.SphereGeometry(0.08, 6, 5).scale(1, 1, 0.4), face, sx * 0.21, 0.04, 0, head);
    add(new THREE.SphereGeometry(0.05, 6, 4), eyes, sx * 0.07, 0.04, 0.18, head);
    // Cross, slanting brows (gone once the fog leaves them).
    const b = add(new THREE.BoxGeometry(0.11, 0.03, 0.03), brow, sx * 0.07, 0.11, 0.2, head);
    b.rotation.z = sx * -0.45;
  }
  const limb = (len, r) => new THREE.CylinderGeometry(r, r * 0.8, len, 6).translate(0, -len / 2, 0);
  const arms = [-1, 1].map((sx) => {
    const a = new THREE.Group();
    a.position.set(sx * 0.24, 0.62, 0.02);
    body.add(a);
    add(limb(0.5, 0.055), fur, 0, 0, 0, a);
    add(new THREE.SphereGeometry(0.06, 6, 4), face, 0, -0.5, 0, a);
    return a;
  });
  const legs = [-1, 1].map((sx) => {
    const l = new THREE.Group();
    l.position.set(sx * 0.13, 0.3, 0);
    body.add(l);
    add(limb(0.3, 0.06), fur, 0, 0, 0, l);
    return l;
  });
  const tail = add(new THREE.TorusGeometry(0.24, 0.035, 5, 12, Math.PI * 1.4), fur, 0, 0.55, -0.32);
  tail.rotation.y = Math.PI / 2;
  // Fog streaming off it.
  const wisps = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Sprite(fogMat);
    s.scale.setScalar(0.7);
    g.add(s);
    wisps.push(s);
  }
  // A ball of fog in its hand, for throwing.
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), glow('#a77cff', 2));
  ball.position.set(0, -0.55, 0);
  ball.visible = false;
  arms[1].add(ball);
  return { g, body, head, arms, legs, tail, wisps, ball };
}

export function buildVines(course) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#8fa88a', 0.028);
  scene.background = new THREE.Color('#8fa88a');
  const rand = seeded(23), b = new Batch(), updates = [];
  const hemi = new THREE.HemisphereLight('#e2f0d0', '#2f4a2a', 1.3);
  scene.add(hemi);
  const sun = sunLight(scene);

  // --- Decks, stumps and the secret's perch -------------------------------------
  let slice = 0, nth = 0;
  for (const s of course.solids) {
    if (s.motion || s.crumble) continue;
    if (s.look === 'path') deck(b, rand, s, s.max[2] - s.min[2] > 3.5 || slice++ % 4 === 0, (nth++ % 3) * 0.016 - 0.016);
    else if (s.look === 'stone') stump(b, rand, s);
    else if (s.look === 'pillar') perch(b, rand, s);
    else if (s.look === 'ledge') ledge(b, rand, s);
  }

  // --- Giant trees either side, rising out of the mist ------------------------------
  // (their trunks start under the mist, and they are tall: the crowns spread far overhead, a canopy above the canopy)
  const grown = [];
  for (const t of course.trees) {
    const size = 1.8 + rand() * 0.25;
    // (where the path doubles back, two trees can stand too close: their trunks would clash)
    if (grown.some((g) => Math.hypot(g.x - t.x, g.z - t.z) < 1.4 * (g.size + size))) continue;
    grown.push({ x: t.x, z: t.z, size });
    giantTree(b, rand, t.x, t.y - 8, t.z, size);
  }
  // Further out, a wall of them in the fog.
  let next = -10;
  for (const sp of [{ ...course.spine[0], dist: -12 }, ...course.spine]) {
    if (sp.dist < next) continue;
    next = sp.dist + 6;
    for (const side of [-1, 1]) {
      const [x, z] = toWorld(sp, side * (15 + rand() * 12), rand() * 3);
      if (course.side && side > 0) continue; // (seen from the side: none between her and the camera)
      if (!clearOfPath(course, x, z, 12)) continue;
      if (rand() < 0.65) giantTree(b, rand, x, sp.y - 16, z, 1.5 + rand() * 0.4);
      else palm(b, rand, x, sp.y - 3 - rand() * 4, z, 1.6 + rand() * 0.5);
    }
  }

  // --- The boughs the vines hang from: one across each gorge, from a great trunk to one side ------
  for (const v of course.vines) {
    const side = course.side || !(Math.round(v.phase * 10) % 2) ? -1 : 1, span = 7.5; // (seen from the side, all on the far side)
    const [tx, tz] = toWorld(v.f, side * span, v.lz);
    b.as('bark');
    b.add(new THREE.CylinderGeometry(1.1, 1.8, 40, 9).translate(0, -20 + 6, 0), '#5e4e3c', tx, v.y, tz, v.phase);
    b.add(new THREE.CylinderGeometry(0.22, 0.42, span + 2.5, 7).rotateZ(Math.PI / 2).translate(-side * (span / 2 - 1), 0.25, 0).rotateZ(side * -0.08), '#5a4836', tx, v.y, tz, v.f.yaw);
    b.as('leaves');
    // (its leaves out by the trunk, well clear of the path and the camera)
    for (let i = 0; i < 4; i++) {
      const [lx, lz] = toWorld(v.f, side * (span + 0.5 - i * 1.1), v.lz + (i % 2 ? 1 : -1) * (0.8 + rand() * 0.6));
      b.add(new THREE.IcosahedronGeometry(1.1 + rand() * 0.5, 0).scale(1, 0.55, 1).rotateY(i + v.phase).rotateX(tilt(lx, lz, i)), ['#2f5a2c', '#3a6a30', '#467a36'][i % 3], lx, v.y + 1.6 + rand() * 0.5, lz);
    }
    b.as('plain');
  }
  scene.add(b.mesh({}, 'vine swing'));

  // --- Mist far below ---------------------------------------------------------------
  const xs = course.spine.map((p) => p.x), zs = course.spine.map((p) => p.z);
  const area = { x0: Math.min(...xs) - 70, x1: Math.max(...xs) + 70, z0: Math.min(...zs) - 70, z1: Math.max(...zs) + 70 };
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(area.x1 - area.x0, area.z1 - area.z0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { time: { value: 0 }, color: { value: new THREE.Color('#7d9a82') } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; uniform vec3 color; varying vec2 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 p = vP * 0.07 + vec2(time * 0.02, time * 0.012);
        float n = noise(p) * 0.6 + noise(p * 2.3 - time * 0.03) * 0.4;
        gl_FragColor = vec4(color * (0.7 + n * 0.6), 0.95);
      }`,
  }));
  mist.position.set((area.x0 + area.x1) / 2, course.killY + 3, (area.z0 + area.z1) / 2);
  scene.add(mist);
  updates.push((t) => { mist.material.uniforms.time.value = t; });

  // --- Vines -------------------------------------------------------------------------
  const vineMat = mat('#4f6a2e', { roughness: 0.9 }), leafMat = mat('#3f7a34', { roughness: 0.8, side: THREE.DoubleSide });
  const vines = course.vines.map((v) => {
    const pivot = new THREE.Group(), arm = new THREE.Group();
    pivot.position.set(v.x, v.y, v.z);
    pivot.rotation.y = v.f.yaw;
    pivot.add(arm);
    scene.add(pivot);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, v.L, 6).translate(0, -v.L / 2, 0), vineMat);
    rope.castShadow = true;
    arm.add(rope);
    for (let i = 0; i < 9; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 3).scale(1, 1, 0.25).rotateZ(1.1 * (i % 2 ? 1 : -1)), leafMat);
      leaf.position.set((i % 2 ? 0.08 : -0.08), -0.5 - i * 0.62, 0);
      leaf.rotation.y = i * 1.3;
      arm.add(leaf);
    }
    // A loop at the end to hold on to.
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 5, 10), vineMat);
    loop.position.y = -v.L - 0.1;
    arm.add(loop);
    return { v, arm };
  });

  // --- Monkeys -------------------------------------------------------------------------
  const fur = mat('#5d5a66', { roughness: 0.95 }), face = mat('#8f8a98', { roughness: 0.9 });
  const eyes = new THREE.MeshStandardMaterial({ color: '#1a0a2a', emissive: '#b57cff', emissiveIntensity: 3 });
  const fogMat = new THREE.SpriteMaterial({ map: softDot('rgba(190,170,230,0.55)', 'rgba(120,100,170,0)'), depthWrite: false, opacity: 0.8 });
  const brow = mat('#26232c');
  const monkeys = course.monkeys.map((m, i) => {
    const k = monkey(fur, face, eyes, fogMat, brow);
    scene.add(k.g);
    if (m.kind === 'throw') {
      // Its branch, out from a trunk behind it.
      const bb = new Batch().as('bark'), out = Math.sign(m.side);
      const [tx, tz] = toWorld(m.f, m.side + out * 3, -(0));
      bb.add(new THREE.CylinderGeometry(1, 1.6, 34, 8).translate(0, -15, 0), '#5e4e3c', tx, m.y, tz, i);
      bb.add(new THREE.CylinderGeometry(0.16, 0.3, 3.6, 7).rotateZ(Math.PI / 2).translate(-out * 1.5, -0.08, 0), '#5a4836', tx, m.y, tz, m.f.yaw);
      bb.as('leaves');
      for (let j = 0; j < 4; j++) bb.add(new THREE.IcosahedronGeometry(1 + j * 0.2, 0).scale(1, 0.55, 1).rotateY(j * 1.7), ['#2f5a2c', '#3a6a30', '#467a36'][j % 3], tx - out * (j * 0.6), m.y + 1.3 + j * 0.35, tz + (j - 1.5) * 0.7);
      scene.add(bb.mesh({}, 'thrower branch'));
    }
    return { m, k, seed: i * 1.37 };
  });

  // --- Fog balls in the air, and the rings where they will land --------------------------
  const ballPool = [], ringPool = [], puffs = [];
  const ballGeo = new THREE.IcosahedronGeometry(0.3, 1), ballMat = glow('#a77cff', 2.2);
  const haloMat = new THREE.SpriteMaterial({ map: softDot('rgba(200,160,255,0.8)', 'rgba(120,80,200,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  const ringMat = new THREE.MeshBasicMaterial({ color: '#c8a0ff', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const ball = new THREE.Mesh(ballGeo, ballMat), halo = new THREE.Sprite(haloMat);
    halo.scale.setScalar(1.3);
    ball.add(halo);
    ball.visible = false;
    scene.add(ball);
    ballPool.push(ball);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 24).rotateX(-Math.PI / 2), ringMat);
    ring.visible = false;
    scene.add(ring);
    ringPool.push(ring);
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(200,180,240,0.8)', 'rgba(140,120,200,0)'), depthWrite: false, transparent: true }));
    puff.visible = false;
    scene.add(puff);
    puffs.push({ s: puff, t: 9 });
  }

  // --- Coins, checkpoints, the finish, the secret ----------------------------------------
  const coins = course.coins.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });
  const far = course.side ? -1 : 1; // (lanterns stand on the side of the path away from the camera)
  const checkpoints = course.checkpoints.map((cp) => {
    if (cp.start) return null;
    const g = stoneLantern();
    const [x, z] = toWorld(cp, far * (course.width / 2 - 0.5), 0);
    g.position.set(x, cp.y, z);
    g.rotation.y = cp.yaw;
    scene.add(g);
    return g;
  });
  const cpLight = new THREE.PointLight('#ffad5c', 0, 12, 1.6);
  scene.add(cpLight);
  const dead = greatLantern(false), lit = greatLantern(true);
  const fin = course.finish, [lx, lz] = toWorld(fin.f, far * (course.width / 2 + 0.4), -8);
  for (const g of [dead, lit]) { g.position.set(lx, fin.y, lz); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(lx, fin.y + 6.4, lz);
  scene.add(finishLight);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  const [fx, fz] = toWorld(fin.f, 0, -3);
  line.position.set(fx, fin.y + 0.03, fz);
  line.rotation.y = fin.f.yaw;
  scene.add(line);
  const secret = emberMesh('#ff5a3a');
  secret.position.set(course.secret.x, course.secret.y, course.secret.z);
  scene.add(secret);

  // --- Butterflies by day, fireflies by night ----------------------------------------------
  const motes = [], moteMat = new THREE.SpriteMaterial({ map: softDot('rgba(220,255,140,1)', 'rgba(140,220,80,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 30; i++) {
    const s = new THREE.Sprite(moteMat);
    s.scale.setScalar(0.3);
    const sp = course.spine[Math.floor(rand() * course.spine.length)], [x, z] = toWorld(sp, (rand() - 0.5) * 14, 0);
    motes.push({ s, x, z, y: sp.y + 1 + rand() * 3, p: rand() * 10 });
    scene.add(s);
  }
  updates.push((t) => { for (const f of motes) f.s.position.set(f.x + Math.sin(t * 0.4 + f.p) * 1.5, f.y + Math.sin(t * 0.9 + f.p) * 0.6, f.z + Math.cos(t * 0.3 + f.p) * 1.5); });

  let freed = false;
  const view = {
    scene,
    coins,
    sun,
    cpOn: false,
    update(t, dt, sim, body) {
      for (const u of updates) u(t, dt);
      for (const { v, arm } of vines) arm.rotation.x = sim.vineOf(v).angle;
      for (const { m, k, seed } of monkeys) {
        const now = sim.monkeyOf(m);
        k.g.position.set(now.x, now.y, now.z);
        if (m.kind === 'prowl') k.g.rotation.y = m.f.yaw + now.spin;
        else k.g.rotation.y = body ? Math.atan2(body.pos.x - now.x, body.pos.z - now.z) : m.f.yaw;
        // Arms and legs: scampering, or (freed) waving and bouncing for joy.
        const run = freed ? Math.sin(t * 6 + seed) : now.face ? Math.sin(t * 14 + seed) : Math.sin(t * 3 + seed) * 0.3;
        k.legs[0].rotation.x = run * 0.7;
        k.legs[1].rotation.x = -run * 0.7;
        k.arms[0].rotation.x = freed ? -2.6 + run * 0.4 : -run * 0.8;
        k.arms[1].rotation.x = freed ? -2.6 - run * 0.4 : now.wind ? -2.8 * now.wind : run * 0.8;
        k.ball.visible = !freed && now.wind > 0;
        k.tail.rotation.z = Math.sin(t * 2 + seed) * 0.4;
        k.head.rotation.z = Math.sin(t * 1.7 + seed) * 0.15;
        k.body.position.y = freed ? Math.abs(Math.sin(t * 5 + seed)) * 0.25 : 0;
        k.wisps.forEach((w, i) => {
          w.visible = !freed;
          const a = t * (0.8 + i * 0.3) + seed + i * 2.1;
          w.position.set(Math.cos(a) * 0.3, 0.5 + ((t * 0.6 + i / 3 + seed) % 1) * 1.2, Math.sin(a) * 0.3);
          w.material.opacity = 0.8;
        });
      }
      const balls = sim.ballsNow();
      ballPool.forEach((ball, i) => {
        const bl = balls[i];
        ball.visible = !!bl;
        ringPool[i].visible = !!bl;
        if (!bl) return;
        ball.position.set(bl.x, bl.y, bl.z);
        ball.rotation.y = t * 3;
        ringPool[i].position.set(bl.tx, bl.ty + 0.04, bl.tz);
        ringPool[i].scale.setScalar(1.4 - bl.k * 0.6);
      });
      for (const p of puffs) {
        p.t += dt;
        p.s.visible = p.t < 0.7;
        if (p.s.visible) { p.s.scale.setScalar(0.6 + p.t * 3); p.s.material.opacity = 0.8 * (1 - p.t / 0.7); }
      }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) { secret.userData.spin(t); secret.position.y = course.secret.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
      cpLight.intensity = this.cpOn ? 16 * (0.9 + Math.sin(t * 9) * 0.05) : 0;
    },
    /** A puff of fog where a ball burst. */
    puff(x, y, z) {
      const p = puffs.reduce((a, q) => (q.t > a.t ? q : a));
      p.t = 0;
      p.s.position.set(x, y + 0.4, z);
    },
    setCleared(c) { this.cleared = c; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: '#8fa88a', density: 0.028, hemi: ['#e2f0d0', '#2f4a2a', 1.3], sun: ['#fff0c8', 1.6], mist: '#7d9a82', exposure: 1.0 }
        : { fog: '#1a2620', density: 0.036, hemi: ['#5a7a6a', '#101a12', 0.7], sun: ['#a8c0e0', 0.5], mist: '#2a3a30', exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.6 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(...(day ? [30, 60, 20] : [20, 40, 10])).normalize();
      mist.material.uniforms.color.value.set(p.mist);
      moteMat.opacity = day ? 0 : 1;
      return p.exposure;
    },
    lightCheckpoint(i) {
      const g = checkpoints[i];
      if (!g) return;
      g.userData.light();
      cpLight.position.set(g.position.x, g.position.y + 1.6, g.position.z);
      this.cpOn = true;
    },
    /** The lantern is lit: and the fog streams out of the monkeys. They are just monkeys again. */
    lightFinish() {
      lit.visible = true;
      dead.visible = false;
      this.free(true);
    },
    free(on) {
      freed = on;
      fur.color.set(on ? '#7a5434' : '#5d5a66');
      face.color.set(on ? '#d9b48a' : '#8f8a98');
      eyes.emissiveIntensity = on ? 0 : 3;
      eyes.color.set(on ? '#2a1a0e' : '#1a0a2a');
      brow.visible = !on;
    },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      for (const g of checkpoints) g?.userData.douse();
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
      this.cpOn = false;
      this.free(false);
    },
  };
  return view;
}

