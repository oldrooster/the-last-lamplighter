// What the Runaway Mine looks like, seen from the side: draws mineWorld.js. The rails run left to
// right along the plane z = 0, the camera off to the front (+z) looking across at them. Out of the
// daylight, in through the mouth of the old mine, along its dark galleries on timber scaffolds,
// past lanterns on posts, and out the far side into the red canyon to the end of the line.
// Wren rides an ore cart.
import * as THREE from 'three';
import { Batch, seeded, glow, softDot, flameCoin, emberMesh, mat } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { BANDS, REDS, deadTree, cactus } from './badlands.js';
import { CHASM_DEEP, SPIKES, CART, yOn } from './mineWorld.js';

const BED = 0.3; // how far below the rails' tops the ground is
const BACK = -5; // the back wall of the galleries
const RAIL_Z = 0.42; // each rail, either side of the middle line
const IN = 14; // where the mine starts (it ends at the last lantern, and the rest is out in the canyon)

export function buildMineSide(L) {
  const scene = new THREE.Scene(), rand = seeded(131), b = new Batch();
  const OUT = L.checkpoints.at(-1).x + 4; // out into the canyon from here
  const mainAt = (x) => { const t = L.tracks.find((t) => !t.upper && x >= t.x0 && x <= t.x1); return t ? yOn(t, x) : null; };
  const groundAt = (x) => { const c = L.chasms.find((c) => x > c.x0 && x < c.x1); return c ? c.y - CHASM_DEEP : mainAt(x) ?? L.killY; };
  const inside = (x) => x > IN && x < OUT;
  const lowest = L.killY - 2;

  scene.fog = new THREE.Fog('#e2bc8e', 18, 60);
  scene.background = new THREE.Color('#e2bc8e');
  const hemi = new THREE.HemisphereLight('#fff0dc', '#6a3a24', 1.3);
  scene.add(hemi);
  const sun = sunLight(scene);
  sun.userData.from.set(-0.3, 1, 0.6).normalize();

  // --- The ground the main rails run on: rock, cut away where the chasms are -----------------------
  // (each unbroken stretch is one shape, its top following the rails, pushed out front to back)
  const stretches = [];
  for (const t of L.tracks.filter((t) => !t.upper).sort((a, c) => a.x0 - c.x0)) {
    const last = stretches.at(-1);
    if (last && Math.abs(last.at(-1).x1 - t.x0) < 0.01) last.push(t); else stretches.push([t]);
  }
  for (const s of stretches) {
    const pts = [new THREE.Vector2(s[0].x0, lowest)];
    for (const t of s) pts.push(new THREE.Vector2(t.x0, t.y0 - BED), new THREE.Vector2(t.x1, t.y1 - BED));
    pts.push(new THREE.Vector2(s.at(-1).x1, lowest));
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 3.6, bevelEnabled: false }).translate(0, 0, -2.2);
    b.as('stone').add(geo, inside((s[0].x0 + s.at(-1).x1) / 2) ? '#5e4a3a' : REDS[stretches.indexOf(s) % REDS.length]);
    // A crust of gravel along the top, under the sleepers.
    for (const t of s) {
      const len = Math.hypot(t.x1 - t.x0, t.y1 - t.y0), a = Math.atan2(t.y1 - t.y0, t.x1 - t.x0);
      b.as('earth').add(new THREE.BoxGeometry(len - 0.04, 0.12, 1.7).rotateZ(a), inside(t.x0) ? '#6e5a48' : '#b07a52', (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2 - BED + 0.04, 0);
    }
  }
  // The bottoms of the chasms: a floor of rock bristling with pale crystal spikes.
  for (const c of L.chasms) {
    const y = c.y - CHASM_DEEP, w = c.x1 - c.x0;
    b.as('stone').add(new THREE.BoxGeometry(w - 0.06, 0.6, 3.5).translate(0, -0.3, 0), '#3a2e28', (c.x0 + c.x1) / 2, y, -0.2);
    for (let i = 0; i < Math.round(w * 2.2); i++) {
      const h = 0.7 + rand() * 0.8, x = c.x0 + 0.2 + rand() * (w - 0.4);
      b.as('plain').add(new THREE.ConeGeometry(0.16 + rand() * 0.1, h, 5).translate(0, h / 2, 0), '#b4c8dc', x, y, (rand() - 0.5) * 2.6, rand() * 6);
    }
  }

  // --- Rails, sleepers, and the scaffolds holding up the upper rails -------------------------------
  for (const t of L.tracks) {
    const len = Math.hypot(t.x1 - t.x0, t.y1 - t.y0), a = Math.atan2(t.y1 - t.y0, t.x1 - t.x0), mx = (t.x0 + t.x1) / 2, my = (t.y0 + t.y1) / 2;
    for (const z of [-RAIL_Z, RAIL_Z]) b.as('plain').add(new THREE.BoxGeometry(len, 0.08, 0.07).rotateZ(a), '#4a4440', mx, my - 0.04, z);
    for (let d = 0.3; d < len; d += 0.75) {
      const x = t.x0 + (d / len) * (t.x1 - t.x0);
      b.as('planks').add(new THREE.BoxGeometry(0.22, 0.1, 1.25).rotateZ(a), '#6a4c34', x, yOn(t, x) - 0.13, 0.01 * ((d * 4) % 2));
    }
    if (!t.upper) continue;
    // A beam along under it, and every few metres a cross-beam back to a post by the back wall.
    b.as('bark').add(new THREE.BoxGeometry(len, 0.26, 0.5), '#5a4030', mx, my - 0.32, 0);
    for (let x = t.x0 + 0.6; x < t.x1; x += 4) {
      const foot = groundAt(x) - (L.chasms.some((c) => x > c.x0 && x < c.x1) ? 0 : BED), top = t.y0 - 0.45;
      b.as('bark').add(new THREE.BoxGeometry(0.24, top - foot, 0.24).translate(0, (top - foot) / 2, 0), '#4e3828', x, foot, -2.9);
      b.as('bark').add(new THREE.BoxGeometry(0.2, 0.2, 3.0), '#56402e', x + 0.05, top - 0.06, -1.45);
      b.as('bark').add(new THREE.BoxGeometry(0.12, 0.12, 2.6).rotateX(-0.75), '#4e3828', x - 0.02, top - 0.9, -2.0);
    }
  }

  // --- Boulders on the rails; spikes hanging low over them --------------------------------------------
  for (const r of L.rocks) {
    b.as('stone').add(new THREE.DodecahedronGeometry(0.52, 0).scale(1, 0.85, 1.1), '#7a6450', r.x, r.y + 0.42, 0, rand() * 6);
    b.as('stone').add(new THREE.DodecahedronGeometry(0.28, 0), '#6a5644', r.x + 0.45, r.y + 0.18, 0.5, rand() * 6);
  }
  for (const s of L.spikes) {
    const tip = s.y + SPIKES.low, top = tip + 1.1;
    b.as('stone').add(new THREE.BoxGeometry(SPIKES.half * 2 + 0.8, 10, 3.4).translate(0, 5, 0), '#66544a', s.x, top, -0.3); // (an overhang of rock, from the roof)
    for (let i = 0; i < 5; i++) {
      const x = s.x - SPIKES.half + 0.1 + (i / 4) * (SPIKES.half * 2 - 0.2), h = top - tip - (i % 2 ? 0.25 : 0);
      for (const z of [-0.6, 0.55]) b.as('plain').add(new THREE.ConeGeometry(0.2, h, 5).rotateX(Math.PI).translate(0, -h / 2, 0), z > 0 ? '#c8bcae' : '#b0a294', x + z * 0.15, top + 0.01, z, i);
    }
  }

  // --- The mine: its mouths, its back wall, its timbers ---------------------------------------------
  const wallY = (x) => (mainAt(x) ?? groundAt(x));
  for (let x = IN - 2; x < OUT + 2; x += 3) {
    const y = wallY(x), d = rand() * 0.6;
    b.as('stone').add(new THREE.BoxGeometry(3.1, 22, 1.2 + d), ['#3e322a', '#463830', '#3a2e26'][Math.floor(rand() * 3)], x + 1.5, y + 3 - (x % 2), BACK - d / 2, rand() * 0.1 - 0.05);
  }
  for (let x = IN + 4; x < OUT - 2; x += 7) {
    // A pair of props and a cap across, holding up the roof of the gallery.
    const y = wallY(x) - BED, h = 7 + (Math.round(x) % 3) * 0.4;
    b.as('bark').add(new THREE.BoxGeometry(0.3, h, 0.3).translate(0, h / 2, 0), '#4a3626', x, y, BACK + 1.0);
    b.as('bark').add(new THREE.BoxGeometry(0.3, h, 0.3).translate(0, h / 2, 0), '#4a3626', x + 3.6, y, BACK + 1.0);
    b.as('bark').add(new THREE.BoxGeometry(4.3, 0.34, 0.42), '#553e2c', x + 1.8, y + h, BACK + 1.0);
  }
  // The two mouths: timber frames, the hillside round them.
  for (const [x, out] of [[IN, false], [OUT, true]]) {
    const y = wallY(x) - BED;
    for (const z of [-2.6, 2.2]) b.as('bark').add(new THREE.BoxGeometry(0.4, 4.6, 0.4).translate(0, 2.3, 0), '#5a4030', x, y, z);
    b.as('bark').add(new THREE.BoxGeometry(0.6, 0.45, 5.4), '#634632', x, y + 4.7, -0.2);
    // The cliff the rails run into: rock above the mouth, right across.
    b.as('stone').add(new THREE.BoxGeometry(5, 16, 7).translate(0, 8, 0), REDS[out ? 1 : 2], x + (out ? -2.3 : 2.3), y + 4.95, -0.4);
  }

  // --- Outside: the red canyon, before the mine and after it ------------------------------------------
  for (const [x0, x1] of [[-30, IN - 2], [OUT + 2, L.length + 30]]) {
    for (let x = x0; x < x1; x += 5) {
      const col = Math.round(x / 5), y = (mainAt(Math.min(Math.max(x, 0), L.length - 1)) ?? wallY(x)) + ((col * 0.382 + 10) % 1) * 0.9, z = -9 - ((col * 0.618 + 10) % 1) * 3;
      // (stepping back as they go up, like the canyon's terraces)
      for (let k = 0; k < 4; k++) b.as('stone').add(new THREE.BoxGeometry(5.2 + k * 0.06, 3, 3), BANDS[(k + Math.floor(x / 5)) % BANDS.length], x + 2.5, y - 2 + k * 2.9, z - k * 0.6);
    }
    for (let x = x0; x < x1; x += 6) {
      const y = (mainAt(Math.min(Math.max(x, 0), L.length - 1)) ?? wallY(x)) - BED;
      if (rand() < 0.5) cactus(b, rand, x + rand() * 3, y, -3 - rand() * 2, 0.8); else deadTree(b, rand, x + rand() * 3, y, -3.5 - rand() * 2, 0.7);
    }
  }
  // And beyond the start, the rails come from a little platform of planks.
  b.as('planks').add(new THREE.BoxGeometry(10, 0.3, 4).translate(0, -0.15, 0), '#8a6a48', -2, -BED + 0.01, 0);
  b.as('stone').add(new THREE.BoxGeometry(14, 20, 4).translate(0, -10, 0), REDS[0], -9, -BED - 0.3, -0.2);

  // --- Lanterns on posts: where she comes back to -----------------------------------------------------
  const lanterns = L.checkpoints.map((c, i) => {
    const g = new THREE.Group(), y = (mainAt(c.x) ?? c.y) - BED;
    g.position.set(c.x, y, -1.6);
    const iron = mat('#2a2826', { metalness: 0.5, roughness: 0.6 });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 6).translate(0, 1.3, 0), iron));
    g.add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.28, 6).translate(0, 3.1, 0), iron));
    const fire = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6).scale(1, 1.4, 1).translate(0, 2.8, 0), glow('#ffc060', 4));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,210,140,0.9)', 'rgba(255,160,60,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    halo.position.y = 2.8;
    halo.scale.setScalar(2.4);
    g.add(fire, halo);
    scene.add(g);
    const set = (on) => { fire.visible = halo.visible = on; };
    set(i === 0);
    return { set };
  });
  // Lamps along the galleries' walls, glowing in the dark (no light of their own: a sprite each).
  const lampMat = new THREE.SpriteMaterial({ map: softDot('rgba(255,200,120,0.85)', 'rgba(255,140,40,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending });
  for (let x = IN + 8; x < OUT - 4; x += 11) {
    const y = wallY(x) + 3.2, sp = new THREE.Sprite(lampMat);
    sp.position.set(x, y, BACK + 1.3);
    sp.scale.setScalar(1.6);
    scene.add(sp);
    b.as('plain').add(new THREE.SphereGeometry(0.1, 6, 5), '#ffd090', x, y, BACK + 1.3);
  }
  // A lamp on the cart itself, lighting the way.
  const cartLight = new THREE.PointLight('#ffc070', 0, 16, 1.2);
  scene.add(cartLight);

  // --- The secret: a short rail high in the roof, hidden behind a lip of rock ----------------------
  const hi = L.tracks.find((t) => t.high);
  let lip = null;
  if (hi) {
    lip = new THREE.Mesh(new THREE.BoxGeometry(hi.x1 - hi.x0 + 5, 10, 0.8), mat('#3e322a', { roughness: 0.95, transparent: true, opacity: 1 }));
    lip.position.set((hi.x0 + hi.x1) / 2, hi.y0 + 0.45 + 5, 1.6);
    scene.add(lip);
  }
  const secret = emberMesh('#ff5a3a');
  if (L.secret) { secret.position.set(L.secret.x, L.secret.y, 0); scene.add(secret); } else secret.visible = false;

  // --- Coins, and the end of the line -------------------------------------------------------------
  const coins = L.coins.map((c) => { const m = flameCoin(); m.position.set(c.x, c.y, 0); scene.add(m); return m; });
  const fy = L.finish.y;
  for (const z of [-RAIL_Z - 0.1, RAIL_Z + 0.1]) b.as('bark').add(new THREE.BoxGeometry(0.24, 1.1, 0.24).translate(0, 0.55, 0), '#5e4430', L.finish.x + 6, fy - BED, z);
  b.as('plain').add(new THREE.BoxGeometry(0.4, 0.4, 1.5), '#a8402a', L.finish.x + 5.8, fy + 0.5, 0);
  const dead = greatLantern(false), lit = greatLantern(true);
  for (const l of [dead, lit]) { l.scale.setScalar(0.6); l.position.set(L.finish.x + 2, fy - BED, -3); scene.add(l); }
  lit.visible = false;

  scene.add(b.mesh({}, 'mine'));

  // --- The cart she rides (its length along x) ----------------------------------------------------
  const cb = new Batch().as('plain'), W = 1.2, LEN = CART.half * 2, R = 0.2;
  cb.add(new THREE.BoxGeometry(LEN - 0.1, 0.08, W - 0.1).translate(0, 0.27, 0), '#4a3428');
  for (const side of [-1, 1]) {
    cb.add(new THREE.BoxGeometry(LEN + 0.04, 0.68, 0.09).translate(0, 0.54, side * (W / 2 - 0.035)), '#3e2e26');
    cb.add(new THREE.BoxGeometry(0.07, 0.6, W - 0.16).translate(side * (LEN / 2 - 0.035), 0.5, 0), '#6a4a3a');
    cb.add(new THREE.BoxGeometry(LEN + 0.1, 0.08, 0.15).translate(0, 0.9, side * (W / 2 - 0.03)), '#2e2a28');
  }
  for (const [wx, wz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cb.add(new THREE.CylinderGeometry(R, R, 0.1, 12).rotateX(Math.PI / 2).translate(wx * 0.5, R, wz * RAIL_Z), '#2e2a28');
  const cart = cb.mesh();
  scene.add(cart);
  const sparkMat = new THREE.SpriteMaterial({ map: softDot('rgba(255,230,150,1)', 'rgba(255,150,40,0)'), depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(sparkMat); s.scale.setScalar(0.2); scene.add(s); return s; });

  // --- Light and air: daylight outside, dark in the mine ----------------------------------------------
  let day = true, tilt = 0;
  const fogIn = new THREE.Color('#1c1410'), fogOut = new THREE.Color(), tmp = new THREE.Color();
  const look = (k) => {
    fogOut.set(day ? '#e2bc8e' : '#2c2232');
    tmp.copy(fogOut).lerp(fogIn, k);
    scene.fog.color.copy(tmp);
    scene.background.copy(tmp);
    scene.fog.near = 18 - k * 4;
    scene.fog.far = 60 - k * 22;
    hemi.color.set(day ? '#fff0dc' : '#8a86b0');
    hemi.intensity = (day ? 1.3 : 0.85) * (1 - k * 0.4);
    sun.intensity = (day ? 1.6 : 0.5) * (1 - k * 0.9);
    cartLight.intensity = 6 + k * 20;
  };
  look(0);
  return {
    scene,
    coins,
    sun,
    /** How far the cart is into the mine, 0 outside to 1 deep in (for the look of the air). */
    depth(x) { return Math.min(1, Math.max(0, (x - IN + 2) / 10, 0)) * Math.min(1, Math.max(0, (OUT + 4 - x) / 10)); },
    update(t, dt, sim) {
      const ang = sim.track ? Math.atan2(sim.track.y1 - sim.track.y0, sim.track.x1 - sim.track.x0) : Math.max(-0.5, Math.min(0.5, Math.atan2(sim.vy, sim.v) * 0.5));
      tilt += (ang - tilt) * Math.min(1, dt * 12);
      cart.position.set(sim.x, sim.y + (sim.grounded ? Math.sin(t * 23) * 0.015 : 0), 0);
      cart.rotation.z = tilt;
      cartLight.position.set(sim.x + 1.5, sim.y + 2.4, 1.6);
      sparks.forEach((sp, i) => {
        const k = (t * 3 + i / sparks.length) % 1;
        sp.visible = sim.grounded && (sim.boostT > 0 || sim.v < 7);
        sp.position.set(sim.x - 0.6 - k * 1.2, sim.y + 0.1 + k * 0.3, (i % 2 ? 1 : -1) * RAIL_Z);
      });
      look(this.depth(sim.x));
      if (lip) {
        // Up on the high rail (or nearly), the rock in front of it fades: there's the secret.
        const up = hi && sim.x > hi.x0 - 3 && sim.x < hi.x1 + 3 && sim.y > hi.y0 - 2.5;
        lip.material.opacity += ((up ? 0.18 : 1) - lip.material.opacity) * Math.min(1, dt * 6);
      }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.x;
      if (secret.visible) secret.userData.spin(t);
      if (lit.visible) lit.userData.flicker(t);
    },
    setTime(d) { day = d; look(0); return 1.0; },
    setCleared() {},
    lightCheckpoint(i) { lanterns[i]?.set(true); },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      lanterns.forEach((l, i) => l.set(i === 0));
      lit.visible = false;
      dead.visible = true;
    },
  };
}
