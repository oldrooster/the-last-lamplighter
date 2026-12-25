// Embers, saving, and what opens what. No three.js in here, so it can be unit tested.

export const HEARTS = 4;
/** Hearts at the start of every game: one more for each hidden heart she has found (the Meadow's cliff cave, the Badlands' hollow). */
export const maxHearts = (save) => HEARTS + (save.heart ? 1 : 0) + (save.badHeart ? 1 : 0);
export const GATE_EMBERS = 3; // embers needed to open the Meadow gate
export const WEST_EMBERS = 9; // and the West Gate, at the end of the path west
export const FALLS_EMBERS = 15; // and the jungle's gate south, up to the Misty Falls
export const BAD_EMBERS = 18; // and its gate north-west, out to the Badlands
export const CANYON_EMBERS = 24; // and the Badlands' gate south-west, down into the Echoing Canyon
export const FOREST_EMBERS = 30; // and the canyon's gate west, up into the Gloomwood
export const MOUNTAIN_EMBERS = 36; // and the canyon's gate north, up into the Mountains
export const SNOW_EMBERS = 42; // and the Mountains' gate, up into the Snowfields
export const VOLCANO_EMBERS = 48; // and the Snowfields' gate, on to the Volcano

/** The three embers a game shows, in order. The hidden ember is separate. */
export const TASKS = ['finish', 'fast', 'coins'];

/** Which embers one finished run earns. `run` is { time, coins } and `total` the coins on the course. */
export function embersFor(level, total, run) {
  return { finish: true, fast: run.time <= level.parTime, coins: run.coins >= total };
}

export function formatTime(seconds) {
  const s = Math.max(0, seconds), m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
}

const KEY = 'last-lamplighter-v1';
export const freshSave = () => ({
  seenIntro: false,
  embers: {}, // embers[game] = { finish, fast, coins, secret }
  best: {}, // best[game] = { time, coins }
  meadowCoins: [], // ids of the Meadow's flame coins already picked up
  gateOpen: false,
  westOpen: false, // the West Gate, beyond the Meadow's wall
  boots: false, // Hazel's Boots, from her boathouse: a second jump in mid-air
  heartDoor: false, // the stone door on the cliff cave has opened (3 secret embers)
  heart: false, // the heart in the little cave up the cliff behind the cottage: one more heart, for good
  badHeart: false, // the heart hidden in a hollow up the Badlands' cliffs: another, for good
  apeFreed: false, // the jungle's boss: the Fog Ape, freed from the fog (Hazel's scarf)
  eelFreed: false, // the swamp's boss: the Great Eel, freed from the fog (Hazel's spectacles)
  glide: false, // Hazel's swift brooch, from the top of the canyon's spire: she can glide
  fenCoins: [], // the Lantern Fen's flame coins picked up
  jungleCoins: [], // the Tangled Jungle's flame coins picked up
  fallsOpen: false, // the jungle's gate to the Misty Falls
  badOpen: false, // and to the Badlands
  fallsCoins: [], // the Misty Falls' flame coins picked up
  badCoins: [], // the Badlands' flame coins picked up
  canyonOpen: false, // the Badlands' gate down into the Echoing Canyon
  forestOpen: false, // and the canyon's, up into the Gloomwood
  canyonCoins: [], // the Echoing Canyon's flame coins picked up
  forestCoins: [], // the Gloomwood's flame coins picked up
  mountainOpen: false, snowOpen: false, volcanoOpen: false, // the gates north: into the Mountains, the Snowfields, the Volcano
  mountainCoins: [], snowCoins: [], volcanoCoins: [], // and their flame coins picked up
  ramFreed: false, otterFreed: false, scorpionFreed: false, eagleFreed: false, stagFreed: false, bearFreed: false, wolfFreed: false, // the zones' bosses, freed (bosses.js)
  glove: false, // Hazel's glove, found in the Gloomwood
  fenLit: [], // the Fen's lantern posts lit (by their number)
  notes: [], // Hazel's notes found
  music: true,
  effects: true,
  graphics: null, // 'high', 'low', or null to choose automatically
  time: 'day', // 'day' or 'night'
});

export function loadSave(storage) {
  const base = freshSave();
  try {
    const got = JSON.parse(storage.getItem(KEY)) ?? {};
    return {
      ...base,
      ...got,
      embers: typeof got.embers === 'object' && got.embers ? got.embers : {},
      best: typeof got.best === 'object' && got.best ? got.best : {},
      meadowCoins: Array.isArray(got.meadowCoins) ? got.meadowCoins : [],
      fenCoins: Array.isArray(got.fenCoins) ? got.fenCoins : [],
      jungleCoins: Array.isArray(got.jungleCoins) ? got.jungleCoins : [],
      fallsCoins: Array.isArray(got.fallsCoins) ? got.fallsCoins : [],
      badCoins: Array.isArray(got.badCoins) ? got.badCoins : [],
      canyonCoins: Array.isArray(got.canyonCoins) ? got.canyonCoins : [],
      forestCoins: Array.isArray(got.forestCoins) ? got.forestCoins : [],
      mountainCoins: Array.isArray(got.mountainCoins) ? got.mountainCoins : [],
      snowCoins: Array.isArray(got.snowCoins) ? got.snowCoins : [],
      volcanoCoins: Array.isArray(got.volcanoCoins) ? got.volcanoCoins : [],
      fenLit: Array.isArray(got.fenLit) ? got.fenLit : [],
      notes: Array.isArray(got.notes) ? got.notes : [],
    };
  } catch {
    return base;
  }
}

export function writeSave(storage, save) {
  try { storage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode or full: carry on unsaved */ }
}

/** Adds a finished run to the save. Returns the embers that are new this time. */
export function recordRun(save, level, total, run) {
  const got = embersFor(level, total, run), had = (save.embers[level.id] ??= {}), fresh = [];
  for (const k of TASKS) if (got[k] && !had[k]) { had[k] = true; fresh.push(k); }
  const best = (save.best[level.id] ??= {});
  best.time = Math.min(best.time ?? Infinity, run.time);
  best.coins = Math.max(best.coins ?? 0, run.coins);
  return { got, fresh };
}

/** Secret embers she has found (the ones that need the Boots). */
export const secretCount = (save) => Object.values(save.embers).filter((e) => e?.secret).length;
export const HEART_DOOR = 3; // secret embers it takes to open the stone door on the cliff cave

export function emberCount(save) {
  let n = 0;
  for (const game of Object.values(save.embers)) for (const v of Object.values(game)) if (v) n++;
  return n;
}

export const canOpenGate = (save) => emberCount(save) >= GATE_EMBERS;

/**
 * How Wren is getting on, land by land, for Hazel to look over by the First Flame. `lands` is
 * [[name, games]]. Each game has three embers (finish, fast, coins) and a secret one.
 */
export function tally(save, lands) {
  const rows = lands.map(([name, games]) => ({
    name,
    embers: games.reduce((n, g) => n + TASKS.filter((t) => save.embers[g.id]?.[t]).length, 0),
    of: games.length * TASKS.length,
    secrets: games.filter((g) => save.embers[g.id]?.secret).length,
    ofSecrets: games.length,
  }));
  const sum = (k) => rows.reduce((n, r) => n + r[k], 0);
  const all = { embers: sum('embers'), of: sum('of'), secrets: sum('secrets'), ofSecrets: sum('ofSecrets') };
  return { rows, ...all, allEmbers: all.embers === all.of, allSecrets: all.secrets === all.ofSecrets };
}
