// What the Misty Ascent looks like: draws a course built by course.js, seen from the side, up the
// grey cliff beside the Misty Falls' great waterfall. Ledges of rock (wet ones dark and shining,
// mossy ones soft and green), threads of water down the cliff where the spray comes off, rocks
// tumbling down the ledges, and mist far below.
import * as THREE from 'three';
import { Batch, seeded, glow, softDot, flameCoin, emberMesh, firTree } from './build.js';
import { toWorld } from './physics.js';
import { LOG_RADIUS, lavaY, DROP } from './course.js';
import { greatLantern, sunLight } from './meadow.js';
import { stoneLantern } from './wood.js';
import { waterSheet } from './landView.js';
import { snowFir } from './highland.js';

const frameOf = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });
const FALLS = { rock: ['#7c8584', '#727a79', '#858d8a', '#6a7271'], wet: ['#4f5a5c', '#465153', '#55606a'], moss: '#5f7f4a', grass: ['#6c8a4a', '#7a9654', '#5c7a40'], cliffMoss: '#577a45', cliffLeaves: '#4e6e3e',
  crumble: ['#6f9a4e', '#7aa858', '#6a984a'], sheen: '#9fb8c0', pool: '#4f7c86', river: '#5d8d96',
  day: { fog: '#b2c5c7', density: 0.016, hemi: ['#e6f2f2', '#3c4c48', 1.35], sun: ['#fff1d6', 1.5], exposure: 1.0 },
  night: { fog: '#22303a', density: 0.03, hemi: ['#6f86a6', '#141c20', 0.8], sun: ['#a9bde0', 0.5], exposure: 1.15 } };
// (the Frozen Falls: the same climb, all of it ice: blue shelves, snow on top, the great fall frozen where it fell)
const ICE = { rock: ['#9fc0d4', '#93b6cc', '#aacadc', '#8aaec4'], wet: ['#c4e0ee', '#b8d8ea', '#cce6f2'], moss: '#f2f6f8', grass: ['#f4f8fa', '#e8f0f4', '#ffffff'], cliffMoss: '#f4f8fa', cliffLeaves: '#dceaf2',
  crumble: ['#d4e8f2', '#e4f0f6', '#c8e0ee'], sheen: '#e2f2fa', pool: '#bcd8e8', river: '#cde4ef', frozen: true,
  day: { fog: '#d4e2ec', density: 0.017, hemi: ['#f4f8ff', '#6a7a8a', 1.2], sun: ['#fff6ea', 1.35], exposure: 0.95 },
  night: { fog: '#1c2636', density: 0.03, hemi: ['#7a8ab8', '#1a2030', 0.8], sun: ['#b9c8f0', 0.5], exposure: 1.15 } };

// (the Goat Path: grey granite up a mountain face, loose scree, patches of snow; no water anywhere)
const GRANITE = { rock: ['#7f8388', '#74787d', '#8a8e92', '#6c7075'], wet: ['#8b8378', '#80786e', '#968e82'], moss: '#eef2f4', grass: ['#8a9a6a', '#7c8c5e', '#96a476'], cliffMoss: '#e8eef2', cliffLeaves: '#7a8a5c',
  crumble: ['#9a9080', '#a69c8a', '#8e8474'], sheen: '#a8a49c', pool: '#7e7a72', river: '#eef3f6', dry: true,
  day: { fog: '#c4ccd4', density: 0.016, hemi: ['#eef2f8', '#4a4c50', 1.3], sun: ['#fff2dc', 1.5], exposure: 1.0 },
  night: { fog: '#202834', density: 0.03, hemi: ['#7484a8', '#16181e', 0.8], sun: ['#aebde0', 0.5], exposure: 1.15 } };

// (the Rising Lava: black basalt up the side of the volcano, cinders, ash; the lava below, glowing)
const BASALT = { rock: ['#3c3537', '#322c2e', '#463e3e', '#2b2628'], wet: ['#5a4038', '#4e3a34', '#644a40'], moss: '#4a3c38', grass: ['#5a4a44', '#4e403a', '#665248'], cliffMoss: '#3e3432', cliffLeaves: '#3a302c',
  crumble: ['#6a4030', '#7a4a34', '#5e3a2c'], sheen: '#7a5a4a', pool: '#ff6a20', river: '#2a2426', dry: true, lava: true,
  day: { fog: '#8a6e62', density: 0.016, hemi: ['#ffdcc8', '#4a2018', 1.2], sun: ['#ffcaa0', 1.25], exposure: 1.05 },
  night: { fog: '#2a1614', density: 0.028, hemi: ['#c07060', '#200808', 0.8], sun: ['#ff9a6a', 0.5], exposure: 1.2 } };

/** A goat the fog has taken hold of: shaggy grey, curled horns, a beard, glowing eyes, fog streaming off it. */
function fogGoat(fur, eyes, fogMat) {
  const g = new THREE.Group(), horn = new THREE.MeshStandardMaterial({ color: '#d8ccb0', roughness: 0.6 }), hoof = new THREE.MeshStandardMaterial({ color: '#2e2a26', roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.9), fur); body.position.y = 0.62; g.add(body);
  const shag = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.8), fur); shag.position.set(0, 0.42, 0); g.add(shag);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), fur); neck.position.set(0, 0.86, -0.42); neck.rotation.x = 0.5; g.add(neck);
  const head = new THREE.Group(); head.position.set(0, 1.0, -0.58); g.add(head);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.4).translate(0, 0, -0.08), fur));
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4).rotateX(Math.PI), fur); beard.position.set(0, -0.2, -0.22); head.add(beard);
  for (const side of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 5, 8, Math.PI * 1.3), horn);
    h.position.set(side * 0.1, 0.14, 0.05); h.rotation.set(0, Math.PI / 2, -0.6); head.add(h);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), eyes); e.position.set(side * 0.12, 0.05, -0.18); head.add(e);
  }
  const legs = [];
  for (const [x, z] of [[-0.16, -0.32], [0.16, -0.32], [-0.16, 0.32], [0.16, 0.32]]) {
    const l = new THREE.Group(); l.position.set(x, 0.45, z);
    l.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1).translate(0, -0.2, 0), fur));
    l.add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.12).translate(0, -0.42, 0), hoof));
    legs.push(l); g.add(l);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), fur); tail.position.set(0, 0.84, 0.46); tail.rotation.x = -0.5; g.add(tail);
  const wisps = Array.from({ length: 4 }, () => { const w = new THREE.Sprite(fogMat.clone()); w.scale.setScalar(0.7); g.add(w); return w; });
  for (const m of [body, shag, neck]) m.castShadow = true;
  return { g, head, legs, wisps };
}

/** The middle of a turned box, in the world, and its size. */
function boxAt(s) {
  const [x, z] = toWorld(frameOf(s), (s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2);
  return { x, z, w: s.max[0] - s.min[0], d: s.max[2] - s.min[2], top: s.max[1] };
}

export function buildAscent(course, look = 'falls') {
  const P = look === 'ice' ? ICE : look === 'granite' ? GRANITE : look === 'basalt' ? BASALT : FALLS, ROCK = P.rock, WET = P.wet;
  const scene = new THREE.Scene(), rand = seeded(41), b = new Batch(), updates = [];
  scene.fog = new THREE.FogExp2(P.day.fog, P.day.density);
  scene.background = new THREE.Color(P.day.fog);
  const hemi = new THREE.HemisphereLight('#e6f2f2', '#3c4c48', 1.35);
  scene.add(hemi);
  const sun = sunLight(scene);
  const len = course.length, top = course.finish.y, endZ = course.finish.z;
  const ys0 = course.spine.map((p) => p.y), hi = Math.max(...ys0), lo = Math.min(...ys0); // (a climb's top is its finish; a run down, its start)
  // Seen from the side: the cliff is always on the far side, whichever way a stretch of the zig-zag
  // runs. `beside(p, lx)` is lx across from p towards the camera (negative: towards the cliff).
  const across = { yaw: course.sideYaw ?? 0 };
  const beside = (p, lx, lz = 0) => { const [x, z] = toWorld({ x: p.x, z: p.z, yaw: p.yaw ?? 0 }, 0, lz); return toWorld({ x, z, ...across }, lx, 0); };
  const sp0 = course.spine, zs = sp0.map((p) => p.z), midZ = (Math.min(...zs) + Math.max(...zs)) / 2;

  // --- Ledges and paths: blocks of rock, capped with moss, grass or wet stone -----------------
  let nth = 0;
  for (const s of course.solids) {
    if (s.crumble || s.motion) continue;
    const { x, z, w, d, top: y } = boxAt(s), lift = (nth++ % 3) * 0.012;
    if (s.look === 'path' || s.look === 'ledgeRock') {
      const wet = !!s.slick;
      // (as thick as the rock really is: on the zig-zag, one stretch runs close above another; a column goes right down)
      const deep = Math.min(3, y - s.min[1]), cone = Math.min(3, deep * 1.2);
      b.as('stone').add(new THREE.BoxGeometry(w, deep, d).translate(0, -deep / 2, 0), (wet ? WET : ROCK)[nth % (wet ? 3 : 4)], x, y - 0.02 + lift, z, s.yaw);
      // Under it, the rock juts out of the cliff, narrowing as it goes down.
      if (deep < 2.5) b.add(new THREE.ConeGeometry(Math.min(w, d) * 0.35, cone, 6).rotateX(Math.PI).translate(0, -deep - cone / 2 + 0.05, 0), ROCK[(nth + 1) % 4], x - 0.8, y + lift, z, rand() * 6);
      else b.add(new THREE.ConeGeometry(Math.min(w, d) * 0.55, 3, 6).rotateX(Math.PI).translate(0, -deep - 1.4, 0), ROCK[(nth + 1) % 4], x - 0.3, y + lift, z, rand() * 6);
      if (wet) {
        // Puddles and a sheen of water over it.
        b.as('plain').add(new THREE.BoxGeometry(w - 0.4, 0.04, d - 0.4), P.sheen, x, y + 0.0 + lift, z, s.yaw + 0.004);
      } else {
        b.as(P.frozen ? 'plain' : 'moss').add(new THREE.BoxGeometry(w * 0.35, 0.08, d * 0.7).translate(-w * 0.3, 0, 0), P.moss, x, y + 0.02 + lift, z, s.yaw + 0.01);
        // Tufts of grass along the back edge.
        b.as(P.frozen ? 'plain' : 'leaves');
        for (let k = 0; k < Math.floor(d / 1.2); k++) b.add(P.frozen ? new THREE.DodecahedronGeometry(0.2, 0).scale(1.2, 0.5, 1) : new THREE.ConeGeometry(0.12, 0.45, 4).translate(0, 0.22, 0), P.grass[k % 3], x - w / 2 + 0.3, y + lift, z - d / 2 + 0.6 + k * 1.2, rand() * 3);
      }
    } else if (s.look === 'stone') {
      // A boulder wedged in the pass, flat-topped, to hop across: its top just where it's solid, the
      // rock below it narrowing down into the drop.
      b.as('stone').add(new THREE.BoxGeometry(w, 0.7, d).translate(0, -0.35, 0), ROCK[(nth + 2) % 4], x, y + lift, z, s.yaw);
      b.add(new THREE.DodecahedronGeometry(Math.min(w, d) * 0.45, 0).scale(1, 1.5, 1).translate(0, -1.6, 0), ROCK[(nth + 1) % 4], x, y + lift, z, rand() * 6);
      b.add(new THREE.ConeGeometry(Math.min(w, d) * 0.4, 3, 6).rotateX(Math.PI).translate(0, -3.6, 0), ROCK[nth % 4], x, y + lift, z, rand() * 6);
    } else if (s.look === 'ledge') {
      b.as('stone').add(new THREE.BoxGeometry(w, 0.35, d).translate(0, -0.175, 0), ROCK[2], x, y, z, s.yaw);
      b.add(new THREE.ConeGeometry(w * 0.4, 1.4, 5).rotateX(Math.PI).translate(0, -1.0, 0), ROCK[1], x, y, z, rand() * 6);
    }
  }

  // --- The cliff behind: a wall of rock blocks rising up beside the path all the way -----------
  const sp = course.spine;
  for (let i = 0; i < sp.length; i += 6) {
    const p = sp[i], h = 9 + ((i / 6) % 13) * 0.46 + rand() * 0.03; // (neighbours' tops all differ)
    const [x, z] = beside(p, -course.width / 2 - 2.6 - rand() * 0.8);
    const deep = 10 + (i % 7) * 0.13; // (bottoms at different depths, so none share a face)
    b.as('stone').add(new THREE.BoxGeometry(4.2 + rand() * 1.2, h + deep, 3.2 + rand()).translate(0, (h + deep) / 2 - deep, 0), ROCK[Math.floor(rand() * 4)], x, p.y, z, (rand() - 0.5) * 0.3);
    if (rand() < 0.6) b.as(P.frozen ? 'plain' : 'moss').add(new THREE.DodecahedronGeometry(0.6 + rand() * 0.5, 0).scale(1.2, 0.5, 1.3), P.cliffMoss, x + 2, p.y + 2 + rand() * 6, z, rand() * 6);
    if (rand() < 0.35) b.as(P.frozen ? 'plain' : 'leaves').add(P.frozen ? new THREE.ConeGeometry(0.25, 1.6, 5).rotateX(Math.PI) : new THREE.DodecahedronGeometry(0.5 + rand() * 0.4, 0), P.cliffLeaves, x + 2.3, p.y + 1 + rand() * 5, z + (rand() - 0.5) * 2, rand() * 6);
  }
  // Firs on top of the cliff, against the sky, and on the rim above the finish.
  for (let i = 0; i < sp.length; i += 9) {
    const p = sp[i], [x, z] = beside(p, -course.width / 2 - 5 - rand() * 4, (rand() - 0.5) * 3);
    if (p.y > hi - 9 && rand() < 0.6) (P.frozen ? snowFir : firTree)(b, rand, x, p.y + 15 + rand() * 4, z, 1.2 + rand() * 0.5); // (on the rim, above the last stretches)
  }
  for (let k = 0; k < 6; k++) (P.frozen ? snowFir : firTree)(b, rand, -4 - rand() * 6, top, endZ - 6 - rand() * 8, 1.1 + rand() * 0.6);

  // --- Water: the great waterfall behind, threads down the cliff where the spray is ------------
  const flows = [];
  if (P.dry) {
    // (no falls: the mountain itself behind, its face going up into the cloud, snow on its ledges)
    const zs1 = course.spine.map((q) => q.z), long = Math.max(...zs1) - Math.min(...zs1) + 80, tall = hi - lo + 52;
    b.as('stone').add(new THREE.BoxGeometry(4, tall, long).translate(0, tall / 2 + lo - 12.3, 0), ROCK[2], -23.7, 0, midZ, 0.03);
    b.as('plain');
    for (let k = 0; k < Math.round(long / 4); k++) b.add(new THREE.BoxGeometry(1.2, 0.3, 4 + rand() * 6).rotateZ(0.04), P.moss, -20.8, lo - 8 + rand() * tall, midZ - long / 2 + rand() * long, (rand() - 0.5) * 0.2);
  } else {
    const great = waterSheet(28, top + 14, -8, 3);
    great.mesh.rotation.y = Math.PI / 2;
    great.mesh.position.set(-22, 0, midZ);
    scene.add(great.mesh);
    flows.push(great);
  }
  b.as('stone');
  if (!P.dry) for (const side of [-1, 1]) b.add(new THREE.BoxGeometry(6, top + 30, 10).translate(0, (top + 30) / 2 - 10, 0), ROCK[1], -24, 0, midZ + side * 18, side * 0.1);
  const sprayFx = course.sprays.map((g) => {
    const [x, z] = beside(g.f, -course.width / 2 - 0.6, -g.len / 2), y = (course.spine.find((q) => q.dist >= g.from) ?? course.spine[course.spine.length - 1]).y;
    const sheet = waterSheet(Math.min(6, g.len * 0.6), y + 16, y - 8, 0.8);
    sheet.mesh.rotation.y = Math.PI / 2;
    sheet.mesh.position.set(x - 0.2, 0, z);
    scene.add(sheet.mesh);
    flows.push(sheet);
    // Droplets drifting out first (the warning), then a burst of spray across the ledge.
    const drops = Array.from({ length: 14 }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(240,250,255,0.9)', 'rgba(220,235,245,0)'), depthWrite: false, transparent: true }));
      scene.add(s);
      return { s, p: i / 14, side: ((i * 0.618) % 1) - 0.5 };
    });
    return { g, x, z, y, drops };
  });
  // The pool at the foot, and its mist.
  const pool = new THREE.Mesh(new THREE.CircleGeometry(40, 32).rotateX(-Math.PI / 2), P.lava ? glow(P.pool, 1.6) : new THREE.MeshStandardMaterial({ color: P.pool, roughness: 0.2, metalness: 0.1 }));
  pool.position.set(-10, Math.min(-3, lo - 10), P.dry ? midZ : 10);
  if (P.dry) pool.scale.setScalar(Math.max(1, (Math.max(...course.spine.map((q) => -q.z)) + 40) / 40)); // (the floor of the valley, all along a long run)
  scene.add(pool);
  scene.add(b.mesh({}, 'misty ascent'));

  // --- Mist far below, following the climb up --------------------------------------------------
  const mistMat = new THREE.SpriteMaterial({ map: P.lava ? softDot('rgba(90,70,66,0.8)', 'rgba(90,70,66,0)') : softDot('rgba(236,244,246,0.85)', 'rgba(220,232,236,0)'), depthWrite: false, transparent: true, opacity: P.lava ? 0.25 : P.frozen || P.dry ? 0.35 : 1 }); // (over lava: thin smoke) // (no spray off frozen falls: only a thin haze)
  const mist = [];
  for (let i = 0; i < sp.length; i += 5) {
    const s = new THREE.Sprite(mistMat), p = sp[i];
    s.scale.set(14, 6, 1);
    scene.add(s);
    mist.push({ s, x: p.x - 3 + rand() * 4, y: p.y - (P.frozen || P.dry ? 11 : 7) - rand() * 3, z: p.z, ph: rand() * 6 });
  }
  updates.push((t) => { for (const m of mist) m.s.position.set(m.x + Math.sin(t * 0.2 + m.ph) * 1.5, m.y + Math.sin(t * 0.3 + m.ph) * 0.5, m.z); });

  // --- Crumbling moss ledges ----------------------------------------------------------------------
  const fallers = course.solids.filter((s) => s.crumble).map((s) => {
    const fb = new Batch(), { x, z, w, d } = boxAt(s);
    fb.as('stone').add(new THREE.BoxGeometry(w * 0.9, 0.5, d * 0.9).translate(0, -0.33, 0), ROCK[3]);
    fb.add(new THREE.ConeGeometry(Math.min(w, d) * 0.4, 1.3, 6).rotateX(Math.PI).translate(0, -1.2, 0), ROCK[1]);
    fb.as(P.frozen ? 'plain' : 'moss').add(new THREE.BoxGeometry(w, 0.18, d).translate(0, -0.09, 0), P.crumble[0]);
    fb.as(P.frozen ? 'plain' : 'leaves');
    if (P.frozen) for (let k = 0; k < 3; k++) fb.add(new THREE.BoxGeometry(w * 0.8, 0.02, 0.06), '#5a7a90', 0, 0.006 + k * 0.002, (k - 1) * d * 0.28, (k - 1) * 0.5); // (cracks across the ice)
    for (let k = 0; k < 5; k++) fb.add(new THREE.DodecahedronGeometry(0.22, 0).scale(1, 0.5, 1), P.crumble[1 + (k % 2)], (rand() - 0.5) * w * 0.8, 0.02, (rand() - 0.5) * d * 0.8, rand() * 6);
    const m = fb.mesh();
    m.rotation.y = s.yaw;
    scene.add(m);
    return { s, m, x, z };
  });

  // --- Rocks tumbling down the ledges ----------------------------------------------------------
  const rockMesh = (() => {
    const rb = new Batch().as('stone');
    rb.add(new THREE.DodecahedronGeometry(LOG_RADIUS, 0), ROCK[0]);
    return rb.mesh();
  })();
  const logs = course.logs.map((log) => {
    const holder = new THREE.Group();
    holder.position.set(log.f.x, 0, log.f.z);
    holder.rotation.y = log.f.yaw;
    scene.add(holder);
    const pool2 = Array.from({ length: 8 }, () => { const m = rockMesh.clone(); holder.add(m); return m; });
    return { log, pool: pool2 };
  });

  // --- Coins, lanterns, the finish, the secret -------------------------------------------------------
  const coins = course.coins.map((c) => {
    const m = flameCoin();
    m.position.set(c.x, c.y, c.z);
    scene.add(m);
    return m;
  });
  const checkpoints = course.checkpoints.map((cp) => {
    if (cp.start) return null;
    const g = stoneLantern(), [x, z] = beside(cp, -(course.width / 2 - 0.5));
    g.position.set(x, cp.y, z);
    scene.add(g);
    return g;
  });
  const cpLight = new THREE.PointLight('#ffad5c', 0, 12, 1.6);
  scene.add(cpLight);
  const fin = course.finish, [lx, lz] = beside(fin.f, -(course.width / 2 + 0.4), -8);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const g of [dead, lit]) { g.position.set(lx, fin.y, lz); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 40, 1.3);
  finishLight.position.set(lx, fin.y + 6.4, lz);
  scene.add(finishLight);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  const [fx, fz] = toWorld(fin.f, 0, -3);
  line.position.set(fx, fin.y + 0.03, fz);
  scene.add(line);
  // Up at the top, the river slides past to the lip, beyond the lantern.
  const river = new THREE.Mesh(new THREE.PlaneGeometry(9, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: P.river, roughness: 0.2 }));
  river.position.set(-6, fin.y - 0.2, endZ - 14);
  scene.add(river);
  const secret = emberMesh('#ff5a3a');
  secret.position.set(course.secret.x, course.secret.y, course.secret.z);
  scene.add(secret);
  // A thread of water falls down the cliff in front of the secret ledge, hiding it.
  if (course.secret.behindWater && !P.dry) {
    const at = course.secret.veil ?? course.secret; // (in front of the first ledge: the way up starts behind the water)
    const veil = waterSheet(3.6, at.y + 14, at.y - 6, 0.5), [vx, vz] = beside(at, course.width / 2 - 0.6);
    veil.mesh.rotation.y = Math.PI / 2;
    veil.mesh.position.set(vx, 0, vz);
    scene.add(veil.mesh);
    flows.push(veil);
  }

  // --- Fog goats, pacing the ledges ------------------------------------------------------------
  const goatFur = new THREE.MeshStandardMaterial({ color: '#8e9096', roughness: 1 }), goatEyes = glow('#c8a0ff', 2.4);
  const goatFog = new THREE.SpriteMaterial({ map: softDot('rgba(220,228,236,0.6)', 'rgba(220,228,236,0)'), depthWrite: false, transparent: true });
  const goats = course.monkeys.filter((m) => m.kind === 'prowl').map((m) => { const k = fogGoat(goatFur, goatEyes, goatFog); scene.add(k.g); return { m, k }; });

  // --- The rockslide (a run with a chaser): a tumbling wall of boulders and dust, all across the way ---
  const slide = new THREE.Group(), slideRocks = [];
  // (or, on a climb, rising lava: a sea of it, glowing, crusted, bubbling, coming up from below)
  const lava = new THREE.Group(), bubbles = [];
  if (course.chase?.rise) {
    lava.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), glow('#ff5a18', 1.8)));
    const crust = new THREE.MeshStandardMaterial({ color: '#2a1a16', roughness: 1, flatShading: true });
    for (let i = 0; i < 70; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.6 + rand() * 1.6, 0.8 + rand() * 1.6, 0.12, 6), crust); c.position.set((rand() - 0.5) * 60, 0.04, (rand() - 0.5) * 90); c.rotation.y = rand() * 6; lava.add(c); }
    const pop = new THREE.SpriteMaterial({ map: softDot('rgba(255,200,90,1)', 'rgba(255,90,20,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending });
    for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(pop.clone()); s.userData = { x: (rand() - 0.5) * 30, z: (rand() - 0.5) * 40, ph: rand() * 6 }; lava.add(s); bubbles.push(s); }
    const heat = new THREE.PointLight('#ff7a30', 14, 16, 1.6); heat.position.y = 2; lava.add(heat); lava.userData.heat = heat;
    lava.visible = false;
    scene.add(lava);
  } else if (course.chase) {
    const rockMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true });
    const greys = ['#5f6267', '#6b6e72', '#55585c', '#77797c'];
    for (let i = 0; i < 44; i++) {
      const r = 0.45 + rand() * 1.0, m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat(greys[i % 4]));
      m.userData = { x: -10 + rand() * 20, y: rand() * 4, z: rand() * 4, ph: rand() * 6, sp: 2 + rand() * 4, r };
      m.castShadow = true;
      slide.add(m); slideRocks.push(m);
    }
    const dust = new THREE.SpriteMaterial({ map: softDot('rgba(176,168,156,0.95)', 'rgba(176,168,156,0)'), depthWrite: false, transparent: true });
    for (let i = 0; i < 24; i++) { const d = new THREE.Sprite(dust.clone()); d.userData = { x: -10 + rand() * 20, y: rand() * 6, z: 1 + rand() * 6, ph: rand() * 6 }; d.scale.setScalar(5 + rand() * 5); slide.add(d); slideRocks.push(d); }
    slide.visible = false;
    scene.add(slide);
  }
  // --- Rocks dropping from above (the Rockslide): a boulder, and its shadow on the way below -------
  const drops = [];
  if (course.drops) {
    const dropMat = new THREE.MeshStandardMaterial({ color: '#66696d', roughness: 1, flatShading: true });
    const shade = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.6, depthWrite: false });
    const dust = new THREE.SpriteMaterial({ map: softDot('rgba(180,172,160,0.9)', 'rgba(180,172,160,0)'), depthWrite: false, transparent: true });
    for (let i = 0; i < 8; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(DROP.r * 0.85, 0), dropMat), sh = new THREE.Mesh(new THREE.CircleGeometry(DROP.r, 16).rotateX(-Math.PI / 2), shade.clone()), puff = new THREE.Sprite(dust.clone());
      rock.castShadow = true;
      rock.visible = sh.visible = puff.visible = false;
      scene.add(rock, sh, puff);
      drops.push({ rock, sh, puff });
    }
  }
  const spineAt = (d) => { const sp = course.spine, i = Math.max(0, Math.min(sp.length - 1, Math.round(d / 0.5))); return sp[i]; };

  const view = {
    scene,
    coins,
    goats,
    sun,
    cpOn: false,
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      for (const f of flows) f.flow(P.frozen ? 0.3 : t); // (frozen still)
      for (const f of fallers) {
        const c = f.s.crumble, shake = c.state === 'shake' ? 0.05 : 0;
        f.m.visible = !f.s.off;
        f.m.position.set(f.x + (Math.random() - 0.5) * shake, f.s.max[1], f.z + (Math.random() - 0.5) * shake);
      }
      for (const { log, pool: pl } of logs) {
        const now = sim.logsOf(log);
        pl.forEach((m, i) => {
          const l = now[i];
          m.visible = !!l;
          if (l) { m.position.set(0, l.y, l.z); m.rotation.set(l.spin, l.spin * 0.3, 0); }
        });
      }
      for (const fx2 of sprayFx) {
        const n = fx2.g.now ?? { warn: 0, blow: 0 };
        fx2.drops.forEach((d) => {
          const k = (t * (n.blow > 0 ? 1.4 : 0.5) + d.p) % 1, blow = n.blow;
          d.s.visible = n.warn > 0;
          // (warning: a few droplets drift out; blowing: a cloud of spray rolls across the ledge, back the way she came)
          d.s.position.set(fx2.x + 0.6 + k * (1 + blow * 3), fx2.y + 0.6 + d.side * 2 + blow * 1.2, fx2.z + d.side * fx2.g.len * 0.8 + blow * k * 3);
          d.s.scale.setScalar(blow > 0 ? 1.2 + blow * 2.4 : 0.35);
          d.s.material.opacity = blow > 0 ? 0.75 * blow : 0.8 * n.warn;
        });
      }
      for (const [i, { m, k }] of goats.entries()) {
        const now = sim.monkeyOf(m), trot = now.face !== 0 && !sim.freed;
        k.g.position.set(now.x, now.y, now.z);
        k.g.rotation.y = m.f.yaw + now.spin; // (its head is towards -z, as the way on is)
        k.legs.forEach((l, j) => { l.rotation.x = trot ? Math.sin(t * 12 + j * Math.PI * (j % 3 ? 1 : 0)) * 0.6 : 0; });
        k.head.rotation.x = trot ? 0.35 : Math.sin(t * 1.3 + i) * 0.1; // (head down to butt, as it trots)
        k.wisps.forEach((w, j) => { const up = (t * 0.8 + j * 0.4) % 1.6; w.position.set(Math.sin(t * 2 + j) * 0.3, 0.9 + up * 0.8, Math.cos(t * 2 + j * 1.7) * 0.3); w.material.opacity = sim.freed ? 0 : 0.55 * (1 - up / 1.6); });
      }
      goatEyes.color.set(sim.freed ? '#3a2a1a' : '#c8a0ff');
      if (course.chase?.rise) {
        lava.visible = sim.chaseD !== undefined && !sim.freed;
        if (lava.visible) {
          const p = spineAt(Math.max(0, sim.chaseD));
          lava.position.set(p.x, lavaY(course, sim.chaseD), p.z);
          for (const s of bubbles) { const u = s.userData, k = (t * 0.7 + u.ph) % 1; s.position.set(u.x, 0.2 + k * 0.9, u.z); s.scale.setScalar(0.3 + k * 0.9); s.material.opacity = 1 - k; }
          lava.userData.heat.intensity = 12 + Math.sin(t * 3) * 3;
        }
      } else if (course.chase) {
        // (the slide: where the sim says it is along the way, tumbling, and gone once she's at the bottom)
        slide.visible = sim.chaseD !== undefined && sim.chaseD > -50 && !sim.freed;
        if (slide.visible) {
          const p = spineAt(Math.max(0, sim.chaseD)), back = Math.max(0, -sim.chaseD);
          const [bx, bz] = toWorld({ x: p.x, z: p.z, yaw: p.yaw }, 0, back);
          slide.position.set(bx, p.y, bz);
          slide.rotation.y = p.yaw;
          for (const m of slideRocks) {
            const u = m.userData, k = (t * u.sp * 0.25 + u.ph) % 1; // (each boulder bounding forwards and down, over and over)
            m.position.set(u.x * 0.2, u.y * 0.3 + Math.abs(Math.sin(t * u.sp + u.ph)) * 0.7 + (m.isSprite ? 1.2 : u.r * 0.4) - 0.6, u.z + 2.5 - k * 2.5); // (its front edge at the slide's place, the rest piled up behind)
            if (!m.isSprite) m.rotation.set(t * u.sp, t * u.sp * 0.7, 0);
            else m.material.opacity = 0.7 + Math.sin(t * 2 + u.ph) * 0.2;
          }
        }
      }
      if (drops.length) {
        const rocks = sim.drops?.rocks ?? [];
        drops.forEach((d, i) => {
          const r = rocks[i];
          d.rock.visible = d.sh.visible = d.puff.visible = !!r && !sim.freed;
          if (!d.rock.visible) return;
          const k = r.landed ? 1 : r.t / sim.drops.o.warn;
          d.sh.position.set(r.x, r.ground + 0.03, r.z);
          d.sh.scale.setScalar(0.35 + 0.65 * Math.min(1, k));
          d.sh.material.opacity = r.landed ? 0.55 * (1 - r.t / 0.6) : 0.3 + 0.4 * k;
          d.rock.visible = !r.landed || r.t < 0.25; // (it breaks up as it lands)
          d.rock.position.set(r.x, r.ground + DROP.r * 0.8 + sim.drops.heightOf(r), r.z);
          d.rock.rotation.set(r.spin + t * 3, r.spin * 2 + t * 2, 0);
          d.puff.visible = r.landed;
          if (r.landed) { d.puff.position.set(r.x, r.ground + 0.6 + r.t, r.z); d.puff.scale.setScalar(1.5 + r.t * 5); d.puff.material.opacity = 0.8 * (1 - r.t / 0.6); }
        });
      }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) { secret.userData.spin(t); secret.position.y = course.secret.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
      cpLight.intensity = this.cpOn ? 16 * (0.9 + Math.sin(t * 9) * 0.05) : 0;
    },
    puff() {},
    setCleared(c) { this.cleared = c; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day ? P.day : P.night;
      scene.fog.color.set(p.fog);
      scene.fog.density = p.density * (this.cleared ? 0.65 : 1);
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(30, 50, 25).normalize();
      for (const f of flows) f.tint.set(P.frozen ? (day ? '#c4e2f2' : '#6a80a8') : day ? '#ffffff' : '#7f95b5');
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
  return view;
}
