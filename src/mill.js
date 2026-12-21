// What the Old Mill looks like: draws the climb built by course.js from levels/oldMill.js.
// A tall stone tower by a mill race. Plank walkways wind up inside it past turning gears,
// bucket wheels, sack lifts and millstones, to the miller's dead lantern on the top floor.
//
// The tower's inside walls are single faces that face inwards, so when the camera swings
// outside a wall it sees straight through it. The outside of the tower is only drawn while
// Wren is outside.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, emberMesh, spookyTree } from './build.js';
import { GEAR, BUCKET, MILLSTONE } from './course.js';
import { toWorld, floorBelow } from './physics.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';
import { makeFlicker, FLICKER_SIZE } from './flicker.js';

export const MILL_FOG = '#2a2723';
const WATER = -1.2; // the mill race, and the flooded bottom of the mill
const WALL_TOP = 20.5; // the top floor is open to the sky, above the walls
const DOOR = { w: 3.2, h: 3.6 };

const frameOf = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });
function centreOf(s) {
  const [x, z] = toWorld(frameOf(s), (s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2);
  return { x, y: s.max[1], z };
}
/** Adds a shape to a batch at a spot measured in a turned box's own frame. */
function put(b, s, geo, color, lx, ly, lz, spin = 0) {
  const [x, z] = toWorld(frameOf(s), lx, lz);
  b.add(geo, color, x, ly, z, s.yaw + spin);
}

/** Where the tower's walls are: just outside the walkways inside it. */
export function towerOf(course) {
  const inside = course.spine.filter((p) => p.dist > course.checkpoints[1].dist + 1), pad = course.width / 2 + 1.4;
  const xs = inside.map((p) => p.x), zs = inside.map((p) => p.z);
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad, doorX: course.lever.x - (course.width / 2 - 0.4) };
}

export function buildMill(course) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(MILL_FOG, 0.03);
  scene.background = new THREE.Color(MILL_FOG);
  const rand = seeded(29), b = new Batch(), updates = [];
  const T = towerOf(course), W = course.width;
  const race = { x0: T.x1, x1: T.x1 + 4 }; // the mill race runs along the east wall
  const pond = { x0: -8, x1: race.x1, z0: T.z1, z1: -7.6 };

  const hemi = new THREE.HemisphereLight('#c9b89a', '#2a2420', 0.9);
  scene.add(hemi);
  const sun = sunLight(scene);

  // --- Water, and the grassy banks around the tower ------------------------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#23343a', roughness: 0.15, metalness: 0.4 }));
  water.position.set(T.x0 + 20, WATER, T.z0 + 30);
  scene.add(water);
  const bank = (x0, x1, z0, z1) => b.add(new THREE.BoxGeometry(x1 - x0, 1.4, z1 - z0), '#4a6a3a', (x0 + x1) / 2, -0.95, (z0 + z1) / 2);
  b.as('turf');
  const far = { x0: T.x0 - 30, x1: race.x1 + 30, z0: T.z0 - 30, z1: 30 };
  bank(far.x0, far.x1, pond.z1, far.z1); // in front of the mill, where she starts
  bank(far.x0, pond.x0, T.z1, pond.z1); // beside the pond
  bank(race.x1, far.x1, far.z0, pond.z1); // across the race
  bank(far.x0, T.x0, far.z0, T.z1); // behind the tower
  bank(T.x0, race.x0, far.z0, T.z0);
  for (let i = 0; i < 70; i++) {
    const x = far.x0 + rand() * (far.x1 - far.x0), z = far.z0 + rand() * (far.z1 - far.z0);
    const clear = (x < T.x0 - 3 || x > race.x1 + 3 || z < T.z0 - 3 || z > pond.z1 + 3) && (Math.abs(x) > 6 || z < T.z0 - 3);
    if (clear) spookyTree(b, rand, x, -0.25, z, 1 + rand() * 0.6, ['#3d4a33', '#4a5636', '#36432f']);
  }

  // --- Walkways, stepping boards and the great shaft -----------------------------
  for (const s of course.solids) {
    if (s.motion) continue;
    if (s.look === 'path') walkway(b, rand, s, course);
    else if (s.look === 'stone') board(b, rand, s);
    else if (s.look === 'pillar') shaft(b, s);
  }

  // --- The tower: inside walls, beams, windows ------------------------------------
  const inner = new Batch().as('blocks');
  const H = WALL_TOP - WATER + 0.4, midY = (WALL_TOP + WATER - 0.4) / 2;
  const wall = (len, x, z, ry, color = '#77706a') => inner.add(new THREE.PlaneGeometry(len, H), color, x, midY, z, ry);
  wall(T.x1 - T.x0, (T.x0 + T.x1) / 2, T.z0, 0); // north, facing in (+z)
  wall(T.z1 - T.z0, T.x1, (T.z0 + T.z1) / 2, -Math.PI / 2); // east
  wall(T.z1 - T.z0, T.x0, (T.z0 + T.z1) / 2, Math.PI / 2); // west
  // South, with the door
  const dl = T.doorX - DOOR.w / 2, dr = T.doorX + DOOR.w / 2;
  wall(dl - T.x0, (T.x0 + dl) / 2, T.z1, Math.PI);
  wall(T.x1 - dr, (dr + T.x1) / 2, T.z1, Math.PI);
  inner.add(new THREE.PlaneGeometry(DOOR.w, WALL_TOP - DOOR.h), '#77706a', T.doorX, (WALL_TOP + DOOR.h) / 2, T.z1, Math.PI);
  // Timber beams along the walls, and posts in the corners.
  inner.as('bark');
  const sides = [
    { len: T.x1 - T.x0, x: (T.x0 + T.x1) / 2, z: T.z0 + 0.25, ry: 0 },
    { len: T.x1 - T.x0, x: (T.x0 + T.x1) / 2, z: T.z1 - 0.25, ry: 0 },
    { len: T.z1 - T.z0, x: T.x0 + 0.25, z: (T.z0 + T.z1) / 2, ry: Math.PI / 2 },
    { len: T.z1 - T.z0, x: T.x1 - 0.25, z: (T.z0 + T.z1) / 2, ry: Math.PI / 2 },
  ];
  sides.forEach((w, i) => {
    for (const y of [6.2, 12.6, 18.8]) inner.add(new THREE.BoxGeometry(w.len - 1.2 - i * 0.02, 0.42, 0.36), '#4a3626', w.x, y + i * 0.03, w.z, w.ry);
  });
  for (const [x, z] of [[T.x0, T.z0], [T.x1, T.z0], [T.x0, T.z1], [T.x1, T.z1]]) {
    inner.add(new THREE.BoxGeometry(0.9, H, 0.9), '#3f2e22', x - Math.sign(x - (T.x0 + T.x1) / 2) * 0.35, midY, z - Math.sign(z - (T.z0 + T.z1) / 2) * 0.35);
  }
  // A coping of stone on top of the walls.
  inner.as('stone');
  for (const [len, x, z, ry, k] of [
    [T.x1 - T.x0 + 1.5, (T.x0 + T.x1) / 2, T.z0 - 0.2, 0, 0], [T.x1 - T.x0 + 1.56, (T.x0 + T.x1) / 2, T.z1 + 0.2, 0, 1],
    [T.z1 - T.z0 + 0.3, T.x0 - 0.2, (T.z0 + T.z1) / 2, Math.PI / 2, 2], [T.z1 - T.z0 + 0.36, T.x1 + 0.2, (T.z0 + T.z1) / 2, Math.PI / 2, 3],
  ]) inner.add(new THREE.BoxGeometry(len, 0.5 + k * 0.04, 1.3), '#8a847b', x, WALL_TOP + 0.25 + k * 0.02, z, ry);
  // Windows: glowing panes in timber frames.
  const windows = [];
  for (let i = 0; i < 4; i++) {
    windows.push({ x: T.x0 + 6 + i * 9, z: T.z0, ry: 0, y: 8 + (i % 2) * 6 });
    windows.push({ x: T.x0, z: T.z0 + 6 + i * 9, ry: Math.PI / 2, y: 11 + (i % 2) * 5 });
    windows.push({ x: T.x1, z: T.z0 + 8 + i * 8, ry: -Math.PI / 2, y: 5 + (i % 2) * 7 });
  }
  const paneMat = glow('#ffcf8a', 1.4);
  for (const w of windows) {
    const g = new THREE.Group();
    g.position.set(w.x, w.y, w.z);
    g.rotation.y = w.ry;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2).translate(0, 0, 0.04), paneMat);
    g.add(pane);
    for (const [fw, fh, fx, fy] of [[1.8, 0.2, 0, 1.2], [1.8, 0.2, 0, -1.2], [0.2, 2.6, 0.8, 0], [0.2, 2.6, -0.8, 0], [0.1, 2.2, 0, 0]]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.16).translate(fx, fy, 0.12), mat('#3a2a1e'));
      g.add(f);
    }
    scene.add(g);
  }
  scene.add(inner.mesh({ side: THREE.FrontSide }, 'mill walls'));

  // The outside of the tower: thick stone walls, the door and a few dark windows.
  const out = new Batch().as('blocks');
  const thick = (x0, x1, z0, z1, y0 = WATER - 0.4, y1 = WALL_TOP + 0.3) => out.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), '#6f6a63', (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const t0 = 0.05, t1 = 0.75;
  thick(T.x0 - t1, T.x1 + t1, T.z0 - t1, T.z0 - t0);
  thick(T.x0 - t1, T.x0 - t0, T.z0 - t0, T.z1 + t0);
  thick(T.x1 + t0, T.x1 + t1, T.z0 - t0, T.z1 + t0);
  thick(T.x0 - t1, dl, T.z1 + t0, T.z1 + t1);
  thick(dr, T.x1 + t1, T.z1 + t0, T.z1 + t1);
  thick(dl, dr, T.z1 + t0, T.z1 + t1, DOOR.h, WALL_TOP + 0.3);
  out.as('bark');
  out.add(new THREE.BoxGeometry(DOOR.w + 0.7, 0.45, 1.0), '#4a3626', T.doorX, DOOR.h + 0.2, T.z1 + 0.4);
  for (const side of [-1, 1]) out.add(new THREE.BoxGeometry(0.35, DOOR.h + 0.3, 0.96), '#4a3626', T.doorX + side * (DOOR.w / 2 + 0.2), DOOR.h / 2 - 0.1, T.z1 + 0.4);
  out.add(new THREE.BoxGeometry(0.15, DOOR.h - 0.2, DOOR.w * 0.5), '#5d4129', dr - 0.2, DOOR.h / 2 - 0.1, T.z1 - DOOR.w * 0.25); // the door, swung open
  out.as('plain');
  for (let i = 0; i < 5; i++) {
    for (const y of [7, 13]) {
      const x = T.x0 + 4 + i * 8.5;
      if (Math.abs(x - T.doorX) > 3) out.add(new THREE.BoxGeometry(1.2, 2, 0.2), i % 2 ? '#1a1714' : '#c98a3c', x, y + i * 0.3, T.z1 + t1 + 0.06);
      out.add(new THREE.BoxGeometry(0.2, 2, 1.2), '#1a1714', T.x1 + t1 + 0.06, y + 1 + i * 0.3, T.z0 + 5 + i * 8);
    }
  }
  const outside = out.mesh({}, 'mill outside');
  scene.add(outside);

  // --- The waterwheel on the east wall, turning once the sluice is open -----------
  const big = new THREE.Group();
  const wheelR = 4.6, wheelAt = { x: (race.x0 + race.x1) / 2, y: 3.0, z: T.z1 - 6.5 }; // near the front, so she sees it from the start
  big.position.set(wheelAt.x, wheelAt.y, wheelAt.z);
  const wb = new Batch().as('bark');
  for (const side of [-1, 1]) {
    wb.add(new THREE.TorusGeometry(wheelR, 0.16, 6, 28).rotateY(Math.PI / 2), '#4a3626', side * 0.75, 0, 0);
    wb.add(new THREE.TorusGeometry(wheelR * 0.55, 0.12, 6, 20).rotateY(Math.PI / 2), '#4a3626', side * 0.78, 0, 0);
    for (let i = 0; i < 8; i++) wb.add(new THREE.BoxGeometry(0.14, wheelR, 0.18).translate(0, wheelR / 2, 0).rotateX((i / 8) * Math.PI * 2 + side * 0.01), '#54402c', side * 0.75, 0, 0);
  }
  wb.as('planks');
  for (let i = 0; i < 16; i++) wb.add(new THREE.BoxGeometry(1.7, 0.95, 0.12).translate(0, wheelR - 0.25, 0).rotateX((i / 16) * Math.PI * 2), '#6b4b30');
  wb.as('plain');
  wb.add(new THREE.CylinderGeometry(0.35, 0.35, 3.6, 10).rotateZ(Math.PI / 2).translate(-0.6, 0, 0), '#2b2a30');
  big.add(wb.mesh({}, 'waterwheel'));
  scene.add(big);
  // The sluice gate where the pond spills into the race. It lifts when the lever is pulled.
  const sluiceB = new Batch().as('planks');
  sluiceB.add(new THREE.BoxGeometry(race.x1 - race.x0 - 0.3, 1.6, 0.25), '#5d4129', 0, 0, 0);
  const sluice = sluiceB.mesh();
  sluice.position.set((race.x0 + race.x1) / 2, WATER + 0.3, T.z1 + 1.5);
  scene.add(sluice);
  const frameB = new Batch().as('bark');
  for (const side of [-1, 1]) frameB.add(new THREE.BoxGeometry(0.3, 4.6, 0.4), '#3f2e22', (race.x0 + race.x1) / 2 + side * ((race.x1 - race.x0) / 2 - 0.05), WATER + 1.6, T.z1 + 1.5);
  frameB.add(new THREE.BoxGeometry(race.x1 - race.x0 + 0.4, 0.3, 0.44), '#3f2e22', (race.x0 + race.x1) / 2, WATER + 3.9, T.z1 + 1.5);
  scene.add(frameB.mesh({}, 'sluice'));
  // Foam on the race, rushing along once the water flows.
  const foamMat = new THREE.SpriteMaterial({ map: softDot('rgba(230,240,240,0.7)', 'rgba(200,220,220,0)'), depthWrite: false });
  const foam = [];
  for (let i = 0; i < 30; i++) {
    const s = new THREE.Sprite(foamMat);
    s.scale.set(1.2, 0.5, 1);
    s.visible = false;
    scene.add(s);
    foam.push({ s, x: race.x0 + 0.6 + rand() * (race.x1 - race.x0 - 1.2), k: rand() });
  }

  // --- Things that turn and move ----------------------------------------------
  const gearMesh = gearTemplate();
  const gears = course.gears.map((g) => {
    const m = gearMesh.clone();
    m.position.set(g.x, g.top, g.z);
    scene.add(m);
    return { g, m };
  });

  const stoneMesh = millstoneTemplate();
  const sweeps = course.sweeps.map((sw) => {
    const m = new THREE.Group();
    m.add(stoneMesh.clone());
    for (let i = 0; i < sw.arms; i++) {
      const arm = new THREE.Group(), len = sw.len - MILLSTONE.r + 0.3;
      arm.add(new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, 0.26).translate(MILLSTONE.r - 0.3 + len / 2, MILLSTONE.arm - 0.05, 0), mat('#5d4129')));
      arm.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.32).translate(sw.len - 0.05, MILLSTONE.arm - 0.05, 0), glow('#ff6a3a', 1.2)));
      arm.rotation.y = -(i / sw.arms) * Math.PI * 2;
      m.add(arm);
    }
    m.position.set(sw.x, sw.y, sw.z);
    scene.add(m);
    return { sw, m };
  });

  const bucketMesh = bucketTemplate();
  const wheels = course.wheels.map((w) => {
    const holder = new THREE.Group();
    holder.position.set(w.f.x, 0, w.f.z);
    holder.rotation.y = w.f.yaw;
    scene.add(holder);
    const rim = new THREE.Group();
    rim.position.set(0, w.y + w.R, w.cz);
    const rb = new Batch().as('bark'), side = BUCKET / 2 + 0.35;
    for (const sx of [-1, 1]) {
      rb.add(new THREE.TorusGeometry(w.R, 0.1, 6, 24).rotateY(Math.PI / 2), '#4a3626', sx * side, 0, 0);
      for (let i = 0; i < w.n; i++) {
        const phi = (i / w.n) * Math.PI * 2;
        rb.add(new THREE.BoxGeometry(0.12, w.R, 0.14).translate(0, w.R / 2, 0).rotateX(Math.PI - phi), '#54402c', sx * side, 0, 0);
      }
    }
    rb.as('plain');
    rb.add(new THREE.CylinderGeometry(0.16, 0.16, side * 2 + 0.6, 8).rotateZ(Math.PI / 2), '#2b2a30');
    rim.add(rb.mesh({}, 'bucket wheel'));
    holder.add(rim);
    // Legs holding the axle up out of the water.
    const lb = new Batch().as('bark');
    for (const sx of [-1, 1]) for (const dz of [-1, 1]) {
      const h = w.y + w.R - WATER, lean = 0.12 * dz;
      lb.add(new THREE.BoxGeometry(0.28, h + 0.6, 0.28).rotateX(lean).translate(0, 0, dz * Math.tan(Math.abs(lean)) * h * 0.5), '#3f2e22', sx * (side + 0.3), WATER + h / 2, w.cz);
    }
    holder.add(lb.mesh({}, 'wheel legs'));
    const buckets = w.buckets.map((s) => {
      const m = bucketMesh.clone();
      holder.add(m);
      return { s, m };
    });
    return { w, rim, buckets };
  });

  const lifts = course.solids.filter((s) => s.motion && !s.motion.wheel).map((s) => {
    const m = liftTemplate(s.size), top = Math.max(s.motion.from[1], s.motion.to[1]) + 3.6;
    const holder = new THREE.Group();
    holder.position.set(s.o[0], 0, s.o[1]);
    holder.rotation.y = s.yaw;
    holder.add(m);
    // A beam and pulley overhead, and ropes down to the platform.
    const beam = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 0.36, 0.36), mat('#3f2e22'));
    beam.position.set(0, top, (s.min[2] + s.max[2]) / 2);
    holder.add(beam);
    const ropes = [];
    for (const rx of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 4).translate(0, 0.5, 0), mat('#b09a70'));
      r.position.x = rx * (s.size / 2 - 0.2);
      holder.add(r);
      ropes.push(r);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12).rotateZ(Math.PI / 2), mat('#2b2a30', { metalness: 0.5 }));
      wheel.position.set(rx * (s.size / 2 - 0.2), top - 0.3, beam.position.z);
      holder.add(wheel);
    }
    scene.add(holder);
    return { s, m, ropes, top };
  });

  // The lever by the door.
  const lv = course.lever, lever = new THREE.Group();
  lever.position.set(lv.x, 0, lv.z);
  lever.rotation.y = lv.yaw;
  lever.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7).translate(0, 0.25, 0), mat('#6d695e')));
  lever.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.4).translate(0, 0.8, 0), mat('#2b2a30', { metalness: 0.5 })));
  const handle = new THREE.Group();
  handle.position.y = 1.0;
  handle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6).translate(0, 0.65, 0), mat('#4a3626')));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8).translate(0, 1.35, 0), glow('#ffb347', 2));
  handle.add(knob);
  lever.add(handle);
  scene.add(lever);

  // --- Coins, checkpoints, the finish, the secret ---------------------------------
  const coins = course.coins.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });

  const checkpoints = course.checkpoints.map((cp) => {
    if (cp.start) return null;
    const g = stoneLantern();
    const [x, z] = toWorld(cp, W / 2 - 0.45, 0);
    g.position.set(x, cp.y, z);
    g.rotation.y = cp.yaw;
    scene.add(g);
    return g;
  });
  const cpLight = new THREE.PointLight('#ffad5c', 0, 12, 1.6);
  scene.add(cpLight);

  // Hanging lanterns, so the inside of the mill is never pitch dark.
  for (const [x, y, z] of [[T.x1 - 1, 5, (T.z0 + T.z1) / 2], [T.x0 + 1, 12, (T.z0 + T.z1) / 2 + 4], [(T.x0 + T.x1) / 2, 17, T.z0 + 1]]) {
    const l = new THREE.PointLight('#ffb062', 18, 22, 1.5);
    l.position.set(x, y, z);
    scene.add(l);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.55, 0.4), glow('#ffb347', 2.5));
    lamp.position.copy(l.position);
    scene.add(lamp);
  }

  const fin = course.finish, [lx, lz] = toWorld(fin.f, W / 2 + 0.4, -8);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const g of [dead, lit]) { g.position.set(lx, fin.y, lz); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(lx, fin.y + 6.4, lz);
  scene.add(finishLight);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  const [fx, fz] = toWorld(fin.f, 0, -3);
  line.position.set(fx, fin.y + 0.02, fz);
  line.rotation.y = fin.f.yaw;
  scene.add(line);

  // Flicker, trapped in the miller's dead lantern: dim, and very glad to see her.
  const flicker = makeFlicker();
  flicker.position.set(lx, fin.y + 6.3, lz);
  flicker.scale.setScalar(FLICKER_SIZE);
  scene.add(flicker);

  // The secret ember, on top of the great shaft, under the weathervane.
  const sec = course.secret;
  const secret = emberMesh('#ff5a3a');
  secret.position.set(sec.x, sec.y, sec.z);
  scene.add(secret);
  const vane = new THREE.Group();
  vane.position.set(sec.x + 0.85, sec.y - 1, sec.z);
  vane.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 6).translate(0, 1.8, 0), mat('#2b2a30', { metalness: 0.6 })));
  const arrow = new THREE.Group();
  arrow.position.y = 3.2;
  arrow.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.06), mat('#2b2a30', { metalness: 0.6 })));
  arrow.add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 4).rotateZ(-Math.PI / 2).translate(1.05, 0, 0), mat('#2b2a30', { metalness: 0.6 })));
  arrow.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.03).translate(-0.8, 0.05, 0), mat('#2b2a30', { metalness: 0.6 })));
  vane.add(arrow);
  scene.add(vane);

  // Dust drifting in the light.
  const dustN = 400, dust = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) dust.set([(rand() - 0.5) * (T.x1 - T.x0), rand() * WALL_TOP, (rand() - 0.5) * (T.z1 - T.z0)], i * 3);
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dust, 3)), new THREE.PointsMaterial({ size: 0.09, color: '#ffe8b8', transparent: true, opacity: 0.6, depthWrite: false }));
  motes.position.set((T.x0 + T.x1) / 2, 0, (T.z0 + T.z1) / 2);
  scene.add(motes);
  updates.push((t) => { motes.position.y = Math.sin(t * 0.2) * 0.4; motes.rotation.y = t * 0.01; });

  scene.add(b.mesh({}, 'mill'));

  let wheelTurn = 0;
  return {
    scene,
    coins,
    sun,
    flicker,
    tower: T,
    /** Draw the moving things where the simulation says they are. */
    update(t, dt, sim, body) {
      for (const u of updates) u(t, dt);
      const on = sim.powered;
      outside.visible = !body || body.pos.z > T.z1 - 0.5;
      for (const { g, m } of gears) m.rotation.y = -g.angle;
      for (const { sw, m } of sweeps) m.rotation.y = -sw.stone.angle;
      for (const { w, rim, buckets } of wheels) {
        rim.rotation.x = -(sim.t / w.period) * Math.PI * 2;
        for (const { s, m } of buckets) m.position.set((s.min[0] + s.max[0]) / 2, s.max[1], (s.min[2] + s.max[2]) / 2);
      }
      for (const { s, m, ropes, top } of lifts) {
        const y = s.max[1], z = (s.min[2] + s.max[2]) / 2;
        m.position.set(0, y, z);
        for (const r of ropes) { r.position.y = y; r.position.z = z; r.scale.y = Math.max(0.1, top - 0.3 - y); }
      }
      // The waterwheel, the sluice and the race, once the lever is pulled.
      wheelTurn += on ? dt * 0.6 : 0;
      big.rotation.x = wheelTurn;
      sluice.position.y += ((on ? WATER + 2.6 : WATER + 0.3) - sluice.position.y) * (1 - Math.exp(-dt * 2));
      for (const f of foam) {
        f.s.visible = on;
        if (!on) continue;
        const k = (f.k + t * 0.25) % 1;
        f.s.position.set(f.x, WATER + 0.05, T.z1 - 1.5 - k * (T.z1 - T.z0 - 2));
        f.s.material.opacity = Math.sin(k * Math.PI);
      }
      handle.rotation.x += ((on ? 0.8 : -0.8) - handle.rotation.x) * (1 - Math.exp(-dt * 8));
      knob.material.emissiveIntensity = on ? 0.4 : 1.6 + Math.sin(t * 5) * 0.8;
      course.coins.forEach((c, i) => {
        const m = coins[i];
        if (!m.visible) return;
        if (c.ride) m.position.set(c.x, c.y, c.z);
        m.rotation.y = t * 2.4 + i;
      });
      if (secret.visible) { secret.userData.spin(t); secret.position.y = sec.y + Math.sin(t * 1.5) * 0.15; }
      arrow.rotation.y = Math.sin(t * 0.3) * 1.2 + Math.sin(t * 1.1) * 0.2;
      if (flicker.visible) {
        flicker.userData.update(t, dt);
        flicker.userData.light.intensity *= this.freed ? 1 : 0.35;
      }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
      cpLight.intensity = this.cpOn ? 16 * (0.9 + Math.sin(t * 9) * 0.05) : 0;
    },
    cpOn: false,
    setCleared(c) { this.cleared = c; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day
        ? { fog: '#a8a294', density: 0.018, hemi: ['#efe4cf', '#4a4236', 1.5], sun: ['#fff1d6', 2.0], water: '#3c5560', exposure: 1.0 }
        : { fog: MILL_FOG, density: 0.03, hemi: ['#6a6a88', '#1c1814', 0.8], sun: ['#9fb2e2', 0.5], water: '#1c2a30', exposure: 1.15 };
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.6 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(...(day ? [30, 60, 20] : [20, 40, 10])).normalize();
      water.material.color.set(p.water);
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
    /** Flicker has flown out of the lantern (main.js has him follow Wren from here). */
    freeFlicker() { flicker.visible = false; },
    hideSecret() { secret.visible = false; },
    reset(freed = false) {
      for (const m of coins) m.visible = true;
      for (const g of checkpoints) g?.userData.douse();
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
      flicker.visible = !freed;
      this.freed = false;
      this.cpOn = false;
      wheelTurn = 0;
    },
  };
}

/** A plank walkway: a deck of boards on two beams, with posts down to the water. */
function walkway(b, rand, s, course) {
  const w = s.max[0] - s.min[0], d = s.max[2] - s.min[2], cx = (s.min[0] + s.max[0]) / 2, cz = (s.min[2] + s.max[2]) / 2, y = s.max[1];
  b.as('planks');
  put(b, s, new THREE.BoxGeometry(w, 0.2, d), '#8a6a45', cx, y - 0.1, cz);
  if (d < 2) return b.as('plain'); // (the short slices of a bend are just deck: edges there would criss-cross)
  b.as('bark');
  for (const side of [-1, 1]) {
    put(b, s, new THREE.BoxGeometry(0.16, 0.3, d), '#4a3626', cx + side * (w / 2 + 0.05), y - 0.11, cz); // a lip along each edge
    put(b, s, new THREE.BoxGeometry(0.24, 0.36, d - 0.02), '#3f2e22', cx + side * (w / 2 - 0.4), y - 0.38, cz);
  }
  // Low down, posts into the water where nothing is underneath. (Higher up they would be a forest of sticks.)
  if (y > 6) return b.as('plain');
  for (let z = s.min[2] + 0.4; z < s.max[2]; z += 4.5 + rand()) {
    for (const side of [-1, 1]) {
      const lx = cx + side * (w / 2 + 0.05), [x, wz] = toWorld(frameOf(s), lx, z);
      if (floorBelow(course, x, wz, y - 0.7, 0.3).on || y - 0.4 - WATER < 0.3) continue;
      const h = y - 0.4 - WATER + 0.5;
      put(b, s, new THREE.BoxGeometry(0.26, h, 0.26), '#3f2e22', lx, y - 0.4 - h / 2, z, 0.02 * side);
    }
  }
  b.as('plain');
}

/** A stepping board: a square of planks bound with iron, on a post in the water. */
function board(b, rand, s) {
  const w = s.max[0] - s.min[0], cx = (s.min[0] + s.max[0]) / 2, cz = (s.min[2] + s.max[2]) / 2, y = s.max[1];
  b.as('planks');
  put(b, s, new THREE.BoxGeometry(w, 0.22, w), '#7a5a3a', cx, y - 0.11, cz, (rand() - 0.5) * 0.06);
  b.as('plain');
  for (const side of [-1, 1]) put(b, s, new THREE.BoxGeometry(w + 0.06, 0.1, 0.14), '#2b2a30', cx, y - 0.2, cz + side * (w / 2 - 0.3));
  b.as('bark');
  put(b, s, new THREE.CylinderGeometry(0.3, 0.36, y - WATER + 1.2, 7), '#3f2e22', cx, (y + WATER - 1.4) / 2, cz);
  b.as('plain');
}

/** The mill's great upright shaft, bound with iron, its top the highest place in the mill. */
function shaft(b, s) {
  const h = s.top - 0.1 - WATER;
  b.as('bark').add(new THREE.CylinderGeometry(s.r * 0.92, s.r * 0.92, h, 12), '#5a4230', s.x, WATER + h / 2, s.z);
  b.add(new THREE.CylinderGeometry(s.r, s.r, 0.3, 12), '#4a3626', s.x, s.top - 0.15, s.z, 0.1);
  b.as('plain');
  for (let y = WATER + 2; y < s.top - 1; y += 3.1) b.add(new THREE.CylinderGeometry(s.r * 0.96, s.r * 0.96, 0.2, 12), '#2b2a30', s.x, y, s.z);
}

/** A flat gear, its top at y = 0: a wooden wheel with iron teeth and spokes, so the turn is easy to see. */
function gearTemplate() {
  const g = new Batch().as('planks');
  g.add(new THREE.CylinderGeometry(GEAR - 0.25, GEAR - 0.25, 0.45, 20).translate(0, -0.225, 0), '#8b6a44');
  g.as('plain');
  for (let i = 0; i < 12; i++) g.add(new THREE.BoxGeometry(0.4, 0.38, 0.34).translate(GEAR - 0.2, -0.24, 0).rotateY((i / 12) * Math.PI * 2), '#4a4850');
  for (let i = 0; i < 3; i++) g.add(new THREE.BoxGeometry(GEAR * 1.6, 0.08, 0.16).rotateY((i / 3) * Math.PI), '#3a2a1e', 0, 0, 0);
  g.add(new THREE.CylinderGeometry(0.3, 0.34, 0.14, 10).translate(0, 0.05, 0), '#2b2a30');
  g.add(new THREE.CylinderGeometry(0.12, 0.12, 3, 6).translate(0, -1.9, 0), '#2b2a30');
  const m = g.mesh({ metalness: 0.15 }, 'gear');
  return m;
}

/** A millstone, standing MILLSTONE.top above the path. */
function millstoneTemplate() {
  const g = new Batch().as('stone');
  g.add(new THREE.CylinderGeometry(MILLSTONE.r, MILLSTONE.r * 1.02, 0.5, 18).translate(0, MILLSTONE.top - 0.25, 0), '#8e8a82');
  g.as('plain');
  for (let i = 0; i < 4; i++) g.add(new THREE.BoxGeometry(MILLSTONE.r * 1.7, 0.06, 0.1).rotateY((i / 4) * Math.PI), '#5a5750', 0, MILLSTONE.top, 0);
  g.add(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), '#2b2a30', 0, MILLSTONE.top + 0.05, 0);
  return g.mesh({}, 'millstone');
}

/** A bucket on a wheel: a tray of planks, its top at y = 0. */
function bucketTemplate() {
  const g = new Batch().as('planks');
  g.add(new THREE.BoxGeometry(BUCKET, 0.16, BUCKET).translate(0, -0.08, 0), '#7a5a3a');
  g.as('bark');
  g.add(new THREE.BoxGeometry(BUCKET - 0.2, 0.3, BUCKET - 0.2).translate(0, -0.3, 0), '#4a3626');
  g.as('plain');
  for (const side of [-1, 1]) g.add(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 6).rotateZ(Math.PI / 2).translate(side * (BUCKET / 2 + 0.17), -0.1, 0), '#2b2a30');
  return g.mesh({}, 'bucket');
}

/** A sack lift: a platform with a sack of flour on one corner. */
function liftTemplate(size) {
  const g = new Batch().as('planks');
  g.add(new THREE.BoxGeometry(size, 0.2, size).translate(0, -0.1, 0), '#7a5a3a');
  g.as('bark');
  g.add(new THREE.BoxGeometry(size - 0.3, 0.26, size - 0.3).translate(0, -0.33, 0), '#3f2e22');
  g.as('plain');
  g.add(new THREE.SphereGeometry(0.32, 8, 6).scale(1, 1.2, 0.85).translate(size / 2 - 0.4, 0.3, size / 2 - 0.4), '#d8ccb0');
  g.add(new THREE.SphereGeometry(0.28, 8, 6).scale(1, 1.1, 0.9).translate(size / 2 - 0.45, 0.25, -size / 2 + 0.45), '#cfc2a4');
  return g.mesh({}, 'lift');
}
