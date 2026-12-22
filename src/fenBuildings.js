// The Lantern Fen's buildings, in some detail: the ruined cottages, the ferryman's hut, Hazel's
// boathouse and the leaning bell tower. Each is built in its own frame (its front, with the door,
// facing +z) and returned as a Group, to be placed by fen.js. Only for looks: their solids are in
// fenWorld.js.
import * as THREE from 'three';
import { Batch, glow } from './build.js';

// --- Pieces ------------------------------------------------------------------------------------

/**
 * A pitched roof over a w by d building whose walls stop at y: a solid gable under it, two sloping
 * slabs that overhang, rows of shingles, and a ridge beam. `sag` drops one slope a little (an old roof).
 */
function roof(b, { w, d, h, y, over = 0.35, col = '#3c3a40', tile = '#45434a', ridge = '#2e2c30', gable = '#6f6a5e', gableKind = 'blocks', rows = 5, sag = 0, skip = [] }) {
  const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  b.as(gableKind).add(new THREE.ExtrudeGeometry(shape, { depth: d - 0.02, bevelEnabled: false }).translate(0, y, -(d - 0.02) / 2), gable);
  const th = Math.atan2(h, w / 2), s = Math.hypot(w / 2, h) + over, D = d + over * 2;
  for (const side of [-1, 1]) {
    const t = side < 0 ? th : -th, dip = side > 0 ? sag : 0;
    const cx = side * (w / 4 + (over / 2) * Math.cos(th)), cy = y + h / 2 - (over / 2) * Math.sin(th) - dip;
    const ny = Math.cos(th); // (the slope's outward normal is (side * sin, cos): up, and out to this side)
    const put = (geo, c, off) => b.add(geo.rotateZ(t).translate(cx + side * Math.sin(th) * off, cy + ny * off, 0), c);
    b.as('slate');
    put(new THREE.BoxGeometry(s, 0.14, D), col, 0.07);
    // Shingles: overlapping rows, each a little proud of the one above it.
    for (let r = 0; r < rows; r++) {
      if (skip.includes(side * (r + 1))) continue; // (a gap where some have slipped off)
      const len = s / rows + 0.12, along = -s / 2 + (r + 0.5) * (s / rows);
      const geo = new THREE.BoxGeometry(len, 0.05, D - 0.04).translate(side < 0 ? along : -along, 0, 0);
      put(geo, r % 2 ? tile : col, 0.17 + (rows - r) * 0.025);
    }
  }
  b.as('bark').add(new THREE.BoxGeometry(0.22, 0.22, D + 0.1).translate(0, y + h + 0.12, 0), ridge);
  return th;
}

/** A window on a wall: frame, dark panes, a cross of glazing bars, a sill. Built facing +z. */
function windowGeo(b, w, h, { glass = '#141816', frame = '#4a3826', lit = false, shutters = 0 } = {}) {
  const g = [];
  const add = (geo, c, kind = 'planks') => { b.as(kind); g.push(b.add(geo, c)); };
  add(new THREE.BoxGeometry(w, h, 0.03).translate(0, 0, 0.035), glass, 'plain');
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.1, h + 0.1, 0.1).translate(sx * (w / 2 + 0.03), 0, 0.085), frame);
  add(new THREE.BoxGeometry(w + 0.16, 0.1, 0.1).translate(0, h / 2 + 0.03, 0.09), frame);
  add(new THREE.BoxGeometry(w + 0.3, 0.09, 0.22).translate(0, -h / 2 - 0.07, 0.14), '#6d6a62', 'stone');
  add(new THREE.BoxGeometry(0.05, h - 0.02, 0.05).translate(0, 0, 0.09), frame);
  add(new THREE.BoxGeometry(w - 0.02, 0.05, 0.05).translate(0, 0.02, 0.095), frame);
  if (shutters) {
    // Shutters: one open against the wall, one hanging crooked from a single hinge.
    add(new THREE.BoxGeometry(w / 2, h, 0.05).translate(-w * 0.78, 0, 0.045), '#3e4a3a');
    if (shutters > 1) add(new THREE.BoxGeometry(w / 2, h, 0.05).rotateZ(-0.35).translate(w * 0.82, -0.08, 0.075), '#3a4636');
  }
  void lit;
  return g;
}
/** Places a window's pieces: on the face at (x, y, z), turned to face `yaw`. */
function window_(b, x, y, z, yaw, w, h, opts) {
  const parts = windowGeo(b, w, h, opts), m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  for (const p of parts) p.applyMatrix4(m);
}
/** A plank door with a frame and a stone lintel, built facing +z, placed like window_. */
function door(b, x, y, z, yaw, w, h, { col = '#3a2a1e', step = true } = {}) {
  const parts = [], add = (geo, c, kind) => { b.as(kind); parts.push(b.add(geo, c)); };
  add(new THREE.BoxGeometry(w + 0.08, h, 0.03).translate(0, h / 2, 0.035), '#121210', 'plain'); // the dark inside
  for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(w / 4 - 0.02, h - 0.04, 0.07).translate(-w / 2 + w / 8 + (k * w) / 4, h / 2, 0.07), k % 2 ? col : '#40301f', 'planks');
  for (const yy of [0.35, h - 0.35]) add(new THREE.BoxGeometry(w - 0.06, 0.1, 0.05).translate(0, yy, 0.14), '#2a2622', 'plain'); // iron straps
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.14, h + 0.1, 0.14).translate(sx * (w / 2 + 0.08), h / 2, 0.105), '#4a3826', 'bark');
  add(new THREE.BoxGeometry(w + 0.6, 0.28, 0.3).translate(0, h + 0.17, 0.17), '#7d786d', 'stone'); // lintel
  if (step) add(new THREE.BoxGeometry(w + 0.3, 0.16, 0.5).translate(0, -0.08, 0.32), '#6a675f', 'stone'); // step
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  for (const p of parts) p.applyMatrix4(m);
}

// --- The ruined cottages -------------------------------------------------------------------------

/**
 * A ruined fen cottage, half sunk: stone below, old plaster and timbers above, a sagging pitched
 * roof with missing shingles, a chimney. `v` (0, 1, 2) makes each a little different.
 */
export function cottage(v) {
  const g = new THREE.Group(), b = new Batch();
  const W = 4.2, D = 3.6, S = 1.7, H = 3.0; // width, depth, the stone part's height, the walls' height
  // Stone below (a darker band where the water has stood), plaster above.
  b.as('blocks').add(new THREE.BoxGeometry(W, S + 0.6, D).translate(0, (S - 0.6) / 2, 0), ['#6f6a5e', '#67645a', '#726c60'][v]);
  b.as('stone').add(new THREE.BoxGeometry(W + 0.08, 0.5, D + 0.08).translate(0, 0.45, 0), '#4f4d44'); // the waterline stain
  b.as('plain').add(new THREE.BoxGeometry(W - 0.06, H - S, D - 0.06).translate(0, S + (H - S) / 2, 0), ['#a49c86', '#9c957f', '#a8a08a'][v]);
  // Corner stones, every other one a little bigger.
  b.as('stone');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 2; k++) {
    const big = (k + (sx > 0 ? 1 : 0)) % 2, cw = big ? 0.62 : 0.42;
    b.add(new THREE.BoxGeometry(cw, 0.42, cw).translate(sx * (W / 2 - cw / 2 + 0.05), 0.95 + k * 0.45, sz * (D / 2 - cw / 2 + 0.05)), big ? '#807b6f' : '#77736a');
  }
  // Timbers on the plaster: a beam along the top of the stone, posts, and braces.
  b.as('bark');
  const tc = '#3a2c20', f = D / 2 + 0.01, e = W / 2 + 0.01;
  for (const sz of [-1, 1]) {
    b.add(new THREE.BoxGeometry(W + 0.04, 0.16, 0.1).translate(0, S + 0.06, sz * f), tc);
    b.add(new THREE.BoxGeometry(W + 0.04, 0.14, 0.1).translate(0, H - 0.05, sz * f), tc);
    for (const x of [-1.55, 1.55]) b.add(new THREE.BoxGeometry(0.14, H - S - 0.2, 0.08).translate(x, S + (H - S) / 2, sz * (f + 0.005)), tc);
    b.add(new THREE.BoxGeometry(0.12, 1.2, 0.07).rotateZ(0.75).translate(-0.85, S + 0.65, sz * (f + 0.01)), tc);
  }
  for (const sx of [-1, 1]) {
    b.add(new THREE.BoxGeometry(0.1, 0.16, D + 0.04).translate(sx * e, S + 0.06, 0), tc);
    b.add(new THREE.BoxGeometry(0.1, 1.2, 0.12).rotateX(0.75 * sx).translate(sx * (e + 0.005), S + 0.65, 0), tc);
  }
  // The door, windows (one boarded up), and an upper window in the plaster.
  door(b, 0.75, 0, D / 2 + 0.05, 0, 1.0, 1.75);
  window_(b, -1.15, 1.0, D / 2 + 0.05, 0, 0.8, 0.7, { shutters: v === 2 ? 1 : 2 });
  window_(b, 0.2, 2.45, D / 2 + 0.05, 0, 0.6, 0.5, {});
  window_(b, W / 2 + 0.05, 1.0, 0.2, Math.PI / 2, 0.8, 0.7, { shutters: 1 });
  window_(b, -W / 2 - 0.05, 1.0, -0.2, -Math.PI / 2, 0.8, 0.7, {});
  b.as('planks');
  for (const [a, yy] of [[0.4, 0.05], [-0.35, -0.1]]) b.add(new THREE.BoxGeometry(1.05, 0.14, 0.04).rotateZ(a).translate(0, yy, 0.16).rotateY(-Math.PI / 2).translate(-W / 2 - 0.05, 1.0, -0.2), '#5a4430'); // boards nailed across
  // The roof: sagging, a few shingles gone; the rafters show through the gap.
  roof(b, { w: W, d: D, h: 1.7, y: H, over: 0.4, sag: [0.12, 0.25, 0.05][v], skip: [[2, -4], [3], [-2, 4]][v], gable: '#9c957f', gableKind: 'plain' });
  b.as('bark');
  for (const z of [-0.9, 0, 0.9]) b.add(new THREE.BoxGeometry(0.1, 0.1, 2.1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 - 0.68).translate(W / 4 * 0.9, H + 0.9, z), '#2e241a');
  // Moss on the roof and the stone; a chimney at one end (broken on one cottage).
  b.as('moss');
  for (const [x, z, s] of [[-1.1, 0.8, 0.9], [1.0, -1.0, 0.7], [-0.4, -1.2, 0.6]]) b.add(new THREE.SphereGeometry(s * 0.5, 7, 5).scale(1, 0.18, 1).rotateZ(x < 0 ? 0.68 : -0.68).translate(x, H + 1.7 - Math.abs(x) * 0.81 + 0.25, z), '#4f6b3e');
  for (const [x, z] of [[-W / 2 - 0.02, 1.2], [W / 2 + 0.02, -0.9]]) b.add(new THREE.SphereGeometry(0.5, 7, 5).scale(0.15, 1, 1.2).translate(x, 0.9, z), '#4a6239');
  const ch = v === 0 ? 1.7 : 2.4;
  b.as('blocks').add(new THREE.BoxGeometry(0.7, ch + 1.2, 0.8).translate(-W / 2 + 0.55, H + (ch + 1.2) / 2 - 0.4, -0.6), '#6a655a');
  if (v) b.as('stone').add(new THREE.BoxGeometry(0.86, 0.14, 0.96).translate(-W / 2 + 0.55, H + ch + 0.27, -0.6), '#58554d');
  g.add(b.mesh({}, 'fen cottage'));
  return g;
}

// --- The ferryman's hut ----------------------------------------------------------------------------

/** A little plank hut with a porch on stilts, a lit window, a lantern by the door, nets and oars. */
export function ferryHut() {
  const g = new THREE.Group(), b = new Batch();
  const W = 3.6, D = 3.2, H = 2.6;
  // Walls: vertical boards with battens over the joins, on a low stone footing.
  b.as('stone').add(new THREE.BoxGeometry(W + 0.2, 0.5, D + 0.2).translate(0, -0.15, 0), '#5d5a52');
  b.as('planks').add(new THREE.BoxGeometry(W, H, D).translate(0, H / 2, 0), '#6b5238');
  b.as('bark');
  for (let x = -W / 2 + 0.3; x < W / 2 - 0.2; x += 0.45) for (const sz of [-1, 1]) b.add(new THREE.BoxGeometry(0.07, H - 0.1, 0.05).translate(x, H / 2, sz * (D / 2 + 0.025)), '#563f2a');
  for (let z = -D / 2 + 0.3; z < D / 2 - 0.2; z += 0.45) for (const sx of [-1, 1]) b.add(new THREE.BoxGeometry(0.05, H - 0.1, 0.07).translate(sx * (W / 2 + 0.025), H / 2, z), '#563f2a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(new THREE.BoxGeometry(0.2, H + 0.1, 0.2).translate(sx * (W / 2 + 0.04), H / 2, sz * (D / 2 + 0.04)), '#3e2d1f');
  // The roof, shingled, and a crooked stove pipe.
  roof(b, { w: W, d: D, h: 1.35, y: H, over: 0.45, col: '#4a3a2c', tile: '#56442f', ridge: '#2f241a', gable: '#6b5238', gableKind: 'planks', rows: 4, skip: [-3] });
  b.as('plain');
  b.add(new THREE.CylinderGeometry(0.13, 0.13, 1.8, 8).rotateZ(0.08).translate(1.0, H + 1.4, -0.8), '#3a3836');
  b.add(new THREE.CylinderGeometry(0.22, 0.16, 0.25, 8).translate(1.07, H + 2.35, -0.8), '#3a3836');
  // The door and the window, lit from inside (Hazel's note is in there).
  door(b, -0.6, 0.1, D / 2 + 0.05, 0, 1.0, 1.9, { col: '#4a3523', step: false }); // (the porch is its step)
  window_(b, 0.95, 1.55, D / 2 + 0.05, 0, 0.75, 0.6, { glass: '#e8b050', shutters: 1 });
  window_(b, W / 2 + 0.05, 1.55, 0, Math.PI / 2, 0.6, 0.5, { glass: '#d89a40' });
  // A porch deck out front on stilts, with a rail.
  b.as('planks');
  for (let k = 0; k < 7; k++) b.add(new THREE.BoxGeometry(0.4, 0.1, 1.5).translate(-W / 2 + 0.25 + k * 0.52, 0.06, D / 2 + 0.95), k % 2 ? '#7a5c3e' : '#6e5236');
  b.as('bark');
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) {
    b.add(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 6).translate(x, -0.6, D / 2 + 1.6), '#3e2d1f');
    b.add(new THREE.BoxGeometry(0.1, 0.9, 0.1).translate(x, 0.55, D / 2 + 1.6), '#4a3826');
  }
  b.add(new THREE.BoxGeometry(1.6, 0.08, 0.08).translate(W / 2 - 0.9, 0.95, D / 2 + 1.6), '#4a3826');
  // A bracket by the door, for the lantern (the lantern itself glows: see below).
  b.add(new THREE.BoxGeometry(0.06, 0.06, 0.45).translate(-1.35, 2.15, D / 2 + 0.25), '#2a2622');
  // A fishing net hung on the side wall, oars leaning, a barrel and a coil of rope.
  b.as('plain');
  for (let k = 0; k < 6; k++) b.add(new THREE.BoxGeometry(0.02, 1.4, 0.02).rotateX(0.05).translate(0, 0, 0).translate(-W / 2 - 0.07, 1.4, -1.1 + k * 0.22), '#8a8470');
  for (let k = 0; k < 6; k++) b.add(new THREE.BoxGeometry(0.02, 0.02, 1.15).translate(-W / 2 - 0.08, 0.8 + k * 0.24, -0.55), '#8a8470');
  b.as('bark');
  for (const [z, a] of [[0.7, 0.25], [1.0, 0.3]]) b.add(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 5).rotateX(a).translate(W / 2 + 0.3, 1.1, z), '#7a5a38');
  b.add(new THREE.BoxGeometry(0.22, 0.05, 0.5).translate(W / 2 + 0.3, 0.05, 0.4), '#7a5a38');
  b.as('planks').add(new THREE.CylinderGeometry(0.33, 0.3, 0.75, 10).translate(W / 2 + 0.45, 0.37, -0.9), '#5e4630');
  b.as('plain').add(new THREE.TorusGeometry(0.3, 0.07, 5, 12).rotateX(Math.PI / 2).translate(-W / 2 + 0.55, 0.16, D / 2 + 1.05), '#a89870');
  g.add(b.mesh({}, 'hut'));
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), glow('#ffb860', 2.6));
  lamp.position.set(-1.35, 1.92, D / 2 + 0.45);
  g.add(lamp);
  return g;
}

// --- Hazel's boathouse -------------------------------------------------------------------------------

/** A big plank boathouse on the water's edge: braced double doors, chained shut, and a little cupola. */
export function boathouse() {
  const g = new THREE.Group(), b = new Batch();
  const W = 6.4, D = 4.4, H = 3.6;
  b.as('planks').add(new THREE.BoxGeometry(W, H, D).translate(0, H / 2, 0), '#5d4a36');
  b.as('bark');
  for (let x = -W / 2 + 0.35; x < W / 2 - 0.25; x += 0.5) if (Math.abs(x) > 1.6) b.add(new THREE.BoxGeometry(0.08, H - 0.1, 0.05).translate(x, H / 2, D / 2 + 0.025), '#4a3a2a');
  for (let x = -W / 2 + 0.35; x < W / 2 - 0.25; x += 0.5) b.add(new THREE.BoxGeometry(0.08, H - 0.1, 0.05).translate(x, H / 2, -D / 2 - 0.025), '#4a3a2a');
  for (let z = -D / 2 + 0.35; z < D / 2 - 0.25; z += 0.5) for (const sx of [-1, 1]) b.add(new THREE.BoxGeometry(0.05, H - 0.1, 0.08).translate(sx * (W / 2 + 0.025), H / 2, z), '#4a3a2a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(new THREE.BoxGeometry(0.26, H + 0.1, 0.26).translate(sx * (W / 2 + 0.05), H / 2, sz * (D / 2 + 0.05)), '#3a2c20');
  // The big doors: two leaves of planks, each with a Z brace, hung on hinges at the sides so they
  // can swing open; and the frame round them. Behind them, the dark inside.
  const dw = 2.8, dh = 2.7, front = D / 2 + 0.06;
  const leaves = [-1, 1].map((sx) => {
    const lb = new Batch(), hinge = new THREE.Group();
    hinge.position.set(sx * dw / 2, 0, front);
    lb.as('planks');
    for (let k = 0; k < 4; k++) lb.add(new THREE.BoxGeometry(dw / 8 - 0.02, dh, 0.08).translate(-sx * (dw / 16 + (k * dw) / 8), dh / 2, 0), k % 2 ? '#4a3828' : '#3e2f22');
    lb.as('bark');
    for (const y of [0.35, dh - 0.35]) lb.add(new THREE.BoxGeometry(dw / 2 - 0.1, 0.16, 0.06).translate(-sx * dw / 4, y, 0.07), '#33271c');
    lb.add(new THREE.BoxGeometry(0.14, Math.hypot(dw / 2 - 0.2, dh - 0.7), 0.05).rotateZ(sx * Math.atan2(dw / 2 - 0.2, dh - 0.7)).translate(-sx * dw / 4, dh / 2, 0.075), '#33271c');
    lb.as('plain');
    for (const y of [0.35, dh - 0.35]) lb.add(new THREE.BoxGeometry(0.3, 0.1, 0.04).translate(-sx * 0.15, y, 0.12), '#2a2622'); // hinges
    hinge.add(lb.mesh({}, 'boathouse door'));
    g.add(hinge);
    return { hinge, sx };
  });
  const inside = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.02).translate(0, dh / 2, D / 2 + 0.015), new THREE.MeshBasicMaterial({ color: '#0d0b09' }));
  g.add(inside);
  b.as('bark');
  b.add(new THREE.BoxGeometry(dw + 0.5, 0.22, 0.2).translate(0, dh + 0.13, front + 0.02), '#3a2c20');
  for (const sx of [-1, 1]) b.add(new THREE.BoxGeometry(0.2, dh + 0.2, 0.2).translate(sx * (dw / 2 + 0.12), dh / 2, front + 0.02), '#3a2c20');
  // Chains across the doors, and the padlock: they fall away when the boathouse opens.
  const cb = new Batch().as('plain');
  for (const [a, z] of [[0.5, 0.16], [-0.5, 0.2]]) for (let k = -6; k <= 6; k++) cb.add(new THREE.TorusGeometry(0.07, 0.022, 4, 8).rotateY(k % 2 ? Math.PI / 2 : 0).translate(k * 0.13, 0, 0).rotateZ(a).translate(0, 1.4, front + z), '#5c5c5e');
  cb.add(new THREE.BoxGeometry(0.4, 0.45, 0.16).translate(0, 1.32, front + 0.3), '#8a7a4a');
  cb.add(new THREE.TorusGeometry(0.13, 0.04, 5, 10, Math.PI).translate(0, 1.55, front + 0.3), '#6a6a6a');
  const chains = cb.mesh({}, 'boathouse chains');
  g.add(chains);
  // Hazel's Boots, on an old crate just inside the doors, glowing faintly.
  const boots = new THREE.Group();
  boots.position.set(0, 0, D / 2 + 0.55);
  const crate = new Batch().as('planks');
  crate.add(new THREE.BoxGeometry(0.9, 0.5, 0.7).translate(0, 0.25, 0), '#6e5236');
  crate.as('bark').add(new THREE.BoxGeometry(0.94, 0.08, 0.74).translate(0, 0.48, 0), '#4a3826'); // (its lid)
  boots.add(crate.mesh({}, 'boots crate'));
  const pair = new THREE.Group();
  pair.position.y = 0.52;
  const leather = new THREE.MeshStandardMaterial({ color: '#7a4a26', roughness: 0.6, emissive: '#ff9a3a', emissiveIntensity: 0.25 });
  const trim = new THREE.MeshStandardMaterial({ color: '#d8a640', metalness: 0.7, roughness: 0.3, emissive: '#ffb050', emissiveIntensity: 0.6 });
  for (const sx of [-1, 1]) {
    const boot = new THREE.Group();
    boot.position.x = sx * 0.17;
    boot.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.2).translate(0, 0.21, 0), leather));
    boot.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.34).translate(0, 0.07, 0.07), leather));
    boot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10).translate(0, 0.42, 0), trim));
    boot.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.36).translate(0, 0.02, 0.07), trim));
    for (const y of [0.18, 0.3]) boot.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03).translate(sx * 0.08, y, 0.11), trim)); // buckles
    pair.add(boot);
  }
  boots.add(pair);
  const shine = new THREE.PointLight('#ffb060', 3, 4, 1.6);
  shine.position.y = 1.2;
  boots.add(shine);
  boots.visible = false;
  g.add(boots);
  g.userData = {
    /** Swings the doors open (0 shut, 1 wide open) and lets the chains fall away. */
    open(k) {
      for (const l of leaves) l.hinge.rotation.y = l.sx * k * 1.9;
      chains.visible = k <= 0;
    },
    /** Shows the crate, and the Boots on it unless she has taken them. */
    showBoots(waiting) { boots.visible = true; pair.visible = waiting; shine.visible = waiting; },
    /** She takes the Boots: hands over their model (for the flight to her feet), and the crate's glow goes out. */
    takeOff() { shine.visible = false; return pair; },
    /** Turns the boots slowly while they wait on their crate. */
    update(t) { pair.rotation.y = Math.sin(t * 0.8) * 0.4; pair.position.y = 0.53 + Math.sin(t * 2) * 0.02; },
  };
  // The roof, and a little cupola with a fish for a weathervane.
  roof(b, { w: W, d: D, h: 2.1, y: H, over: 0.5, col: '#3a3e3c', tile: '#434846', ridge: '#2a2c2c', gable: '#5d4a36', gableKind: 'planks', rows: 6, skip: [4] });
  b.as('planks').add(new THREE.BoxGeometry(0.9, 0.8, 0.9).translate(0.8, H + 2.4, 0), '#5d4a36');
  b.as('slate').add(new THREE.ConeGeometry(0.85, 0.7, 4).rotateY(Math.PI / 4).translate(0.8, H + 3.15, 0), '#3a3e3c');
  b.as('plain');
  b.add(new THREE.BoxGeometry(0.5, 0.3, 0.06).translate(0, 0, 0.02).translate(0.8, H + 3.25, -0.5), '#141614'); // (a louvre: dark)
  b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5).translate(0.8, H + 3.9, 0), '#2a2a2a');
  b.add(new THREE.ConeGeometry(0.16, 0.55, 3).rotateZ(Math.PI / 2).scale(1, 1, 0.3).translate(0.75, H + 4.25, 0), '#3a3a3a');
  b.add(new THREE.ConeGeometry(0.12, 0.2, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.3).translate(1.12, H + 4.25, 0), '#3a3a3a');
  // A sign over the doors: a carved boat.
  b.as('planks').add(new THREE.BoxGeometry(1.4, 0.5, 0.08).translate(0, dh + 0.62, front), '#6e563c');
  b.as('plain').add(new THREE.CylinderGeometry(0.42, 0.25, 0.16, 3, 1).rotateZ(Math.PI).scale(1.3, 1, 0.2).translate(0, dh + 0.62, front + 0.05), '#d8c9a0');
  // Pilings out front, crates and rope.
  b.as('bark');
  for (const x of [-2.6, -1.8, 1.8, 2.6]) b.add(new THREE.CylinderGeometry(0.13, 0.15, 3.2, 6).translate(x, -0.2, D / 2 + 1.8 + (x > 0 ? 0.2 : 0)), '#33281e');
  b.as('planks');
  b.add(new THREE.BoxGeometry(0.8, 0.7, 0.8).translate(W / 2 - 0.5, 0.35, D / 2 + 0.75), '#6e5236');
  b.add(new THREE.BoxGeometry(0.6, 0.5, 0.6).rotateY(0.4).translate(W / 2 - 0.55, 0.95, D / 2 + 0.75), '#7a5c3e');
  b.as('plain').add(new THREE.TorusGeometry(0.32, 0.08, 5, 12).rotateX(Math.PI / 2).translate(-W / 2 + 0.7, 0.1, D / 2 + 0.8), '#a89870');
  g.add(b.mesh({}, 'boathouse'));
  return g;
}

// --- The bell tower ---------------------------------------------------------------------------------

/** An arch-topped opening (dark), with a stone surround, facing +z: placed by `put`. */
function arch(b, put, w, h, y, z, dark = '#161412') {
  b.as('plain');
  put(new THREE.BoxGeometry(w, h - w / 2, 0.04).translate(0, y + (h - w / 2) / 2, z + 0.02), dark);
  put(new THREE.CylinderGeometry(w / 2, w / 2, 0.04, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, y + h - w / 2, z + 0.02), dark);
  b.as('stone');
  put(new THREE.TorusGeometry(w / 2 + 0.1, 0.1, 4, 12, Math.PI).translate(0, y + h - w / 2, z + 0.05), '#8a857a');
  for (const sx of [-1, 1]) put(new THREE.BoxGeometry(0.2, h - w / 2, 0.12).translate(sx * (w / 2 + 0.1), y + (h - w / 2) / 2, z + 0.05), '#8a857a');
  put(new THREE.BoxGeometry(w + 0.5, 0.14, 0.26).translate(0, y - 0.04, z + 0.18), '#7d786d');
}

/**
 * The leaning bell tower: a stone shaft with buttresses at the corners, bands of stone, arched
 * windows and a stopped clock, an open belfry with its bell, and a tall slate spire.
 */
export function bellTower() {
  const g = new THREE.Group(), b = new Batch();
  const W = 5, T = 15, h = W / 2;
  b.as('blocks').add(new THREE.BoxGeometry(W, T, W).translate(0, T / 2, 0), '#6b685f');
  b.as('stone').add(new THREE.BoxGeometry(W + 0.5, 1.2, W + 0.5).translate(0, 0.4, 0), '#5a574f'); // the plinth (and the water's stain)
  for (const y of [5.2, 10.2, T - 0.3]) b.add(new THREE.BoxGeometry(W + 0.24, 0.3, W + 0.24).translate(0, y, 0), '#7d786d'); // bands
  // Stepped buttresses at each corner.
  b.as('blocks');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (const [hh, out, foot] of [[9, 0.55, 0.3], [5.5, 0.85, 0.6]]) b.add(new THREE.BoxGeometry(0.9 + out * 0.4, hh + foot, 0.9 + out * 0.4).translate(sx * (h + out * 0.25 - 0.2), (hh - foot) / 2, sz * (h + out * 0.25 - 0.2)), out > 0.6 ? '#646158' : '#6f6c63');
    b.as('stone').add(new THREE.BoxGeometry(1.0, 0.35, 1.0).rotateZ(sx * 0.5).translate(sx * (h + 0.2), 9.1, sz * (h + 0.2)), '#7d786d');
    b.as('blocks');
  }
  // Each face: arched windows, and the door (front) or the clock (front, higher up).
  for (let face = 0; face < 4; face++) {
    const yaw = (face * Math.PI) / 2, m = new THREE.Matrix4().makeRotationY(yaw);
    const put = (geo, c) => b.add(geo.applyMatrix4(m), c);
    if (face === 0) {
      arch(b, put, 1.5, 2.8, 1.2, h + 0.01);
      b.as('planks');
      for (let k = 0; k < 3; k++) put(new THREE.BoxGeometry(0.46, 2.3, 0.07).translate(0.23 + k * 0.46, 0, 0).rotateY(-1.1).translate(-0.75, 2.37, h + 0.08), k % 2 ? '#3e2e20' : '#46331f'); // the door, swung open
      // The clock: a pale face, stopped at ten to twelve.
      b.as('stone');
      put(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 20).rotateX(Math.PI / 2).translate(0, 12.4, h + 0.06), '#7d786d');
      b.as('plain');
      put(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 20).rotateX(Math.PI / 2).translate(0, 12.4, h + 0.13), '#cfc6a8');
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; put(new THREE.BoxGeometry(0.05, 0.14, 0.03).rotateZ(-a).translate(Math.sin(a) * 0.62, 12.4 + Math.cos(a) * 0.62, h + 0.17), '#2a2622'); }
      put(new THREE.BoxGeometry(0.06, 0.55, 0.03).translate(0, 0.27, 0).rotateZ(0.52).translate(0, 12.4, h + 0.19), '#1e1c1a');
      put(new THREE.BoxGeometry(0.06, 0.4, 0.03).translate(0, 0.2, 0).rotateZ(-0.0).translate(0, 12.4, h + 0.2), '#1e1c1a');
      arch(b, put, 0.8, 1.6, 6.6, h + 0.01);
    } else {
      arch(b, put, 0.8, 1.6, 6.6, h + 0.01);
      arch(b, put, 0.8, 1.6, 11.4, h + 0.01);
    }
    // Cracks, and ivy climbing (thickest round the back and the north).
    b.as('plain');
    put(new THREE.BoxGeometry(0.05, 1.6, 0.03).rotateZ(0.3).translate(face % 2 ? 1.2 : -1.4, 3.4 + face, h + 0.02), '#2c2a26');
    b.as('leaves');
    if (face !== 0) for (let k = 0; k < 6 + face * 2; k++) {
      const x = -1.6 + ((k * 0.73 + face) % 3.2), y = 1.5 + k * 0.9 * (face === 2 ? 1.2 : 0.7);
      put(new THREE.SphereGeometry(0.45 + (k % 3) * 0.12, 6, 5).scale(1, 1.1, 0.22).translate(x, y, h + 0.06 + (k % 2) * 0.02), ['#3c5a34', '#466a3a', '#34502e'][k % 3]);
    }
  }
  // The belfry: four corner piers with arches between them, a low wall, the bell on its beam.
  b.as('blocks');
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(new THREE.BoxGeometry(1, 3.2, 1).translate(x * 2, T + 1.6, z * 2), '#76726a');
  for (let face = 0; face < 4; face++) {
    const m = new THREE.Matrix4().makeRotationY((face * Math.PI) / 2);
    b.as('stone').add(new THREE.BoxGeometry(3.04, 0.55, 0.4).translate(0, T + 0.28, 2.2).applyMatrix4(m), '#6f6b62'); // the low wall
    b.add(new THREE.TorusGeometry(1.5, 0.22, 4, 12, Math.PI).translate(0, T + 1.75, 2.2).applyMatrix4(m), '#7a766c'); // the arch over it
  }
  b.as('stone').add(new THREE.BoxGeometry(W + 0.6, 0.35, W + 0.6).translate(0, T + 3.35, 0), '#7d786d'); // the cornice
  b.as('bark').add(new THREE.BoxGeometry(4.4, 0.3, 0.35).translate(0, T + 2.8, 0), '#3e2d1f'); // the bell's beam
  b.add(new THREE.BoxGeometry(1.2, 0.35, 0.4).translate(0, T + 2.45, 0), '#4a3826'); // its yoke
  // The spire: steep slate, flared at the eaves, a finial and a weathercock.
  b.as('slate');
  b.add(new THREE.ConeGeometry(3.9, 1.2, 4, 1, true).rotateY(Math.PI / 4).translate(0, T + 4.05, 0), '#36343a');
  b.add(new THREE.ConeGeometry(3.2, 6.5, 4).rotateY(Math.PI / 4).translate(0, T + 6.7, 0), '#3c3a40');
  b.as('plain');
  // Slates gone, here and there: dark patches lying on the spire's faces.
  const lean = Math.atan2(3.2 * Math.SQRT1_2, 6.5);
  for (const [face, up, x] of [[1, 2.2, 0.3], [2, 3.4, -0.2], [3, 1.6, 0.4], [3, 3.9, -0.3]]) {
    const out = 3.2 * Math.SQRT1_2 * (1 - up / 6.5) + 0.03;
    b.add(new THREE.BoxGeometry(0.45, 0.35, 0.04).rotateX(-lean).translate(x, T + 3.45 + up, out).rotateY((face * Math.PI) / 2), '#222024');
  }
  b.add(new THREE.CylinderGeometry(0.05, 0.08, 1.6, 6).translate(0, T + 10.6, 0), '#2a2622');
  b.add(new THREE.SphereGeometry(0.16, 8, 6).translate(0, T + 10.4, 0), '#6a5a3a');
  b.add(new THREE.ConeGeometry(0.2, 0.7, 4).rotateZ(Math.PI / 2).scale(1, 1, 0.25).translate(0.1, T + 11.2, 0), '#2a2622');
  b.add(new THREE.BoxGeometry(0.6, 0.04, 0.04).translate(0, T + 10.95, 0), '#2a2622');
  b.add(new THREE.BoxGeometry(0.04, 0.04, 0.6).translate(0, T + 10.95, 0.02), '#2a2622');
  g.add(b.mesh({ side: THREE.DoubleSide }, 'bell tower'));
  // The bell itself, green with age.
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.15, 1.5, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#7a7a4a', metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide }));
  bell.position.y = T + 1.6;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), bell.material);
  crown.position.y = T + 2.35;
  g.add(bell, crown);
  return g;
}
