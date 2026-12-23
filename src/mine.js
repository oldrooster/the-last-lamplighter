// What the Runaway Mine looks like: three tracks of rails out of the mouth of the old mine, winding
// down a red canyon, parting round spurs of rock onto side tracks and coming back together, out over
// a drop on a rickety timber trestle, and on to the end of the line. Wren rides an ore cart.
// Draws a run built by runner.js. The rules run straight, from z = 0 towards -z; this view bends
// them: `bend(x, z)` says where a point of the straight run is drawn, so the rails wind left and
// right, and on side tracks the outer two swing out away from the middle one.
import * as THREE from 'three';
import { Batch, seeded, glow, softDot, canvasTexture, flameCoin, emberMesh } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { LANES } from './runner.js';
import { BANDS, REDS, cactus, deadTree, agave } from './badlands.js';

const TRACK = 2.55; // half the width of the three tracks, side by side
const RAIL = -0.45; // the rails' tops (Wren stands in the cart, at 0)
const GROUND = -0.6; // the track bed's top
const DEEP = -16; // the canyon floor under the trestle
const LANE = LANES[2]; // from one track to the next
const SPREAD = 3.4; // how far the outer tracks swing out on side tracks
export const CART = { w: 1.2, len: 1.5, wheel: 0.2 };

/** How the straight run is drawn: winding left and right, and parting on side tracks. */
export function mineBend(dash) {
  const ramp = 10, ease = (k) => k * k * (3 - 2 * k);
  const spread = (z) => {
    for (const p of dash.splits) {
      if (z < p.from && z > p.to) return SPREAD * ease(Math.min(1, (p.from - z) / ramp, (z - p.to) / ramp));
    }
    return 0;
  };
  // Gentle at the start, winding more further down.
  const wind = (z) => {
    const k = Math.min(1, Math.max(0, -z / 60));
    return k * (6 * Math.sin(z / 41 + 0.4) + 3.5 * Math.sin(z / 19 + 2));
  };
  const at = (x, z) => x + wind(z) + Math.max(-1, Math.min(1, x / LANE)) * spread(z);
  /** [x, z, yaw]: where (x, z) of the straight run is drawn, and how much things there turn. */
  const bend = (x, z) => {
    const X = at(x, z), d = (at(x, z + 0.25) - at(x, z - 0.25)) / 0.5;
    return [X, z, Math.atan(d)];
  };
  bend.spread = spread;
  return bend;
}

export function buildMine(dash) {
  const scene = new THREE.Scene(), rand = seeded(83), b = new Batch(), updates = [];
  const end = -dash.length, far = end - 30, level = dash.level, at = (i) => -(level.lead + i * level.spacing);
  const bend = mineBend(dash);
  /** Add to the batch at (x, y, z) of the straight run: it is moved and turned to the bend. */
  const put = (geo, col, x, y, z, ry = 0) => { const [X, Z, yaw] = bend(x, z); b.add(geo, col, X, y, Z, ry + yaw); };
  /** Something long along the run, in short lengths so it follows the bends. */
  const along = (a, c, step, make) => { for (let z = a; z > c + 0.01; z -= step) { const len = Math.min(step, z - c); make(z - len / 2, len); } };
  const place = (obj, x, y, z, ry = 0) => { const [X, Z, yaw] = bend(x, z); obj.position.set(X, y, Z); obj.rotation.y = ry + yaw; };

  scene.fog = new THREE.FogExp2('#e2bc8e', 0.016);
  scene.background = new THREE.Color('#e2bc8e');
  const hemi = new THREE.HemisphereLight('#fff0dc', '#6a3a24', 1.3);
  scene.add(hemi);
  const sun = sunLight(scene);
  sun.intensity = 1.6;
  sun.color.set('#ffe6c0');
  sun.userData.from.set(-0.4, 1, 0.35).normalize();

  // The trestle: out over the drop, from just before its first row to just after its last.
  const [tr0, tr1] = level.trestle ?? [-1, -1];
  const T0 = at(tr0) + level.spacing / 2, T1 = at(tr1) - level.spacing / 2, onTrestle = (z) => z < T0 && z > T1;
  const pits = dash.things.filter((t) => t.kind === 'P');
  const inSplit = (z) => dash.splits.some((p) => z < p.from && z > p.to);
  /** The stretches of track `lane` has between z = from and z = to (from > to), round the broken bits. */
  const stretches = (lane, from, to) => {
    const out = [], holes = pits.filter((p) => p.lane === lane).sort((a, c) => c.near - a.near);
    let z = from;
    for (const h of [...holes, { near: to, far: to }]) { if (z - h.near > 0.01) out.push([z, h.near]); z = h.far; }
    return out;
  };
  /** Cut [a, c] (a > c) into the parts on solid ground and the parts on the trestle. */
  const cut = (a, c) => {
    const ground = [[a, Math.max(c, T0)], [Math.min(a, T1), c]].filter(([p, q]) => p > q);
    const trestle = [[Math.min(a, T0), Math.max(c, T1)]].filter(([p, q]) => p > q);
    return { ground, trestle };
  };

  // --- The track bed, the sleepers and the rails ---------------------------------------------
  const bedCol = '#8a5a3c';
  LANES.forEach((x, lane) => {
    for (const [a, c] of stretches(lane, 12, end - 14)) {
      const { ground, trestle } = cut(a, c);
      // (beds a touch wider than the tracks are apart, so they meet; in lengths of three sleepers, so no sleeper's side lines up with a length's end)
      for (const [p, q] of ground) along(p, q, 2.4, (z, len) => { b.as('earth'); put(new THREE.BoxGeometry(1.8, 1, len + 0.12).translate(0, -0.5, 0), bedCol, x, GROUND, z); });
      for (const [p, q] of trestle) along(p, q, 2.4, (z, len) => { b.as('planks'); put(new THREE.BoxGeometry(1.8, 0.22, len + 0.04).translate(0, -0.11, 0), '#8a6a48', x, GROUND + 0.025, z); /* (a touch above the earth where they meet) */ });
      b.as('bark');
      for (let z = a - 0.4; z > c + 0.2; z -= 0.8) put(new THREE.BoxGeometry(1.45, 0.09, 0.22).translate(0, 0.045, 0), '#5e4632', x, GROUND + 0.015, z); // (just clear of the bed: no shared face)
      b.as('plain');
      along(a, c, 1.5, (z, len) => { for (const side of [-1, 1]) put(new THREE.BoxGeometry(0.08, 0.1, len + 0.03).translate(0, -0.05, 0), '#5a5450', x + side * 0.5, RAIL, z); });
    }
  });
  // The broken track: rail ends bent up out of the gap, and below, the dark of the drop.
  for (const p of pits) {
    for (const [z, dir] of [[p.near, -1], [p.far, 1]]) for (const side of [-1, 1]) {
      b.as('plain');
      put(new THREE.BoxGeometry(0.08, 0.1, 0.7).translate(0, 0, dir * 0.35).rotateX(dir * 0.35), '#5a5450', p.x + side * 0.5, RAIL + 0.04, z);
    }
    if (!onTrestle((p.near + p.far) / 2)) { b.as('plain'); put(new THREE.BoxGeometry(1.66, 0.1, p.near - p.far - 0.04), '#1a0e0a', p.x, -6, (p.near + p.far) / 2); }
  }
  // Beside the tracks, on solid ground: red dust out to the canyon walls; and on side tracks, more
  // between the tracks as they part.
  // (its own mesh: where its lengths' ends meet the beds' they are buried, out of sight)
  const gb = new Batch().as('earth'), gput = (geo, col, x, y, z) => { const [X, Z, yaw] = bend(x, z); gb.add(geo, col, X, y, Z, yaw); };
  for (const [a, c] of cut(12, end - 14).ground) {
    along(a, c, 2, (z, len) => {
      for (const side of [-1, 1]) gput(new THREE.BoxGeometry(5, 1, len + 0.5).translate(0, -0.5, 0), '#9a603e', side * (TRACK + 2.55), GROUND - 0.03, z); // (from the beds' outer edges)
      const sp = bend.spread(z);
      // (between the middle track and an outer one: x = ±LANE/2 swings out by half the spread)
      if (sp > 0.15) for (const side of [-1, 1]) gput(new THREE.BoxGeometry(sp - 0.1, 1, len + 0.5).translate(0, -0.5, 0), '#94603e', side * LANE / 2, GROUND - 0.05, z); // (its edges tucked under the beds)
    });
  }
  scene.add(gb.mesh({}, 'mine-ground'));
  // Spurs of rock between the side tracks, where they are furthest apart.
  for (const p of dash.splits) {
    for (let z = p.from - 9; z > p.to + 9; z -= 2.6 + rand()) {
      const sp = bend.spread(z);
      if (sp < SPREAD * 0.8) continue;
      for (const side of [-1, 1]) {
        const h = 1.8 + rand() * 2.6;
        b.as('stone');
        put(new THREE.DodecahedronGeometry(1, 0).scale(sp * 0.27, h * 0.55, 1.2).translate(0, h * 0.3, 0), REDS[Math.floor(rand() * 4)], side * LANE / 2, GROUND, z, (rand() - 0.5) * 0.3);
        if (rand() < 0.4) { const [X, Z] = bend(side * LANE / 2, z); cactus(b, rand, X + (rand() - 0.5) * 0.4, GROUND + h * 0.55, Z, 0.55); }
      }
    }
  }

  // --- The trestle: timber legs down to the canyon floor, braced across -------------------------
  if (T0 > T1) {
    b.as('bark');
    for (let z = T0 - 1; z > T1 + 1; z -= 3) {
      for (const x of [-TRACK, -0.85, 0.85, TRACK]) put(new THREE.BoxGeometry(0.26, GROUND - 0.25 - DEEP, 0.26).translate(0, (GROUND - 0.25 + DEEP) / 2, 0), '#6e5034', x, 0, z);
      for (const y of [-3.2, -7.4, -11.6]) put(new THREE.BoxGeometry(TRACK * 2 + 0.6, 0.2, 0.18), '#6e5034', 0, y, z + 0.24);
      for (const side of [-1, 1]) put(new THREE.BoxGeometry(0.14, 4.6, 0.14).rotateX(0.62), '#6e5034', side * (TRACK + 0.2), -5.3, z - 1.5);
    }
    // Under it, the canyon floor: a dry wash between banks of red rock.
    along(T0 + 3, T1 - 3, 4, (z, len) => {
      b.as('earth');
      put(new THREE.BoxGeometry(34, 0.8, len + 0.3).translate(0, -0.4, 0), '#a0603a', 0, DEEP, z);
      put(new THREE.BoxGeometry(5, 0.7, len + 0.3).translate(0, -0.35, 0), '#c49a6a', 3, DEEP + 0.06, z);
    });
    for (let k = 0; k < 14; k++) { b.as('stone'); put(new THREE.DodecahedronGeometry(0.6 + rand() * 1.2, 0).scale(1.3, 0.7, 1.1), REDS[k % 4], (rand() - 0.5) * 26, DEEP + 0.3, T1 + rand() * (T0 - T1), rand() * 6); }
    // Each end of the trestle: banks of rock the ground stops at.
    for (const z of [T0, T1]) for (const side of [-1, 1]) {
      b.as('stone');
      put(new THREE.BoxGeometry(6, -DEEP - 1, 3).translate(0, (DEEP + GROUND - 1) / 2, 0), REDS[side > 0 ? 1 : 2], side * (TRACK + 2.5), 0, z + (z === T0 ? 1.5 : -1.5));
    }
  }

  // --- The canyon walls: banded red and ochre rock, set back over the trestle ------------------
  let chunk = 0;
  for (let z = 16; z > far; z -= 3 + rand() * 1.6) {
    const over = onTrestle(z) || onTrestle(z + 4) || onTrestle(z - 4);
    for (const side of [-1, 1]) {
      const k = chunk++ % 11, h = 7 + ((k * 7) % 11) * 0.6 + rand() * 0.05, bottom = (over ? DEEP - 1 : -2) - k * 0.13;
      const x = side * ((over ? 14 : 8.5) + rand() * 1.5 + 2.5);
      b.as('stone');
      put(new THREE.BoxGeometry(5 + rand() * 1.5, h - bottom, 4.6 + rand()).translate(0, (h - bottom) / 2, 0), BANDS[k % BANDS.length], x, bottom, z, (rand() - 0.5) * 0.3);
      if (rand() < 0.5) put(new THREE.BoxGeometry(1.4, 0.7, 3 + rand()).translate(0, 0.35, 0), BANDS[(k + 3) % BANDS.length], x - side * 2.9, h * (0.35 + rand() * 0.3) + 0.05 * k, z, (rand() - 0.5) * 0.2);
      // Things growing on the dusty ground beside the tracks.
      if (!over && rand() < 0.35) {
        const [X, Z] = bend(side * (TRACK + 1.4 + rand() * 2.2), z + (rand() - 0.5) * 2);
        (rand() < 0.5 ? cactus : rand() < 0.5 ? agave : deadTree)(b, rand, X, GROUND, Z, 0.8 + rand() * 0.3);
      }
    }
  }
  // Higher cliffs behind, and the rim against the sky.
  along(40, far, 8, (z, len) => { b.as('stone'); for (const side of [-1, 1]) put(new THREE.BoxGeometry(30, 34, len + 1).translate(0, -1 - side * 0.13, 0), '#b8693c', side * 32, 0, z); });

  // --- The mouth of the mine, behind the start ------------------------------------------------------
  b.as('stone').add(new THREE.BoxGeometry(40, 18, 6).translate(0, 7.5, 0), '#a4502e', 0, 0, 13);
  b.as('plain').add(new THREE.BoxGeometry(TRACK * 2 + 1.6, 4.4, 0.2).translate(0, 2.2, 0), '#0c0806', 0, GROUND, 9.9);
  b.as('bark');
  for (const side of [-1, 1]) b.add(new THREE.BoxGeometry(0.5, 4.8, 0.5).translate(0, 2.4, 0), '#5e4430', side * (TRACK + 1.05), GROUND, 9.7);
  b.add(new THREE.BoxGeometry(TRACK * 2 + 2.8, 0.55, 0.6), '#5e4430', 0, GROUND + 4.9, 9.7);

  // --- Things on the tracks ----------------------------------------------------------------------
  const arrows = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,214,90,0.95)'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const y = 60 + i * 70; g.beginPath(); g.moveTo(24, y + 30); g.lineTo(64, y - 10); g.lineTo(104, y + 30); g.stroke(); }
  });
  arrows.wrapT = THREE.RepeatWrapping;
  const arrowMat = new THREE.MeshBasicMaterial({ map: arrows, transparent: true, depthWrite: false });
  const gantries = new Set();
  let crate = 0;
  for (const t of dash.things) {
    const z = (t.near + t.far) / 2, len = t.near - t.far;
    if (t.kind === 'L') {
      // A pit prop fallen across the rails, split at one end.
      b.as('bark');
      put(new THREE.BoxGeometry(1.9, 0.34, 0.36).translate(0, 0.17, 0), '#6a4c32', t.x, RAIL, z, (rand() - 0.5) * 0.2);
      put(new THREE.BoxGeometry(0.5, 0.12, 0.2).rotateZ(0.5).translate(0.85, 0.42, 0), '#7a5a3e', t.x, RAIL, z);
    } else if (t.kind === 'T') {
      if (crate++ % 2) {
        // A stack of old crates.
        b.as('planks');
        put(new THREE.BoxGeometry(1.2, 1.0, 1.0).translate(0, 0.5, 0), '#8a6a46', t.x - 0.1, RAIL, z, 0.08);
        put(new THREE.BoxGeometry(0.9, 0.75, 0.8).translate(0, 0.375, 0), '#9a7a52', t.x + 0.05, RAIL + 1.02, z, -0.12);
      } else {
        // A boulder come down off the canyon side.
        b.as('stone');
        put(new THREE.DodecahedronGeometry(0.9, 0).scale(1, 0.95, 0.9), REDS[crate % 4], t.x, RAIL + 0.6, z, rand() * 6);
      }
    } else if (t.kind === 'B') {
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.2, len).rotateX(-Math.PI / 2), arrowMat);
      place(pad, t.x, RAIL + 0.02, z);
      scene.add(pad);
    } else if (t.kind === 'U') {
      b.as('bark');
      const own = inSplit(z), top = own ? GROUND + 3.06 : GROUND + 3.74;
      if (own) {
        // On a side track: a frame of its own over this track.
        for (const side of [-1, 1]) put(new THREE.BoxGeometry(0.26, 3.2, 0.26).translate(0, 1.6, 0), '#5e4430', t.x + side * 1.05, GROUND, z);
        put(new THREE.BoxGeometry(2.4, 0.28, 0.3), '#5e4430', t.x, GROUND + 3.2, z);
      } else if (!gantries.has(z)) {
        // A gantry over all three tracks.
        gantries.add(z);
        for (const side of [-1, 1]) put(new THREE.BoxGeometry(0.3, 3.9, 0.3).translate(0, 1.95, 0), '#5e4430', side * (TRACK + 0.45), GROUND, z);
        put(new THREE.BoxGeometry(TRACK * 2 + 1.3, 0.32, 0.34), '#5e4430', 0, GROUND + 3.9, z);
      }
      // And the heavy beam hung low over this track, on chains.
      put(new THREE.BoxGeometry(1.8, 0.42, 0.42).translate(0, 0.21, 0), '#4e3826', t.x, 1.55, z);
      b.as('plain');
      for (const side of [-1, 1]) put(new THREE.CylinderGeometry(0.03, 0.03, top - 1.97, 4).translate(0, (top - 1.97) / 2, 0), '#2e2a28', t.x + side * 0.7, 1.97, z);
    }
  }
  updates.push((t) => { arrows.offset.y = -t * 2.2; });

  // --- The cart she rides ---------------------------------------------------------------------------
  const cb = new Batch().as('plain'), iron = '#6a4a3a';
  cb.add(new THREE.BoxGeometry(CART.w - 0.1, 0.08, CART.len - 0.1).translate(0, -0.11, 0), '#4a3428'); // floor
  for (const side of [-1, 1]) {
    cb.add(new THREE.BoxGeometry(0.09, 0.68, CART.len + 0.04).translate(side * (CART.w / 2 - 0.035), 0.2, 0), '#3e2e26'); // (its sides stand a little higher than its ends)
    cb.add(new THREE.BoxGeometry(CART.w - 0.16, 0.6, 0.07).translate(0, 0.18, side * (CART.len / 2 - 0.035)), iron);
  }
  for (const [wx, wz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cb.add(new THREE.CylinderGeometry(CART.wheel, CART.wheel, 0.1, 12).rotateZ(Math.PI / 2).translate(wx * 0.5, RAIL + CART.wheel, wz * 0.5), '#2e2a28');
  const cart = cb.mesh();
  scene.add(cart);
  const sparkMat = new THREE.SpriteMaterial({ map: softDot('rgba(255,230,150,1)', 'rgba(255,150,40,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(sparkMat); s.scale.setScalar(0.18); scene.add(s); return s; });

  // --- Coins, the secret ember in its ore bucket, and the end of the line ------------------------------
  const coins = dash.coins.map((c) => {
    const m = flameCoin();
    place(m, c.x, c.y, c.z);
    scene.add(m);
    return m;
  });
  const secret = emberMesh('#ff5a3a');
  place(secret, dash.secret.x, dash.secret.y, dash.secret.z);
  scene.add(secret);
  // An old ore bucket hanging from a cable strung right across the canyon.
  const s = dash.secret;
  b.as('plain');
  put(new THREE.CylinderGeometry(0.03, 0.03, 34, 4).rotateZ(Math.PI / 2), '#2e2a28', 0, s.y + 2.6, s.z);
  for (const side of [-1, 1]) put(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 4).rotateZ(side * 0.25).translate(0, 1.1, 0), '#2e2a28', s.x + side * 0.28, s.y + 0.4, s.z);
  put(new THREE.CylinderGeometry(0.58, 0.45, 0.6, 12, 1, true).translate(0, -0.3, 0), '#6a4a3a', s.x, s.y - 0.15, s.z);
  put(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 12), '#4a3428', s.x, s.y - 0.72, s.z);

  // The end of the line: a buffer stop, a platform, and the lantern.
  b.as('bark');
  for (const x of LANES) {
    for (const side of [-1, 1]) put(new THREE.BoxGeometry(0.22, 1.1, 0.22).translate(0, 0.55, 0), '#5e4430', x + side * 0.55, RAIL, end - 4);
    put(new THREE.BoxGeometry(1.5, 0.4, 0.4), '#a8402a', x, RAIL + 0.8, end - 4.2);
  }
  b.as('planks');
  put(new THREE.BoxGeometry(TRACK * 2 + 2, 0.3, 9).translate(0, -0.15, 0), '#8a6a48', 0, GROUND + 0.02, end - 9.5);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.scale.setScalar(0.6); place(l, 0, GROUND + 0.02, end - 9); scene.add(l); }
  lit.visible = false;
  const line = new THREE.Mesh(new THREE.PlaneGeometry(TRACK * 2, 0.35).rotateX(-Math.PI / 2), glow('#ffb347', 1.5));
  place(line, 0, RAIL + 0.03, end);
  scene.add(line);
  // Dust hanging in the hot air.
  const dust = Array.from({ length: 24 }, (_, i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(240,200,150,0.7)', 'rgba(230,180,130,0)'), depthWrite: false, transparent: true, opacity: 0.4 }));
    sp.scale.setScalar(2 + (i % 4));
    scene.add(sp);
    return { sp, x: ((i * 0.618) % 1 - 0.5) * 18, y: 1 + (i % 5) * 1.2, k: (i * 0.37) % 1 };
  });
  scene.add(b.mesh({}, 'mine'));

  let cleared = false, day = true;
  const look = () => {
    const fog = day ? '#e2bc8e' : '#2c2232';
    scene.fog.color.set(fog);
    scene.background.set(fog);
    scene.fog.density = cleared ? 0.012 : 0.016;
    hemi.color.set(day ? '#fff0dc' : '#8a86b0');
    hemi.intensity = day ? 1.3 : 0.85;
    sun.intensity = day ? 1.6 : 0.5;
    sun.color.set(day ? '#ffe6c0' : '#b0b4e0');
  };
  look();
  return {
    scene,
    coins,
    sun,
    bend,
    /** Draw the cart rattling along, and sparks off its wheels. `sim` is the DashSim. */
    update(t, dt, sim) {
      for (const u of updates) u(t, dt);
      place(cart, sim.x, Math.sin(t * 23) * 0.015 + (sim.falling ? sim.y : 0), sim.z);
      cart.rotation.z = (LANES[sim.lane] - sim.x) * 0.15;
      sparks.forEach((sp, i) => {
        const k = (t * 3 + i / sparks.length) % 1, side = i % 2 ? 1 : -1, [X, Z] = bend(sim.x + side * 0.5, sim.z + 0.6 + k * 1.2);
        sp.visible = sim.grounded && sim.boost > 0;
        sp.position.set(X, RAIL + 0.1 + k * 0.3, Z);
      });
      for (const d of dust) { const k = (d.k + t * 0.02) % 1, z = sim.z - 40 + k * 60, [X] = bend(d.x + Math.sin(t * 0.3 + d.k * 9) * 2, z); d.sp.position.set(X, d.y, z); }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) secret.userData.spin(t);
      if (lit.visible) lit.userData.flicker(t);
    },
    setTime(d) { day = d; look(); return 1.0; },
    /** After the first win, the dust settles a little: easier to see what's coming. */
    setCleared(c) { cleared = c; look(); },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      lit.visible = false;
      dead.visible = true;
    },
  };
}
