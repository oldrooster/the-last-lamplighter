// What the Fog Ape looks like: draws apeWorld.js. An old courtyard of mossy flagstones behind the
// jungle's temple, walled in by giant trees, palms and ferns; the temple's back wall stepping up on
// the north side with the dark great lantern on top; three carved stone totems with cold fire bowls.
// And the ape: huge, shaggy and dark, fog streaming off it, pale eyes. Freed, it's warm brown again.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { giantTree, palm, fern, bigLeaves } from './jungle.js';
import { R, TEMPLE, LANTERN, APE, TOTEM, BOWL, TOTEMS, PHASES, LOCK } from './apeWorld.js';

export const APE_FOG = '#7e9a80';

/** A carved totem: stacked blocks of old stone, faces cut into them, eyes that glow when its bowl is lit. */
function totem(b, rand, t) {
  const n = 4, h = TOTEM.high / n;
  for (let i = 0; i < n; i++) {
    const w = TOTEM.r * (1.55 - i * 0.12);
    const sunk = i ? 0 : 0.05; // (the bottom one sunk a little into the ground)
    b.as('blocks').add(new THREE.BoxGeometry(w, h - 0.04 + sunk, w).translate(0, (h - 0.04 + sunk) / 2, 0), ['#8a8a74', '#7a7c68', '#949480'][i % 3], t.x, i * h - sunk, t.z, -t.a + 0.6 + i * 0.05);
  }
  b.as('moss').add(new THREE.BoxGeometry(TOTEM.r * 1.6, 0.25, TOTEM.r * 1.6).translate(0, 0.125, 0), '#5a7a40', t.x, TOTEM.high - 0.02, t.z, -t.a + 0.3);
  // (the bowl: a squat stone pedestal and a wide shallow bowl of iron on it)
  b.as('stone').add(new THREE.CylinderGeometry(BOWL.r * 0.6, BOWL.r * 0.85, BOWL.top - 0.13, 7).translate(0, (BOWL.top - 0.18) / 2, 0), '#6e6e5c', t.bowl.x, -0.05, t.bowl.z);
  b.as('plain').add(new THREE.CylinderGeometry(BOWL.r + 0.12, BOWL.r * 0.6, 0.22, 10).translate(0, 0.11, 0), '#3a3430', t.bowl.x, BOWL.top - 0.2, t.bowl.z);
}

/** The faces cut into a totem, facing out from the middle: brows, and eyes that glow when lit. */
function faces(scene, t) {
  const eyes = [], h = TOTEM.high / 4, dark = mat('#2a2a22'), eyeMat = glow('#ffb44a', 0);
  for (let i = 1; i < 4; i++) {
    for (const side of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.06), eyeMat);
      // (on the face looking in at the courtyard)
      const fx = -Math.cos(t.a), fz = -Math.sin(t.a), rx = -fz, rz = fx, out = TOTEM.r * (1.55 - i * 0.12) / 2 + 0.03;
      e.position.set(t.x + fx * out + rx * side * 0.2, i * h + h * 0.62, t.z + fz * out + rz * side * 0.2);
      e.rotation.y = Math.atan2(fx, fz);
      scene.add(e);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.08), dark);
      m.position.set(t.x + fx * out, i * h + h * 0.3, t.z + fz * out);
      m.rotation.y = e.rotation.y;
      scene.add(m);
    }
  }
  return eyeMat;
}

/** The ape: body, head, long arms, short legs. Faces -z. Returns its parts for posing. */
function buildApe() {
  const fur = mat('#24201c', { roughness: 0.95, emissive: '#0e100c', emissiveIntensity: 0.3 });
  const hide = mat('#3e3630', { roughness: 0.8 }); // (face, chest, hands: bare dark skin)
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  body.position.y = 1.2;
  // A barrel of a body, leaning forward, and a great hump of shoulders over it.
  body.add(new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10).scale(1, 1.05, 0.85).translate(0, 0.25, 0.05), fur));
  body.add(new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10).scale(1.45, 0.75, 1.0).translate(0, 1.0, -0.15), fur));
  body.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8).scale(1.2, 0.9, 0.45).translate(0, 0.65, -0.62), hide)); // bare chest
  // Head: small for its size, low and forward between the shoulders, a crest on top, a heavy brow.
  const head = new THREE.Group();
  head.position.set(0, 1.25, -0.85);
  body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10).scale(1, 1.05, 1), fur));
  head.add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.4, 8).scale(0.6, 1, 1.2).translate(0, 0.42, 0.08), fur)); // crest
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 8).scale(1.05, 0.85, 0.75).translate(0, -0.1, -0.24), hide)); // face and muzzle
  head.add(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.13, 0.22).translate(0, 0.12, -0.3), hide)); // brow
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1.4, 0.7, 0.7).translate(0, -0.02, -0.5), mat('#1a1614'))); // nostrils
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 6).scale(1.15, 0.5, 0.9).translate(0, -0.3, -0.3), hide);
  head.add(jaw);
  const eyeMat = glow('#d8ffe0', 2.5);
  for (const side of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeMat);
    e.position.set(side * 0.14, 0.03, -0.36);
    head.add(e);
  }
  // Arms: huge, long enough to lean on its knuckles. Legs: short and bowed.
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.15, 1.05, -0.25);
    arm.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), fur)); // shoulder
    arm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 1.2, 9).translate(0, -0.6, 0), fur));
    const fore = new THREE.Group();
    fore.position.y = -1.15;
    fore.add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.27, 1.1, 9).translate(0, -0.55, 0), fur));
    fore.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 9, 7).scale(1.1, 0.8, 1.2).translate(0, -1.15, 0), hide)); // fist
    arm.add(fore);
    body.add(arm);
    return { arm, fore, side };
  });
  const legs = [-1, 1].map((side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.5, 1.25, 0.2);
    leg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 1.0, 8).translate(0, -0.5, 0), fur));
    leg.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6).scale(1.05, 0.5, 1.5).translate(0, -1.05, -0.15), hide));
    g.add(leg);
    return leg;
  });
  g.scale.setScalar(1.15);
  return { g, body, head, jaw, arms, legs, fur, hide, eyeMat };
}

export function buildApeBoss() {
  const scene = new THREE.Scene(), rand = seeded(431), b = new Batch();
  scene.fog = new THREE.FogExp2(APE_FOG, 0.03);
  scene.background = new THREE.Color(APE_FOG);
  const hemi = new THREE.HemisphereLight('#e2f0d0', '#2f4a2a', 1.35);
  scene.add(hemi);
  const sun = sunLight(scene);

  // --- The courtyard: flagstones, moss between them, grass round the edge -----------------------
  b.as('earth').add(new THREE.CylinderGeometry(R + 14, R + 14, 1, 40).translate(0, -0.5, 0), '#4a5a34');
  const flag = 1.3;
  for (let x = -R; x <= R; x += flag) {
    for (let z = -R; z <= R; z += flag) {
      if (Math.hypot(x, z) > R - 0.4 || z < TEMPLE.z) continue;
      if (rand() < 0.08) continue; // (a missing one: earth and moss there)
      const h = 0.06 + rand() * 0.04;
      b.as('blocks').add(new THREE.BoxGeometry(flag - 0.08 - rand() * 0.06, h, flag - 0.08 - rand() * 0.06).translate(0, h / 2, 0), ['#8a8c76', '#7e806a', '#929480', '#74786a'][Math.floor(rand() * 4)], x, 0.001 * (Math.round(x * 7 + z * 3) % 5), z, (rand() - 0.5) * 0.08);
    }
  }
  // Grass and ferns round the edge, under the trees.
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2, r = R - 0.6 + rand() * 3;
    if (Math.sin(a) < -0.6 && Math.abs(Math.cos(a) * r) < TEMPLE.half + 1) continue;
    if (i % 3) fern(b, rand, Math.cos(a) * r, 0, Math.sin(a) * r, 1 + rand() * 0.5); else bigLeaves(b, rand, Math.cos(a) * r, 0, Math.sin(a) * r, 1.3);
  }
  // The jungle round: giant trees and palms, close together.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.1, r = R + 2.5 + rand() * 4, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z < TEMPLE.z - 2 && Math.abs(x) < TEMPLE.half + 2) continue;
    if (i % 3 === 0) palm(b, rand, x, 0, z, 1.2); else giantTree(b, rand, x, 0, z, 0.8 + rand() * 0.3);
  }
  // Hanging vines across the edge of the courtyard.
  b.as('moss');
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2, r = R + 0.4 + rand() * 1.5, len = 3 + rand() * 5;
    b.add(new THREE.CylinderGeometry(0.03, 0.05, len, 4).translate(0, 10 - len / 2, 0), '#4a6a32', Math.cos(a) * r, 0, Math.sin(a) * r);
  }

  // --- The temple's back wall: tiers of stone stepping up, the great lantern on top -----------------
  const tiers = 4, rise = TEMPLE.high / tiers;
  for (let i = 0; i < tiers; i++) {
    const half = TEMPLE.half + 2 - i * 1.2, depth = 8 - i * 1.4, front = TEMPLE.z - i * 0.7;
    b.as('blocks').add(new THREE.BoxGeometry(half * 2, rise, depth).translate(0, rise / 2, -depth / 2), ['#8a8a74', '#7e7e6a'][i % 2], 0, i * rise, front);
    // (creepers spilling over each step)
    for (let k = 0; k < 6; k++) b.as('leaves').add(new THREE.IcosahedronGeometry(0.5 + rand() * 0.3, 0).scale(1, 0.4, 0.6), '#3f7a34', -half + 0.6 + rand() * (half * 2 - 1.2), (i + 1) * rise, front - 0.2);
  }
  const dark = greatLantern(false), lit = greatLantern(true);
  for (const l of [dark, lit]) { l.position.set(LANTERN.x, LANTERN.y, LANTERN.z); scene.add(l); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 50, 1.3);
  finishLight.position.set(LANTERN.x, LANTERN.y + 6.4, LANTERN.z);
  scene.add(finishLight);

  // --- The totems and their fire bowls ----------------------------------------------------------------
  for (const t of TOTEMS) totem(b, rand, t);
  scene.add(b.mesh({}, 'fog ape'));
  const totemEyes = TOTEMS.map((t) => faces(scene, t));
  const fires = TOTEMS.map((t) => {
    const g = new THREE.Group();
    g.position.set(t.bowl.x, BOWL.top, t.bowl.z);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 7).translate(0, 0.3, 0), glow('#ffb040', 3.5));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,200,120,0.9)', 'rgba(255,140,40,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    halo.position.y = 0.4;
    halo.scale.setScalar(2.8);
    const light = new THREE.PointLight('#ffa850', 0, 14, 1.4);
    light.position.y = 0.8;
    g.add(flame, halo, light);
    g.visible = false;
    scene.add(g);
    return { g, flame, light };
  });

  // --- Fog: drifting over the courtyard -----------------------------------------------------------------
  const fogMat = new THREE.SpriteMaterial({ map: softDot('rgba(210,222,210,0.55)', 'rgba(210,222,210,0)'), depthWrite: false, transparent: true });
  const drift = Array.from({ length: 34 }, () => {
    const s = new THREE.Sprite(fogMat.clone());
    s.userData = { a: rand() * Math.PI * 2, r: 2 + rand() * (R - 2), y: 0.6 + rand() * 1.8, sp: 0.03 + rand() * 0.05 };
    s.scale.setScalar(4 + rand() * 4);
    scene.add(s);
    return s;
  });

  // --- The ape ----------------------------------------------------------------------------------------------
  const ape = buildApe();
  scene.add(ape.g);
  const wisps = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(fogMat.clone()); s.scale.setScalar(1.8); s.userData = { i }; scene.add(s); return s; });
  // Dazed: a ring of stars spinning round over its head.
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.08 : 0.2; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025);
  const stars = new THREE.Group(), starMat = glow('#ffe060', 2.5);
  for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(starGeo, starMat); st.userData.a = (i / 6) * Math.PI * 2; stars.add(st); }
  stars.visible = false;
  scene.add(stars);
  // The line it's about to charge along: a streak of dust on the flags.
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1).translate(0, 0.5, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f0e8c8', transparent: true, opacity: 0, depthWrite: false }));
  scene.add(streak);

  // Coconuts in the air, their shadows where they'll land, and a puff of fog where they burst.
  const nutMat = mat('#5a4a2a', { roughness: 0.9 }), nutFog = mat('#c8d8c8', { transparent: true, opacity: 0.5, depthWrite: false });
  const nuts = Array.from({ length: 6 }, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), nutMat));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), nutFog));
    const shadow = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0e140c', transparent: true, opacity: 0.8, depthWrite: false }));
    const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0e140c', transparent: true, opacity: 0.4, depthWrite: false }));
    g.visible = shadow.visible = spot.visible = false;
    scene.add(g, shadow, spot);
    return { g, shadow, spot };
  });
  const puffs = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(fogMat.clone()); s.visible = false; s.userData = { t: 9 }; scene.add(s); return s; });
  let puffNext = 0;

  let freedAt = -1, lean = 0, rear = 0, sit = 0;
  const view = {
    scene,
    sun,
    coins: [],
    reset() {
      fires.forEach((f, k) => { f.g.visible = false; totemEyes[k].emissiveIntensity = 0; });
      lit.visible = false; dark.visible = true; finishLight.intensity = 0;
      ape.fur.color.set('#24201c'); ape.fur.emissive.set('#101410'); ape.eyeMat.color.set('#d8ffe0'); ape.eyeMat.emissive.set('#d8ffe0'); ape.eyeMat.emissiveIntensity = 2.5;
      ape.g.visible = true; freedAt = -1;
    },
    lightBowl(k) { fires[k].g.visible = true; totemEyes[k].emissiveIntensity = 2.2; },
    /** A coconut has landed at (x, z): a puff of fog there. */
    burst(at) { const s = puffs[puffNext++ % puffs.length]; s.position.set(at.x, 0.6, at.z); s.userData.t = 0; s.visible = true; },
    lightFinish() { lit.visible = true; dark.visible = false; },
    setCleared() {},
    setTime(day) {
      const p = day
        ? { fog: APE_FOG, density: 0.03, hemi: ['#e2f0d0', '#2f4a2a', 1.35], sun: ['#fff0c8', 1.3], exposure: 1.05 }
        : { fog: '#1c2a22', density: 0.038, hemi: ['#5a7a6a', '#101a12', 0.8], sun: ['#a8c0e0', 0.4], exposure: 1.2 };
      scene.fog.color.set(p.fog); scene.fog.density = p.density; scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]); hemi.groundColor.set(p.hemi[1]); hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]); sun.intensity = p.sun[1];
      return p;
    },
    update(t, dt, sim) {
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(60, finishLight.intensity + dt * 60); }
      for (const [k, f] of fires.entries()) if (f.g.visible) { f.flame.scale.set(1, 0.85 + Math.sin(t * 13 + k) * 0.15, 1); f.light.intensity = 16 * (0.9 + Math.sin(t * 9 + k) * 0.1); }
      for (const s of drift) {
        s.userData.a += s.userData.sp * dt;
        s.position.set(Math.cos(s.userData.a) * s.userData.r, s.userData.y, Math.sin(s.userData.a) * s.userData.r);
        s.material.opacity = sim.free ? Math.max(0, s.material.opacity - dt * 0.3) : 0.24;
      }

      // --- The ape: where it is, which way it faces, and how it holds itself ---
      const st = sim.state, k = Math.min(1, dt * 8);
      ape.g.position.set(sim.x, 0, sim.z);
      ape.g.rotation.y = sim.heading + Math.PI; // (its model faces -z)
      lean += ((st === 'charge' ? 0.55 : st === 'prowl' || st === 'skid' ? 0.25 : 0) - lean) * k;
      rear += ((st === 'windup' ? 1 : 0) - rear) * k;
      const sitting = st === 'dazed' || st === 'hurt' || (st === 'free' && t - freedAt < 7);
      sit += ((sitting ? 1 : 0) - sit) * Math.min(1, dt * 4);
      ape.body.rotation.x = -lean + rear * 0.35 - sit * 0.1;
      ape.body.position.y = 1.2 + rear * 0.35 - sit * 0.6 + (st === 'charge' ? Math.abs(Math.sin(t * 14)) * 0.18 : st === 'prowl' ? Math.abs(Math.sin(t * 6)) * 0.06 : 0);
      ape.legs.forEach((l, i) => { l.position.y = 1.25 + rear * 0.3 - sit * 0.6; l.rotation.x = st === 'charge' ? Math.sin(t * 14 + i * Math.PI) * 0.7 : st === 'prowl' ? Math.sin(t * 6 + i * Math.PI) * 0.35 : -sit * 1.35; }); // (sitting: down on its rump, legs out in front)
      for (const a of ape.arms) {
        let x = 0.35, z = a.side * 0.12, fx = -0.15; // (leaning on its knuckles)
        if (st === 'windup') { const beat = Math.sin(t * 16 + (a.side > 0 ? 0 : Math.PI)) > 0; x = -1.4; z = -a.side * 0.5; fx = beat ? -1.6 : -1.1; } // (beating its chest)
        else if (st === 'charge') { x = Math.sin(t * 14 + (a.side > 0 ? Math.PI : 0)) * 1.1 + 0.3; fx = -0.3; }
        else if (st === 'prowl' || st === 'skid') { x = Math.sin(t * 6 + (a.side > 0 ? Math.PI : 0)) * 0.45 + 0.35; fx = -0.2; }
        else if (st === 'hurt') { x = -2.6 + Math.sin(t * 9) * 0.3; z = a.side * 0.6; }
        else if (st === 'dazed') { x = 0.2; z = a.side * (0.5 + Math.sin(t * 2 + a.side) * 0.1); fx = -0.6; }
        a.arm.rotation.x += (x - a.arm.rotation.x) * Math.min(1, dt * 14);
        a.arm.rotation.z += (z - a.arm.rotation.z) * Math.min(1, dt * 10);
        a.fore.rotation.x += (fx - a.fore.rotation.x) * Math.min(1, dt * 14);
      }
      ape.jaw.position.y = st === 'windup' || st === 'charge' ? -0.08 : st === 'dazed' ? -0.04 : 0; // (roaring)
      ape.head.rotation.z = st === 'dazed' ? Math.sin(t * 2.4) * 0.3 : 0;
      ape.head.rotation.x = st === 'windup' ? -0.35 : 0;
      // Dazed: stars round its head.
      stars.visible = st === 'dazed';
      if (stars.visible) {
        const hp = ape.head.getWorldPosition(new THREE.Vector3());
        stars.position.set(hp.x, hp.y + 0.85, hp.z);
        stars.children.forEach((s, i) => {
          const a = s.userData.a + t * 2.6;
          s.position.set(Math.cos(a) * 0.85, Math.sin(t * 5 + i) * 0.08, Math.sin(a) * 0.85);
          s.rotation.set(0, -a + t * 3, Math.sin(t * 4 + i) * 0.3);
        });
      }
      // Fog streaming off it: less with each bowl, a burst when one is lit, none once free.
      const fogK = sim.free ? 0 : (1 - sim.lamps / 3.5) * (st === 'hurt' ? 1.6 : 1);
      wisps.forEach((s, i) => {
        const up = (t * (st === 'hurt' ? 2.4 : 0.8) + i * 0.3) % 1.6;
        s.position.set(sim.x + Math.sin(t * 2 + i) * 0.9, 1.4 + up * 1.4 - sit * 0.5, sim.z + Math.cos(t * 2 + i * 1.7) * 0.9);
        s.material.opacity = 0.6 * Math.min(1, fogK) * (1 - up / 1.6);
      });
      // The charge's line, picked in the last of the wind-up.
      if (st === 'windup') {
        const ph = sim.phase, kk = Math.max(0, (sim.t - (ph.windup - LOCK - 0.5)) / (LOCK + 0.5)), len = 9;
        streak.visible = true;
        streak.material.opacity = 0.35 * Math.min(1, kk);
        streak.position.set(sim.x + Math.sin(sim.heading) * APE.r, 0.13, sim.z + Math.cos(sim.heading) * APE.r);
        streak.rotation.y = sim.heading + Math.PI; // (the plane runs along its -z)
        streak.scale.set(1, 1, len);
      } else streak.visible = false;

      // Coconuts: in an arc from its hands to where she was; their shadows grow as they come down.
      nuts.forEach((n, i) => {
        const c = sim.nuts[i];
        n.g.visible = n.shadow.visible = n.spot.visible = !!c;
        if (!c) return;
        const f = Math.min(1, c.t / c.flight);
        n.g.position.set(c.from.x + (c.x - c.from.x) * f, 2.6 + (0.2 - 2.6) * f + Math.sin(f * Math.PI) * 4, c.from.z + (c.z - c.from.z) * f);
        n.g.rotation.set(t * 5, t * 3, 0);
        const s = 1.2 * (0.5 + f * 0.5);
        n.shadow.position.set(c.x, 0.14, c.z);
        n.shadow.scale.setScalar(s);
        n.spot.position.set(c.x, 0.135, c.z);
        n.spot.scale.setScalar(s * f);
      });
      for (const s of puffs) {
        if (!s.visible) continue;
        s.userData.t += dt;
        s.scale.setScalar(1 + s.userData.t * 4);
        s.material.opacity = Math.max(0, 0.7 - s.userData.t * 0.9);
        if (s.userData.t > 0.8) s.visible = false;
      }

      // Freed: warm brown, soft dark eyes; it sits a while, then knuckle-walks off into the trees.
      if (sim.free) {
        if (freedAt < 0) { freedAt = t; ape.fur.color.set('#6a4a32'); ape.fur.emissive.set('#1a1008'); ape.eyeMat.color.set('#3a2414'); ape.eyeMat.emissive.set('#5a3010'); ape.eyeMat.emissiveIntensity = 0.6; }
        const k2 = t - freedAt;
        if (k2 > 7) {
          // off north-east, into the jungle
          const a = Math.atan2(R * 0.9 - sim.x, -R * 0.4 - sim.z);
          ape.g.rotation.y = a + Math.PI;
          const w = Math.min(1, (k2 - 7) / 6);
          ape.g.position.set(sim.x + Math.sin(a) * w * 16, 0, sim.z + Math.cos(a) * w * 16);
          ape.body.position.y = 1.2 + Math.abs(Math.sin(t * 6)) * 0.06;
        }
        if (k2 > 13) ape.g.visible = false;
      }
    },
  };
  return view;
}
