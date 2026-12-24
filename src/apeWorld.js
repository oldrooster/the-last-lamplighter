// The jungle's boss: The Fog Ape. Where things are, and how the ape behaves. No three.js in here,
// so it can be unit tested; apeBoss.js draws it.
//
// When the jungle's three games are won, the fog draws back off the jungle and gathers round its
// great lantern, and takes hold of the great ape that lives in the old courtyard behind the temple.
// Wren frees it with light.
//
// A round courtyard of old flagstones, walled in by jungle, the temple's back wall rising on the
// north side with the dark great lantern high on top. Three carved stone totems stand round it,
// each with a cold fire bowl at its foot. The ape prowls after her, keeping its distance, hurling
// fog-wrapped coconuts (a shadow on the flags shows where each will land). Every so often it stops,
// beats its chest, and charges, straight at where she is: get out of the way, and if it runs into a
// totem it's knocked dizzy for a few seconds. Light that totem's fire bowl while it sits there, and
// the light burns a third of the fog off it. Each bowl lit, it gets quicker; with two lit, it throws
// three coconuts at once. Three bowls, and it's free.

export const R = 13; // the courtyard's radius (the jungle walls it in)
/** The temple's back wall, along the north side: the ape stops short of it. */
export const TEMPLE = { z: -R + 1.4, half: 7, high: 5.5 };
export const LANTERN = { x: 0, z: TEMPLE.z - 2.5, y: TEMPLE.high };
export const APE = { r: 1.1, high: 2.6, keep: 5 }; // how wide it is, how tall, how far off it keeps while prowling
export const TOTEM = { r: 0.8, high: 3.6, ring: 6.5 };
export const BOWL = { out: 1.3, r: 0.4, top: 0.95 }; // the fire bowl: how far out from its totem, how wide, how high
export const REACH = 1.25; // how near the bowl she must be to light it
export const TOTEMS = [30, 150, 270].map((deg, k) => {
  const a = (deg * Math.PI) / 180, x = Math.cos(a) * TOTEM.ring, z = Math.sin(a) * TOTEM.ring;
  return { k, a, x, z, bowl: { x: x + Math.cos(a) * BOWL.out, z: z + Math.sin(a) * BOWL.out } };
});
/** Where she starts: in the south, facing the temple. */
export const START = { x: 0, z: R - 4.5, heading: Math.PI };
export const APE_START = { x: 0, z: -3.5 };

/** Each phase (by how many bowls are lit) a little harder. */
export const PHASES = [
  { prowl: 5.0, throwEvery: 2.1, flight: 1.15, windup: 1.4, speed: 10, daze: 5.8, spread: 0 },
  { prowl: 4.5, throwEvery: 1.7, flight: 1.05, windup: 1.2, speed: 11, daze: 5.0, spread: 0 },
  { prowl: 4.0, throwEvery: 1.8, flight: 1.0, windup: 1.1, speed: 12, daze: 4.4, spread: 2.2 },
];
export const NUT = { r: 1.2, high: 1.3 }; // a coconut landing: how near hurts, unless she's this high in the air
export const PROWL_SPEED = 2;
export const CHARGE_MAX = 3; // seconds, at most, then it pulls up anyway
export const LOCK = 0.3; // the last part of the wind-up: it has picked its line and won't turn

/** The courtyard as solids, for Wren: the totems, the bowls, the temple wall, and the jungle round. */
export function apeSolids() {
  const s = [];
  for (const t of TOTEMS) {
    s.push({ kind: 'cyl', x: t.x, z: t.z, r: TOTEM.r, bottom: 0, top: TOTEM.high, look: 'totem' });
    s.push({ kind: 'cyl', x: t.bowl.x, z: t.bowl.z, r: BOWL.r, bottom: 0, top: BOWL.top, look: 'bowl' });
  }
  s.push({ kind: 'box', min: [-TEMPLE.half, 0, TEMPLE.z - 6], max: [TEMPLE.half, TEMPLE.high, TEMPLE.z], look: 'temple' });
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, len = (2 * Math.PI * (R + 1)) / n + 0.6;
    s.push({ kind: 'box', min: [-1, 0, -len / 2], max: [1, 4, len / 2], o: [Math.cos(a) * (R + 1), Math.sin(a) * (R + 1)], yaw: -a, look: 'jungle' });
  }
  return s;
}

export class ApeSim {
  constructor() {
    this.world = { solids: apeSolids(), groundAt: () => 0 };
    this.reset();
  }
  reset() {
    this.lit = [false, false, false];
    this.calm();
  }
  /** Back to prowling, nothing in the air: at the start, and after she has lost all her hearts. */
  calm() {
    this.state = 'prowl'; // 'prowl' | 'windup' | 'charge' | 'skid' | 'dazed' | 'hurt' | 'free'
    this.t = 0;
    this.x = APE_START.x; this.z = APE_START.z;
    this.heading = 0; // the way it faces (atan2 of x, z)
    this.throwIn = 1.2;
    this.nuts = []; // coconuts in the air: { x, z, from: { x, z }, t, flight }
    this.totem = -1; // the totem it's sitting dazed by
    this.hitThisCharge = false;
  }
  get lamps() { return this.lit.filter(Boolean).length; }
  get phase() { return PHASES[Math.min(2, this.lamps)]; }
  get free() { return this.state === 'free'; }

  /** A bowl she's beside. */
  bowlNear(p) { return TOTEMS.find((t) => Math.hypot(p.x - t.bowl.x, p.z - t.bowl.z) < REACH + BOWL.r); }

  #go(state) { this.state = state; this.t = 0; }

  /**
   * Moves on by dt. `wren` is her body ({ pos }), or null before she has moved. Returns what
   * happened: { throw }, { nut, hit, at }, { roar }, { charge }, { hit, at } (run into), { crash: k },
   * { skid }, { lit: k }, { free }.
   */
  update(dt, wren) {
    const ev = [], ph = this.phase, p = wren?.pos;
    this.t += dt;
    // Coconuts fly, and land.
    for (const n of this.nuts) n.t += dt;
    for (const n of this.nuts.filter((n) => n.t >= n.flight)) {
      const hit = !!p && Math.hypot(p.x - n.x, p.z - n.z) < NUT.r && p.y < NUT.high;
      ev.push({ nut: true, hit, at: { x: n.x, z: n.z } });
    }
    this.nuts = this.nuts.filter((n) => n.t < n.flight);
    if (this.state === 'free') return ev;
    const face = (x, z) => Math.atan2(x - this.x, z - this.z);

    switch (this.state) {
      case 'prowl': {
        if (!p) break;
        // After her, but keeping its distance; round the totems, not through them.
        const d = Math.hypot(p.x - this.x, p.z - this.z);
        this.heading = face(p.x, p.z);
        if (d > APE.keep) this.#move(Math.sin(this.heading) * PROWL_SPEED * dt, Math.cos(this.heading) * PROWL_SPEED * dt);
        if ((this.throwIn -= dt) <= 0) {
          this.throwIn = ph.throwEvery;
          const ux = (p.x - this.x) / (d || 1), uz = (p.z - this.z) / (d || 1);
          for (const s of ph.spread ? [0, -1, 1] : [0]) this.nuts.push({ x: p.x - uz * s * ph.spread, z: p.z + ux * s * ph.spread, from: { x: this.x, z: this.z }, t: 0, flight: ph.flight });
          ev.push({ throw: true });
        }
        if (this.t >= ph.prowl) { this.#go('windup'); ev.push({ roar: true }); }
        break;
      }
      case 'windup': {
        // It beats its chest, watching her; at the very end it picks its line.
        if (p && this.t < ph.windup - LOCK) this.heading = face(p.x, p.z);
        if (this.t >= ph.windup) { this.hitThisCharge = false; this.#go('charge'); ev.push({ charge: true }); }
        break;
      }
      case 'charge': {
        const step = ph.speed * dt;
        this.x += Math.sin(this.heading) * step;
        this.z += Math.cos(this.heading) * step;
        if (p && !this.hitThisCharge && Math.hypot(p.x - this.x, p.z - this.z) < APE.r + 0.4 && p.y < APE.high) {
          this.hitThisCharge = true;
          ev.push({ hit: true, at: { x: this.x, z: this.z }, dir: this.heading });
        }
        const tot = TOTEMS.find((t) => Math.hypot(t.x - this.x, t.z - this.z) < APE.r + TOTEM.r);
        if (tot) {
          // Into a totem: knocked back off it, and dizzy.
          const d = Math.hypot(this.x - tot.x, this.z - tot.z) || 1;
          this.x = tot.x + ((this.x - tot.x) / d) * (APE.r + TOTEM.r + 0.05);
          this.z = tot.z + ((this.z - tot.z) / d) * (APE.r + TOTEM.r + 0.05);
          this.totem = tot.k;
          this.nuts = [];
          this.#go('dazed');
          ev.push({ crash: tot.k });
        } else if (this.#atEdge() || this.t > CHARGE_MAX) {
          this.#keepIn();
          this.#go('skid');
          ev.push({ skid: true });
        }
        break;
      }
      case 'skid': {
        if (this.t >= 0.8) { this.throwIn = 0.6; this.#go('prowl'); }
        break;
      }
      case 'dazed': {
        // Her bowl, lit while it sits here, burns a third of the fog off it.
        const b = p && this.bowlNear(p);
        if (b && b.k === this.totem && !this.lit[b.k]) {
          this.lit[b.k] = true;
          ev.push({ lit: b.k });
          this.#go('hurt');
        } else if (this.t >= ph.daze) { this.throwIn = 1; this.#go('prowl'); }
        break;
      }
      case 'hurt': {
        if (this.t >= 1.8) {
          if (this.lamps === 3) { ev.push({ free: true }); this.nuts = []; this.#go('free'); }
          else { this.throwIn = 1.4; this.#go('prowl'); }
        }
        break;
      }
    }
    return ev;
  }

  #atEdge() { return Math.hypot(this.x, this.z) > R - APE.r - 0.4 || this.z < TEMPLE.z + APE.r + 0.3; }
  #keepIn() {
    const d = Math.hypot(this.x, this.z), max = R - APE.r - 0.4;
    if (d > max) { this.x *= max / d; this.z *= max / d; }
    this.z = Math.max(this.z, TEMPLE.z + APE.r + 0.3);
  }
  /** A step while prowling: never into a totem, never out of the courtyard. */
  #move(dx, dz) {
    this.x += dx; this.z += dz;
    for (const t of TOTEMS) {
      const d = Math.hypot(this.x - t.x, this.z - t.z), min = APE.r + TOTEM.r + 0.2;
      if (d < min) { this.x = t.x + ((this.x - t.x) / d) * min; this.z = t.z + ((this.z - t.z) / d) * min; }
    }
    this.#keepIn();
  }
}
