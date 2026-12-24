// The swamp's boss: The Great Eel. Where things are, and how the eel behaves. No three.js in here,
// so it can be unit tested; eelBoss.js draws it.
//
// When the swamp's three games are won, the fog draws back off the swamp and gathers in the black
// pool at its great lantern, and takes hold of the old eel that lives there. Wren frees it with light.
//
// A ring of boardwalk on stilts round a deep black pool; the dark great lantern on a rock in the
// middle. Three bells hang on posts round the ring, and three short piers run in towards the rock,
// a dark lamp at the end of each. The eel circles under the water. Now and then it rises where she
// stands and strikes down across the boardwalk: the water swells first, so she has a moment to get
// out of the way. Ring a bell and the eel comes to it, to the end of that bell's pier, and lies there
// at the surface a few seconds, dazed by the sound: light that pier's lamp in time and the light
// burns a third of the fog off it. Each lamp lit, it grows quicker; with two lit, it sends waves
// rolling out across the pool to jump. Three lamps, and it's free.

export const WATER = 0, BOTTOM = -3;
/** The ring of boardwalk round the pool. */
export const RING = { r: 11, half: 1.2, top: 0.8, segs: 30 };
/** How far out the pool goes (reeds and mud past it), and the rock in the middle. */
export const POOL_R = 18;
export const ROCK = { r: 2.4, top: 1.4 };
/** The three stations: a pier in towards the rock with a lamp at its end, and a bell on the ring a little way round. */
export const PIER = { half: 0.9, from: RING.r - RING.half + 0.1, to: 6.6 }; // (radii)
export const LAMP_R = PIER.to + 0.6; // the lamp stands at the pier's end
export const BELL_TURN = 0.62; // the bell is this far round the ring from its pier (radians)
export const STATIONS = [0, 1, 2].map((k) => {
  const a = -Math.PI / 2 + Math.PI / 3 + (k * 2 * Math.PI) / 3, b = a + BELL_TURN;
  return {
    k, a,
    lamp: { x: Math.cos(a) * LAMP_R, z: Math.sin(a) * LAMP_R },
    // where the eel lies, dazed: just past the pier's end, between it and the rock
    rest: { x: Math.cos(a) * (PIER.to - 1.9), z: Math.sin(a) * (PIER.to - 1.9) },
    bell: { x: Math.cos(b) * (RING.r - RING.half + 0.45), z: Math.sin(b) * (RING.r - RING.half + 0.45), a: b }, // (the rope, on the boardwalk's inner side)
  };
});
/** Where she starts: on the ring, in the south, facing the rock. */
export const START = { x: 0, z: RING.r, heading: Math.PI };
export const LANTERN = { x: 0, z: 0 };

/** Each phase (by how many lamps are lit) a little harder. */
export const PHASES = [
  { every: 3.4, warn: 1.25, swim: 1.6, daze: 5.6, waves: 0, quiet: 6 },
  { every: 2.7, warn: 1.05, swim: 2.1, daze: 4.8, waves: 0, quiet: 9 },
  { every: 2.3, warn: 0.95, swim: 2.6, daze: 4.2, waves: 4.6, quiet: 10 },
];
export const STRIKE = { r: 1.7, high: 1.7 }; // how near the strike's middle hurts, and how high above the boardwalk
export const WAVE = { speed: 4.2, from: 3, to: POOL_R, band: 0.55, high: 0.5 }; // a wave: jump it (over high, above the boardwalk)
export const CALLED = 1.0; // seconds for the eel to come to a rung bell
export const REACH = 1.15; // how near the bell's post or the lamp she must be

/** The boardwalk and piers as solids, and the rock, for Wren to stand on. */
export function eelSolids() {
  const s = [], { r, half, top, segs } = RING;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2, len = (2 * Math.PI * r) / segs + 0.5;
    s.push({ kind: 'box', min: [-half, top - 0.3, -len / 2], max: [half, top, len / 2], o: [Math.cos(a) * r, Math.sin(a) * r], yaw: -a, look: 'deck' });
  }
  for (const st of STATIONS) {
    const mid = (PIER.from + PIER.to) / 2, len = PIER.from - PIER.to;
    s.push({ kind: 'box', min: [-len / 2, top - 0.3, -PIER.half], max: [len / 2, top, PIER.half], o: [Math.cos(st.a) * mid, Math.sin(st.a) * mid], yaw: -st.a, look: 'pier' });
    // a round platform at the pier's end, round the lamp's post
    s.push({ kind: 'cyl', x: st.lamp.x, z: st.lamp.z, r: 1.25, bottom: top - 0.3, top, look: 'pierEnd' });
  }
  s.push({ kind: 'cyl', x: 0, z: 0, r: ROCK.r, bottom: BOTTOM, top: ROCK.top, look: 'rock' });
  return s;
}

/** The ring's middle line, nearest to (x, z): where a strike aimed at her lands. */
export const onRing = (x, z) => { const d = Math.hypot(x, z) || 1; return { x: (x / d) * RING.r, z: (z / d) * RING.r }; };

export class EelSim {
  constructor() {
    this.world = { solids: eelSolids(), groundAt: () => BOTTOM };
    this.reset();
  }
  reset() {
    this.lit = [false, false, false];
    this.calm();
  }
  /** Back to circling, nothing on the way: at the start, and after she has lost all her hearts. */
  calm() {
    this.state = 'swim'; // 'swim' | 'warn' (the water swelling) | 'strike' | 'called' | 'dazed' | 'hurt' | 'free'
    this.t = 0; // seconds in this state
    this.next = PHASES[0].every; // until the next strike
    this.waveIn = PHASES[2].waves;
    this.waves = []; // waves rolling outwards: { r, hit }
    this.station = -1;
    this.angle = Math.PI / 2; // round the pool, while circling
    this.x = 0; this.z = 4; this.y = -0.6; // the head
    this.at = null; // where a strike will land
    this.quiet = this.phase.quiet; // while the fog muffles the bells: they won't ring
  }
  get phase() { return PHASES[Math.min(2, this.lamps)]; }
  get lamps() { return this.lit.filter(Boolean).length; }
  get free() { return this.state === 'free'; }

  /** A bell she's touching, whose lamp is still dark. */
  bellNear(p) { return this.quiet > 0 ? null : STATIONS.find((st) => !this.lit[st.k] && Math.hypot(p.x - st.bell.x, p.z - st.bell.z) < REACH); }
  /** A lamp she's beside, on its pier's end. */
  lampNear(p) { return STATIONS.find((st) => Math.hypot(p.x - st.lamp.x, p.z - st.lamp.z) < REACH + 0.2 && p.y > RING.top - 0.2); }

  #go(state) { this.state = state; this.t = 0; }

  /**
   * Moves on by dt. `wren` is her body ({ pos, grounded }), or null before she has moved. Returns
   * what happened: { rang: k }, { warn }, { strike, hit }, { wave, hit }, { lit: k }, { dive }, { free }.
   */
  update(dt, wren) {
    const ev = [], ph = this.phase, p = wren?.pos;
    this.t += dt;
    // Waves roll on outwards.
    const top = RING.top;
    for (const w of this.waves) w.r += WAVE.speed * dt;
    this.waves = this.waves.filter((w) => w.r < WAVE.to);
    if (p) for (const w of this.waves) {
      if (!w.hit && Math.abs(Math.hypot(p.x, p.z) - w.r) < WAVE.band && p.y < top + WAVE.high) { w.hit = true; ev.push({ wave: true, hit: true }); }
    }
    if (this.state === 'free') { this.#swim(dt, 0.7); return ev; }

    // A rung bell calls it (unless it's already on its way, or lying dazed).
    const bell = p && this.bellNear(p);
    if (bell && !['called', 'dazed', 'hurt'].includes(this.state) && !(this.rangAt === bell.k && this.rangT > 0)) {
      this.station = bell.k;
      this.at = null;
      this.#go('called');
      this.rangAt = bell.k; this.rangT = 1.5;
      ev.push({ rang: bell.k });
    }
    this.rangT = Math.max(0, (this.rangT ?? 0) - dt);
    if (p && ['swim', 'warn', 'strike'].includes(this.state)) this.quiet = Math.max(0, this.quiet - dt);

    // With two lamps lit, waves roll out from the middle every so often (not while it lies dazed).
    if (ph.waves && p && ['swim', 'warn', 'strike'].includes(this.state) && (this.waveIn -= dt) <= 0) { this.waveIn = ph.waves; this.waves.push({ r: WAVE.from, hit: false }); ev.push({ wave: true }); }

    switch (this.state) {
      case 'swim': {
        this.#swim(dt, ph.swim);
        if (p) this.next -= dt;
        if (this.next <= 0 && p) { this.at = onRing(p.x, p.z); this.#go('warn'); ev.push({ warn: true }); }
        break;
      }
      case 'warn': {
        // Under the water, it slides over to where it'll strike.
        this.x += (this.at.x - this.x) * Math.min(1, dt * 4);
        this.z += (this.at.z - this.z) * Math.min(1, dt * 4);
        this.y = -0.5;
        if (this.t >= ph.warn) {
          const hit = !!p && Math.hypot(p.x - this.at.x, p.z - this.at.z) < STRIKE.r && p.y < top + STRIKE.high;
          ev.push({ strike: true, hit, at: this.at });
          this.#go('strike');
        }
        break;
      }
      case 'strike': {
        this.y = 2.6 * Math.sin(Math.min(1, this.t / 0.7) * Math.PI);
        if (this.t >= 0.7) { this.next = ph.every; this.at = null; this.y = -0.6; this.angle = Math.atan2(this.z, this.x); this.#go('swim'); }
        break;
      }
      case 'called': {
        const st = STATIONS[this.station], k = Math.min(1, dt * 3.2);
        this.x += (st.rest.x - this.x) * k;
        this.z += (st.rest.z - this.z) * k;
        this.y = -0.4;
        if (this.t >= CALLED) this.#go('dazed');
        break;
      }
      case 'dazed': {
        const st = STATIONS[this.station];
        this.x = st.rest.x; this.z = st.rest.z; this.y = 0.15 + Math.sin(this.t * 3) * 0.05;
        // Her lamp, lit while it lies here, burns a third of the fog off.
        const lamp = p && this.lampNear(p);
        if (lamp && lamp.k === this.station && !this.lit[lamp.k]) {
          this.lit[lamp.k] = true;
          ev.push({ lit: lamp.k });
          this.#go('hurt');
        } else if (this.t >= ph.daze) {
          ev.push({ dive: true });
          this.next = ph.every;
          this.quiet = 2;
          this.angle = Math.atan2(this.z, this.x);
          this.#go('swim');
        }
        break;
      }
      case 'hurt': {
        this.y = 0.6 + Math.abs(Math.sin(this.t * 9)) * 1.2; // (it thrashes, fog streaming off it)
        if (this.t >= 1.6) {
          if (this.lamps === 3) { ev.push({ free: true }); this.waves = []; this.#go('free'); }
          else { this.next = this.phase.every + 0.6; this.quiet = this.phase.quiet; this.waveIn = this.phase.waves; this.angle = Math.atan2(this.z, this.x); this.#go('swim'); }
        }
        break;
      }
    }
    return ev;
  }

  /** Circling the pool under the water, between the rock and the lamps. */
  #swim(dt, speed) {
    const r = 4.3;
    this.angle += (speed / r) * dt;
    const tx = Math.cos(this.angle) * r, tz = Math.sin(this.angle) * r, k = Math.min(1, dt * 2.5);
    this.x += (tx - this.x) * k;
    this.z += (tz - this.z) * k;
    this.y += (-0.6 - this.y) * k;
  }
}
