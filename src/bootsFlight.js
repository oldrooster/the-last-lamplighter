// Picking up the Double Jump Boots: they lift off their crate and fly out to hover high over
// Wren's head, spinning in a burst of sparkles, then drop down onto her feet with a flash.
// The heart from the cliff cave does the same, landing in her chest (`up` and `land`).
import * as THREE from 'three';
import { softDot } from './build.js';

const RISE = 1.1, HOVER = 0.7, SWOOP = 0.45, FLASH = 0.6; // seconds for each part
const UP = 2.6; // how high over her feet they hover

const ease = (k) => 1 - (1 - k) ** 3;

/**
 * Starts the flight. `pair` is the boots' model (it is moved into `scene`, keeping where it is).
 * Calls `onTop` as they reach the top, and `onLand` as they reach her feet. Returns { update(dt,
 * feet) }, which says true once it is all over.
 */
export function flyBoots(scene, pair, { onTop, onLand, up = UP, land = 0.1 } = {}) {
  pair.updateWorldMatrix(true, false);
  scene.attach(pair);
  const from = pair.position.clone(), top = new THREE.Vector3();
  const glowMats = new Set();
  pair.traverse((o) => { if (o.material?.emissive) glowMats.add(o.material); });
  const baseGlow = new Map([...glowMats].map((m) => [m, m.emissiveIntensity]));

  const light = new THREE.PointLight('#ffc070', 0, 7, 1.5);
  scene.add(light);
  const spark = new THREE.SpriteMaterial({ map: softDot('rgba(255,236,170,1)', 'rgba(255,160,60,0)'), depthWrite: false, blending: THREE.AdditiveBlending, transparent: true });
  const sparks = Array.from({ length: 16 }, (_, i) => {
    const s = new THREE.Sprite(spark);
    s.userData = { a: (i / 16) * Math.PI * 2, y: (i % 4) * 0.18 - 0.25, sp: 2 + (i % 3) };
    s.scale.setScalar(0.22);
    scene.add(s);
    return s;
  });
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,240,190,1)', 'rgba(255,170,70,0)'), depthWrite: false, blending: THREE.AdditiveBlending, transparent: true }));
  flash.visible = false;
  scene.add(flash);

  let t = 0, toppedOut = false, landed = false;
  const at = new THREE.Vector3();
  return {
    update(dt, feet) {
      t += dt;
      const spin = t < RISE + HOVER + SWOOP ? 3 + Math.min(t, RISE + HOVER) * 9 : 0;
      pair.rotation.y += spin * dt;
      let size = 1, glow = 1;
      top.set(feet.x, feet.y + up, feet.z); // (over her head, wherever she is)
      if (t < RISE) {
        // (out through the door first, then up: so they don't fly into the roof)
        const k = t / RISE, out = ease(Math.min(1, k * 1.4)), up = k * k;
        at.set(from.x + (top.x - from.x) * out, from.y + (top.y - from.y) * up, from.z + (top.z - from.z) * out);
        size = 1 + 0.6 * ease(k); glow = 1 + 3 * ease(k);
      } else if (t < RISE + HOVER) {
        if (!toppedOut) { toppedOut = true; onTop?.(); }
        at.copy(top).y += Math.sin((t - RISE) * 9) * 0.05;
        size = 1.6; glow = 4;
      } else if (t < RISE + HOVER + SWOOP) {
        const k = (t - RISE - HOVER) / SWOOP;
        at.set(feet.x, top.y + (feet.y + land - top.y) * k * k, feet.z); // (dropping onto her feet)
        size = 1.6 - 1.2 * k; glow = 4;
      } else {
        if (!landed) {
          landed = true;
          pair.visible = false;
          flash.visible = true;
          onLand?.();
        }
        at.copy(feet);
      }
      pair.position.copy(at);
      pair.scale.setScalar(size);
      for (const m of glowMats) m.emissiveIntensity = baseGlow.get(m) * glow;
      light.position.copy(at).y += 0.4;
      light.intensity = landed ? 8 * Math.max(0, 1 - (t - RISE - HOVER - SWOOP) / FLASH) : Math.min(1, t * 2) * 6;

      // Sparkles circle the boots, flying out at the top and gathering in again as they land.
      const out = t < RISE ? 0.5 + t * 0.5 : t < RISE + HOVER ? 1 + (t - RISE) * 1.6 : landed ? 0.4 + (t - RISE - HOVER - SWOOP) * 3 : 1.8 - (t - RISE - HOVER) / SWOOP * 1.3;
      const fade = landed ? Math.max(0, 1 - (t - RISE - HOVER - SWOOP) / FLASH) : 1;
      spark.opacity = fade;
      for (const s of sparks) {
        const { a, y, sp } = s.userData, ang = a + t * sp;
        s.position.set(at.x + Math.cos(ang) * out, at.y + 0.3 + y + Math.sin(t * 4 + a) * 0.1, at.z + Math.sin(ang) * out);
      }
      if (landed) {
        const k = (t - RISE - HOVER - SWOOP) / FLASH;
        flash.position.copy(feet).y += 0.5;
        flash.scale.setScalar(0.5 + k * 3.5);
        flash.material.opacity = Math.max(0, 1 - k);
      }
      if (landed && t > RISE + HOVER + SWOOP + FLASH) {
        for (const s of sparks) scene.remove(s);
        scene.remove(flash, light, pair);
        return true;
      }
      return false;
    },
  };
}
