// The zones' bosses: how they behave. No three.js in here, so it can be unit tested; bossView.js
// draws them, and bosses.js says what each one is.
//
// Each boss is a creature the fog has taken hold of, in a round arena by its zone's dark great
// lantern. It works like the Fog Ape's (apeWorld.js), which came first: three pillars (stones,
// trees, rocks, whatever suits the place) stand round the arena, each with a cold fire bowl at its
// foot. The creature prowls after Wren, and every so often winds up and charges straight at where
// she is. Get out of the way, and if it runs into a pillar it's knocked dizzy for a few seconds:
// light that pillar's bowl while it sits there, and the light burns a third of the fog off it.
// Three bowls, and it's free. Each bowl lit, it gets a little quicker and fiercer.
//
// What makes each one different is what else it does while it prowls (a boss picks any of these):
//   throw   lobs something at her (a shadow on the ground shows where it will land)
//   wave    stamps, and a ring rolls out across the ground from it: jump over it
//   strike  something bursts up out of the ground under her (a ring shows where, first): move
//   fly     it flies, circling high, and its charge is a dive along the ground
//   twice   it charges twice in a row before it rests (the second straight after the first)
//
// And each has its own way (or ways) to win, so no two fights are alike (`ways`):
//   crash   run it into a pillar, and light that pillar's bowl while it sits dazed (the first way)
//   carry   now and then what it throws lands still glowing, an old coal: pick it up before it
//           goes out, and drop it in any cold bowl (a knock makes her drop it)
//   stomp   after a charge it stops, head down, worn out: jump on its back, and it's dazed; then
//           any cold bowl will do
//   sneak   it wanders, nose down, and keeps stopping to look round: kindle a bowl by standing at
//           it, a little at a time; move while it's looking, or go near it, and it comes for her
//   flare   only one bowl at a time is warm, glowing, and the warm one moves on every few seconds:
//           light the warm one
// Later bosses have more bowls (`bowls`), and some two ways at once. The last of all fights in
// `rounds`: each round its own ways and attacks, the next round once enough bowls are lit.

export const LOCK = 0.3; // the last part of a wind-up: it has picked its line and won't turn
export const CHARGE_MAX = 3; // seconds, at most, then it pulls up anyway
export const SHOT = { r: 1.2, high: 1.3 }; // a landing: how near hurts, unless she's this high in the air
export const WAVE = { band: 0.55, high: 0.3, speed: 6.5 }; // a ring: how wide, how high she must be to clear it, how fast
export const STRIKE = { r: 1.1, warn: 1.0, high: 1.6 }; // a burst from below: how wide, how long the warning, how high it reaches
export const REACH = 1.25; // how near a bowl she must be to light it
export const BOWL = { out: 1.3, r: 0.4, top: 0.95 };
export const COAL = { r: 1.0, last: 7 }; // a glowing coal: how near to pick it up, how long before it goes out
export const KINDLE = 1.6; // seconds at a bowl, unwatched, to light it (sneak)
export const SPOT = { move: 0.9, near: 3 }; // (sneak) moving faster than this while it looks, or nearer than this, and it's seen her
export const REST = { high: 1.35, time: 2.4 }; // (stomp) how high its back is while it rests, and for how long

/** The default shape of an arena; each boss overrides what it likes. */
const DEFAULTS = {
  R: 13,
  body: { r: 1.1, high: 2.6, keep: 5 },
  pillar: { r: 0.8, high: 3.6, ring: 6.5, degs: [30, 150, 270] },
  prowlSpeed: 2,
  start: { x: 0, z: 9, heading: Math.PI }, // where she starts, facing north
  from: { x: 0, z: -3.5 }, // where it starts
  attacks: [],
  ways: ['crash'],
  bowls: 3,
  phases: [
    { prowl: 5.0, every: 2.1, flight: 1.15, windup: 1.4, speed: 10, daze: 5.8, spread: 0 },
    { prowl: 4.5, every: 1.8, flight: 1.05, windup: 1.2, speed: 11, daze: 5.0, spread: 0 },
    { prowl: 4.0, every: 1.8, flight: 1.0, windup: 1.1, speed: 12, daze: 4.4, spread: 2.2 },
  ],
};

/** A boss's whole shape, with the pillars and their bowls placed. */
export function arena(def) {
  const a = { ...DEFAULTS, ...def, body: { ...DEFAULTS.body, ...def.body }, pillar: { ...DEFAULTS.pillar, ...def.pillar } };
  // (more bowls: spaced evenly round the ring)
  if (!def.pillar?.degs && a.bowls !== 3) { const step = 360 / a.bowls, first = (270 + (a.bowls % 2 ? 0 : step / 2)) % step; a.pillar.degs = Array.from({ length: a.bowls }, (_, i) => first + i * step); } // (one due north for an odd count, none due south where she starts)
  a.pillars = a.pillar.degs.map((deg, k) => {
    const t = (deg * Math.PI) / 180, x = Math.cos(t) * a.pillar.ring, z = Math.sin(t) * a.pillar.ring;
    return { k, a: t, x, z, bowl: { x: x + Math.cos(t) * BOWL.out, z: z + Math.sin(t) * BOWL.out } };
  });
  a.lantern = a.lantern ?? { x: 0, z: -a.R + 1.6, y: 0 };
  return a;
}

/** The arena as solids, for Wren: the pillars, their bowls, the lantern's plinth, and a wall all round. */
export function bossSolids(a) {
  const s = [];
  for (const p of a.pillars) {
    s.push({ kind: 'cyl', x: p.x, z: p.z, r: a.pillar.r, bottom: 0, top: a.pillar.high, look: 'pillar' });
    s.push({ kind: 'cyl', x: p.bowl.x, z: p.bowl.z, r: BOWL.r, bottom: 0, top: BOWL.top, look: 'bowl' });
  }
  s.push({ kind: 'cyl', x: a.lantern.x, z: a.lantern.z, r: 1.1, bottom: 0, top: a.lantern.y + 9, look: 'lantern' });
  const n = 28;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, len = (2 * Math.PI * (a.R + 1)) / n + 0.6;
    s.push({ kind: 'box', min: [-1, 0, -len / 2], max: [1, 6, len / 2], o: [Math.cos(t) * (a.R + 1), Math.sin(t) * (a.R + 1)], yaw: -t, look: 'rim' });
  }
  return s;
}

const face2 = (o, x, z) => Math.atan2(x - o.x, z - o.z);

export class BossSim {
  constructor(def) {
    this.a = arena(def);
    this.world = { solids: bossSolids(this.a), groundAt: () => 0 };
    this.reset();
  }
  reset() {
    this.lit = this.a.pillars.map(() => false);
    this.kindle = this.a.pillars.map(() => 0); // (sneak) how far along each bowl is
    this.calm();
  }
  /** The round it's in (a boss that fights in rounds), by how many bowls are lit. */
  get round() { const r = this.a.rounds; return r ? r[Math.min(r.length - 1, Math.floor((this.lamps * r.length) / this.bowls))] : null; }
  way(w) { return (this.round?.ways ?? this.a.ways).includes(w); }
  /** Back to prowling, nothing in the air: at the start, and after she has lost all her hearts. */
  calm() {
    this.state = 'prowl'; // 'prowl' | 'windup' | 'charge' | 'skid' | 'dazed' | 'hurt' | 'free'
    this.t = 0;
    this.x = this.a.from.x; this.z = this.a.from.z;
    this.heading = 0; // the way it faces (atan2 of x, z)
    this.attackIn = 1.2;
    this.next = 0; // which of its attacks comes next
    this.shots = []; // things in the air: { x, z, from: { x, z }, t, flight }
    this.waves = []; // rings rolling out: { x, z, r, hit }
    this.strikes = []; // bursts coming up: { x, z, t }
    this.pillar = -1; // the pillar it's sitting dazed by
    this.hitThisCharge = false;
    this.again = false; // (with `twice`: the second charge of the pair is still to come)
    this.coals = []; // (carry) glowing coals on the ground: { x, z, t }
    this.carrying = false;
    this.warm = this.lit.findIndex((l) => !l); // (flare) the bowl that's warm now
    this.warmT = 0;
    this.lookIn = 3; // (sneak) until it next stops to look round
    this.wander = null;
    this.coalNext = 0;
  }
  /** She's been knocked: anything she carried, she drops (and it goes out). */
  drop() { this.carrying = false; }
  /** How many bowls in all, and how many lit. */
  get bowls() { return this.lit.length; }
  get lamps() { return this.lit.filter(Boolean).length; }
  get phase() { return this.a.phases[Math.min(this.a.phases.length - 1, Math.floor((this.lamps * 3) / this.bowls))]; }
  get free() { return this.state === 'free'; }
  has(attack) { return (this.round?.attacks ?? this.a.attacks).includes(attack); }
  /** How high it is off the ground (a flier circles high, and comes down to charge and when dazed). */
  get y() {
    if (!this.has('fly')) return 0;
    return this.state === 'prowl' ? 5 : this.state === 'windup' ? 5 - Math.min(1, this.t / this.phase.windup) * 4.6 : this.state === 'skid' ? Math.min(5, this.t * 7) : 0.4;
  }

  /** A bowl she's beside. */
  bowlNear(p) { return this.a.pillars.find((t) => Math.hypot(p.x - t.bowl.x, p.z - t.bowl.z) < REACH + BOWL.r); }

  #go(state) { this.state = state; this.t = 0; }

  /**
   * Moves on by dt. `wren` is her body ({ pos }), or null before she has moved. Returns what
   * happened: { throw }, { shot, hit, at }, { stamp }, { wave hit, at }, { rumble } (a strike
   * coming), { strike, hit, at }, { roar }, { charge }, { hit, at, dir } (run into), { crash: k },
   * { skid }, { lit: k }, { free }.
   */
  update(dt, wren) {
    const ev = [], ph = this.phase, p = wren?.pos, a = this.a;
    this.t += dt;
    // Things in the air land; rings roll out; bursts come up.
    for (const n of this.shots) n.t += dt;
    for (const n of this.shots.filter((n) => n.t >= n.flight)) {
      const hit = !!p && Math.hypot(p.x - n.x, p.z - n.z) < SHOT.r && p.y < SHOT.high;
      ev.push({ shot: true, hit, at: { x: n.x, z: n.z } });
      if (n.coal && Math.hypot(n.x, n.z) < a.R - 1.5) { this.coals.push({ x: n.x, z: n.z, t: 0 }); this.attackIn += 1.5; } // (and a breather, to fetch it)
    }
    this.shots = this.shots.filter((n) => n.t < n.flight);
    for (const w of this.waves) {
      w.r += WAVE.speed * dt;
      if (p && !w.hit && Math.abs(Math.hypot(p.x - w.x, p.z - w.z) - w.r) < WAVE.band && p.y < WAVE.high) { w.hit = true; ev.push({ wave: true, hit: true, at: { x: p.x - (p.x - w.x) * 0.1, z: p.z - (p.z - w.z) * 0.1 } }); }
    }
    this.waves = this.waves.filter((w) => w.r < a.R + 1);
    for (const s of this.strikes) s.t += dt;
    for (const s of this.strikes.filter((s) => s.t >= STRIKE.warn)) {
      const hit = !!p && Math.hypot(p.x - s.x, p.z - s.z) < STRIKE.r && p.y < STRIKE.high;
      ev.push({ strike: true, hit, at: { x: s.x, z: s.z } });
    }
    this.strikes = this.strikes.filter((s) => s.t < STRIKE.warn);
    if (this.state === 'free') return ev;
    const face = (x, z) => Math.atan2(x - this.x, z - this.z);

    // Coals cool and go out; she picks one up by walking over it.
    for (const c of this.coals) c.t += dt;
    this.coals = this.coals.filter((c) => c.t < COAL.last);
    if (p && !this.carrying && p.y < 1) {
      const c = this.coals.find((c) => Math.hypot(p.x - c.x, p.z - c.z) < COAL.r);
      if (c) { this.carrying = true; this.coals = this.coals.filter((o) => o !== c); ev.push({ pick: true }); }
    }
    if (p) this.at = { x: p.x, y: p.y, z: p.z };
    // The warm bowl moves on.
    if (this.way('flare') && (this.warmT += dt) >= (this.a.warmFor ?? 6) - this.lamps * 0.35) {
      const cold = this.lit.map((l, k) => (l ? -1 : k)).filter((k) => k >= 0 && k !== this.warm);
      if (cold.length) { this.warm = cold[(this.coalNext++ * 7 + 3) % cold.length]; ev.push({ warm: this.warm }); }
      this.warmT = 0;
    }
    // Lighting a bowl, the ways that work at any time.
    if (p && this.state !== 'hurt' && this.state !== 'dazed') {
      const b = this.bowlNear(p);
      if (b && !this.lit[b.k]) {
        if (this.carrying) { this.carrying = false; return this.#light(b.k, ev); }
        if (this.way('flare') && b.k === this.warm) return this.#light(b.k, ev);
      }
      if (this.way('sneak')) {
        // (a little at a time, while it isn't looking her way)
        if (b && !this.lit[b.k] && this.state !== 'watch') {
          this.kindle[b.k] += dt;
          if (this.kindle[b.k] >= KINDLE) return this.#light(b.k, ev);
        }
      }
    }

    switch (this.state) {
      case 'prowl': {
        if (!p) break;
        if (this.way('sneak')) { this.#graze(dt, p, ev); break; }
        const d = Math.hypot(p.x - this.x, p.z - this.z);
        this.heading = face(p.x, p.z);
        // (a flier circles round her, high up; anything else comes after her, keeping its distance)
        if (this.has('fly')) {
          const want = Math.atan2(this.x - p.x, this.z - p.z) + 0.6 * dt, r = a.body.keep + 1.5;
          this.#move((p.x + Math.sin(want) * r - this.x) * Math.min(1, dt * 1.5), (p.z + Math.cos(want) * r - this.z) * Math.min(1, dt * 1.5), true);
        } else if (d > a.body.keep) this.#move(Math.sin(this.heading) * a.prowlSpeed * dt, Math.cos(this.heading) * a.prowlSpeed * dt);
        if (this.#attack(dt, p, d, ev)) break;
        if (this.t >= ph.prowl) { this.#go('windup'); ev.push({ roar: true }); }
        break;
      }
      case 'watch': {
        // (sneak) stood still, head up, looking round: move, or be near, and it's seen her
        this.heading += Math.sin(this.t * 1.7) * dt * 0.8;
        const moving = p && Math.hypot(wren.vel?.x ?? 0, wren.vel?.z ?? 0) > SPOT.move;
        if (p && (moving || Math.hypot(p.x - this.x, p.z - this.z) < SPOT.near)) { this.#go('windup'); this.t = ph.windup * 0.35; ev.push({ spotted: true, roar: true }); }
        else if (this.t >= (a.lookFor ?? 2.2)) { this.lookIn = Math.max(1.6, 4.2 - this.lamps * 0.5); this.#go('prowl'); }
        break;
      }
      case 'rest': {
        // (stomp) worn out, head down: land on its back, and it's dazed
        if (p && (wren.vel?.y ?? 0) < 0 && p.y > REST.high - 0.35 && p.y < REST.high + 0.9 && Math.hypot(p.x - this.x, p.z - this.z) < a.body.r + 0.35) {
          this.pillar = -1; this.shots = []; this.strikes = [];
          this.#go('dazed');
          ev.push({ stomp: true, crash: -1 });
        } else if (this.t >= REST.time - this.lamps * 0.15) { this.attackIn = 0.8; this.#go('prowl'); }
        break;
      }
      case 'windup': {
        if (p && this.t < ph.windup - LOCK) this.heading = face(p.x, p.z);
        if (this.t >= ph.windup) { this.hitThisCharge = false; this.#go('charge'); ev.push({ charge: true }); }
        break;
      }
      case 'charge': {
        const step = ph.speed * dt;
        this.x += Math.sin(this.heading) * step;
        this.z += Math.cos(this.heading) * step;
        if (p && !this.hitThisCharge && Math.hypot(p.x - this.x, p.z - this.z) < a.body.r + 0.4 && p.y < a.body.high) {
          this.hitThisCharge = true;
          ev.push({ hit: true, at: { x: this.x, z: this.z }, dir: this.heading });
        }
        const tot = a.pillars.find((t) => Math.hypot(t.x - this.x, t.z - this.z) < a.body.r + a.pillar.r);
        if (tot) {
          // Into a pillar: knocked back off it, and dizzy.
          const d = Math.hypot(this.x - tot.x, this.z - tot.z) || 1;
          this.x = tot.x + ((this.x - tot.x) / d) * (a.body.r + a.pillar.r + 0.05);
          this.z = tot.z + ((this.z - tot.z) / d) * (a.body.r + a.pillar.r + 0.05);
          this.pillar = tot.k;
          this.shots = []; this.strikes = [];
          this.again = false;
          // (where crashing isn't how she wins, but stomping is: it slumps there, worn out, to be landed on)
          if (this.way('stomp') && !this.way('crash')) { this.pillar = -1; this.#go('rest'); } else this.#go('dazed');
          ev.push({ crash: tot.k });
        } else if (this.#atEdge() || this.t > CHARGE_MAX) {
          this.#keepIn();
          if (this.has('twice') && !this.again) {
            // (straight round and at her again, a quicker wind-up)
            this.again = true;
            this.#go('windup');
            this.t = ph.windup * 0.45;
            ev.push({ roar: true });
          } else { this.again = false; this.#go('skid'); ev.push({ skid: true }); }
        }
        break;
      }
      case 'skid': {
        if (this.t >= 0.8) { this.attackIn = 0.6; this.#go(this.way('stomp') ? 'rest' : 'prowl'); }
        break;
      }
      case 'dazed': {
        // (run into a pillar: that pillar's bowl, if crashing is a way to win here; stomped on: any)
        const b = p && this.bowlNear(p);
        const counts = b && !this.lit[b.k] && (this.pillar === -1 || (b.k === this.pillar && this.way('crash')));
        if (counts) return this.#light(b.k, ev);
        if (this.t >= ph.daze) { this.attackIn = 1; this.#go('prowl'); }
        break;
      }
      case 'hurt': {
        if (this.t >= 1.8) {
          if (this.lamps === this.lit.length) { ev.push({ free: true }); this.shots = []; this.waves = []; this.strikes = []; this.#go('free'); }
          else { this.attackIn = 1.4; this.#go('prowl'); }
        }
        break;
      }
    }
    return ev;
  }

  #light(k, ev) {
    this.lit[k] = true;
    this.kindle[k] = KINDLE;
    ev.push({ lit: k });
    this.shots = []; this.strikes = [];
    if (this.way('flare')) { const cold = this.lit.map((l, j) => (l ? -1 : j)).filter((j) => j >= 0); this.warm = cold.length ? cold[0] : -1; this.warmT = 0; }
    this.#go('hurt');
    return ev;
  }
  /** Its throws, stamps and bursts, while it prowls. True if nothing more this step. */
  #attack(dt, p, d, ev) {
    const a = this.a, ph = this.phase, kinds = (this.round?.attacks ?? a.attacks).filter((k) => k === 'throw' || k === 'wave' || k === 'strike');
    if (!kinds.length || (this.attackIn -= dt * (this.carrying ? 0.5 : 1)) > 0) return false; // (slower while she carries a coal)
    this.attackIn = ph.every;
    const kind = kinds[this.next++ % kinds.length];
    if (kind === 'throw') {
      const ux = (p.x - this.x) / (d || 1), uz = (p.z - this.z) / (d || 1);
      // (carry: every other throw, one lands still glowing, unless there's a coal about already or she has one)
      const coal = this.way('carry') && !this.carrying && this.coals.length === 0 && this.coalNext++ % 2 === 0;
      if (coal) {
        // (the coal isn't aimed at her: it falls short and to one side, a few steps away, towards the middle)
        const side = (p.x * uz - p.z * ux) > 0 ? -1 : 1;
        this.shots.push({ x: p.x - ux * 1.5 - uz * side * 2.6, z: p.z - uz * 1.5 + ux * side * 2.6, from: { x: this.x, z: this.z, y: this.y }, t: 0, flight: ph.flight, coal: true });
      } else for (const s of ph.spread ? [0, -1, 1] : [0]) this.shots.push({ x: p.x - uz * s * ph.spread, z: p.z + ux * s * ph.spread, from: { x: this.x, z: this.z, y: this.y }, t: 0, flight: ph.flight });
      ev.push({ throw: true });
    } else if (kind === 'wave') {
      this.waves.push({ x: this.x, z: this.z, r: a.body.r, hit: false });
      if (ph.spread) this.waves.push({ x: this.x, z: this.z, r: a.body.r - 2.2, hit: false });
      ev.push({ stamp: true });
    } else {
      this.strikes.push({ x: p.x, z: p.z, t: 0 });
      if (ph.spread) for (const s of [-1, 1]) this.strikes.push({ x: p.x + Math.sin(this.heading + s * 1.6) * ph.spread, z: p.z + Math.cos(this.heading + s * 1.6) * ph.spread, t: -0.35 });
      ev.push({ rumble: true });
    }
    return false;
  }
  /** (sneak) Wandering, nose down, not looking her way; now and then it stops to look round. */
  #graze(dt, p, ev) {
    const a = this.a, d = Math.hypot(p.x - this.x, p.z - this.z);
    if (d < SPOT.near) { this.#go('windup'); this.t = this.phase.windup * 0.35; ev.push({ spotted: true, roar: true }); return; }
    if (!this.wander || Math.hypot(this.wander.x - this.x, this.wander.z - this.z) < 1) {
      const q = (this.coalNext++ * 2.39996) % (Math.PI * 2), r = 1 + ((this.coalNext * 1.7) % 3.5); // (round the middle, clear of the bowls)
      this.wander = { x: Math.cos(q) * r, z: Math.sin(q) * r };
    }
    this.heading = face2(this, this.wander.x, this.wander.z);
    this.#move(Math.sin(this.heading) * a.prowlSpeed * 0.7 * dt, Math.cos(this.heading) * a.prowlSpeed * 0.7 * dt);
    this.#attack(dt, p, d, ev);
    if ((this.lookIn -= dt) <= 0) { this.#go('watch'); this.heading = face2(this, p.x, p.z) + 0.9; ev.push({ look: true }); }
  }
  #atEdge() { return Math.hypot(this.x, this.z) > this.a.R - this.a.body.r - 0.4; }
  #keepIn() {
    const d = Math.hypot(this.x, this.z), max = this.a.R - this.a.body.r - 0.4;
    if (d > max) { this.x *= max / d; this.z *= max / d; }
  }
  /** A step while prowling: never into a pillar (unless flying over), never out of the arena. */
  #move(dx, dz, over = false) {
    this.x += dx; this.z += dz;
    if (!over) for (const t of this.a.pillars) {
      const d = Math.hypot(this.x - t.x, this.z - t.z), min = this.a.body.r + this.a.pillar.r + 0.2;
      if (d < min) { this.x = t.x + ((this.x - t.x) / d) * min; this.z = t.z + ((this.z - t.z) / d) * min; }
    }
    this.#keepIn();
  }
}
