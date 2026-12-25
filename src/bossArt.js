// How each zone's boss looks (see bossView.js, which draws them): its creature, low-poly and
// flat-shaded like Wren, dark and fog-wrapped with pale eyes while the fog has hold of it, its own
// colours once it's free; its arena's floor and what walls it in; its three pillars; what it throws.
import * as THREE from 'three';
import { mat, glow, softDot } from './build.js';
import { fern } from './jungle.js';
import { firTree, spookyTree } from './build.js';
import { cactus, deadTree } from './badlands.js';
import { hazel, firstFlame, spark } from './finale.js';

const FOG_EYE = '#d8ffe0';
/** Low-poly, flat-shaded parts for the creatures (like Wren's). */
const lp = (color, o = {}) => mat(color, { flatShading: true, roughness: 0.85, ...o });
/** The same, but its own (not shared): for the parts whose colour changes when it's freed. */
const own = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 });
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; return k; };

/** The eyes' material, and how they look fogged (pale, glowing) or free (dark, warm). */
function eyes(free) {
  const m = new THREE.MeshStandardMaterial({ color: FOG_EYE, emissive: FOG_EYE, emissiveIntensity: 2.5, roughness: 0.6 });
  return { m, fogged(on) { m.color.set(on ? FOG_EYE : free); m.emissive.set(on ? FOG_EYE : free); m.emissiveIntensity = on ? 2.5 : 0.5; } };
}

/**
 * A four-legged creature, facing -z: a body on four legs, a neck and head at the front, a tail.
 * `o`: len, girth, legs (their length), leg (thickness), fur and free (its colours), head (how big),
 * snout, ears, and `extra(head, fur, dark)` for horns, antlers and such.
 */
function quad(o) {
  const g = new THREE.Group(), fur = own(o.fog ?? '#2a2622'), dark = lp('#1a1612'), eye = eyes(o.eye ?? '#2a1a0a');
  const free = new THREE.Color(o.free), fogC = new THREE.Color(o.fog ?? '#2a2622');
  const body = new THREE.Group();
  body.position.y = o.legs + o.girth * 0.4;
  g.add(body);
  const torso = mesh(new THREE.IcosahedronGeometry(1, 1).scale(o.girth, o.girth * 0.85, o.len / 2), fur);
  body.add(torso);
  if (o.shag) for (let i = 0; i < 9; i++) body.add(mesh(new THREE.DodecahedronGeometry(o.girth * 0.55, 0), fur, Math.sin(i * 2.4) * o.girth * 0.55, Math.cos(i * 1.7) * o.girth * 0.35 + 0.15, (i / 8 - 0.5) * o.len * 0.8));
  // Neck and head, out in front.
  const neck = new THREE.Group();
  neck.position.set(0, o.girth * 0.35, -o.len / 2 + 0.1);
  body.add(neck);
  neck.add(mesh(new THREE.CylinderGeometry(o.girth * 0.38, o.girth * 0.5, o.neck ?? 0.8, 6).translate(0, (o.neck ?? 0.8) / 2, 0).rotateX(-0.7), fur));
  const head = new THREE.Group();
  head.position.set(0, (o.neck ?? 0.8) * 0.75, -(o.neck ?? 0.8) * 0.6);
  neck.add(head);
  const hs = o.head ?? 0.5;
  head.add(mesh(new THREE.IcosahedronGeometry(hs, 0).scale(0.85, 0.8, 1), fur));
  head.add(mesh(new THREE.CylinderGeometry(hs * 0.35, hs * 0.55, o.snout ?? hs * 1.2, 6).rotateX(Math.PI / 2).translate(0, -hs * 0.2, -hs * 0.75), fur));
  head.add(mesh(new THREE.IcosahedronGeometry(hs * 0.18, 0), dark, 0, -hs * 0.1, -hs * 0.75 - (o.snout ?? hs * 1.2) / 2)); // (its nose)
  for (const s of [-1, 1]) {
    head.add(mesh(new THREE.IcosahedronGeometry(hs * 0.14, 0), eye.m, s * hs * 0.42, hs * 0.2, -hs * 0.55));
    if (o.ears) head.add(mesh(new THREE.ConeGeometry(hs * 0.22, hs * o.ears, 4).rotateZ(-s * 0.5).translate(s * hs * 0.5, hs * 0.75, 0), fur));
  }
  o.extra?.(head, fur, dark, hs);
  // Legs: each hangs from a hip or a shoulder, so it can swing.
  const legs = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = new THREE.Group();
    leg.position.set(sx * o.girth * 0.55, o.legs + o.girth * 0.2, sz * o.len * 0.34);
    leg.add(mesh(new THREE.CylinderGeometry(o.leg, o.leg * 0.75, o.legs, 6).translate(0, -o.legs / 2, 0), fur));
    leg.add(mesh(new THREE.CylinderGeometry(o.leg * 0.85, o.leg * 0.95, 0.2, 6).translate(0, -o.legs + 0.1, 0), dark));
    g.add(leg);
    legs.push(leg);
  }
  // A tail, from the back.
  const tail = new THREE.Group();
  tail.position.set(0, o.girth * 0.3, o.len / 2 - 0.05);
  body.add(tail);
  tail.add(mesh(new THREE.ConeGeometry(o.tailW ?? 0.18, o.tail ?? 0.6, 5).rotateX(Math.PI / 2 + (o.tailUp ?? 0.6)).translate(0, (o.tail ?? 0.6) * 0.3, (o.tail ?? 0.6) * 0.4), fur));

  let lean = 0, rear = 0, sit = 0;
  return {
    g, head, fur,
    fogged(on) { fur.color.copy(on ? fogC : free); fur.emissive?.set(on ? '#101410' : '#000000'); eye.fogged(on); },
    pose(st, t, dt, s, freed) {
      const k = Math.min(1, dt * 8), walk = freed > 7;
      lean += ((st === 'charge' ? 0.3 : 0) - lean) * k;
      rear += ((st === 'windup' ? 1 : 0) - rear) * k;
      const sitting = st === 'dazed' || st === 'hurt' || (st === 'free' && freed < 7);
      sit += ((sitting ? 1 : 0) - sit) * Math.min(1, dt * 4);
      const gait = st === 'charge' ? 14 : st === 'prowl' || st === 'skid' || walk ? 6 : 0;
      // (winding up: it rears, or lowers its head to charge; sitting: down on its haunches)
      body.rotation.x = (o.rears ? rear * 0.6 : -rear * 0.15) + lean * -0.1 - sit * (o.sits ?? 0.25);
      body.position.y = o.legs + o.girth * 0.4 + (o.rears ? rear * 0.5 : 0) - sit * o.legs * 0.45 + (gait ? Math.abs(Math.sin(t * gait)) * 0.08 : 0);
      neck.rotation.x = o.rears ? 0 : rear * 0.5 + (st === 'charge' ? 0.4 : 0);
      legs.forEach((l, i) => {
        const front = i < 2;
        l.position.y = o.legs + o.girth * 0.2 + (o.rears && front ? rear * 0.6 : 0) - sit * o.legs * 0.45;
        l.rotation.x = gait ? Math.sin(t * gait + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : o.rears && front ? -rear * 0.9 : sit * (front ? -0.2 : -1.2);
      });
      head.rotation.z = st === 'dazed' ? Math.sin(t * 2.4) * 0.3 : 0;
      tail.rotation.y = Math.sin(t * (st === 'charge' ? 10 : 3)) * 0.4;
      if (st === 'windup' && o.stamp) legs[0].rotation.x = Math.sin(t * 14) * 0.5 - 0.3; // (pawing the ground)
    },
  };
}

/** A curl of horn, for the ram: a spiral of segments from the top of its head. */
function hornCurl(head, s, hs, m) {
  for (let i = 0; i < 9; i++) {
    const a = i * 0.65, r = hs * (0.35 + i * 0.05);
    head.add(mesh(new THREE.CylinderGeometry(hs * (0.2 - i * 0.015), hs * (0.22 - i * 0.015), hs * 0.45, 5).rotateX(Math.PI / 2).rotateY(-a), m,
      s * (hs * 0.5 + Math.sin(i * 0.3) * hs * 0.4), hs * 0.4 + Math.sin(a) * r, Math.cos(a) * r));
  }
}

/** Antlers: a beam out and up each side, tines off it. */
function antlers(head, hs, m) {
  for (const s of [-1, 1]) {
    const beam = new THREE.Group();
    beam.position.set(s * hs * 0.35, hs * 0.6, hs * 0.1);
    beam.rotation.z = -s * 0.5;
    head.add(beam);
    beam.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.8, 5).translate(0, 0.9, 0), m));
    for (let k = 0; k < 4; k++) beam.add(mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.7 - k * 0.08, 4).translate(0, 0.35, 0).rotateZ(s * (0.7 - k * 0.1)).rotateX(-0.5), m, 0, 0.45 + k * 0.38, 0));
  }
}

/** Something thrown: a rock, or a glob of fog. */
function rock(color, size = 0.3, fogged = true) {
  return () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(size, 0), lp(color)));
    if (fogged) g.add(new THREE.Mesh(new THREE.SphereGeometry(size * 1.7, 8, 6), mat('#c8d8c8', { transparent: true, opacity: 0.45, depthWrite: false })));
    return g;
  };
}

/** A ring of things round the arena, past its edge: `put(x, z, a, i)` for each. */
const around = (a, n, extra, put) => { for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2, r = a.R + extra(i); put(Math.cos(q) * r, Math.sin(q) * r, q, i); } };
const floor = (b, kind, color, size = 60) => b.as(kind).add(new THREE.CylinderGeometry(size, size, 1, 40).translate(0, -0.5, 0), color);

export const ART = {
  // --- The Meadow: a stone circle up on the high field, the fog lying low over the grass ---------
  ram: {
    fog: '#a8b8a0', hemi: ['#f0f4e0', '#4a6a3a', 1.4], sun: ['#fff4d8', 1.4], wave: '#e8f0d8',
    ground(b, rand) {
      floor(b, 'turf', '#6a9a4a');
      for (let i = 0; i < 40; i++) { const q = rand() * Math.PI * 2, r = rand() * 12; b.as('turf').add(new THREE.CylinderGeometry(0.03, 0.05, 0.3 + rand() * 0.2, 3).translate(0, 0.15, 0), '#7aa85a', Math.cos(q) * r, 0, Math.sin(q) * r); }
    },
    rim(b, rand, a) {
      around(a, 22, (i) => 1.5 + (i % 3) * 0.6, (x, z, q, i) => { const h = 2 + (i % 4) * 0.5; b.as('stone').add(new THREE.BoxGeometry(1.4, h, 0.7).translate(0, h / 2 - 0.2, 0), ['#8a8c84', '#7e807a', '#94968c'][i % 3], x, 0, z, -q + Math.PI / 2 + (rand() - 0.5) * 0.3); });
      around(a, 14, () => 9 + rand() * 6, (x, z, q, i) => firTree(b, rand, x, 0, z, 1.1 + (i % 3) * 0.2));
    },
    pillar(b, rand, p, a) {
      const h = a.pillar.high;
      b.as('stone').add(new THREE.BoxGeometry(a.pillar.r * 1.9, h, a.pillar.r * 1.1).translate(0, h / 2 - 0.1, 0), '#8c8e86', p.x, 0, p.z, -p.a + Math.PI / 2 + 0.05);
      b.as('moss').add(new THREE.BoxGeometry(a.pillar.r * 1.7, 0.12, a.pillar.r * 0.9), '#7a9a5a', p.x, h - 0.04, p.z, -p.a + Math.PI / 2 + 0.08);
    },
    mark(scene, p, a) {
      const m = new THREE.MeshStandardMaterial({ color: '#ffb44a', emissive: '#ffb44a', emissiveIntensity: 0 }), ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 4, 12), m);
      ring.position.set(p.x - Math.cos(p.a) * (a.pillar.r * 0.6), a.pillar.high * 0.6, p.z - Math.sin(p.a) * (a.pillar.r * 0.6));
      ring.rotation.y = -p.a + Math.PI / 2;
      scene.add(ring);
      return m;
    },
    shot: rock('#8a8070'),
    creature: () => quad({ len: 2.2, girth: 1.0, legs: 0.85, leg: 0.16, free: '#e8e0cc', fog: '#2e2c28', head: 0.45, snout: 0.45, ears: 0.5, shag: true, stamp: true, tail: 0.3, tailW: 0.2,
      extra(head, fur, dark, hs) { const horn = lp('#5a5040'); for (const s of [-1, 1]) hornCurl(head, s, hs, horn); } }),
  },

  // --- The Misty Falls: the still pool above the falls, mossy rocks, spray ------------------------
  otter: {
    fog: '#a0b8bc', hemi: ['#e0f0f4', '#3a5a5a', 1.35], sun: ['#f8f4e8', 1.3], wave: '#d8f0f4',
    ground(b, rand) {
      floor(b, 'stone', '#5e6a60');
      for (let i = 0; i < 60; i++) { const q = rand() * Math.PI * 2, r = rand() * 13, s = 0.15 + rand() * 0.25; b.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1, 0.4, 1), ['#7a8478', '#6a7468', '#8a9086'][i % 3], Math.cos(q) * r, -0.02, Math.sin(q) * r, rand() * 6); }
      // (the shallow water over it all)
      b.as('plain').add(new THREE.CylinderGeometry(15, 15, 0.04, 40).translate(0, 0.08, 0), '#5a8e98');
    },
    rim(b, rand, a) {
      around(a, 20, (i) => 1.8 + (i % 2), (x, z, q, i) => { const s = 1.6 + (i % 3) * 0.5; b.as('stone').add(new THREE.DodecahedronGeometry(s, 0).scale(1, 1.6 + (i % 2), 1), ['#6a7468', '#5e685c'][i % 2], x, s * 0.8, z, rand() * 6); });
      around(a, 12, () => 8 + rand() * 5, (x, z, q, i) => firTree(b, rand, x, 0, z, 1.3 + (i % 3) * 0.2));
    },
    pillar(b, rand, p, a) {
      b.as('stone').add(new THREE.DodecahedronGeometry(a.pillar.r * 1.2, 0).scale(1, a.pillar.high / (a.pillar.r * 2), 1).translate(0, a.pillar.high / 2, 0), '#707a6e', p.x, 0, p.z, p.a);
      b.as('moss').add(new THREE.DodecahedronGeometry(a.pillar.r * 0.9, 0).scale(1, 0.35, 1), '#5a7a44', p.x, a.pillar.high - 0.15, p.z, p.a + 1);
    },
    shot: rock('#6a7468'),
    creature: () => quad({ len: 2.8, girth: 0.7, legs: 0.45, leg: 0.16, free: '#6a4a30', fog: '#26241f', head: 0.42, snout: 0.35, ears: 0.25, tail: 1.6, tailW: 0.3, tailUp: -0.1, rears: true, sits: 0.6, neck: 0.6,
      extra(head, fur, dark, hs) { const w = lp('#d8d0c0'); for (const s of [-1, 1]) for (const k of [-1, 1]) head.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.6, 3).rotateZ(Math.PI / 2 + k * 0.15), w, s * hs * 0.5, -hs * 0.2 + k * 0.04, -hs * 1.0)); } }),
  },

  // --- The Badlands: the dry hollow under the mesa, sand and red rock -----------------------------
  scorpion: {
    fog: '#d0b090', hemi: ['#fff0d8', '#7a4a2a', 1.4], sun: ['#fff0d0', 1.5], density: 0.025,
    ground(b, rand) {
      floor(b, 'earth', '#d0a070');
      for (let i = 0; i < 30; i++) { const q = rand() * Math.PI * 2, r = rand() * 12; b.as('earth').add(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.2 + rand(), 0.12, 0.8 + rand()), '#c89868', Math.cos(q) * r, -0.04, Math.sin(q) * r, rand() * 6); }
    },
    rim(b, rand, a) {
      around(a, 18, (i) => 2 + (i % 3) * 0.8, (x, z, q, i) => { const h = 4 + (i % 4) * 1.5; b.as('stone').add(new THREE.CylinderGeometry(1.6, 2.2, h, 7).translate(0, h / 2, 0), ['#a8583a', '#b8684a', '#985038'][i % 3], x, 0, z, rand() * 6); });
      around(a, 10, () => 6 + rand() * 6, (x, z, q, i) => (i % 2 ? cactus : deadTree)(b, rand, x, 0, z, 1.2));
    },
    pillar(b, rand, p, a) {
      const n = 3, h = a.pillar.high / n;
      for (let j = 0; j < n; j++) { const rr = a.pillar.r * (1.1 - j * 0.08); b.as('stone').add(new THREE.CylinderGeometry(rr * 0.94, rr, h, 7).translate(0, h / 2 + j * h, 0), ['#a8583a', '#c0704a', '#985038'][j], p.x, 0, p.z, j * 0.7 + p.a); }
    },
    shot: rock('#7a8a60', 0.28),
    burst() { const g = new THREE.Group(); g.add(mesh(new THREE.ConeGeometry(0.4, 1.8, 5).translate(0, 0.9, 0), lp('#2a2420'))); for (const s of [-1, 1]) g.add(mesh(new THREE.DodecahedronGeometry(0.5, 0).scale(1.4, 0.4, 1), lp('#c89868'), s * 0.6, 0.1, 0)); return g; },
    creature: scorpion,
  },

  // --- The Echoing Canyon: a ledge high above the drop, rock spires, sky ---------------------------
  eagle: {
    fog: '#d8c0a8', hemi: ['#fff4e8', '#8a5a3a', 1.4], sun: ['#fff0d8', 1.4], density: 0.02,
    ground(b, rand) {
      floor(b, 'stone', '#b07050', 15);
      b.as('stone').add(new THREE.CylinderGeometry(15, 9, 30, 12).translate(0, -15.5, 0), '#985a40');
    },
    rim(b, rand, a) {
      // (the cliff behind, in the north; elsewhere a low rim of rocks at the drop's edge)
      around(a, 26, (i) => 1.6, (x, z, q, i) => { const back = z < 0, h = back ? 10 + (i % 3) * 4 : 0.8 + (i % 2) * 0.5; b.as('stone').add(new THREE.BoxGeometry(back ? 4 : 1.5, h, 1.6).translate(0, h / 2 - 0.2 - (i % 4) * 0.07, 0), ['#b8684a', '#a8583a', '#c87a5a'][i % 3], x, 0, z, -q + Math.PI / 2 + (i % 3 - 1) * 0.04); });
    },
    pillar(b, rand, p, a) {
      const h = a.pillar.high;
      b.as('stone').add(new THREE.ConeGeometry(a.pillar.r * 1.25, h, 6).translate(0, h / 2, 0), '#b06848', p.x, 0, p.z, p.a);
      b.as('stone').add(new THREE.CylinderGeometry(a.pillar.r * 0.7, a.pillar.r * 1.0, h * 0.5, 6).translate(0, h * 0.25, 0), '#9a5840', p.x, 0.06, p.z, p.a + 0.4);
    },
    shot: rock('#8a5a40', 0.34),
    creature: eagle,
  },

  // --- The Gloomwood: a ring of ancient oaks, moss and roots ---------------------------------------
  stag: {
    fog: '#5a6a60', hemi: ['#b8c8b8', '#1e2a22', 1.15], sun: ['#e0e8d8', 0.9], density: 0.035, night: '#121a16',
    ground(b, rand) {
      floor(b, 'moss', '#3e5236');
      for (let i = 0; i < 16; i++) { const q = rand() * Math.PI * 2, r = 3 + rand() * 9; b.as('bark').add(new THREE.CylinderGeometry(0.12, 0.2, 3, 5).rotateZ(Math.PI / 2).rotateY(q), '#3a2e24', Math.cos(q) * r, 0.02, Math.sin(q) * r); }
    },
    rim(b, rand, a) {
      around(a, 14, (i) => 3 + (i % 2) * 2, (x, z, q, i) => spookyTree(b, rand, x, 0, z, 1.5 + (i % 3) * 0.3));
      around(a, 22, () => 0.6 + rand(), (x, z) => fern(b, rand, x, 0, z, 1.2));
    },
    pillar(b, rand, p, a) {
      const h = 12, r = a.pillar.r;
      b.as('bark').add(new THREE.CylinderGeometry(r * 0.85, r * 1.15, h, 9).translate(0, h / 2, 0), '#3e3228', p.x, 0, p.z, p.a);
      for (let k = 0; k < 4; k++) { const q = p.a + k * 1.6; b.as('bark').add(new THREE.ConeGeometry(0.35, 2.2, 5).rotateZ(Math.PI / 2 + 0.9).rotateY(-q), '#3a2e24', p.x + Math.cos(q) * r * 1.1, 0.3, p.z + Math.sin(q) * r * 1.1); }
      b.as('leaves').add(new THREE.DodecahedronGeometry(4, 0).scale(1, 0.5, 1), '#2e3e30', p.x, h, p.z, p.a);
    },
    mark(scene, p, a) {
      const m = new THREE.MeshStandardMaterial({ color: '#ffb44a', emissive: '#ffb44a', emissiveIntensity: 0 }), knot = new THREE.Mesh(new THREE.CircleGeometry(0.3, 6), m);
      const dx = -Math.cos(p.a), dz = -Math.sin(p.a);
      knot.position.set(p.x + dx * a.pillar.r * 0.98, 2.4, p.z + dz * a.pillar.r * 0.98);
      knot.lookAt(p.x + dx * 5, 2.4, p.z + dz * 5);
      scene.add(knot);
      return m;
    },
    shot: rock('#3a2e24'),
    burst() { const g = new THREE.Group(), m = lp('#3a2e24'); for (let k = 0; k < 4; k++) g.add(mesh(new THREE.ConeGeometry(0.16, 1.9, 4).translate(0, 0.95, 0).rotateZ((k - 1.5) * 0.25).rotateX((k % 2 - 0.5) * 0.4), m, (k - 1.5) * 0.25, 0, 0)); return g; },
    creature: () => quad({ len: 2.4, girth: 0.8, legs: 1.5, leg: 0.12, free: '#8a5a38', fog: '#24221e', head: 0.42, snout: 0.6, ears: 0.55, tail: 0.35, tailW: 0.15, neck: 1.3,
      extra(head, fur, dark, hs) { antlers(head, hs, lp('#c8b898')); } }),
  },

  // --- The Mountains: a shelf of rock below the peaks, cairns, patches of snow ---------------------
  bear: {
    fog: '#b0b8c0', hemi: ['#f0f4f8', '#4a5058', 1.35], sun: ['#ffffff', 1.4],
    ground(b, rand) {
      floor(b, 'stone', '#7a7e80');
      for (let i = 0; i < 14; i++) { const q = rand() * Math.PI * 2, r = 4 + rand() * 9; b.as('plain').add(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1 + rand() * 1.5, 0.1, 0.8 + rand()), '#f0f4f8', Math.cos(q) * r, -0.05, Math.sin(q) * r, rand() * 6); }
    },
    rim(b, rand, a) {
      around(a, 20, (i) => 2 + (i % 3) * 0.7, (x, z, q, i) => { const s = 2 + (i % 3) * 0.6; b.as('slate').add(new THREE.DodecahedronGeometry(s, 0).scale(1, 1.4, 1), ['#6a6e72', '#7a7e82', '#5e6266'][i % 3], x, s * 0.6, z, rand() * 6); });
      around(a, 8, () => 30, (x, z, q, i) => { const h = 25 + (i % 3) * 8; b.as('slate').add(new THREE.ConeGeometry(14, h, 6).translate(0, h / 2 - 2, 0), '#6a7076', x, 0, z, i); b.as('plain').add(new THREE.ConeGeometry(14 * 0.35, h * 0.35, 6).translate(0, h * 0.825 - 2, 0), '#f4f6f8', x, 0.05, z, i); });
    },
    pillar(b, rand, p, a) {
      const n = 6;
      for (let j = 0; j < n; j++) { const s = a.pillar.r * (1.15 - j * 0.12); b.as('slate').add(new THREE.DodecahedronGeometry(s, 0).scale(1, 0.55, 1), ['#7a7e82', '#6a6e72', '#8a8e92'][j % 3], p.x + (rand() - 0.5) * 0.1, s * 0.4 + j * (a.pillar.high / n), p.z + (rand() - 0.5) * 0.1, j * 1.3); }
    },
    shot: rock('#6a6e72', 0.42),
    creature: () => quad({ len: 2.6, girth: 1.25, legs: 0.95, leg: 0.3, free: '#6a4a32', fog: '#22201c', head: 0.62, snout: 0.5, ears: 0.3, shag: true, rears: true, tail: 0.2, tailW: 0.15, sits: 0.5 }),
  },

  // --- The Snowfields: the frozen lake, ice pillars, pines heavy with snow --------------------------
  wolf: {
    fog: '#c8d4e0', hemi: ['#f4f8ff', '#5a6a80', 1.35], sun: ['#f8fbff', 1.3], wave: '#e8f4ff',
    ground(b, rand) {
      floor(b, 'plain', '#e8eef4');
      b.as('plain').add(new THREE.CylinderGeometry(12.5, 12.5, 0.04, 40).translate(0, 0.04, 0), '#a8c8dc');
      for (let i = 0; i < 12; i++) { const q = rand() * Math.PI * 2, r = rand() * 11; b.as('plain').add(new THREE.BoxGeometry(2 + rand() * 2, 0.01, 0.05).translate(0, 0.065, 0), '#d8ecf8', Math.cos(q) * r, 0, Math.sin(q) * r, rand() * 6); }
    },
    rim(b, rand, a) {
      around(a, 22, (i) => 1.5 + (i % 2) * 0.8, (x, z, q, i) => b.as('plain').add(new THREE.SphereGeometry(1.8 + (i % 3) * 0.4, 8, 5).scale(1.4, 0.7, 1), '#f4f8fc', x, 0, z, q));
      around(a, 14, () => 5 + rand() * 6, (x, z, q, i) => { firTree(b, rand, x, 0, z, 1.2 + (i % 3) * 0.2); b.as('plain').add(new THREE.ConeGeometry(1.1, 1.4, 7).translate(0, 4.6 * (1.2 + (i % 3) * 0.2), 0), '#f8fbff', x, 0, z, i); });
    },
    pillar(b, rand, p, a) {
      const h = a.pillar.high;
      b.as('plain').add(new THREE.CylinderGeometry(a.pillar.r * 0.7, a.pillar.r * 1.05, h, 6).translate(0, h / 2, 0), '#b8dcf0', p.x, 0, p.z, p.a);
      b.as('plain').add(new THREE.ConeGeometry(a.pillar.r * 0.7, 1.2, 6).translate(0, h + 0.6, 0), '#d0ecfa', p.x, 0, p.z, p.a + 0.5);
    },
    shot: rock('#e8f4ff'),
    creature: () => quad({ len: 2.4, girth: 0.75, legs: 1.05, leg: 0.13, free: '#e8e8e4', fog: '#2a2c30', eye: '#c8a040', head: 0.45, snout: 0.6, ears: 0.6, tail: 1.1, tailW: 0.22, tailUp: 0.2, stamp: true, sits: 0.45 }),
  },

  // --- The crater's edge: black rock, cracks glowing, the First Flame's old hearth at the north ----
  heart: {
    fog: '#7a7076', hemi: ['#ffe0d0', '#3a1810', 1.15], sun: ['#ffc8a0', 1.1], density: 0.03, wave: '#e8ecf0', night: '#1e1416', bowlStone: '#3a3234', noLantern: true,
    ground(b, rand) {
      floor(b, 'stone', '#2e2829');
      for (let i = 0; i < 26; i++) { const q = rand() * Math.PI * 2, r = 2 + rand() * 12; b.as('plain').add(new THREE.BoxGeometry(0.12, 0.02, 1.5 + rand() * 2.5).translate(0, 0.01 + (i % 4) * 0.002, 0), '#ff6a20', Math.cos(q) * r, 0, Math.sin(q) * r, rand() * 6); }
      for (let i = 0; i < 30; i++) { const q = rand() * Math.PI * 2, r = rand() * 13; b.as('stone').add(new THREE.DodecahedronGeometry(0.15 + rand() * 0.25, 0).scale(1, 0.5, 1), ['#3a3234', '#2a2426', '#443a3a'][i % 3], Math.cos(q) * r, 0, Math.sin(q) * r, rand() * 6); }
    },
    rim(b, rand, a) {
      // (black rocks all round, low to the north, where beyond the hearth is the drop into the crater, glowing)
      around(a, 26, (i) => 1.6 + (i % 3) * 0.6, (x, z, q, i) => { const north = z < -a.R * 0.6, h = north ? 0.6 + (i % 2) * 0.3 : 2.4 + (i % 4) * 0.9; b.as('stone').add(new THREE.DodecahedronGeometry(1.6, 0).scale(1, h / 1.6, 1).translate(0, h * 0.5, 0), ['#2e292b', '#373133', '#29242a'][i % 3], x, 0, z, rand() * 6); });
      b.as('plain').add(new THREE.CylinderGeometry(30, 30, 0.2, 24).translate(0, -18, 0), '#ff5a18', 0, 0, -a.R - 34);
      around(a, 10, () => 26 + rand() * 8, (x, z, q, i) => { if (z < 0) return; const h = 18 + (i % 3) * 6; b.as('stone').add(new THREE.ConeGeometry(10, h, 6).translate(0, h / 2 - 6, 0), '#2a2426', x, 0, z, i); });
    },
    pillar(b, rand, p, a) {
      const h = a.pillar.high;
      for (let j = 0; j < 3; j++) b.as('stone').add(new THREE.CylinderGeometry(a.pillar.r * (0.95 - j * 0.1), a.pillar.r * (1.05 - j * 0.1), h / 3, 6).translate(0, h / 6 + (j * h) / 3, 0), ['#2e292b', '#3a3335', '#322c2e'][j], p.x, 0, p.z, p.a + j * 0.4);
    },
    shot: rock('#3a3234', 0.34),
    burst() { const g = new THREE.Group(); g.add(mesh(new THREE.ConeGeometry(0.45, 1.9, 6).translate(0, 0.95, 0), lp('#2e2829'))); g.add(mesh(new THREE.ConeGeometry(0.2, 0.6, 5).translate(0, 1.7, 0), glow('#ff7a30', 2))); return g; },
    creature: fogHeart,
    /** The First Flame in its hearth (where the great lantern would be), and Hazel kneeling beside it, wrapped in fog. */
    extra(scene, a) {
      const flame = firstFlame(), gran = hazel(), fl = spark();
      flame.g.position.set(a.lantern.x, 0, a.lantern.z);
      gran.g.position.set(a.lantern.x + 2.3, 0, a.lantern.z + 0.9);
      gran.g.rotation.y = Math.PI / 2 - 0.37; // (facing the flame)
      gran.kneel(1);
      fl.g.visible = false;
      scene.add(flame.g, gran.g, fl.g);
      const reset = () => { flame.size(0.05); gran.fog(1); gran.kneel(1); };
      reset();
      return { flame, hazel: gran, spark: fl, reset, update(t) { flame.update(t); gran.update(t); fl.update(t); } };
    },
  },
};

/**
 * The Heart of the Fog: no creature at all, but the fog itself, gathered into a heap taller than a
 * house. A great column of lumps boiling over one another, rolling out into a wide skirt of fog
 * across the ground; streams of it spiralling up round the column; two long arms of it, trailing
 * into wisps; and up in the top, its heart, a cold pale crystal in a shell of mist with splinters of
 * cold light circling it. No face. Rearing, it swells up and its arms lift; charging, it leans;
 * worn out or dazed it slumps into a low mound and its heart dims. Each bowl lit, it's a little
 * smaller and thinner. Freed, it tears apart and streams away into the sky, and the light goes out.
 */
function fogHeart() {
  const g = new THREE.Group(), body = new THREE.Group(), lumps = [], mats = [];
  g.add(body);
  const shades = ['#9aa0a8', '#8a9098', '#a8aeb6', '#7e848e'];
  const fogMat = (i, o = 0.9) => { const m = new THREE.MeshStandardMaterial({ color: shades[i % 4], roughness: 1, flatShading: true, transparent: true, opacity: o, emissive: '#1c2228', depthWrite: o > 0.6 }); m.userData.o = o; mats.push(m); return m; };
  const lump = (r, x, y, z, parent = body, o = 0.9, detail = 1) => {
    const k = mesh(new THREE.IcosahedronGeometry(r, detail), fogMat(lumps.length, o), x, y, z);
    k.userData = { x, y, z, r, ph: lumps.length * 1.7, sp: 0.8 + (lumps.length % 5) * 0.15 };
    parent.add(k); lumps.push(k);
    return k;
  };
  // The column: rings of lumps, wide at the bottom, narrowing up to the heart.
  for (let i = 0; i < 8; i++) {
    const y = 0.5 + i * 0.5, ring = 1.15 - i * 0.1, n = 5 - Math.floor(i / 3);
    for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2 + i * 0.7; lump(0.75 - i * 0.04, Math.cos(a) * ring * 0.6, y, Math.sin(a) * ring * 0.6); }
    lump(1.05 - i * 0.08, Math.sin(i * 2.1) * 0.15, y + 0.15, Math.cos(i * 1.7) * 0.15);
  }
  // Its skirt: low lumps rolling out over the ground all round.
  const skirt = new THREE.Group(); g.add(skirt);
  for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2, r = 1.7 + (j % 3) * 0.35; lump(0.55 + (j % 2) * 0.2, Math.cos(a) * r, 0.2, Math.sin(a) * r, skirt, 0.7); }
  // Streams spiralling up round the column.
  const streams = new THREE.Group(); body.add(streams);
  for (let s = 0; s < 3; s++) for (let j = 0; j < 9; j++) {
    const a = (s / 3) * Math.PI * 2 + j * 0.55, y = 0.4 + j * 0.45, r = 1.45 - j * 0.07;
    lump(0.24 - j * 0.012, Math.cos(a) * r, y, Math.sin(a) * r, streams, 0.6, 0);
  }
  // Arms, reaching out and down, trailing into wisps.
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group(); a.position.set(s * 1.0, 3.2, -0.2); body.add(a);
    for (let j = 0; j < 7; j++) lump(0.55 - j * 0.06, s * j * 0.38, -j * 0.3 + Math.sin(j) * 0.1, -j * 0.28, a, 0.9 - j * 0.07);
    return a;
  });
  // The heart: a cold crystal, in a shell of pale mist, splinters of light circling.
  const head = new THREE.Group();
  head.position.set(0, 4.3, -0.55);
  body.add(head);
  const heartMat = new THREE.MeshStandardMaterial({ color: FOG_EYE, emissive: FOG_EYE, emissiveIntensity: 2.6, roughness: 0.3, flatShading: true });
  const core = mesh(new THREE.OctahedronGeometry(0.36, 0).scale(1, 1.35, 1), heartMat);
  const inner = mesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const shell = mesh(new THREE.IcosahedronGeometry(0.62, 1), new THREE.MeshStandardMaterial({ color: '#c8e8f0', emissive: '#6a9aa8', emissiveIntensity: 0.6, transparent: true, opacity: 0.28, roughness: 0.2, flatShading: true, depthWrite: false }));
  head.add(core, inner, shell);
  const shards = Array.from({ length: 7 }, (_, i) => { const m = mesh(new THREE.OctahedronGeometry(0.07, 0).scale(0.6, 1.6, 0.6), heartMat); m.userData = { a: (i / 7) * Math.PI * 2, tilt: (i % 3) * 0.5 - 0.5, r: 0.85 + (i % 2) * 0.2 }; head.add(m); return m; });
  const glowSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(220,255,250,0.9)', 'rgba(160,220,240,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  glowSp.scale.setScalar(2.6); head.add(glowSp);
  const coldLight = new THREE.PointLight('#c8f0ff', 8, 14, 1.6);
  head.add(coldLight);
  // Soft haze about it, so its edges never look hard.
  const hazeMat = new THREE.SpriteMaterial({ map: softDot('rgba(200,208,216,0.55)', 'rgba(200,208,216,0)'), depthWrite: false, transparent: true });
  const haze = Array.from({ length: 14 }, (_, i) => { const sp = new THREE.Sprite(hazeMat.clone()); sp.userData = { a: (i / 14) * Math.PI * 2, y: 0.4 + (i % 7) * 0.65, r: 1.4 + (i % 3) * 0.5 }; sp.scale.setScalar(2.4 + (i % 3)); g.add(sp); return sp; });

  let swell = 0, lean = 0, slump = 0, small = 1;
  return {
    g, head,
    fogged() {},
    pose(st, t, dt, s, freed) {
      const k = Math.min(1, dt * 6);
      swell += ((st === 'windup' ? 1 : 0) - swell) * k;
      lean += ((st === 'charge' ? 1 : 0) - lean) * k;
      slump += ((st === 'dazed' || st === 'hurt' ? 1 : 0) - slump) * Math.min(1, dt * 4);
      small += ((1 - (s ? (s.lamps / s.bowls) * 0.28 : 0)) - small) * Math.min(1, dt * 2); // (each bowl lit, a little less of it)
      const sx = small * (1 + swell * 0.12 + slump * 0.3), sy = small * (1 + swell * 0.16 - slump * 0.6);
      body.scale.set(sx, sy, sx);
      skirt.scale.setScalar(small * (1 + slump * 0.35));
      body.rotation.x = -lean * 0.35;
      arms.forEach((a, i) => { a.rotation.x = -swell * 1.1 - lean * 0.7 + Math.sin(t * 1.6 + i) * 0.15 + slump * 0.6; a.rotation.z = (i ? -1 : 1) * (0.3 + swell * 0.6 - slump * 0.3); });
      for (const l of lumps) { const u = l.userData; l.position.set(u.x + Math.sin(t * 1.3 * u.sp + u.ph) * 0.12, u.y + Math.sin(t * 1.7 * u.sp + u.ph) * 0.1, u.z + Math.cos(t * 1.1 * u.sp + u.ph) * 0.12); l.rotation.set(t * 0.3 + u.ph, t * 0.2 * u.sp, 0); }
      streams.rotation.y = t * 0.45;
      skirt.rotation.y = -t * 0.12;
      const dim = 1 - slump * 0.6, beat = 1 + Math.sin(t * 3) * 0.08 + swell * 0.3;
      core.scale.setScalar(beat); core.rotation.y = t * 0.8;
      shell.rotation.set(t * 0.2, -t * 0.3, 0); shell.scale.setScalar(1 + Math.sin(t * 2.1) * 0.05);
      for (const m of shards) { const u = m.userData, q = u.a + t * (1.2 + swell * 2); m.position.set(Math.cos(q) * u.r, Math.sin(q * 2) * 0.15 + Math.sin(q) * u.tilt * 0.5, Math.sin(q) * u.r); m.rotation.set(t, q, 0); }
      for (const h of haze) { const u = h.userData, q = u.a + t * 0.25; h.position.set(Math.cos(q) * u.r * small, u.y * small * (1 - slump * 0.5), Math.sin(q) * u.r * small); }
      if (st === 'free') {
        // (torn apart: every lump drifts up and away, thinning to nothing; the cold light goes out)
        const q = Math.min(1, freed / 3.5);
        for (const [i, l] of lumps.entries()) { const u = l.userData, a = u.ph * 2.3; l.position.set(u.x + Math.cos(a) * q * 2.5, u.y + q * (9 + (i % 4) * 2), u.z + Math.sin(a) * q * 2.5); }
        for (const m of mats) m.opacity = m.userData.o * (1 - q);
        for (const h of haze) h.material.opacity = 0.55 * (1 - q);
        heartMat.emissiveIntensity = 2.6 * (1 - q);
        coldLight.intensity = 8 * (1 - q);
        glowSp.material.opacity = 1 - q;
        head.visible = q < 1;
        g.visible = q < 1;
      } else {
        for (const m of mats) m.opacity = m.userData.o * (0.75 + small * 0.25);
        for (const h of haze) h.material.opacity = 0.55;
        heartMat.emissiveIntensity = 2.6 * dim * (slump > 0.5 ? 0.7 + Math.random() * 0.3 : 1);
        coldLight.intensity = 8 * dim; glowSp.material.opacity = dim; head.visible = true; g.visible = true;
      }
    },
  };
}

/** The Fog Scorpion: a low armoured body on eight legs, two great claws, a tail curled up over its back. */
function scorpion() {
  const g = new THREE.Group(), shell = own('#24201c'), free = new THREE.Color('#2a1e14'), fogC = new THREE.Color('#24201c'), eye = eyes('#b03020');
  const body = new THREE.Group();
  body.position.y = 0.75;
  g.add(body);
  for (let i = 0; i < 4; i++) body.add(mesh(new THREE.IcosahedronGeometry(0.75 - i * 0.06, 0).scale(1.1, 0.45, 0.6), shell, 0, 0, -0.6 + i * 0.5));
  const head = new THREE.Group();
  head.position.set(0, 0.05, -1.05);
  body.add(head);
  head.add(mesh(new THREE.IcosahedronGeometry(0.5, 0).scale(1, 0.5, 0.8), shell));
  for (const s of [-1, 1]) head.add(mesh(new THREE.IcosahedronGeometry(0.08, 0), eye.m, s * 0.18, 0.2, -0.3));
  const claws = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.55, 0, -1.1);
    body.add(arm);
    arm.add(mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.9, 5).rotateX(Math.PI / 2).translate(0, 0, -0.45), shell));
    const pincer = new THREE.Group();
    pincer.position.z = -0.95;
    arm.add(pincer);
    pincer.add(mesh(new THREE.IcosahedronGeometry(0.35, 0).scale(0.8, 0.5, 1.2), shell));
    for (const k of [-1, 1]) pincer.add(mesh(new THREE.ConeGeometry(0.1, 0.6, 4).rotateX(-Math.PI / 2).translate(k * 0.12, 0, -0.55), shell));
    return arm;
  });
  // The tail: segments curling up and over, the sting at the end.
  const tail = new THREE.Group();
  tail.position.set(0, 0.15, 1.0);
  body.add(tail);
  const segs = [];
  let parent = tail;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Group();
    seg.position.set(0, i ? 0.42 : 0, 0);
    seg.rotation.x = i ? -0.5 : -0.9;
    parent.add(seg);
    seg.add(mesh(new THREE.IcosahedronGeometry(0.26 - i * 0.02, 0).scale(1, 1.3, 1), shell, 0, 0.2, 0));
    segs.push(seg);
    parent = seg;
  }
  parent.add(mesh(new THREE.ConeGeometry(0.12, 0.5, 5).translate(0, 0.6, 0).rotateX(-0.6), lp('#8a2a1a')));
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.6, 0, -0.5 + i * 0.4);
    body.add(leg);
    leg.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.8, 4).translate(0, 0.4, 0).rotateZ(-s * 1.1), shell));
    leg.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.8, 4).translate(0, -0.4, 0).rotateZ(s * 0.3), shell, s * 0.7, 0.3, 0));
    legs.push(leg);
  }
  let sit = 0;
  return {
    g, head, fur: shell,
    fogged(on) { shell.color.copy(on ? fogC : free); eye.fogged(on); },
    pose(st, t, dt, s, freed) {
      const sitting = st === 'dazed' || st === 'hurt';
      sit += ((sitting ? 1 : 0) - sit) * Math.min(1, dt * 4);
      const gait = st === 'charge' ? 22 : st === 'prowl' || st === 'skid' || freed > 7 ? 10 : 0;
      body.position.y = 0.75 - sit * 0.4 + (gait ? Math.abs(Math.sin(t * gait)) * 0.04 : 0);
      legs.forEach((l, i) => { l.rotation.y = gait ? Math.sin(t * gait + i * 1.3) * 0.35 : 0; });
      const up = st === 'windup' ? 1 : 0;
      claws.forEach((c, i) => { c.rotation.y = (i ? -1 : 1) * (0.3 + up * 0.4 + Math.sin(t * (up ? 12 : 3)) * 0.1); c.rotation.x = up * -0.4; });
      segs.forEach((seg, i) => { seg.rotation.x = (i ? -0.5 : -0.9) - up * 0.12 + Math.sin(t * 2 + i) * 0.04 + sit * 0.25; });
      body.rotation.z = st === 'dazed' ? Math.sin(t * 2.4) * 0.15 : 0;
    },
  };
}

/** The Fog Eagle: wings wider than a house, hooked beak, great talons. It flies (bossWorld's `fly`). */
function eagle() {
  const g = new THREE.Group(), feath = own('#24221e'), free = new THREE.Color('#7a5028'), fogC = new THREE.Color('#24221e'), eye = eyes('#e0a020');
  const pale = own('#3a3834'), paleFree = new THREE.Color('#f0ece0'), paleFog = new THREE.Color('#3a3834');
  const body = new THREE.Group();
  body.position.y = 1.1;
  g.add(body);
  body.add(mesh(new THREE.IcosahedronGeometry(1, 1).scale(0.65, 0.65, 1.2), feath));
  const head = new THREE.Group();
  head.position.set(0, 0.45, -1.15);
  body.add(head);
  head.add(mesh(new THREE.IcosahedronGeometry(0.42, 0), pale));
  head.add(mesh(new THREE.ConeGeometry(0.14, 0.45, 4).rotateX(-Math.PI / 2 - 0.5).translate(0, -0.08, -0.45), lp('#d8a030')));
  for (const s of [-1, 1]) head.add(mesh(new THREE.IcosahedronGeometry(0.07, 0), eye.m, s * 0.2, 0.08, -0.25));
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * 0.5, 0.25, -0.1);
    body.add(w);
    w.add(mesh(new THREE.BoxGeometry(2.4, 0.1, 1.2).translate(s * 1.2, 0, 0), feath));
    const tip = new THREE.Group();
    tip.position.x = s * 2.4;
    w.add(tip);
    tip.add(mesh(new THREE.BoxGeometry(2.0, 0.08, 0.9).translate(s * 1.0, 0, 0.1), feath));
    for (let k = 0; k < 4; k++) tip.add(mesh(new THREE.BoxGeometry(0.9, 0.04, 0.22).translate(s * 0.45, 0, 0), feath, s * (1.9 + k * 0.05), 0, -0.3 + k * 0.25));
    return { w, tip, s };
  });
  body.add(mesh(new THREE.BoxGeometry(1.0, 0.08, 1.2).translate(0, 0, 0.6), feath, 0, 0.05, 1.0)); // (its tail)
  const talons = [-1, 1].map((s) => { const t = new THREE.Group(); t.position.set(s * 0.3, -0.5, 0.1); body.add(t); t.add(mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.6, 4).translate(0, -0.3, 0), lp('#d8a030'))); for (let k = 0; k < 3; k++) t.add(mesh(new THREE.ConeGeometry(0.04, 0.25, 3).rotateX(-1.2).translate(0, -0.6, -0.1), lp('#1a1612'), (k - 1) * 0.07, 0, 0)); return t; });
  return {
    g, head, fur: feath,
    fogged(on) { feath.color.copy(on ? fogC : free); pale.color.copy(on ? paleFog : paleFree); eye.fogged(on); },
    pose(st, t, dt, s) {
      const ground = st === 'dazed' || st === 'hurt' || (st === 'free' && s.y < 1);
      const flap = st === 'charge' ? 0.25 : ground ? 0 : Math.sin(t * (st === 'windup' ? 9 : 4));
      wings.forEach(({ w, tip, s: side }) => {
        w.rotation.z = side * (ground ? -1.1 : flap * 0.55);
        tip.rotation.z = side * (ground ? -1.6 : flap * 0.3);
        w.rotation.y = st === 'charge' ? side * 0.35 : 0; // (swept back in the dive)
      });
      body.rotation.x = st === 'charge' ? 0.15 : st === 'windup' ? -0.3 : 0;
      talons.forEach((tl) => { tl.rotation.x = st === 'charge' ? -0.9 : 0; });
      head.rotation.z = st === 'dazed' ? Math.sin(t * 2.4) * 0.35 : 0;
      body.position.y = ground ? 0.85 : 1.1;
    },
  };
}
