// Finds z-fighting: two surfaces in exactly the same place, facing the same way, so the
// screen flickers between them. No three.js needed, so it can run in the unit tests.
//
// `parts` are the placed pieces of a Batch: each has `attributes.position.array` (triangles,
// not indexed) and `attributes.color.array`. Two pieces of the same colour in the same
// place look the same either way, so only differently coloured pairs count.

const PLANE = 0.01; // surfaces closer together than this (metres) fight
const ANGLE = 2e-5; // and this close to parallel (1 - dot of their normals; about a quarter of a degree)
const AREA = 0.01; // ignore overlaps smaller than this (square metres, 10 cm by 10 cm): slivers too small to see

/** Every pair of pieces that fight, as { a, b, at: [x, y, z], area }. Empty if none. */
export function findZFights(parts) {
  const tris = [];
  parts.forEach((g, part) => {
    const p = g.attributes.position.array, c = g.attributes.color.array;
    const colour = `${c[0].toFixed(3)},${c[1].toFixed(3)},${c[2].toFixed(3)}`;
    for (let i = 0; i < p.length; i += 9) {
      const a = [p[i], p[i + 1], p[i + 2]], b = [p[i + 3], p[i + 4], p[i + 5]], d = [p[i + 6], p[i + 7], p[i + 8]];
      const n = cross(sub(b, a), sub(d, a)), len = Math.hypot(...n);
      if (len < 1e-9) continue;
      const nn = n.map((v) => v / len);
      tris.push({ part, colour, pts: [a, b, d], n: nn, off: dot(nn, a) });
    }
  });
  // Bucket by plane, so only near-coplanar triangles are compared.
  const key = (t, shift) => `${t.n.map((v) => Math.round(v * 200)).join(',')}|${Math.floor(t.off / PLANE) + shift}`;
  const buckets = new Map();
  for (const t of tris) {
    const k = key(t, 0);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(t);
  }
  const found = new Map();
  for (const t of tris) {
    for (const shift of [0, 1]) {
      for (const u of buckets.get(key(t, shift)) ?? []) {
        if (u === t || u.part === t.part || u.colour === t.colour) continue;
        const pair = t.part < u.part ? `${t.part}|${u.part}` : `${u.part}|${t.part}`;
        if (found.has(pair)) continue;
        if (1 - dot(t.n, u.n) > ANGLE || Math.abs(t.off - u.off) > PLANE) continue;
        const area = overlap(t, u);
        if (area > AREA) found.set(pair, { a: Math.min(t.part, u.part), b: Math.max(t.part, u.part), at: centre(t.pts), area });
      }
    }
  }
  return [...found.values()];
}

/** The area two coplanar triangles share. */
function overlap(t, u) {
  // Flatten onto the plane, then clip one triangle by the other (both are convex).
  const ax = Math.abs(t.n[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0];
  const e1 = norm(cross(t.n, ax)), e2 = cross(t.n, e1);
  const flat = (pts) => pts.map((p) => [dot(p, e1), dot(p, e2)]);
  let poly = flat(t.pts);
  const clip = ccw(flat(u.pts));
  for (let i = 0; i < 3 && poly.length; i++) {
    const p = clip[i], q = clip[(i + 1) % 3], side = (v) => (q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]);
    const out = [];
    for (let j = 0; j < poly.length; j++) {
      const a = poly[j], b = poly[(j + 1) % poly.length], sa = side(a), sb = side(b);
      if (sa >= 0) out.push(a);
      if ((sa >= 0) !== (sb >= 0)) { const k = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
    poly = out;
  }
  let area = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(area) / 2;
}

const ccw = (p) => ((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) >= 0 ? p : [p[0], p[2], p[1]]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const centre = (pts) => [0, 1, 2].map((i) => +((pts[0][i] + pts[1][i] + pts[2][i]) / 3).toFixed(2));
