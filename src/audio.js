// All the sound is made on the fly with the Web Audio API: no sound files yet.
// Spooky ambience (wind, a low drone, far-off bell notes) and simple effects.

let ctx, master, music, effects, echo, mood = null, moodNodes = [], bellTimer = 0;
export const audio = { music: true, effects: true };

export function wakeAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    music = ctx.createGain();
    effects = ctx.createGain();
    music.connect(master);
    effects.connect(master);
    // A long, dark echo gives everything a cavernous feel.
    echo = ctx.createDelay(2);
    echo.delayTime.value = 0.42;
    const fb = ctx.createGain(), tone = ctx.createBiquadFilter();
    fb.gain.value = 0.42;
    tone.type = 'lowpass';
    tone.frequency.value = 1800;
    echo.connect(tone).connect(fb).connect(echo);
    tone.connect(music);
    applyVolumes();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function applyVolumes() {
  if (!ctx) return;
  music.gain.setTargetAtTime(audio.music ? 0.5 : 0, ctx.currentTime, 0.1);
  effects.gain.setTargetAtTime(audio.effects ? 0.6 : 0, ctx.currentTime, 0.05);
}
export function setMusic(on) { audio.music = on; applyVolumes(); }
export function setEffects(on) { audio.effects = on; applyVolumes(); }

function tone({ freq, to = freq, dur = 0.2, type = 'sine', vol = 0.2, at = 0, out = effects, attack = 0.005 }) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
  return g;
}

let noiseBuffer;
function noiseSource() {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer;
  s.loop = true;
  return s;
}

// --- The waterfall: rushing water, louder the nearer Wren is -------------------------
let falls;
/** How loud the waterfall is (0 to 1), and where it is: -1 to the left, 1 to the right. */
export function setFalls(level, pan = 0) {
  if (!ctx) return;
  if (!falls) {
    // A deep roar and a bright hiss of spray, both made from noise, wobbling a little.
    const out = ctx.createGain(), panner = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    out.gain.value = 0;
    out.connect(panner).connect(effects);
    for (const [type, freq, q, vol] of [['lowpass', 420, 0.7, 1], ['bandpass', 1900, 0.6, 0.45], ['highpass', 5200, 0.5, 0.12]]) {
      const s = noiseSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.value = vol;
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.3 + Math.random() * 0.4;
      lg.gain.value = vol * 0.18;
      lfo.connect(lg).connect(g.gain);
      s.connect(f).connect(g).connect(out);
      s.start(ctx.currentTime + Math.random()); // (each layer from a different place in the noise)
      lfo.start();
    }
    falls = { out, panner };
  }
  const t = ctx.currentTime;
  falls.out.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.5, t, 0.25);
  if (falls.panner.pan) falls.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)) * 0.8, t, 0.1);
}

function burst({ dur = 0.2, vol = 0.3, freq = 800, to = freq, q = 1, type = 'lowpass' }) {
  if (!ctx) return;
  const t = ctx.currentTime, s = noiseSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(effects);
  s.start(t);
  s.stop(t + dur + 0.05);
}

export const sfx = {
  jump: () => { tone({ freq: 300, to: 620, dur: 0.16, type: 'triangle', vol: 0.12 }); burst({ dur: 0.08, vol: 0.06, freq: 2500, to: 1200 }); },
  land: (speed) => burst({ dur: 0.12, vol: Math.min(0.35, 0.05 + speed * 0.02), freq: 500, to: 120 }),
  coin: () => { tone({ freq: 1318, dur: 0.12, type: 'triangle', vol: 0.12 }); tone({ freq: 1976, dur: 0.3, type: 'triangle', vol: 0.1, at: 0.06 }); },
  hurt: () => { tone({ freq: 220, to: 90, dur: 0.35, type: 'sawtooth', vol: 0.12 }); burst({ dur: 0.25, vol: 0.3, freq: 900, to: 150 }); },
  fall: () => tone({ freq: 500, to: 80, dur: 0.9, type: 'sine', vol: 0.15 }),
  checkpoint: () => [523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.7, type: 'sine', vol: 0.1, at: i * 0.08 })),
  ember: () => {
    [392, 494, 587, 784, 988].forEach((f, i) => tone({ freq: f, dur: 1.4, type: 'triangle', vol: 0.1, at: i * 0.11 }));
    burst({ dur: 1.2, vol: 0.12, freq: 3000, to: 600, type: 'bandpass', q: 2 });
  },
  gate: () => { burst({ dur: 2.5, vol: 0.35, freq: 200, to: 60 }); tone({ freq: 98, dur: 3, type: 'sine', vol: 0.25 }); [392, 587, 784].forEach((f, i) => tone({ freq: f, dur: 2, vol: 0.08, at: 0.8 + i * 0.25 })); },
  boost: () => { tone({ freq: 400, to: 1400, dur: 0.35, type: 'sawtooth', vol: 0.07 }); burst({ dur: 0.4, vol: 0.12, freq: 1500, to: 4000, type: 'bandpass', q: 1.5 }); },
  rumble: () => { burst({ dur: 0.9, vol: 0.4, freq: 180, to: 50 }); tone({ freq: 55, to: 35, dur: 0.9, type: 'sine', vol: 0.3 }); },
  lever: () => { burst({ dur: 0.15, vol: 0.3, freq: 1200, to: 300 }); burst({ dur: 2.4, vol: 0.25, freq: 160, to: 70 }); tone({ freq: 73, dur: 2.4, type: 'sine', vol: 0.2, at: 0.2 }); },
  flicker: () => [784, 988, 1175, 1568].forEach((f, i) => tone({ freq: f, dur: 0.5, type: 'sine', vol: 0.08, at: i * 0.07 })),
  /** One of the tower's bells (0 the lowest, 2 the highest), and the water starting to move. */
  bell: (i, moves) => {
    const f = [147, 196, 247][i] ?? 196;
    tone({ freq: f, dur: 3.5, type: 'sine', vol: 0.22 });
    tone({ freq: f * 2.76, dur: 2.2, type: 'sine', vol: 0.07 });
    tone({ freq: f * 5.4, dur: 1.2, type: 'sine', vol: 0.04 });
    burst({ dur: 0.08, vol: 0.12, freq: 2400, to: 900 });
    if (moves) burst({ dur: 3, vol: 0.18, freq: 500, to: 220 }); // the water rushing
  },
  splash: () => burst({ dur: 0.35, vol: 0.16, freq: 1400, to: 300 }),
  /** One of the Echo Stones (0 the lowest), ringing, and the canyon answering it, softer, twice. */
  chime: (i) => {
    const f = [262, 294, 330, 392, 440, 523][i] ?? 330;
    for (const [at, k] of [[0, 1], [0.32, 0.4], [0.64, 0.16]]) {
      tone({ freq: f, dur: 1.4, type: 'sine', vol: 0.18 * k, at });
      tone({ freq: f * 3, dur: 0.6, type: 'sine', vol: 0.04 * k, at });
    }
  },
  /** A wrong stone: a dull crack. */
  crack: () => { burst({ dur: 0.3, vol: 0.35, freq: 700, to: 120 }); tone({ freq: 110, to: 70, dur: 0.4, type: 'square', vol: 0.06 }); },
  click: () => tone({ freq: 880, dur: 0.06, type: 'triangle', vol: 0.06 }),
  grab: () => { burst({ dur: 0.12, vol: 0.12, freq: 700, to: 300 }); tone({ freq: 330, to: 440, dur: 0.12, type: 'triangle', vol: 0.06 }); },
  swish: () => burst({ dur: 0.35, vol: 0.12, freq: 600, to: 2400, type: 'bandpass', q: 1.2 }),
  // A monkey's chatter: quick rising squeaks.
  chatter: () => [0, 0.09, 0.18, 0.3].forEach((at, i) => tone({ freq: 900 + i * 160, to: 1500 + i * 120, dur: 0.07, type: 'square', vol: 0.035, at })),
  slide: () => { burst({ dur: 0.35, vol: 0.22, freq: 260, to: 120 }); tone({ freq: 70, to: 55, dur: 0.35, type: 'sine', vol: 0.12 }); },
  dart: () => { burst({ dur: 0.18, vol: 0.2, freq: 2400, to: 900, type: 'bandpass', q: 3 }); },
  thunk: () => { tone({ freq: 240, to: 160, dur: 0.08, type: 'triangle', vol: 0.12 }); burst({ dur: 0.06, vol: 0.12, freq: 900, to: 300 }); },
  tick: () => tone({ freq: 1200, dur: 0.05, type: 'square', vol: 0.04 }),
  snip: () => { burst({ dur: 0.12, vol: 0.25, freq: 3000, to: 1500 }); tone({ freq: 700, to: 300, dur: 0.15, type: 'square', vol: 0.05 }); },
  thud: () => { burst({ dur: 0.6, vol: 0.4, freq: 300, to: 60 }); tone({ freq: 80, to: 45, dur: 0.6, type: 'sine', vol: 0.3 }); },
  creak: () => tone({ freq: 180, to: 140, dur: 0.35, type: 'sawtooth', vol: 0.04 }),
  gust: () => burst({ dur: 2.6, vol: 0.18, freq: 900, to: 400, type: 'bandpass', q: 0.8 }),
  splat: () => { burst({ dur: 0.4, vol: 0.18, freq: 500, to: 120 }); tone({ freq: 160, to: 70, dur: 0.3, type: 'sine', vol: 0.08 }); },
  start: () => [262, 392, 523].forEach((f, i) => tone({ freq: f, dur: 1.2, type: 'sine', vol: 0.1, at: i * 0.15, out: music })),
};

// --- Ambience -------------------------------------------------------------
export const MOODS = {
  meadow: { root: 55, notes: [0, 3, 7, 10, 12, 15], wind: 0.06, bells: 2.8 },
  wood: { root: 49, notes: [0, 1, 5, 7, 8, 12], wind: 0.09, bells: 3.6 },
  intro: { root: 55, notes: [0, 3, 7, 12, 15, 19], wind: 0.05, bells: 2.2 },
  mill: { root: 46, notes: [0, 2, 3, 7, 10, 12], wind: 0.07, bells: 3.0 },
  fen: { root: 44, notes: [0, 3, 5, 7, 10, 15], wind: 0.08, bells: 4.2 },
  jungle: { root: 50, notes: [0, 2, 4, 7, 9, 14], wind: 0.05, bells: 2.4 },
  falls: { root: 48, notes: [0, 2, 4, 7, 11, 14], wind: 0.11, bells: 3.0 },
  badlands: { root: 45, notes: [0, 1, 4, 5, 7, 10], wind: 0.16, bells: 3.8 },
  temple: { root: 45, notes: [0, 2, 3, 7, 8, 12], wind: 0.05, bells: 3.2 },
  canopy: { root: 50, notes: [0, 2, 5, 7, 9, 12], wind: 0.12, bells: 2.6 },
  vines: { root: 52, notes: [0, 2, 4, 7, 9, 12], wind: 0.07, bells: 2.0 },
  ferry: { root: 44, notes: [0, 3, 5, 7, 10, 12], wind: 0.1, bells: 3.4 },
  wisp: { root: 47, notes: [0, 2, 5, 7, 9, 14], wind: 0.1, bells: 3.0 },
  bell: { root: 43, notes: [0, 3, 7, 10, 14, 15], wind: 0.06, bells: 5.0 },
  cave: { root: 41, notes: [0, 1, 3, 7, 8, 12], wind: 0.14, bells: 1.6 },
  flume: { root: 48, notes: [0, 2, 4, 7, 9, 12], wind: 0.15, bells: 1.8 },
  ascent: { root: 46, notes: [0, 2, 5, 7, 11, 14], wind: 0.16, bells: 2.6 },
  grotto: { root: 42, notes: [0, 3, 5, 7, 10, 15], wind: 0.04, bells: 3.4 },
  mine: { root: 43, notes: [0, 1, 4, 5, 7, 10], wind: 0.13, bells: 1.7 },
  hoodoos: { root: 47, notes: [0, 2, 4, 7, 9, 14], wind: 0.2, bells: 2.6 },
  ape: { root: 42, notes: [0, 3, 5, 7, 10, 12], wind: 0.1, bells: 2.2 },
  ram: { root: 43, notes: [0, 2, 5, 7, 9, 12], wind: 0.12, bells: 2.4 },
  otter: { root: 44, notes: [0, 3, 5, 7, 10, 14], wind: 0.1, bells: 2.0 },
  scorpion: { root: 40, notes: [0, 1, 5, 7, 8, 12], wind: 0.24, bells: 2.6 },
  eagle: { root: 45, notes: [0, 3, 5, 7, 10, 15], wind: 0.28, bells: 2.2 },
  stag: { root: 39, notes: [0, 1, 3, 7, 8, 12], wind: 0.08, bells: 3.0 },
  bear: { root: 38, notes: [0, 3, 5, 7, 10, 12], wind: 0.26, bells: 2.4 },
  wolf: { root: 42, notes: [0, 2, 3, 7, 9, 14], wind: 0.3, bells: 3.6 },
  eel: { root: 41, notes: [0, 1, 5, 6, 10, 12], wind: 0.12, bells: 3.4 },
  storm: { root: 40, notes: [0, 1, 5, 7, 8, 12], wind: 0.32, bells: 4.4 },
  canyon: { root: 43, notes: [0, 3, 5, 7, 10, 12, 15], wind: 0.1, bells: 2.6 },
  forest: { root: 39, notes: [0, 1, 3, 7, 8, 12], wind: 0.07, bells: 4.6 },
  dwellings: { root: 45, notes: [0, 3, 5, 7, 10, 14], wind: 0.17, bells: 2.6 },
  rapids: { root: 46, notes: [0, 2, 5, 7, 9, 12], wind: 0.18, bells: 1.8 },
  echo: { root: 41, notes: [0, 3, 7, 10, 12, 15], wind: 0.05, bells: 6.0 },
  oak: { root: 40, notes: [0, 1, 5, 7, 8, 12], wind: 0.08, bells: 3.2 },
  chase: { root: 38, notes: [0, 1, 3, 6, 7, 12], wind: 0.2, bells: 1.6 },
  maze: { root: 39, notes: [0, 1, 3, 7, 8, 11], wind: 0.06, bells: 4.0 },
  mountain: { root: 43, notes: [0, 2, 5, 7, 9, 14], wind: 0.3, bells: 3.0 },
  snow: { root: 46, notes: [0, 2, 4, 7, 11, 14], wind: 0.24, bells: 4.4 },
  volcano: { root: 36, notes: [0, 1, 5, 6, 7, 12], wind: 0.14, bells: 2.0 },
  goat: { root: 45, notes: [0, 2, 5, 7, 9, 14], wind: 0.26, bells: 2.6 },
  rockslide: { root: 40, notes: [0, 1, 5, 7, 8, 12], wind: 0.2, bells: 1.6 },
  ridge: { root: 44, notes: [0, 3, 5, 7, 10, 14], wind: 0.36, bells: 2.4 },
  sled: { root: 48, notes: [0, 2, 4, 7, 9, 12], wind: 0.22, bells: 2.0 },
  lake: { root: 47, notes: [0, 4, 7, 11, 14, 16], wind: 0.12, bells: 5.0 },
  icefall: { root: 46, notes: [0, 2, 7, 9, 11, 14], wind: 0.18, bells: 3.6 },
  lava: { root: 37, notes: [0, 1, 5, 6, 8, 12], wind: 0.12, bells: 1.7 },
  cinders: { root: 39, notes: [0, 3, 5, 6, 10, 12], wind: 0.16, bells: 2.2 },
  fogwind: { root: 38, notes: [0, 2, 3, 7, 8, 14], wind: 0.4, bells: 3.0 },
  heart: { root: 35, notes: [0, 2, 3, 7, 10, 14], wind: 0.22, bells: 2.4 },
};
/** The music for a place (any place without its own has the Meadow's, rather than none at all). */
const moodOf = (name) => MOODS[name] ?? MOODS.meadow;

/** Change the background sound: 'meadow', 'wood', 'cave', 'mill', 'intro', or null for quiet. */
export function setMood(name) {
  if (!ctx || name === mood) return;
  mood = name;
  const t = ctx.currentTime;
  for (const n of moodNodes) { n.gain.gain.setTargetAtTime(0, t, 0.8); setTimeout(() => n.stop(), 4000); }
  moodNodes = [];
  if (!name) return;
  const m = moodOf(name);

  // Wind: filtered noise that rises and falls.
  const wind = noiseSource(), wf = ctx.createBiquadFilter(), wg = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 0.7;
  lfo.frequency.value = 0.07; lg.gain.value = 260;
  lfo.connect(lg).connect(wf.frequency);
  wg.gain.value = 0;
  wg.gain.setTargetAtTime(m.wind, t, 2);
  wind.connect(wf).connect(wg).connect(music);
  wind.start(); lfo.start();
  moodNodes.push({ gain: wg, stop: () => { wind.stop(); lfo.stop(); } });

  // Drone: two slightly out-of-tune low notes.
  for (const [mult, det] of [[1, -6], [1.5, 5], [2, 0]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.value = m.root * mult;
    o.detune.value = det;
    f.type = 'lowpass'; f.frequency.value = 260;
    g.gain.value = 0;
    g.gain.setTargetAtTime(mult === 1 ? 0.05 : 0.025, t, 3);
    o.connect(f).connect(g).connect(music);
    o.start();
    moodNodes.push({ gain: g, stop: () => o.stop() });
  }
}

/** Call every frame: plays the occasional far-off bell note for the mood. */
export function tickAudio(dt) {
  if (!ctx || !mood) return;
  bellTimer -= dt;
  if (bellTimer > 0) return;
  const m = moodOf(mood);
  bellTimer = m.bells * (0.6 + Math.random() * 0.9);
  const note = m.notes[Math.floor(Math.random() * m.notes.length)], f = m.root * 8 * 2 ** (note / 12);
  const g = tone({ freq: f, dur: 3.5, type: 'sine', vol: 0.05, out: music, attack: 0.02 });
  g?.connect(echo);
  tone({ freq: f * 2.01, dur: 1.5, type: 'sine', vol: 0.012, out: music });
}
