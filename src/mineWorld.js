// The Runaway Mine, seen from the side: the rails, built from the level's pieces, and the cart's
// rules. No three.js in here, so it can be unit tested; mineSide.js draws it.
//
// Everything is in a flat plane: x is along the line (left to right on the screen), y is up. The
// cart rolls on by itself; left and right slow it a little or speed it up, and Jump makes it leap
// (hold for higher; with the Boots, once more in mid-air). Rails can run one above another: leap up
// onto the higher ones, or drop off their ends onto the lower. Where the rails break off there's a
// chasm, spikes at the bottom: a fall costs a heart, and she's back at the last lantern. Boulders on
// the rails must be leapt; spiky stalactites hang low over some, and a leap there runs into them.

export const CART = { half: 0.8, high: 1.95 }; // half its length; how high Wren's head is above the rails, riding
export const SPEED = { base: 8, slow: 6.2, fast: 9.8, boost: 13, boostFor: 2.2, accel: 6, downhill: 12, ramp: 0.32 };
// (downhill: m/s more for each unit of slope down; ramp: how much quicker everything is by the end)
export const JUMP = { v: 11.5, v2: 10.5, gravity: 25, cut: 0.45, coyote: 0.12, buffer: 0.15, glideFall: 3 };
export const ROCK = { half: 0.5, high: 0.8 };
export const SPIKES = { half: 1.2, low: 2.15 }; // half their width; how high their tips hang over the rails
export const CHASM_DEEP = 4.5;

const yOn = (t, x) => t.y0 + ((x - t.x0) * (t.y1 - t.y0)) / (t.x1 - t.x0);
export { yOn };

/** Builds the rails and everything on them from a level's pieces. */
export function buildMine(level) {
  const L = { tracks: [], rocks: [], spikes: [], boosts: [], coins: [], checkpoints: [{ x: 4, y: 0 }], chasms: [], secret: null, finish: null };
  let x = 0, y = 0;
  const main = (x0, x1, y0, y1) => L.tracks.push({ x0, x1, y0, y1, upper: false });
  for (const p of level.pieces) {
    if ('run' in p) {
      const len = p.run, rise = p.rise ?? 0, at = (d) => y + (rise * d) / len;
      // The main rails, broken by any gaps in this stretch.
      const gaps = (p.gaps ?? []).map(([d, w]) => [d, d + w]).sort((a, b) => a[0] - b[0]);
      let from = 0;
      for (const [g0, g1] of gaps) {
        main(x + from, x + g0, at(from), at(g0));
        L.chasms.push({ x0: x + g0, x1: x + g1, y: at(g0) });
        from = g1;
      }
      main(x + from, x + len, at(from), y + rise);
      for (const d of p.rocks ?? []) L.rocks.push({ x: x + d, y: at(d) });
      for (const d of p.spikes ?? []) L.spikes.push({ x: x + d, y: at(d) });
      if (p.boost) L.boosts.push({ x0: x, x1: x + len });
      for (let i = 0; i < (p.coins ?? 0); i++) { const d = ((i + 0.5) * len) / p.coins; L.coins.push({ x: x + d, y: at(d) + 1.1 }); }
      if (p.upper) {
        const u = p.upper, ux0 = x + u.at, ux1 = ux0 + u.len, uy = at(u.at) + u.up;
        L.tracks.push({ x0: ux0, x1: ux1, y0: uy, y1: uy, upper: true });
        for (let i = 0; i < (u.coins ?? 0); i++) L.coins.push({ x: ux0 + ((i + 0.5) * u.len) / u.coins, y: uy + 1.1 });
        for (const d of u.rocks ?? []) L.rocks.push({ x: ux0 + d, y: uy });
        for (const d of u.spikes ?? []) L.spikes.push({ x: ux0 + d, y: uy });
        if (p.secret) {
          const sx0 = x + p.secret.at, sy = uy + p.secret.up;
          L.tracks.push({ x0: sx0, x1: sx0 + 8, y0: sy, y1: sy, upper: true, high: true });
          L.secret = { x: sx0 + 4.5, y: sy + 1.1 };
        }
      }
      x += len; y += rise;
    } else if ('gap' in p) {
      L.chasms.push({ x0: x, x1: x + p.gap, y });
      for (let i = 0; i < (p.coins ?? 0); i++) { const k = (i + 1) / (p.coins + 1); L.coins.push({ x: x + k * p.gap, y: y + 1.4 + 1.3 * Math.sin(Math.PI * k) }); }
      x += p.gap;
      y -= p.drop ?? 0;
    } else if (p.checkpoint) {
      L.checkpoints.push({ x: x - 3, y: yOnAny(L, x - 3) ?? y });
    } else if (p.finish) {
      main(x, x + 14, y, y);
      L.finish = { x: x + 6, y };
      x += 14;
    }
  }
  L.length = x;
  L.killY = Math.min(...L.tracks.map((t) => Math.min(t.y0, t.y1))) - CHASM_DEEP - 3;
  return L;
}

/** The height of the main (lowest) rails at x, if there are any there. */
function yOnAny(L, x) {
  const t = L.tracks.find((t) => !t.upper && x >= t.x0 && x <= t.x1);
  return t ? yOn(t, x) : null;
}

export class MineSim {
  constructor(level) {
    this.level = level;
    this.L = buildMine(level);
    this.airJumps = 0; // 1 with the Boots (main.js sets it)
    this.glide = false; // with Hazel's brooch (main.js sets it)
    this.reset();
  }
  reset() {
    this.got = new Set(); // coins picked up
    this.secretGot = false;
    this.done = false;
    this.place(0);
  }
  /** On the rails at checkpoint `i`, rolling, nothing on the way. */
  place(i) {
    const cp = this.L.checkpoints[i];
    this.cp = i;
    this.x = cp.x; this.y = cp.y; this.vy = 0; this.v = SPEED.base; // (rolling again)
    this.track = this.L.tracks.find((t) => !t.upper && cp.x >= t.x0 && cp.x <= t.x1) ?? null;
    this.boostT = 0; this.air = 0; this.queued = 0; this.held = false; this.jumping = false; this.airLeft = 0;
    this.hurtT = 0;
  }
  get grounded() { return !!this.track; }

  pressJump() { this.held = true; this.queued = JUMP.buffer; }
  releaseJump() { this.held = false; }

  /** Moves on by dt; `steer` is -1 (slow) to 1 (fast). Returns what happened, for sounds and sights. */
  update(dt, steer = 0) {
    const ev = [], L = this.L;
    if (this.done) return ev;
    this.hurtT = Math.max(0, this.hurtT - dt);
    // Speed: the cart's own, a little slower or faster as she leans, and racing down the steep drops.
    if (this.track && L.boosts.some((b) => this.x >= b.x0 && this.x <= b.x1) && this.boostT < SPEED.boostFor - 0.3) {
      if (this.boostT <= 0) ev.push({ boost: true });
      this.boostT = SPEED.boostFor;
    }
    this.boostT = Math.max(0, this.boostT - dt);
    // (and the further down the line, the faster it runs; down a slope, faster still)
    const pace = 1 + SPEED.ramp * Math.min(1, Math.max(0, this.x / L.length)) ** 1.5;
    const slope = this.track ? (this.track.y1 - this.track.y0) / (this.track.x1 - this.track.x0) : 0;
    const lean = steer < 0 ? SPEED.base + (SPEED.slow - SPEED.base) * -steer : SPEED.base + (SPEED.fast - SPEED.base) * steer;
    const roll = lean * pace - slope * SPEED.downhill;
    const want = this.boostT > 0 ? Math.max(SPEED.boost * (1 + (pace - 1) * 0.5), roll) : roll;
    this.v += Math.sign(want - this.v) * Math.min(Math.abs(want - this.v), SPEED.accel * dt * (this.boostT > 0 ? 3 : 1));

    // Leaping: on the rails (or just off them), or once more in the air with the Boots.
    this.queued = Math.max(0, this.queued - dt);
    if (this.track) { this.air = 0; this.airLeft = this.airJumps; } else this.air += dt;
    if (this.queued > 0 && (this.track || this.air < JUMP.coyote) && !this.jumping) {
      this.vy = JUMP.v; this.track = null; this.queued = 0; this.jumping = true; this.air = JUMP.coyote; ev.push({ jump: true });
    } else if (this.queued > 0 && !this.track && this.airLeft > 0 && this.air > 0.08) {
      this.vy = JUMP.v2; this.queued = 0; this.airLeft--; this.jumping = true; ev.push({ jump: true, again: true });
    }
    if (this.jumping && !this.held && this.vy > 0) { this.vy *= JUMP.cut; this.jumping = false; }

    const px = this.x, py = this.y;
    this.x += this.v * dt;
    // Down in a chasm, below its rails: its far wall stops the cart, and down it goes.
    const pit = !this.track && L.chasms.find((c) => px > c.x0 - CART.half && px < c.x1 && py < c.y - 0.4);
    if (pit && this.x > pit.x1 - CART.half) { this.x = pit.x1 - CART.half; this.v = 0; }
    if (this.track) {
      if (this.x <= this.track.x1) this.y = yOn(this.track, this.x);
      else {
        // Off the end: on to the next rails if they carry straight on, or out into the air.
        const next = L.tracks.find((t) => t !== this.track && this.x >= t.x0 && this.x <= t.x1 && Math.abs(yOn(t, this.x) - yOn(this.track, this.track.x1)) < 0.35);
        if (next) { this.track = next; this.y = yOn(next, this.x); }
        else { this.vy = (this.v * (this.track.y1 - this.track.y0)) / (this.track.x1 - this.track.x0); this.track = null; this.jumping = false; }
      }
    }
    if (!this.track) {
      this.vy -= JUMP.gravity * dt;
      if (this.glide && this.held && this.vy < 0) this.vy = Math.max(this.vy, -JUMP.glideFall); // (Hazel's brooch: holding Jump, the cart sinks slowly)
      this.y += this.vy * dt;
      if (this.vy <= 0) this.jumping = false;
      // Landing: coming down through a line of rails.
      if (this.vy <= 0) {
        let best = null;
        for (const t of L.tracks) {
          if (this.x < t.x0 - 0.2 || this.x > t.x1) continue; // (a little grace at the near end, none past the far end)
          const ty = yOn(t, Math.min(t.x1, Math.max(t.x0, this.x)));
          if (py >= ty - 0.08 && this.y <= ty && (!best || ty > best.ty)) best = { t, ty };
        }
        if (best) { this.track = best.t; this.y = best.ty; this.vy = 0; ev.push({ land: true }); }
      }
    }

    // What hurts: a boulder on the rails she's on, low spikes she leaps into, the chasms.
    if (this.hurtT <= 0) {
      const rock = L.rocks.find((r) => Math.abs(this.x - r.x) < CART.half + ROCK.half && this.y < r.y + ROCK.high - 0.05 && this.y > r.y - 0.6);
      if (rock) { ev.push({ hit: 'rock', at: rock }); this.hurtT = 1.2; this.vy = 7; this.track = null; this.v = Math.min(this.v, SPEED.slow); }
      const sp = L.spikes.find((s) => Math.abs(this.x - s.x) < CART.half + SPIKES.half && this.y + CART.high > s.y + SPIKES.low && this.y < s.y + SPIKES.low - 0.05); // (leaping up into the tips; riding above them, on higher rails, is fine)
      if (sp) { ev.push({ hit: 'spikes', at: sp }); this.hurtT = 1.2; this.vy = Math.min(this.vy, -3); }
    }
    if (this.y < this.floorAt(this.x) + 0.6 || this.y < L.killY) { ev.push({ fell: true }); return ev; }

    // Coins, the secret ember, the lanterns, the end of the line.
    L.coins.forEach((c, i) => { if (!this.got.has(i) && Math.abs(c.x - this.x) < 1.1 && Math.abs(c.y - (this.y + 1.0)) < 1.3) { this.got.add(i); ev.push({ coin: i }); } });
    if (L.secret && !this.secretGot && Math.abs(L.secret.x - this.x) < 1.2 && this.y > L.secret.y - 1.1 - 0.35 && this.y < L.secret.y + 0.5) { this.secretGot = true; ev.push({ secret: true }); } // (up on its rail, not brushing it from below)
    for (let i = this.cp + 1; i < L.checkpoints.length; i++) if (px < L.checkpoints[i].x && this.x >= L.checkpoints[i].x && this.track && !this.track.upper) { this.cp = i; ev.push({ checkpoint: i }); }
    if (this.x >= L.finish.x) { this.done = true; ev.push({ finish: true }); }
    return ev;
  }

  /** The bottom of the chasm under x (where she has fallen), or far below if there's none. */
  floorAt(x) {
    const c = this.L.chasms.find((c) => x > c.x0 - CART.half && x <= c.x1);
    return c && !this.track ? c.y - CHASM_DEEP : -Infinity;
  }
}
