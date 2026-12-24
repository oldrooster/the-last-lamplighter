// A rider for the Sled Run, for the tests: looks ahead down the slope and picks a line between the
// firs and rocks, makes for the kicker before each crevasse (and jumps at its lip), tucks when the
// way is clear. `bridge: true` takes the snow bridges instead, slowly.
import { SlopeSim, TREES, ROCKS, KICKERS, CREVASSES, STEPS, cx, hw, LENGTH } from '../src/slopeWorld.js';
// (the steps of ice, and the gap beside them, as rows of rocks, so the rider keeps clear of them)
const STEP_POSTS = STEPS.flatMap((t) => Array.from({ length: Math.ceil((t.s1 - t.s0 + 10) / 2) }, (_, i) => [0, 2, 4, 6, 8].map((dx) => ({ x: t.x0 + dx, s: t.s0 - 8 + i * 2, r: 1.4 }))).flat());

export function ride({ bridge = false, maxTime = 200, dt = 1 / 60, jumpLips = true } = {}) {
  const sim = new SlopeSim(), log = { hits: 0, falls: 0, time: 0, coins: 0, finished: false, minSpeed: Infinity };
  let target = sim.x;
  for (let i = 0; i < maxTime / dt; i++) {
    const s = sim.s;
    // Where to aim: a crevasse coming up means its kicker (or its bridge); otherwise the clearest line.
    const crev = CREVASSES.find((c) => c.s > s - 1 && c.s - s < 50);
    let jump = false, push = 1;
    // (a crevasse still a way off: keep dodging, but drift towards the kicker or the bridge)
    let prefer = null;
    if (crev && crev.s - s > 15) {
      const k = KICKERS.find((q) => q.s < crev.s && crev.s - q.s < 20);
      prefer = bridge ? cx(crev.s) + crev.bridge.off : cx(k.s) + k.off;
    }
    if (crev && !prefer) {
      if (bridge) { target = cx(crev.s) + crev.bridge.off; push = Math.abs(sim.x - target) < 0.6 ? -0.4 : -1; if (sim.speed < 6) push = 0.3; }
      else {
        const k = KICKERS.find((q) => q.s < crev.s && crev.s - q.s < 20);
        target = cx(k.s) + k.off;
        if (jumpLips && s > k.s + k.len - 0.6 && s < k.s + k.len + 0.4) jump = true;
      }
    } else {
      // The clearest line: the spot across the slope furthest from anything in the next stretch.
      const ahead = [...TREES, ...ROCKS, ...STEP_POSTS].filter((q) => q.s > s + 1 && q.s < s + 22);
      const sAim = s + 12, lo = cx(sAim) - hw(sAim) + 2, hi = cx(sAim) + hw(sAim) - 2;
      let best = target, bestScore = -Infinity;
      for (let x = lo; x <= hi; x += 0.5) {
        let clear = Infinity;
        for (const q of ahead) {
          // (where she'd pass that row, aiming at x from where she is)
          const f = (q.s - s) / (sAim - s), px = sim.x + (x - sim.x) * Math.min(1, f);
          clear = Math.min(clear, Math.abs(px - q.x) - q.r);
        }
        const score = Math.min(clear, 4) - Math.abs(x - target) * 0.05 - Math.abs(x - (prefer ?? cx(sAim))) * (prefer === null ? 0.02 : 0.12);
        if (score > bestScore) { bestScore = score; best = x; }
      }
      target = best;
    }
    const want = Math.atan2(target - sim.x, 10);
    const steer = Math.max(-1, Math.min(1, (want - sim.heading) * 3));
    if (sim.speed > 17) push = Math.min(push, 0);
    const ev = sim.update(dt, { steer, push, jump });
    if (globalThis.TRACE && i % 60 === 0) console.log(i, sim.s.toFixed(1), sim.x.toFixed(1), target.toFixed(1), sim.speed.toFixed(1), sim.heading.toFixed(2), ev.map((e) => e.type).join());
    log.time += dt;
    for (const e of ev.splice(0)) {
      if (e.type === 'hit') { log.hits++; (log.hitAt ??= []).push([+sim.s.toFixed(1), +sim.x.toFixed(1)]); }
      if (e.type === 'coin') log.coins++;
      if (e.type === 'fall') { log.falls++; sim.respawn(); }
      if (e.type === 'finish') { log.finished = true; }
    }
    if (s > 30) log.minSpeed = Math.min(log.minSpeed, sim.speed);
    if (log.finished || sim.s > LENGTH) break;
  }
  return log;
}

/** Up the four steps of ice to the secret: with the Boots, a double jump onto each. Returns how high it got. */
export function climbSteps({ boots = true, speed = 10, dt = 1 / 60 } = {}) {
  const sim = new SlopeSim();
  const first = STEPS[0];
  sim.reset({ s: first.s0 - 30, x: (first.x0 + first.x1) / 2 });
  sim.speed = speed;
  let onStep = -1, best = -1;
  for (let i = 0; i < 60 / dt; i++) {
    const next = STEPS[onStep + 1], here = STEPS[onStep];
    const tx = next ? (next.x0 + next.x1) / 2 : sim.x;
    const steer = Math.max(-1, Math.min(1, (Math.atan2(tx - sim.x, 8) - sim.heading) * 3));
    // (hold her speed steady: tuck or brake)
    const push = sim.speed < speed - 0.5 ? 1 : sim.speed > speed + 0.5 ? -1 : 0;
    const takeoff = next && (here ? sim.s > here.s1 - 1.5 : sim.s > next.s0 - 2.5);
    const jump = (sim.grounded && takeoff) || (!sim.grounded && boots && !sim.doubled && sim.vy < 0.5 && takeoff);
    const ev = sim.update(dt, { steer, push, jump, boots });
    ev.length = 0;
    const st = STEPS.findIndex((t) => sim.grounded && sim.y === t.top);
    if (st > onStep) { onStep = st; best = Math.max(best, st); }
    if (sim.secret) return { steps: best + 1, secret: true };
    if (sim.s > STEPS[3].s1 + 5) break;
  }
  return { steps: best + 1, secret: false };
}
