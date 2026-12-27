// Turns a level's list of pieces into platforms, coins and hazards, and runs the
// things that move. No three.js in here, so it can be unit tested.
//
// The path starts at the origin heading towards -z, and bends as the pieces say.
// Each piece is built in its own frame (see physics.js): -z forwards, +x to the right.

import { MOVE, toWorld, toLocal, turn, floorBelow } from './physics.js';
import { BRIDGE, ROT, GUST, plankSpots, bridgeShape, gustAt, toppled } from './bridges.js';
export { gustAt };
import { VINE, MONKEY, BALL, vinePoint, feetAt, swingStep, stillVine, reachFor, grabSpin, flingOff, prowlAt, ballAt } from './vines.js';

const STONE = 2.2, MOVER = 2.8, FALLER = 2.3, FALLER_GAP = 0.5, SLICE = 1.6;
export const GEAR = 1.45; // a gear's radius
export const BUCKET = 2.2; // a waterwheel bucket's size
export const MILLSTONE = { r: 1.2, top: 0.3, arm: 0.35 }; // the stone, how high it stands, and its arm's height
export const LOG_RADIUS = 0.45;
/** Rising lava (a climb's chaser, `chase.rise`): how high it has come when the chase is `d` metres along the way. Below the start, it is lower still. */
/**
 * How fast a chaser comes on (m/s), `chaseD` along the way, with her `herD` along it: quicker towards
 * the bottom, and with `surge`, rushing up whenever it's more than `close` metres behind her, so it's
 * always right on her heels (it never just falls away behind).
 */
export function chaseSpeed(ch, chaseD, herD, finishD) {
  const k = Math.min(1, Math.max(0, chaseD / finishD));
  let v = ch.speed + (ch.end - ch.speed) * k;
  if (ch.surge) v += Math.max(0, herD - chaseD - (ch.close ?? 7)) * ch.surge;
  return v;
}
export const lavaY = (course, d) => { const sp = course.spine, i = Math.max(0, Math.min(sp.length - 1, Math.round(d / 0.5))); return sp[i].y - 0.9 + Math.min(0, d) * 0.35; };
export const SWING = { length: 3.6, weight: 0.5, period: 3.4, amp: 0.95 };
export const CRUMBLE = { shake: 1.0, fall: 1.6, back: 4 };
export const LEDGE = { len: 2.2, width: 3.2 }; // a rock ledge up a cliff, along the path and across it
export const SPRAY = { push: 2.2 }; // how fast a burst of spray off a waterfall pushes her back (m/s)
const DEG = Math.PI / 180;

export function buildCourse(level) {
  const W = level.width ?? 5.4;
  const T = level.floor ?? 3; // how thick the path is (thin in the mill, so one floor can run above another)
  const c = { solids: [], coins: [], logs: [], swings: [], vines: [], monkeys: [], bridges: [], snaps: [], gears: [], wheels: [], sweeps: [], checkpoints: [], trees: [], sprays: [], spine: [], secret: null, finish: null, lever: null, length: 0, width: W };
  const cur = { x: 0, z: 0, yaw: 0 }; // where the next piece starts, and which way it faces
  let y = 0, dist = 0, lowest = 0, lastTurnLen = 0;

  const frame = () => ({ ...cur });
  const at = (f, lx, lz, ly = y) => { const [x, z] = toWorld(f, lx, lz); return { x, y: ly, z }; };
  const box = (f, x0, x1, top, z0, z1, extra = {}) => {
    const s = { kind: 'box', min: [x0, top - T, Math.min(z0, z1)], max: [x1, top, Math.max(z0, z1)], o: [f.x, f.z], yaw: f.yaw, ...extra };
    c.solids.push(s);
    lowest = Math.min(lowest, top);
    return s;
  };
  /** Move the start of the next piece forwards, leaving a trail of points along the middle. */
  const advance = (len, yaw = cur.yaw, yAt = null) => {
    const f = { ...cur, yaw };
    for (let d = 0; d < len; d += 0.5) c.spine.push({ ...at(f, 0, -d, yAt ? yAt(d) : y), yaw, dist: dist + d });
    [cur.x, cur.z] = toWorld(f, 0, -len);
    dist += len;
  };
  const coinLine = (f, n, len) => {
    for (let i = 0; i < n; i++) c.coins.push(at(f, 0, -((i + 0.5) * len) / n, y + 1));
  };
  const coinArc = (f, n, len, y0, y1) => {
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / (n + 1);
      c.coins.push(at(f, 0, -t * len, y0 + (y1 - y0) * t + 1 + 1.6 * Math.sin(Math.PI * t)));
    }
  };

  /** Bursts of spray off a waterfall across `len` metres of path from frame f: warned of, then they push her back. */
  const spray = (f, len, o, low = y) => c.sprays.push({ f, len, every: o.every ?? 3.5, phase: o.phase ?? c.sprays.length * 1.3, from: dist, to: dist + len, low, high: y });

  for (const p of level.pieces) {
    (c.marks ??= []).push({ kind: Object.keys(p)[0], d: dist }); // (where each piece starts along the way: for checks)
    const f = frame();
    if ('start' in p) {
      box(f, -W / 2, W / 2, y, 0, -p.start, { look: 'path' });
      c.checkpoints.push({ ...at(f, 0, -3), yaw: f.yaw, dist: dist + 3, start: true });
      if (p.below) {
        // The secret, down behind where she starts: off the back edge, a stair of little ledges
        // going down into the dark, each `below[i]` lower (too far up for one jump, so the Boots
        // bring her back up). The ember is on the bottom one, well out of sight from the start.
        const LEN = 2.6, GAP = 1.3;
        let top = y, z0 = GAP, spot;
        for (const drop of p.below) {
          top -= drop;
          box(f, -1.3, 1.3, top, z0, z0 + LEN, { look: 'ledge' });
          spot = at(f, 0, z0 + LEN / 2, top);
          z0 += LEN + GAP;
        }
        c.secret = { x: spot.x, y: top + 1, z: spot.z };
      }
      advance(p.start);
    } else if ('path' in p) {
      y += p.rise ?? 0;
      const bend = ((p.left ?? 0) - (p.right ?? 0)) * DEG, w = p.width ?? W;
      if (!bend) {
        box(f, -w / 2, w / 2, y, 0, -p.path, p.slick ? { look: 'path', slick: true } : { look: 'path' });
        if (p.spray) spray(f, p.path, p.spray);
        if (p.coins) coinLine(f, p.coins, p.path);
        if (p.logs) c.logs.push({ f, y, near: 0, far: -p.path, width: w - 0.2, every: p.logs.every, speed: p.logs.speed });
        if (p.swings) {
          for (let i = 0; i < p.swings; i++) c.swings.push({ f, lz: -((i + 0.5) * p.path) / p.swings, y: y + SWING.length + 1.1, phase: i * 2.1 });
        }
        // Fog-possessed monkeys, scampering from side to side across the path (or, seen from the
        // side, back and forth along it, each over its own stretch).
        for (let i = 0; i < (p.monkeys ?? 0); i++) {
          const lz = -((i + 0.5) * p.path) / p.monkeys, half = level.side ? p.path / p.monkeys / 2 - 1.2 : w / 2 - 0.6;
          c.monkeys.push({ kind: 'prowl', f, lz, y, half, along: !!level.side, phase: i * 1.9 + c.monkeys.length, speed: p.speed ?? MONKEY.speed });
        }
        advance(p.path);
      } else {
        // A bend: short slices, each turned a little more than the last.
        const n = Math.max(2, Math.ceil(p.path / SLICE)), ds = p.path / n, step = bend / n;
        const overlap = (w / 2) * Math.abs(Math.tan(step / 2)) + 0.05;
        const coinsEvery = p.coins ? p.path / p.coins : Infinity;
        let nextCoin = coinsEvery / 2;
        for (let i = 0; i < n; i++) {
          const mid = cur.yaw + step / 2, sf = { ...cur, yaw: mid };
          box(sf, -w / 2, w / 2, y, overlap, -ds - overlap, { look: 'path' });
          for (; nextCoin < (i + 1) * ds; nextCoin += coinsEvery) c.coins.push(at(sf, 0, -(nextCoin - i * ds), y + 1));
          advance(ds, mid);
          cur.yaw += step;
        }
      }
    } else if ('vine' in p || 'vines' in p) {
      // A gap too wide to jump, with vines hanging over it to swing across on.
      const gap = p.vine ?? p.gap, n = p.vines ?? 1, y0 = y;
      y += p.rise ?? 0;
      const top = Math.max(y0, y) + VINE.length + VINE.above;
      for (let i = 0; i < n; i++) {
        const lz = -((i + 0.5) * gap) / n, [x, z] = toWorld(f, 0, lz);
        const v = { f, lz, x, z, y: top, L: VINE.length, phase: c.vines.length * 1.7 + 0.6, amp: p.amp ?? VINE.amp, from: dist, to: dist + gap, chain: i, of: n, coins: [] };
        stillVine(v);
        c.vines.push(v);
        // Coins along the swing, where she will be as she swings through.
        const k = p.coins ? Math.ceil(p.coins / n) : 0;
        for (let j = 0; j < k; j++) {
          const a = -0.45 + (1.2 * (j + 0.5)) / k, ft = feetAt(v, a, VINE.length - VINE.grip);
          v.coins.push(c.coins.length);
          c.coins.push({ x: ft.x, y: ft.y + 0.7, z: ft.z });
        }
      }
      advance(gap);
    } else if ('bridge' in p) {
      // A rope bridge across a gorge: sagging, swaying planks (see bridges.js).
      const len = p.bridge, y0 = y, y1 = y + (p.rise ?? 0), w = BRIDGE.width;
      const b = { f, len, y0, y1, sag: p.sag ?? 0.5, sway: p.sway ?? 0.15, rate: 1.3 + (c.bridges.length % 3) * 0.25, phase: c.bridges.length * 1.7, planks: [], rails: [], from: dist, to: dist + len };
      if (p.gust) b.gust = { every: p.gust.every ?? 3.5, from: p.gust.from ?? 1, phase: c.bridges.length * 1.3 };
      const rot = new Set((p.rotten ?? []).flatMap(([s, n]) => Array.from({ length: n }, (_, i) => s + i)));
      plankSpots(len).forEach((k, i) => {
        const top = y0 + (y1 - y0) * k, zc = -k * len, h = BRIDGE.plank / 2;
        const solid = { kind: 'box', min: [-w / 2, top - BRIDGE.thick, zc - h], max: [w / 2, top, zc + h], o: [f.x, f.z], yaw: f.yaw, look: 'plank', delta: [0, 0, 0] };
        const plank = { k, zc, top, solid, rotten: rot.has(i), state: 'still', t: 0, x: 0, y: top };
        solid.plank = plank;
        solid.bridge = b;
        c.solids.push(solid);
        b.planks.push(plank);
        // Rope rails either side (not on the side a gust blows her towards: it has snapped).
        for (const side of [-1, 1]) {
          if (b.gust && side === -b.gust.from) continue;
          const r = { kind: 'box', min: [side * (w / 2) - 0.05, top, zc - h - 0.03], max: [side * (w / 2) + 0.05, top + BRIDGE.rail, zc + h + 0.03], o: [f.x, f.z], yaw: f.yaw, look: 'rail', delta: [0, 0, 0], side };
          c.solids.push(r);
          b.rails.push({ solid: r, plank, side });
        }
      });
      // Coins hang over the planks, following the sag.
      for (let i = 0; i < (p.coins ?? 0); i++) {
        const k = (i + 1) / (p.coins + 1), spot = at(f, 0, -k * len, y0 + (y1 - y0) * k - b.sag * Math.sin(Math.PI * k) + 1);
        c.coins.push(spot);
      }
      c.bridges.push(b);
      y = y1;
      advance(len);
    } else if ('snapped' in p) {
      // A snapped bridge, tied up on end at the near side: cut the rope and it topples across.
      const len = p.snapped, w = BRIDGE.width, s = { f, y, len, cut: null, planks: [], from: dist, to: dist + len };
      for (const k of plankSpots(len)) {
        const zc = -k * len, h = BRIDGE.plank / 2;
        const solid = { kind: 'box', min: [-w / 2, y - BRIDGE.thick, zc - h], max: [w / 2, y, zc + h], o: [f.x, f.z], yaw: f.yaw, look: 'plank', off: true };
        c.solids.push(solid);
        s.planks.push({ k, zc, solid });
      }
      s.post = at(f, w / 2 + 0.55, 0.7); // the post with the axe in it, at the edge
      // (standing on end, the bridge itself blocks the way across, until it topples)
      s.wall = { kind: 'box', min: [-w / 2, y - 0.2, -0.35], max: [w / 2, y + len, -0.05], o: [f.x, f.z], yaw: f.yaw, look: 'snapped' };
      c.solids.push(s.wall);
      c.solids.push({ kind: 'cyl', x: s.post.x, z: s.post.z, r: 0.18, bottom: y - 2, top: y + 1.4, look: 'post' });
      if (p.coins) coinArc(f, p.coins, len, y, y);
      c.snaps.push(s);
      advance(len);
    } else if ('thrower' in p) {
      // A monkey up in a tree beside the path, throwing fog.
      const t = p.thrower, spot = at(f, t.side, -(t.ahead ?? 0), y + MONKEY.perch);
      c.monkeys.push({ kind: 'throw', f, ...spot, side: t.side, every: t.every ?? MONKEY.every });
    } else if ('gap' in p && !('stones' in p) && !('gears' in p) && !('ledges' in p)) {
      const y0 = y;
      y += p.rise ?? 0;
      if (p.coins) coinArc(f, p.coins, p.gap, y0, y);
      advance(p.gap);
    } else if ('ledges' in p) {
      // Rock ledges up a cliff face, like a stair: each `rise` higher than the last, `gap` apart.
      // Mossy ones crumble soon after she lands; wet ones are slippery.
      const len = p.len ?? LEDGE.len, gap = p.gap ?? 1, w = p.width ?? LEDGE.width;
      const moss = new Set(p.moss === true ? [...Array(p.ledges).keys()] : p.moss ?? []);
      let z = 0;
      const steps = []; // (where each ledge starts, and its top: the spine follows them up)
      for (let i = 0; i < p.ledges; i++) {
        z -= gap;
        y += p.rise ?? 1;
        steps.push([-z - gap * 0.5, y]);
        const extra = { look: moss.has(i) ? 'moss' : 'ledgeRock' };
        if (moss.has(i)) extra.crumble = { state: 'still', t: 0, home: y };
        if (p.slick) extra.slick = true;
        const s = box(f, -w / 2, w / 2, y, z, z - len, extra);
        if (moss.has(i)) s.min[1] = y - 0.6;
        if (p.coins && i < p.coins) c.coins.push(at(f, 0, z - len / 2, y + 1));
        z -= len;
      }
      if (p.spray) spray(f, -z + gap, p.spray, y - (p.rise ?? 1) * p.ledges);
      const y0 = y - (p.rise ?? 1) * p.ledges;
      advance(-z + gap, cur.yaw, (d) => steps.reduce((h, [from, top]) => (d >= from ? top : h), y0));
    } else if ('stones' in p) {
      // (each `rise` higher than the last, if it says: steps up hoodoo tops)
      const gap = p.gap ?? 1.2, size = p.size ?? STONE, y0 = y, steps = [];
      let z = 0;
      for (let i = 0; i < p.stones; i++) {
        z -= gap;
        y += p.rise ?? 0;
        steps.push([-z - gap * 0.5, y]);
        const sx = (i % 2 ? 1 : -1) * (p.zig ?? 0);
        box(f, sx - size / 2, sx + size / 2, y, z, z - size, { look: 'stone' });
        if (p.coins && i < p.coins) c.coins.push(at(f, sx, z - size / 2, y + 1));
        z -= size;
      }
      advance(-z + gap, cur.yaw, p.rise ? (d) => steps.reduce((h, [from, top]) => (d >= from ? top : h), y0) : null);
    } else if ('mover' in p) {
      const near = -MOVER / 2 - 0.3, far = -p.mover + MOVER / 2 + 0.3;
      c.solids.push(platform(f, y, near, { from: [0, y, near], to: [0, y, far], period: p.period ?? 5.5 }));
      if (p.coins) coinArc(f, p.coins, p.mover, y, y);
      advance(p.mover);
    } else if ('lift' in p) {
      const mid = -p.lift / 2;
      c.solids.push(platform(f, y, mid, { from: [0, y - 0.2, mid], to: [0, y + p.rise, mid], period: p.period ?? 5 }));
      advance(p.lift);
      y += p.rise;
    } else if ('fallers' in p) {
      let z = 0;
      for (let i = 0; i < p.fallers; i++) {
        z -= FALLER_GAP;
        const s = box(f, -FALLER / 2, FALLER / 2, y, z, z - FALLER, { look: 'faller', crumble: { state: 'still', t: 0, home: y } });
        s.min[1] = y - 0.6;
        if (p.coins && i < p.coins) c.coins.push(at(f, 0, z - FALLER / 2, y + 1));
        z -= FALLER;
      }
      advance(-z + FALLER_GAP);
    } else if ('gears' in p) {
      // Gears lying flat, turning: stepping stones that carry her round. Coins ride on them.
      const gap = p.gap ?? 0.9, speed = p.speed ?? 0.8;
      let z = 0;
      for (let i = 0; i < p.gears; i++) {
        z -= gap + GEAR;
        const sx = (i % 2 ? 1 : -1) * (p.zig ?? 0), spot = at(f, sx, z);
        const g = { kind: 'cyl', x: spot.x, z: spot.z, r: GEAR, bottom: y - 0.5, top: y, look: 'gear', spin: (i % 2 ? -1 : 1) * speed, angle: i, turnBy: 0 };
        c.solids.push(g);
        c.gears.push(g);
        if (p.coins && i < p.coins) c.coins.push({ x: spot.x, y: y + 1, z: spot.z, ride: g, r: GEAR * 0.62, a: i * 2 });
        z -= GEAR;
      }
      advance(-z + gap);
    } else if ('wheel' in p) {
      // An upright wheel of level buckets: step on at the bottom, ride up, step off at the top.
      const R = p.rise / 2, cz = -p.wheel / 2, n = p.buckets ?? 4, period = p.period ?? 11;
      const wheel = { f, y, cz, R, n, period, buckets: [] };
      for (let i = 0; i < n; i++) {
        const b = { kind: 'box', min: [-BUCKET / 2, y - 0.4, cz - BUCKET / 2], max: [BUCKET / 2, y, cz + BUCKET / 2], o: [f.x, f.z], yaw: f.yaw, look: 'bucket', delta: [0, 0, 0], size: BUCKET, motion: { wheel, phase: (i / n) * Math.PI * 2 } };
        c.solids.push(b);
        wheel.buckets.push(b);
      }
      c.wheels.push(wheel);
      if (p.coins) for (let i = 0; i < p.coins; i++) c.coins.push(at(f, 0, cz + R * Math.sin(((i + 1) / (p.coins + 1)) * Math.PI), y + 1 + R - R * Math.cos(((i + 1) / (p.coins + 1)) * Math.PI)));
      advance(p.wheel);
      y += p.rise;
    } else if ('sweep' in p) {
      // A turning millstone in the middle of the path, its arm sweeping round at ankle height.
      const w = p.width ?? W;
      box(f, -w / 2, w / 2, y, 0, -p.sweep, { look: 'path' });
      const mid = at(f, 0, -p.sweep / 2), speed = p.speed ?? 1.1;
      const stone = { kind: 'cyl', x: mid.x, z: mid.z, r: MILLSTONE.r, bottom: y - 0.2, top: y + MILLSTONE.top, look: 'millstone', spin: speed, angle: 0, turnBy: 0 };
      c.solids.push(stone);
      c.sweeps.push({ f, stone, x: mid.x, z: mid.z, y, len: w / 2 + 0.25, arms: p.arms ?? 1, speed });
      if (p.coins) coinLine(f, p.coins, p.sweep);
      advance(p.sweep);
    } else if ('lever' in p) {
      // The lever that opens the sluice: the wheel turns, and everything in the mill starts moving.
      c.lever = { ...at(f, W / 2 - 0.4, -0.5), yaw: f.yaw, dist: dist + 0.5 };
    } else if ('turnback' in p) {
      // A switchback, seen from the side: a column of rock just past the end of this stretch, its top
      // `up` higher (two jumps up its face). On top the climb turns round and comes back the other
      // way, above the stretch below (keep `floor` thin, so the one above leaves room under it).
      // The next piece should start with a gap of more than `out` + 1, to leave her room to jump up.
      const tb = p.turnback, up = tb.up ?? 3.8, out = tb.out ?? 1.4, len = tb.len ?? 3.4;
      const before = c.solids[c.solids.length - 1];
      const col = box(f, -W / 2, W / 2, y + up, -out, -out - len, tb.slick ? { look: 'path', slick: true } : { look: 'path' });
      col.min[1] = y - 4; // (a column, down past the stretch below)
      (c.turns ??= []).push({ col, before });
      if (tb.coins) c.coins.push(at(f, 0, -out + 0.4, y + up * 0.6 + 1));
      advance(out);
      y += up;
      [cur.x, cur.z] = toWorld(f, 0, -out - len);
      cur.yaw += Math.PI;
      const back = frame();
      if (tb.checkpoint) c.checkpoints.push({ ...at(back, 0, -1.2), yaw: back.yaw, dist: dist + 1.2 });
      advance(len);
      lastTurnLen = len;
      c.zig = true;
    } else if ('checkpoint' in p) {
      c.checkpoints.push({ ...at(f, 0, -0.5), yaw: f.yaw, dist: dist + 0.5 });
    } else if ('secret' in p && p.secret.past) {
      // Just after a switchback: round the far side of its column, out past it the way she was
      // going before she turned, a little ledge higher up (two jumps reach it). The ember is on it.
      const LEN = 3, back = { ...cur, yaw: cur.yaw + Math.PI }, top = y + p.secret.rise;
      const [fx, fz] = toWorld(back, 0, -lastTurnLen); // (the column's far end)
      const g = { x: fx, z: fz, yaw: back.yaw };
      c.solids.push({ kind: 'box', min: [-1.4, top - 0.35, -p.secret.past - LEN], max: [1.4, top, -p.secret.past], o: [g.x, g.z], yaw: g.yaw, look: 'ledge', hidden: true });
      let spot = at(g, 0, -p.secret.past - LEN / 2), y1 = top, z0 = -p.secret.past - LEN - 2.2;
      const veil = { ...spot, y: top + 1 };
      // (`then`: more little ledges on from it, each higher, a double jump each: the ember on the last)
      for (const rise of p.secret.then ?? []) {
        y1 += rise;
        c.solids.push({ kind: 'box', min: [-1.4, y1 - 0.35, z0 - LEN], max: [1.4, y1, z0], o: [g.x, g.z], yaw: g.yaw, look: 'ledge', hidden: true });
        spot = at(g, 0, z0 - LEN / 2);
        z0 -= LEN + 2.2;
      }
      c.secret = { x: spot.x, y: y1 + 1, z: spot.z, behindWater: true, veil };
    } else if ('secret' in p && p.secret.ledge) {
      // Little platforms hung high over the path ahead, each higher than the last, like steps:
      // one jump goes under each, two land on it. The ember is on the top one.
      // With `side` (-1 left, 1 right), they climb up off to that side of the way instead, clear of it.
      const LEN = 3, GAP = 2.2, lx = (p.secret.side ?? 0) * (W / 2 + (p.secret.out ?? 2.6)); // (`out`: how far off the edge of the way)
      let top = y, z0 = 0, spot;
      for (const rise of [].concat(p.secret.ledge)) {
        top += rise;
        c.solids.push({ kind: 'box', min: [lx - 1.4, top - 0.35, z0 - LEN], max: [lx + 1.4, top, z0], o: [f.x, f.z], yaw: f.yaw, look: 'ledge' });
        spot = at(f, lx, z0 - LEN / 2);
        z0 -= LEN + GAP;
      }
      c.secret = { x: spot.x, y: top + 1, z: spot.z };
    } else if ('secret' in p) {
      const side = p.secret.side ?? 6, top = y + (p.secret.height ?? 4.4), spot = at(f, side, 2);
      c.solids.push({ kind: 'cyl', x: spot.x, z: spot.z, r: 1.1, bottom: y - 12, top, look: 'pillar' });
      c.secret = { x: spot.x, y: top + 1, z: spot.z };
    } else if ('finish' in p) {
      box(f, -W / 2 - 1.5, W / 2 + 1.5, y, 0, -12, { look: 'path' });
      c.finish = { ...at(f, 0, -6), yaw: f.yaw, dist: dist + 3, f };
      advance(12);
    }
  }
  c.length = dist;
  safeCheckpoints(c);
  c.killY = level.killY ?? lowest - 7; // below this she has fallen (into the mist, or the water)
  plantTrees(c, W, level.side);
  c.side = !!level.side;
  c.chase = level.chase ?? null; // (a run with something coming after her: the Rockslide)
  c.drops = level.drops ?? null; // (rocks falling straight down onto the way ahead of her)
  c.floor = T;
  c.sideYaw = 0; // (seen from the side, the camera stays on this side of the course, whichever way a stretch runs)
  return c;
}

/**
 * A lantern (a checkpoint) must stand on firm ground: never over a gap, on a crust that crumbles,
 * or on something that moves, or she'd drop straight off when she comes back to it. One that isn't
 * steps back along the way until it is.
 */
export function checkpointGround(c, cp) {
  const world = { solids: c.solids };
  let y = -Infinity;
  for (const [lx, lz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.7], [0, -0.7]]) {
    const [x, z] = toWorld(cp, lx, lz), { y: fy, on } = floorBelow(world, x, z, cp.y + 0.3, 0.05);
    if (!on || cp.y - fy > 0.3 || on.crumble || on.motion || on.swing || on.hidden) return null;
    y = Math.max(y, fy);
  }
  return y;
}
function safeCheckpoints(c) {
  for (const cp of c.checkpoints) {
    if (checkpointGround(c, cp) !== null) continue;
    let from = c.spine.length - 1;
    while (from > 0 && c.spine[from].dist > cp.dist) from--; // (the points along the way aren't evenly spaced over stepping stones)
    for (let i = from; i >= 0; i--) {
      const sp = c.spine[i], at = { x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw, dist: sp.dist };
      const y = checkpointGround(c, at);
      if (y === null) continue;
      Object.assign(cp, at, { y });
      break;
    }
  }
}

function platform(f, y, z, motion) {
  return { kind: 'box', min: [-MOVER / 2, y - 0.5, z - MOVER / 2], max: [MOVER / 2, y, z + MOVER / 2], o: [f.x, f.z], yaw: f.yaw, look: 'mover', motion, delta: [0, 0, 0], size: MOVER };
}

/** Big trees stand on rock columns either side of the path, never on it. */
function plantTrees(c, W, sideOn) {
  let next = 2, i = 0;
  for (const s of c.spine) {
    if (s.dist < next) continue;
    next = s.dist + 4.5;
    for (const side of sideOn ? [-1] : [-1, 1]) { // (seen from the side, none between her and the camera)
      const off = side * (W / 2 + 4.5 + ((s.dist * 7.3) % 2.5)), [x, z] = toWorld(s, off, 0);
      // (and clear of the secret's ledges: they climb up beside the path)
      const ledges = c.solids.filter((q) => q.look === 'ledge').map((q) => toWorld({ x: q.o[0], z: q.o[1], yaw: q.yaw }, (q.min[0] + q.max[0]) / 2, (q.min[2] + q.max[2]) / 2));
      if (clearOfPath(c, x, z, W / 2 + 3.2) && !(c.secret && Math.hypot(x - c.secret.x, z - c.secret.z) < 3) && !ledges.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 3.6) && !c.trees.some((t) => Math.hypot(x - t.x, z - t.z) < 3.2)) {
        c.trees.push({ x, z, y: s.y - 1.5, seed: i++ });
      }
    }
  }
}

/** Is (x, z) at least `gap` from the middle of the path everywhere? */
export function clearOfPath(c, x, z, gap) {
  for (const s of c.spine) if ((s.x - x) ** 2 + (s.z - z) ** 2 < gap * gap) return false;
  return true;
}

/** The point along the middle of the path nearest to (x, z). Pass the last answer's index to search near it. */
export function nearestOnPath(c, x, z, hint = -1, y = null) {
  // (On a zig-zag, one stretch runs above another: search the whole climb, and mind the height.
  // Her feet are on or above the path she is on, so a stretch above her counts for more.)
  if (c.zig && y !== null) hint = -1;
  const sp = c.spine, from = hint < 0 ? 0 : Math.max(0, hint - 30), to = hint < 0 ? sp.length : Math.min(sp.length, hint + 30);
  let best = from, bd = Infinity;
  for (let i = from; i < to; i++) {
    const dy = y === null ? 0 : y - sp[i].y;
    const d = (sp[i].x - x) ** 2 + (sp[i].z - z) ** 2 + (c.zig && y !== null ? (dy < -0.5 ? 9 : 1) * dy * dy : 0);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/** Runs everything on a course that moves, and says when Wren touches a hazard. */
/**
 * Rocks breaking off the mountain above and dropping straight down onto the way ahead of her: each
 * one's shadow shows where it will land (growing as it comes), it falls for `warn` seconds, and if
 * she's under it when it lands, it's a heart. Only ever onto firm ground on the way, `ahead` metres
 * on from her: run on past, or wait for it.
 *   drops: { every, ahead: [near, far], warn, from }
 */
export const DROP = { r: 0.95, height: 10 };
export class Drops {
  constructor(course, opts, seed = 7) {
    Object.assign(this, { course, o: opts, rocks: [], t: opts.every * 0.6, n: seed });
  }
  rand() { this.n = (this.n * 16807) % 2147483647; return (this.n - 1) / 2147483646; }
  /** Moves the rocks on; returns the rock that hit her, if one did. `herD` is how far along she is. */
  update(dt, herD, pos) {
    const { o, course } = this;
    this.t -= dt;
    if (this.t <= 0 && herD < course.finish.dist - (o.ahead[1] + 4)) {
      this.t = o.every * (0.8 + this.rand() * 0.4);
      const d = herD + o.ahead[0] + this.rand() * (o.ahead[1] - o.ahead[0]);
      const sp = course.spine[Math.max(0, Math.min(course.spine.length - 1, course.spine.findIndex((q) => q.dist >= d)))];
      const g = floorBelow(course, sp.x, sp.z, sp.y + 0.5, 0.3);
      if (g.on && !g.on.crumble && !g.on.motion && sp.y - g.y < 0.5) this.rocks.push({ x: sp.x, z: sp.z, ground: g.y, t: 0, landed: false, spin: this.rand() * 6 });
    }
    let hit = null;
    for (const r of this.rocks) {
      r.t += dt;
      if (!r.landed && r.t >= o.warn) {
        r.landed = true;
        r.t = 0;
        if (Math.hypot(pos.x - r.x, pos.z - r.z) < DROP.r + 0.3 && pos.y < r.ground + 1.7 && pos.y > r.ground - 1) hit = r;
      }
    }
    this.rocks = this.rocks.filter((r) => !r.landed || r.t < 0.6);
    return hit;
  }
  /** How high above where it lands a rock is now (0 once it's down). */
  heightOf(r) { return r.landed ? 0 : DROP.height * (1 - (r.t / this.o.warn) ** 2); }
}

export class CourseSim {
  constructor(course) {
    this.course = course;
    this.t = 0;
    this.powered = !course.lever; // with a lever, nothing moves until it is pulled
    this.hold = null; // the vine she is swinging on: { vine, r }
    this.balls = []; // fog balls in the air
    this.events = []; // what happened, for sounds and puffs: { type: 'throw' | 'splat' | 'hit', x, y, z }
    this.freed = false; // the lantern is lit, and the fog has left the monkeys
    this.reset();
  }

  /** Put crumbled platforms back, vines still, no fog in the air: after a fall or a restart. */
  reset() {
    for (const s of this.course.solids) if (s.crumble) this.#restore(s);
    for (const v of this.course.vines) stillVine(v);
    for (const m of this.course.monkeys) if (m.kind === 'throw') Object.assign(m, { cool: 1.5, wind: 0 });
    for (const b of this.course.bridges) for (const p of b.planks) if (p.rotten) Object.assign(p, { state: 'still', t: 0 });
    for (const g of this.course.sprays) { g.told = false; g.now = { warn: 0, blow: 0 }; }
    this.hold = null;
    this.balls = [];
  }

  /** Back to how it was at the very start: the lever up and everything still. */
  restart() {
    this.reset();
    for (const s of this.course.snaps) { s.cut = null; s.wall.off = false; for (const p of s.planks) p.solid.off = true; }
    this.freed = false;
    this.t = 0;
    this.powered = !this.course.lever;
    this.update(0, null);
  }

  /** The lever is pulled: the machinery starts. */
  power() { this.powered = true; }

  update(dt, body) {
    const run = this.powered ? dt : 0;
    this.t += run;
    for (const s of this.course.solids) {
      if (s.motion) this.#move(s);
      if (s.crumble) this.#crumble(s, dt, body);
      if (s.spin) { s.turnBy = s.spin * run; s.angle += s.turnBy; }
    }
    for (const c of this.course.coins) {
      if (!c.ride) continue;
      const a = c.a + c.ride.angle;
      c.x = c.ride.x + Math.cos(a) * c.r;
      c.z = c.ride.z + Math.sin(a) * c.r; // (the same way round as physics.js turns her; three.js's rotation.y is the other way)
    }
    // Vines sway on their own (the one she holds, she swings).
    for (const v of this.course.vines) {
      v.cool = Math.max(0, v.cool - dt);
      if (this.hold?.vine !== v) swingStep(v, v.L, VINE.idle, dt);
    }
    this.#monkeys(dt, body);
    this.#bridges(dt, body);
    this.#sprays(body, dt);
  }

  /** Spray off the falls: a hiss and a drift of droplets first, then a burst that pushes her back along the path. */
  #sprays(body, dt) {
    for (const g of this.course.sprays) {
      const now = gustAt(g, this.t);
      if (now.warn > 0 && !g.told) { this.events.push({ type: 'gust', spray: g }); g.told = true; }
      if (now.warn === 0) g.told = false;
      g.now = now;
      if (now.blow <= 0 || !body) continue;
      const [lx, lz] = toLocal(g.f, body.pos.x, body.pos.z);
      if (lz > 1 || lz < -g.len - 1 || Math.abs(lx) > this.course.width) continue;
      if (g.low !== undefined && (body.pos.y < g.low - 1 || body.pos.y > g.high + 3)) continue; // (not on a stretch above or below)
      const [px, pz] = turn(g.f.yaw, 0, SPRAY.push * now.blow * dt);
      body.pos.x += px;
      body.pos.z += pz;
    }
  }

  #monkeys(dt, body) {
    for (const m of this.course.monkeys) {
      if (m.kind !== 'throw' || this.freed) continue;
      m.cool -= dt;
      const near = body && !this.hold && Math.hypot(body.pos.x - m.x, body.pos.z - m.z) < MONKEY.range;
      if (m.wind > 0) {
        m.wind -= dt;
        if (m.wind <= 0 && body) {
          // Throw: at where she is, and a little of where she is going.
          const p = body.pos, v = body.vel;
          this.balls.push({ x0: m.x, y0: m.y + 0.6, z0: m.z, tx: p.x + v.x * BALL.lead, ty: p.y, tz: p.z + v.z * BALL.lead, t: 0, from: m });
          this.events.push({ type: 'throw', x: m.x, y: m.y, z: m.z });
          m.cool = m.every;
        }
      } else if (near && m.cool <= 0) m.wind = MONKEY.wind;
    }
    for (const b of this.balls) {
      b.t += dt;
      if (b.t >= BALL.flight) { b.done = true; this.events.push({ type: 'splat', x: b.tx, y: b.ty, z: b.tz }); }
    }
    this.balls = this.balls.filter((b) => !b.done);
  }

  /** The lantern is lit: the fog leaves the monkeys. */
  free() { this.freed = true; this.balls = []; for (const m of this.course.monkeys) m.wind = 0; }

  /** If she is in the air near a vine, she grabs it. Returns the vine, or null. */
  grab(body) {
    if (this.hold || body.grounded) return null;
    for (const v of this.course.vines) {
      if (v.cool > 0) continue;
      const r = reachFor(v, body.pos);
      if (r === null) continue;
      v.w = grabSpin(v, body.vel, r);
      this.hold = { vine: v, r };
      body.coast = false;
      body.queued = 0;
      body.jumping = false;
      this.#hang(body);
      return v;
    }
    return null;
  }

  /** Swinging: the vine swings her, up to its full height; she slides down to its end. */
  swing(dt, body) {
    const h = this.hold, v = h.vine;
    h.r = Math.min(v.L - VINE.grip, h.r + VINE.slide * dt);
    swingStep(v, h.r, v.amp, dt);
    this.#hang(body);
  }

  #hang(body) {
    const { vine: v, r } = this.hold, ft = feetAt(v, v.a, r), f = flingOff(v, v.a, r, v.w);
    Object.assign(body.pos, ft);
    Object.assign(body.vel, { x: f.x, y: f.y - VINE.letGo, z: f.z });
    body.grounded = false;
    body.on = null;
  }

  /** She lets go: off she flies, the way she was swinging. */
  letGo(body) {
    const { vine: v, r } = this.hold;
    Object.assign(body.vel, flingOff(v, v.a, r, v.w));
    body.coast = true;
    body.jumping = false;
    body.queued = 0;
    body.air = 1; // (no running jump from mid-air)
    body.airLeft = MOVE.airJumps; // but the Boots work again
    v.cool = VINE.again;
    this.hold = null;
  }

  /** Where a vine is now: its swing angle and the hands' spot, for drawing. */
  vineOf(v) { return { angle: v.a, held: this.hold?.vine === v ? this.hold.r : null, hands: this.hold?.vine === v ? vinePoint(v, v.a, this.hold.r) : null }; }

  /** Where each monkey is now, for drawing: { x, y, z, face, wind }. */
  monkeyOf(m) {
    if (m.kind === 'prowl') return this.freed ? { ...prowlAt(m, 0), face: 0 } : prowlAt(m, this.t);
    return { x: m.x, y: m.y, z: m.z, face: 0, wind: m.wind > 0 ? 1 - m.wind / MONKEY.wind : 0 };
  }

  /** Rope bridges sway, sag and dip under her; rotten planks give way; gusts blow; snapped bridges topple. */
  #bridges(dt, body) {
    const on = body?.grounded ? body.on : null;
    for (const b of this.course.bridges) {
      const feetK = on?.bridge === b ? on.plank.k : null;
      for (const p of b.planks) {
        const s = p.solid, now = bridgeShape(b, p.k, this.t, feetK);
        let y = p.top + now.y;
        if (p.rotten) {
          p.t += dt;
          if (p.state === 'still' && on === s) { Object.assign(p, { state: 'shake', t: 0 }); this.events.push({ type: 'creak' }); }
          else if (p.state === 'shake' && p.t > ROT.shake) Object.assign(p, { state: 'fall', t: 0 });
          else if (p.state === 'fall' && p.t > ROT.back) Object.assign(p, { state: 'still', t: 0 });
          if (p.state === 'shake') y += Math.sin(p.t * 70) * 0.03;
          if (p.state === 'fall') y -= 10 * p.t * p.t;
          s.off = p.state === 'fall' && p.t > 0.1;
        }
        const [dx, dz] = turn(b.f.yaw, now.x - p.x, 0);
        s.delta = [dx, y - p.y, dz];
        p.x = now.x;
        p.y = y;
        const w = BRIDGE.width / 2;
        s.min[0] = now.x - w; s.max[0] = now.x + w;
        s.min[1] = y - BRIDGE.thick; s.max[1] = y;
      }
      for (const r of b.rails) {
        const s = r.solid, p = r.plank;
        s.delta = p.solid.delta;
        s.min[0] = p.x + r.side * (BRIDGE.width / 2) - 0.05; s.max[0] = s.min[0] + 0.1;
        s.min[1] = p.y; s.max[1] = p.y + BRIDGE.rail;
        s.off = p.solid.off;
      }
      // A gust: leaves first, then the wind pushes her sideways while she is on the bridge.
      if (b.gust) {
        const g = gustAt(b.gust, this.t);
        if (g.warn > 0 && g.warn < 0.02 && !b.gust.told) { this.events.push({ type: 'gust', bridge: b }); b.gust.told = true; }
        if (g.warn === 0) b.gust.told = false;
        b.gust.now = g;
        if (g.blow > 0 && body && on?.bridge === b) {
          const [px, pz] = turn(b.f.yaw, -b.gust.from * GUST.push * g.blow * dt, 0);
          body.pos.x += px;
          body.pos.z += pz;
        }
      }
    }
    for (const s of this.course.snaps) {
      if (s.cut === null) {
        const [lx, lz] = body ? toLocal(s.f, body.pos.x, body.pos.z) : [0, 99];
        if (lz < 3 && lz > -1 && Math.abs(lx) < this.course.width / 2 + 1 && Math.abs(body.pos.y - s.y) < 1.5) {
          s.cut = 0;
          s.wall.off = true;
          this.events.push({ type: 'snip', x: s.post.x, y: s.y + 1, z: s.post.z });
        }
        continue;
      }
      const was = toppled(s);
      s.cut += dt;
      if (toppled(s) >= 1 && was < 1) {
        for (const p of s.planks) p.solid.off = false;
        const [x, z] = toWorld(s.f, 0, -s.len / 2);
        this.events.push({ type: 'thud', x, y: s.y, z });
      }
    }
  }

  /** Where each fog ball is, and the ring where it will land. */
  ballsNow() { return this.balls.map((b) => ({ ...ballAt(b), tx: b.tx, ty: b.ty, tz: b.tz, k: b.t / BALL.flight })); }

  #move(s) {
    const h = s.size / 2;
    let now;
    if (s.motion.wheel) {
      // Round an upright circle, staying level, like a bucket on a waterwheel.
      const w = s.motion.wheel, a = s.motion.phase + (this.t / w.period) * Math.PI * 2;
      now = [0, w.y + w.R - w.R * Math.cos(a), w.cz + w.R * Math.sin(a)];
    } else {
      const { from, to, period } = s.motion, k = (1 - Math.cos((this.t / period) * Math.PI * 2)) / 2;
      now = [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * k);
    }
    const old = [(s.min[0] + s.max[0]) / 2, s.max[1], (s.min[2] + s.max[2]) / 2];
    const [dx, dz] = turn(s.yaw, now[0] - old[0], now[2] - old[2]);
    s.delta = [dx, now[1] - old[1], dz];
    s.min = [now[0] - h, now[1] - (s.motion.wheel ? 0.4 : 0.5), now[2] - h];
    s.max = [now[0] + h, now[1], now[2] + h];
  }

  #crumble(s, dt, body) {
    const c = s.crumble;
    c.t += dt;
    if (c.state === 'still' && body?.grounded && body.on === s) { c.state = 'shake'; c.t = 0; }
    else if (c.state === 'shake' && c.t > CRUMBLE.shake) { c.state = 'fall'; c.t = 0; c.speed = 0; }
    else if (c.state === 'fall') {
      c.speed += 20 * dt;
      s.delta = [0, -c.speed * dt, 0];
      s.min[1] -= c.speed * dt;
      s.max[1] -= c.speed * dt;
      if (c.t > CRUMBLE.fall) { s.off = true; s.delta = null; }
      if (c.t > CRUMBLE.back) this.#restore(s);
    }
  }

  #restore(s) {
    const c = s.crumble;
    s.max[1] = c.home;
    s.min[1] = c.home - 0.6;
    s.off = false;
    s.delta = null;
    Object.assign(c, { state: 'still', t: 0, speed: 0 });
  }

  /** Where each rolling log is, in its stretch of path's frame: [{ z, y, spin }]. */
  logsOf(log) {
    const len = log.near - log.far, gap = log.every * log.speed, out = [];
    const n = Math.ceil(len / gap) + 1;
    for (let i = 0; i < n; i++) {
      const s = (this.t * log.speed + i * gap) % (n * gap);
      if (s <= len) out.push({ z: log.far + s, y: log.y + LOG_RADIUS, spin: s / LOG_RADIUS });
    }
    return out;
  }

  /** Where a swinging lantern's weight is now, in the world. */
  swingOf(sw) {
    const a = SWING.amp * Math.sin((this.t / SWING.period) * Math.PI * 2 + sw.phase);
    const [x, z] = toWorld(sw.f, SWING.length * Math.sin(a), sw.lz);
    return { angle: a, x, y: sw.y - SWING.length * Math.cos(a), z };
  }

  /**
   * The hazard Wren is touching, if any, with the direction to knock her: { dx, dz }.
   * Hazards are a little smaller than they look, to be kind.
   */
  hazardAt(body) {
    const p = body.pos, r = MOVE.radius * 0.7, c = this.course;
    for (const log of c.logs) {
      const [lx, lz] = toLocal(log.f, p.x, p.z);
      if (Math.abs(lx) > log.width / 2 + r || lz > log.near + 1 || lz < log.far - 1) continue;
      for (const l of this.logsOf(log)) {
        // Seen from the side, the log is a circle: is she inside it, counting her width?
        const dz = lz - l.z, top = Math.max(p.y, Math.min(p.y + MOVE.height, l.y)), dy = top - l.y;
        if (dz * dz + dy * dy < (LOG_RADIUS * 0.9 + r) ** 2) return back(log.f.yaw);
      }
    }
    for (const sw of c.swings) {
      const w = this.swingOf(sw), cy = Math.max(p.y, Math.min(p.y + MOVE.height, w.y));
      const dx = p.x - w.x, dy = cy - w.y, dz = p.z - w.z;
      if (dx * dx + dy * dy + dz * dz < (SWING.weight * 0.9 + r) ** 2) return back(sw.f.yaw);
    }
    if (!this.freed) {
      for (const m of c.monkeys) {
        if (m.kind !== 'prowl') continue;
        const k = prowlAt(m, this.t);
        if (Math.hypot(p.x - k.x, p.z - k.z) < MONKEY.r + r && p.y < k.y + MONKEY.tall && p.y + MOVE.height > k.y) return back(m.f.yaw);
      }
      for (const b of this.balls) {
        const q = ballAt(b), cy = Math.max(p.y, Math.min(p.y + MOVE.height, q.y));
        if (Math.hypot(p.x - q.x, cy - q.y, p.z - q.z) < BALL.r + r) { b.done = true; this.events.push({ type: 'hit', ...q }); this.balls = this.balls.filter((x) => !x.done); return back(b.from.f.yaw); }
      }
    }
    for (const sw of c.sweeps) {
      // The arm is a line from the stone's edge outwards. Jump over it, or ride the stone.
      if (p.y > sw.y + MILLSTONE.arm + 0.15) continue;
      const dx = p.x - sw.x, dz = p.z - sw.z, d = Math.hypot(dx, dz);
      if (d < MILLSTONE.r || d > sw.len + r) continue;
      for (const a of this.armsOf(sw)) {
        const ax = Math.cos(a), az = Math.sin(a), along = dx * ax + dz * az, across = Math.abs(dx * az - dz * ax);
        if (along > 0 && across < 0.22 + r) return back(sw.f.yaw);
      }
    }
    return null;
  }

  /** The angles of a millstone's arms now (radians: 0 along +x, turning towards +z, as physics.js turns her). */
  armsOf(sw) {
    return Array.from({ length: sw.arms }, (_, i) => sw.stone.angle + (i / sw.arms) * Math.PI * 2);
  }
}

/** Backwards along the path: the safe way to be knocked. */
function back(yaw) {
  const [dx, dz] = turn(yaw, 0, 1);
  return { dx, dz };
}

/** The fastest a perfect run could be: the whole length at full speed. */
export const fastestTime = (course) => course.length / MOVE.speed;
