// Small helpers for making things out of simple shapes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { setSurface, textured } from './surfaces.js';
import { findZFights } from './zfight.js';

/** A repeatable random number generator, so the world looks the same every time. */
export function seeded(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const mats = new Map();
/** A shared standard material for a colour. */
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...opts }));
  return mats.get(key);
}

/** A material that glows. */
export const glow = (color, intensity = 2.5) => mat(color, { emissive: color, emissiveIntensity: intensity, roughness: 0.6 });

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A soft round spot, for glows, shadows and fog puffs. */
export function softDot(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  return canvasTexture(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, inner);
    r.addColorStop(1, outer);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
}

/** Draws a flame shape centred at (x, y), `s` tall. */
export function flamePath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y - s * 0.5);
  g.bezierCurveTo(x + s * 0.18, y - s * 0.22, x + s * 0.36, y - s * 0.05, x + s * 0.3, y + s * 0.2);
  g.bezierCurveTo(x + s * 0.25, y + s * 0.42, x + s * 0.1, y + s * 0.5, x, y + s * 0.5);
  g.bezierCurveTo(x - s * 0.1, y + s * 0.5, x - s * 0.25, y + s * 0.42, x - s * 0.3, y + s * 0.2);
  g.bezierCurveTo(x - s * 0.34, y, x - s * 0.12, y - s * 0.12, x - s * 0.04, y - s * 0.3);
  g.bezierCurveTo(x + s * 0.02, y - s * 0.12, x - s * 0.02, y - s * 0.36, x, y - s * 0.5);
  g.closePath();
}

let coinGeo, coinMats;
/** A gold coin with a flame stamped on each face. */
export function flameCoin() {
  if (!coinGeo) {
    coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.07, 24).rotateX(Math.PI / 2);
    const face = canvasTexture(128, 128, (g) => {
      const r = g.createRadialGradient(54, 50, 6, 64, 64, 64);
      r.addColorStop(0, '#ffe9a0');
      r.addColorStop(0.7, '#f2b43c');
      r.addColorStop(1, '#b97516');
      g.fillStyle = r;
      g.beginPath(); g.arc(64, 64, 64, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#a5620f'; g.lineWidth = 7;
      g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.stroke();
      flamePath(g, 64, 66, 70);
      g.fillStyle = '#c4501a'; g.fill();
      flamePath(g, 64, 76, 34);
      g.fillStyle = '#ffd36b'; g.fill();
    });
    const edge = new THREE.MeshStandardMaterial({ color: '#d99a2b', metalness: 0.6, roughness: 0.35, emissive: '#7a4a08', emissiveIntensity: 0.6 });
    const faceMat = new THREE.MeshStandardMaterial({ map: face, metalness: 0.4, roughness: 0.4, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: 0.55 });
    coinMats = [edge, faceMat, faceMat];
  }
  return new THREE.Mesh(coinGeo, coinMats);
}

/** A glowing ember: a flickering crystal of fire. */
export function emberMesh(color = '#ff7a2a') {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0).scale(1, 1.5, 1), glow(color, 4));
  const shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0).scale(1, 1.4, 1),
    new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,170,80,0.9)', 'rgba(255,90,20,0)'), depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(2.4);
  g.add(core, shell, halo);
  g.userData.spin = (t) => {
    core.rotation.y = t * 1.6;
    shell.rotation.y = -t * 1.1;
    shell.scale.setScalar(1 + Math.sin(t * 7) * 0.06);
    halo.material.opacity = 0.75 + Math.sin(t * 11) * 0.12 + Math.sin(t * 5.3) * 0.08;
  };
  return g;
}

/**
 * Collects lots of simple shapes into one mesh with per-vertex colours, which is
 * far quicker to draw than many separate meshes.
 */
export class Batch {
  parts = [];
  kind = 'plain';
  /** What the next shapes are made of (see surfaces.js): 'bark', 'stone', 'planks'... */
  as(kind) { this.kind = kind; return this; }
  add(geo, color, x = 0, y = 0, z = 0, ry = 0, s = 1) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    g.deleteAttribute('uv');
    setSurface(g, this.kind);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));
    g.applyMatrix4(m);
    const c = new THREE.Color(color), n = g.attributes.position.count, cols = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    this.parts.push(g);
    return g;
  }
  /** Adds an already placed geometry (its own matrix applied by the caller). */
  addPlaced(geo, color) { return this.add(geo, color); }
  mesh(opts = {}, name = '') {
    // While developing, warn about surfaces that would flicker (z-fighting).
    if (import.meta.env?.DEV) {
      const fights = findZFights(this.parts);
      if (fights.length) console.warn(`z-fighting${name ? ` in ${name}` : ''}: ${fights.length} pair(s), e.g. at`, fights.slice(0, 5).map((f) => f.at.join(', ')).join(' | '));
    }
    const geo = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    const mesh = new THREE.Mesh(geo, textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, ...opts })));
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/**
 * A slight lean, different for every tree and every piece of it, worked out from where it
 * stands. Pieces turned only about the upright axis can line up exactly with a neighbour's
 * and flicker (z-fighting); a lean as well makes that practically impossible.
 */
const tilt = (x, z, i) => ((Math.abs(Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453) % 1) - 0.5) * 0.08;

/** A tall dark fir: stacked cones of needles. */
export function firTree(b, rand, x, y, z, s = 1) {
  const was = b.kind, h = (6 + rand() * 3) * s;
  b.as('bark').add(new THREE.CylinderGeometry(0.15 * s, 0.35 * s, h * 0.4, 6).translate(0, h * 0.2, 0), '#4a3a2e', x, y, z);
  b.as('leaves');
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const r = (2 - i * 0.4) * s, at = h * 0.25 + i * h * 0.18;
    b.add(new THREE.ConeGeometry(r, h * 0.36, 7).rotateX(tilt(x, z, i)).translate(0, at + h * 0.18, 0), ['#2c4a37', '#325239', '#28432f'][i % 3], x, y, z, rand() * 6);
  }
  b.as(was);
  return h;
}

/** A twisted, spooky tree: a leaning trunk, a few crooked branches, a dark crown. */
export function spookyTree(b, rand, x, y, z, s = 1, crown = ['#34503a', '#3d5a3c', '#2e4636', '#47603f']) {
  const bark = ['#4a3a2e', '#54412f', '#433429'][Math.floor(rand() * 3)], was = b.kind;
  b.as('bark');
  const lean = (rand() - 0.5) * 0.25, h = (5 + rand() * 4) * s;
  const trunk = new THREE.CylinderGeometry(0.22 * s, 0.55 * s, h, 7).translate(0, h / 2, 0).rotateZ(lean);
  b.add(trunk, bark, x, y, z, rand() * 6);
  // Roots
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rand();
    const root = new THREE.ConeGeometry(0.22 * s, 1.4 * s, 5).rotateZ(Math.PI / 2 - 0.5).translate(0.5 * s, 0.25 * s, 0);
    b.add(root, bark, x, y, z, a);
  }
  // Branches
  for (let i = 0; i < 3; i++) {
    const a = rand() * Math.PI * 2, at = h * (0.55 + rand() * 0.3), len = (1.4 + rand() * 1.6) * s;
    const br = new THREE.CylinderGeometry(0.04 * s, 0.12 * s, len, 5).translate(0, len / 2, 0).rotateZ(-0.9 - rand() * 0.5).translate(Math.sin(lean) * -at, at, 0);
    b.add(br, bark, x, y, z, a);
  }
  // Ragged crown of leaves
  b.as('leaves');
  const blobs = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < blobs; i++) {
    const r = (1.2 + rand() * 1.2) * s;
    // Each blob turned its own way, so the faces of neighbouring blobs never line up and flicker.
    const blob = new THREE.IcosahedronGeometry(r, 0).rotateY(i * 1.7 + r * 5).rotateX(tilt(x, z, i)).scale(1, 0.75, 1).translate((rand() - 0.5) * 2.4 * s - Math.sin(lean) * h, h + (rand() - 0.3) * 1.6 * s, (rand() - 0.5) * 2.4 * s);
    b.add(blob, crown[Math.floor(rand() * crown.length)], x, y, z, 0);
  }
  // A few strands of hanging moss
  b.as('moss');
  for (let i = 0; i < 3; i++) {
    const a = rand() * Math.PI * 2, len = (0.8 + rand() * 1.4) * s;
    b.add(new THREE.ConeGeometry(0.12 * s, len, 4).rotateX(Math.PI).translate(Math.cos(a) * 1.3 * s - Math.sin(lean) * h, h - 0.4 * s - len / 2, Math.sin(a) * 1.3 * s), '#7d8c6a', x, y, z, 0);
  }
  b.as(was);
  return h;
}
