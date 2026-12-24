// Wren: crimson hooded cloak, mustard scarf, chunky boots, and Grandma Hazel's
// lantern glowing on her back. Built from simple shapes. She faces +z.
import * as THREE from 'three';
import { mat, glow, softDot } from './build.js';

const CRIMSON = '#a31f2b', LINING = '#5e1018', SKIN = '#f1c9a5', HAIR = '#6b4326', HAIR_DARK = '#553419', SCARF = '#d9a23a';
const GOLD = '#c99a3c', EYES = '#6a3e1e';
const BOOT = '#4d3220', TUNIC = '#3a3f52', BRASS = '#b8873a';
const TAIL = 6, LINK = 0.13; // scarf pieces

/** An open cone of cloth, its surface rippling in soft folds that deepen towards the hem. */
function folded(top, bottom, height, from, span, folds, depth) {
  const g = new THREE.CylinderGeometry(top, bottom, height, 48, 6, true, from, span).translate(0, -height / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), down = -y / height; // 0 at the top, 1 at the hem
    const k = 1 + Math.sin(a * folds) * depth * down * down;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** A wavy lock of hair along the given points (x, y, z), thinning to a soft point. */
function lock(pts, r, waves = 3, phase = 0) {
  const base = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
  const wavy = [];
  for (let i = 0; i <= 16; i++) {
    const k = i / 16, q = base.getPoint(k), out = new THREE.Vector3(q.x, 0, q.z).normalize();
    wavy.push(q.addScaledVector(out, Math.sin(k * Math.PI * waves + phase) * 0.032 * Math.min(1, k * 2.5)));
  }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wavy), 32, r, 7);
  const p = g.attributes.position, c = new THREE.Vector3(), ring = 8; // (TubeGeometry: radial + 1 vertices a ring)
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / ring) / 32, mid = g.parameters.path.getPoint(t);
    c.set(p.getX(i), p.getY(i), p.getZ(i)).sub(mid).multiplyScalar(1 - t * t * 0.75).add(mid);
    p.setXYZ(i, c.x, c.y, c.z);
  }
  g.computeVertexNormals();
  return g;
}

/** A thin tube along points, for stitched trim. */
const trimTube = (pts, r = 0.008) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, r, 5);

export class Wren {
  constructor() {
    const root = (this.root = new THREE.Group());
    const body = (this.body = new THREE.Group()); // squashes and bobs
    root.add(body);
    const cloth = mat(CRIMSON, { side: THREE.DoubleSide, roughness: 0.9, emissive: '#5a0a12', emissiveIntensity: 0.35 });

    // Legs, pivoting at the hips.
    this.bootParts = [];
    this.legs = [-1, 1].map((side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.1, 0.6, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.42, 8).translate(0, -0.21, 0), mat('#2d2626'));
      // A proper boot: a leather shaft, a rounded toe, a dark sole and heel, a turned-down cuff,
      // laces up the front and a buckled strap round the ankle.
      const leather = mat(BOOT, { roughness: 0.65 }), trim = mat('#6b4a2e', { roughness: 0.7 }), brass = mat(BRASS, { metalness: 0.7, roughness: 0.35 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.085, 0.2, 12).translate(0, -0.5, 0), leather);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.092, 0.07, 12).translate(0, -0.41, 0), trim);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8).scale(1, 0.62, 1.45).translate(0, -0.56, 0.07), leather);
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.09, 0.03, 12).translate(0, -0.54, 0), trim);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.035, 0.27).translate(0, -0.61, 0.05), mat('#2a1c14', { roughness: 0.9 }));
      const heel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.07).translate(0, -0.6, -0.06), mat('#2a1c14', { roughness: 0.9 }));
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.032, 0.012).translate(side * 0.05, -0.54, 0.075), brass);
      hip.add(leg, shaft, cuff, toe, strap, sole, heel, buckle);
      for (let k = 0; k < 3; k++) hip.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.008).rotateZ((k % 2 ? 1 : -1) * 0.35).translate(0, -0.44 - k * 0.04, 0.086), mat('#d8c8a8')));
      this.bootParts.push(shaft, cuff, toe, strap, toe, buckle); // (in pairs, leather then trim, for setBoots)
      body.add(hip);
      return hip;
    });

    // Tunic under the cloak.
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.26, 0.5, 12).translate(0, 0.82, 0), mat(TUNIC)));

    // A leather belt with a brass buckle, and a satchel on a strap.
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.06, 14).translate(0, 0.72, 0), mat('#5a3a22')));
    body.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.02).translate(0, 0.72, 0.212), mat(BRASS, { metalness: 0.7, roughness: 0.35 })));
    const satchel = new THREE.Group();
    satchel.position.set(0.25, 0.68, 0.04);
    satchel.rotation.y = 0.25;
    satchel.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.17, 0.2), mat('#7a5232')));
    satchel.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.21).translate(0, 0.055, 0), mat('#5f3e24')));
    body.add(satchel);
    body.add(new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.012, 4, 24, Math.PI * 0.9).rotateZ(Math.PI * 0.65).rotateY(0.15).translate(0.02, 0.95, 0.03), mat('#5f3e24')));

    // The cloak: a flared cone, open at the front, that billows when she runs.
    this.cloak = new THREE.Group();
    this.cloak.position.y = 1.18;
    const OPEN = 0.16 * Math.PI, FOLDS = 11, DEPTH = 0.09; // (open down the front, so her tunic shows)
    const cone = folded(0.19, 0.4, 0.78, OPEN, Math.PI * 2 - 2 * OPEN, FOLDS, DEPTH);
    this.cloak.add(new THREE.Mesh(cone, cloth));
    const lining = new THREE.Mesh(cone.clone().scale(0.97, 1, 0.97), mat(LINING, { side: THREE.BackSide }));
    this.cloak.add(lining);
    // (a band of gold stitching round the hem, and down the open front edges)
    const hem = folded(0.395, 0.405, 0.05, OPEN, Math.PI * 2 - 2 * OPEN, FOLDS, DEPTH * 0.9).translate(0, -0.73, 0);
    this.cloak.add(new THREE.Mesh(hem.scale(1.006, 1, 1.006), mat(GOLD, { side: THREE.DoubleSide, metalness: 0.3, roughness: 0.55 })));
    for (const a of [OPEN, -OPEN]) {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, rr = (0.19 + 0.21 * t) * (1 + Math.sin(a * FOLDS) * DEPTH * t * t) + 0.004;
        pts.push(new THREE.Vector3(Math.sin(a) * rr, -0.78 * t, Math.cos(a) * rr));
      }
      this.cloak.add(new THREE.Mesh(trimTube(pts), mat(GOLD, { metalness: 0.3, roughness: 0.55 })));
    }
    body.add(this.cloak);
    body.add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10).scale(1.05, 0.62, 0.9).translate(0, 1.15, 0), cloth)); // shoulders
    // The clasp at her throat: a round brass brooch with a red stone.
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 14).rotateX(Math.PI / 2).translate(0, 1.13, 0.165), mat(BRASS, { metalness: 0.75, roughness: 0.3 })));
    body.add(new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8).translate(0, 1.13, 0.175), glow('#d8303a', 0.6)));

    // Arms, swinging from the shoulders.
    this.arms = [-1, 1].map((side) => {
      const sh = new THREE.Group();
      sh.position.set(side * 0.2, 1.13, 0);
      sh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.42, 8).translate(0, -0.21, 0), cloth));
      sh.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6).translate(0, -0.45, 0), mat(SKIN)));
      sh.rotation.z = side * 0.12;
      body.add(sh);
      return sh;
    });

    // Head, hair and hood.
    const head = (this.head = new THREE.Group());
    head.position.y = 1.31;
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat(SKIN, { roughness: 0.7 })));
    const hair = mat(HAIR, { roughness: 0.55 }), hairDark = mat(HAIR_DARK, { roughness: 0.6 });
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.158, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.42).translate(0, 0.012, -0.01), hair));
    // Her face: big brown eyes with a glint in them, brows, a small nose, a smile, freckles.
    const white = mat('#fbf6ee', { roughness: 0.3 }), iris = mat(EYES, { roughness: 0.25 }), pupil = mat('#1a100a', { roughness: 0.2 }), shine = mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(side * 0.056, 0.002, 0.128);
      eye.rotation.y = side * 0.32;
      eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10).scale(1, 1.12, 0.55), white));
      eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10).scale(1, 1.1, 0.5).translate(0, -0.002, 0.012), iris));
      eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8).scale(1, 1.1, 0.5).translate(0, -0.002, 0.019), pupil));
      eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 5).translate(-side * 0.007, 0.009, 0.023), shine));
      head.add(eye);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.008, 0.01), hairDark);
      brow.position.set(side * 0.057, 0.048, 0.137);
      brow.rotation.set(-0.2, side * 0.3, side * -0.12);
      head.add(brow);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 6).scale(1, 0.55, 0.22).translate(side * 0.084, -0.045, 0.124), mat('#f2ad9a', { roughness: 0.8 }))); // rosy cheeks
      for (let k = 0; k < 3; k++) head.add(new THREE.Mesh(new THREE.SphereGeometry(0.0035, 5, 4), mat('#c68866')).translateX(side * (0.024 + k * 0.012)).translateY(-0.022 - (k % 2) * 0.008).translateZ(0.146 - k * 0.006)); // freckles
    }
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6).scale(1, 0.9, 1.1).translate(0, -0.03, 0.148), mat('#eab695'))); // nose
    head.add(new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0045, 5, 12, Math.PI * 0.8).rotateZ(Math.PI * 1.1).translate(0, -0.066, 0.138), mat('#b85a52'))); // a small smile
    // Hair: a soft fringe across her forehead, and long wavy brown hair spilling out of the hood
    // over her shoulders and down her back.
    // (the fringe: swept across from a parting on her left)
    for (let k = 0; k < 5; k++) {
      const a = -0.75 + k * 0.38;
      const strand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 6).scale(1.2, 0.42, 0.5), k % 2 ? hairDark : hair);
      strand.position.set(Math.sin(a) * 0.128, 0.083 - Math.abs(a) * 0.02, Math.cos(a) * 0.128);
      strand.rotation.set(-0.35, a, -0.35);
      head.add(strand);
    }
    for (const side of [-1, 1]) {
      // In front: out from under the hood, over her shoulders and down the front of the cloak.
      head.add(new THREE.Mesh(lock([[side * 0.12, 0.0, 0.07], [side * 0.18, -0.13, 0.15], [side * 0.22, -0.28, 0.22], [side * 0.23, -0.45, 0.26], [side * 0.235, -0.6, 0.29]], 0.027, 3, 0), hair));
      head.add(new THREE.Mesh(lock([[side * 0.11, 0.01, 0.09], [side * 0.15, -0.12, 0.2], [side * 0.18, -0.27, 0.26], [side * 0.19, -0.42, 0.3], [side * 0.19, -0.52, 0.32]], 0.021, 4, 2.6), hairDark));
      head.add(new THREE.Mesh(lock([[side * 0.135, -0.02, 0.02], [side * 0.21, -0.14, 0.08], [side * 0.26, -0.3, 0.13], [side * 0.28, -0.46, 0.15], [side * 0.29, -0.56, 0.16]], 0.026, 3.5, 1.4), hair));
      // Behind: spilling down her back either side of the lantern.
      head.add(new THREE.Mesh(lock([[side * 0.12, 0.0, -0.1], [side * 0.2, -0.14, -0.17], [side * 0.24, -0.32, -0.21], [side * 0.25, -0.52, -0.22], [side * 0.25, -0.68, -0.22]], 0.04, 3, 0.7), hair));
      head.add(new THREE.Mesh(lock([[side * 0.07, 0.0, -0.14], [side * 0.15, -0.16, -0.24], [side * 0.18, -0.34, -0.3], [side * 0.19, -0.5, -0.33], [side * 0.2, -0.62, -0.34]], 0.034, 2.5, 2.2), hairDark));
    }
    // Hood: a shell around the head, open at the front, with a soft point at the back.
    const hood = new THREE.SphereGeometry(0.2, 18, 12, Math.PI * 0.5 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.68);
    head.add(new THREE.Mesh(hood, cloth));
    // (a gold-stitched edge round the hood's opening)
    const rimPts = [];
    for (const [phi, from, to] of [[Math.PI * 0.5 + 0.95, 0.68, 0.02], [Math.PI * 0.5 - 0.95, 0.02, 0.68]]) {
      for (let i = 0; i <= 8; i++) {
        const th = (from + (to - from) * (i / 8)) * Math.PI;
        rimPts.push(new THREE.Vector3(-0.203 * Math.cos(phi) * Math.sin(th), 0.203 * Math.cos(th), 0.203 * Math.sin(phi) * Math.sin(th)));
      }
    }
    head.add(new THREE.Mesh(trimTube(rimPts, 0.007), mat(GOLD, { metalness: 0.3, roughness: 0.55 })));
    head.add(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 8).rotateX(-2.1).translate(0, 0.08, -0.2), cloth));
    body.add(head);

    // Scarf: a wrap at the neck. The tail is simulated, so it lives in the scene.
    body.add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 16).rotateX(Math.PI / 2).translate(0, 1.18, 0.01), mat(SCARF)));
    this.tail = [];
    this.tailGroup = new THREE.Group();
    const link = new THREE.BoxGeometry(0.1, 0.03, LINK + 0.02).translate(0, 0, LINK / 2);
    for (let i = 0; i < TAIL; i++) {
      const m = new THREE.Mesh(link, mat(i === TAIL - 1 ? '#b9821f' : SCARF));
      this.tailGroup.add(m);
      this.tail.push({ mesh: m, p: new THREE.Vector3(), v: new THREE.Vector3() });
    }

    // Grandma Hazel's lantern, on her back.
    const lantern = (this.lantern = new THREE.Group());
    lantern.position.set(0, 1.0, -0.27);
    const brass = mat(BRASS, { metalness: 0.7, roughness: 0.35 });
    lantern.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 8).translate(0, -0.13, 0), brass));
    lantern.add(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 8).translate(0, 0.16, 0), brass));
    lantern.add(new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 6, 12).translate(0, 0.23, 0), brass));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      lantern.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 4).translate(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1), brass));
    }
    this.flame = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8).scale(1, 1.4, 1), glow('#ffb04a', 1.3));
    lantern.add(this.flame);
    lantern.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 10),
      new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending })));
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,180,90,0.8)', 'rgba(255,120,40,0)'), depthWrite: false, blending: THREE.AdditiveBlending }));
    this.halo.scale.setScalar(0.45);
    lantern.add(this.halo);
    body.add(lantern);

    // The lantern's light. It lives in the scene, following the lantern.
    this.light = new THREE.PointLight('#ffa95a', 3, 10, 1.6);

    // A soft shadow under her, which makes it much easier to judge jumps.
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: softDot('rgba(0,0,0,0.75)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }));

    root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

    this.phase = 0;
    this.squash = 0;
    this.heading = 0;
    this.time = 0;
    this.tailReady = false;
  }

  /** Hazel's Boots: warm leather with brass trim that glows a little. */
  setBoots(on) {
    if (!on) return;
    this.bootParts.forEach((m, i) => {
      m.material = i % 2
        ? new THREE.MeshStandardMaterial({ color: '#d8a640', metalness: 0.7, roughness: 0.3, emissive: '#ffb050', emissiveIntensity: 0.5 })
        : new THREE.MeshStandardMaterial({ color: '#7a4a26', roughness: 0.6, emissive: '#ff9a3a', emissiveIntensity: 0.12 });
    });
  }

  /** Puts her (and her light, scarf and shadow) into a scene. */
  addTo(scene) {
    scene.add(this.root, this.light, this.tailGroup, this.shadow);
    this.tailReady = false;
  }

  land(speed) { this.squash = Math.min(0.28, speed * 0.02); }

  /**
   * pos: where she stands. vel: her velocity. floorY: the ground under her (for the shadow).
   * blink: true while she is hurt and flashing.
   */
  update(dt, pos, vel, grounded, floorY, blink = false) {
    this.time += dt;
    const speed = Math.hypot(vel.x, vel.z), hang = this.hang;
    if (hang) this.heading = hang.heading; // (on a vine she faces the way it swings, both ways)
    else if (speed > 0.4) {
      const want = Math.atan2(vel.x, vel.z);
      let d = want - this.heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * Math.min(1, dt * 14);
    }
    this.root.position.set(pos.x, pos.y, pos.z);
    // Hanging from a vine, she leans along it: feet out, hands up towards where it hangs from.
    this.root.rotation.set(hang ? -hang.angle : 0, this.heading, 0, 'YXZ');
    this.root.visible = !blink;

    const run = Math.min(1, speed / 6.5);
    this.phase += dt * (4 + speed * 1.7);
    const s = Math.sin(this.phase);
    if (hang) {
      this.arms[0].rotation.x = this.arms[1].rotation.x = -3.05;
      this.legs[0].rotation.x = 0.25 + hang.angle * 0.4;
      this.legs[1].rotation.x = -0.1 + hang.angle * 0.4;
      this.body.position.y = 0;
    } else if (grounded) {
      this.legs[0].rotation.x = s * 0.9 * run;
      this.legs[1].rotation.x = -s * 0.9 * run;
      this.arms[0].rotation.x = -s * 0.8 * run;
      this.arms[1].rotation.x = s * 0.8 * run;
      this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.05 * run;
    } else {
      const up = vel.y > 0 ? 1 : 0.6;
      this.legs[0].rotation.x = -0.7 * up;
      this.legs[1].rotation.x = 0.35;
      this.arms[0].rotation.x = -2.2 * up;
      this.arms[1].rotation.x = -1.6 * up;
      this.body.position.y = 0;
    }
    this.body.rotation.x = run * 0.12 * (grounded ? 1 : 0.4);

    this.squash = Math.max(0, this.squash - dt * 1.6);
    const stretch = grounded ? 1 - this.squash : 1 + Math.min(0.12, Math.abs(vel.y) * 0.008);
    this.body.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));

    // (gliding: the cloak spreads wide behind her like wings, her arms out)
    this.spread = (this.spread ?? 0) + ((this.gliding && !grounded ? 1 : 0) - (this.spread ?? 0)) * Math.min(1, dt * 10);
    const sp = this.spread;
    this.cloak.scale.set(1 + run * 0.12 + sp * 1.1, 1 - sp * 0.25, 1 + run * 0.3 + sp * 0.9);
    this.cloak.rotation.x = -run * 0.3 - (grounded ? 0 : Math.max(-0.4, Math.min(0.4, vel.y * 0.04))) - sp * 0.7;
    if (sp > 0.01) for (const [i, arm] of this.arms.entries()) { arm.rotation.x += (-0.4 - arm.rotation.x) * sp; arm.rotation.z = (i ? -1 : 1) * 1.2 * sp; }
    else for (const arm of this.arms) arm.rotation.z = 0;
    this.lantern.rotation.x = Math.sin(this.phase * 2) * 0.12 * run - this.body.rotation.x;

    // The flame flickers.
    const f = 0.85 + Math.sin(this.time * 13) * 0.06 + Math.sin(this.time * 7.7) * 0.06 + Math.sin(this.time * 23) * 0.03;
    this.flame.scale.set(1, f, 1);
    this.halo.material.opacity = 0.15 + f * 0.1;
    this.root.updateMatrixWorld(true);
    this.lantern.getWorldPosition(this.light.position);
    this.light.position.y += 0.15;
    this.light.intensity = this.lightPower * f;

    // Shadow on the ground below.
    const gap = pos.y - floorY;
    this.shadow.visible = Number.isFinite(floorY) && gap < 12;
    this.shadow.position.set(pos.x, floorY + 0.03, pos.z);
    this.shadow.scale.setScalar(Math.max(0.4, 1 - gap * 0.06));
    this.shadow.material.opacity = Math.max(0.25, 1 - gap * 0.08);

    this.#scarf(dt);
  }

  lightPower = 3; // set lower by day
  hang = null; // swinging on a vine: { angle, heading }

  #scarf(dt) {
    const anchor = new THREE.Vector3(0, 1.17, -0.13).applyMatrix4(this.root.matrixWorld);
    if (!this.tailReady) {
      this.tail.forEach((l, i) => { l.p.copy(anchor).y -= i * LINK; l.v.set(0, 0, 0); });
      this.tailReady = true;
    }
    const k = Math.min(dt, 1 / 30);
    let prev = anchor;
    for (const l of this.tail) {
      l.v.y -= 9 * k;
      l.v.multiplyScalar(Math.max(0, 1 - 6 * k));
      l.p.addScaledVector(l.v, k);
      // Keep each piece one link from the one before.
      const dir = l.p.clone().sub(prev), len = dir.length() || 1;
      const fixed = prev.clone().addScaledVector(dir, LINK / len);
      l.v.addScaledVector(fixed.clone().sub(l.p), 1 / Math.max(k, 1e-3) * 0.5);
      l.p.copy(fixed);
      l.mesh.position.copy(prev);
      l.mesh.lookAt(l.p);
      prev = l.p;
    }
  }
}
