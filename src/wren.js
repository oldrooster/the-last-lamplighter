// Wren, low-poly and faceted: a red cape with its hood down, an olive tunic with leather straps
// crossed over it, a satchel at her hip, dark breeches and tall cuffed boots, brown hair in a braid
// over her shoulder, and Grandma Hazel's lantern in her left hand. She faces +z.
import * as THREE from 'three';
import { mat, glow, softDot } from './build.js';

const CAPE = '#a8323a', CAPE_IN = '#6a1a20', SKIN = '#e9bc98', HAIR = '#6b4326', HAIR_DARK = '#563319';
const TUNIC = '#6e6a48', SLEEVE = '#5e5a3c', LEATHER = '#6e4426', LEATHER_DARK = '#4e2f1a', BREECHES = '#4a3c2e';
const BOOT = '#7a4a2c', BRASS = '#b8873a', EYES = '#5a341c';

/** Faceted, like the rest of her: flat-shaded. */
const lp = (color, o = {}) => mat(color, { flatShading: true, ...o });

/** An open cone of cloth, its surface rippling in folds that deepen towards the hem. */
function folded(top, bottom, height, from, span, folds, depth, segs = 18, rows = 4) {
  const g = new THREE.CylinderGeometry(top, bottom, height, segs, rows, true, from, span).translate(0, -height / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), down = -y / height;
    const k = 1 + Math.sin(a * folds) * depth * down * down;
    // (and a little longer at the back than at the front)
    p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, y - Math.max(0, -Math.cos(a)) * 0.06 * down);
  }
  g.computeVertexNormals();
  return g;
}

/** A box between two points (for straps). */
function strap(a, b, w, t, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, t), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}

export class Wren {
  constructor() {
    const root = (this.root = new THREE.Group());
    const body = (this.body = new THREE.Group()); // squashes and bobs
    root.add(body);
    const leather = lp(LEATHER, { roughness: 0.7 }), leatherDark = lp(LEATHER_DARK, { roughness: 0.7 });
    const brass = lp(BRASS, { metalness: 0.7, roughness: 0.35 }), skin = lp(SKIN, { roughness: 0.75 });

    // Legs, pivoting at the hips: breeches, then tall boots with a folded-down cuff.
    this.bootParts = [];
    this.legs = [-1, 1].map((side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.085, 0.8, 0);
      const cloth = lp(BREECHES);
      hip.add(new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.064, 0.4, 7).translate(0, -0.2, 0), cloth));
      hip.add(new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.058, 0.1, 7).translate(0, -0.42, 0), cloth));
      const bootM = lp(BOOT, { roughness: 0.65 }), cuffM = lp('#8a5634', { roughness: 0.7 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.066, 0.3, 7).translate(0, -0.6, 0), bootM);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.078, 0.11, 7).translate(0, -0.45, 0), cuffM);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.2).translate(0, -0.765, 0.045), bootM);
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 6).rotateZ(Math.PI / 2).scale(1, 1, 1).translate(0, -0.765, 0.14), bootM);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.25).translate(0, -0.8, 0.055), lp('#3a2418'));
      hip.add(shaft, cuff, foot, toe, sole);
      this.bootParts.push(shaft, cuff, foot, cuff, toe, cuff); // (in pairs, leather then trim, for setBoots)
      body.add(hip);
      return hip;
    });

    // The tunic: fitted at the chest, flaring to mid-thigh, belted.
    const tunic = lp(TUNIC);
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.36, 8).scale(1, 1, 0.8).translate(0, 1.1, 0), tunic));
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.34, 8, 1, true).scale(1, 1, 0.85).translate(0, 0.77, 0), lp(TUNIC, { side: THREE.DoubleSide })));
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.05, 8).scale(1, 1, 0.85).translate(0, 0.93, 0), leather)); // belt
    body.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.02).translate(0.02, 0.93, 0.13), brass));
    // Leather straps crossed over her chest, a brass diamond where they meet.
    body.add(strap([0.13, 1.27, 0.02], [-0.12, 0.95, 0.122], 0.03, 0.012, leatherDark));
    body.add(strap([-0.13, 1.27, 0.02], [0.12, 0.95, 0.122], 0.03, 0.012, leatherDark));
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.012), brass);
    diamond.position.set(0, 1.11, 0.118);
    diamond.rotation.z = Math.PI / 4;
    body.add(diamond);
    // The satchel at her right hip, on a strap from the left shoulder; a little pouch on the left.
    const satchel = new THREE.Group();
    satchel.position.set(-0.2, 0.84, 0.05);
    satchel.rotation.y = -0.35;
    satchel.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.19), leather));
    satchel.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.075, 0.2).translate(0.004, 0.045, 0), leatherDark));
    satchel.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.025).translate(0.05, 0.02, 0), brass));
    body.add(satchel);
    body.add(strap([0.15, 1.26, -0.02], [-0.19, 0.92, 0.03], 0.025, 0.01, leather));
    body.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.04).translate(0.11, 0.86, 0.13), leatherDark));
    // Neck.
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.1, 6).translate(0, 1.32, 0), skin));

    // Arms, swinging from the shoulders: sleeves, leather bracers, hands.
    this.arms = [-1, 1].map((side) => {
      const sh = new THREE.Group();
      sh.position.set(side * 0.165, 1.25, 0);
      sh.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 5), lp(SLEEVE)));
      sh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.27, 7).translate(0, -0.14, 0), lp(SLEEVE)));
      sh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.2, 7).translate(0, -0.36, 0), leather)); // bracer
      sh.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.045).translate(0, -0.5, 0.005), skin)); // hand
      sh.rotation.z = side * 0.1;
      body.add(sh);
      return sh;
    });

    // The cape: from her shoulders to her knees, open down the front, in big faceted folds.
    this.cloak = new THREE.Group();
    this.cloak.position.y = 1.3;
    const OPEN = 0.27 * Math.PI;
    const capeGeo = folded(0.21, 0.42, 0.8, OPEN, Math.PI * 2 - 2 * OPEN, 7, 0.12);
    this.cloak.add(new THREE.Mesh(capeGeo, lp(CAPE, { side: THREE.FrontSide, roughness: 0.9, emissive: '#4a0a10', emissiveIntensity: 0.3 })));
    this.cloak.add(new THREE.Mesh(capeGeo.clone().scale(0.97, 1, 0.97), lp(CAPE_IN, { side: THREE.BackSide })));
    body.add(this.cloak);
    // Over the shoulders: a short cape layer, and the hood, down, bunched behind her neck.
    const mantle = folded(0.12, 0.3, 0.24, OPEN * 0.8, Math.PI * 2 - 1.6 * OPEN, 5, 0.08, 14, 2);
    body.add(new THREE.Mesh(mantle.clone().translate(0, 1.38, 0), lp(CAPE, { side: THREE.DoubleSide, roughness: 0.9, emissive: '#4a0a10', emissiveIntensity: 0.3 })));
    const hoodM = lp(CAPE, { roughness: 0.9, emissive: '#4a0a10', emissiveIntensity: 0.3 });
    body.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(1.15, 0.85, 0.55).translate(0, 1.33, -0.15), hoodM));
    body.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 5).scale(1, 1.2, 0.5).translate(0, 1.2, -0.2), hoodM)); // (its point, lying on her back)
    // (the cord that ties it, at her throat)
    body.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012).translate(0, 1.3, 0.085), leatherDark));

    // Head: a face, brown eyes, and brown hair, parted in the middle, in a braid over her shoulder.
    const head = (this.head = new THREE.Group());
    head.position.y = 1.44;
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 9, 7).scale(0.92, 1.12, 1), skin));
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6).scale(1.15, 0.7, 0.8).translate(0, -0.05, 0.03), skin)); // chin and jaw
    const hair = lp(HAIR, { roughness: 0.6 }), hairDark = lp(HAIR_DARK, { roughness: 0.6 });
    const white = mat('#f4ede2', { roughness: 0.4 }), iris = mat(EYES, { roughness: 0.3 }), pupil = mat('#160c06');
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(side * 0.037, 0.005, 0.088);
      eye.rotation.y = side * 0.35;
      eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6).scale(1.05, 0.58, 0.4), white));
      eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.0115, 8, 6).scale(1, 1, 0.45).translate(0, -0.001, 0.005), iris));
      eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 5).scale(1, 1, 0.45).translate(0, -0.001, 0.008), pupil));
      head.add(eye);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.007, 0.008), hairDark);
      brow.position.set(side * 0.038, 0.03, 0.094);
      brow.rotation.set(0, side * 0.35, -side * 0.12);
      head.add(brow);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.016, 5, 4).scale(0.7, 1, 0.5).translate(side * 0.093, -0.005, 0.0), skin)); // ears
    }
    head.add(new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 4).rotateX(-1.35).translate(0, -0.022, 0.104), skin)); // nose
    head.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.008).translate(0, -0.055, 0.092), lp('#b0675a'))); // mouth
    // Hair: a cap over her head, parted down the middle, falling round her face and down behind.
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.109, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.96, 1.15, 1.06), hair);
    cap.position.set(0, 0.012, -0.006);
    cap.rotation.x = -0.42; // (the hairline high on her forehead, the hair low at the back)
    head.add(cap);
    for (const side of [-1, 1]) {
      // (the two sides of the parting, sweeping down past her cheeks)
      const fall = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5).scale(0.55, 1.5, 0.9), side < 0 ? hair : hairDark);
      fall.position.set(side * 0.08, -0.035, 0.02);
      fall.rotation.z = side * 0.12;
      head.add(fall);
    }
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1.02, 1.05, 0.7).translate(0, -0.03, -0.055), hair)); // behind
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5).scale(1.2, 0.8, 0.9).translate(-0.02, -0.11, -0.07), hairDark)); // gathered at the nape
    // The braid: from behind her right ear, over her shoulder, down her front.
    const braidPath = new THREE.CatmullRomCurve3([[-0.06, -0.1, -0.05], [-0.085, -0.15, 0.04], [-0.1, -0.24, 0.1], [-0.105, -0.34, 0.125], [-0.1, -0.44, 0.135]].map((q) => new THREE.Vector3(...q)));
    for (let i = 0; i < 9; i++) {
      const k = (i + 0.5) / 9, q = braidPath.getPoint(k), tan = braidPath.getTangent(k);
      const plait = new THREE.Mesh(new THREE.SphereGeometry(0.03 * (1 - k * 0.35), 6, 4).scale(1, 1.5, 0.8), i % 2 ? hairDark : hair);
      plait.position.copy(q);
      plait.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan.clone().negate());
      plait.rotateY(i % 2 ? 0.6 : -0.6);
      plait.rotateZ(i % 2 ? 0.35 : -0.35);
      head.add(plait);
    }
    const end = braidPath.getPoint(1);
    head.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 6).translate(end.x, end.y + 0.005, end.z), leatherDark)); // tie
    head.add(new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 6).rotateX(Math.PI).translate(end.x, end.y - 0.03, end.z), hair)); // tuft
    body.add(head);

    // Grandma Hazel's lantern, in her left hand.
    const lantern = (this.lantern = new THREE.Group());
    lantern.position.set(0, -0.53, 0.01);
    const hang = new THREE.Group(); // (hangs straight down from her hand, whatever her arm does)
    lantern.add(hang);
    hang.add(new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 4, 8), brass));
    hang.add(new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.06, 6).translate(0, -0.055, 0), brass));
    hang.add(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.02, 6).translate(0, -0.09, 0), brass));
    hang.add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.03, 6).translate(0, -0.25, 0), brass));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      hang.add(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.14, 0.01).translate(Math.sin(a) * 0.062, -0.165, Math.cos(a) * 0.062), brass));
    }
    hang.add(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.13, 6).translate(0, -0.165, 0), mat('#ffe0a0', { emissive: '#ffb050', emissiveIntensity: 1.1, transparent: true, opacity: 0.55, roughness: 0.2 })));
    this.flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 1.6, 1).translate(0, -0.165, 0), glow('#ffb04a', 1.5));
    hang.add(this.flame);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,180,90,0.8)', 'rgba(255,120,40,0)'), depthWrite: false, blending: THREE.AdditiveBlending }));
    this.halo.scale.setScalar(0.42);
    this.halo.position.y = -0.165;
    hang.add(this.halo);
    this.lanternHang = hang;
    this.arms[1].add(lantern);

    // The lantern's light. It lives in the scene, following the lantern.
    this.light = new THREE.PointLight('#ffa95a', 3, 10, 1.6);

    // A soft shadow under her, which makes it much easier to judge jumps.
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: softDot('rgba(0,0,0,0.75)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }));

    root.traverse((o) => { if (o.isMesh && o !== this.halo) o.castShadow = true; });

    this.phase = 0;
    this.squash = 0;
    this.heading = 0;
    this.time = 0;
    this.tailReady = false; // (kept for callers: nothing trails behind her now)
  }

  /** Hazel's Boots: warm leather with brass trim that glows a little. */
  setBoots(on) {
    if (!on) return;
    this.bootParts.forEach((m, i) => {
      m.material = i % 2
        ? new THREE.MeshStandardMaterial({ color: '#d8a640', metalness: 0.7, roughness: 0.3, emissive: '#ffb050', emissiveIntensity: 0.5, flatShading: true })
        : new THREE.MeshStandardMaterial({ color: '#7a4a26', roughness: 0.6, emissive: '#ff9a3a', emissiveIntensity: 0.12, flatShading: true });
    });
  }

  /** Puts her (and her light, scarf and shadow) into a scene. */
  addTo(scene) {
    scene.add(this.root, this.light, this.shadow);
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
    if (this.seated) {
      // Sitting on the sled: legs out in front, hands forward on the rope, leaning back a little.
      this.legs[0].rotation.x = this.legs[1].rotation.x = -1.45;
      this.arms[0].rotation.x = this.arms[1].rotation.x = -1.15;
      this.body.position.y = -0.5;
      this.body.rotation.x = grounded ? -0.12 : -0.25;
    }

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
    // (the lantern hangs straight down from her hand, swinging a little as she runs)
    const hand = this.arms[1];
    this.lanternHang.rotation.set(-hand.rotation.x - this.body.rotation.x + Math.sin(this.phase * 2) * 0.15 * run, 0, -hand.rotation.z);

    // The flame flickers.
    const f = 0.85 + Math.sin(this.time * 13) * 0.06 + Math.sin(this.time * 7.7) * 0.06 + Math.sin(this.time * 23) * 0.03;
    this.flame.scale.set(1, f, 1);
    this.halo.material.opacity = 0.15 + f * 0.1;
    this.root.updateMatrixWorld(true);
    this.flame.getWorldPosition(this.light.position);
    this.light.intensity = this.lightPower * f;

    // Shadow on the ground below.
    const gap = pos.y - floorY;
    this.shadow.visible = Number.isFinite(floorY) && gap < 12;
    this.shadow.position.set(pos.x, floorY + 0.03, pos.z);
    this.shadow.scale.setScalar(Math.max(0.4, 1 - gap * 0.06));
    this.shadow.material.opacity = Math.max(0.25, 1 - gap * 0.08);

  }

  lightPower = 3; // set lower by day
  hang = null; // swinging on a vine: { angle, heading }
}
