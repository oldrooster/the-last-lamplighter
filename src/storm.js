// What the Dust Storm looks like: draws stormWorld.js. Dusty flats in a gully, deep in a dust storm:
// rippled sand, the gully's banded walls looming out of the haze, squat rocks, thickets of cactus,
// old iron beacons on stone bases, and dust streaming past. When a gust gathers the dust thickens
// and the light browns; when it blows, it streams by in clouds.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot, flameCoin, emberMesh } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { setSurface, textured } from './surfaces.js';
import { BANDS, REDS, deadTree, cactus, agave } from './badlands.js';
import { drawStair } from './stair.js';
import { DUST, BEACON } from './stormWorld.js';

export const STORM_FOG = '#c79c6c';

/** An old beacon: a stone base, an iron post and a basket for the fire. Dark, or lit. */
function beacon() {
  const g = new THREE.Group(), iron = mat('#2c2622', { metalness: 0.5, roughness: 0.6 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(BEACON.r, BEACON.r + 0.15, BEACON.top, 7).translate(0, BEACON.top / 2, 0), mat('#8a6a52')));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.6, 6).translate(0, BEACON.top + 0.8, 0), iron));
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.4, 8, 1, true).translate(0, BEACON.top + 1.8, 0), iron);
  basket.material.side = THREE.DoubleSide;
  g.add(basket);
  // (the flames stand in the basket and flicker from their base, so they don't bob up and down)
  const fire = new THREE.Group();
  fire.position.y = BEACON.top + 1.85;
  fire.add(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 7).translate(0, 0.35, 0), glow('#ffb040', 3.5)));
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 6).translate(0, 0.22, 0), glow('#ffe7a0', 3));
  core.position.y = 0.02;
  fire.add(core);
  fire.visible = false;
  g.add(fire);
  const light = new THREE.PointLight('#ffa040', 0, 26, 1.4);
  light.position.y = BEACON.top + 2.4;
  g.add(light);
  g.userData = {
    lit: false,
    light() { this.lit = true; fire.visible = true; },
    douse() { this.lit = false; fire.visible = false; light.intensity = 0; },
    tick(t, glimmer) {
      const f = Math.sin(t * 11 + g.position.x) * 0.1 + Math.sin(t * 17.3 + g.position.z) * 0.05;
      fire.scale.set(1 - f * 0.4, 0.9 + f, 1 - f * 0.4);
      fire.rotation.y = t * 0.7;
      core.scale.y = 0.9 - f * 0.8;
      light.intensity = this.lit ? 30 * (0.9 + Math.sin(t * 9) * 0.1) : glimmer ? 3 + Math.sin(t * 2.4) * 2 : 0;
    },
  };
  return g;
}

// Two looks: the Badlands' dust, and the Volcano's fog over black rock (the Fog Wind).
const LOOKS = {
  dust: { sand: ['#d2a676', '#e0bc8c', '#b77a4c'], walls: BANDS, rocks: REDS, drift: '#dcb486', mote: ['rgba(214,168,118,0.9)', 'rgba(200,150,100,0)'],
    day: { fog: STORM_FOG, gust: '#9a6a42', density: 0.05, hemi: ['#f6dcb8', '#6a4428', 1.25], sun: ['#ffd8a0', 1.1], exposure: 1.0 },
    night: { fog: '#3a2a26', gust: '#24180f', density: 0.06, hemi: ['#8a7a96', '#22160e', 0.75], sun: ['#b0a8d8', 0.4], exposure: 1.15 } },
  fog: { sand: ['#3a3436', '#4a4244', '#5a3a2c'], walls: ['#2e292b', '#373133', '#29242a', '#3a3335', '#322c2e'], rocks: ['#3a3234', '#302a2c', '#443a3a', '#2a2426'], drift: '#5a5456', mote: ['rgba(226,230,236,0.95)', 'rgba(220,226,232,0)'], vents: true,
    day: { fog: '#9a9498', gust: '#e4e8ee', density: 0.045, hemi: ['#ffe4d4', '#4a2018', 1.2], sun: ['#ffd0a8', 1.1], exposure: 1.05 },
    night: { fog: '#4a3e44', gust: '#7a7e88', density: 0.04, hemi: ['#c08a80', '#3a2018', 1.25], sun: ['#ffb08a', 0.75], exposure: 1.35 } }, // (dark, but never so dark she can't see the way)
};

export function buildStorm(S = DUST, look = 'dust') {
  const { ROUTE, HALF, BEACONS, LANTERN, ROCKS, STACK, STAIR, SECRET, CACTI, COINS, WIND, groundAt, nearRoute } = S, K = LOOKS[look];
  const BANDS = K.walls, REDS = K.rocks;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(K.day.fog, 0.05);
  scene.background = new THREE.Color(K.day.fog);
  const rand = seeded(59), b = new Batch();
  const hemi = new THREE.HemisphereLight('#f6dcb8', '#6a4428', 1.25);
  scene.add(hemi);
  const sun = sunLight(scene);

  // --- The sand: rippled, paler on the tops of the ripples, rising into the gully's walls --------
  const W = 110, L = 200, geo = setSurface(new THREE.PlaneGeometry(W, L, 160, 300).rotateX(-Math.PI / 2).translate(0, 0, -76), 'turf');
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), surf = geo.attributes.surfA, c = new THREE.Color();
  const sandA = new THREE.Color(K.sand[0]), sandB = new THREE.Color(K.sand[1]), rust = new THREE.Color(K.sand[2]);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = groundAt(x, z);
    pos.setY(i, y);
    c.copy(sandA).lerp(sandB, Math.min(1, Math.max(0, y * 2 + 0.4)) * 0.8 + rand() * 0.2);
    c.lerp(rust, Math.max(0, Math.sin(x * 0.11 + 2) * Math.sin(z * 0.07)) * 0.5);
    surf.setXYZW(i, 0, 0, 0.3, 0.1);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, textured(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  ground.receiveShadow = true;
  scene.add(ground);

  // --- The gully's walls: banded red rock, either side all the way --------------------------------
  // (bands on a fixed grid, each block raised a little more than the one before it along its side,
  // so no two neighbours' faces ever share a height and flicker)
  b.as('stone');
  const count = { '-1': 0, 1: 0 }, BH = 2.6, walls = [];
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const [ax, az] = ROUTE[i], [bx, bz] = ROUTE[i + 1], len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
    for (let d = 0; d < len; d += 5) {
      const mx = ax + ((bx - ax) * d) / len, mz = az + ((bz - az) * d) / len;
      for (const side of [-1, 1]) {
        const out = HALF + 8 + rand() * 3, x = mx + Math.cos(yaw) * side * out, z = mz - Math.sin(yaw) * side * out;
        if (nearRoute(x, z).d < HALF + 6 || walls.some((w) => Math.hypot(w[0] - x, w[1] - z) < 3.5)) continue; // (not bunched up on the inside of a bend)
        walls.push([x, z]);
        const k = count[side]++, off = (k % 8) * 0.035 - 1.6, topBand = BH * (0.6 + ((k * 3) % 5) * 0.15);
        for (let j = 0; j < 4; j++) {
          const y0 = off + j * BH, hh = j === 3 ? topBand : BH;
          b.add(new THREE.BoxGeometry(7 - j * 0.6, hh, 6 - j * 0.5).translate(0, y0 + hh / 2, 0), BANDS[(k + j + (side > 0 ? 3 : 0)) % BANDS.length], x, 0, z, yaw + (k % 2 ? 0.08 : -0.08));
        }
      }
    }
  }

  // --- Rocks: squat stacks of red stone, the shelter from the wind ---------------------------------
  drawStair(b, STAIR, { stone: REDS[1], dark: REDS[3], moss: null });
  b.as('stone');
  for (const r of ROCKS) {
    const y = groundAt(r.x, r.z) - 0.3, top = r.top, layers = 3;
    for (let j = 0; j < layers; j++) {
      const y0 = y + ((top - y) * j) / layers, y1 = y + ((top - y) * (j + 1)) / layers, rr = r.r * (1.06 - j * 0.07);
      b.add(new THREE.CylinderGeometry(rr * 0.94, rr, y1 - y0, 7).translate(0, (y0 + y1) / 2, 0), REDS[(j + Math.round(r.x)) & 3], r.x, 0, r.z, j * 0.7 + r.z);
    }
    b.add(new THREE.DodecahedronGeometry(r.r * 0.35, 0).scale(1, 0.6, 1), REDS[2], r.x + r.r * 0.9, y + 0.15, r.z + 0.4, rand() * 6);
  }
  // Drifts of sand piled in each rock's lee.
  b.as('plain');
  for (const r of ROCKS) b.add(new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(r.r * 1.6, 0.35, r.r * 0.8), K.drift, r.x + WIND.x * (r.r + 1.4), groundAt(r.x + WIND.x * (r.r + 1.4), r.z) - 0.12, r.z + WIND.z * (r.r + 1.4), 0);

  // --- Cactus (its own height: the pricking bit is what she bumps), and scrub ----------------------
  // (or, in the Fog Wind, hot vents: a low cone of black rock, cracked, glowing from inside)
  const ventGlow = glow('#ff6a20', 2.2);
  for (const k of CACTI) {
    if (!K.vents) { cactus(b, rand, k.x, groundAt(k.x, k.z) - 0.05, k.z, 1.0); continue; }
    const y = groundAt(k.x, k.z);
    b.as('stone').add(new THREE.CylinderGeometry(0.35, 0.75, 1.1, 7).translate(0, 0.5, 0), REDS[3], k.x, y - 0.05, k.z, rand() * 6);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.3, 8).rotateX(-Math.PI / 2), ventGlow);
    core.position.set(k.x, y + 1.06, k.z);
    scene.add(core);
  }
  for (let i = 0; i < 60; i++) {
    const t = rand() * (ROUTE.length - 1), j = Math.floor(t), f = t - j, [ax, az] = ROUTE[j], [bx, bz] = ROUTE[j + 1];
    const x = ax + (bx - ax) * f + (rand() - 0.5) * HALF * 2, z = az + (bz - az) * f + (rand() - 0.5) * 4;
    if (nearRoute(x, z).d < 3 || [...ROCKS, { ...STACK, r: STACK.clear }, ...CACTI].some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 1.2)) continue;
    if (K.vents) b.as('stone').add(new THREE.ConeGeometry(0.4 + rand() * 0.4, 1.5 + rand() * 2.5, 5).translate(0, 0.7, 0), REDS[Math.floor(rand() * 4)], x, groundAt(x, z), z, rand() * 6);
    else if (rand() < 0.7) agave(b, rand, x, groundAt(x, z), z, 0.8);
    else deadTree(b, rand, x, groundAt(x, z), z, 0.9);
  }
  scene.add(b.mesh({}, look === 'dust' ? 'dust storm' : 'fog wind'));

  // --- The beacons, the lantern, the coins, the secret ----------------------------------------------
  const beacons = BEACONS.map((bc) => {
    const g = beacon();
    g.position.set(bc.x, groundAt(bc.x, bc.z) - 0.1, bc.z);
    scene.add(g);
    return g;
  });
  const dead = greatLantern(false), lit = greatLantern(true), ly = groundAt(LANTERN.x, LANTERN.z) - 0.1;
  for (const g of [dead, lit]) { g.position.set(LANTERN.x, ly, LANTERN.z); scene.add(g); }
  lit.visible = false;
  const finishLight = new THREE.PointLight('#ffb062', 0, 50, 1.3);
  finishLight.position.set(LANTERN.x, ly + 6.4, LANTERN.z);
  scene.add(finishLight);
  const coins = COINS.map((cn) => {
    const m = flameCoin();
    m.position.set(cn.x, groundAt(cn.x, cn.z) + cn.y, cn.z);
    scene.add(m);
    return m;
  });
  const secret = emberMesh('#ff5a3a');
  secret.position.set(SECRET.x, SECRET.y, SECRET.z);
  scene.add(secret);

  // --- Dust streaming past her, thicker as a gust gathers, in clouds when it blows -----------------
  const dustMat = new THREE.SpriteMaterial({ map: softDot(...K.mote), depthWrite: false, transparent: true });
  const dust = Array.from({ length: 70 }, (_, i) => {
    const s = new THREE.Sprite(dustMat.clone());
    scene.add(s);
    return { s, k: i / 70, side: ((i * 0.618) % 1) * 2 - 1, up: ((i * 0.37) % 1) * 3 };
  });

  const view = {
    scene,
    coins,
    sun,
    update(t, dt, sim, at) {
      const g = sim.now ?? { warn: 0, blow: 0 };
      beacons.forEach((bc, i) => bc.userData.tick(t, i === sim.lit));
      // (the air: thicker and browner as a gust gathers and blows)
      const thick = 1 + g.warn * 0.35 + g.blow * 0.6;
      scene.fog.density = this.density * thick;
      scene.fog.color.copy(this.fogColor).lerp(this.gustColor, g.warn * 0.4 + g.blow * 0.3);
      scene.background.copy(scene.fog.color);
      if (at) {
        const speed = 4 + g.blow * 22;
        for (const d of dust) {
          const k = (d.k + t * speed / 40) % 1;
          d.s.position.set(at.x - WIND.x * 20 + WIND.x * 40 * k + WIND.z * d.side * 14, at.y + 0.3 + d.up, at.z - WIND.z * 20 + WIND.z * 40 * k - WIND.x * d.side * 14);
          d.s.scale.setScalar(1.5 + g.blow * 3 + d.up * 0.3);
          d.s.material.opacity = 0.1 + g.warn * 0.15 + g.blow * 0.3;
        }
      }
      for (const m of coins) if (m.visible) m.rotation.y = t * 2.4 + m.position.z;
      if (secret.visible) { secret.userData.spin(t); secret.position.y = SECRET.y + Math.sin(t * 1.5) * 0.15; }
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(90, finishLight.intensity + dt * 120); }
    },
    lightBeacon(i) { beacons[i]?.userData.light(); },
    setCleared(cl) { this.cleared = cl; if (this.day !== undefined) this.setTime(this.day); },
    setTime(day) {
      this.day = day;
      const p = day ? K.day : K.night;
      this.fogColor = new THREE.Color(p.fog);
      this.gustColor = new THREE.Color(p.gust);
      this.density = p.density * (this.cleared ? 0.8 : 1);
      scene.fog.color.set(p.fog);
      scene.fog.density = this.density;
      scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]);
      hemi.groundColor.set(p.hemi[1]);
      hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]);
      sun.intensity = p.sun[1];
      sun.userData.from.set(20, 40, -10).normalize();
      return p.exposure;
    },
    lightFinish() { lit.visible = true; dead.visible = false; },
    hideSecret() { secret.visible = false; },
    reset() {
      for (const m of coins) m.visible = true;
      for (const bc of beacons) bc.userData.douse();
      lit.visible = false;
      dead.visible = true;
      finishLight.intensity = 0;
    },
  };
  view.setTime(true);
  return view;
}
