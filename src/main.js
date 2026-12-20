import * as THREE from 'three';
import { Body, floorBelow, turn, toLocal } from './physics.js';
import { buildMeadow, groundHeight, riverDistance, INTRO, START, WOOD, GATE, WATER_Y } from './meadow.js';
import { buildCourse, CourseSim, nearestOnPath } from './course.js';
import { buildWood } from './wood.js';
import { Wren } from './wren.js';
import { Input } from './input.js';
import { Graphics } from './graphics.js';
import { wakeAudio, setMood, tickAudio, sfx, setMusic, setEffects } from './audio.js';
import woodLevel from './levels/whisperingWood.js';
import { HEARTS, TASKS, loadSave, writeSave, recordRun, emberCount, canOpenGate, formatTime, freshSave } from './rules.js';

const $ = (id) => document.getElementById(id);
const smooth = (v) => v * v * (3 - 2 * v);
const STEP = 1 / 120; // physics runs in small fixed steps, whatever the frame rate

let storage;
try { storage = window.localStorage; } catch { storage = { getItem: () => null, setItem() {} }; }
let save = loadSave(storage);
const persist = () => writeSave(storage, save);

// --- Scene -----------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' });
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
const graphics = new Graphics(renderer, camera);
const meadow = buildMeadow();
const course = buildCourse(woodLevel);
const wood = buildWood(course);
const sim = new CourseSim(course);
const wren = new Wren();
const body = new Body();

const touchStart = matchMedia('(pointer: coarse)').matches;
graphics.scenes = [meadow.scene, wood.scene];
graphics.set(save.graphics ?? (touchStart ? 'low' : 'high'));
setMusic(save.music);
/** Day or night, everywhere. Wren's lantern only lights things up at night. */
function setTime(time) {
  const day = time !== 'night', exposure = meadow.setTime(day);
  wood.setTime(day);
  renderer.toneMappingExposure = exposure;
  wren.lightPower = day ? 0 : 3;
}
setTime(save.time);
setEffects(save.effects);
addEventListener('resize', () => { graphics.auto.reset(); graphics.resize(); });

// --- State -----------------------------------------------------------------
// state: 'title' | 'intro' | 'meadow' | 'run' | 'panel'
let state = 'title', paused = false, place = 'meadow', time = 0;
const cam = { yaw: START.heading - Math.PI, pitch: 0.32, target: new THREE.Vector3(), look: new THREE.Vector3() };
const run = { time: 0, started: false, coins: 0, hearts: HEARTS, checkpoint: 0, hurt: 0, got: new Set(), over: false, at: 0, yaw: 0 };
let nearWood = false, gateHintAt = -99, signAt = -99, splashAt = -99;
const dry = new THREE.Vector3(START.x, 0, START.z); // the last place Wren stood on dry land

const scene = () => (place === 'meadow' ? meadow.scene : wood.scene);
const world = () => (place === 'meadow' ? meadow.world : course);

function goTo(where) {
  place = where;
  wren.addTo(scene());
  setMood(where);
}

function placeInMeadow(x, z, heading) {
  body.place(x, groundHeight(x, z) + 0.05, z);
  wren.heading = heading;
  cam.yaw = heading - Math.PI;
  cam.pitch = 0.32;
  cam.target.set(x, body.pos.y + 1.3, z);
  wren.tailReady = false;
}

// Coins already picked up stay picked up.
for (const c of meadow.coins) if (save.meadowCoins.includes(c.id)) c.mesh.visible = false;
if (save.gateOpen) meadow.gate.unlock(true);
if (save.embers.wood?.secret) wood.hideSecret();

goTo('meadow');
placeInMeadow(START.x, START.z, START.heading);

// --- Input -----------------------------------------------------------------
const input = new Input($('game'), {
  active: () => (state === 'meadow' || state === 'run') && !paused,
  steers: () => state === 'meadow' && !paused,
  onJump: () => body.pressJump(),
  onJumpEnd: () => body.releaseJump(),
  onKey,
  onTouchMode: (on) => document.body.classList.toggle('touch', on),
});

function onKey(code) {
  if (state === 'intro' && (code === 'Space' || code === 'Enter')) return nextShot();
  if ((code === 'Escape' || code === 'KeyP') && (state === 'meadow' || state === 'run')) {
    if (paused) resume(); else pause();
  }
}

// --- HUD -------------------------------------------------------------------
const heart = '<svg><use href="#heart"/></svg>';
const flame = '<svg><use href="#flame"/></svg>';
function hud() {
  $('embers').textContent = emberCount(save);
  const inRun = place === 'wood';
  $('hearts').hidden = $('timer').hidden = !inRun;
  if (inRun) {
    $('coins').textContent = `${run.coins} / ${course.coins.length}`;
    $('hearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => heart.replace('<svg', `<svg class="${i < run.hearts ? '' : 'lost'}"`)).join('');
  } else {
    $('coins').textContent = `${save.meadowCoins.length} / ${meadow.coins.length}`;
  }
  $('goal').textContent = inRun ? '' : goal();
}

function goal() {
  if (!emberCount(save)) return 'Find the way into the Whispering Wood, to the west.';
  if (!save.gateOpen) return 'Take your ember to the sealed gate, in the north.';
  return 'The gate is open… but the fog beyond is thick. More to come!';
}

let toastTimer = 0;
function toast(html, seconds = 2.6, big = false) {
  const t = $('toast');
  t.innerHTML = html;
  t.classList.toggle('big', big);
  t.hidden = false;
  t.style.animation = 'none';
  void t.offsetWidth;
  t.style.animation = '';
  toastTimer = seconds;
}

function fade(fn) {
  $('fade').classList.add('on');
  setTimeout(() => { fn(); setTimeout(() => $('fade').classList.remove('on'), 60); }, 650);
}

function flash() {
  const f = $('fade');
  f.classList.add('hurt');
  f.style.opacity = '0.35';
  setTimeout(() => { f.style.opacity = ''; setTimeout(() => f.classList.remove('hurt'), 150); }, 110);
}

// --- Title -----------------------------------------------------------------
function showTitle() {
  state = 'title';
  paused = false;
  input.unlock();
  for (const id of ['hud', 'intro', 'card', 'results', 'pause']) $(id).hidden = true;
  $('title').hidden = false;
  const started = save.seenIntro;
  $('t-play').textContent = started ? 'Continue' : 'Begin';
  $('t-story').hidden = $('t-reset').hidden = !started;
  $('t-hint').textContent = input.touch
    ? 'Left thumb to move · tap Jump (hold for a higher jump) · drag on the right to look around'
    : 'WASD or arrows to move · Space to jump (hold for higher) · mouse to look around';
  if (place !== 'meadow') goTo('meadow');
  placeInMeadow(START.x, START.z, START.heading);
}

$('t-play').addEventListener('click', () => {
  wakeAudio();
  sfx.start();
  $('title').hidden = true;
  if (save.seenIntro) startMeadow();
  else startIntro();
});
$('t-story').addEventListener('click', () => { wakeAudio(); $('title').hidden = true; startIntro(); });
$('t-reset').addEventListener('click', () => {
  if (!confirm('Start over? Your embers and coins will be forgotten.')) return;
  const { music, effects, graphics: g } = save;
  save = { ...freshSave(), music, effects, graphics: g };
  persist();
  location.reload();
});

// --- Intro -----------------------------------------------------------------
let shot = 0, shotTime = 0, introEnding = 0;
function startIntro() {
  state = 'intro';
  setMood('intro');
  placeInMeadow(START.x, START.z, START.heading);
  $('intro').hidden = false;
  $('intro-title').hidden = true;
  shot = -1;
  introEnding = 0;
  nextShot();
}

function nextShot() {
  if (introEnding) return endIntro();
  shot++;
  shotTime = 0;
  const cap = $('caption');
  cap.classList.remove('on');
  if (shot >= INTRO.length) return;
  setTimeout(() => { if (state === 'intro') { cap.textContent = INTRO[shot].text; cap.classList.add('on'); } }, shot ? 500 : 900);
}

function updateIntro(dt) {
  if (shot >= INTRO.length) {
    // The title appears over the last shot, then play begins.
    if (!introEnding) {
      introEnding = 0.001;
      $('intro-title').hidden = false;
      $('i-next').hidden = true;
    }
    introEnding += dt;
    if (introEnding > 4) endIntro();
    return;
  }
  const s = INTRO[shot];
  shotTime += dt;
  const k = smooth(Math.min(1, shotTime / s.seconds));
  camera.position.set(...s.from.map((v, i) => v + (s.to[i] - v) * k));
  camera.lookAt(...s.look);
  if (shotTime > s.seconds + 1.5) nextShot();
}

function endIntro() {
  if (state !== 'intro') return;
  save.seenIntro = true;
  persist();
  $('intro').hidden = true;
  $('i-next').hidden = false;
  $('caption').classList.remove('on');
  fade(startMeadow);
}
$('i-skip').addEventListener('click', (e) => { e.stopPropagation(); endIntro(); });
$('intro').addEventListener('pointerdown', (e) => { if (e.target.id !== 'i-skip') nextShot(); });

// --- The Meadow ------------------------------------------------------------
function startMeadow() {
  state = 'meadow';
  if (place !== 'meadow') goTo('meadow');
  setMood('meadow');
  $('hud').hidden = false;
  hud();
  toast(emberCount(save) ? '<b>The Meadow</b>' : '<b>The Meadow</b>The last safe place. For now.', 3);
}

function playMeadow(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.1, Math.max(-0.15, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  const wish = { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y };
  const px = body.pos.x, pz = body.pos.z;
  stepBody(dt, wish, meadow.world);
  if (!meadow.inside(body.pos.x, body.pos.z)) {
    body.pos.x = px;
    body.pos.z = pz;
    body.vel.x = body.vel.z = 0;
    if (time - signAt > 4) { signAt = time; toast('The fog is too thick to go that way.'); }
  }

  // The river: too deep to wade, so a splash puts her back on the bank (no heart lost).
  if (body.grounded && riverDistance(body.pos.x, body.pos.z) > 4) dry.copy(body.pos);
  if (body.pos.y < WATER_Y - 0.3) {
    meadow.splash(body.pos.x, body.pos.z);
    sfx.fall();
    body.place(dry.x, dry.y + 0.05, dry.z);
    if (time - splashAt > 8) toast('<b>Splash!</b>Too deep to wade. Try the bridge, or the stepping stones.', 3.5);
    splashAt = time;
  }

  for (const c of meadow.coins) {
    if (c.mesh.visible && near(c, 0.95)) {
      c.mesh.visible = false;
      save.meadowCoins.push(c.id);
      persist();
      sfx.coin();
      hud();
    }
  }

  // The way into the wood.
  const dWood = Math.hypot(body.pos.x - WOOD.x, body.pos.z - WOOD.z);
  if (dWood < 2.2 && !nearWood) { nearWood = true; openCard(); }
  else if (dWood > 4) nearWood = false;

  // The gate.
  if (!meadow.gate.open && meadow.gate.near(body.pos.x, body.pos.z)) {
    if (canOpenGate(save)) {
      meadow.gate.unlock();
      save.gateOpen = true;
      persist();
      sfx.gate();
      toast('<b>The gate opens</b>Wren sets an ember in the bowl. The old lock melts away.', 4);
      hud();
    } else if (time - gateHintAt > 6) {
      gateHintAt = time;
      toast('<b>A sealed gate</b>There is an empty bowl, shaped for a flame. It needs an ember.', 4);
    }
  }
  if (Math.hypot(body.pos.x - GATE.x - 1.5, body.pos.z - GATE.z + 6) < 3 && time - signAt > 6) {
    signAt = time;
    toast('The fog is too thick to go any further. Relight more lanterns to push it back.', 4);
  }

  // Camera: orbits behind Wren and never dips into the ground.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const d = 6.2, cp = Math.cos(cam.pitch);
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * d, cam.target.y + Math.sin(cam.pitch) * d, cam.target.z + Math.cos(cam.yaw) * cp * d);
  camera.position.y = Math.max(camera.position.y, groundHeight(camera.position.x, camera.position.z) + 0.5);
  camera.lookAt(cam.target);
}

const near = (p, r) => {
  const dx = body.pos.x - p.x, dz = body.pos.z - p.z, dy = body.pos.y + 0.7 - p.y;
  return dx * dx + dz * dz + dy * dy * 0.5 < r * r;
};

/** Runs physics in small fixed steps and plays the sounds for what happened. */
let leftover = 0;
function stepBody(dt, wish, w, before) {
  leftover += dt;
  while (leftover >= STEP) {
    leftover -= STEP;
    before?.(STEP);
    const e = body.step(STEP, wish, w);
    if (e.jumped) sfx.jump();
    if (e.landed && e.landed > 3) { sfx.land(e.landed); wren.land(e.landed); }
  }
}

// --- Level card ------------------------------------------------------------
const TASK_TEXT = {
  finish: () => ['Reach the great lantern', 'Light it to finish'],
  fast: () => [`Reach it in under ${formatTime(woodLevel.parTime)}`, 'Run, Wren, run!'],
  coins: () => [`Collect all ${course.coins.length} flame coins`, 'In a single run'],
};
function emberList(el, got, fresh = []) {
  el.innerHTML = TASKS.map((k) => {
    const [title, note] = TASK_TEXT[k]();
    return `<li class="${got[k] ? 'got' : ''} ${fresh.includes(k) ? 'new' : ''}">${flame}<span>${title}<small>${note}</small></span></li>`;
  }).join('');
}

function openCard() {
  state = 'panel';
  input.unlock();
  input.reset();
  $('c-title').textContent = woodLevel.name;
  $('c-blurb').textContent = woodLevel.blurb;
  emberList($('c-embers'), save.embers.wood ?? {});
  const best = save.best.wood;
  $('c-best').textContent = best ? `Best time ${formatTime(best.time)} · most coins ${best.coins} / ${course.coins.length}` : 'Three embers wait in the wood.';
  $('toast').hidden = true;
  $('card').hidden = false;
  $('c-go').focus();
}
$('c-back').addEventListener('click', () => {
  $('card').hidden = true;
  state = 'meadow';
  // Step back out of the trees.
  body.vel.x = 5;
});
$('c-go').addEventListener('click', () => { $('card').hidden = true; fade(startRun); });

// --- The run -----------------------------------------------------------------
function startRun() {
  $('intro').hidden = $('title').hidden = true;
  if (place !== 'wood') goTo('wood');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: HEARTS, checkpoint: 0, hurt: 0, over: false });
  run.got.clear();
  wood.reset();
  sim.reset();
  respawn();
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast('<b>The Whispering Wood</b>Reach the great lantern!', 2.6);
}

function respawn() {
  const cp = course.checkpoints[run.checkpoint];
  body.place(cp.x, cp.y + 0.05, cp.z);
  wren.heading = cp.yaw + Math.PI;
  wren.tailReady = false;
  sim.reset();
  run.at = nearestOnPath(course, cp.x, cp.z);
  run.yaw = cp.yaw;
  cam.target.set(cp.x, cp.y, cp.z);
}

function playRun(dt) {
  const m = input.move();
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;

  // Forwards is along the path, however it bends.
  const [wx, wz] = turn(run.yaw, m.x, -m.y);
  stepBody(dt, { x: wx, z: wz }, course, (s) => sim.update(s, body));
  run.at = nearestOnPath(course, body.pos.x, body.pos.z, run.at);
  const here = course.spine[run.at];

  // Coins
  course.coins.forEach((c, i) => {
    if (!run.got.has(i) && near(c, 0.95)) {
      run.got.add(i);
      run.coins++;
      wood.coins[i].visible = false;
      sfx.coin();
      hud();
    }
  });

  // Checkpoints: she relights each lantern as she passes it.
  for (let i = run.checkpoint + 1; i < course.checkpoints.length; i++) {
    if (here.dist > course.checkpoints[i].dist && body.grounded) {
      run.checkpoint = i;
      wood.lightCheckpoint(i);
      sfx.checkpoint();
    }
  }

  // The hidden ember.
  if (!save.embers.wood?.secret && near(course.secret, 1.3)) {
    (save.embers.wood ??= {}).secret = true;
    persist();
    wood.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>Hidden high above the path…', 4);
    hud();
  }

  // Hazards
  run.hurt = Math.max(0, run.hurt - dt);
  if (!run.hurt) {
    const hit = sim.hazardAt(body);
    if (hit) hurt(hit);
  }
  if (body.pos.y < course.killY) {
    sfx.fall();
    run.hearts--;
    hud();
    if (run.hearts <= 0) return outOfHearts();
    run.hurt = 1;
    respawn();
  }

  // The finish line.
  if (here.dist >= course.finish.dist && !run.over) finishRun();

  // Camera: behind and above, turning gently to follow the bends just ahead.
  const ahead = course.spine[Math.min(course.spine.length - 1, run.at + 6)];
  run.yaw += Math.atan2(Math.sin(ahead.yaw - run.yaw), Math.cos(ahead.yaw - run.yaw)) * (1 - Math.exp(-dt * 2.5));
  // Keep the path mostly in the middle of the view, while following Wren left and right.
  const [side] = toLocal({ x: here.x, z: here.z, yaw: run.yaw }, body.pos.x, body.pos.z);
  const [rx, rz] = turn(run.yaw, 1, 0), lean = side * 0.6;
  const wantY = body.grounded || body.pos.y > cam.target.y ? body.pos.y : cam.target.y;
  const k = 1 - Math.exp(-dt * 8);
  cam.target.x += (here.x + rx * lean + (body.pos.x - here.x - rx * side) - cam.target.x) * k;
  cam.target.z += (here.z + rz * lean + (body.pos.z - here.z - rz * side) - cam.target.z) * k;
  cam.target.y += (wantY - cam.target.y) * (1 - Math.exp(-dt * (body.grounded ? 5 : 2)));
  const [bx, bz] = turn(run.yaw, 0, 7.8), [fx, fz] = turn(run.yaw, 0, -5);
  camera.position.set(cam.target.x + bx, cam.target.y + 4.3, cam.target.z + bz);
  camera.lookAt(cam.target.x + fx, cam.target.y + 1, cam.target.z + fz);
}

function hurt(dir) {
  run.hearts--;
  sfx.hurt();
  flash();
  hud();
  if (run.hearts <= 0) return outOfHearts();
  run.hurt = 2;
  // A gentle knock backwards along the path, never off the side.
  body.vel.x = dir.dx * 4;
  body.vel.z = dir.dz * 4;
  body.vel.y = 5;
  body.grounded = false;
}

/** Out of hearts: back to the last lantern with full hearts. The clock keeps going. */
function outOfHearts() {
  state = 'panel';
  toast('<b>The fog closes in…</b>Back to the last lantern.', 2.2);
  setTimeout(() => fade(() => {
    run.hearts = HEARTS;
    run.hurt = 1;
    respawn();
    hud();
    state = 'run';
  }), 1200);
}

function finishRun() {
  run.over = true;
  state = 'panel';
  wood.lightFinish();
  sfx.ember();
  const result = recordRun(save, woodLevel, course.coins.length, { time: run.time, coins: run.coins });
  persist();
  hud();
  setTimeout(() => showResults(result), 1300);
}

function showResults({ got, fresh }) {
  input.reset();
  $('r-title').textContent = fresh.length ? 'The lantern is lit!' : 'Lit again!';
  emberList($('r-embers'), save.embers.wood, fresh);
  const total = course.coins.length, best = save.best.wood;
  $('r-facts').innerHTML = `<dt>Time</dt><dd>${formatTime(run.time)}${got.fast ? ' 🔥' : ''}</dd><dt>Coins</dt><dd>${run.coins} / ${total}</dd><dt>Best time</dt><dd>${formatTime(best.time)}</dd>`;
  $('r-secret').hidden = !save.embers.wood?.secret;
  $('r-secret').textContent = 'And one secret ember, found where no one thought to look.';
  $('toast').hidden = true;
  $('results').hidden = false;
  $('r-again').focus();
}
$('r-again').addEventListener('click', () => { $('results').hidden = true; fade(startRun); });
$('r-back').addEventListener('click', () => { $('results').hidden = true; fade(backToMeadow); });

function backToMeadow() {
  goTo('meadow');
  // Come out of the wood facing the meadow.
  placeInMeadow(WOOD.x + 4.5, WOOD.z, Math.PI / 2);
  nearWood = true;
  startMeadow();
}

// --- Pause -------------------------------------------------------------------
function settingsText() {
  $('p-music').textContent = `Music: ${save.music ? 'on' : 'off'}`;
  $('p-effects').textContent = `Effects: ${save.effects ? 'on' : 'off'}`;
  $('p-time').textContent = `Time: ${save.time === 'night' ? 'Night' : 'Day'}`;
  $('p-graphics').textContent = `Graphics: ${graphics.quality === 'high' ? 'High (glowing lights)' : 'Low (faster)'}`;
}
function pause() {
  if (paused || (state !== 'meadow' && state !== 'run')) return;
  paused = true;
  input.unlock();
  input.reset();
  settingsText();
  $('p-restart').hidden = $('p-leave').hidden = state !== 'run';
  $('pause').hidden = false;
  $('p-resume').focus();
}
function resume() {
  paused = false;
  $('pause').hidden = true;
}
$('b-pause').addEventListener('click', pause);
$('p-resume').addEventListener('click', resume);
$('p-music').addEventListener('click', () => { save.music = !save.music; setMusic(save.music); persist(); settingsText(); });
$('p-effects').addEventListener('click', () => { save.effects = !save.effects; setEffects(save.effects); persist(); settingsText(); });
$('p-time').addEventListener('click', () => { save.time = save.time === 'night' ? 'day' : 'night'; setTime(save.time); persist(); settingsText(); });
$('p-graphics').addEventListener('click', () => { save.graphics = graphics.quality === 'high' ? 'low' : 'high'; graphics.set(save.graphics); persist(); settingsText(); });
$('p-restart').addEventListener('click', () => { resume(); fade(startRun); });
$('p-leave').addEventListener('click', () => { resume(); state = 'panel'; fade(backToMeadow); });
$('p-title-screen').addEventListener('click', () => { resume(); fade(showTitle); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// --- Loop ----------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const ms = now - last, dt = Math.min(0.05, ms / 1000);
  last = now;
  time += dt;
  graphics.watch(ms);
  tickAudio(dt);

  if (toastTimer > 0 && (toastTimer -= dt) <= 0) $('toast').hidden = true;

  if (state === 'title') {
    // A slow drift around the great lantern.
    const a = time * 0.05;
    camera.position.set(Math.sin(a) * 22, 7 + Math.sin(time * 0.1), Math.cos(a) * 22 + 4);
    camera.lookAt(0, 4, 0);
    stepBody(dt, { x: 0, z: 0 }, meadow.world);
  } else if (state === 'intro') {
    updateIntro(dt);
    stepBody(dt, { x: 0, z: 0 }, meadow.world);
  } else if (!paused) {
    if (state === 'meadow') playMeadow(dt);
    else if (state === 'run') playRun(dt);
  }

  if (place === 'meadow') meadow.update(time, dt);
  else wood.update(time, dt, sim);
  const floor = floorBelow(world(), body.pos.x, body.pos.z, body.pos.y + 0.1).y;
  wren.update(paused ? 0 : dt, body.pos, body.vel, body.grounded, floor, run.hurt > 0 && place === 'wood' && Math.floor(time * 12) % 2 === 0);
  if (place === 'wood' && state === 'run' && !paused) {
    const t = run.time;
    $('timer').textContent = formatTime(t);
    $('timer').classList.toggle('fast', t <= woodLevel.parTime);
  }

  // Keep the sun's shadows around Wren (or the camera, before she is on screen).
  const focus = state === 'title' || state === 'intro' ? cam.look.set(camera.position.x, 0, camera.position.z) : body.pos;
  const sun = place === 'meadow' ? meadow.sun : wood.sun;
  sun.target.position.copy(focus);
  sun.position.copy(focus).addScaledVector(sun.userData.from, 60);

  graphics.render(scene());
  requestAnimationFrame(frame);
}

showTitle();
requestAnimationFrame(frame);

// Handy for testing from the browser console.
window.lamplighter = { body, save, course, sim, cam, meadow, get state() { return state; }, startRun, startMeadow, toast };
