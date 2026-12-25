// The end of the story, drawn: Grandma Hazel, the First Flame in its old stone hearth at the top of
// the world, and the spark that was Flicker. Used at the crater's edge (the last fight, and what
// comes after it) and in the Volcano, where Hazel waits by the First Flame afterwards.
import * as THREE from 'three';
import { glow, softDot } from './build.js';

const lp = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 });
const part = (geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; return k; };

/** An open cone of cloth, rippling in folds that deepen towards the hem (like Wren's cape). */
function folded(top, bottom, height, folds, depth, segs = 20, rows = 4) {
  const g = new THREE.CylinderGeometry(top, bottom, height, segs, rows, true).translate(0, -height / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), down = -y / height, k = 1 + Math.sin(a * folds) * depth * down * down;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Grandma Hazel, low-poly and faceted like Wren, and a little taller: a long moss-green skirt in
 * folds with a brown apron over it, a cream blouse, a heather-purple knitted shawl with a fringe,
 * round wire spectacles, kind brown eyes, rosy cheeks, silver hair in a bun with a wooden pin, and
 * on a cord round her neck the old brass key that opens every lantern in the world. Her own lantern,
 * cold, on the ground beside her. `kneel(k)` 0..1 brings her down onto her knees, hands held out to
 * the flame; `fog(k)` 0..1 wraps her in fog. She faces -z.
 */
export function hazel() {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const two = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9, side: THREE.DoubleSide });
  const skirt = two('#3f5e46'), skirtDark = lp('#304a37'), apron = two('#7a5a3c'), blouse = lp('#efe8d8'), shawl = two('#7c5a8c'), shawlDark = lp('#5e4270');
  const skin = lp('#ecc6a8'), hair = new THREE.MeshStandardMaterial({ color: '#f2f4f8', emissive: '#4a5058', roughness: 0.6, flatShading: true }), hairDark = lp('#8e939c'), boot = lp('#5a3a24');
  const brass = new THREE.MeshStandardMaterial({ color: '#c09040', metalness: 0.75, roughness: 0.35, flatShading: true });
  const wire = new THREE.MeshStandardMaterial({ color: '#a8a090', metalness: 0.8, roughness: 0.3 });
  const add = (geo, m, x = 0, y = 0, z = 0, parent = body) => { const k = part(geo, m, x, y, z); parent.add(k); return k; };

  // The skirt, long, to the ground, in deep folds; a band of darker green at the hem; boot toes under it.
  add(folded(0.15, 0.36, 0.86, 7, 0.12), skirt, 0, 0.92, 0);
  add(new THREE.CylinderGeometry(0.33, 0.36, 0.07, 20, 1, true).translate(0, 0.08, 0), skirtDark);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.05, 6, 4).scale(1, 0.6, 1.5), boot, s * 0.08, 0.03, -0.3);
  // The apron over it, at the front, and its ties.
  add(new THREE.CylinderGeometry(0.158, 0.33, 0.66, 12, 3, true, Math.PI * 0.72, Math.PI * 0.56).translate(0, -0.33, 0), apron, 0, 0.9, 0);
  add(new THREE.CylinderGeometry(0.158, 0.158, 0.04, 14).translate(0, 0.92, 0), lp('#5e4228')); // (the waistband)
  add(new THREE.BoxGeometry(0.1, 0.09, 0.01).translate(0.07, 0.72, -0.255), lp('#6a4c30')); // (a pocket)
  // Bodice and blouse.
  add(new THREE.CylinderGeometry(0.13, 0.15, 0.34, 9).scale(1, 1, 0.82).translate(0, 1.1, 0), blouse);
  for (let i = 0; i < 3; i++) add(new THREE.SphereGeometry(0.009, 5, 4), lp('#8a7a60'), 0, 1.0 + i * 0.07, -0.117);
  // The shawl: round her shoulders and down to a point at her back, knitted, with a fringe.
  add(folded(0.1, 0.27, 0.26, 9, 0.08, 18, 2), shawl, 0, 1.3, 0);
  add(new THREE.ConeGeometry(0.22, 0.36, 4).rotateX(Math.PI).scale(1, 1, 0.3).translate(0, 1.08, 0.13), shawl);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; add(new THREE.BoxGeometry(0.012, 0.07, 0.012), shawlDark, Math.sin(a) * 0.285, 1.0, Math.cos(a) * 0.285); }
  for (let r = 0; r < 3; r++) add(new THREE.TorusGeometry(0.115 + r * 0.05, 0.008, 3, 18).rotateX(Math.PI / 2), shawlDark, 0, 1.27 - r * 0.07, 0); // (rows of knitting)
  add(new THREE.CylinderGeometry(0.06, 0.1, 0.06, 12), shawl, 0, 1.33, 0); // (the shawl's knitted collar, close round her neck)
  // The key, on its cord.
  add(new THREE.TorusGeometry(0.07, 0.004, 3, 14, Math.PI).rotateZ(Math.PI).rotateX(-0.35), lp('#3a2a20'), 0, 1.3, -0.07);
  const key = new THREE.Group(); key.position.set(0, 1.2, -0.135); body.add(key);
  add(new THREE.TorusGeometry(0.018, 0.006, 4, 10), brass, 0, 0, 0, key);
  add(new THREE.BoxGeometry(0.008, 0.06, 0.006).translate(0, -0.045, 0), brass, 0, 0, 0, key);
  add(new THREE.BoxGeometry(0.018, 0.01, 0.006).translate(0.01, -0.07, 0), brass, 0, 0, 0, key);

  // Arms: cream sleeves under the shawl, rolled cuffs, hands.
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.17, 1.24, 0);
    add(new THREE.CylinderGeometry(0.05, 0.045, 0.27, 7).translate(0, -0.135, 0), blouse, 0, 0, 0, a);
    add(new THREE.CylinderGeometry(0.044, 0.04, 0.22, 7).translate(0, -0.37, 0), blouse, 0, 0, 0, a);
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 7).translate(0, -0.47, 0), lp('#d4c8ae'), 0, 0, 0, a);
    add(new THREE.SphereGeometry(0.038, 7, 5).scale(0.8, 1.1, 0.6), skin, 0, -0.52, 0, a);
    body.add(a);
    return a;
  });

  // The head: a kind face, older, with spectacles; silver hair up in a bun.
  const head = new THREE.Group();
  head.position.y = 1.5;
  body.add(head);
  add(new THREE.SphereGeometry(0.1, 9, 7).scale(0.94, 1.1, 1), skin, 0, 0, 0, head);
  add(new THREE.SphereGeometry(0.047, 8, 6).scale(1.15, 0.7, 0.8), skin, 0, -0.05, -0.03, head); // (chin)
  add(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 7), skin, 0, -0.1, 0, head); // (neck)
  const white = lp('#f4efe6'), iris = lp('#5a341c'), pupil = lp('#1a100a');
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(s * 0.036, 0.008, -0.088); eye.rotation.y = -s * 0.35; head.add(eye);
    add(new THREE.SphereGeometry(0.019, 8, 6).scale(1.05, 0.66, 0.4), white, 0, 0, 0, eye);
    add(new THREE.SphereGeometry(0.011, 8, 6).scale(1, 1, 0.45), iris, 0, -0.001, -0.005, eye);
    add(new THREE.SphereGeometry(0.0055, 6, 5).scale(1, 1, 0.45), pupil, 0, -0.001, -0.008, eye);
    const brow = add(new THREE.BoxGeometry(0.034, 0.007, 0.008), hairDark, s * 0.037, 0.034, -0.093, head); brow.rotation.set(0, -s * 0.35, -s * 0.18); // (raised at the middle: kind)
    add(new THREE.SphereGeometry(0.016, 5, 4).scale(0.7, 1, 0.5), skin, s * 0.094, -0.004, 0, head); // (ears)
    add(new THREE.SphereGeometry(0.02, 6, 4).scale(1, 0.7, 0.4), lp('#e8a898'), s * 0.05, -0.03, -0.083, head); // (rosy cheeks)
    // (round wire spectacles)
    add(new THREE.TorusGeometry(0.022, 0.0028, 4, 14), wire, s * 0.037, 0.006, -0.103, head);
    add(new THREE.BoxGeometry(0.004, 0.003, 0.09).translate(0, 0, 0.045), wire, s * 0.06, 0.008, -0.1, head);
  }
  add(new THREE.BoxGeometry(0.03, 0.003, 0.004), wire, 0, 0.012, -0.106, head); // (the bridge)
  add(new THREE.ConeGeometry(0.015, 0.045, 4).rotateX(1.35).translate(0, -0.022, -0.105), skin, 0, 0, 0, head); // (nose)
  add(new THREE.TorusGeometry(0.016, 0.0035, 3, 8, Math.PI).rotateZ(Math.PI), lp('#b06a5c'), 0, -0.05, -0.093, head); // (a smile)
  // Hair: a silver cap, swept back from her face, and a big bun with a wooden pin through it.
  const cap = add(new THREE.SphereGeometry(0.112, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, 0.012, 0.004, head);
  cap.rotation.x = -0.12; // (the hairline low on her forehead, swept back)
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.05, 7, 5).scale(0.7, 1, 1.15), hair, s * 0.082, 0.02, 0.01, head); // (swept back over her ears)
  add(new THREE.SphereGeometry(0.06, 8, 5).scale(1.4, 0.45, 0.6), hair, 0, 0.088, -0.045, head); // (a soft wave at the front)
  add(new THREE.SphereGeometry(0.1, 8, 6).scale(1.03, 0.95, 0.75).translate(0, -0.015, 0.05), hair, 0, 0, 0, head);
  add(new THREE.SphereGeometry(0.06, 8, 6).scale(1, 0.85, 1), hair, 0, 0.07, 0.085, head);
  add(new THREE.TorusGeometry(0.04, 0.012, 4, 10).rotateX(0.5), hairDark, 0, 0.07, 0.085, head); // (the twist of the bun)
  add(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 4).rotateZ(1.2), lp('#7a5030'), 0, 0.09, 0.09, head);

  // Her own lantern, set down beside her, cold.
  const lan = new THREE.Group(); lan.position.set(-0.36, 0, -0.15); g.add(lan);
  add(new THREE.CylinderGeometry(0.07, 0.08, 0.03, 6).translate(0, 0.015, 0), brass, 0, 0, 0, lan);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 6, 1, true).translate(0, 0.11, 0), new THREE.MeshStandardMaterial({ color: '#c8d0c8', transparent: true, opacity: 0.35, side: THREE.DoubleSide }), 0, 0, 0, lan);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(new THREE.BoxGeometry(0.008, 0.16, 0.008).translate(0, 0.11, 0), brass, Math.sin(a) * 0.065, 0, Math.cos(a) * 0.065, lan); }
  add(new THREE.ConeGeometry(0.08, 0.07, 6).translate(0, 0.225, 0), brass, 0, 0, 0, lan);
  add(new THREE.TorusGeometry(0.035, 0.005, 4, 10), brass, 0, 0.29, 0, lan);

  const fogMat = new THREE.SpriteMaterial({ map: softDot('rgba(214,222,230,0.9)', 'rgba(214,222,230,0)'), depthWrite: false, transparent: true });
  const wisps = Array.from({ length: 14 }, (_, i) => { const w = new THREE.Sprite(fogMat.clone()); w.userData = { a: (i / 14) * Math.PI * 2, y: 0.15 + (i % 6) * 0.24 }; w.scale.setScalar(0.9); g.add(w); return w; });
  let kneel = 0, fog = 1;
  g.scale.setScalar(1.04);
  return {
    g, head,
    kneel(k) { kneel = k; },
    fog(k) { fog = k; },
    update(t) {
      body.position.y = -kneel * 0.4;
      body.rotation.x = -kneel * 0.15; // (leaning in, towards the flame)
      arms.forEach((a, i) => { a.rotation.x = kneel * 1.0 + (1 - kneel) * 0.08; a.rotation.z = (i ? 1 : -1) * (0.12 + kneel * 0.15); }); // (a little out from her sides)
      head.rotation.x = -kneel * 0.3 + Math.sin(t * 0.8) * 0.03;
      head.rotation.y = (1 - kneel) * Math.sin(t * 0.35) * 0.15; // (stood, she looks about her)
      key.rotation.z = Math.sin(t * 1.3) * 0.15;
      for (const w of wisps) {
        const u = w.userData, q = u.a + t * 0.4;
        w.position.set(Math.cos(q) * 0.38, u.y + Math.sin(t + u.a) * 0.08 - kneel * 0.3, Math.sin(q) * 0.38);
        w.material.opacity = 0.75 * fog;
        w.visible = fog > 0.01;
      }
    },
  };
}

/**
 * The First Flame, in its hearth: a great round hearth of old stones, black with soot, and in it the
 * flame. `size(k)`: 0.05 is a flame no bigger than a candle's; 1 is a blaze taller than a house.
 */
export function firstFlame() {
  const g = new THREE.Group(), stone = lp('#4a403c'), soot = lp('#241e1c');
  g.add(part(new THREE.CylinderGeometry(1.5, 1.7, 0.7, 12).translate(0, 0.35, 0), stone));
  g.add(part(new THREE.CylinderGeometry(1.25, 1.25, 0.08, 12).translate(0, 0.72, 0), soot));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.add(part(new THREE.DodecahedronGeometry(0.28, 0).scale(1, 0.7, 1), stone, Math.cos(a) * 1.45, 0.8, Math.sin(a) * 1.45)); }
  const fire = new THREE.Group();
  fire.position.y = 0.75;
  g.add(fire);
  const outer = part(new THREE.ConeGeometry(0.9, 2.6, 9).translate(0, 1.3, 0), glow('#ff8a2a', 2.2));
  const mid = part(new THREE.ConeGeometry(0.6, 2.0, 8).translate(0, 1.0, 0), glow('#ffb84a', 2.4));
  const core = part(new THREE.ConeGeometry(0.32, 1.3, 7).translate(0, 0.65, 0), glow('#fff0b0', 2.6));
  fire.add(outer, mid, core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,210,130,0.95)', 'rgba(255,140,40,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  fire.add(halo);
  const light = new THREE.PointLight('#ffa850', 0, 40, 1.3);
  light.position.y = 1.5;
  fire.add(light);
  let k = 0.05;
  return {
    g,
    size(v) { k = v; },
    get k() { return k; },
    update(t) {
      const f = Math.sin(t * 11) * 0.06 + Math.sin(t * 17.3) * 0.04, s = Math.max(0.04, k) * 1.5;
      fire.scale.set(s * (1 - f), s * (1 + f * 1.5), s * (1 - f));
      outer.rotation.y = t * 0.6; mid.rotation.y = -t * 0.8;
      halo.scale.setScalar(2.4 + f);
      halo.position.y = 0.9;
      light.intensity = 4 + k * 60;
      light.distance = 10 + k * 60;
    },
  };
}

/** The spark that is Flicker, as the story needs her: a little glowing light, `big` 0..1 as she grows. */
export function spark() {
  const g = new THREE.Group();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,236,170,1)', 'rgba(255,170,60,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glow('#fff4c8', 3));
  const light = new THREE.PointLight('#ffc070', 4, 6, 1.6);
  g.add(s, core, light);
  let big = 0;
  return { g, grow(v) { big = v; }, update(t) { const k = 1 + big * 1.4, f = 1 + Math.sin(t * 9) * 0.1; s.scale.setScalar(0.9 * k * f); core.scale.setScalar(k); light.intensity = 4 + big * 10; } };
}
