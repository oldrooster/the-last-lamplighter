// Surface detail: bark, stone, earth, leaves, stone blocks, roof slates and planks.
//
// The textures are painted here in code, then laid onto shapes from three sides at
// once ("triplanar"), so any shape can have them without needing texture coordinates.
// Each vertex says which surface it is (the `surfA` and `surfB` attributes).
import * as THREE from 'three';

/** How much of each texture a surface uses: [bark, stone, earth, leaves], [blocks, slates, planks]. */
export const SURFACES = {
  plain: [[0, 0, 0, 0], [0, 0, 0]],
  bark: [[1, 0, 0, 0], [0, 0, 0]],
  stone: [[0, 1, 0, 0], [0, 0, 0]],
  earth: [[0, 0, 1, 0], [0, 0, 0]],
  leaves: [[0, 0, 0, 1], [0, 0, 0]],
  turf: [[0, 0, 0.45, 0.45], [0, 0, 0]],
  moss: [[0, 0.3, 0, 0.7], [0, 0, 0]],
  blocks: [[0, 0, 0, 0], [1, 0, 0]],
  slate: [[0, 0, 0, 0], [0, 1, 0]],
  planks: [[0, 0, 0, 0], [0, 0, 1]],
};

/** Marks every vertex of `geo` as one surface. */
export function setSurface(geo, kind = 'plain') {
  const [a, b] = SURFACES[kind], n = geo.attributes.position.count;
  const sa = new Float32Array(n * 4), sb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { sa.set(a, i * 4); sb.set(b, i * 3); }
  geo.setAttribute('surfA', new THREE.BufferAttribute(sa, 4));
  geo.setAttribute('surfB', new THREE.BufferAttribute(sb, 3));
  return geo;
}

/** Smooth noise from 0 to 1 that repeats every `px` by `py` cells. */
function noise(x, y, px, py, seed) {
  const hash = (i, j) => {
    let h = Math.imul(((i % px) + px) % px + seed * 57, 374761393) ^ Math.imul(((j % py) + py) % py + seed, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t;
}
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const cell = (i, j, seed) => noise(i + 0.5, j + 0.5, 1e6, 1e6, seed); // one random number per brick or board

const N = 256;
function texture(paint) {
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d.set(paint(x / N, y / N).map((c) => clamp01(c) * 255), (y * N + x) * 4);
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// Every texture is a mid grey (0.5) on average, so it adds detail without changing colours.
const natural = texture((u, v) => {
  // Bark: deep vertical grooves.
  const streak = noise(u * 14, v * 2, 14, 2, 1), fine = noise(u * 48, v * 6, 48, 6, 2);
  const bark = 0.55 + (streak - 0.5) * 0.9 + (fine - 0.5) * 0.35 - (streak < 0.32 ? 0.25 : 0);
  // Stone: blotches, grain and the odd pit.
  const pits = noise(u * 40, v * 40, 40, 40, 4);
  const stone = 0.5 + (noise(u * 5, v * 5, 5, 5, 5) - 0.5) * 0.55 + (noise(u * 18, v * 18, 18, 18, 6) - 0.5) * 0.4
    + (noise(u * 80, v * 80, 80, 80, 7) - 0.5) * 0.3 - (pits > 0.84 ? 0.2 : 0);
  // Earth: soft lumps, grit and little pale pebbles.
  const peb = noise(u * 22, v * 22, 22, 22, 8);
  const earth = 0.5 + (noise(u * 7, v * 7, 7, 7, 9) - 0.5) * 0.45 + (noise(u * 70, v * 70, 70, 70, 10) - 0.5) * 0.45
    + (peb > 0.8 ? 0.3 : peb > 0.76 ? -0.15 : 0);
  // Leaves: clumps with light tips and dark hollows.
  const clump = noise(u * 12, v * 12, 12, 12, 11), small = noise(u * 44, v * 44, 44, 44, 12);
  const leaves = 0.5 + (clump - 0.5) * 0.8 + (small - 0.5) * 0.55;
  return [bark, stone, earth, leaves];
});

const built = texture((u, v) => {
  // Stone blocks: 4 rows of 3, alternate rows shifted, with dark mortar between.
  const row = Math.floor(v * 4), bu = u * 3 + (row % 2) * 0.5, col = Math.floor(bu);
  const fu = bu - col, fv = v * 4 - row, edge = Math.min(fu, 1 - fu, fv * 1.5, (1 - fv) * 1.5);
  const blocks = edge < 0.04 ? 0.12 : 0.5 + (cell(col % 3, row, 13) - 0.5) * 0.35 + (noise(u * 30, v * 30, 30, 30, 14) - 0.5) * 0.3 + Math.min(0.1, edge) * 0.6;
  // Slates: overlapping rows, each tile darker where the next row covers it.
  const srow = Math.floor(v * 8), su = u * 6 + (srow % 2) * 0.5, scol = Math.floor(su), sfu = su - scol, sfv = v * 8 - srow;
  const slate = (sfu < 0.05 || sfu > 0.95) ? 0.15 : 0.32 + sfv * 0.35 + (cell(scol % 6, srow, 15) - 0.5) * 0.3 + (noise(u * 60, v * 60, 60, 60, 16) - 0.5) * 0.15;
  // Planks: boards with long grain and dark seams.
  const brd = Math.floor(v * 6), bfv = v * 6 - brd;
  const planks = (bfv < 0.06) ? 0.12 : 0.5 + (cell(brd, 0, 17) - 0.5) * 0.3 + (noise(u * 3, v * 90, 3, 90, 18) - 0.5) * 0.6 + (noise(u * 9, v * 30, 9, 30, 19) - 0.5) * 0.2;
  return [blocks, slate, planks, 1];
});

const uniforms = { tpA: { value: natural }, tpB: { value: built }, tpOn: { value: 1 } };

/** Switch the detail off (1) or on (0) everywhere, for slow devices. */
export function setDetail(on) { uniforms.tpOn.value = on ? 1 : 0; }

/** Teaches a standard material to draw the surface textures. Shapes need surfA and surfB. */
export function textured(material) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 surfA; attribute vec3 surfB;
        varying vec4 vSurfA; varying vec3 vSurfB; varying vec3 vTpP; varying vec3 vTpN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSurfA = surfA; vSurfB = surfB; vTpP = position; vTpN = normal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D tpA, tpB; uniform float tpOn;
        varying vec4 vSurfA; varying vec3 vSurfB; varying vec3 vTpP; varying vec3 vTpN;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (tpOn > 0.5) {
          vec3 w = pow(abs(normalize(vTpN)), vec3(4.0));
          w /= (w.x + w.y + w.z);
          vec3 p = vTpP * 0.5;
          vec4 a = texture2D(tpA, p.zy) * w.x + texture2D(tpA, p.xz) * w.y + texture2D(tpA, p.xy) * w.z;
          vec3 b = (texture2D(tpB, p.zy) * w.x + texture2D(tpB, p.xz) * w.y + texture2D(tpB, p.xy) * w.z).rgb;
          float used = min(1.0, dot(vSurfA, vec4(1.0)) + dot(vSurfB, vec3(1.0)));
          float d = dot(a, vSurfA) + dot(b, vSurfB) + (1.0 - used) * 0.5;
          // Big, gentle patches of lighter and darker, so nothing looks flat from afar.
          float m = texture2D(tpA, vTpP.xz * 0.05).g;
          diffuseColor.rgb *= mix(1.0, d * 2.0, used) * mix(1.0, mix(0.86, 1.14, m), used);
        }`);
  };
  material.customProgramCacheKey = () => 'textured';
  return material;
}
