// The end of the story, drawn: Grandma Hazel, the First Flame in its old stone hearth at the top of
// the world, and the spark that was Flicker. Used at the crater's edge (the last fight, and what
// comes after it) and in the Volcano, where Hazel waits by the First Flame afterwards.
import * as THREE from 'three';
import { glow, softDot } from './build.js';

const lp = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 });
const part = (geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; return k; };

/**
 * Grandma Hazel: low-poly, like Wren. A long dark green skirt, a heather-purple shawl, silver hair in
 * a bun, kind brown eyes. `kneel(k)` 0..1 brings her down onto her knees, hands held out to the
 * flame; `fog(k)` 0..1 wraps her in fog to the shoulders. She faces -z.
 */
export function hazel() {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const skirt = lp('#3e5a44'), shawl = lp('#7a5a86'), skin = lp('#e8c4a8'), hair = lp('#d8d6d2'), dark = lp('#3a2a22');
  body.add(part(new THREE.CylinderGeometry(0.24, 0.42, 0.9, 8).translate(0, 0.45, 0), skirt));
  body.add(part(new THREE.CylinderGeometry(0.2, 0.25, 0.42, 8).translate(0, 1.1, 0), skirt));
  body.add(part(new THREE.ConeGeometry(0.42, 0.5, 8).translate(0, 1.18, 0), shawl)); // (the shawl, over her shoulders)
  const head = new THREE.Group();
  head.position.y = 1.48;
  body.add(head);
  head.add(part(new THREE.SphereGeometry(0.17, 8, 6), skin));
  head.add(part(new THREE.SphereGeometry(0.18, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 0.02, 0.02), hair));
  head.add(part(new THREE.SphereGeometry(0.09, 6, 5), hair, 0, 0.12, 0.14)); // (the bun)
  for (const s of [-1, 1]) head.add(part(new THREE.SphereGeometry(0.025, 5, 4), dark, s * 0.065, 0.02, -0.155));
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.26, 1.28, 0);
    a.add(part(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 6).translate(0, -0.25, 0), shawl));
    a.add(part(new THREE.SphereGeometry(0.06, 6, 4), skin, 0, -0.52, 0));
    body.add(a);
    return a;
  });
  const fogMat = new THREE.SpriteMaterial({ map: softDot('rgba(214,222,230,0.9)', 'rgba(214,222,230,0)'), depthWrite: false, transparent: true });
  const wisps = Array.from({ length: 10 }, (_, i) => { const w = new THREE.Sprite(fogMat.clone()); w.userData = { a: (i / 10) * Math.PI * 2, y: 0.2 + (i % 5) * 0.25 }; w.scale.setScalar(1.1); g.add(w); return w; });
  let kneel = 0, fog = 1;
  return {
    g, head,
    kneel(k) { kneel = k; },
    fog(k) { fog = k; },
    update(t) {
      body.position.y = -kneel * 0.42;
      body.rotation.x = kneel * 0.18;
      arms.forEach((a, i) => { a.rotation.x = -kneel * 1.1 - (1 - kneel) * 0.1; a.rotation.z = (i ? -1 : 1) * (0.15 + kneel * 0.2); });
      head.rotation.x = kneel * 0.35 + Math.sin(t * 0.8) * 0.03;
      for (const w of wisps) {
        const u = w.userData, q = u.a + t * 0.4;
        w.position.set(Math.cos(q) * 0.45, u.y + Math.sin(t + u.a) * 0.08 - kneel * 0.3, Math.sin(q) * 0.45);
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
