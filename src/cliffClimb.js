// The climb up the cliff behind Hazel's cottage: five rock ledges sticking out of the cliff
// face, each too high to reach with one jump (it takes the Boots' double jump), and at the top a
// little cave in the rock with a heart in it: picking it up gives Wren an extra heart, for good.
//
// climbLayout() is the plan (no three.js, so it can be tested); buildClimb() draws it and adds
// its solids.
import * as THREE from 'three';
import { naturalEdge } from './zone.js';
import { Batch, seeded } from './build.js';

export const CLIMB = {
  middle: 72, // direction (degrees) of the middle of the climb: straight behind the cottage
  rise: 2.9, // how much higher each ledge is than the last: one jump reaches about 2.2 m, two about 4.4 m
  along: 2.6, // how far along the cliff each ledge is from the last
  ledges: 5,
};
const OUT = 2.8; // how far a ledge sticks out from the cliff face (she can stand on the outer 1.8 m)
const CAVE = { half: 1.3, wall: 0.9, deep: 3.0, tall: 2.6, porch: 1.4 }; // the cave's inside, its walls, and its front step

const faceAt = (a) => naturalEdge(a) + 1; // (as meadow.js: she stops 1 m short of the cliff face)

/**
 * Where everything goes. Each piece has a frame on the cliff face ({ x, z, yaw }: local x runs
 * along the face, local +z points out of the rock towards the Meadow), and a top height.
 */
export function climbLayout(groundAt, opts = {}) {
  const C = { ...CLIMB, ...opts }, face = opts.faceAt ?? faceAt;
  const r = face(C.middle), span = (C.ledges - 1) * C.along + 3 + CAVE.half * 2 + CAVE.wall * 2;
  const frame = (along) => {
    const a = (C.middle * Math.PI) / 180 + (along - span / 2) / r, rr = face((a * 180) / Math.PI);
    return { x: Math.cos(a) * rr, z: Math.sin(a) * rr, yaw: -a - Math.PI / 2, a };
  };
  // The ground at the foot, under the first ledge.
  const f0 = frame(0), inward = (f, d) => [f.x - Math.cos(f.a) * d, f.z - Math.sin(f.a) * d];
  const base = groundAt(...inward(f0, 2));
  const ledges = [];
  for (let i = 0; i < C.ledges; i++) {
    const last = i === C.ledges - 1;
    // (the last is wider and sticks out further, a landing in front of the cave)
    ledges.push({ ...frame(i * C.along + (last ? 0.25 : 0)), top: base + C.rise * (i + 1), half: last ? 1.5 : 1.25, out: last ? 5.6 : OUT });
  }
  const top = ledges[ledges.length - 1];
  const cave = { ...frame((C.ledges - 1) * C.along + 0.25 + 1.5 + 0.15 + CAVE.half + CAVE.wall), floor: top.top, ...CAVE };
  const [hx, hz] = inward(cave, 1 + 1.1); // the heart: towards the back of the cave
  return { base, ledges, cave, heart: { x: hx, y: cave.floor + 1.1, z: hz } };
}

/**
 * Draws the ledges and the cave, and adds their solids. Returns the heart, to show and hide.
 * `opts` can move it (climbLayout's), recolour it (`greys`, `moss`, `dark`), and leave out the door.
 */
export function buildClimb(groundAt, solids, opts = {}) {
  const plan = climbLayout(groundAt, opts), rand = seeded(opts.seed ?? 91), b = new Batch();
  const greys = opts.greys ?? ['#7b7670', '#6e6a64', '#857f76'], mossCol = opts.moss ?? ['#56743f', '#4d6a40'], dark = opts.dark ?? ['#1c1a18', '#2a2724', '#24211f'];
  /** A box in a piece's frame: x0..x1 along the face, y0..y1, z0..z1 out from it. */
  const box = (f, [x0, x1], [y0, y1], [z0, z1], color, solid = true) => {
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    b.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate(0, (y0 + y1) / 2, 0), color, f.x + mx * c + mz * s, 0, f.z - mx * s + mz * c, f.yaw);
    if (solid) solids.push({ kind: 'box', o: [f.x, f.z], yaw: f.yaw, min: [x0, y0, z0], max: [x1, y1, z1] });
  };

  plan.ledges.forEach((l, i) => {
    b.as('stone');
    box(l, [-l.half, l.half], [l.top - 0.75, l.top - 0.08], [-0.8, l.out], greys[i % 3], false);
    // (under it, a wedge of rock bracing it against the cliff)
    box(l, [-l.half + 0.2, l.half - 0.2], [l.top - 1.9, l.top - 0.76], [-0.8, l.out * 0.45], greys[(i + 1) % 3], false);
    b.as('moss');
    box(l, [-l.half - 0.05, l.half + 0.05], [l.top - 0.15, l.top], [-0.75, l.out + 0.05], mossCol[0]);
    solids.push({ kind: 'box', o: [l.x, l.z], yaw: l.yaw, min: [-l.half, l.top - 1.9, -0.8], max: [l.half, l.top - 0.15, l.out] });
  });

  // The cave: a hump of rock bulging out of the cliff, with a dark hollow in it.
  const c = plan.cave, y = c.floor, inner = 1, mouth = inner + c.deep, W = c.half + c.wall;
  b.as('stone');
  box(c, [-W + 0.05, W - 0.05], [y - 1.6, y - 0.1], [-0.86, mouth + c.porch], greys[1]); // floor and front step (a touch below the top ledge's rock, so they never meet level)
  box(c, [-W, -c.half], [y - 0.1, y + c.tall + 0.05], [-0.8, mouth + 0.3], greys[0]); // walls
  box(c, [c.half, W], [y - 0.1, y + c.tall + 0.05], [-0.8, mouth + 0.3], greys[3] ?? '#736d66');
  box(c, [-W - 0.1, W + 0.1], [y + c.tall, y + c.tall + 1.3], [-0.74, mouth + 0.45], greys[2]); // roof
  box(c, [-c.half - 0.05, c.half + 0.05], [y - 0.12, y + c.tall + 0.02], [-0.68, inner], dark[0]); // back wall, in shadow
  // Inside, darker rock lining the walls and roof (set in a little, so no faces line up).
  b.as('plain');
  for (const sx of [-1, 1]) box(c, sx < 0 ? [-c.half, -c.half + 0.04] : [c.half - 0.04, c.half], [y - 0.06, y + c.tall - 0.03], [inner + 0.03, mouth + 0.27], dark[1], false);
  box(c, [-c.half + 0.03, c.half - 0.03], [y + c.tall - 0.05, y + c.tall - 0.01], [inner + 0.03, mouth + 0.42], dark[2], false);
  b.as('moss');
  box(c, [-W - 0.18, W + 0.18], [y + c.tall + 1.28, y + c.tall + 1.5], [-0.7, mouth + 0.55], mossCol[1], false);
  box(c, [-W - 0.05, W + 0.05], [y - 0.14, y], [mouth + 0.32, mouth + c.porch + 0.05], mossCol[0]);
  // A few rocks on the hump, for a rough outline.
  b.as('stone');
  for (let i = 0; i < 5; i++) {
    const lx = (rand() - 0.5) * W * 1.8, lz = 0.2 + rand() * (mouth - 0.5), co = Math.cos(c.yaw), si = Math.sin(c.yaw);
    b.add(new THREE.DodecahedronGeometry(0.5 + rand() * 0.4, 0).scale(1.2, 0.6, 1), greys[i % 3], c.x + lx * co + lz * si, y + c.tall + 1.45, c.z - lx * si + lz * co, rand() * 6);
  }
  const rock = b.mesh({}, 'cliff climb');

  // A stone door across the cave's mouth, with three round hollows in it: one lights for each
  // secret ember found. With all three lit, it sinks into the floor.
  const door = new THREE.Group(), doorSolid = { kind: 'box', o: [c.x, c.z], yaw: c.yaw, min: [-c.half, y - 0.1, mouth - 0.05], max: [c.half, y + c.tall, mouth + 0.25] };
  if (opts.door === false) { doorSolid.off = true; door.visible = false; } // (no door: the cave stands open)
  else solids.push(doorSolid);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(c.half * 2 - 0.06, c.tall - 0.04, 0.26), new THREE.MeshStandardMaterial({ color: '#8a847a', roughness: 0.9 }));
  slab.position.y = c.tall / 2;
  door.add(slab);
  const sockets = [-0.55, 0, 0.55].map((sx) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a2622', emissive: '#ff7a2a', emissiveIntensity: 0, roughness: 0.6 }));
    m.position.set(sx, c.tall * 0.62, 0.14);
    door.add(m);
    return m;
  });
  // (a flame carved above them)
  const carve = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 6).translate(0, 0.21, 0), new THREE.MeshStandardMaterial({ color: '#6e685f', roughness: 0.9 }));
  carve.position.set(0, c.tall * 0.78, 0.15);
  door.add(carve);
  const [dx, dz] = [c.x + (mouth + 0.1) * Math.sin(c.yaw), c.z + (mouth + 0.1) * Math.cos(c.yaw)];
  door.position.set(dx, y, dz);
  door.rotation.y = c.yaw;
  let sink = 0, sinking = false; // how far it has sunk (0 shut, 1 gone)

  // The heart, turning slowly in the dark at the back of the cave, and its glow.
  const heart = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.32);
  shape.bezierCurveTo(-0.08, -0.22, -0.36, -0.06, -0.36, 0.12);
  shape.bezierCurveTo(-0.36, 0.3, -0.12, 0.36, 0, 0.2);
  shape.bezierCurveTo(0.12, 0.36, 0.36, 0.3, 0.36, 0.12);
  shape.bezierCurveTo(0.36, -0.06, 0.08, -0.22, 0, -0.32);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -0.07);
  const shine = new THREE.MeshStandardMaterial({ color: '#e0283c', emissive: '#ff3048', emissiveIntensity: 0.9, roughness: 0.35 });
  const model = new THREE.Mesh(geo, shine);
  model.scale.setScalar(1.15);
  const pair = new THREE.Group(); // (what flies to her, when she picks it up)
  pair.add(model);
  heart.add(pair);
  const glow = new THREE.PointLight('#ff5060', 4, 6, 1.6);
  heart.add(glow);
  heart.position.set(plan.heart.x, plan.heart.y, plan.heart.z);

  return {
    plan, rock, heart, doorMesh: door,
    /** Shows the heart, unless she already has it. */
    show(waiting) { pair.visible = waiting; glow.visible = waiting; },
    /** She takes it: hands over its model (for the flight to her), and the glow goes out. */
    take() { glow.visible = false; return pair; },
    update(t, dt = 0) {
      if (pair.parent === heart) { pair.rotation.y = t * 1.6; pair.position.y = Math.sin(t * 2.2) * 0.08; }
      if (sinking && sink < 1) {
        sink = Math.min(1, sink + dt / 2.2);
        door.position.y = y - sink * (c.tall + 0.1) + Math.sin(t * 40) * 0.015 * (1 - sink); // (rumbling down)
        if (sink >= 1) door.visible = false;
      }
    },
    door: {
      /** Where to stand to try the door (world x, y, z). */
      at: { x: dx + Math.sin(c.yaw) * 0.9, y, z: dz + Math.cos(c.yaw) * 0.9 },
      get isOpen() { return doorSolid.off === true; },
      /** Lights one hollow for each secret ember found (up to three). */
      show(found) { sockets.forEach((s, i) => { s.material.emissiveIntensity = i < found ? 2.4 : 0; s.material.color.set(i < found ? '#ffb060' : '#2a2622'); }); },
      /** Opens it: sinking into the floor, or (`now`) already gone. */
      open(now) { doorSolid.off = true; sinking = true; if (now) { sink = 1; door.visible = false; } },
    },
  };
}

/** Whether direction `a` (degrees) is along the climb: nothing else goes at the foot of the cliff here. */
export const alongClimb = (a) => Math.abs(a - CLIMB.middle) < 17;
