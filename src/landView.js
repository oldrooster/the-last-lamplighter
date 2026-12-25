// Drawing helpers shared by the lands beyond the jungle (falls.js, badlands.js): their ground, the
// ring of cliffs round each, falling water, and motes drifting in the air.
import * as THREE from 'three';
import { groundHeight } from './meadow.js';
import { setSurface, textured } from './surfaces.js';
import { softDot } from './build.js';

/**
 * A land's ground: a grid over [x0, x1] by [z0, z1] (local to `O`, 0.75 apart, lined up with the
 * jungle's so the edges meet), at the world's ground. `paint(c, x, z, y, slope)` sets its colour
 * `c` and returns how much it is [stone, earth, leaves].
 */
export function landGround(O, [x0, x1, z0, z1], paint, { under = [] } = {}) {
  const gw = x1 - x0, gd = z1 - z0;
  const geo = setSurface(new THREE.PlaneGeometry(gw, gd, Math.round(gw / 0.75), Math.round(gd / 0.75)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), 'turf');
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), surf = geo.attributes.surfA, c = new THREE.Color();
  const ground = (x, z) => groundHeight(x + O.x, z + O.z);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = ground(x, z);
    // (where another land's ground lies over the same place, this one sits just under it, so the two never flicker)
    const wx = x + O.x, wz = z + O.z, below = under.some(([a, b, c, d]) => wx > a - 1 && wx < b + 1 && wz > c - 1 && wz < d + 1);
    pos.setY(i, y - (below ? 0.05 : 0));
    const slope = Math.hypot(ground(x + 0.6, z) - ground(x - 0.6, z), ground(x, z + 0.6) - ground(x, z - 0.6)) / 1.2;
    const [stone, earth, leaves] = paint(c, x, z, y, slope);
    surf.setXYZW(i, 0, stone, earth, leaves);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * A ring of cliff round a land, `r` out from its middle, except across the `gaps` ([degrees,
 * half-width in degrees]). Blocks of rock, each a little turned, their bottoms and tops on fixed
 * steps (as the Meadow's cliffs are), so no two faces line up and flicker. `height(deg)` gives
 * [lowest, highest] above the ground there; with `bands`, each block is built of stacked layers of
 * those colours, each a little set back (the banded rock of the Badlands).
 */
export function cliffRing(b, rand, { r, gaps = [], ground, height, colors, cap, deep = 6, seg = 2.2, bands = null, lift = 0 }) {
  const was = b.kind, gap = (deg) => gaps.some(([g, w]) => Math.abs(((deg - g + 540) % 360) - 180) < w);
  let n = 0, dip = 0;
  for (let a = 0; a < Math.PI * 2 - 1e-6; a += seg / r) {
    const deg = (a * 180) / Math.PI;
    if (gap(deg)) continue;
    const inset = rand() * 0.4, x = Math.cos(a) * (r + inset), z = Math.sin(a) * (r + inset);
    const yaw = Math.atan2(-Math.cos(a), -Math.sin(a)) + (n % 2 ? 0.014 : -0.014), k = n++ % 4, w = seg * 1.2;
    const y = Math.floor(ground(x, z) - 1.5) - k * 0.25 - lift - (n === 1 && gaps.length === 0 ? 0.12 : 0), [lo, hi] = height(deg); // (with no gaps, the first a little lower, so it never meets the last level, round the ring)
    const top = Math.round((y + 1.5 + lo + rand() * (hi - lo)) * 2) / 2 + k * 0.1 + lift * 0.4;
    if (bands) {
      // Layers of rock, each from just under the one above, a little narrower and set back.
      // (the layers of each block dip a little, each block its own way, as rock strata do: so no two neighbours' layers lie level together)
      let at = y, i = 0;
      dip = ((n % 3) - 1 + (n === 1 ? 0.5 : 0)) * 0.035 + lift * 0.1;
      while (at < top - 0.3) {
        const h = Math.min(top - at, 1.2 + rand() * 1.1), s = 1 - i * 0.03; // (each its own height, so no two neighbours' layers meet level)
        b.as('stone').add(new THREE.BoxGeometry(w * s, h + 0.06, deep * s).translate(0, at + h / 2, -deep / 2 + i * 0.05).rotateZ(dip), bands[(i + n) % bands.length], x, 0, z, yaw);
        at += h;
        i++;
      }
    } else {
      b.as('stone').add(new THREE.BoxGeometry(w, top - y, deep).translate(0, (top - y) / 2, -deep / 2), colors[Math.floor(rand() * colors.length)], x, y, z, yaw);
      // Ledges across the face.
      for (let j = 0; j < 2; j++) b.add(new THREE.BoxGeometry(w + 0.12, 0.3 + rand() * 0.4, 0.3).rotateZ(j ? 0.03 : -0.03).translate(0, (top - y) * (0.3 + j * 0.3 + rand() * 0.1), 0.05), colors[0], x, y, z, yaw); // (a little aslant, so none lies level with another)
    }
    if (cap && bands) b.as('stone').add(new THREE.BoxGeometry(w + 0.1, 0.47, deep + 0.1).translate(0, top, -deep / 2).rotateZ(dip), cap, x, 0, z, yaw);
    else if (cap) b.as('moss').add(new THREE.BoxGeometry(w + 0.1, 0.45, deep + 0.1).translate(0, top - y, -deep / 2), cap, x, y, z, yaw);
  }
  b.as(was);
}

/** A sheet of falling water (in a group facing +z), `w` wide, from `top` down to `foot`. Returns it and how to make it flow. */
export function waterSheet(w, top, foot, lean = 2.4) {
  const tint = new THREE.Color('#ffffff');
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { time: { value: 0 }, tint: { value: tint } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; uniform vec3 tint; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float n = noise(vec2(vUv.x * 18.0, vUv.y * 3.0 + time * 2.6)) * 0.6 + noise(vec2(vUv.x * 40.0, vUv.y * 6.0 + time * 4.0)) * 0.4;
        vec3 c = mix(vec3(0.55, 0.72, 0.8), vec3(0.95, 0.98, 1.0), smoothstep(0.35, 0.8, n));
        float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(c * tint, (0.7 + n * 0.3) * edge);
      }`,
  });
  const h = top - foot, geo = new THREE.PlaneGeometry(w, h, 1, 16), pos = geo.attributes.position;
  // (leaning out a little at the top, as water does when it pours over a lip)
  for (let i = 0; i < pos.count; i++) { const t = (pos.getY(i) + h / 2) / h; pos.setZ(i, Math.max(0, t - 0.8) * lean); }
  geo.translate(0, foot + h / 2, 0);
  return { mesh: new THREE.Mesh(geo, mat), tint, flow: (t) => { mat.uniforms.time.value = t; } };
}

/** Soft sprites that drift about: mist, spray, dust or fireflies. `place(i)` gives each its home [x, y, z]. */
export function motes(group, n, { color = ['rgba(255,255,255,0.9)', 'rgba(255,255,255,0)'], size = [2, 5], opacity = 0.4, additive = false, place, drift = 1.5 }) {
  const tex = softDot(...color), list = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true, opacity, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    const [x, y, z] = place(i);
    s.scale.setScalar(size[0] + ((i * 0.618) % 1) * (size[1] - size[0]));
    group.add(s);
    list.push({ s, x, y, z, p: i * 2.39 });
  }
  return {
    list,
    set visible(v) { for (const m of list) m.s.visible = v; },
    update(t) {
      for (const m of list) {
        m.s.position.set(m.x + Math.sin(t * 0.21 + m.p) * drift, m.y + Math.sin(t * 0.37 + m.p * 1.7) * drift * 0.3, m.z + Math.cos(t * 0.17 + m.p) * drift);
        m.s.material.opacity = opacity * (0.65 + 0.35 * Math.sin(t * 0.8 + m.p));
      }
    },
  };
}
