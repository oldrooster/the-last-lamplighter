// What the Whispering Wood looks like: draws a course built by course.js.
// A raised earthen trail through giant dark trees, over a misty drop.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, emberMesh, spookyTree } from './build.js';
import { LOG_RADIUS, SWING, clearOfPath } from './course.js';
import { toWorld } from './physics.js';
import { greatLantern, sunLight } from './meadow.js';
import { setSurface, textured } from './surfaces.js';

export const WOOD_FOG = '#151b28';

const frameOf = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });
/** The middle of a (possibly turned) box, in the world. */
function centreOf(s) {
  const [x, z] = toWorld(frameOf(s), (s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2);
  return { x, y: s.max[1], z };
}

export function buildWood(course) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(WOOD_FOG, 0.04);
  scene.background = new THREE.Color(WOOD_FOG);
  const rand = seeded(11), b = new Batch(), updates = [];

  const hemi = new THREE.HemisphereLight('#5a6c98', '#151a18', 0.7);
  scene.add(hemi);
  const moon = sunLight(scene);
  moon.userData.from.set(20, 40, 10).normalize();

  // --- The path, stones and pillars ----------------------------------------
  for (const s of course.solids) {
    if (s.motion || s.crumble) continue;
    if (s.look === 'path') trail(b, rand, s);
    else if (s.look === 'stone') stone(b, rand, s);
    else if (s.look === 'pillar') pillar(b, rand, s);
    else if (s.look === 'ledge') ledge(b, rand, s);
  }

  // --- Trees on rock columns either side -----------------------------------
  for (const t of course.trees) {
    const h = 10 + rand() * 4;
    b.as('stone').add(new THREE.CylinderGeometry(1.4, 0.6, h, 7).translate(0, -h / 2 + 0.3, 0), ['#55585c', '#4c5054'][t.seed % 2], t.x, t.y, t.z, rand() * 6);
    b.as('moss').add(new THREE.CylinderGeometry(1.45, 1.42, 0.3, 7).translate(0, 0.2, 0), '#4b6540', t.x, t.y, t.z, rand() * 6);
    spookyTree(b, rand, t.x, t.y, t.z, 1.1 + rand() * 0.5);
  }
  // A far wall of trees in the fog, so the wood feels endless.
  let next = -10;
  for (const sp of [{ ...course.spine[0], dist: -12 }, ...course.spine]) {
    if (sp.dist < next) continue;
    next = sp.dist + 5;
    for (const side of [-1, 1]) {
      const [x, z] = toWorld(sp, side * (16 + rand() * 12), rand() * 3);
      if (clearOfPath(course, x, z, 13)) spookyTree(b, rand, x, sp.y - 4 + rand() * 3, z, 1.6 + rand() * 0.8, ['#23302b', '#283629', '#1f2b27']);
    }
  }
  scene.add(b.mesh());

  // --- Mist far below --------------------------------------------------------
  const xs = course.spine.map((p) => p.x), zs = course.spine.map((p) => p.z);
  const box = { x0: Math.min(...xs) - 60, x1: Math.max(...xs) + 60, z0: Math.min(...zs) - 60, z1: Math.max(...zs) + 60 };
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(box.x1 - box.x0, box.z1 - box.z0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { time: { value: 0 }, color: { value: new THREE.Color('#29303e') } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; uniform vec3 color; varying vec2 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 p = vP * 0.08 + vec2(time * 0.02, time * 0.01);
        float n = noise(p) * 0.6 + noise(p * 2.3 - time * 0.03) * 0.4;
        gl_FragColor = vec4(color * (0.6 + n * 0.9), 0.9);
      }`,
  }));
  mist.position.set((box.x0 + box.x1) / 2, course.killY + 3, (box.z0 + box.z1) / 2);
  scene.add(mist);
  updates.push((t) => { mist.material.uniforms.time.value = t; });

  // --- Things that move ------------------------------------------------------
  const movers = course.solids.filter((s) => s.motion).map((s) => {
    const m = new THREE.Group();
    const raft = new Batch();
    raft.as('planks');
    for (let i = 0; i < 5; i++) raft.add(new THREE.BoxGeometry(0.46, 0.22, s.size).translate(-s.size / 2 + 0.24 + i * 0.48, -0.11, 0), ['#6b4b30', '#5d4129'][i % 2]);
    raft.add(new THREE.BoxGeometry(s.size - 0.08, 0.12, 0.2).translate(0, -0.27, s.size / 2 - 0.3), '#3f2b1c');
    raft.add(new THREE.BoxGeometry(s.size - 0.08, 0.12, 0.2).translate(0, -0.27, -s.size / 2 + 0.3), '#3f2b1c');
    m.add(raft.mesh());
    // Little lights on the corners show it is something to ride.
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), glow('#9ff0ff', 3));
      l.position.set(x * (s.size / 2 - 0.15), 0.05, z * (s.size / 2 - 0.15));
      m.add(l);
    }
    m.rotation.y = s.yaw;
    scene.add(m);
    return { s, m };
  });
  const fallers = course.solids.filter((s) => s.crumble).map((s) => {
    const fb = new Batch(), w = s.max[0] - s.min[0], d = s.max[2] - s.min[2];
    fb.as('stone').add(new THREE.BoxGeometry(w, 0.6, d).translate(0, -0.3, 0), '#8b8678');
    fb.add(new THREE.ConeGeometry(w * 0.45, 1.4, 6).rotateX(Math.PI).translate(0, -1.2, 0), '#6d695e');
    // Cracks
    fb.as('plain');
    for (let i = 0; i < 3; i++) fb.add(new THREE.BoxGeometry(w * (0.3 + rand() * 0.5), 0.02, 0.05).translate((rand() - 0.5) * w * 0.4, 0.005, (rand() - 0.5) * d * 0.6), '#3a3630', 0, 0, 0, rand() * 3);
    const m = fb.mesh();
    scene.add(m);
    m.rotation.y = s.yaw;
    const c = centreOf(s);
    return { s, m, x: c.x, z: c.z };
  });

  // Rolling logs: a pool for each stretch of path.
  const logGeo = setSurface(new THREE.CylinderGeometry(LOG_RADIUS, LOG_RADIUS, 1, 10).rotateZ(Math.PI / 2), 'bark');
  const barkMat = textured(new THREE.MeshStandardMaterial({ color: '#7a5638', roughness: 0.95 }));
  const endGeo = new THREE.CircleGeometry(LOG_RADIUS * 0.98, 10);
  const logs = course.logs.map((log) => {
    const pool = [], holder = new THREE.Group();
    holder.position.set(log.f.x, 0, log.f.z);
    holder.rotation.y = log.f.yaw;
    scene.add(holder);
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(logGeo, barkMat);
      body.castShadow = true;
      body.scale.x = log.width;
      g.add(body);
      for (const side of [-1, 1]) {
        const end = new THREE.Mesh(endGeo, mat('#d8ae78', { emissive: '#5a3a1a', emissiveIntensity: 0.4 }));
        end.position.x = (side * log.width) / 2 + side * 0.01;
        end.rotation.y = side * Math.PI / 2;
        g.add(end);
      }
      // Knots, so the roll is easy to see.
      for (let k = 0; k < 3; k++) {
        const knot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 0.12), mat('#2f2118'));
        knot.position.set((k - 1) * log.width * 0.3, LOG_RADIUS, 0);
        knot.rotation.x = 0;
        const holder = new THREE.Group();
        holder.rotation.x = k * 2.1;
        holder.add(knot);
        g.add(holder);
      }
      g.visible = false;
      holder.add(g);
      pool.push(g);
    }
    return { log, pool };
  });

  // Swinging lanterns, hanging from beams across the path.
  const swings = course.swings.map((sw) => {
    const [px, pz] = toWorld(sw.f, 0, sw.lz), span = course.width / 2 + 0.6;
    const bb = new Batch().as('bark');
    bb.add(new THREE.CylinderGeometry(0.2, 0.2, span * 2 + 0.6, 7).rotateZ(Math.PI / 2), '#3a2b20', 0, 0.1, 0);
    for (const side of [-1, 1]) bb.add(new THREE.CylinderGeometry(0.18, 0.24, SWING.length + 1.3, 7).translate(side * span, -(SWING.length + 1.3) / 2, 0), '#3a2b20', 0, 0.1, 0);
    const beam = bb.mesh();
    beam.position.set(px, sw.y, pz);
    beam.rotation.y = sw.f.yaw;
    scene.add(beam);
    const pivot = new THREE.Group();
    pivot.position.set(px, sw.y, pz);
    pivot.rotation.y = sw.f.yaw;
    scene.add(pivot);
    const arm = new THREE.Group();
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, SWING.length, 4).translate(0, -SWING.length / 2, 0), mat('#555', { metalness: 0.6 }));
    arm.add(chain);
    const cage = new THREE.Group();
    cage.position.y = -SWING.length;
    const iron = mat('#2b2a30', { metalness: 0.5, roughness: 0.5 });
    cage.add(new THREE.Mesh(new THREE.IcosahedronGeometry(SWING.weight * 0.6, 0), glow('#8cff9e', 2.5)));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, SWING.weight * 2, 4), iron);
      bar.position.set(Math.cos(a) * SWING.weight * 0.85, 0, Math.sin(a) * SWING.weight * 0.85);
      cage.add(bar);
      // Spikes, so it is clearly something to avoid.
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.4, 5).rotateZ(-Math.PI / 2).translate(0.2, 0, 0), iron);
      spike.position.set(Math.cos(a) * SWING.weight * 0.9, 0, Math.sin(a) * SWING.weight * 0.9);
      spike.rotation.y = -a;
      cage.add(spike);
    }
    cage.add(new THREE.Mesh(new THREE.ConeGeometry(SWING.weight, 0.35, 6).translate(0, SWING.weight + 0.15, 0), iron));
    cage.add(new THREE.Mesh(new THREE.ConeGeometry(SWING.weight, 0.3, 6).rotateX(Math.PI).translate(0, -SWING.weight - 0.12, 0), iron));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(150,255,170,0.7)', 'rgba(80,200,120,0)'), depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(1.6);
    cage.add(halo);
    arm.add(cage);
    pivot.add(arm);
    return { sw, arm };
  });

  // --- Coins, checkpoints, the finish, the secret ---------------------------
  const coins = course.coins.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });

  const checkpoints = course.checkpoints.map((cp, i) => {
    if (cp.start) return null;
    const g = stoneLantern();
    const [x, z] = toWorld(cp, course.width / 2 - 0.5, 0);
    g.position.set(x, cp.y, z);
    g.rotation.y = cp.yaw;
    scene.add(g);
    return g;
  });
  const cpLight = new THREE.PointLight('#ffad5c', 0, 12, 1.6);
  scene.add(cpLight);

  const dead = greatLantern(false), lit = greatLantern(true);
  const fin = course.finish, [lx, lz] = toWorld(fin.f, course.width / 2 + 0.4, -8);
  for (const g of [dead, lit]) { g.position.set(lx, fin.y, lz); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(lx, fin.y + 6.4, lz);
  scene.add(finishLight);
  // A glowing line on the ground marks the end.
  const line = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  const [fx, fz] = toWorld(fin.f, 0, -3);
  line.position.set(fx, fin.y + 0.02, fz);
  line.rotation.y = fin.f.yaw;
  scene.add(line);

  const secret = emberMesh('#ff5a3a');
  secret.position.set(course.secret.x, course.secret.y, course.secret.z);
  scene.add(secret);

  // Glowing mushrooms along the path edges, and wisps drifting in the dark.
  const capGeo = new THREE.SphereGeometry(0.15, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const paths = course.solids.filter((s) => s.look === 'path');
  const caps = new THREE.InstancedMesh(capGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 160);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < caps.count; i++) {
    const s = paths[Math.floor(rand() * paths.length)], side = rand() < 0.5 ? -1 : 1;
    const lx = side * (s.max[0] - 0.25 - rand() * 0.3), lz = s.min[2] + rand() * (s.max[2] - s.min[2]), sc = 0.6 + rand() * 1.1;
    const [x, z] = toWorld(frameOf(s), lx, lz);
    m4.compose(new THREE.Vector3(x, s.max[1] + 0.12 * sc, z), new THREE.Quaternion(), new THREE.Vector3(sc, sc, sc));
    caps.setMatrixAt(i, m4);
    caps.setColorAt(i, col.set(['#4fe0c8', '#8cc8ff', '#b48cff'][i % 3]));
  }
  scene.add(caps);

  const wispMat = new THREE.SpriteMaterial({ map: softDot('rgba(170,255,235,1)', 'rgba(80,200,190,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  const wisps = [];
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(wispMat);
    s.scale.setScalar(0.4 + rand() * 0.3);
    scene.add(s);
    const sp = course.spine[Math.floor(rand() * course.spine.length)], [x, z] = toWorld(sp, (rand() < 0.5 ? -1 : 1) * (4 + rand() * 7), 0);
    wisps.push({ s, x, z, y: sp.y, p: rand() * 10 });
  }
  updates.push((t) => {
    for (const w of wisps) w.s.position.set(w.x + Math.sin(t * 0.5 + w.p) * 1.5, w.y + 1.5 + Math.sin(t * 0.8 + w.p) * 1.2, w.z + Math.cos(t * 0.3 + w.p) * 2);
  });

  return {
    scene,
    coins,
    sun: moon,
    /** Draw the moving things where the simulation says they are. */
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      for (const { s, m } of movers) { const c = centreOf(s); m.position.set(c.x, c.y, c.z); }
      for (const f of fallers) {
        const c = f.s.crumble, shake = c.state === 'shake' ? 0.05 : 0;
        f.m.visible = !f.s.off;
        f.m.position.set(f.x + (Math.random() - 0.5) * shake, f.s.max[1], f.z + (Math.random() - 0.5) * shake);
      }
      for (const { log, pool } of logs) {
        const now = sim.logsOf(log);
        pool.forEach((g, i) => {
          const l = now[i];
          g.visible = !!l;
          if (l) { g.position.set(0, l.y, l.z); g.rotation.x = l.spin; } // in the path's own frame (the holder)
        });
      }
      for (const { sw, arm } of swings) arm.rotation.z = sim.swingOf(sw).angle;
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) { secret.userData.spin(t); secret.position.y = course.secret.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
      cpLight.intensity = this.cpOn ? 16 * (0.9 + Math.sin(t * 9) * 0.05) : 0;
    },
    cpOn: false,
    /** After the first win the fog in the wood thins, so it's easier to see. */
    setCleared(c) { this.cleared = c; if (this.day !== undefined) this.setTime(this.day); },
    /** Day or night: changes the light and the fog. */
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: '#a3aeb8', density: 0.03, hemi: ['#dfe8ef', '#4a5640', 1.4], sun: ['#fff1d6', 2.0], mist: '#8d99a4', exposure: 1.0 }
        : { fog: WOOD_FOG, density: 0.04, hemi: ['#5a6c98', '#151a18', 0.7], sun: ['#9fb2e2', 0.5], mist: '#29303e', exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.5 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      moon.color.set(p.sun[0]);
      moon.intensity = p.sun[1];
      moon.userData.from.set(...(day ? [30, 60, 20] : [20, 40, 10])).normalize();
      mist.material.uniforms.color.value.set(p.mist);
      return p.exposure;
    },
    lightCheckpoint(i) {
      const g = checkpoints[i];
      if (!g) return;
      g.userData.light();
      cpLight.position.set(g.position.x, g.position.y + 1.6, g.position.z);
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
    },
  };
}

/** Adds a shape to a batch at a spot measured in a turned box's own frame. */
function put(b, s, geo, color, lx, ly, lz, spin = 0) {
  const [x, z] = toWorld(frameOf(s), lx, lz);
  b.add(geo, color, x, ly, z, s.yaw + spin);
}

function trail(b, rand, s) {
  const w = s.max[0] - s.min[0], d = s.max[2] - s.min[2], cx = (s.min[0] + s.max[0]) / 2, cz = (s.min[2] + s.max[2]) / 2, y = s.max[1];
  b.as('earth');
  put(b, s, new THREE.BoxGeometry(w, 0.5, d).translate(0, -0.25, 0), '#6a523a', cx, y, cz);
  put(b, s, new THREE.BoxGeometry(w - 0.3, 0.06, d - 0.1), '#7d6746', cx, y, cz);
  // Earth and rock underneath, tapering down into the mist.
  b.as('stone');
  put(b, s, new THREE.CylinderGeometry(1, 0.35, 8, 6).scale(w / 2, 1, d / 2).translate(0, -4.5, 0), '#55514a', cx, y, cz);
  // Mossy edges, stones and ferns.
  for (const side of [-1, 1]) {
    b.as('moss');
    put(b, s, new THREE.BoxGeometry(0.38, 0.16, d + 0.04), '#4b6a3e', cx + side * (w / 2 - 0.17), y + 0.075, cz); // sticks out past the path's sides and ends, so no faces line up
    b.as('stone');
    for (let z = -d / 2 + 0.6; z < d / 2; z += 1.4 + rand() * 1.5) {
      put(b, s, new THREE.DodecahedronGeometry(0.18 + rand() * 0.18, 0), ['#7e7e7b', '#6d706d'][Math.floor(rand() * 2)], cx + side * (w / 2 - 0.15), y + 0.05, cz + z, rand() * 6);
    }
    b.as('leaves');
    for (let z = -d / 2 + 0.8; z < d / 2 - 0.4; z += 1.8 + rand() * 2.2) {
      const fx = cx + side * (w / 2 + 0.05), sc = 0.7 + rand() * 0.6, hue = ['#4f7a3c', '#5b8442', '#46703a'][Math.floor(rand() * 3)];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + rand();
        put(b, s, new THREE.ConeGeometry(0.11 * sc, 0.8 * sc, 3).translate(0, 0.4 * sc, 0).rotateX(0.9).rotateY(a), hue, fx, y - 0.05, cz + z);
      }
    }
  }
  // Roots across the path here and there (flat, just for looks).
  b.as('bark');
  for (let z = -d / 2 + 2; z < d / 2 - 1; z += 4 + rand() * 4) {
    put(b, s, new THREE.CylinderGeometry(0.07, 0.1, w * 0.8, 5).rotateZ(Math.PI / 2), '#4a3626', cx, y + 0.03, cz + z, (rand() - 0.5) * 0.5);
  }
  b.as('plain');
}

function stone(b, rand, s) {
  const w = s.max[0] - s.min[0], cx = (s.min[0] + s.max[0]) / 2, cz = (s.min[2] + s.max[2]) / 2, y = s.max[1];
  b.as('stone');
  put(b, s, new THREE.CylinderGeometry(w * 0.62, w * 0.5, 0.5, 7).translate(0, -0.25, 0), '#8a867d', cx, y, cz, rand() * 6);
  put(b, s, new THREE.CylinderGeometry(w * 0.5, 0.2, 7, 6).translate(0, -4, 0), '#5a5750', cx, y, cz, rand() * 6);
  b.as('moss');
  put(b, s, new THREE.CylinderGeometry(w * 0.45, w * 0.55, 0.06, 7), '#55753f', cx, y + 0.01, cz, rand() * 6);
  b.as('plain');
}

function pillar(b, rand, s) {
  b.as('stone').add(new THREE.CylinderGeometry(s.r, s.r * 1.4, s.top - s.bottom, 8).translate(0, (s.top - s.bottom) / 2, 0), '#5f5c56', s.x, s.bottom, s.z, rand() * 6);
  b.as('moss').add(new THREE.CylinderGeometry(s.r * 0.95, s.r, 0.15, 8), '#55753f', s.x, s.top, s.z);
  // A small dead tree on top.
  b.as('bark').add(new THREE.CylinderGeometry(0.04, 0.12, 1.6, 5).translate(0, 0.8, 0).rotateZ(0.3), '#2c241f', s.x + 0.5, s.top, s.z - 0.3);
  b.as('plain');
}

/** A mossy slab of rock up on a thin stack of stone, rising out of the mist: the secret's ledges. */
function ledge(b, rand, s) {
  const w = s.max[0] - s.min[0], d = s.max[2] - s.min[2], cx = (s.min[0] + s.max[0]) / 2, cz = (s.min[2] + s.max[2]) / 2;
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), x = s.o[0] + cx * cy + cz * sy, z = s.o[1] - cx * sy + cz * cy;
  b.as('stone').add(new THREE.BoxGeometry(w, s.max[1] - s.min[1], d), '#64615a', x, (s.min[1] + s.max[1]) / 2, z, s.yaw);
  b.as('moss').add(new THREE.BoxGeometry(w * 0.96, 0.08, d * 0.96), '#55753f', x, s.max[1] + 0.03, z, s.yaw);
  const h = s.min[1] + 14;
  b.as('stone').add(new THREE.CylinderGeometry(0.45, 0.8, h, 7).translate(0, -h / 2, 0), '#55585c', x, s.min[1] + 0.02, z, rand() * 6);
  b.as('plain');
}

/** A squat stone lantern beside the path. Lit when Wren passes: she relights it. */
export function stoneLantern() {
  const g = new THREE.Group(), stoneM = mat('#7a7870');
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.3, 6).translate(0, 0.15, 0), stoneM));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.8, 6).translate(0, 0.7, 0), stoneM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55).translate(0, 1.35, 0), stoneM));
  g.add(new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.4, 4).rotateY(Math.PI / 4).translate(0, 1.8, 0), mat('#5d5b55')));
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.58), new THREE.MeshStandardMaterial({ color: '#1c1814', emissive: '#ff9a3a', emissiveIntensity: 0 }));
  fire.position.y = 1.35;
  g.add(fire);
  g.userData.light = () => { fire.material.emissiveIntensity = 3.5; };
  g.userData.douse = () => { fire.material.emissiveIntensity = 0; };
  return g;
}
