// What a zone's boss looks like: draws bossWorld.js, for any of the bosses in bosses.js, with the
// look of each (its creature, its arena, its pillars) from bossArt.js. Like the Fog Ape's view
// (apeBoss.js), which came first: fire bowls that light, the dark great lantern that blazes up at
// the end, fog streaming off the creature (less with each bowl), stars round its head when dazed, a
// pale streak showing the line of its charge, shadows where things will land, rings rolling out
// across the ground, cracks where something is about to burst up.
import * as THREE from 'three';
import { Batch, seeded, mat, glow, softDot } from './build.js';
import { greatLantern, sunLight } from './meadow.js';
import { BOWL, LOCK, WAVE, STRIKE, KINDLE, REST } from './bossWorld.js';
import { ART } from './bossArt.js';

export function buildBossView(def, sim) {
  const art = ART[def.id], a = sim.a, R = a.R;
  const scene = new THREE.Scene(), rand = seeded(def.level * 97 + 13), b = new Batch();
  scene.fog = new THREE.FogExp2(art.fog, art.density ?? 0.03);
  scene.background = new THREE.Color(art.fog);
  const hemi = new THREE.HemisphereLight(...art.hemi);
  scene.add(hemi);
  const sun = sunLight(scene);
  sun.color.set(art.sun[0]); sun.intensity = art.sun[1];

  // The arena: its floor, what walls it in, its pillars and their bowls.
  art.ground(b, rand, a);
  art.rim(b, rand, a);
  for (const p of a.pillars) {
    art.pillar(b, rand, p, a);
    // (the bowl: a squat stone pedestal and a wide shallow bowl of iron on it)
    b.as('stone').add(new THREE.CylinderGeometry(BOWL.r * 0.6, BOWL.r * 0.85, BOWL.top - 0.13, 7).translate(0, (BOWL.top - 0.18) / 2, 0), art.bowlStone ?? '#6e6e5c', p.bowl.x, -0.05, p.bowl.z);
    b.as('plain').add(new THREE.CylinderGeometry(BOWL.r + 0.12, BOWL.r * 0.6, 0.22, 10).translate(0, 0.11, 0), '#3a3430', p.bowl.x, BOWL.top - 0.2, p.bowl.z);
  }
  if (!art.noLantern) b.as('stone').add(new THREE.CylinderGeometry(1.5, 1.8, 0.5, 10).translate(0, 0.25, 0), art.bowlStone ?? '#6e6e5c', a.lantern.x, a.lantern.y, a.lantern.z);
  scene.add(b.mesh({}, def.name));

  const dark = greatLantern(false), lit = greatLantern(true);
  for (const l of [dark, lit]) { l.position.set(a.lantern.x, a.lantern.y + 0.5, a.lantern.z); scene.add(l); }
  lit.visible = false;
  if (art.noLantern) dark.visible = false;
  const extra = art.extra?.(scene, a); // (the last fight: the First Flame, and Hazel)
  const finishLight = new THREE.PointLight('#ffb062', 0, 50, 1.3);
  finishLight.position.set(a.lantern.x, a.lantern.y + 6.9, a.lantern.z);
  scene.add(finishLight);

  const fires = a.pillars.map((p) => {
    const g = new THREE.Group();
    g.position.set(p.bowl.x, BOWL.top, p.bowl.z);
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
  const marks = a.pillars.map((p) => art.mark?.(scene, p, a));
  // Glowing coals: on the ground (carry), in her hands, and in the warm bowl (flare).
  const dot = (c0, c1, sc) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(c0, c1), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); sp.scale.setScalar(sc); sp.visible = false; scene.add(sp); return sp; };
  const coalGeo = new THREE.DodecahedronGeometry(0.22, 0), coalMat = glow('#ff7a28', 2.6);
  const coals = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(coalGeo, coalMat); m.visible = false; const h = dot('rgba(255,170,80,0.9)', 'rgba(255,90,20,0)', 1.6); scene.add(m); return { m, h }; });
  const held = new THREE.Mesh(coalGeo, coalMat), heldGlow = dot('rgba(255,170,80,0.9)', 'rgba(255,90,20,0)', 1.4);
  held.visible = false; scene.add(held);
  const warmGlow = dot('rgba(255,190,100,0.95)', 'rgba(255,100,30,0)', 2.2), warmLight = new THREE.PointLight('#ff9040', 0, 8, 1.6);
  scene.add(warmLight);
  const eyes = dot('rgba(220,255,240,1)', 'rgba(160,230,255,0)', 1.3); // (it's looking round)
  const backGlow = dot('rgba(255,236,150,0.9)', 'rgba(255,200,80,0)', 1.8); // (worn out: its back, to land on) // (eyes in a totem, a rune on a stone: they glow when its bowl is lit)

  const fogMat = new THREE.SpriteMaterial({ map: softDot('rgba(210,222,210,0.55)', 'rgba(210,222,210,0)'), depthWrite: false, transparent: true });
  const drift = Array.from({ length: 34 }, () => {
    const s = new THREE.Sprite(fogMat.clone());
    s.userData = { a: rand() * Math.PI * 2, r: 2 + rand() * (R - 2), y: 0.6 + rand() * 1.8, sp: 0.03 + rand() * 0.05 };
    s.scale.setScalar(4 + rand() * 4);
    scene.add(s);
    return s;
  });

  const beast = art.creature();
  scene.add(beast.g);
  const wisps = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(fogMat.clone()); s.scale.setScalar(1.8); scene.add(s); return s; });
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.08 : 0.2; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(t) * rr, Math.sin(t) * rr); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025);
  const stars = new THREE.Group(), starMat = glow('#ffe060', 2.5);
  for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(starGeo, starMat); st.userData.a = (i / 6) * Math.PI * 2; stars.add(st); }
  stars.visible = false;
  scene.add(stars);
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1).translate(0, 0.5, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f0e8c8', transparent: true, opacity: 0, depthWrite: false }));
  scene.add(streak);

  // Things it throws, with the shadow where each will land.
  const shadowMat = () => new THREE.MeshBasicMaterial({ color: '#0e140c', transparent: true, opacity: 0.8, depthWrite: false });
  const shots = Array.from({ length: 6 }, () => {
    const g = art.shot();
    const shadow = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 32).rotateX(-Math.PI / 2), shadowMat());
    const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), shadowMat());
    spot.material.opacity = 0.4;
    g.visible = shadow.visible = spot.visible = false;
    scene.add(g, shadow, spot);
    return { g, shadow, spot };
  });
  // Rings rolling out over the ground.
  const ringMat = new THREE.MeshBasicMaterial({ color: art.wave ?? '#e8f0e0', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide });
  const rings = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, WAVE.high, 48, 1, true).translate(0, WAVE.high / 2, 0), ringMat);
    m.visible = false;
    scene.add(m);
    return m;
  });
  // Cracks where something will burst up, and what bursts.
  const strikes = Array.from({ length: 4 }, () => {
    const crack = new THREE.Mesh(new THREE.RingGeometry(0.2, STRIKE.r, 7).rotateX(-Math.PI / 2), shadowMat());
    const up = art.burst ? art.burst() : new THREE.Group();
    crack.visible = up.visible = false;
    scene.add(crack, up);
    return { crack, up, t: 9 };
  });
  const puffs = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(fogMat.clone()); s.visible = false; s.userData = { t: 9 }; scene.add(s); return s; });
  let puffNext = 0, strikeNext = 0, freedAt = -1;

  const view = {
    scene,
    sun,
    coins: [],
    reset() {
      fires.forEach((f, k) => { f.g.visible = false; f.g.scale.setScalar(1); if (marks[k]) marks[k].emissiveIntensity = 0; });
      lit.visible = false; dark.visible = !art.noLantern; finishLight.intensity = 0;
      beast.fogged(true);
      beast.g.visible = true; freedAt = -1;
      extra?.reset();
    },
    lightBowl(k) { fires[k].g.visible = true; if (marks[k]) marks[k].emissiveIntensity = 2.2; },
    /** Something has landed (or burst up) at (x, z): a puff of fog there. */
    burst(at, up = false) {
      const s = puffs[puffNext++ % puffs.length]; s.position.set(at.x, 0.6, at.z); s.userData.t = 0; s.visible = true;
      if (up) { const k = strikes[strikeNext++ % strikes.length]; k.up.position.set(at.x, 0, at.z); k.t = 0; }
    },
    extra,
    lightFinish() { if (art.noLantern) return; lit.visible = true; dark.visible = false; },
    setCleared() {},
    setTime(day) {
      const p = day
        ? { fog: art.fog, density: art.density ?? 0.03, hemi: art.hemi, sun: art.sun, exposure: 1.05 }
        : { fog: art.night ?? '#1c2a22', density: (art.density ?? 0.03) * 1.25, hemi: ['#5a7a6a', '#101a12', 0.8], sun: ['#a8c0e0', 0.4], exposure: 1.2 };
      scene.fog.color.set(p.fog); scene.fog.density = p.density; scene.background.set(p.fog);
      hemi.color.set(p.hemi[0]); hemi.groundColor.set(p.hemi[1]); hemi.intensity = p.hemi[2];
      sun.color.set(p.sun[0]); sun.intensity = p.sun[1];
      return p;
    },
    update(t, dt, s) {
      extra?.update(t, dt);
      if (lit.visible) { lit.userData.flicker(t); finishLight.intensity = Math.min(60, finishLight.intensity + dt * 60); }
      for (const [k, f] of fires.entries()) {
        // (sneak: a bowl being kindled flickers up, a little at a time, and dies back if she leaves it)
        if (!s.lit[k] && s.kindle) { const q = s.kindle[k] / KINDLE; f.g.visible = q > 0.02; f.g.scale.setScalar(0.25 + q * 0.6); }
        else if (s.lit[k]) f.g.scale.setScalar(1);
        if (f.g.visible) { f.flame.scale.set(1, 0.85 + Math.sin(t * 13 + k) * 0.15, 1); f.light.intensity = 16 * (0.9 + Math.sin(t * 9 + k) * 0.1) * f.g.scale.x; }
      }
      coals.forEach((c, i) => {
        const o = s.coals[i];
        c.m.visible = c.h.visible = !!o;
        if (!o) return;
        const fade = Math.min(1, (7 - o.t) / 2); // (cooling: dimmer at the end)
        c.m.position.set(o.x, 0.2 + Math.abs(Math.sin(t * 3 + i)) * 0.05, o.z); c.m.rotation.y = t;
        c.h.position.set(o.x, 0.4, o.z); c.h.material.opacity = 0.9 * fade * (0.8 + Math.sin(t * 8 + i) * 0.2);
      });
      held.visible = heldGlow.visible = !!s.carrying && !!s.at;
      if (held.visible) { held.position.set(s.at.x, s.at.y + 1.0, s.at.z); held.rotation.y = t * 2; heldGlow.position.copy(held.position); }
      const wb = s.way('flare') && s.warm >= 0 && !s.lit[s.warm] ? a.pillars[s.warm] : null;
      warmGlow.visible = !!wb;
      warmLight.intensity = wb ? 10 * (0.8 + Math.sin(t * 6) * 0.2) : 0;
      if (wb) { warmGlow.position.set(wb.bowl.x, BOWL.top + 0.25, wb.bowl.z); warmGlow.material.opacity = 0.75 + Math.sin(t * 6) * 0.25; warmLight.position.set(wb.bowl.x, BOWL.top + 0.6, wb.bowl.z); }
      for (const d of drift) {
        d.userData.a += d.userData.sp * dt;
        d.position.set(Math.cos(d.userData.a) * d.userData.r, d.userData.y, Math.sin(d.userData.a) * d.userData.r);
        d.material.opacity = s.free ? Math.max(0, d.material.opacity - dt * 0.3) : 0.24;
      }

      const st = s.state === 'watch' ? 'windup' : s.state === 'rest' ? 'dazed' : s.state; // (looking round: head up; worn out: slumped)
      beast.g.position.set(s.x, s.y, s.z);
      beast.g.rotation.y = s.heading + Math.PI; // (its model faces -z)
      beast.pose(st, t, dt, s, freedAt < 0 ? 0 : t - freedAt);
      stars.visible = s.state === 'dazed';
      eyes.visible = s.state === 'watch';
      if (eyes.visible) { const hp = beast.head.getWorldPosition(new THREE.Vector3()); eyes.position.set(hp.x, hp.y + 0.15, hp.z); eyes.material.opacity = 0.7 + Math.sin(t * 10) * 0.3; }
      backGlow.visible = s.state === 'rest';
      if (backGlow.visible) { backGlow.position.set(s.x, REST.high + 0.25, s.z); backGlow.material.opacity = 0.55 + Math.sin(t * 5) * 0.3; }
      if (stars.visible) {
        const hp = beast.head.getWorldPosition(new THREE.Vector3());
        stars.position.set(hp.x, hp.y + 0.85, hp.z);
        stars.children.forEach((c, i) => {
          const q = c.userData.a + t * 2.6;
          c.position.set(Math.cos(q) * 0.85, Math.sin(t * 5 + i) * 0.08, Math.sin(q) * 0.85);
          c.rotation.set(0, -q + t * 3, Math.sin(t * 4 + i) * 0.3);
        });
      }
      const fogK = s.free ? 0 : (1 - s.lamps / (s.bowls + 0.5)) * (st === 'hurt' ? 1.6 : 1);
      wisps.forEach((w, i) => {
        const up = (t * (st === 'hurt' ? 2.4 : 0.8) + i * 0.3) % 1.6;
        w.position.set(s.x + Math.sin(t * 2 + i) * 0.9, s.y + a.body.high * 0.55 + up * 1.4, s.z + Math.cos(t * 2 + i * 1.7) * 0.9);
        w.material.opacity = 0.6 * Math.min(1, fogK) * (1 - up / 1.6);
      });
      if (s.state === 'windup') {
        const ph = s.phase, kk = Math.max(0, (s.t - (ph.windup - LOCK - 0.5)) / (LOCK + 0.5));
        streak.visible = true;
        streak.material.opacity = 0.35 * Math.min(1, kk);
        streak.position.set(s.x + Math.sin(s.heading) * a.body.r, 0.13, s.z + Math.cos(s.heading) * a.body.r);
        streak.rotation.y = s.heading + Math.PI;
        streak.scale.set(1, 1, 9);
      } else streak.visible = false;

      shots.forEach((n, i) => {
        const c = s.shots[i];
        n.g.visible = n.shadow.visible = n.spot.visible = !!c;
        if (!c) return;
        const f = Math.min(1, c.t / c.flight), y0 = (c.from.y ?? 0) + a.body.high;
        n.g.position.set(c.from.x + (c.x - c.from.x) * f, y0 + (0.2 - y0) * f + Math.sin(f * Math.PI) * 4, c.from.z + (c.z - c.from.z) * f);
        n.g.rotation.set(t * 5, t * 3, 0);
        const sc = 1.2 * (0.5 + f * 0.5);
        n.shadow.position.set(c.x, 0.14, c.z);
        n.shadow.scale.setScalar(sc);
        n.spot.position.set(c.x, 0.135, c.z);
        n.spot.scale.setScalar(sc * f);
      });
      rings.forEach((m, i) => {
        const w = s.waves[i];
        m.visible = !!w && w.r > 0.2;
        if (!m.visible) return;
        m.position.set(w.x, 0.02, w.z);
        m.scale.set(w.r, 1, w.r);
        ringMat.opacity = 0.7;
      });
      // (a crack for each burst still to come; then the thing itself, up and back down)
      const pending = s.strikes;
      strikes.forEach((k, i) => {
        const c = pending[i];
        k.crack.visible = !!c && c.t > -0.2;
        if (k.crack.visible) { const f = Math.max(0, c.t) / STRIKE.warn; k.crack.position.set(c.x, 0.13, c.z); k.crack.scale.setScalar(0.4 + f * 0.6); k.crack.rotation.y = t * 0.5; }
        k.t += dt;
        k.up.visible = k.t < 0.7;
        if (k.up.visible) k.up.scale.set(1, Math.sin((k.t / 0.7) * Math.PI) * 1 + 0.01, 1);
      });
      for (const p of puffs) {
        if (!p.visible) continue;
        p.userData.t += dt;
        p.scale.setScalar(1 + p.userData.t * 4);
        p.material.opacity = Math.max(0, 0.7 - p.userData.t * 0.9);
        if (p.userData.t > 0.8) p.visible = false;
      }

      if (s.free) {
        if (freedAt < 0) { freedAt = t; beast.fogged(false); }
        const k2 = t - freedAt;
        if (k2 > 7) {
          // (it wanders off, out of the arena, and is gone)
          const q = Math.atan2(R * 0.9 - s.x, -R * 0.4 - s.z), w = Math.min(1, (k2 - 7) / 6);
          beast.g.rotation.y = q + Math.PI;
          beast.g.position.set(s.x + Math.sin(q) * w * 16, s.y + (a.attacks.includes('fly') ? w * 14 : 0), s.z + Math.cos(q) * w * 16);
        }
        if (k2 > 13) beast.g.visible = false;
      }
    },
  };
  return view;
}

