// Flicker: a little living flame, found trapped in the miller's lantern at the top of the Old
// Mill. Once freed she follows Wren everywhere, bobbing beside her shoulder.
import * as THREE from 'three';
import { glow, softDot } from './build.js';

/** Flicker's body: a teardrop flame with two dark eyes, and a soft glow around her. */
export function makeFlicker() {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  // Three layers of flame, hotter in the middle.
  const outer = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), glow('#ff7a1a', 2.2));
  outer.scale.set(1, 1.35, 1);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 10).translate(0, 0.36, 0), glow('#ff9a2a', 2.4));
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glow('#ffe08a', 3));
  inner.scale.set(1, 1.3, 1);
  inner.position.set(0, -0.03, 0.06);
  body.add(outer, tip, inner);
  // Eyes, looking forwards (+z).
  const eyeM = new THREE.MeshBasicMaterial({ color: '#2a1406' }), eyes = [];
  for (const side of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), eyeM);
    e.scale.set(1, 1.4, 0.6);
    e.position.set(side * 0.075, 0.04, 0.19);
    body.add(e);
    eyes.push(e);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,190,90,0.8)', 'rgba(255,120,40,0)'), depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(1.3);
  g.add(halo);
  const light = new THREE.PointLight('#ffa04a', 3, 5, 1.8);
  g.add(light);

  let blink = 2;
  g.userData = {
    body,
    light,
    /** Bob, flicker and blink. */
    update(t, dt) {
      body.position.y = Math.sin(t * 3.1) * 0.05;
      tip.rotation.z = Math.sin(t * 7) * 0.18;
      const k = 1 + Math.sin(t * 13) * 0.04 + Math.sin(t * 23) * 0.03;
      outer.scale.set(k, 1.35 * (2 - k), k);
      halo.scale.setScalar(1.2 + Math.sin(t * 9) * 0.08);
      light.intensity = 1.6 + Math.sin(t * 17) * 0.2; // (a small glow, to match her size)
      blink -= dt;
      const shut = blink < 0.12;
      for (const e of eyes) e.scale.y = shut ? 0.2 : 1.4;
      if (blink < 0) blink = 2 + Math.random() * 3;
    },
  };
  return g;
}

/** Flicker following Wren: she drifts to a spot beside Wren's shoulder and turns to face where Wren faces. */
export const FLICKER_SIZE = 0.5; // how big she is beside Wren (1 = as first made)
export class Follower {
  constructor() {
    this.mesh = makeFlicker();
    this.mesh.scale.setScalar(FLICKER_SIZE);
    this.pos = new THREE.Vector3();
    this.ready = false;
  }

  /** Puts her into a scene (moving her out of the last one). */
  addTo(scene) { scene.add(this.mesh); this.ready = false; }

  /** Fly to `spot` (a lantern to light) for a moment, then come back. */
  visit(spot, seconds) { this.spot = spot; this.away = seconds; }

  update(t, dt, wrenPos, heading) {
    // Beside her left shoulder, a little behind, circling slowly.
    const side = heading + Math.PI / 2 + Math.sin(t * 0.7) * 0.5;
    const want = new THREE.Vector3(wrenPos.x + Math.sin(side) * 0.6 - Math.sin(heading) * 0.25, wrenPos.y + 1.6 + Math.sin(t * 1.9) * 0.12, wrenPos.z + Math.cos(side) * 0.6 - Math.cos(heading) * 0.25);
    if (this.away > 0) { this.away -= dt; want.set(this.spot.x, this.spot.y + Math.sin(t * 6) * 0.1, this.spot.z); }
    if (!this.ready) { this.pos.copy(want); this.ready = true; }
    this.pos.lerp(want, 1 - Math.exp(-dt * 4));
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = heading;
    this.mesh.userData.update(t, dt);
  }
}
