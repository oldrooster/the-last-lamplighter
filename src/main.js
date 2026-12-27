import * as THREE from 'three';
import { flyBoots } from './bootsFlight.js';
import { Body, floorBelow, turn, toLocal, toWorld, MOVE } from './physics.js';
import { buildMeadow, groundHeight, riverDistance, INTRO, START, GATE, WATER_Y, FALLS_AT, FALLS_LIP, LANE, keepOnDyke, LANTERN as MEADOW_LANTERN } from './meadow.js';
import { BossSim } from './bossWorld.js';
import { BOSSES, bossOf } from './bosses.js';
import { buildBossView } from './bossView.js';
import { riverWalk } from './upperRiver.js';
import { GAMES } from './zone.js';
import { buildDash, DashSim, DASH } from './runner.js';
import { buildCave } from './cave.js';
import caveLevel from './levels/rumblingCave.js';
import flumeLevel from './levels/logFlume.js';
import { buildFlume } from './flume.js';
import mineLevel from './levels/runawayMine.js';
import { MineSim } from './mineWorld.js';
import { buildMineSide } from './mineSide.js';
import rapidsLevel from './levels/canyonRapids.js';
import { buildRapids } from './rapids.js';
import chaseLevel from './levels/fogChase.js';
import { buildFogRun } from './fogRun.js';
import { buildCourse, CourseSim, nearestOnPath, lavaY, chaseSpeed, Drops } from './course.js';
import { buildWood } from './wood.js';
import { buildMill } from './mill.js';
import { Follower, FLICKER_SIZE } from './flicker.js';
import { glow, softDot } from './build.js';
import { buildFen } from './fen.js';
import { buildJungle } from './jungle.js';
import { JUNGLE_O, R as JUNGLE_R, SEAM_X as JUNGLE_SEAM_X, ARRIVE as JUNGLE_ARRIVE, JUNGLE_GAMES, keepInJungle, TEMPLE as JUNGLE_TEMPLE } from './jungleWorld.js';
import { buildFalls } from './falls.js';
import { buildBadlands } from './badlands.js';
import { FALLS_O, R as FALLS_R, ARRIVE as FALLS_ARRIVE, FALLS_GAMES, WATER as FALLS_WATER, DEEP as FALLS_DEEP, overPool as fallsOverPool, keepInFalls, ISLAND as FALLS_ISLAND } from './fallsWorld.js';
import { BAD_O, R as BAD_R, ARRIVE as BAD_ARRIVE, BAD_GAMES, keepInBadlands, MESA, MESA_TOP } from './badlandsWorld.js';
import { EXITS, LINKS, OUT as LAND_OUT, BACK as LAND_BACK, onPath, fromJungleMiddle } from './outlands.js';
import { buildCanyon } from './canyon.js';
import { CANYON_O, R as CANYON_R, ARRIVE as CANYON_ARRIVE, BROOCH, CANYON_GAMES, WATER as CANYON_WATER, keepInCanyon, inStream, SPIRE, SPIRE_TOP } from './canyonWorld.js';
import { buildForest } from './forest.js';
import { buildHighland, HAZEL_AT } from './highland.js';
import goatLevel from './levels/goatPath.js';
import ridgeLevel from './levels/windyRidge.js';
import icefallLevel from './levels/frozenFalls.js';
import rockslideLevel from './levels/rockslide.js';
import lavaLevel from './levels/risingLava.js';
import cinderLevel from './levels/cinderCrossing.js';
import { buildTrailRun } from './trailRun.js';
import { buildLake } from './lake.js';
import { buildSlope } from './slope.js';
import { SlopeSim, PAR as SLED_PAR, COINS as SLED_COINS, ground as slopeGround, base as slopeBase, TREES as SLED_TREES } from './slopeWorld.js';
import { LakeSim, LAKE_WORLD, START as LAKE_START, FINISH as LAKE_FINISH, BANKS as LAKE_BANKS, COINS as LAKE_COINS, STAIR as LAKE_STAIR, cellOf as lakeCell, at as lakeAt, isIce as lakeIce } from './lakeWorld.js';
import { MOUNTAIN, SNOW, VOLCANO } from './highWorld.js';
import { FOREST_O, R as FOREST_R, ARRIVE as FOREST_ARRIVE, FOREST_GAMES, GLOVE, keepInForest, STUMP, STUMP_TOP } from './forestWorld.js';
import { buildBellTower } from './bellTower.js';
import { buildFerry } from './ferry.js';
import { buildWisp } from './wisp.js';
import { buildStorm } from './storm.js';
import { buildEelBoss } from './eelBoss.js';
import { buildApeBoss } from './apeBoss.js';
import { ApeSim, START as APE_START, R as APE_R } from './apeWorld.js';
import { EelSim, START as EEL_START, RING as EEL_RING, WATER as EEL_WATER } from './eelWorld.js';
import { buildEcho } from './echo.js';
import { buildMaze } from './maze.js';
import { MazeSim, START as MAZE_START, COINS as MAZE_COINS, LANTERN as MAZE_LANTERN, SECRET as MAZE_SECRET, PAR_TIME as MAZE_PAR, keepInMaze } from './mazeWorld.js';
import { EchoSim, START as ECHO_START, COINS as ECHO_COINS, LANTERN as ECHO_LANTERN, SECRET as ECHO_SECRET, PAR_TIME as ECHO_PAR, inside as echoInside, keepInEcho } from './echoWorld.js';
import { DUST, FOGWIND } from './stormWorld.js';
import { WispSim, Guide, ISLANDS as WISP_ISLANDS, COINS as WISP_COINS, START as WISP_START, LANTERN as WISP_LANTERN, SECRET as WISP_SECRET, PAR_TIME as WISP_PAR, WATER as WISP_WATER, DEEP as WISP_DEEP, groundAt as wispGround } from './wispWorld.js';
import { buildRiver, FerrySim, FERRY, RAFT } from './ferryWorld.js';
import { BellSim, Eel, BELLS, COINS as BELL_COINS, START as BELL_START, LANTERN as BELL_LANTERN, SECRET as BELL_SECRET, PAR_TIME as BELL_PAR, FALL_HURT, TOWER } from './bellWorld.js';
import { FEN_ARRIVE, FEN_GAMES, PLACES as FEN_PLACES, DEEP, keepInFen, groundAt as fenGround, FEN_O, SEAM, ISLANDS as FEN_ISLANDS } from './fenWorld.js';
import { Wren } from './wren.js';
import { Input } from './input.js';
import { Graphics } from './graphics.js';
import { wakeAudio, setMood, tickAudio, sfx, setMusic, setEffects, setFalls } from './audio.js';
import woodLevel from './levels/whisperingWood.js';
import millLevel from './levels/oldMill.js';
import vineLevel from './levels/vineSwing.js';
import { buildVines } from './vineSwing.js';
import canopyLevel from './levels/canopyWalk.js';
import ascentLevel from './levels/mistyAscent.js';
import { buildAscent } from './ascent.js';
import oakLevel from './levels/hollowOak.js';
import { buildOak } from './oak.js';
import hoodooLevel from './levels/hoodooHop.js';
import { buildHoodoos } from './hoodoos.js';
import dwellingsLevel from './levels/cliffDwellings.js';
import { buildDwellings } from './dwellings.js';
import { buildTemple, TempleSim, SAND } from './templeWorld.js';
import { buildTempleView } from './temple.js';
import { buildGrotto, GrottoSim } from './grottoWorld.js';
import { buildGrottoView } from './grotto.js';
import { bridgesView } from './canopyBridges.js';
import { maxHearts, secretCount, HEART_DOOR, TASKS, GATE_EMBERS, WEST_EMBERS, FALLS_EMBERS, BAD_EMBERS, CANYON_EMBERS, FOREST_EMBERS, MOUNTAIN_EMBERS, SNOW_EMBERS, VOLCANO_EMBERS, loadSave, writeSave, recordRun, emberCount, canOpenGate, formatTime, freshSave, tally } from './rules.js';

const $ = (id) => document.getElementById(id);
const smooth = (v) => v * v * (3 - 2 * v);
const STEP = 1 / 120; // physics runs in small fixed steps, whatever the frame rate

let storage;
try { storage = window.localStorage; } catch { storage = { getItem: () => null, setItem() {} }; }
let save = loadSave(storage);
const persist = () => writeSave(storage, save);

// --- Scene -----------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' });
// (a picture this device's graphics can't draw: say so, rather than showing nothing)
renderer.debug.onShaderError = (gl, program, vs, fs) => { const log = (gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(program) || '').trim(); setTimeout(() => oops(`The graphics couldn't draw this place. ${log.slice(0, 100)}`), 0); };
$('game').addEventListener('webglcontextlost', () => setTimeout(() => oops('The graphics stopped (this device ran out of graphics memory). Reload the page to carry on.'), 0));
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
const graphics = new Graphics(renderer, camera);
const meadow = buildMeadow();
const course = buildCourse(woodLevel);
const wood = buildWood(course);
const sim = new CourseSim(course);
const millCourse = buildCourse(millLevel);
const mill = buildMill(millCourse);
const millSim = new CourseSim(millCourse);
const vineCourse = buildCourse(vineLevel);
const vineView = buildVines(vineCourse);
const vineSim = new CourseSim(vineCourse);
const temple = buildTemple();
const templeSim = new TempleSim(temple);
const templeView = buildTempleView(temple);
const templeLevel = { id: 'temple', name: 'The Lost Temple', blurb: 'Deep in the temple, the way up is shut by great stone doors. Push the sliding stones onto the plates to open them, fill the pits to make bridges, and find the way to the great lantern on top.', parTime: 190 };
const grotto = buildGrotto();
const grottoSim = new GrottoSim(grotto);
const grottoView = buildGrottoView(grotto);
const grottoLevel = { id: 'grotto', name: 'The Hidden Grotto', blurb: 'Behind the great waterfall, a cave. Old stone lamps stand dark along its walls, and bronze mirrors gleam in the gloom. Something moves in the fog further in.', parTime: 170 };
const canopyCourse = buildCourse(canopyLevel);
const canopyView = buildVines(canopyCourse);
const canopySim = new CourseSim(canopyCourse);
const ascentCourse = buildCourse(ascentLevel), ascentView = buildAscent(ascentCourse), ascentSim = new CourseSim(ascentCourse);
const oakCourse = buildCourse(oakLevel), oakView = buildOak(oakCourse), oakSim = new CourseSim(oakCourse);
const hoodooCourse = buildCourse(hoodooLevel), hoodooView = buildHoodoos(hoodooCourse), hoodooSim = new CourseSim(hoodooCourse);
const dwellingsCourse = buildCourse(dwellingsLevel), dwellingsView = buildDwellings(dwellingsCourse), dwellingsSim = new CourseSim(dwellingsCourse);
// (the Mountains' climbs, drawn like the Hoodoo Hop but in granite and snow; the Frozen Falls, like the Misty Ascent but all ice)
const goatCourse = buildCourse(goatLevel), goatView = buildAscent(goatCourse, 'granite'), goatSim = new CourseSim(goatCourse);
const ridgeCourse = buildCourse(ridgeLevel), ridgeView = buildHoodoos(ridgeCourse, 'granite'), ridgeSim = new CourseSim(ridgeCourse);
const rockslideCourse = buildCourse(rockslideLevel), rockslideView = buildAscent(rockslideCourse, 'granite'), rockslideSim = new CourseSim(rockslideCourse);
const icefallCourse = buildCourse(icefallLevel), icefallView = buildAscent(icefallCourse, 'ice'), icefallSim = new CourseSim(icefallCourse);
// (the Volcano's: the Rising Lava, a climb like the Goat Path in black basalt; the Cinder Crossing, like the Hoodoo Hop over lava)
const lavaCourse = buildCourse(lavaLevel), lavaView = buildAscent(lavaCourse, 'basalt'), lavaSim = new CourseSim(lavaCourse);
const cinderCourse = buildCourse(cinderLevel), cinderView = buildHoodoos(cinderCourse, 'basalt'), cinderSim = new CourseSim(cinderCourse);
const lakeView = buildLake(), lakeSim = new LakeSim();
const lakeLevel = { id: 'lake', name: 'The Frozen Lake', blurb: 'A lake frozen hard, in five ponds one after another, rocks of ice standing up out of it. Step out on the ice and there is no stopping until something stops you. The great lantern is on the far bank.', parTime: 150 };
{
  // The Canopy Walk is drawn like the Vine Swing (treetops, decks, monkeys), plus its rope bridges.
  const bridges = bridgesView(canopyView.scene, canopyCourse), up = canopyView.update;
  canopyView.update = function (t, dt, s, b) { up.call(this, t, dt, s, b); bridges.update(t, s); };
}
{
  // (and the Cliff Dwellings' rope bridges, between the houses)
  const bridges = bridgesView(dwellingsView.scene, dwellingsCourse), up = dwellingsView.update;
  dwellingsView.update = function (t, dt, s, b) { up.call(this, t, dt, s, b); bridges.update(t, s); };
}
/** The games that are a path to follow: their course, how they look, and what moves on them. */
const PATHS = {
  wood: { level: woodLevel, course, view: wood, sim, cam: { up: 4.3, back: 7.8 }, start: 'Reach the great lantern!' },
  mill: { level: millLevel, course: millCourse, view: mill, sim: millSim, cam: { up: 3.6, back: 7.0 }, start: 'Pull the lever, then climb!' },
  vines: { level: vineLevel, course: vineCourse, view: vineView, sim: vineSim, cam: { up: 2.6, back: 13 }, start: 'Jump to grab a vine. Jump again to let go!' },
  canopy: { level: canopyLevel, course: canopyCourse, view: canopyView, sim: canopySim, cam: { up: 4.0, back: 7.6 }, start: 'Across the bridges, to the great lantern!' },
  ascent: { level: ascentLevel, course: ascentCourse, view: ascentView, sim: ascentSim, cam: { up: 3.6, back: 15 }, start: 'Up the cliff, to the top of the falls!' },
  oak: { level: oakLevel, course: oakCourse, view: oakView, sim: oakSim, cam: { up: 3.6, back: 15 }, start: 'Up the hollow oak, to the light!' },
  hoodoos: { level: hoodooLevel, course: hoodooCourse, view: hoodooView, sim: hoodooSim, cam: { up: 4.6, back: 8.4 }, start: 'Across the hoodoos!' },
  dwellings: { level: dwellingsLevel, course: dwellingsCourse, view: dwellingsView, sim: dwellingsSim, cam: { up: 4.4, back: 8.2 }, start: 'Up to the top of the cliff!' },
  goat: { level: goatLevel, course: goatCourse, view: goatView, sim: goatSim, cam: { up: 3.6, back: 15 }, start: 'Up the goat path!' },
  ridge: { level: ridgeLevel, course: ridgeCourse, view: ridgeView, sim: ridgeSim, cam: { up: 4.6, back: 8.4 }, start: 'Along the ridge!' },
  rockslide: { level: rockslideLevel, course: rockslideCourse, view: rockslideView, sim: rockslideSim, cam: { up: 2.6, back: 14 }, start: 'Down the pass, before the mountain lets go!' },
  icefall: { level: icefallLevel, course: icefallCourse, view: icefallView, sim: icefallSim, cam: { up: 3.6, back: 15 }, start: 'Up the frozen falls!' },
  lava: { level: lavaLevel, course: lavaCourse, view: lavaView, sim: lavaSim, cam: { up: 3.6, back: 15 }, start: 'Up, before the lava!' },
  cinders: { level: cinderLevel, course: cinderCourse, view: cinderView, sim: cinderSim, cam: { up: 4.6, back: 8.4 }, start: 'Across the lava!' },
};
let pc = PATHS.wood; // the path game being played (or last played)
// The Fen lies north of the Meadow, in the same world: one scene, one sky, one sun.
const fen = buildFen();
meadow.scene.add(fen.root);
Object.assign(fen, { scene: meadow.scene, sun: meadow.sun });
let fenLook = fen.setTime(true); // the Fen's air and light, blended in as Wren walks north
// And the jungle lies west, through the West Gate: the same again.
const jungle = buildJungle();
meadow.scene.add(jungle.root);
Object.assign(jungle, { scene: meadow.scene, sun: meadow.sun });
let jungleLook = jungle.setTime(true);
// And beyond the jungle, through its two gates: the Misty Falls, high in the south, and the Badlands, out to the north-west.
// And on from the Badlands, the Echoing Canyon; and on from the canyon, the Gloomwood.
const falls = buildFalls(), badlands = buildBadlands(), canyon = buildCanyon(), forest = buildForest();
// (and north of the canyon: the Mountains, the Snowfields, the Volcano)
const mountain = buildHighland(MOUNTAIN, { gateTo: 'snow', freedKey: 'bearFreed' }), snowfield = buildHighland(SNOW, { gateTo: 'volcano', freedKey: 'wolfFreed' }), volcano = buildHighland(VOLCANO, { freedKey: 'heartFreed' });
const HIGH = { mountain, snow: snowfield, volcano };
for (const l of [falls, badlands, canyon, forest, mountain, snowfield, volcano]) { meadow.scene.add(l.root); Object.assign(l, { scene: meadow.scene, sun: meadow.sun }); }
let fallsLook = falls.setTime(true), badLook = badlands.setTime(true), canyonLook = canyon.setTime(true), forestLook = forest.setTime(true);
const highLook = Object.fromEntries(Object.entries(HIGH).map(([k, v]) => [k, v.setTime(true)]));
// (Far into one, the other isn't drawn at all.)
const coinMeshes = new Set(meadow.coins.map((c) => c.mesh)); // (shown by whether she has picked them up, below)
const meadowBits = meadow.scene.children.filter((o) => !o.isLight && !coinMeshes.has(o) && o !== fen.root && o !== jungle.root && o !== falls.root && o !== badlands.root && o !== canyon.root && o !== forest.root && o !== mountain.root && o !== snowfield.root && o !== volcano.root && o.renderOrder !== -1 && !(o.isSprite && o.material.fog === false));
/** The Fen's own measurements (from its middle) to the world's, and back. */
const fenToWorld = (p) => ({ x: p.x + FEN_O.x, y: p.y, z: p.z + FEN_O.z });
const worldToFen = (p) => ({ x: p.x - FEN_O.x, y: p.y, z: p.z - FEN_O.z });
const bell = buildBellTower();
const bellSim = new BellSim();
const bellEel = new Eel();
const river = buildRiver();
const ferry = buildFerry(river);
const ferrySim = new FerrySim(river);
const ferryWorld = { solids: [], groundAt: () => RAFT.deck }; // (for Wren's shadow on the deck)
const wispView = buildWisp();
const wispSim = new WispSim();
const stormView = buildStorm(DUST, 'dust'), stormSim = new DUST.StormSim();
const stormLevel = { id: 'storm', name: 'The Dust Storm', blurb: 'A dust storm has come down on the flats east of the mesa. Somewhere across them, old beacons stand in the haze, one after another, and past the last of them the badlands’ far lantern. The wind comes in gusts.', parTime: DUST.PAR_TIME };
const fogView = buildStorm(FOGWIND, 'fog'), fogSim = new FOGWIND.StormSim();
const fogLevel = { id: 'fogwind', name: 'The Fog Wind', blurb: 'The last climb to the summit, across the crater’s high floor. Here the fog pours in over the north rim, and every so often it comes down the way in a great cold gust, thick as milk. Old fire bowls stand along the way, cold. The rock is cracked, and hot underneath.', parTime: FOGWIND.PAR_TIME };
/** The two storms (the same game, two places). */
const STORMS = {
  storm: { S: DUST, view: stormView, sim: stormSim, level: stormLevel, secret: 'Up on a tall stack of rock, out in the dust…' },
  fogwind: { S: FOGWIND, view: fogView, sim: fogSim, level: fogLevel, secret: 'Up on a tall stack of rock, high in the fog…' },
};
const eelView = buildEelBoss(), eelSim = new EelSim();
const apeView = buildApeBoss(), apeSim = new ApeSim();
// The zones' other bosses (bosses.js): each runs on bossWorld.js, drawn by bossView.js.
const BOSS = Object.fromEntries(Object.values(BOSSES).map((def) => { const sim = new BossSim(def); return [def.id, { def, sim, view: buildBossView(def, sim) }]; }));
const apeLevel = { id: 'ape', name: 'The Fog Ape', blurb: 'The fog that lay over the jungle has drawn back, and gathered round the dark great lantern on the temple. Down behind the temple, in the old courtyard, something huge is beating its chest. Three carved totems stand among the flagstones, their fire bowls cold.' };
const eelLevel = { id: 'eel', name: 'The Great Eel', blurb: 'The fog that lay over the swamp has drawn back, and gathered here, round the dark great lantern, over the black pool where the old eel lives. Something long moves under the water. Three old bells hang round the boardwalk, wrapped in fog.' };
const mazeView = buildMaze(), mazeSim = new MazeSim();
const mazeLevel = { id: 'maze', name: 'The Thorn Maze', blurb: 'Behind the stump, a wall of thorns far taller than Wren, with a gap in it. Inside, passages of thorn wind away in every direction. Somewhere in the middle, a lantern waits, dark. Things move in there that are not quite fog.', parTime: MAZE_PAR };
const echoView = buildEcho(), echoSim = new EchoSim();
const echoLevel = { id: 'echo', name: 'The Echo Stones', blurb: 'A crack in the canyon wall, just wide enough to walk into. Inside, a slot of red rock winds away into the cliff, and somewhere along it stones are ringing, softly, by themselves.', parTime: ECHO_PAR };
const guide = new Guide();
const wispLevel = { id: 'wisp', name: 'The Wisp Chase', blurb: 'A will-o\'-wisp darts away across the marsh. Catch up with it, island after island, and it will lead you to the lantern. Mind the deep water!', parTime: WISP_PAR };
const bellLevel = { id: 'bell', name: 'The Sunken Bell Tower', blurb: 'The tower is flooded to the doorway. Ring its bells to bring the water up, float up with it, and climb to the lantern in the belfry.', parTime: BELL_PAR };
const flicker = new Follower(); // once freed from the mill, she follows Wren everywhere
if (save.flickerBright) flicker.mesh.scale.setScalar(FLICKER_SIZE * 1.6); // (she's been into the First Flame)
const dash = buildDash(caveLevel);
const cave = buildCave(dash);
const dashSim = new DashSim(dash);
const flumeDash = buildDash(flumeLevel), flume = buildFlume(flumeDash), flumeSim = new DashSim(flumeDash);
const mineSim = new MineSim(mineLevel), mine = buildMineSide(mineSim.L); // (seen from the side: its own rules, not a three-lane run)
const rapidsDash = buildDash(rapidsLevel), rapids = buildRapids(rapidsDash), rapidsSim = new DashSim(rapidsDash);
const chaseDash = buildDash(chaseLevel), fogRun = buildFogRun(chaseDash), chaseSim = new DashSim(chaseDash);
const slopeView = buildSlope(), slopeSim = new SlopeSim();
const sledLevel = { id: 'sled', name: 'The Sled Run', blurb: 'Hazel’s old wooden sled, waiting at the top of the longest slope in the Snowfields. The whole mountainside is open below: firs, rocks, kickers of packed snow, cracks in the ice. Steer where you like, all the way down to the lantern at the bottom.', parTime: SLED_PAR };
/** The three-lane runs: the cave, with a boulder behind; the Log Flume and the rapids, with nothing behind. */
const RUNS = {
  cave: { dash, sim: dashSim, view: cave, level: caveLevel, chaser: 'Boulder', go: '<b>Run!</b>', caught: () => sfx.rumble(), secret: 'High in the chimney, above the tunnel…' },
  flume: { dash: flumeDash, sim: flumeSim, view: flume, level: flumeLevel, chaser: '', go: '<b>Hold on!</b>', caught: () => {}, secret: 'Up on the old timbers, high over the river…' },
  rapids: { dash: rapidsDash, sim: rapidsSim, view: rapids, level: rapidsLevel, chaser: '', go: '<b>Hold on!</b>', caught: () => {}, secret: 'Up on the old timbers, high over the river…' },
  chase: { dash: chaseDash, sim: chaseSim, view: fogRun, level: chaseLevel, chaser: 'Fog', go: '<b>Run!</b>', caught: () => sfx.gust(), secret: 'Up on a bough, high over the path…' },
};
let rn = RUNS.cave; // the run being played (or last played)
const wren = new Wren();
const body = new Body();

const touchStart = matchMedia('(pointer: coarse)').matches;
graphics.scenes = [lavaView.scene, cinderView.scene, fogView.scene, goatView.scene, ridgeView.scene, icefallView.scene, rockslideView.scene, slopeView.scene, lakeView.scene, ...Object.values(BOSS).map((b) => b.view.scene), eelView.scene, apeView.scene, meadow.scene, wood.scene, cave.scene, mill.scene, vineView.scene, canopyView.scene, templeView.scene, bell.scene, ferry.scene, rapids.scene, fogRun.scene, wispView.scene, flume.scene, ascentView.scene, oakView.scene, dwellingsView.scene, grottoView.scene, mine.scene, hoodooView.scene, stormView.scene, echoView.scene, mazeView.scene];
graphics.set(save.graphics ?? (touchStart ? 'low' : 'high'));
setMusic(save.music);
/** Day or night, everywhere. Wren's lantern only lights things up at night. */
function setTime(time) {
  const day = time !== 'night', exposure = meadow.setTime(day);
  wood.setTime(day);
  mill.setTime(day);
  vineView.setTime(day);
  canopyView.setTime(day);
  ascentView.setTime(day);
  oakView.setTime(day);
  hoodooView.setTime(day);
  dwellingsView.setTime(day);
  for (const v of [goatView, ridgeView, icefallView, rockslideView, slopeView, lakeView]) v.setTime(day);
  templeView.setTime(day);
  fenLook = fen.setTime(day);
  jungleLook = jungle.setTime(day);
  fallsLook = falls.setTime(day);
  badLook = badlands.setTime(day);
  canyonLook = canyon.setTime(day);
  forestLook = forest.setTime(day);
  for (const [k, v] of Object.entries(HIGH)) highLook[k] = v.setTime(day);
  bell.setTime(day);
  ferry.setTime(day);
  wispView.setTime(day);
  stormView.setTime(day);
  fogView.setTime(day);
  lavaView.setTime(day);
  cinderView.setTime(day);
  eelView.setTime(day);
  apeView.setTime(day);
  for (const b of Object.values(BOSS)) b.view.setTime(day);
  echoView.setTime(day);
  mazeView.setTime(day);
  cave.setTime(day);
  flume.setTime(day);
  mine.setTime(day);
  rapids.setTime(day);
  fogRun.setTime(day);
  renderer.toneMappingExposure = exposure;
  wren.lightPower = day ? 0 : 3;
}
setTime(save.time);
setEffects(save.effects);
addEventListener('resize', () => { graphics.auto.reset(); graphics.resize(); });

// --- State -----------------------------------------------------------------
// state: 'title' | 'intro' | 'meadow' | 'run' | 'panel'
// place: where Wren is: 'meadow', 'wood' or 'cave'. game: the game being played (or last played).
let state = 'title', paused = false, place = 'meadow', game = 'wood', time = 0;
const cam = { yaw: START.heading - Math.PI, pitch: 0.32, target: new THREE.Vector3(), look: new THREE.Vector3() };
const run = { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: 0, hurt: 0, got: new Set(), over: false, at: 0, yaw: 0 };
let nearGame = null, gateHintAt = -99, signAt = -99, rippleAt = -99;

const PLACES = { meadow, canyon, forest, mountain, snow: snowfield, volcano, goat: goatView, ridge: ridgeView, icefall: icefallView, rockslide: rockslideView, sled: slopeView, lake: lakeView, wood, cave, flume, mine, rapids, chase: fogRun, mill, vines: vineView, canopy: canopyView, ascent: ascentView, oak: oakView, hoodoos: hoodooView, dwellings: dwellingsView, grotto: grottoView, temple: templeView, fen, jungle, falls, badlands, bell, ferry, wisp: wispView, storm: stormView, fogwind: fogView, lava: lavaView, cinders: cinderView, echo: echoView, maze: mazeView, eel: eelView, ape: apeView, ...Object.fromEntries(Object.values(BOSS).map((b) => [b.def.id, b.view])) };
const HUBS = { meadow, fen, jungle, falls, badlands, canyon, forest, mountain, snow: snowfield, volcano }; // the places Wren walks about freely, between games
const scene = () => PLACES[place].scene;
const world = () => (place === 'lake' ? LAKE_WORLD : place === 'bell' ? bellSim.world : place === 'temple' ? templeSim.world : place === 'grotto' ? grottoSim.world : place === 'wisp' ? wispSim.world : STORMS[place] ? STORMS[place].sim.world : place === 'eel' ? eelSim.world : place === 'ape' ? apeSim.world : place === 'echo' ? echoSim.world : place === 'maze' ? mazeSim.world : place === 'ferry' ? ferryWorld : HUBS[place]?.world ?? pc.course);

/** What each game needs: its level, how many coins it has, and how to start it. */
const PLAY = {
  wood: { go: 'Enter the wood', level: woodLevel, coins: () => course.coins.length, start: () => startRun('wood'), finish: ['Reach the great lantern', 'Light it to finish'], none: 'Three embers wait in the wood.' },
  mill: { go: 'Enter the mill', level: millLevel, coins: () => millCourse.coins.length, start: () => startRun('mill'), finish: ['Climb to the lantern at the top', 'Light it to finish'], none: 'Three embers wait in the mill.' },
  mine: { go: 'Climb into the cart', level: mineLevel, coins: () => mineSim.L.coins.length, start: () => startMine(), finish: ['Ride the rails to the end of the line', 'And light the lantern there'], none: 'Three embers wait down the line.' },
  rapids: { go: 'Climb onto the raft', level: rapidsLevel, coins: () => rapidsDash.coins.length, start: () => startDash('rapids'), finish: ['Ride the river to the landing', 'And light the lantern there'], none: 'Three embers wait down the river.' },
  chase: { go: 'Start running', level: chaseLevel, coins: () => chaseDash.coins.length, start: () => startDash('chase'), finish: ['Run the path to the lantern at its end', 'And light it'], none: 'Three embers wait down the old path.' },
  flume: { go: 'Climb onto the log', level: flumeLevel, coins: () => flumeDash.coins.length, start: () => startDash('flume'), finish: ['Ride the river to the landing', 'And light the lantern there'], none: 'Three embers wait downstream.' },
  cave: { go: 'Enter the cave', level: caveLevel, coins: () => dash.coins.length, start: () => startDash('cave'), finish: ['Reach the light at the end', 'And light the lantern there'], none: 'Three embers wait in the cave.' },
  ferry: { go: 'Push off', level: FERRY, coins: () => river.coins.length, start: () => startFerry(), finish: ['Reach the landing', 'And light the lantern there'], none: 'Three embers wait down the channel.' },
  eel: { go: 'Step onto the boardwalk', level: eelLevel, coins: () => 0, start: () => startEel(), boss: true },
  ape: { go: 'Climb down into the courtyard', level: apeLevel, coins: () => 0, start: () => startApe(), boss: true },
  ...Object.fromEntries(Object.values(BOSSES).map((d) => [d.id, { go: d.go, level: { id: d.id, name: d.name, blurb: d.blurb }, coins: () => 0, start: () => startBoss(d.id), boss: true }])),
  fogwind: { go: 'Into the fog', level: fogLevel, coins: () => FOGWIND.COINS.length, start: () => startStorm('fogwind'), finish: ['Light the fire bowls, one after another', 'And the lantern past them'], none: 'Three embers wait out in the fog.' },
  lava: { go: 'Start climbing', level: lavaLevel, coins: () => lavaCourse.coins.length, start: () => startRun('lava'), finish: ['Climb to the lantern on the rim', 'And light it'], none: 'Three embers wait up the volcano.' },
  cinders: { go: 'Start crossing', level: cinderLevel, coins: () => cinderCourse.coins.length, start: () => startRun('cinders'), finish: ['Cross the lava to the lantern on the far side', 'And light it'], none: 'Three embers wait across the lava.' },
  storm: { go: 'Into the storm', level: stormLevel, coins: () => DUST.COINS.length, start: () => startStorm(), finish: ['Light the beacons, one after another', 'And the lantern past them'], none: 'Three embers wait out in the dust.' },
  echo: { go: 'Into the cliff', level: echoLevel, coins: () => ECHO_COINS.length, start: () => startEcho(), finish: ['Find the way through the chambers', 'And light the lantern past them'], none: 'Three embers wait in the cliff.' },
  maze: { go: 'Into the maze', level: mazeLevel, coins: () => MAZE_COINS.length, start: () => startMaze(), finish: ['Find the three old lamp stones, and light them', 'Then the lantern in the middle'], none: 'Three embers wait in the thorns.' },
  wisp: { go: 'Follow the wisp', level: wispLevel, coins: () => WISP_COINS.length, start: () => startWisp(), finish: ['Follow the wisp to the lantern', 'And light it'], none: 'Three embers wait out on the marsh.' },
  temple: { go: 'Enter the temple', level: templeLevel, coins: () => temple.coins.length, start: () => startTemple(), finish: ['Open the way to the top of the temple', 'And light the great lantern'], none: 'Three embers wait in the temple.' },
  canopy: { go: 'Climb up to the bridges', level: canopyLevel, coins: () => canopyCourse.coins.length, start: () => startRun('canopy'), finish: ['Cross the bridges to the great lantern', 'And light it'], none: 'Three embers wait out on the bridges.' },
  grotto: { go: 'Step behind the falls', level: grottoLevel, coins: () => grotto.coins.length, start: () => startGrotto(), finish: ['Find the way to the lantern deep in the grotto', 'And light it'], none: 'Three embers wait behind the falls.' },
  hoodoos: { go: 'Start hopping', level: hoodooLevel, coins: () => hoodooCourse.coins.length, start: () => startRun('hoodoos'), finish: ['Hop to the lantern on the tallest hoodoo', 'And light it'], none: 'Three embers wait across the hoodoos.' },
  goat: { go: 'Start climbing', level: goatLevel, coins: () => goatCourse.coins.length, start: () => startRun('goat'), finish: ['Climb to the shepherds’ lantern', 'And light it'], none: 'Three embers wait up the mountainside.' },
  ridge: { go: 'Out onto the ridge', level: ridgeLevel, coins: () => ridgeCourse.coins.length, start: () => startRun('ridge'), finish: ['Cross the ridge to the lantern on the far peak', 'And light it'], none: 'Three embers wait along the ridge.' },
  icefall: { go: 'Start the climb', level: icefallLevel, coins: () => icefallCourse.coins.length, start: () => startRun('icefall'), finish: ['Climb to the lantern at the top of the frozen falls', 'And light it'], none: 'Three embers wait up the ice.' },
  rockslide: { go: 'Start running', level: rockslideLevel, coins: () => rockslideCourse.coins.length, start: () => startRun('rockslide'), finish: ['Run the pass to the lantern at the bottom', 'And light it'], none: 'Three embers wait down the pass.' },
  sled: { go: 'Climb onto the sled', level: sledLevel, coins: () => SLED_COINS.length, start: () => startSled(), finish: ['Ride the slope to the lantern at the bottom', 'And light it'], none: 'Three embers wait down the slope.' },
  lake: { go: 'Out onto the ice', level: lakeLevel, coins: () => LAKE_COINS.length, start: () => startLake(), finish: ['Slide across the ponds to the great lantern', 'And light it'], none: 'Three embers wait out on the ice.' },
  dwellings: { go: 'Start climbing', level: dwellingsLevel, coins: () => dwellingsCourse.coins.length, start: () => startRun('dwellings'), finish: ['Climb to the lantern on top of the cliff', 'And light it'], none: 'Three embers wait up in the dwellings.' },
  ascent: { go: 'Start the climb', level: ascentLevel, coins: () => ascentCourse.coins.length, start: () => startRun('ascent'), finish: ['Climb to the lantern at the top of the falls', 'And light it'], none: 'Three embers wait up the cliff.' },
  oak: { go: 'Climb inside', level: oakLevel, coins: () => oakCourse.coins.length, start: () => startRun('oak'), finish: ['Climb to the lantern at the top of the oak', 'And light it'], none: 'Three embers wait up inside the oak.' },
  vines: { go: 'Climb to the canopy', level: vineLevel, coins: () => vineCourse.coins.length, start: () => startRun('vines'), finish: ['Swing to the great lantern', 'And light it'], none: 'Three embers wait up in the canopy.' },
  bell: { go: 'Enter the tower', level: bellLevel, coins: () => BELL_COINS.length, start: () => startBell(), finish: ['Climb to the belfry', 'And light the lantern there'], none: 'Three embers wait in the tower.' },
};

/** Lanterns, ember signs and fog in the Meadow, and clearer air in games already won. */
function showProgress() {
  meadow.setProgress(save);
  wood.setCleared(!!save.embers.wood?.finish);
  cave.setCleared(!!save.embers.cave?.finish);
  flume.setCleared(!!save.embers.flume?.finish);
  mine.setCleared(!!save.embers.mine?.finish);
  rapids.setCleared(!!save.embers.rapids?.finish);
  fogRun.setCleared(!!save.embers.chase?.finish);
  mill.setCleared(!!save.embers.mill?.finish);
  vineView.setCleared(!!save.embers.vines?.finish);
  canopyView.setCleared(!!save.embers.canopy?.finish);
  ascentView.setCleared(!!save.embers.ascent?.finish);
  oakView.setCleared(!!save.embers.oak?.finish);
  hoodooView.setCleared(!!save.embers.hoodoos?.finish);
  dwellingsView.setCleared(!!save.embers.dwellings?.finish);
  for (const [id, v] of Object.entries({ goat: goatView, ridge: ridgeView, icefall: icefallView, rockslide: rockslideView, sled: slopeView, lake: lakeView, lava: lavaView, cinders: cinderView })) v.setCleared(!!save.embers[id]?.finish);
  grottoView.setCleared(!!save.embers.grotto?.finish);
  templeView.setCleared(!!save.embers.temple?.finish);
  bell.setCleared(!!save.embers.bell?.finish);
  ferry.setCleared(!!save.embers.ferry?.finish);
  wispView.setCleared(!!save.embers.wisp?.finish);
  stormView.setCleared(!!save.embers.storm?.finish);
  fogView.setCleared(!!save.embers.fogwind?.finish);
  echoView.setCleared(!!save.embers.echo?.finish);
  mazeView.setCleared(!!save.embers.maze?.finish);
  fen.setProgress(save);
  jungle.setProgress(save);
  falls.setProgress(save);
  badlands.setProgress(save);
  canyon.setProgress(save);
  forest.setProgress(save);
  for (const v of Object.values(HIGH)) v.setProgress(save);
}

function goTo(where) {
  place = where;
  wren.addTo(scene());
  if (save.flicker) flicker.addTo(scene());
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

// Coins already picked up stay picked up. (Each counted once: an old bug could count one many times.)
for (const k of ['meadowCoins', 'fenCoins', 'jungleCoins', 'fallsCoins', 'badCoins', 'canyonCoins', 'forestCoins', 'mountainCoins', 'snowCoins', 'volcanoCoins']) if (save[k]) save[k] = [...new Set(save[k])];
for (const c of meadow.coins) if (save.meadowCoins.includes(c.id)) c.mesh.visible = false;
for (const c of fen.coins) if (save.fenCoins.includes(c.id)) c.mesh.visible = false;
for (const c of jungle.coins) if (save.jungleCoins.includes(c.id)) c.mesh.visible = false;
for (const c of falls.coins) if (save.fallsCoins.includes(c.id)) c.mesh.visible = false;
for (const c of badlands.coins) if (save.badCoins.includes(c.id)) c.mesh.visible = false;
for (const c of canyon.coins) if (save.canyonCoins.includes(c.id)) c.mesh.visible = false;
for (const c of forest.coins) if (save.forestCoins.includes(c.id)) c.mesh.visible = false;
if (save.canyonOpen) badlands.gates.canyon.unlock(true);
if (save.forestOpen) canyon.gates.forest.unlock(true);
for (const [k, v] of Object.entries(HIGH)) for (const c of v.coins) if (save[`${k}Coins`].includes(c.id)) c.mesh.visible = false;
forest.glove.visible = !save.glove;
if (save.fallsOpen) jungle.gates.falls.unlock(true);
if (save.badOpen) jungle.gates.badlands.unlock(true);
badlands.climb.show(!save.badHeart);
for (const i of save.fenLit) fen.lightPost(i);
if (save.gateOpen) meadow.gate.unlock(true);
if (save.westOpen) meadow.west.unlock(true);
// Hazel's Boots: her boathouse opens once the swamp's three games are done; inside, a second jump in mid-air.
const swampDone = () => FEN_GAMES.every((g) => save.embers[g.id]?.finish);
let boathouseOpen = swampDone();
if (boathouseOpen) { fen.openBoathouse(true, !save.boots); fen.lightAll(!!save.eelFreed); }
MOVE.airJumps = save.boots ? 1 : 0;
MOVE.glide = save.glide ? 1 : 0;
let bootsFx = null; // the Boots flying onto her feet, just after she picks them up
wren.setBoots(save.boots);
if (save.embers.wood?.secret) wood.hideSecret();
if (save.embers.cave?.secret) cave.hideSecret();
if (save.embers.flume?.secret) flume.hideSecret();
if (save.embers.mine?.secret) mine.hideSecret();
if (save.embers.rapids?.secret) rapids.hideSecret();
if (save.embers.chase?.secret) fogRun.hideSecret();
if (save.embers.mill?.secret) mill.hideSecret();
if (save.embers.bell?.secret) bell.hideSecret();
if (save.embers.ferry?.secret) ferry.hideSecret();
if (save.embers.wisp?.secret) wispView.hideSecret();
if (save.embers.storm?.secret) stormView.hideSecret();
if (save.embers.fogwind?.secret) fogView.hideSecret();
if (save.embers.echo?.secret) echoView.hideSecret();
if (save.embers.maze?.secret) mazeView.hideSecret();
if (save.embers.temple?.secret) templeView.hideSecret();
if (save.embers.ascent?.secret) ascentView.hideSecret();
if (save.embers.oak?.secret) oakView.hideSecret();
if (save.embers.hoodoos?.secret) hoodooView.hideSecret();
if (save.embers.dwellings?.secret) dwellingsView.hideSecret();
if (save.embers.grotto?.secret) grottoView.hideSecret();
for (const [id, v] of Object.entries({ goat: goatView, ridge: ridgeView, icefall: icefallView, rockslide: rockslideView, sled: slopeView, lake: lakeView, lava: lavaView, cinders: cinderView })) if (save.embers[id]?.secret) v.hideSecret();
showProgress();

goTo('meadow');
placeInMeadow(START.x, START.z, START.heading);

// --- Input -----------------------------------------------------------------
const input = new Input($('game'), {
  active: () => (state === 'meadow' || state === 'run') && !paused,
  steers: () => (state === 'meadow' || (state === 'run' && (place === 'bell' || place === 'wisp' || !!STORMS[place] || place === 'eel' || place === 'ape' || place === 'echo' || place === 'maze' || place === 'temple' || place === 'grotto' || place === 'mine' || place === 'lake' || place === 'sled'))) && !paused,
  lanes: () => !!RUNS[place] && state === 'run',
  onLane: (dir) => { if (!paused && run.intro <= 0) rn.sim.move(dir); },
  onJump: () => (place === 'sled' && state === 'run' ? (sledJump = true) : RUNS[place] ? rn.sim.pressJump() : place === 'mine' ? mineSim.pressJump() : place === 'ferry' ? ferrySim.pressJump() && sfx.jump() : jumpOrLetGo()),
  onJumpEnd: () => (RUNS[place] ? rn.sim.releaseJump() : place === 'mine' ? mineSim.releaseJump() : place === 'ferry' ? ferrySim.releaseJump() : body.releaseJump()),
  onKey,
  onTouchMode: (on) => document.body.classList.toggle('touch', on),
});

function onKey(code) {
  // Lanes in the cave and on the river: one step per key press, acted on straight away.
  if (RUNS[place] && state === 'run' && !paused && run.intro <= 0) {
    if (code === 'ArrowLeft' || code === 'KeyA') rn.sim.move(-1);
    if (code === 'ArrowRight' || code === 'KeyD') rn.sim.move(1);
  }
  if (state === 'intro' && (code === 'Space' || code === 'Enter')) return nextShot();
  if ((code === 'Escape' || code === 'KeyP') && (state === 'meadow' || state === 'run')) {
    if (paused) resume(); else pause();
  }
}

/** Jump: or, swinging on a vine, let go of it. */
function jumpOrLetGo() {
  const sim = PATHS[place]?.sim;
  if (state === 'run' && sim?.hold) {
    sim.letGo(body);
    body.held = true;
    sfx.swish();
  } else if (!(state === 'run' && place === 'temple' && !temple.canJumpAt(body.pos.x, body.pos.z)) && !(state === 'run' && place === 'lake' && lakeSim.on)) body.pressJump(); // (no jumping while sliding on the ice)
}

// --- HUD -------------------------------------------------------------------
const heart = '<svg><use href="#heart"/></svg>';
const flame = '<svg><use href="#flame"/></svg>';
function hud() {
  $('embers').textContent = emberCount(save);
  const inRun = !HUBS[place];
  $('hearts').hidden = $('timer').hidden = !inRun;
  $('coin-chip').hidden = !!PLAY[place]?.boss;
  if (PLAY[place]?.boss) $('timer').hidden = true;
  $('rumble').hidden = !RUNS[place] || !RUNS[place].sim.cfg.chase;
  if (RUNS[place]) { $('rumble').querySelector('span').textContent = rn.chaser; $('rumble').title = `The ${rn.chaser.toLowerCase()}`; }
  if (inRun) {
    $('coins').textContent = `${run.coins} / ${PLAY[game].coins()}`;
    $('hearts').innerHTML = Array.from({ length: maxHearts(save) }, (_, i) => heart.replace('<svg', `<svg class="${i < run.hearts ? '' : 'lost'}"`)).join('');
  } else if (place === 'fen') {
    $('coins').textContent = `${save.fenCoins.length} / ${fen.coins.length}`;
  } else if (place === 'jungle') {
    $('coins').textContent = `${save.jungleCoins.length} / ${jungle.coins.length}`;
  } else if (LANDS[place]) {
    $('coins').textContent = `${save[LANDS[place].coinsKey].length} / ${LANDS[place].view.coins.length}`;
  } else {
    $('coins').textContent = `${save.meadowCoins.length} / ${meadow.coins.length}`;
  }
}


let toastTimer = 0;
function toast(html, seconds = 2.6, big = false) {
  const t = $('toast');
  t.innerHTML = html;
  t.classList.toggle('big', big && t.textContent.length < 90); // (big is for a short shout: anything longer stays readable)
  t.hidden = false;
  t.style.animation = 'none';
  void t.offsetWidth;
  t.style.animation = '';
  toastTimer = seconds;
}

function fade(fn) {
  $('fade').classList.add('on');
  setTimeout(() => {
    // (if starting something goes wrong, never leave the screen black: say what happened)
    try { fn(); } catch (e) { oops(e); if (HUBS[place]) state = 'meadow'; } // (and she can walk on)
    setTimeout(() => $('fade').classList.remove('on'), 60);
  }, 650);
}
/** Something went wrong: show it, small, so it can be reported, rather than a black screen. */
function oops(e) {
  console.error(e);
  const msg = String(e?.message ?? e).slice(0, 160).replace(/</g, '&lt;');
  $('hud').hidden = false;
  toast(`<b>Oops, something went wrong</b>${msg}`, 12);
}
addEventListener('error', (e) => oops(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => oops(e.reason));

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
  for (const id of ['hud', 'intro', 'card', 'results', 'pause', 'note']) $(id).hidden = true;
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
// --- The Lantern Fen ----------------------------------------------------------------
// The Fen is part of the same world as the Meadow, north of it, along the causeway from the gate.
// Walking over the Fen's broken south wall (SEAM) she is in the Fen; back over it, the Meadow.

/** On the raised paths beyond the gate, the camera stays between their walls (and out of the pillars). */
function laneCamera() {
  const c = camera.position;
  if (c.z > GATE.z + 1 || c.z < SEAM - 6 || body.pos.z > LANE.z0 || body.pos.z < SEAM - 4) return;
  if (keepOnDyke(c, { x: 0, z: 0 }, LANE.half - 0.1)) camera.lookAt(cam.target);
}

/** Over the Fen's wall, from the causeway. */
function arriveInFen() {
  place = 'fen';
  setMood('fen');
  Object.assign(fenSafe, body.pos);
  nearFen = null;
  const first = !save.seenFen;
  save.seenFen = true;
  persist();
  hud();
  toast(first ? '<b>The Lantern Swamp</b>A drowned land of reeds and black water. Somewhere out there, Hazel walked this way.' : '<b>The Lantern Swamp</b>', first ? 5 : 2.5);
}

/** Back over the Fen's wall, onto the causeway to the Meadow. */
function leaveFen() {
  place = 'meadow';
  setMood('meadow');
  hud();
  toast('<b>The Meadow</b>', 2.5);
}

/** Straight to the Fen, just inside its gate (after a Fen game, or from the console). */
function enterFen() {
  if (place !== 'fen') goTo('fen');
  const a = fenToWorld(FEN_ARRIVE);
  body.place(a.x, fenGround(FEN_ARRIVE.x, FEN_ARRIVE.z) + 0.05, a.z);
  wren.heading = FEN_ARRIVE.heading;
  cam.yaw = FEN_ARRIVE.heading - Math.PI;
  cam.pitch = 0.3;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
  wren.tailReady = false;
  Object.assign(fenSafe, body.pos);
  save.seenFen = true;
  persist();
}

const fenSafe = { x: 0, y: 0, z: 0 }; // the last dry place she stood, in case she steps into deep water
let nearFen = null, fenHintAt = -99;

function playFen(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.1, Math.max(-0.15, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  const wish = { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y };
  const water = fen.water;
  if (body.pos.y < water - 0.1) { wish.x *= 0.6; wish.z *= 0.6; } // wading is slower
  stepBody(dt, wish, fen.world);
  // The Fen's edge is measured from its middle.
  const lp = worldToFen(body.pos);
  if (keepInFen(lp, body.vel)) { body.pos.x = lp.x + FEN_O.x; body.pos.z = lp.z + FEN_O.z; }

  // Deep water: a splash, and she is back on the last dry spot. (No hearts lost out here.)
  if (body.grounded && body.pos.y > water - 0.2 && body.on?.look !== 'tide') Object.assign(fenSafe, body.pos);
  if (body.pos.y < water - DEEP) {
    sfx.fall();
    flash();
    body.place(fenSafe.x, fenSafe.y + 0.05, fenSafe.z);
    cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
    if (time - fenHintAt > 8) { fenHintAt = time; toast('Too deep! Wren scrambles back out of the water.', 2.5); }
    return;
  }

  // (Coins, posts and places are measured from the Fen's middle too.)
  const nearHere = (c, r) => { const dx = lp.x - c.x, dz = lp.z - c.z, dy = body.pos.y + 0.7 - c.y; return dx * dx + dz * dz + dy * dy * 0.5 < r * r; };
  for (const c of fen.coins) {
    if (c.mesh.visible && nearHere(c, 0.95)) {
      c.mesh.visible = false;
      if (!save.fenCoins.includes(c.id)) save.fenCoins.push(c.id);
      persist();
      sfx.coin();
      hud();
    }
  }

  // Dark lantern posts: Flicker darts over and lights them from a little way off. Without her, Wren must go right up close.
  const reach = save.flicker ? 7 : 2.4;
  fen.posts.forEach((p, i) => {
    if (fen.isLit(i) || Math.hypot(lp.x - p.x, lp.z - p.z) > reach) return;
    fen.lightPost(i);
    save.fenLit.push(i);
    persist();
    if (save.flicker) { flicker.visit(fenToWorld(p), 1.1); sfx.flicker(); } else sfx.checkpoint();
    if (save.fenLit.length === 1) toast(save.flicker ? '<b>Flicker</b>“Leave these to me!”' : 'The lantern post flares into light.', 4);
    hud();
  });

  // Once the swamp's three games are done, the boathouse opens; inside, on a crate, are Hazel's Boots.
  if (!boathouseOpen && swampDone()) {
    boathouseOpen = true;
    fen.openBoathouse(false, !save.boots);
    fen.lightAll(!!save.eelFreed);
    sfx.gate();
    toast('<b>The swamp is lit!</b>Every lantern post in the swamp blazes into light. Somewhere out in the reeds, chains clatter to the ground. But round the great lantern, the fog is gathering.', 6, true);
    hud();
  }
  if (boathouseOpen && !save.boots && Math.hypot(lp.x - FEN_PLACES.boathouse.door.x, lp.z - FEN_PLACES.boathouse.door.z) < 2.6) {
    save.boots = true;
    persist();
    nearFen = 'boathouse'; // (so the empty-boathouse line doesn't cover this one)
    MOVE.airJumps = 1;
    sfx.swish();
    // (they fly up off the crate, then down onto her feet)
    bootsFx = flyBoots(meadow.scene, fen.takeBoots(), {
      onTop: () => sfx.ember(),
      onLand: () => {
        wren.setBoots(true);
        sfx.checkpoint();
        if (save.flicker) flicker.visit(body.pos, 1.0);
        toast(`<b>Double Jump Boots!</b>${input.touch ? 'Tap' : 'Press'} Jump again in the air to jump twice.`, 4, true);
      },
    });
    hud();
  }

  // The ferryman's hut, the boathouse, the fallen causeway, and the games.
  const at = (p, r) => Math.hypot(lp.x - p.x, lp.z - p.z) < r;
  let here = null;
  if (at(FEN_PLACES.hut.door, 2.4)) here = 'hut';
  else if (at(FEN_PLACES.boathouse.door, 2.6)) here = 'boathouse';
  else if (lp.z < -41) here = 'causeway';
  for (const g of FEN_GAMES) if (at(g, 2.2)) here = g.id;
  if (boathouseOpen && !save.eelFreed && at(FEN_ISLANDS.village, 3.2)) here = 'eel'; // (the fog gathered at the great lantern)
  if (here !== nearFen) {
    nearFen = here;
    if (here === 'hut') return showNote();
    if (here === 'boathouse' && !boathouseOpen) toast('<b>Hazel’s boathouse</b>Chained shut, with a heavy padlock.', 4);
    if (here === 'boathouse' && boathouseOpen && save.boots) toast('<b>Hazel’s boathouse</b>Just her old boat inside now, and the smell of lamp oil.', 3);
    if (here === 'causeway') toast('The old causeway north has fallen into the swamp. It’s far too far to jump… for now.', 4);
    if (here === 'eel') return openCard('eel');
    const g = FEN_GAMES.find((x) => x.id === here);
    if (g) { if (g.ready) openCard(g.id); else toast(`<b>${g.name}</b>Coming soon. The way in is boarded up… for now.`, 3.5); }
  }

  // Back over the Fen's wall, onto the causeway to the Meadow.
  if (body.pos.z > SEAM) return leaveFen();

  // Camera: orbits behind Wren, never below the ground or the water.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const d = 6.2, cp = Math.cos(cam.pitch);
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * d, cam.target.y + Math.sin(cam.pitch) * d, cam.target.z + Math.cos(cam.yaw) * cp * d);
  camera.position.y = Math.max(camera.position.y, Math.max(groundHeight(camera.position.x, camera.position.z), water) + 0.5);
  laneCamera();
  camera.lookAt(cam.target);
}

// --- The Tangled Jungle ------------------------------------------------------------------
// West of the Meadow, through the West Gate: the same world again. Walking west past the end of the
// Meadow's raised path (JUNGLE_SEAM_X) she is in the jungle; back east past it, the Meadow.

function arriveInJungle() {
  place = 'jungle';
  setMood('jungle');
  nearJungle = null;
  const first = !save.seenJungle;
  save.seenJungle = true;
  persist();
  hud();
  toast(first ? '<b>The Tangled Jungle</b>Hot, green shade, and the smell of rain on leaves. The trees here are older than the fog.' : '<b>The Tangled Jungle</b>', first ? 5 : 2.5);
}

function leaveJungle() {
  place = 'meadow';
  setMood('meadow');
  hud();
  toast('<b>The Meadow</b>', 2.5);
}

/** Straight into the jungle, just inside the clearing (after a jungle game, or from the console). */
function enterJungle() {
  if (place !== 'jungle') goTo('jungle');
  const a = { x: JUNGLE_ARRIVE.x + JUNGLE_O.x, z: JUNGLE_ARRIVE.z + JUNGLE_O.z };
  body.place(a.x, groundHeight(a.x, a.z) + 0.05, a.z);
  wren.heading = JUNGLE_ARRIVE.heading;
  cam.yaw = JUNGLE_ARRIVE.heading - Math.PI;
  cam.pitch = 0.3;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
  wren.tailReady = false;
  save.seenJungle = true;
  persist();
  hud();
}

let nearJungle = null;
const jungleStone = jungle.world.solids.filter((s) => s.kind === 'box' && !s.o && s.look); // the temple's tiers and steps
function playJungle(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.1, Math.max(-0.15, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  stepBody(dt, { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y }, jungle.world);
  // Back east along the path, past the end of the Meadow's: the Meadow.
  if (body.pos.x > JUNGLE_SEAM_X) return leaveJungle();
  // Out along a path past an open gate: the Misty Falls, or the Badlands.
  if (fromJungleMiddle(body.pos.x, body.pos.z) > LAND_OUT) for (const id of Object.keys(LANDS)) if (EXITS[id] && onPath(EXITS[id], body.pos.x, body.pos.z, 0.5)) return arriveInLand(id);
  keepInJungle(body.pos, body.vel, openExits());
  jungleGates();

  const lp = { x: body.pos.x - JUNGLE_O.x, z: body.pos.z - JUNGLE_O.z };
  for (const c of jungle.coins) {
    if (c.mesh.visible && Math.hypot(lp.x - c.x, lp.z - c.z) < 0.95 && Math.abs(body.pos.y + 0.7 - c.y) < 1.2) {
      c.mesh.visible = false;
      if (!save.jungleCoins.includes(c.id)) save.jungleCoins.push(c.id);
      persist();
      sfx.coin();
      hud();
    }
  }
  // The games' archways: overgrown, for now.
  let here = null;
  for (const g of JUNGLE_GAMES) if (Math.hypot(lp.x - g.x, lp.z - g.z) < 2.2) here = g.id;
  // Up on the temple, by the great lantern, with the fog gathered round it: the courtyard behind.
  if (!save.apeFreed && JUNGLE_GAMES.every((g) => save.embers[g.id]?.finish) && Math.hypot(lp.x - JUNGLE_TEMPLE.x, lp.z - JUNGLE_TEMPLE.z) < 2.4) here = 'ape';
  if (here !== nearJungle) {
    nearJungle = here;
    if (here === 'ape') return openCard('ape');
    const g = JUNGLE_GAMES.find((x) => x.id === here);
    if (g) { if (g.ready) openCard(g.id); else toast(`<b>${g.name}</b>Coming soon. The way in is choked with vines… for now.`, 3.5); }
  }

  // Camera: orbits behind Wren, never below the ground, and never inside the temple's stone.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const cp = Math.cos(cam.pitch), ox = Math.sin(cam.yaw) * cp, oy = Math.sin(cam.pitch), oz = Math.cos(cam.yaw) * cp;
  let d = 6.2;
  for (let r = 0.6; r <= 6.2; r += 0.2) {
    const px = cam.target.x + ox * r, py = cam.target.y + oy * r, pz = cam.target.z + oz * r;
    if (jungleStone.some((s) => px > s.min[0] - 0.3 && px < s.max[0] + 0.3 && pz > s.min[2] - 0.3 && pz < s.max[2] + 0.3 && py < s.max[1] + 0.3)) { d = Math.max(0.6, r - 0.3); break; }
  }
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * d, cam.target.y + Math.sin(cam.pitch) * d, cam.target.z + Math.cos(cam.yaw) * cp * d);
  camera.position.y = Math.max(camera.position.y, groundHeight(camera.position.x, camera.position.z) + 0.5, 0.4);
  camera.lookAt(cam.target);
}

// --- Beyond the jungle: the Misty Falls and the Badlands ------------------------------------------
// Each is through a gate on the edge of the jungle's clearing, needing embers in its bowl, then
// along a path: far enough out along it, she is in that land; back along it, in the jungle again.
const LANDS = {
  falls: { view: falls, bossAt: { x: FALLS_ISLAND.x, z: FALLS_ISLAND.z, y: FALLS_ISLAND.top },  O: FALLS_O, r: FALLS_R, games: FALLS_GAMES, keepIn: keepInFalls, coinsKey: 'fallsCoins', arrive: FALLS_ARRIVE, seen: 'seenFalls',
    name: 'The Misty Falls', first: 'Cool spray on the air, and a roar that shakes the ground. Here the river begins, high above the Meadow.',
    open: 'Beyond it, a path climbs steeply up through the rocks, and from somewhere high above comes the roar of falling water.', embers: FALLS_EMBERS, openKey: 'fallsOpen', blocked: 'The way in is blocked by fallen rocks… for now.' },
  badlands: { view: badlands, bossAt: { x: MESA.x, z: MESA.z, y: MESA_TOP },  O: BAD_O, r: BAD_R, games: BAD_GAMES, keepIn: keepInBadlands, coinsKey: 'badCoins', arrive: BAD_ARRIVE, seen: 'seenBadlands',
    name: 'The Badlands', first: 'Red rock, hot wind and dust. Nothing has grown here for a very long time.',
    open: 'Beyond it, a dry canyon winds away, and a hot wind blows out of it, smelling of dust.', embers: BAD_EMBERS, openKey: 'badOpen', blocked: 'The way in is buried in sand… for now.', onward: ['canyon'] },
  // (and on from those: through a gate on the edge of one land, along a path, into the next)
  canyon: { view: canyon, bossAt: { x: SPIRE.x, z: SPIRE.z, y: SPIRE_TOP },  O: CANYON_O, r: CANYON_R, games: CANYON_GAMES, keepIn: keepInCanyon, coinsKey: 'canyonCoins', arrive: CANYON_ARRIVE, seen: 'seenCanyon', parent: 'badlands', link: LINKS.canyon,
    name: 'The Echoing Canyon', first: 'Walls of red rock, higher than anything Wren has ever seen. Every step she takes comes back to her, again and again, fainter each time.',
    open: 'Beyond it, a cut in the rock drops steeply away, and from far below comes the sound of running water.', embers: CANYON_EMBERS, openKey: 'canyonOpen', blocked: 'The way in is blocked by fallen rock… for now.', onward: ['forest', 'mountain'] },
  forest: { view: forest, bossAt: { x: STUMP.x, z: STUMP.z, y: STUMP_TOP },  O: FOREST_O, r: FOREST_R, games: FOREST_GAMES, keepIn: keepInForest, coinsKey: 'forestCoins', arrive: FOREST_ARRIVE, seen: 'seenForest', parent: 'canyon', link: LINKS.forest,
    name: 'The Gloomwood', first: 'Trees older than anything, so tall their tops are lost in the fog. It is very quiet here.',
    open: 'Beyond it, a steep way climbs up out of the canyon, into dark trees and fog.', embers: FOREST_EMBERS, openKey: 'forestOpen', blocked: 'The way in is choked with thorns… for now.' },
  // (and north from the canyon, towards where the fog comes from)
  mountain: { view: mountain, bossAt: { x: MOUNTAIN.TOR.x, z: MOUNTAIN.TOR.z, y: MOUNTAIN.TOR_TOP }, O: MOUNTAIN.O, r: MOUNTAIN.R, games: MOUNTAIN.GAMES, keepIn: MOUNTAIN.keepIn, coinsKey: 'mountainCoins', arrive: MOUNTAIN.ARRIVE, seen: 'seenMountain', parent: 'canyon', afterParent: true, link: LINKS.mountain, onward: ['snow'],
    name: 'The Mountains', first: 'Up out of the canyon, into thin cold air. Grey peaks stand all round, white with snow, and the wind never stops.',
    open: 'Beyond it, a long way winds up out of the canyon, and the air that comes down it is cold.', embers: MOUNTAIN_EMBERS, openKey: 'mountainOpen', blocked: 'The way up is blocked by a rockfall… for now.' },
  snow: { view: snowfield, bossAt: { x: SNOW.TOR.x, z: SNOW.TOR.z, y: SNOW.TOR_TOP }, O: SNOW.O, r: SNOW.R, games: SNOW.GAMES, keepIn: SNOW.keepIn, coinsKey: 'snowCoins', arrive: SNOW.ARRIVE, seen: 'seenSnow', parent: 'mountain', afterParent: true, link: LINKS.snow, onward: ['volcano'],
    name: 'The Snowfields', first: 'Snow, deep and white and still, as far as she can see. Her breath hangs in the air. Somewhere a long way off, a wolf is howling.',
    open: 'Beyond it, the way climbs on, and snow blows down it.', embers: SNOW_EMBERS, openKey: 'snowOpen', blocked: 'The way up is buried in snow… for now.' },
  volcano: { view: volcano, bossAt: { x: VOLCANO.TOR.x, z: VOLCANO.TOR.z, y: VOLCANO.TOR_TOP }, O: VOLCANO.O, r: VOLCANO.R, games: VOLCANO.GAMES, keepIn: VOLCANO.keepIn, coinsKey: 'volcanoCoins', arrive: VOLCANO.ARRIVE, seen: 'seenVolcano', parent: 'snow', afterParent: true, link: LINKS.volcano,
    name: 'The Volcano', first: 'The snow ends. The ground is black, and warm under her boots. And over the rim to the north, the fog is pouring in, thick as milk, from somewhere further still.',
    open: 'Beyond it, the snow gives way to black rock, and a warm wind blows down from above.', embers: VOLCANO_EMBERS, openKey: 'volcanoOpen', blocked: 'The way on is sealed with ice… for now.' },
};
/** A land is finished once its three games are won and its boss (if it has one) is freed. */
const landDone = (id) => LANDS[id].games.every((g) => save.embers[g.id]?.finish) && (!bossOf(id) || !!save[bossOf(id).freedKey]);
/** The way north goes one land at a time: each gate there stays shut until the land before it is finished. */
const mayOpen = (id) => !LANDS[id].afterParent || landDone(LANDS[id].parent);
for (const id of ['mountain', 'snow', 'volcano']) {
  const l = LANDS[id];
  // (a save from before the way north went in order: a gate opened out of turn shuts again)
  if (save[l.openKey] && !mayOpen(id)) { save[l.openKey] = false; persist(); }
  if (save[l.openKey]) LANDS[l.parent].view.gates[id].unlock(true);
}
const openExits = () => Object.keys(LANDS).filter((id) => EXITS[id] && save[LANDS[id].openKey]).map((id) => EXITS[id]);
/** The way on from land `l` to the next, if its gate is open. */
const onwardOpen = (l) => (l.onward ?? []).filter((id) => save[LANDS[id].openKey]).map((id) => LANDS[id].link);

/** The gates out of the jungle, or on from a land: each opens once Wren has the embers its bowl needs. */
function jungleGates() {
  for (const [id, l] of Object.entries(LANDS)) {
    if ((l.parent ?? 'jungle') !== place) continue;
    const gate = (l.parent ? LANDS[l.parent].view : jungle).gates[id];
    if (gate.open || !gate.near(body.pos.x, body.pos.z)) continue;
    if (!mayOpen(id)) {
      if (time - gateHintAt > 6) { gateHintAt = time; toast(`<b>An iron gate</b>${l.blocked}`, 3.5); }
    } else if (emberCount(save) >= l.embers) {
      gate.unlock();
      gateHintAt = time;
      save[l.openKey] = true;
      persist();
      sfx.gate();
      toast(`<b>The gate opens</b>Wren sets ${l.embers} embers in the bowl. ${l.open}`, 4.5);
      hud();
    } else if (time - gateHintAt > 6) {
      gateHintAt = time;
      toast(`<b>An iron gate</b>Another empty bowl, shaped for flames. This one needs ${l.embers} embers. Wren has ${emberCount(save)}.`, 4);
    }
  }
}

let nearLand = null;
const landSafe = { x: 0, y: 0, z: 0 };
function arriveInLand(id) {
  const l = LANDS[id], first = !save[l.seen];
  place = id;
  setMood(id);
  nearLand = null;
  save[l.seen] = true;
  persist();
  Object.assign(landSafe, body.pos);
  hud();
  toast(first ? `<b>${l.name}</b>${l.first}` : `<b>${l.name}</b>`, first ? 5 : 2.5);
}
/** Down the river and over the lip of the Meadow's waterfall: she drops with the water into the pool below. */
function overTheFalls() {
  place = 'meadow';
  setMood('meadow');
  nearLand = null;
  hud();
  toast('<b>The Meadow</b>', 2.5);
}
/** Back along the path into the jungle. */
function backIntoJungle() {
  place = 'jungle';
  setMood('jungle');
  nearJungle = null;
  hud();
  toast('<b>The Tangled Jungle</b>', 2.5);
}
/** Straight into a land, where its path comes in (from the console). */
function enterLand(id) {
  const l = LANDS[id], x = l.arrive.x + l.O.x, z = l.arrive.z + l.O.z;
  if (place !== id) goTo(id);
  body.place(x, groundHeight(x, z) + 0.05, z);
  Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  wren.heading = l.arrive.heading;
  cam.yaw = l.arrive.heading - Math.PI;
  cam.pitch = 0.3;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
  wren.tailReady = false;
  arriveInLand(id);
}

/** Walking about a land beyond the jungle: like the jungle, with the deep pool under the waterfall to keep out of. */
const landRock = (l) => l.view.world.solids.filter((s) => s.cam || s.look === 'mesa' || s.look === 'step');
const landCam = Object.fromEntries(Object.keys(LANDS).map((id) => [id, landRock(LANDS[id])]));
function playLand(dt) {
  const l = LANDS[place];
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.1, Math.max(-0.15, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  const wish = { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y };
  // Wading is slower (the river, the pool's shallows, and down the river towards the Meadow).
  // (and the canyon's stream)
  const walk = place === 'falls' ? riverWalk(FALLS_LIP) : null, onRiver = walk?.near(body.pos.x, body.pos.z);
  const inBasin = Math.hypot(body.pos.x - FALLS_O.x, body.pos.z - FALLS_O.z) < FALLS_R;
  const waterHere = place === 'canyon' ? (inStream(body.pos.x, body.pos.z) ? CANYON_WATER : -Infinity) : !walk ? -Infinity : inBasin || onRiver.d > onRiver.room ? FALLS_WATER : onRiver.y;
  if (body.pos.y < waterHere - 0.1) { wish.x *= 0.6; wish.z *= 0.6; }
  stepBody(dt, wish, l.view.world);
  if (!l.parent && fromJungleMiddle(body.pos.x, body.pos.z) < LAND_BACK) return backIntoJungle();
  // Along a path between two lands: far enough out, she is in the next; back near the last, in that again.
  const fromMiddle = Math.hypot(body.pos.x - l.O.x, body.pos.z - l.O.z);
  for (const id of l.onward ?? []) if (save[LANDS[id].openKey] && fromMiddle > l.r + 3 && onPath(LANDS[id].link, body.pos.x, body.pos.z, 0.5)) return arriveInLand(id);
  if (l.parent) { const p = LANDS[l.parent]; if (Math.hypot(body.pos.x - p.O.x, body.pos.z - p.O.z) < p.r + 2) return arriveInLand(l.parent); }
  jungleGates();
  if (walk) {
    // Out of the basin, down the river: she keeps to the water and its banks. Over the lip, she's
    // falling into the Meadow.
    const w = walk.near(body.pos.x, body.pos.z);
    if (Math.hypot(body.pos.x, body.pos.z) < walk.radius - 0.4 && w.toLip < 0.5) return overTheFalls();
    if (w.d > w.room && keepInFalls({ ...body.pos }, { ...body.vel })) {
      // (outside both: back to whichever edge is nearer)
      const p = { ...body.pos }, v = { ...body.vel };
      keepInFalls(p, v);
      const toBasin = Math.hypot(p.x - body.pos.x, p.z - body.pos.z), toRiver = w.d - w.room;
      if (toBasin <= toRiver) { Object.assign(body.pos, p); Object.assign(body.vel, v); }
      else {
        // (back towards the river's middle, to the edge of the room there)
        const ux = (body.pos.x - w.x) / w.d, uz = (body.pos.z - w.z) / w.d;
        body.pos.x -= ux * toRiver;
        body.pos.z -= uz * toRiver;
        const out = body.vel.x * ux + body.vel.z * uz;
        if (out > 0) { body.vel.x -= out * ux; body.vel.z -= out * uz; }
      }
    }
  } else l.keepIn(body.pos, body.vel, onwardOpen(l));
  // Out of her depth in the pool: back to where she last stood.
  if (place === 'falls') {
    if (body.grounded && body.pos.y > FALLS_WATER - 0.3) Object.assign(landSafe, body.pos);
    if (body.pos.y < FALLS_DEEP && fallsOverPool(body.pos.x - FALLS_O.x, body.pos.z - FALLS_O.z)) { // (only in the pool: the path up from the jungle starts lower than that)
      sfx.fall();
      flash();
      // (and if that was in the water too, back to where she came into the basin)
      const safe = landSafe.y > FALLS_WATER - 0.3 ? landSafe : { x: FALLS_ARRIVE.x + FALLS_O.x, z: FALLS_ARRIVE.z + FALLS_O.z, y: groundHeight(FALLS_ARRIVE.x + FALLS_O.x, FALLS_ARRIVE.z + FALLS_O.z) };
      body.place(safe.x, safe.y + 0.05, safe.z);
      Object.assign(body.vel, { x: 0, y: 0, z: 0 });
      cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
      if (time - fenHintAt > 8) { fenHintAt = time; toast('Too deep! Wren scrambles back out of the water.', 2.5); }
    }
  }
  const lp = { x: body.pos.x - l.O.x, z: body.pos.z - l.O.z };
  // The Badlands' hidden heart, in its hollow up the cliff.
  if (place === 'badlands' && !save.badHeart && !bootsFx) {
    const ht = badlands.climb.plan.heart;
    if (Math.hypot(lp.x - ht.x, lp.z - ht.z) < 1.3 && Math.abs(body.pos.y + 0.7 - ht.y) < 1.4) {
      save.badHeart = true;
      persist();
      sfx.swish();
      bootsFx = flyBoots(meadow.scene, badlands.climb.take(), {
        up: 1.9, land: 0.95,
        onTop: () => sfx.ember(),
        onLand: () => {
          sfx.checkpoint();
          toast(`<b>An extra heart!</b>Wren now has ${maxHearts(save)} hearts in every game.`, 4, true);
        },
      });
    }
  }
  // Hazel's swift brooch, on top of the canyon's spire once its great lantern is lit.
  if (place === 'canyon' && !save.glide && !bootsFx && canyon.brooch.visible && Math.hypot(lp.x - BROOCH.x, lp.z - BROOCH.z) < 1.3 && Math.abs(body.pos.y + 0.7 - BROOCH.y) < 1.4) {
    save.glide = true;
    persist();
    sfx.swish();
    // (up off the rock, then down onto her cloak)
    bootsFx = flyBoots(meadow.scene, canyon.takeBrooch(), {
      up: 2.2, land: 1.25,
      onTop: () => sfx.ember(),
      onLand: () => {
        MOVE.glide = 1;
        sfx.checkpoint();
        if (save.flicker) flicker.visit(body.pos, 1.0);
        toast(`<b>Hazel’s swift brooch!</b>Hold Jump in the air to glide.`, 4, true);
      },
    });
  }
  // Hazel's glove, in the roots at the back of the Gloomwood.
  if (place === 'forest' && !save.glove && Math.hypot(lp.x - GLOVE.x, lp.z - GLOVE.z) < 1.4) {
    save.glove = true;
    forest.glove.visible = false;
    persist();
    sfx.swish();
    toast('<b>A knitted glove</b>Mustard yellow, with a red stripe at the cuff, cold and damp with the fog. Wren knows that stripe. She knitted it herself, for Grandma Hazel, last winter.', 7);
  }
  for (const c of l.view.coins) {
    if (c.mesh.visible && Math.hypot(lp.x - c.x, lp.z - c.z) < 0.95 && Math.abs(body.pos.y + 0.7 - c.y) < 1.2) {
      c.mesh.visible = false;
      if (!save[l.coinsKey].includes(c.id)) save[l.coinsKey].push(c.id);
      persist();
      sfx.coin();
      hud();
    }
  }
  let here = null;
  for (const g of l.games) if (Math.hypot(lp.x - g.x, lp.z - g.z) < 2.2) here = g.id;
  // Up by the land's dark great lantern, its games all won: the fog has gathered there, round its boss.
  const boss = bossOf(place);
  if (boss && l.bossAt && !save[boss.freedKey] && l.games.every((g) => save.embers[g.id]?.finish) && Math.hypot(lp.x - l.bossAt.x, lp.z - l.bossAt.z) < 3 && body.pos.y > l.bossAt.y - 1) here = boss.id;
  // (afterwards, on the Volcano's tor: Hazel, by the First Flame)
  if (place === 'volcano' && save.heartFreed && Math.hypot(lp.x - VOLCANO.TOR.x - HAZEL_AT.x, lp.z - VOLCANO.TOR.z - HAZEL_AT.z) < 2 && body.pos.y > VOLCANO.TOR_TOP - 1) here = 'hazel';
  if (here !== nearLand) {
    nearLand = here;
    if (here === 'hazel') return openHazel();
    if (here && BOSS[here]) return openCard(here);
    const g = l.games.find((x) => x.id === here);
    if (g) { if (g.ready) openCard(g.id); else toast(`<b>${g.name}</b>Coming soon. ${l.blocked}`, 3.5); }
  }
  // Camera: orbits behind her, never below the ground, never inside the mesa or a pillar of rock.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const cp = Math.cos(cam.pitch), ox = Math.sin(cam.yaw) * cp, oy = Math.sin(cam.pitch), oz = Math.cos(cam.yaw) * cp;
  let d = 6.2;
  for (let r = 0.6; r <= 6.2 && d === 6.2; r += 0.2) {
    const px = cam.target.x + ox * r, py = cam.target.y + oy * r, pz = cam.target.z + oz * r;
    for (const s of landCam[place]) {
      const inside = s.kind === 'cyl' ? Math.hypot(px - s.x, pz - s.z) < s.r + 0.3 && py < s.top + 0.3
        : (() => { const [qx, qz] = toLocal({ x: s.o[0], z: s.o[1], yaw: s.yaw }, px, pz); return qx > s.min[0] - 0.3 && qx < s.max[0] + 0.3 && qz > s.min[2] - 0.3 && qz < s.max[2] + 0.3 && py < s.max[1] + 0.3; })();
      if (inside) { d = Math.max(0.6, r - 0.3); break; }
    }
  }
  camera.position.set(cam.target.x + ox * d, cam.target.y + oy * d, cam.target.z + oz * d);
  camera.position.y = Math.max(camera.position.y, groundHeight(camera.position.x, camera.position.z) + 0.5);
  camera.lookAt(cam.target);
}

/** Hazel's note, found in the ferryman's hut. */
function showNote() {
  state = 'panel';
  input.unlock();
  input.reset();
  const found = save.flicker
    ? 'Wren — if you are reading this, you found Flicker. Look after her; she was always braver than me.'
    : 'Wren — if you are reading this, you came after me. Of course you did.';
  $('n-text').innerHTML = [
    found,
    'The fog isn’t ordinary weather. It comes from somewhere far away to the north.',
    'The swamp’s three lanterns have gone out. Light them, and my boathouse will open for you. My old boots are in there. You will need them.',
    'Don’t wait for me. Keep the lanterns burning.',
    '<span class="sign">— H.</span>',
  ].map((l) => `<span>${l}</span>`).join('');
  if (!save.notes.includes('fen-hut')) { save.notes.push('fen-hut'); persist(); sfx.ember(); }
  $('toast').hidden = true;
  $('note').hidden = false;
  $('n-close').focus();
}
$('n-close').addEventListener('click', () => { $('note').hidden = true; state = 'meadow'; hud(); });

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
  // Wading through the river is slower, and leaves ripples behind her.
  const wading = body.pos.y < WATER_Y - 0.1 && riverDistance(body.pos.x, body.pos.z) < 3;
  if (wading) {
    wish.x *= 0.6;
    wish.z *= 0.6;
    if (Math.hypot(body.vel.x, body.vel.z) > 0.5 && time - rippleAt > 0.45) { rippleAt = time; meadow.splash(body.pos.x, body.pos.z); }
  }
  stepBody(dt, wish, meadow.world);
  // The edge (cliffs, forest or fog) is a wall: she stops at it and slides along it.
  // Out past the gate, on the causeway, she keeps between its walls.
  const stop = body.pos.z < LANE.z0 ? keepOnDyke(body.pos, body.vel) : meadow.keepInside(body.pos, body.vel);
  // Only the fog says anything: it rolls back as she lights lanterns.
  if (stop) {
    if (stop === 'fog' && time - signAt > 6) { signAt = time; toast('The fog is too thick to go that way.'); }
  }

  for (const c of meadow.coins) {
    if (c.mesh.visible && near(c, 0.95)) {
      c.mesh.visible = false;
      if (!save.meadowCoins.includes(c.id)) save.meadowCoins.push(c.id);
      persist();
      sfx.coin();
      hud();
    }
  }

  // Up the cliff behind the cottage, a stone door across the little cave: it opens for three secret embers.
  const door = meadow.climb.door;
  if (!door.isOpen && Math.hypot(body.pos.x - door.at.x, body.pos.z - door.at.z) < 1.6 && Math.abs(body.pos.y - door.at.y) < 1) {
    if (secretCount(save) >= HEART_DOOR) {
      door.open();
      save.heartDoor = true;
      persist();
      sfx.gate();
      toast('<b>The door rumbles open</b>The three secret embers blaze in the stone, and it sinks into the floor.', 4);
    } else if (time - gateHintAt > 6) {
      gateHintAt = time;
      toast(`<b>A stone door</b>Three round hollows, shaped for flames. It needs ${HEART_DOOR} secret embers. Wren has found ${secretCount(save)}.`, 4);
    }
  }
  // Inside: a heart, for good.
  const ht = meadow.climb.plan.heart;
  if (!save.heart && !bootsFx && Math.hypot(body.pos.x - ht.x, body.pos.z - ht.z) < 1.3 && Math.abs(body.pos.y + 0.7 - ht.y) < 1.4) {
    save.heart = true;
    persist();
    sfx.swish();
    bootsFx = flyBoots(meadow.scene, meadow.climb.take(), {
      up: 1.9, land: 0.95,
      onTop: () => sfx.ember(),
      onLand: () => {
        sfx.checkpoint();
        toast(`<b>An extra heart!</b>Wren now has ${maxHearts(save)} hearts in every game.`, 4, true);
      },
    });
  }

  // The archways into the games.
  for (const g of GAMES) {
    const d = Math.hypot(body.pos.x - g.x, body.pos.z - g.z);
    if (d < 2.2 && nearGame !== g.id) {
      nearGame = g.id;
      if (g.ready) openCard(g.id);
      else toast(`<b>${g.name}</b>Coming soon. The way in is boarded up… for now.`, 3.5);
    } else if (d > 4 && nearGame === g.id) nearGame = null;
  }
  // By the great lantern, the Meadow's games all won: the fog has gathered up in the old stone circle.
  if (!save.ramFreed && GAMES.every((g) => save.embers[g.id]?.finish)) {
    const d = Math.hypot(body.pos.x - MEADOW_LANTERN.x, body.pos.z - MEADOW_LANTERN.z);
    if (d < 2.6 && nearGame !== 'ram') { nearGame = 'ram'; openCard('ram'); }
    else if (d > 4.5 && nearGame === 'ram') nearGame = null;
  }

  // The gate.
  if (!meadow.gate.open && meadow.gate.near(body.pos.x, body.pos.z)) {
    if (canOpenGate(save)) {
      meadow.gate.unlock();
      save.gateOpen = true;
      persist();
      showProgress(); // (the fog parts over the causeway)
      sfx.gate();
      toast(`<b>The gate opens</b>Wren sets ${GATE_EMBERS} embers in the bowl. The old lock melts away.`, 4);
      hud();
    } else if (time - gateHintAt > 6) {
      gateHintAt = time;
      toast(`<b>A sealed gate</b>There is an empty bowl, shaped for flames. It needs ${GATE_EMBERS} embers. Wren has ${emberCount(save)}.`, 4);
    }
  }
  // The West Gate, at the end of the path west.
  const west = meadow.west;
  if (!west.open && west.near(body.pos.x, body.pos.z)) {
    if (emberCount(save) >= WEST_EMBERS) {
      west.unlock();
      gateHintAt = time; // (let this message be read before the next)
      save.westOpen = true;
      persist();
      sfx.gate();
      toast(`<b>The West Gate opens</b>Wren sets ${WEST_EMBERS} embers in the bowl. The doors swing wide, the fog thins… and beyond, a path leads into the trees.`, 4.5);
      hud();
    } else if (time - gateHintAt > 6) {
      gateHintAt = time;
      toast(`<b>The West Gate</b>Another empty bowl, shaped for flames. This one needs ${WEST_EMBERS} embers. Wren has ${emberCount(save)}.`, 4);
    }
  }
  // Through the West Gate and along the path: the jungle.
  if (body.pos.x < JUNGLE_SEAM_X) return arriveInJungle();
  // Along the causeway, and over the Fen's broken wall: the Lantern Fen.
  if (body.pos.z < SEAM) return arriveInFen();

  // Camera: orbits behind Wren and never dips into the ground.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const d = 6.2, cp = Math.cos(cam.pitch);
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * d, cam.target.y + Math.sin(cam.pitch) * d, cam.target.z + Math.cos(cam.yaw) * cp * d);
  camera.position.y = Math.max(camera.position.y, groundHeight(camera.position.x, camera.position.z) + 0.5);
  laneCamera();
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
  finish: () => PLAY[game].finish,
  fast: () => [`Reach it in under ${formatTime(PLAY[game].level.parTime)}`, { cave: 'Use the boost pads!', mill: 'Up, Wren, up!', vines: 'Swing, Wren, swing!', canopy: 'Don’t stop on the rotten planks!', temple: 'Think ahead, then push!', bell: 'Think quickly!', wisp: 'Keep up with the wisp!', ferry: 'Pole hard, and ride the rapids!', flume: 'Ride the white water!', mine: 'Lean on, Wren!', rapids: 'Ride the white water!', chase: 'Run through the toadstool rings!', ascent: 'Keep climbing!', oak: 'Up, Wren, up!', hoodoos: 'Hop, Wren, hop!', dwellings: 'Climb, Wren, climb!', goat: 'Climb, Wren, climb!', ridge: 'Into the wind!', icefall: 'Keep climbing!', rockslide: 'Slide on the ice!', sled: 'Ride the ice!', lake: 'Think, then slide!', storm: 'Beat the wind!', fogwind: 'Beat the fog!', lava: 'Climb, Wren, climb!', cinders: 'Hop, Wren, hop!', echo: 'Listen well, and step quickly!', maze: 'Learn the way!', grotto: 'Think it through, then go!' }[game] ?? 'Run, Wren, run!'],
  coins: () => [`Collect all ${PLAY[game].coins()} flame coins`, 'In a single run'],
};
function emberList(el, got, fresh = []) {
  el.innerHTML = TASKS.map((k) => {
    const [title, note] = TASK_TEXT[k]();
    return `<li class="${got[k] ? 'got' : ''} ${fresh.includes(k) ? 'new' : ''}">${flame}<span>${title}<small>${note}</small></span></li>`;
  }).join('');
}

function openCard(id) {
  // The Misty Ascent's columns of rock take a second jump in mid-air: no climbing it without the Boots.
  if (id === 'oak' && !save.boots) { toast('<b>The Hollow Oak</b>The shelves of fungus go up inside the trunk in great steps, far taller than Wren. Not yet…', 4); return; }
  if (id === 'ascent' && !save.boots) { toast('<b>The Misty Ascent</b>The cliff rises sheer beside the falls, in great steps of rock taller than Wren. Not yet…', 4); return; }
  game = id;
  const { level, coins, none } = PLAY[id];
  state = 'panel';
  input.unlock();
  input.reset();
  $('c-title').textContent = level.name;
  $('c-go').textContent = PLAY[id].go;
  $('c-blurb').textContent = level.blurb + (id === 'ascent' || id === 'oak' || id === 'goat' || id === 'icefall' || id === 'lava' ? (input.touch ? ' Move left and right to run along the ledges.' : ' Left and right (A, D or the arrows) run her along the ledges.')
    : id === 'vines' ? (input.touch
    ? ' Move left and right to run. Tap Jump at a vine to grab it, and again to let go.'
    : ' Left and right (A, D or the arrows) to run. Space at a vine to grab it, and again to let go.')
    : id === 'mine' ? (input.touch
    ? ' Tap Jump to leap, and hold it to leap higher. Move left or right to slow the cart or speed it on.'
    : ' Space to leap, held to leap higher. Left and right (A, D or the arrows) slow the cart or speed it on.')
    : !RUNS[id] ? '' : input.touch
    ? ' Swipe left or right, or tap either side of the screen, to change lanes. Swipe up or tap Jump to jump.'
    : ' Left and right (A, D or the arrows) change lanes. Space to jump.');
  if (!PLAY[id].boss) emberList($('c-embers'), save.embers[id] ?? {});
  const best = save.best[id];
  $('c-best').textContent = best ? `Best time ${formatTime(best.time)} · most coins ${best.coins} / ${coins()}` : none;
  if (PLAY[id].boss) { $('c-embers').innerHTML = ''; $('c-best').textContent = ''; }
  $('card').querySelector('.kicker').textContent = PLAY[id].boss ? 'At the great lantern' : 'Game 1';
  $('toast').hidden = true;
  $('card').hidden = false;
  $('c-go').focus();
}
$('c-back').addEventListener('click', () => {
  $('card').hidden = true;
  state = 'meadow';
  // Step back out of the archway, towards the middle of the Meadow (or the Fen).
  const mid = place === 'fen' ? FEN_O : place === 'jungle' ? JUNGLE_O : LANDS[place]?.O ?? { x: 0, z: 0 }, dx = body.pos.x - mid.x, dz = body.pos.z - mid.z, d = Math.hypot(dx, dz) || 1;
  body.vel.x = (-dx / d) * 5;
  body.vel.z = (-dz / d) * 5;
});
$('c-go').addEventListener('click', () => { $('card').hidden = true; fade(PLAY[game].start); });

// --- The run -----------------------------------------------------------------
function startRun(id = game) {
  $('intro').hidden = $('title').hidden = true;
  game = id;
  pc = PATHS[id];
  if (place !== id) goTo(id);
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: 0, hurt: 0, over: false, cutscene: false });
  run.got.clear();
  pc.view.reset(!!save.flicker);
  pc.sim.restart();
  respawn();
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${pc.level.name}</b>${pc.start}`, 2.6);
}

function respawn() {
  const course = pc.course, cp = course.checkpoints[run.checkpoint], sim = pc.sim;
  body.place(cp.x, cp.y + 0.05, cp.z);
  wren.heading = cp.yaw + Math.PI;
  wren.tailReady = false;
  pc.sim.reset();
  run.ground = cp.y;
  run.at = nearestOnPath(course, cp.x, cp.z, -1, cp.y);
  run.yaw = cp.yaw;
  // (a run with a chaser: it starts a little way behind the lantern, and waits until she moves)
  if (pc.level.chase) { sim.chaseD = cp.dist - pc.level.chase.lead; run.chaseGo = false; }
  sim.drops = pc.level.drops ? new Drops(course, pc.level.drops, 7 + run.checkpoint) : null;
  cam.target.set(cp.x, cp.y, cp.z);
}

function playRun(dt) {
  const { course, view, sim } = pc, m = input.move();
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;

  // Forwards is along the path, however it bends. Seen from the side, left and right run her
  // back and forth along it, and that is all.
  const sideOn = !!pc.level.side;
  const [wx, wz] = sideOn ? turn(course.zig ? course.sideYaw : course.spine[run.at].yaw, 0, -m.x) : turn(run.yaw, m.x, -m.y); // (right on the screen is right, whichever way the path runs)
  if (course.vines.length) stepSwing(dt, { x: wx, z: wz }, course, sim);
  else stepBody(dt, { x: wx, z: wz }, course, (s) => sim.update(s, body));
  if (sideOn) keepOnLine(course.spine[run.at]);
  for (const e of sim.events.splice(0)) {
    if (e.type === 'throw') sfx.chatter();
    else if (e.type === 'snip') sfx.snip();
    else if (e.type === 'thud') sfx.thud();
    else if (e.type === 'gust') sfx.gust();
    else if (e.type === 'creak') sfx.creak();
    else { sfx.splat(); view.puff(e.x, e.y, e.z); }
  }
  run.at = nearestOnPath(course, body.pos.x, body.pos.z, run.at, body.pos.y);
  const here = course.spine[run.at];

  // Coins
  course.coins.forEach((c, i) => {
    if (!run.got.has(i) && near(c, 0.95)) {
      run.got.add(i);
      run.coins++;
      view.coins[i].visible = false;
      sfx.coin();
      hud();
    }
  });

  // Checkpoints: she relights each lantern as she passes it.
  for (let i = run.checkpoint + 1; i < course.checkpoints.length; i++) {
    if (here.dist > course.checkpoints[i].dist && body.grounded) {
      run.checkpoint = i;
      view.lightCheckpoint(i);
      sfx.checkpoint();
    }
  }

  // The lever: the sluice opens, the wheel turns, and the whole mill wakes up.
  if (course.lever && !sim.powered && here.dist > course.lever.dist) {
    sim.power();
    sfx.lever();
    toast('<b>Clunk!</b>Water rushes into the race. The great wheel groans… and turns. Everything inside starts to move!', 4);
  }

  // The hidden ember.
  if (!save.embers[game]?.secret && near(course.secret, 1.3)) {
    (save.embers[game] ??= {}).secret = true;
    persist();
    view.hideSecret();
    sfx.ember();
    toast(`<b>A secret ember!</b>${game === 'mill' ? 'Up on the weathervane, above the whole mill…' : game === 'ascent' ? 'Hidden behind a thread of falling water…' : game === 'oak' ? 'Up in the dark, round the back of a column of wood…' : game === 'hoodoos' ? 'Up on the leaning hoodoos, high over the way…' : game === 'dwellings' ? 'Up on the ledges, high above the rooftops…' : game === 'goat' ? 'Up the crag, where only the goats go…' : game === 'ridge' ? 'Up the crag, high over the cloud…' : game === 'icefall' ? 'Round the back of the ice, and up…' : game === 'lava' ? 'Round the back of the rock, high above the lava…' : game === 'cinders' ? 'Up on the columns, high over the lava…' : 'Hidden high above the path…'}`, 4);
    hud();
  }

  // Hazards
  run.hurt = Math.max(0, run.hurt - dt);
  if (!run.hurt) {
    const hit = sim.hazardAt(body);
    if (hit) hurt(hit);
  }
  // A long drop (off one floor of the mill onto another) counts as a fall.
  if (body.grounded) run.ground = body.pos.y;
  if (body.pos.y < course.killY || body.pos.y < run.ground - (pc.level.fallDrop ?? Infinity)) {
    sfx.fall();
    run.hearts--;
    hud();
    if (run.hearts <= 0) return outOfHearts();
    run.hurt = 1;
    respawn();
  }

  // The chaser (the Rockslide): it comes on down the way behind her, quicker towards the bottom.
  // If it catches her, she's back at the last lantern, the slide a little way behind again.
  const ch = pc.level.chase;
  if (ch && !run.over) {
    if (m.x || body.held) run.chaseGo = true;
    if (run.chaseGo) {
      sim.chaseD += chaseSpeed(ch, sim.chaseD, here.dist, course.finish.dist) * dt;
      run.rumble = (run.rumble ?? 0) - dt;
      if (run.rumble <= 0) { sfx.rumble(); run.rumble = 2.4; }
    }
    if (ch.rise ? body.pos.y < lavaY(course, sim.chaseD) + 0.15 : sim.chaseD >= here.dist - 0.4) {
      (ch.rise ? sfx.splash : sfx.thud)();
      flash();
      // (the lava burns: a heart, and back to the last lantern; the rockslide sweeps her away, and
      // it's the whole run again from the top)
      if (!ch.rise) { run.over = true; toast('<b>Caught by the rockslide!</b>Back to the top of the pass…', 1.6); return outOfHearts(); }
      run.hearts--; hud(); if (run.hearts <= 0) return outOfHearts(); run.hurt = 1;
      return respawn();
    }
  }
  // Rocks dropping straight down onto the way ahead (the Rockslide), once the slide is coming.
  if (sim.drops && run.chaseGo && !run.over) {
    const n = sim.drops.rocks.filter((r) => r.landed).length, hit = sim.drops.update(dt, here.dist, body.pos);
    if (sim.drops.rocks.filter((r) => r.landed).length > n) sfx.thud();
    if (hit && !run.hurt) { const [dx, dz] = turn(here.yaw, 0, 1); hurt({ dx, dz }); if (state !== 'run') return; }
  }

  // The finish line.
  if (here.dist >= course.finish.dist && !run.over) finishRun();

  if (sideOn) return sideCamera(dt, here);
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
  const [bx, bz] = turn(run.yaw, 0, pc.cam.back), [fx, fz] = turn(run.yaw, 0, -5);
  camera.position.set(cam.target.x + bx, cam.target.y + pc.cam.up, cam.target.z + bz);
  // (swinging high on a vine, the camera stays below the bough it hangs from)
  if (sim.hold) camera.position.y = Math.min(camera.position.y, sim.hold.vine.y - 1.3);
  camera.lookAt(cam.target.x + fx, cam.target.y + 1, cam.target.z + fz);
}

/** Seen from the side: keeps her on the path's middle line, never drifting towards or away from the camera. */
function keepOnLine(s) {
  const [, lz] = toLocal(s, body.pos.x, body.pos.z);
  [body.pos.x, body.pos.z] = toWorld(s, 0, lz);
  const [rx, rz] = turn(s.yaw, 1, 0), across = body.vel.x * rx + body.vel.z * rz;
  body.vel.x -= across * rx;
  body.vel.z -= across * rz;
}

/** Seen from the side: the camera off to the right of the path, looking across at her, a little ahead of where she runs. */
function sideCamera(dt, here) {
  const yaw = pc.course?.zig ? pc.course.sideYaw : here.yaw, [rx, rz] = turn(yaw, 1, 0), [fx, fz] = turn(yaw, 0, -1);
  const run2 = body.vel.x * fx + body.vel.z * fz;
  cam.lead = (cam.lead ?? 0) + (Math.max(-1.5, Math.min(2.5, run2 * 0.35)) - (cam.lead ?? 0)) * (1 - Math.exp(-dt * 2));
  const k = 1 - Math.exp(-dt * 6);
  cam.target.x += (body.pos.x + fx * cam.lead - cam.target.x) * k;
  cam.target.z += (body.pos.z + fz * cam.lead - cam.target.z) * k;
  const wantY = body.grounded || body.pos.y > cam.target.y + 1.5 || body.pos.y < cam.target.y - 2 ? body.pos.y : cam.target.y;
  cam.target.y += (wantY - cam.target.y) * (1 - Math.exp(-dt * (body.grounded ? 4 : 2.5)));
  const { back, up } = pc.cam;
  camera.position.set(cam.target.x + rx * back, cam.target.y + up, cam.target.z + rz * back);
  camera.lookAt(cam.target.x, cam.target.y + 1.2, cam.target.z);
}

/** Steps Wren on a course with vines: grabbing them as she flies into them, and swinging on them. */
function stepSwing(dt, wish, course, sim) {
  leftover += dt;
  while (leftover >= STEP) {
    leftover -= STEP;
    sim.update(STEP, body);
    if (sim.hold) { sim.swing(STEP, body); continue; }
    const e = body.step(STEP, wish, course);
    if (e.jumped) sfx.jump();
    if (e.landed && e.landed > 3) { sfx.land(e.landed); wren.land(e.landed); }
    if (sim.grab(body)) sfx.grab();
  }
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

/** Out of hearts: a short beat, then the whole run starts again from the beginning. */
function outOfHearts() {
  state = 'panel';
  setTimeout(() => fade(PLAY[game].start), 700);
}

function finishRun() {
  run.over = true;
  state = 'panel';
  PLACES[place].lightFinish();
  sfx.ember();
  run.lit = !save.embers[game]?.finish; // the first win lights this game's lantern in the Meadow
  const result = recordRun(save, PLAY[game].level, PLAY[game].coins(), { time: run.time, coins: run.coins });
  persist();
  showProgress();
  hud();
  if (game === 'mill' && !save.flicker) return freeFlicker(result);
  if (game === 'vines' || game === 'canopy') {
    // The light floods the canopy, and the fog leaves the monkeys.
    PATHS[game].sim.free();
    setTimeout(() => { sfx.chatter(); toast('<b>The fog lifts</b>The light floods the canopy. Fog streams out of the monkeys… and they blink, shake themselves, and chatter happily. Just monkeys again!', 4.5); }, 900);
    return setTimeout(() => showResults(result), 5200);
  }
  if (game === 'rockslide' || game === 'lava') pc.sim.freed = true; // (the slide grinds to a stop behind her; the lava sinks back)
  if (game === 'goat') {
    // The shepherds' lantern lit: and the fog leaves the goats.
    PATHS[game].sim.free();
    setTimeout(() => toast('<b>The fog lifts</b>Fog streams off the goats… they shake their beards, and go back to nibbling the moss on the ledges.', 4.5), 900);
    return setTimeout(() => showResults(result), 5200);
  }
  setTimeout(() => showResults(result), 1300);
}

/** The first time the mill's lantern is lit: Flicker flies out of it, and stays with Wren. */
function freeFlicker(result) {
  save.flicker = true;
  persist();
  const at = mill.flicker.getWorldPosition(new THREE.Vector3());
  mill.freeFlicker();
  flicker.addTo(mill.scene);
  flicker.pos.copy(at);
  flicker.ready = true;
  flicker.wait = 1.2; // she blinks in the light for a moment first
  run.cutscene = true;
  wren.heading = Math.atan2(at.x - body.pos.x, at.z - body.pos.z); // she turns to look up at the lantern
  const lines = [
    '<b>A voice from the lantern</b>“Light! Real light! Oh, thank you, thank you!”',
    '<b>Flicker</b>“I’m Flicker. Hazel left me here to keep the miller’s lantern burning… then the fog came, and snuffed me nearly out.”',
    '<b>Flicker</b>“She went north, Wren. Through the old gate, into the fog. Let me come with you. We’ll find her together!”',
  ];
  lines.forEach((l, i) => setTimeout(() => { sfx.flicker(); toast(l, 4.2); }, 900 + i * 4400));
  setTimeout(() => showResults(result), 900 + lines.length * 4400);
}

function showResults({ got, fresh }) {
  run.cutscene = false;
  input.reset();
  $('r-title').textContent = fresh.length ? 'The lantern is lit!' : 'Lit again!';
  emberList($('r-embers'), save.embers[game], fresh);
  const total = PLAY[game].coins(), best = save.best[game];
  $('r-facts').innerHTML = `<dt>Time</dt><dd>${formatTime(run.time)}${got.fast ? ' 🔥' : ''}</dd><dt>Coins</dt><dd>${run.coins} / ${total}</dd><dt>Best time</dt><dd>${formatTime(best.time)}</dd>`;
  $('r-secret').hidden = !save.embers[game]?.secret;
  $('r-back').textContent = FEN_GAMES.some((g) => g.id === game) ? 'Back to the swamp' : JUNGLE_GAMES.some((g) => g.id === game) ? 'Back to the jungle' : FALLS_GAMES.some((g) => g.id === game) ? 'Back to the falls' : BAD_GAMES.some((g) => g.id === game) ? 'Back to the badlands' : CANYON_GAMES.some((g) => g.id === game) ? 'Back to the canyon' : FOREST_GAMES.some((g) => g.id === game) ? 'Back to the Gloomwood' : MOUNTAIN.GAMES.some((g) => g.id === game) ? 'Back to the mountains' : SNOW.GAMES.some((g) => g.id === game) ? 'Back to the snowfields' : VOLCANO.GAMES.some((g) => g.id === game) ? 'Back to the volcano' : 'Back to the meadow';
  $('r-secret').textContent = 'And one secret ember, found where no one thought to look.';
  $('toast').hidden = true;
  $('results').hidden = false;
  $('r-again').focus();
}
$('r-again').addEventListener('click', () => { $('results').hidden = true; fade(PLAY[game].start); });
$('r-back').addEventListener('click', () => { $('results').hidden = true; fade(backToMeadow); });

function backToMeadow() {
  if (game === 'eel') return backToGreatLantern();
  if (game === 'ape') return backToJungleLantern();
  if (BOSS[game]) return backFromBoss(game);
  if (FEN_GAMES.some((g) => g.id === game)) return backToFen();
  if (JUNGLE_GAMES.some((g) => g.id === game)) return backToJungle();
  if (FALLS_GAMES.some((g) => g.id === game)) return backToFalls();
  if (BAD_GAMES.some((g) => g.id === game)) return backToBadlands();
  if (CANYON_GAMES.some((g) => g.id === game)) return backToCanyon();
  if (FOREST_GAMES.some((g) => g.id === game)) return backToForest();
  if (MOUNTAIN.GAMES.some((g) => g.id === game)) return backToLand('mountain', MOUNTAIN.GAMES, MOUNTAIN.O, 'The mountains are lit!', 'up on the tor the great lantern flares into light, and its glow runs up the snow on the peaks');
  if (SNOW.GAMES.some((g) => g.id === game)) return backToLand('snow', SNOW.GAMES, SNOW.O, 'The snowfields are lit!', 'up on the tor the great lantern flares into light, and the snow all round glows gold');
  if (VOLCANO.GAMES.some((g) => g.id === game)) return backToLand('volcano', VOLCANO.GAMES, VOLCANO.O, 'The way to the top is open', 'up on the tor, round the old stone hearth, the fog is gathering');
  goTo('meadow');
  // Come out in front of the game's archway, facing the middle of the Meadow.
  const g = GAMES.find((x) => x.id === game), d = Math.hypot(g.x, g.z);
  placeInMeadow(g.x - (g.x / d) * 4.5, g.z - (g.z / d) * 4.5, Math.atan2(-g.x, -g.z));
  nearGame = g.id;
  showProgress();
  startMeadow();
  if (run.lit) {
    run.lit = false;
    sfx.ember();
    setTimeout(() => toast(`<b>A lantern is lit!</b>The lantern by ${g.name} blazes into life, and the fog rolls back.`, 5), 600);
  }
}

/** Out of a Fen game, in front of its archway, facing the middle of the Fen. */
function backToFen() {
  const g = FEN_GAMES.find((x) => x.id === game), d = Math.hypot(g.x, g.z);
  enterFen();
  const lx = g.x - (g.x / d) * 4.5, lz = g.z - (g.z / d) * 4.5, heading = Math.atan2(-g.x, -g.z), { x, z } = fenToWorld({ x: lx, z: lz });
  body.place(x, fenGround(lx, lz) + 0.05, z);
  wren.heading = heading;
  cam.yaw = heading - Math.PI;
  cam.target.set(x, body.pos.y + 1.3, z);
  Object.assign(fenSafe, body.pos);
  nearFen = g.id;
  state = 'meadow';
  $('hud').hidden = false;
  showProgress();
  hud();
  if (run.lit) {
    run.lit = false;
    sfx.ember();
    setTimeout(() => toast(`<b>A lantern is lit!</b>The lantern by ${g.name} blazes into life.`, 5), 600);
  }
}

/** Out of a jungle game, in front of its archway, facing the middle of the clearing. */
function backToJungle() {
  const g = JUNGLE_GAMES.find((x) => x.id === game), d = Math.hypot(g.x, g.z);
  enterJungle();
  const x = JUNGLE_O.x + g.x - (g.x / d) * 4.5, z = JUNGLE_O.z + g.z - (g.z / d) * 4.5, heading = Math.atan2(-g.x, -g.z);
  body.place(x, groundHeight(x, z) + 0.05, z);
  wren.heading = heading;
  cam.yaw = heading - Math.PI;
  cam.target.set(x, body.pos.y + 1.3, z);
  nearJungle = g.id;
  state = 'meadow';
  $('hud').hidden = false;
  showProgress();
  hud();
  if (run.lit) {
    run.lit = false;
    sfx.ember();
    const all = JUNGLE_GAMES.every((x) => save.embers[x.id]?.finish);
    setTimeout(() => toast(all
      ? `<b>The jungle is lit!</b>The lantern by ${g.name} blazes into life. But up on the temple, round the great lantern, the fog is gathering.`
      : `<b>A lantern is lit!</b>The lantern by ${g.name} blazes into life.`, 5), 600);
  }
}

/** Out of a Falls game, in front of its archway, facing the pool. */
const backToFalls = () => backToLand('falls', FALLS_GAMES, FALLS_O, 'The falls are lit!', 'out on the rock in the pool, the great lantern flares into light through the spray');
const backToCanyon = () => backToLand('canyon', CANYON_GAMES, CANYON_O, 'The canyon is lit!', 'high on the spire, the great lantern flares into light, and its glow runs up the walls');
const backToForest = () => backToLand('forest', FOREST_GAMES, FOREST_O, 'The Gloomwood is lit!', 'on the great stump the great lantern flares into light, and all through the trees the old lanterns wake');
const backToBadlands = () => backToLand('badlands', BAD_GAMES, BAD_O, 'The badlands are lit!', 'up on the mesa, the great lantern flares into light over the red rock');
/** Back out of a game into the land around it (the falls, the badlands), just in front of its way in. */
function backToLand(where, games, O, allTitle, allText) {
  const g = games.find((x) => x.id === game), d = Math.hypot(g.x, g.z);
  // Just inside its archway, on dry ground: never in the water (the grotto's archway is right by the
  // pool), so look a little further in, or round the edge either side, until it's dry.
  const dry = (lx, lz) => where !== 'falls' || (!fallsOverPool(lx, lz) && groundHeight(lx + O.x, lz + O.z) > FALLS_WATER - 0.2);
  let lx = g.x - (g.x / d) * 4.5, lz = g.z - (g.z / d) * 4.5;
  search: for (const back of [4.5, 6, 8]) {
    for (const turn of [0, 8, -8, 16, -16, 24, -24, 32, -32]) {
      const a = Math.atan2(g.z, g.x) + (turn * Math.PI) / 180, cx = Math.cos(a) * (d - back), cz = Math.sin(a) * (d - back);
      if (dry(cx, cz)) { lx = cx; lz = cz; break search; }
    }
  }
  const x = O.x + lx, z = O.z + lz, heading = Math.atan2(-g.x, -g.z);
  goTo(where);
  body.place(x, groundHeight(x, z) + 0.05, z);
  Object.assign(landSafe, body.pos);
  wren.heading = heading;
  cam.yaw = heading - Math.PI;
  cam.pitch = 0.3;
  cam.target.set(x, body.pos.y + 1.3, z);
  wren.tailReady = false;
  nearLand = g.id;
  state = 'meadow';
  $('hud').hidden = false;
  showProgress();
  hud();
  if (run.lit) {
    run.lit = false;
    sfx.ember();
    const all = games.every((x) => save.embers[x.id]?.finish);
    setTimeout(() => toast(all
      ? `<b>${allTitle}</b>The lantern by ${g.name} blazes into life, and ${allText}.`
      : `<b>A lantern is lit!</b>The lantern by ${g.name} blazes into life.`, 5), 600);
  }
}

// --- The Sunken Bell Tower (a puzzle climb in a flooded tower) --------------------------
function startBell() {
  $('intro').hidden = $('title').hidden = true;
  game = 'bell';
  if (place !== 'bell') goTo('bell');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: -1, hurt: 0, over: false, cutscene: false, rope: -1, peak: 0, swim: false, rung: 0, lastLedge: null });
  run.got.clear();
  bell.reset();
  bellSim.reset(-1.5);
  bellEel.reset();
  run.bitten = 0;
  bellRespawn();
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${bellLevel.name}</b>`, 2.5);
}

/** Back at the doorway, or at the last bell she rang, with the water at its mark. */
/** Out past the tower's walls (only possible from up above them). */
const outsideTower = (p) => Math.max(Math.abs(p.x), Math.abs(p.z)) > TOWER.half + 0.3;
function bellRespawn() {
  const b = BELLS[run.checkpoint], [x, z] = b ? b.spot : [BELL_START.x, BELL_START.z], y = b ? b.ledge : BELL_START.y;
  if (b) bellSim.reset(b.level);
  body.place(x, Math.max(y, bellSim.water - 0.55) + 0.05, z);
  wren.heading = b ? Math.atan2(-x, -z) : Math.PI;
  wren.tailReady = false;
  cam.yaw = wren.heading - Math.PI;
  cam.pitch = 0.35;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
  run.peak = body.pos.y;
  run.rope = bellSim.ropeAt(body.pos);
  bellEel.rest = Math.max(bellEel.rest, 2.5); // (a moment's peace, back on the ledge)
}

const BELL_LINES = [
  ['<b>Dong!</b>Water gushes in through the walls… It’s rising to the green mark!', '<b>Dong!</b>The water drains away, back down to the green mark.'],
  ['<b>Dong!</b>The water rises again, up to the gold mark.', '<b>Dong!</b>The water drains away, down to the gold mark.'],
  ['<b>Dong!</b>The water rises to the red mark, right up under the belfry.', ''],
];
function ringBell(i) {
  const was = bellSim.target, moves = bellSim.ring(i);
  bell.ring(i);
  sfx.bell(i, moves);
  if (!moves) return;
  run.checkpoint = i;
  run.rung++;
  const up = BELLS[i].level > was;
  if (run.rung <= 3 || !up) toast(BELL_LINES[i][up ? 0 : 1] || '<b>Dong!</b>', 3.5);
}

function playBell(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.2, Math.max(-0.25, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  const wish = { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y };
  if (run.swim) { wish.x *= 0.6; wish.z *= 0.6; } // swimming is slower
  stepBody(dt, wish, bellSim.world, (s) => bellSim.update(s));

  // In the water (floating on it), or on something solid?
  const swim = body.grounded && !body.on;
  if (swim && !run.swim && run.peak - body.pos.y > 0.4) { sfx.splash(); bell.splash(body.pos.x, body.pos.z); }
  if (swim && Math.hypot(body.vel.x, body.vel.z) > 0.6 && time - rippleAt > 0.4) { rippleAt = time; bell.splash(body.pos.x, body.pos.z); }
  run.swim = swim;
  // Over the top of the walls (off the secret's stair, up above them): she's straight back on the
  // last ledge she stood on, before she falls outside the tower.
  if (body.grounded && body.on && Math.max(Math.abs(body.pos.x), Math.abs(body.pos.z)) < TOWER.half + 0.2) run.lastLedge = { x: body.pos.x, y: body.pos.y, z: body.pos.z };
  if (outsideTower(body.pos) && run.lastLedge && body.pos.y < run.lastLedge.y - 1.2) {
    sfx.fall();
    body.place(run.lastLedge.x, run.lastLedge.y + 0.05, run.lastLedge.z);
    body.vel.x = body.vel.z = body.vel.y = 0;
    run.peak = body.pos.y;
    cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
    return;
  }
  // A long drop onto stone (not into the water) costs a heart.
  if (body.grounded) {
    if (body.on && run.peak - body.pos.y > FALL_HURT) {
      sfx.fall();
      flash();
      run.hearts--;
      hud();
      if (run.hearts <= 0) return outOfHearts();
      run.hurt = 1;
      return bellRespawn();
    }
    run.peak = body.pos.y;
  } else run.peak = Math.max(run.peak, body.pos.y);

  // The eel: it comes for her while she swims. A bite costs a heart and knocks her back.
  if (bellEel.update(dt, bellSim, { x: body.pos.x, y: body.pos.y, z: body.pos.z, swimming: run.swim && run.hurt <= 0 })) {
    sfx.hurt();
    flash();
    run.hearts--;
    hud();
    if (run.hearts <= 0) return outOfHearts();
    run.hurt = 1.5;
    const dx = body.pos.x - bellEel.x, dz = body.pos.z - bellEel.z, d = Math.hypot(dx, dz) || 1;
    body.vel.x = (dx / d) * 9;
    body.vel.z = (dz / d) * 9;
    bell.splash(body.pos.x, body.pos.z);
    if (!run.bitten++) toast('<b>Ow! An eel!</b>', 2.5);
  }

  // Bell ropes: walk (or swim) into one to ring it.
  const rope = bellSim.ropeAt(body.pos);
  if (rope !== run.rope) { run.rope = rope; if (rope >= 0) ringBell(rope); }

  // Coins
  BELL_COINS.forEach((c, i) => {
    if (!run.got.has(i) && near(c, 0.95)) {
      run.got.add(i);
      run.coins++;
      bell.coins[i].visible = false;
      sfx.coin();
      hud();
    }
  });

  // The hidden ember.
  if (!save.embers.bell?.secret && near(BELL_SECRET, 1.3)) {
    (save.embers.bell ??= {}).secret = true;
    persist();
    bell.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>Up on the old stone post, above the whole tower…', 4);
    hud();
  }

  // The lantern in the belfry.
  if (!run.over && body.pos.y > BELL_LANTERN.y - 0.2 && Math.hypot(body.pos.x - BELL_LANTERN.x, body.pos.z - BELL_LANTERN.z) < 1.9) return finishRun();

  // Camera: orbits behind her, but always inside the tower's walls and above the water.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  // Against a wall, it comes in closer along the same line, and rises a little so it isn't right on top of her.
  const lim = TOWER.half - 0.45, t = cam.target, ox = Math.sin(cam.yaw) * Math.cos(cam.pitch), oz = Math.cos(cam.yaw) * Math.cos(cam.pitch);
  let d = 6;
  for (const [p, o] of [[t.x, ox], [t.z, oz]]) if (Math.abs(o) > 1e-6) d = Math.min(d, Math.max(0, (Math.sign(o) * lim - p) / o));
  const rise = Math.sqrt(Math.max(0, 3.2 ** 2 - d * d));
  camera.position.set(t.x + ox * d, t.y + Math.sin(cam.pitch) * d + rise, t.z + oz * d);
  camera.position.y = Math.max(camera.position.y, bellSim.water + 0.4);
  camera.lookAt(cam.target);
}

// --- The Lost Temple (push the sliding stones) ---------------------------------------------
function startTemple() {
  $('intro').hidden = $('title').hidden = true;
  game = 'temple';
  if (place !== 'temple') goTo('temple');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: 0, hurt: 0, over: false, cutscene: false, sand: 0, peak: 0 });
  run.got.clear();
  for (const m of templeView.coins) m.visible = true;
  templeSim.restart();
  templeView.cpOn = false;
  cam.yaw = 0;
  cam.pitch = 0.95;
  templeRespawn();
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${templeLevel.name}</b>Find the way up to the great lantern.`, 3);
}

/** Back at the last lantern she passed. The stones stay where she left them. */
function templeRespawn() {
  const cp = temple.checkpoints[run.checkpoint];
  body.place(cp.x, 0.05, cp.z);
  wren.heading = Math.PI;
  wren.tailReady = false;
  cam.target.set(cp.x, 1.3, cp.z);
  run.peak = 0;
  run.sand = 0;
  templeSim.clearDarts();
}

function templeHurt() {
  sfx.fall();
  flash();
  run.hearts--;
  hud();
  if (run.hearts <= 0) return outOfHearts();
  run.hurt = 1;
  templeRespawn();
}

function playTemple(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.3, Math.max(0.35, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  const sinking = templeSim.inSand(body), slow = sinking ? 0.35 : 1;
  const wish = { x: (cy * m.x - sy * m.y) * slow, z: (-sy * m.x - cy * m.y) * slow };
  stepBody(dt, wish, templeSim.world, (s) => templeSim.update(s, body, wish));
  for (const e of templeSim.events.splice(0)) {
    if (e.type === 'slide') sfx.slide();
    else if (e.type === 'fill') sfx.thud();
    else if (e.type === 'door') sfx.gate();
    else if (e.type === 'click') sfx.checkpoint();
    else if (e.type === 'tick') sfx.tick();
    else if (e.type === 'raft') sfx.slide();
    else if (e.type === 'reset') { sfx.slide(); templeView.flashRune(e.x, e.z); }
    else if (e.type === 'trap') sfx.tick();
    else if (e.type === 'dart') sfx.dart();
    else if (e.type === 'thunk') sfx.thunk();
    else if (e.type === 'hit' && run.hurt <= 0) {
      // A dart: a heart, and a knock sideways out of its row.
      sfx.hurt();
      flash();
      run.hearts--;
      hud();
      if (run.hearts <= 0) return outOfHearts();
      run.hurt = 1.5;
      body.vel.x = e.dir * 4;
    }
  }

  // Sand swallows her; pits are a long way down.
  run.sand = sinking ? run.sand + dt : 0;
  if (run.sand > SAND.sink) {
    return templeHurt();
  }
  if (body.pos.y < -3) return templeHurt();

  // Lanterns
  for (let i = run.checkpoint + 1; i < temple.checkpoints.length; i++) {
    const cp = temple.checkpoints[i];
    if (Math.hypot(body.pos.x - cp.x, body.pos.z - cp.z) < 1.6 && body.grounded) {
      run.checkpoint = i;
      templeView.lightCheckpoint(i);
      sfx.checkpoint();
    }
  }
  // Coins
  temple.coins.forEach((c, i) => {
    if (!run.got.has(i) && near(c, 0.95)) {
      run.got.add(i);
      run.coins++;
      templeView.coins[i].visible = false;
      sfx.coin();
      hud();
    }
  });
  // The hidden ember, on top of the tall pillar.
  if (temple.secret && !save.embers.temple?.secret && near(temple.secret, 1.3)) {
    (save.embers.temple ??= {}).secret = true;
    persist();
    templeView.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>Right up on top of the old pillar…', 4);
    hud();
  }
  // The great lantern on the dais.
  const fin = temple.finish;
  if (!run.over && Math.hypot(body.pos.x - fin.x, body.pos.z - fin.z) < 1.9) {
    finishRun();
    setTimeout(() => toast('<b>Something scratched in the stone</b>Beside the lantern, fresh and sharp: an arrow pointing north, and the letter <b>H</b>. Hazel was here!', 5), 1500);
    return;
  }

  // Camera: high, looking down over the walls, so she can see the whole puzzle.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.0, body.pos.z), 1 - Math.exp(-dt * 8));
  const d = 9.5, t = cam.target;
  camera.position.set(t.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * d, t.y + Math.sin(cam.pitch) * d, t.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * d);
  camera.lookAt(t);
}

// --- The Sled Run (an open mountainside, ridden freely) ---------------------------------------------
let sledJump = false;
const sledCam = new THREE.Vector3(), sledLook = new THREE.Vector3();
function startSled() {
  $('intro').hidden = $('title').hidden = true;
  game = 'sled';
  if (place !== 'sled') goTo('sled');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), hurt: 0, over: false, cutscene: false });
  run.got.clear();
  slopeView.reset();
  slopeSim.got = new Set();
  slopeSim.reset();
  if (save.embers.sled?.secret) slopeSim.secret = true;
  sledJump = false;
  syncSled(true);
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${sledLevel.name}</b>`, 2.5);
}
/** Wren sits on the sled: her body follows it. `snap` puts the camera straight behind her. */
function syncSled(snap = false) {
  const s = slopeSim, h = s.heading;
  Object.assign(body.pos, { x: s.x, y: s.y + 0.05, z: -s.s });
  Object.assign(body.vel, { x: Math.sin(h) * Math.max(s.speed, 0.5), y: s.vy, z: -Math.cos(h) * Math.max(s.speed, 0.5) });
  body.grounded = s.grounded;
  if (snap) {
    wren.heading = Math.PI - h;
    wren.tailReady = false;
    sledCam.set(s.x - Math.sin(h) * 7, s.y + 5, -s.s + Math.cos(h) * 7);
    sledLook.set(s.x, s.y + 1, -s.s);
  }
}
function playSled(dt) {
  input.takeLook();
  const m = input.move();
  if (!run.started && (m.x || m.y || sledJump)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  // (until she sets off, she waits at the top)
  const ctl = { steer: m.x, push: m.y, jump: sledJump, boots: !!save.boots };
  sledJump = false;
  const evs = run.started ? slopeSim.update(dt, ctl) : [];
  for (const e of evs.splice(0)) {
    if (e.type === 'jump') sfx.jump();
    else if (e.type === 'land' && e.hard) { sfx.thud(); wren.land(8); }
    else if (e.type === 'land') wren.land(4);
    else if (e.type === 'bank') sfx.swish();
    else if (e.type === 'coin') { run.got.add(e.id); run.coins++; slopeView.coins[e.id].visible = false; sfx.coin(); hud(); }
    else if (e.type === 'checkpoint') { slopeView.lightCheckpoint(e.i); sfx.checkpoint(); }
    else if (e.type === 'hit') {
      sfx.hurt();
      flash();
      run.hearts--;
      run.hurt = 1.4;
      hud();
      if (run.hearts <= 0) return outOfHearts();
    } else if (e.type === 'fall') {
      // Down a crevasse: a heart, and back up at the last lantern post.
      sfx.fall();
      flash();
      run.hearts--;
      hud();
      if (run.hearts <= 0) return outOfHearts();
      state = 'panel';
      setTimeout(() => fade(() => { slopeSim.respawn(); syncSled(true); state = 'run'; }), 500);
      return;
    } else if (e.type === 'secret' && !save.embers.sled?.secret) {
      (save.embers.sled ??= {}).secret = true;
      persist();
      slopeView.hideSecret();
      sfx.ember();
      toast('<b>A secret ember!</b>Up the great steps of ice, high over the shelf…', 4);
      hud();
    } else if (e.type === 'finish' && !run.over) {
      syncSled();
      return finishRun();
    }
  }
  syncSled();
  // Camera: behind her and above, swinging round as she turns, looking on down the slope.
  const s = slopeSim, h = s.heading;
  // (closer in, if a fir stands between her and where the camera would be)
  let back = 7;
  for (const q of SLED_TREES) {
    if (Math.abs(q.s - s.s) > 9) continue;
    for (let r = 1.5; r < back; r += 0.5) if (Math.hypot(s.x - Math.sin(h) * r - q.x, s.s - Math.cos(h) * r - q.s) < q.r + 0.7) { back = Math.max(2.2, r - 0.6); break; }
  }
  const want = new THREE.Vector3(s.x - Math.sin(h) * back, 0, -s.s + Math.cos(h) * back);
  // (high enough over the snow behind her, however steep it is)
  want.y = Math.max(s.y + 2.5, slopeGround(want.x, -want.z) ?? slopeBase(-want.z)) + 2.6;
  sledCam.lerp(want, 1 - Math.exp(-dt * 5));
  sledLook.lerp(new THREE.Vector3(s.x + Math.sin(h) * 5, s.y + 0.8, -s.s - Math.cos(h) * 5), 1 - Math.exp(-dt * 8));
  camera.position.copy(sledCam);
  camera.lookAt(sledLook);
}

// --- The Frozen Lake (sliding on the ice, three ponds of it) -------------------------------------
function startLake() {
  $('intro').hidden = $('title').hidden = true;
  game = 'lake';
  if (place !== 'lake') goTo('lake');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: -1, hurt: 0, over: false, cutscene: false });
  run.got.clear();
  lakeView.reset();
  cam.yaw = MAZE_CAM.yaw;
  cam.pitch = MAZE_CAM.pitch;
  lakeRespawn();
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${lakeLevel.name}</b>`, 2.5);
}
/** On the last bank she reached (or where she started), off the ice. The coins she got stay got. */
function lakeRespawn() {
  const cp = run.checkpoint >= 0 ? LAKE_BANKS[run.checkpoint] : LAKE_START;
  lakeSim.on = false;
  lakeSim.dir = null;
  body.place(cp.x, 0.05, cp.z);
  Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  wren.heading = Math.PI;
  wren.tailReady = false;
  cam.target.set(cp.x, 1.3, cp.z);
}
function playLake(dt) {
  input.takeLook(); // (the camera is fixed, looking down on her as in the Thorn Maze: the stick's directions are the ice's)
  cam.yaw = MAZE_CAM.yaw;
  cam.pitch = MAZE_CAM.pitch;
  const m = input.move(), wish = { x: m.x, z: -m.y };
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  if (lakeSim.on) {
    // Sliding (or standing still on the ice, waiting to push off): the slide moves her, not her legs.
    const was = { x: lakeSim.x, z: lakeSim.z };
    const evs = lakeSim.update(dt, wish);
    Object.assign(body.pos, { x: lakeSim.x, y: 0, z: lakeSim.z });
    const vx = (lakeSim.x - was.x) / dt, vz = (lakeSim.z - was.z) / dt;
    Object.assign(body.vel, { x: vx, y: 0, z: vz });
    body.grounded = true;
    if (Math.hypot(vx, vz) > 0.5) wren.heading = Math.atan2(vx, vz);
    for (const e of evs) {
      if ('coin' in e && !run.got.has(e.coin)) { run.got.add(e.coin); run.coins++; lakeView.coins[e.coin].visible = false; sfx.coin(); hud(); }
      if (e.stopped === 'ice') sfx.thud();
      if (e.water) {
        sfx.splash();
        flash();
        run.hearts--;
        hud();
        if (run.hearts <= 0) return outOfHearts();
        state = 'panel';
        setTimeout(() => fade(() => { lakeRespawn(); state = 'run'; }), 500);
        return;
      }
    }
  } else {
    stepBody(dt, wish, LAKE_WORLD);
    // Off the snow onto the ice: she slides on, the way she was going.
    const { c, r } = lakeCell(body.pos.x, body.pos.z);
    if (body.grounded && body.pos.y < 0.3 && lakeIce(lakeAt(c, r))) { sfx.slide(); lakeSim.enter(body.pos.x, body.pos.z, body.vel.x || wish.x, body.vel.z || wish.z); }
  }
  // Each bank's lantern.
  LAKE_BANKS.forEach((k, i) => {
    if (i > run.checkpoint && Math.hypot(body.pos.x - k.x, body.pos.z - k.z) < 6 && Math.abs(body.pos.z - k.z) < 2.5 && !lakeSim.on) {
      run.checkpoint = i;
      lakeView.lightCheckpoint(i);
      sfx.checkpoint();
    }
  });
  // The secret, up the ledges of ice in the corner of the middle bank.
  if (!save.embers.lake?.secret && near(LAKE_STAIR.secret, 1.3)) {
    (save.embers.lake ??= {}).secret = true;
    persist();
    lakeView.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>Up the ledges of ice, high over the lake…', 4);
    hud();
  }
  if (!run.over && !lakeSim.on && Math.hypot(body.pos.x - LAKE_FINISH.x, body.pos.z - LAKE_FINISH.z) < 2.2) return finishRun();

  // Camera: as in the Thorn Maze, high above her, looking almost straight down, always the same way up.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const cp = Math.cos(cam.pitch), d = MAZE_CAM.dist, t = cam.target;
  camera.position.set(t.x, t.y + Math.sin(cam.pitch) * d, t.z + cp * d);
  camera.lookAt(t);
}

// --- The Hidden Grotto (lamps, mirrors and beams of light, behind the great waterfall) ------------
function startGrotto() {
  $('intro').hidden = $('title').hidden = true;
  game = 'grotto';
  if (place !== 'grotto') goTo('grotto');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: 0, hurt: 0, over: false, cutscene: false });
  run.got.clear();
  grottoView.reset();
  grottoSim.restart();
  const st = grotto.start;
  body.place(st.x, 0.05, st.z);
  wren.heading = Math.PI;
  wren.tailReady = false;
  cam.yaw = 0;
  cam.pitch = 1.05;
  cam.target.set(st.x, 1.3, st.z);
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${grottoLevel.name}</b>The roar of the falls fades behind her. It is very dark in here.`, 3);
}

function playGrotto(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.3, Math.max(0.35, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  const wish = { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y };
  stepBody(dt, wish, grottoSim.world, (s) => grottoSim.update(s, body, wish));
  for (const e of grottoSim.events.splice(0)) {
    if (e.type === 'light') sfx.checkpoint();
    else if (e.type === 'turn') sfx.creak();
    else if (e.type === 'slide') sfx.slide();
    else if (e.type === 'gem') sfx.ember();
    else if (e.type === 'door') sfx.gate();
    else if (e.type === 'gone') sfx.gust();
    else if (e.type === 'reset') { sfx.slide(); grottoView.flashRune(e.x, e.z); }
    else if (e.type === 'hit' && run.hurt <= 0) {
      // A fog creature: a heart, and a knock back away from it.
      sfx.hurt();
      flash();
      run.hearts--;
      hud();
      if (run.hearts <= 0) return outOfHearts();
      run.hurt = 1.5;
      body.vel.x = e.dx * 6;
      body.vel.z = e.dz * 6;
      body.vel.y = 4;
      body.grounded = false;
    }
  }
  // Lanterns
  for (let i = run.checkpoint + 1; i < grotto.checkpoints.length; i++) {
    const cp = grotto.checkpoints[i];
    if (Math.hypot(body.pos.x - cp.x, body.pos.z - cp.z) < 1.6 && body.grounded) {
      run.checkpoint = i;
      grottoView.lightCheckpoint(i);
      sfx.checkpoint();
    }
  }
  // Coins
  grotto.coins.forEach((c, i) => {
    if (!run.got.has(i) && near(c, 0.95)) {
      run.got.add(i);
      run.coins++;
      grottoView.coins[i].visible = false;
      sfx.coin();
      hud();
    }
  });
  // The hidden ember, on top of the tall pillar.
  if (grotto.secret && !save.embers.grotto?.secret && near(grotto.secret, 1.3)) {
    (save.embers.grotto ??= {}).secret = true;
    persist();
    grottoView.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>Right up on top of the stone pillar…', 4);
    hud();
  }
  // The grotto's lantern.
  const fin = grotto.finish;
  if (!run.over && Math.hypot(body.pos.x - fin.x, body.pos.z - fin.z) < 1.9) return finishRun();

  // Camera: high, looking down over the walls, so she can see where the beams go.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.0, body.pos.z), 1 - Math.exp(-dt * 8));
  const d = 10, t = cam.target;
  camera.position.set(t.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * d, t.y + Math.sin(cam.pitch) * d, t.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * d);
  camera.lookAt(t);
}

// --- The Wisp Chase (follow a will-o'-wisp across a marsh) ------------------------------------
function startWisp() {
  $('intro').hidden = $('title').hidden = true;
  game = 'wisp';
  if (place !== 'wisp') goTo('wisp');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: 0, hurt: 0, over: false, cutscene: false, caught: 0 });
  run.got.clear();
  wispView.reset();
  wispSim.reset();
  guide.reset();
  wispRespawn();
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${wispLevel.name}</b>`, 2.5);
}

/** Back on the island where she last caught up with the wisp, facing the way it went. */
function wispRespawn() {
  const isl = WISP_ISLANDS[run.checkpoint], first = run.checkpoint === 0;
  const x = first ? WISP_START.x : isl.x, z = first ? WISP_START.z : isl.z;
  body.place(x, wispGround(x, z) + 0.05, z);
  const to = guide.pos, heading = first ? WISP_START.heading : Math.atan2(to.x - x, to.z - z);
  wren.heading = heading;
  wren.tailReady = false;
  cam.yaw = heading - Math.PI;
  cam.pitch = 0.32;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
  wispSim.reset();
}

const WISP_LINES = ['Off it goes! Follow the sparks…', 'Along the fallen trees!', 'Over the stepping stones…', 'Quick! The moss mats sink if you stand still.', 'Those pale stones rise and fall. Wait for one to come up!', 'There’s the lantern! Nearly there…'];
function playWisp(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.1, Math.max(-0.15, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  const wish = { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y };
  if (body.pos.y < WISP_WATER - 0.15) { wish.x *= 0.6; wish.z *= 0.6; } // wading is slower
  stepBody(dt, wish, wispSim.world, (s) => wispSim.update(s, body.grounded ? body.on : null));
  guide.update(dt);
  if (body.pos.y < WISP_WATER && Math.hypot(body.vel.x, body.vel.z) > 0.6 && time - rippleAt > 0.5) { rippleAt = time; sfx.splash(); }

  // Deep water: a splash, a heart, and back to the last island.
  if (body.pos.y < WISP_WATER - WISP_DEEP) {
    sfx.fall();
    flash();
    run.hearts--;
    hud();
    if (run.hearts <= 0) return outOfHearts();
    run.hurt = 1;
    toast('Splash! Too deep. Back to the last island…', 2);
    return wispRespawn();
  }

  // Catch up with the wisp, and off it goes to the next island.
  if (guide.waiting && guide.near(body.pos) && !run.over) {
    if (guide.go()) {
      run.checkpoint = guide.at - 1;
      run.caught++;
      sfx.flicker();
      toast(WISP_LINES[guide.at - 1], 2.8);
    }
  }

  // Coins
  WISP_COINS.forEach((c, i) => {
    if (!run.got.has(i) && near(c, 0.95)) {
      run.got.add(i);
      run.coins++;
      wispView.coins[i].visible = false;
      sfx.coin();
      hud();
    }
  });

  // The hidden ember, up on the tall stone.
  if (!save.embers.wisp?.secret && near(WISP_SECRET, 1.3)) {
    (save.embers.wisp ??= {}).secret = true;
    persist();
    wispView.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>Right on top of the tall old stone…', 4);
    hud();
  }

  // The lantern: once the wisp has led her to it.
  if (!run.over && guide.at === WISP_ISLANDS.length - 1 && Math.hypot(body.pos.x - WISP_LANTERN.x, body.pos.z - WISP_LANTERN.z) < 2.2) return finishRun();

  // Camera: orbits behind her, never below the ground or the water.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const d = 6.2, cp = Math.cos(cam.pitch);
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * d, cam.target.y + Math.sin(cam.pitch) * d, cam.target.z + Math.cos(cam.yaw) * cp * d);
  camera.position.y = Math.max(camera.position.y, Math.max(wispGround(camera.position.x, camera.position.z), WISP_WATER) + 0.5);
  camera.lookAt(cam.target);
}

// --- The Dust Storm (across the flats in a dust storm, lighting beacons) -------------------------
/** Which storm is being played: the Dust Storm, or the Volcano's Fog Wind (the same game, another place). */
let st = null;
function startStorm(id = 'storm') {
  $('intro').hidden = $('title').hidden = true;
  game = id;
  st = STORMS[id];
  if (place !== id) goTo(id);
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: -1, hurt: 0, over: false, cutscene: false });
  run.got.clear();
  st.view.reset();
  st.sim.reset();
  stormRespawn();
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${st.level.name}</b>`, 2.5);
}

/** At the start, or beside the last beacon she lit, facing on towards the next. */
function stormRespawn() {
  const bc = st.S.BEACONS[run.checkpoint], next = st.S.BEACONS[run.checkpoint + 1] ?? st.S.LANTERN;
  const x = bc ? bc.x - 1.6 : st.S.START.x, z = bc ? bc.z : st.S.START.z;
  body.place(x, st.S.groundAt(x, z) + 0.05, z);
  Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  const heading = bc ? Math.atan2(next.x - x, next.z - z) : st.S.START.heading;
  wren.heading = heading;
  wren.tailReady = false;
  cam.yaw = heading - Math.PI;
  cam.pitch = 0.3;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
}

function playStorm(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.1, Math.max(-0.15, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  const wish = { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y };
  if (st.sim.update(dt, run.started ? body : null) === 'moan') sfx.gust();
  stepBody(dt, wish, st.sim.world);
  st.S.keepInStorm(body.pos, body.vel);

  // The next beacon: lit as she reaches it, and where she comes back to.
  const bc = st.sim.beaconNear(body.pos);
  if (bc && !run.over) {
    st.sim.lit++;
    run.checkpoint = bc.i;
    st.view.lightBeacon(bc.i);
    sfx.checkpoint();
  }

  // Cactus: a prick, a heart, and a hop back off it.
  const k = run.hurt <= 0 && st.sim.prickedBy(body.pos);
  if (k) {
    sfx.hurt();
    flash();
    run.hearts--;
    hud();
    if (run.hearts <= 0) return outOfHearts();
    run.hurt = 1.2;
    const dx = body.pos.x - k.x, dz = body.pos.z - k.z, d = Math.hypot(dx, dz) || 1;
    body.vel.x = (dx / d) * 6;
    body.vel.z = (dz / d) * 6;
    body.vel.y = 5;
  }

  // Coins
  st.S.COINS.forEach((c, i) => {
    if (!run.got.has(i) && near({ x: c.x, y: st.S.groundAt(c.x, c.z) + c.y, z: c.z }, 0.95)) {
      run.got.add(i);
      run.coins++;
      st.view.coins[i].visible = false;
      sfx.coin();
      hud();
    }
  });

  // The hidden ember, up on the tall stack of rock.
  if (!save.embers[game]?.secret && near(st.S.SECRET, 1.3)) {
    (save.embers[game] ??= {}).secret = true;
    persist();
    st.view.hideSecret();
    sfx.ember();
    toast(`<b>A secret ember!</b>${st.secret}`, 4);
    hud();
  }

  // The lantern: once every beacon is lit.
  if (!run.over && st.sim.lit === st.S.BEACONS.length && Math.hypot(body.pos.x - st.S.LANTERN.x, body.pos.z - st.S.LANTERN.z) < 2.4) return finishRun();

  // Camera: orbits behind her, never below the ground.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  // (nearer to her if a rock is in the way, when she's tucked in behind one)
  const cp = Math.cos(cam.pitch), inRock = (x, y, z) => st.sim.world.solids.some((r) => y < r.top + 0.4 && Math.hypot(x - r.x, z - r.z) < r.r + 0.4);
  let d = 6.2;
  const at = (k) => [cam.target.x + Math.sin(cam.yaw) * cp * k, cam.target.y + Math.sin(cam.pitch) * k, cam.target.z + Math.cos(cam.yaw) * cp * k];
  for (let k = 0.5; k <= 6.2; k += 0.25) if (inRock(...at(k))) { d = Math.max(1.2, k - 0.4); break; }
  camera.position.set(...at(d));
  camera.position.y = Math.max(camera.position.y, st.S.groundAt(camera.position.x, camera.position.z) + 0.5);
  camera.lookAt(cam.target);
}

// --- The Great Eel (the swamp's boss: freeing the eel in the black pool with light) ----------------
function startEel() {
  $('intro').hidden = $('title').hidden = true;
  game = 'eel';
  if (place !== 'eel') goTo('eel');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: -1, hurt: 0, over: false, cutscene: false });
  run.got.clear();
  eelView.reset();
  eelSim.reset();
  eelRespawn();
  $('hud').hidden = false;
  hud();
  toast(`<b>${eelLevel.name}</b>`, 2.5);
}

/** On the boardwalk in the south, facing the rock. */
function eelRespawn() {
  body.place(EEL_START.x, EEL_RING.top + 0.05, EEL_START.z);
  Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  Object.assign(eelSafe, body.pos);
  wren.heading = EEL_START.heading;
  wren.tailReady = false;
  cam.yaw = EEL_START.heading - Math.PI;
  cam.pitch = 0.45;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
}
const eelSafe = { x: 0, y: 0, z: 0 }; // the last place she stood on the boardwalk

/** A strike or a wave: a heart, and a push away. Out of hearts: the whole fight again from the start. */
function eelHurt(from) {
  sfx.hurt();
  flash();
  run.hearts--;
  if (run.hearts <= 0) {
    state = 'panel';
    return setTimeout(() => fade(() => {
      run.hearts = maxHearts(save);
      run.hurt = 0;
      eelView.reset(); eelSim.reset(); // (the whole fight again, every lamp dark)
      eelRespawn();
      state = 'run';
      hud();
    }), 700);
  }
  hud();
  run.hurt = 1.3;
  const dx = body.pos.x - from.x, dz = body.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
  // (along the boardwalk, not off it: the push follows the ring)
  const r = Math.hypot(body.pos.x, body.pos.z) || 1, tx = -body.pos.z / r, tz = body.pos.x / r, along = Math.sign(dx * tx + dz * tz) || 1;
  body.vel.x = tx * along * 6;
  body.vel.z = tz * along * 6;
  body.vel.y = 4.5;
  void d;
}

function playEel(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.15, Math.max(0.05, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  stepBody(dt, { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y }, eelSim.world);
  if (body.grounded) Object.assign(eelSafe, body.pos);
  // Into the black water: straight back out onto the boardwalk.
  if (body.pos.y < EEL_WATER - 0.6) {
    sfx.splash();
    body.place(eelSafe.x, eelSafe.y + 0.05, eelSafe.z);
    Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  }

  for (const e of eelSim.update(dt, run.started && !run.over ? body : null)) {
    if ('rang' in e) { sfx.bell(e.rang, false); eelView.ring(e.rang); }
    if (e.warn) sfx.slide();
    if (e.strike) { sfx.splash(); if (e.hit && run.hurt <= 0) eelHurt(e.at); }
    if (e.wave && e.hit && run.hurt <= 0) eelHurt({ x: 0, z: 0 });
    if (e.wave && !e.hit) sfx.splash();
    if ('lit' in e) { sfx.checkpoint(); eelView.lightLamp(e.lit); }
    if (e.dive) sfx.splash();
    if (e.free) eelFreed();
  }
  if (state !== 'run') return;

  // Camera: orbits behind her.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const cp = Math.cos(cam.pitch), d = 7;
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * d, cam.target.y + Math.sin(cam.pitch) * d, cam.target.z + Math.cos(cam.yaw) * cp * d);
  camera.position.y = Math.max(camera.position.y, EEL_WATER + 0.6);
  camera.lookAt(cam.target);
}

// --- The Fog Ape: the jungle's boss, in the courtyard behind the temple ---------------------------------
function startApe() {
  $('intro').hidden = $('title').hidden = true;
  game = 'ape';
  if (place !== 'ape') goTo('ape');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: -1, hurt: 0, over: false, cutscene: false });
  run.got.clear();
  apeView.reset();
  apeSim.reset();
  apeRespawn();
  $('hud').hidden = false;
  hud();
  toast(`<b>${apeLevel.name}</b>`, 2.5);
}

/** At the south edge of the courtyard, facing the temple. */
function apeRespawn() {
  body.place(APE_START.x, 0.05, APE_START.z);
  Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  wren.heading = APE_START.heading;
  wren.tailReady = false;
  cam.yaw = APE_START.heading - Math.PI;
  cam.pitch = 0.5;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
}

/** A charge or a coconut: a heart, and a shove. Out of hearts: the whole fight again from the start. */
function apeHurt(push) {
  sfx.hurt();
  flash();
  run.hearts--;
  if (run.hearts <= 0) {
    state = 'panel';
    return setTimeout(() => fade(() => {
      run.hearts = maxHearts(save);
      run.hurt = 0;
      apeView.reset(); apeSim.reset(); // (the whole fight again, every bowl cold)
      apeRespawn();
      state = 'run';
      hud();
    }), 700);
  }
  hud();
  run.hurt = 1.3;
  body.vel.x = push.x;
  body.vel.z = push.z;
  body.vel.y = 4.5;
}

function playApe(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.15, Math.max(0.1, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  stepBody(dt, { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y }, apeSim.world);
  // (the jungle walls the courtyard in)
  const d = Math.hypot(body.pos.x, body.pos.z), max = APE_R - 0.4;
  if (d > max) { body.pos.x *= max / d; body.pos.z *= max / d; }

  for (const e of apeSim.update(dt, run.started && !run.over ? body : null)) {
    if (e.throw) sfx.swish();
    if (e.nut) {
      apeView.burst(e.at);
      sfx.splash();
      if (e.hit && run.hurt <= 0) { const dx = body.pos.x - e.at.x, dz = body.pos.z - e.at.z, dd = Math.hypot(dx, dz) || 1; apeHurt({ x: (dx / dd) * 4, z: (dz / dd) * 4 }); }
    }
    if (e.roar) sfx.rumble();
    if (e.charge) sfx.gust();
    if (e.dir !== undefined && run.hurt <= 0) {
      // (knocked aside, off its line)
      const fx = Math.sin(e.dir), fz = Math.cos(e.dir), side = Math.sign((body.pos.x - e.at.x) * fz - (body.pos.z - e.at.z) * fx) || 1;
      apeHurt({ x: fx * 4 + fz * side * 5, z: fz * 4 - fx * side * 5 });
    }
    if ('crash' in e) { sfx.land(10); }
    if ('lit' in e) { sfx.checkpoint(); apeView.lightBowl(e.lit); }
    if (e.free) apeFreed();
  }
  if (state !== 'run') return;

  // Camera: orbits behind her.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const cp = Math.cos(cam.pitch);
  // (never out among the trees: pulled in to stay over the courtyard)
  let dist = 8;
  for (; dist > 2; dist -= 0.25) if (Math.hypot(cam.target.x + Math.sin(cam.yaw) * cp * dist, cam.target.z + Math.cos(cam.yaw) * cp * dist) < APE_R + 0.5) break;
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * dist, cam.target.y + Math.sin(cam.pitch) * dist, cam.target.z + Math.cos(cam.yaw) * cp * dist);
  camera.lookAt(cam.target);
}

// --- The zones' bosses (bosses.js) ---------------------------------------------------------------
// Like the ape: lure it into a pillar, light that pillar's bowl while it sits dazed. Out of hearts,
// the whole fight starts again, every bowl cold.
function startBoss(id) {
  const { sim, view, def } = BOSS[id];
  $('intro').hidden = $('title').hidden = true;
  game = id;
  if (place !== id) goTo(id);
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: -1, hurt: 0, over: false, cutscene: false });
  run.got.clear();
  view.reset();
  sim.reset();
  bossRespawn(id);
  $('hud').hidden = false;
  hud();
  toast(`<b>${def.name}</b>`, 2.5);
}
function bossRespawn(id) {
  const s = BOSS[id].sim.a.start;
  body.place(s.x, 0.05, s.z);
  Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  wren.heading = s.heading;
  wren.tailReady = false;
  cam.yaw = s.heading - Math.PI;
  cam.pitch = 0.5;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
}
function bossHurt(id, push) {
  sfx.hurt();
  flash();
  BOSS[id].sim.drop(); // (a coal she was carrying: dropped, and out)
  run.hearts--;
  if (run.hearts <= 0) {
    state = 'panel';
    return setTimeout(() => fade(() => {
      run.hearts = maxHearts(save);
      run.hurt = 0;
      BOSS[id].view.reset(); BOSS[id].sim.reset(); // (the whole fight again, every bowl cold)
      bossRespawn(id);
      state = 'run';
      hud();
    }), 700);
  }
  hud();
  run.hurt = 1.3;
  body.vel.x = push.x;
  body.vel.z = push.z;
  body.vel.y = 4.5;
}
function playBoss(dt) {
  const id = place, { sim, view } = BOSS[id], R = sim.a.R;
  if (finale) return playFinale(dt);
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.15, Math.max(0.1, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  stepBody(dt, { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y }, sim.world);
  const d = Math.hypot(body.pos.x, body.pos.z), max = R - 0.4;
  if (d > max) { body.pos.x *= max / d; body.pos.z *= max / d; }
  const away = (at, k) => { const dx = body.pos.x - at.x, dz = body.pos.z - at.z, dd = Math.hypot(dx, dz) || 1; return { x: (dx / dd) * k, z: (dz / dd) * k }; };
  for (const e of sim.update(dt, run.started && !run.over ? body : null)) {
    if (e.throw) sfx.swish();
    if (e.stamp) sfx.land(8);
    if (e.rumble) sfx.rumble();
    if (e.shot || e.strike) {
      view.burst(e.at, !!e.strike);
      sfx.splash();
    }
    if ((e.shot || e.strike || e.wave) && e.hit && run.hurt <= 0) bossHurt(id, away(e.at, 4));
    if (e.roar) sfx.rumble();
    if (e.charge) sfx.gust();
    if (e.dir !== undefined && run.hurt <= 0) {
      const fx = Math.sin(e.dir), fz = Math.cos(e.dir), side = Math.sign((body.pos.x - e.at.x) * fz - (body.pos.z - e.at.z) * fx) || 1;
      bossHurt(id, { x: fx * 4 + fz * side * 5, z: fz * 4 - fx * side * 5 });
    }
    if ('crash' in e) sfx.land(10);
    if (e.pick) sfx.coin();
    if (e.look) sfx.swish();
    if ('lit' in e) { sfx.checkpoint(); view.lightBowl(e.lit); }
    if (e.stomp) { body.vel.y = 9; sfx.jump(); } // (a bounce off its back)
    if (e.free) bossFreed(id);
  }
  if (state !== 'run') return;
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const cp = Math.cos(cam.pitch);
  let dist = 8;
  for (; dist > 2; dist -= 0.25) if (Math.hypot(cam.target.x + Math.sin(cam.yaw) * cp * dist, cam.target.z + Math.cos(cam.yaw) * cp * dist) < R + 0.5) break;
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * dist, cam.target.y + Math.sin(cam.pitch) * dist, cam.target.z + Math.cos(cam.yaw) * cp * dist);
  camera.lookAt(cam.target);
}
/** The third bowl: the fog lets go, and the creature gives back something of Hazel's. */
function bossFreed(id) {
  const { def, view } = BOSS[id];
  if (def.last) return startFinale();
  run.over = true;
  save[def.freedKey] = true;
  persist();
  sfx.ember();
  view.lightFinish();
  setTimeout(() => toast(`<b>The fog lets go</b>${def.freed}`, 5.5), 900);
  setTimeout(() => { sfx.swish(); toast(`<b>A gift</b>${def.gift}`, 8); }, 7000);
  setTimeout(() => fade(() => backToMeadow()), 14500);
}

// --- The ending ---------------------------------------------------------------------------------
// The last bowl lit at the crater's edge: the fog lets Hazel go, every ember Wren carries goes into
// the First Flame, Flicker flies into it and comes back bigger and brighter, and a wave of light
// rolls south over the whole world. Then morning. It plays in the boss's arena, as a little film.
const STORY_LANDS = () => [['The Meadow', GAMES], ['The Swamp', FEN_GAMES], ['The Jungle', JUNGLE_GAMES], ['The Misty Falls', FALLS_GAMES], ['The Badlands', BAD_GAMES], ['The Echoing Canyon', CANYON_GAMES], ['The Gloomwood', FOREST_GAMES], ['The Mountains', MOUNTAIN.GAMES], ['The Snowfields', SNOW.GAMES], ['The Volcano', VOLCANO.GAMES]];
let finale = null; // { t, done: Set, motes: [...], wave } while the ending plays
const FINALE_BEATS = [
  [0.8, () => toast('<b>The fog lets go</b>The great shape of fog tears apart, and streams away into the sky. The cold light in its heart flickers, and goes out.', 5.5)],
  [7, () => toast('<b>Grandma Hazel</b>The fog slips off her shoulders like an old shawl. She lifts her head, and blinks, and looks across at Wren. “Wren? My Wren? Oh, love. You came all this way.”', 6.5)],
  [14, () => toast('“The First Flame,” Hazel says. “It lit every lantern there ever was. When it began to fail, the fog came down from the north. I’ve kept it alive as long as I could.”', 6.5)],
  [21, () => { toast('Wren lifts her lantern. Every ember she has found, from the Meadow to the snow, rises out of it, one after another, and drifts into the hearth.', 6); sfx.swish(); }],
  [28, () => { toast('And then Flicker leaves her side, and flies straight into the flame.', 4.5); sfx.swish(); }],
  [33, () => { toast('<b>The First Flame</b>It roars up, taller than a house, gold and white. And out of it, bright as a star, Flicker comes back: bigger, and brighter, and warm as summer.', 6.5); sfx.ember(); }],
  [40, () => { toast('A wave of light rolls out from the crater, south, over the snow and the mountains, the canyon and the forest, the swamp and the Meadow. Every lantern in the world flares up at once. The fog thins, and lifts, and is gone.', 7.5); sfx.gate(); }],
  [48, () => toast('And over the edge of the world, for the first time in a long, long time, the sun comes up.', 5.5)],
  [54.5, () => endCard()],
];
function startFinale() {
  const { view } = BOSS.heart;
  run.over = true;
  save.heartFreed = true;
  persist();
  sfx.ember();
  finale = { t: 0, done: new Set(), motes: [], wave: null };
  $('hud').hidden = true;
  // (the embers she carries: one little light for each, up to forty)
  const n = Math.min(40, Math.max(6, emberCount(save)));
  for (let i = 0; i < n; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,210,120,1)', 'rgba(255,120,30,0)'), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    m.scale.setScalar(0.5); m.visible = false; view.scene.add(m);
    finale.motes.push(m);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.35, 6, 64).rotateX(Math.PI / 2), glow('#ffd080', 3));
  ring.visible = false; view.scene.add(ring);
  finale.wave = ring;
}
function playFinale(dt) {
  const { sim, view } = BOSS.heart, x = view.extra, L = sim.a.lantern, f = finale;
  f.t += dt;
  const t = f.t, clamp = (v) => Math.min(1, Math.max(0, v));
  sim.update(dt, null);
  stepBody(dt, { x: 0, z: 0 }, sim.world);
  for (const [at, fn] of FINALE_BEATS) if (t >= at && !f.done.has(at)) { f.done.add(at); fn(); }
  // Hazel: the fog leaves her, and she stands.
  x.hazel.fog(1 - clamp((t - 3) / 3));
  x.hazel.kneel(1 - smooth(clamp((t - 9) / 2.5)));
  // Wren walks up to the hearth.
  if (t > 4 && t < 12) {
    const to = { x: L.x - 1.2, z: L.z + 3.4 }, dx = to.x - body.pos.x, dz = to.z - body.pos.z, d = Math.hypot(dx, dz);
    const v = Math.max(2.5, d / Math.max(0.5, 11 - t)); // (however far off she was)
    if (d > 0.2) { body.pos.x += (dx / d) * Math.min(d, dt * v); body.pos.z += (dz / d) * Math.min(d, dt * v); wren.heading = Math.atan2(dx, dz); }
  } else if (t >= 12) wren.heading += (Math.atan2(L.x - body.pos.x, L.z - body.pos.z) - wren.heading) * Math.min(1, dt * 3);
  // The embers rise from her lantern, one by one, and arc into the hearth; the flame grows with each.
  const flameTop = new THREE.Vector3(L.x, 1.6, L.z);
  f.motes.forEach((m, i) => {
    const s0 = 21.5 + i * (5 / f.motes.length), k = (t - s0) / 1.6;
    m.visible = k > 0 && k < 1;
    if (!m.visible) return;
    const from = new THREE.Vector3(body.pos.x, body.pos.y + 1.2, body.pos.z);
    m.position.lerpVectors(from, flameTop, k);
    m.position.y += Math.sin(k * Math.PI) * 2.2;
  });
  let size = 0.05 + 0.35 * clamp((t - 21.5) / 6.6);
  // Flicker: into the flame, and out again, bigger and brighter.
  if (t > 28 && t < 31) {
    flicker.wait = 1;
    flicker.pos.lerp(new THREE.Vector3(L.x, 1.8, L.z), Math.min(1, dt * 3));
    flicker.mesh.scale.setScalar(FLICKER_SIZE * (1 - clamp((t - 29.6) / 0.6)));
  } else if (t >= 31 && t < 33.5) { flicker.wait = 1; flicker.mesh.scale.setScalar(0.001); }
  else if (t >= 33.5 && t < 36) {
    flicker.wait = 1;
    const k = clamp((t - 33.5) / 2.5);
    flicker.pos.lerpVectors(new THREE.Vector3(L.x, 3.6, L.z), new THREE.Vector3(body.pos.x + 0.7, body.pos.y + 1.9, body.pos.z), smooth(k));
    flicker.mesh.scale.setScalar(FLICKER_SIZE * BRIGHT * smooth(clamp(k * 2)));
    if (!save.flickerBright) { save.flickerBright = true; persist(); }
  }
  if (t > 31) size = 0.4 + 0.6 * smooth(clamp((t - 31) / 2.5));
  x.flame.size(size);
  // The wave of light, rolling out south from the hearth; then morning.
  const w = f.wave;
  w.visible = t > 40 && t < 47;
  if (w.visible) { const r = (t - 40) * 22; w.position.set(L.x, 0.6, L.z); w.scale.setScalar(Math.max(0.1, r)); w.material.opacity = 1 - (t - 40) / 7; }
  if (t > 40) {
    const k = smooth(clamp((t - 41) / 9)), sc = view.scene;
    sc.fog.density = 0.03 * (1 - k) + 0.006 * k;
    sc.fog.color.lerpColors(new THREE.Color('#7a7076'), new THREE.Color('#f2cfa6'), k);
    sc.background.copy(sc.fog.color);
    view.sun.intensity = 1.1 + k * 1.4;
    view.sun.color.lerpColors(new THREE.Color('#ffc8a0'), new THREE.Color('#fff0d8'), k);
  }
  // The camera: low, beside her, looking at the hearth; drawing back and up as the light goes out.
  // (inside the ring of columns, so none of them comes between)
  const back = smooth(clamp((t - 38) / 10)), turn = Math.sin(t * 0.06) * 1.2;
  const want = new THREE.Vector3(L.x + 1.2 + turn, 1.9 + back * 8, L.z + 7 + back * 9);
  camera.position.lerp(want, 1 - Math.exp(-dt * 1.5));
  cam.look.lerp(new THREE.Vector3(L.x + 0.4, 1.2 + back * 1.8, L.z + 1.2 - back), 1 - Math.exp(-dt * 2));
  camera.lookAt(cam.look);
}
const BRIGHT = 1.6; // how much bigger Flicker is, once she's been into the First Flame

/** One of the endings: a card over the morning. */
function talkPanel({ kicker, title, text, go, back = null, rows = null, end = false }, onGo, onBack) {
  state = 'panel';
  input.unlock();
  input.reset();
  $('toast').hidden = true;
  $('talk').classList.toggle('end', end);
  $('k-kicker').textContent = kicker;
  $('k-title').textContent = title;
  $('k-text').innerHTML = text;
  $('k-tally').innerHTML = rows ?? '';
  $('k-go').textContent = go;
  $('k-back').hidden = !back;
  $('k-back').textContent = back ?? '';
  talkGo = onGo; talkBack = onBack;
  $('talk').hidden = false;
  $('k-go').focus({ preventScroll: true });
  $('talk').scrollTop = 0;
}
let talkGo = null, talkBack = null;
$('k-go').addEventListener('click', () => { $('talk').hidden = true; talkGo?.(); });
$('k-back').addEventListener('click', () => { $('talk').hidden = true; talkBack?.(); });
function tallyRows(t) {
  const row = (r, cls = '') => `<tr class="${cls}"><td>${r.name}</td><td>${r.embers} / ${r.of}</td><td>${r.secrets} / ${r.ofSecrets}</td></tr>`;
  return `<tr><th></th><th>Embers</th><th>Secret</th></tr>${t.rows.map((r) => row(r, r.embers === r.of && r.secrets === r.ofSecrets ? 'done' : '')).join('')}${row({ name: 'In all', ...t }, 'sum')}`;
}
function endCard() {
  const t = tally(save, STORY_LANDS());
  talkPanel({
    kicker: 'The end', title: 'Morning', end: true,
    text: 'Grandma Hazel is safe. The First Flame burns again, and every lantern in the world is lit.<br>The fog is gone, and the sun is up.<br><span class="sign">The Last Lamplighter</span>',
    rows: tallyRows(t), go: 'Carry on',
  }, () => fade(() => { finale = null; backFromBoss('heart'); }));
}

// Afterwards, Hazel waits by the First Flame on the Volcano's tor. Talk to her, and she looks over
// what Wren has found; bring her every ember, or every secret one, and there's more to the story.
function openHazel() {
  const t = tally(save, STORY_LANDS());
  const next = t.allEmbers && !save.endEmbers ? 'embers' : t.allSecrets && !save.endSecrets ? 'secrets' : null;
  const said = next ? '“Oh, Wren. Is that what I think it is? Show me.”'
    : save.endEmbers && save.endSecrets ? '“Every ember, and every hidden one too. I don’t think there’s a lamplighter alive who has done what you’ve done, love.”'
    : !t.allEmbers ? '“There you are, love. Sit with me by the fire a while. There are still embers out there in the old places, you know. Bring them here when you find them.”'
    : '“There are more embers still, love. Little hidden ones, tucked away high up where nobody looks. Bring those to the flame when you find them.”';
  talkPanel({ kicker: 'By the First Flame', title: 'Grandma Hazel', text: said, rows: tallyRows(t), go: next ? 'Give her the embers' : 'Thank you, Grandma', back: next ? 'Not yet' : null },
    () => { if (next) ending(next); else leaveHazel(); }, leaveHazel);
}
function leaveHazel() {
  state = 'meadow';
  const l = LANDS.volcano, hx = l.O.x + VOLCANO.TOR.x + HAZEL_AT.x, hz = l.O.z + VOLCANO.TOR.z + HAZEL_AT.z, dx = body.pos.x - hx, dz = body.pos.z - hz, d = Math.hypot(dx, dz) || 1;
  body.vel.x = (dx / d) * 4; body.vel.z = (dz / d) * 4;
}
/** The two more endings: every ember, and every secret ember. */
function ending(which) {
  const embers = which === 'embers';
  save[embers ? 'endEmbers' : 'endSecrets'] = true;
  persist();
  sfx.ember();
  const f = LANDS.volcano.view.first;
  f?.size(embers ? 1.35 : 1.15);
  toast(embers ? 'Wren tips her lantern, and every last ember pours out into the First Flame. It burns up gold, and white, and higher than ever.' : 'One by one, the hidden embers drift up out of Wren’s lantern. They don’t go into the flame. They hang over the crater, and then they set off north, like a line of little stars.', 6);
  setTimeout(() => talkPanel(embers ? {
    kicker: 'Another ending', title: 'The Lamplighter',
    text: 'Hazel takes the old brass key from round her neck, the one that opens every lantern in the world, and puts it in Wren’s hand. “It was my grandmother’s, and her grandmother’s before that. I think it’s yours now, love.”<br>“You’re the lamplighter now.”',
    go: 'Carry on',
  } : {
    kicker: 'Another ending', title: 'Beyond the North',
    text: 'Hazel watches the little lights go, a long way north, over the edge of the crater and on into the dark, where the fog came from. “There are more lanterns out there,” she says softly. “Ones nobody has lit in a hundred years.”<br>She squeezes Wren’s hand. “Not today, though. Today, we go home.”',
    go: 'Carry on',
  }, () => { state = 'meadow'; leaveHazel(); }), 6500);
}

/** Back by the zone's great lantern, which blazes now. */
function backFromBoss(id) {
  const { def } = BOSS[id], l = LANDS[def.zone];
  if (!l) {
    goTo('meadow');
    placeInMeadow(MEADOW_LANTERN.x + 3, MEADOW_LANTERN.z + 3, Math.atan2(-3, -3));
  } else {
    goTo(def.zone);
    const x = l.O.x + l.bossAt.x + 1.6, z = l.O.z + l.bossAt.z;
    body.place(x, l.bossAt.y + 0.6, z);
    Object.assign(body.vel, { x: 0, y: 0, z: 0 });
    wren.heading = -Math.PI / 2;
    cam.yaw = Math.PI / 2;
    cam.target.set(x, body.pos.y + 1.3, z);
    l.view.setProgress(save);
    Object.assign(landSafe, body.pos);
  }
  nearLand = id;
  nearGame = id;
  state = 'meadow';
  $('hud').hidden = false;
  showProgress();
  hud();
  if (save[def.freedKey] && !def.last) setTimeout(() => toast(`<b>${l ? l.name + '’s' : 'The Meadow’s'} great lantern blazes</b>The last of the fog rolls away north.`, 5), 600);
}

/** The third bowl: the fog pours off the ape, it sits, warm brown again, and gives Wren something of Hazel's. */
function apeFreed() {
  run.over = true;
  save.apeFreed = true;
  persist();
  sfx.ember();
  apeView.lightFinish();
  setTimeout(() => toast('<b>The fog lets go</b>It pours off the great ape in rags and is gone. The ape blinks, sits back on the flagstones, and looks at Wren with soft brown eyes.', 5.5), 900);
  setTimeout(() => {
    sfx.swish();
    toast('<b>A gift</b>The ape reaches into the ferns and holds something out to her: a long scarf, knitted in moss green, snagged with twigs. Grandma Hazel’s. She came this way.', 6.5, true);
  }, 7000);
  setTimeout(() => fade(() => backToMeadow()), 14500);
}

/** Back on top of the jungle's temple, by the great lantern, which blazes now if the ape is free. */
function backToJungleLantern() {
  enterJungle();
  jungle.setProgress(save);
  const x = JUNGLE_O.x + JUNGLE_TEMPLE.x + 1.8, z = JUNGLE_O.z + JUNGLE_TEMPLE.z;
  body.place(x, groundHeight(x, z) + JUNGLE_TEMPLE.tiers.length * JUNGLE_TEMPLE.rise + 0.6, z); // (on the temple's top: she drops onto it)
  wren.heading = -Math.PI / 2; // (facing the lantern, west)
  cam.yaw = Math.PI / 2;
  cam.target.set(x, body.pos.y + 1.3, z);
  nearJungle = save.apeFreed ? null : 'ape';
  state = 'meadow';
  $('hud').hidden = false;
  showProgress();
  hud();
  if (save.apeFreed) setTimeout(() => toast('<b>The jungle’s great lantern is lit!</b>It blazes up over the treetops, and the last of the fog rolls away north.', 5), 600);
}

/** The third lamp: the fog bursts off it, the eel shines silver and slips away, the great lantern lights, and something of Hazel's comes up out of the water. */
function eelFreed() {
  run.over = true;
  save.eelFreed = true;
  persist();
  sfx.ember();
  eelView.lightFinish();
  setTimeout(() => toast('<b>The fog breaks</b>It streams off the eel in rags and is gone. Silver now, the old eel turns once round the pool, slow and calm, and slips away into the deep.', 5.5), 900);
  setTimeout(() => {
    sfx.swish();
    toast('<b>Something in the water</b>Floating up where the eel went down: a pair of round spectacles, wire-rimmed, one lens cracked. Grandma Hazel’s. She was here.', 6, true);
  }, 7000);
  setTimeout(() => fade(() => backToMeadow()), 13500);
}

/** Back in the swamp, out from the great lantern, which blazes now if the eel is free. */
function backToGreatLantern() {
  enterFen();
  fen.setGreat(!!save.eelFreed);
  const v = FEN_ISLANDS.village, lx = v.x, lz = v.z + 5, { x, z } = fenToWorld({ x: lx, z: lz });
  body.place(x, fenGround(lx, lz) + 0.05, z);
  wren.heading = Math.PI; // (facing the lantern, north)
  cam.yaw = 0;
  cam.target.set(x, body.pos.y + 1.3, z);
  Object.assign(fenSafe, body.pos);
  nearFen = save.eelFreed ? null : 'eel';
  state = 'meadow';
  $('hud').hidden = false;
  showProgress();
  hud();
  if (save.eelFreed) setTimeout(() => toast('<b>The swamp’s great lantern is lit!</b>It blazes up over the swamp, and the last of the fog rolls away north.', 5), 600);
}

// --- The Echo Stones (chambers of ringing stones in a slot canyon) ------------------------------
function startEcho() {
  $('intro').hidden = $('title').hidden = true;
  game = 'echo';
  if (place !== 'echo') goTo('echo');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: -1, hurt: 0, over: false, cutscene: false });
  run.got.clear();
  echoView.reset();
  echoSim.reset();
  body.place(ECHO_START.x, 0.05, ECHO_START.z);
  Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  wren.heading = ECHO_START.heading;
  wren.tailReady = false;
  cam.yaw = ECHO_START.heading - Math.PI;
  cam.pitch = 0.32;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${echoLevel.name}</b>`, 2.5);
}

function playEcho(dt) {
  const [lx, ly] = input.takeLook();
  cam.yaw -= lx;
  cam.pitch = Math.min(1.1, Math.max(-0.15, cam.pitch + ly));
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  stepBody(dt, { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y }, echoSim.world);
  keepInEcho(body.pos, body.vel);

  // The stones: ringing, a wrong one cracking (a heart), a slab sinking.
  for (const e of echoSim.update(dt, body)) {
    if ('ring' in e) sfx.chime(e.ring);
    if ('open' in e) { sfx.lever(); sfx.checkpoint(); }
    if ('wrong' in e) {
      sfx.crack();
      sfx.hurt();
      flash();
      run.hearts--;
      hud();
      if (run.hearts <= 0) return outOfHearts();
    }
  }

  // Coins
  ECHO_COINS.forEach((c, i) => {
    if (!run.got.has(i) && near({ x: c.x, y: c.y, z: c.z }, 0.95)) {
      run.got.add(i);
      run.coins++;
      echoView.coins[i].visible = false;
      sfx.coin();
      hud();
    }
  });

  // The hidden ember, in the hollow on top of the column of rock.
  if (!save.embers.echo?.secret && near(ECHO_SECRET, 1.3)) {
    (save.embers.echo ??= {}).secret = true;
    persist();
    echoView.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>In a hollow on top of a column of rock…', 4);
    hud();
  }

  // The lantern, past the last chamber.
  if (!run.over && echoSim.phase === 'done' && Math.hypot(body.pos.x - ECHO_LANTERN.x, body.pos.z - (ECHO_LANTERN.z - 1.5)) < 2.6) return finishRun();

  // Camera: orbits behind her, nearer if a wall is in the way.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const cp = Math.cos(cam.pitch);
  const at = (k) => [cam.target.x + Math.sin(cam.yaw) * cp * k, cam.target.y + Math.sin(cam.pitch) * k, cam.target.z + Math.cos(cam.yaw) * cp * k];
  let d = 6;
  for (let k = 0.5; k <= 6; k += 0.25) { const [x, , z] = at(k); if (!echoInside(x, z, 0.3)) { d = Math.max(1.2, k - 0.3); break; } }
  camera.position.set(...at(d));
  camera.position.y = Math.max(camera.position.y, 0.5);
  camera.lookAt(cam.target);
}

// --- The Thorn Maze (three lamp stones, wraiths, the lantern in the middle) -----------------------
function startMaze() {
  $('intro').hidden = $('title').hidden = true;
  game = 'maze';
  if (place !== 'maze') goTo('maze');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), checkpoint: -1, hurt: 0, over: false, cutscene: false });
  run.got.clear();
  mazeView.reset();
  mazeSim.reset();
  body.place(MAZE_START.x, 0.05, MAZE_START.z);
  Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  wren.heading = MAZE_START.heading;
  wren.tailReady = false;
  cam.yaw = MAZE_CAM.yaw;
  cam.pitch = MAZE_CAM.pitch;
  cam.target.set(body.pos.x, body.pos.y + 1.3, body.pos.z);
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(`<b>${mazeLevel.name}</b>`, 2.5);
}

/** The Thorn Maze's camera: fixed, high over Wren, looking nearly straight down. */
const MAZE_CAM = { yaw: 0, pitch: 1.4, dist: 21 };

function playMaze(dt) {
  input.takeLook(); // (the camera is fixed, looking down: up is always the same way)
  cam.yaw = MAZE_CAM.yaw;
  cam.pitch = MAZE_CAM.pitch;
  const m = input.move(), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!run.started && (m.x || m.y || body.held)) run.started = true;
  if (run.started && !run.over) run.time += dt;
  run.hurt = Math.max(0, run.hurt - dt);
  stepBody(dt, { x: cy * m.x - sy * m.y, z: -sy * m.x - cy * m.y }, mazeSim.world);
  keepInMaze(body.pos, body.vel);

  const e = mazeSim.update(dt, run.started ? body : null);
  if ('lit' in e) sfx.checkpoint();
  // A thick wraith: a heart, and a push back out of it.
  if (e.hurt && run.hurt <= 0) {
    sfx.hurt();
    flash();
    run.hearts--;
    hud();
    if (run.hearts <= 0) return outOfHearts();
    run.hurt = 1.4;
    const dx = body.pos.x - e.hurt.x, dz = body.pos.z - e.hurt.z, d = Math.hypot(dx, dz) || 1;
    body.vel.x = (dx / d) * 7;
    body.vel.z = (dz / d) * 7;
    body.vel.y = 4;
  }

  MAZE_COINS.forEach((c, i) => {
    if (!run.got.has(i) && near({ x: c.x, y: c.y, z: c.z }, 0.95)) {
      run.got.add(i);
      run.coins++;
      mazeView.coins[i].visible = false;
      sfx.coin();
      hud();
    }
  });

  if (!save.embers.maze?.secret && near(MAZE_SECRET, 1.3)) {
    (save.embers.maze ??= {}).secret = true;
    persist();
    mazeView.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>On a column of rock, deep in the thorns…', 4);
    hud();
  }

  if (!run.over && mazeSim.allLit && Math.hypot(body.pos.x - MAZE_LANTERN.x, body.pos.z - MAZE_LANTERN.z) < 2.6) return finishRun();

  // Camera: high above her, looking almost straight down, always the same way up.
  cam.target.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.3, body.pos.z), 1 - Math.exp(-dt * 10));
  const cp = Math.cos(cam.pitch), d = MAZE_CAM.dist;
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * cp * d, cam.target.y + Math.sin(cam.pitch) * d, cam.target.z + Math.cos(cam.yaw) * cp * d);
  camera.lookAt(cam.target);
}

// --- The Ferry Race (poling a raft down a winding channel) ------------------------------------
function startFerry() {
  $('intro').hidden = $('title').hidden = true;
  game = 'ferry';
  if (place !== 'ferry') goTo('ferry');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: false, coins: 0, hearts: maxHearts(save), hurt: 0, over: false, cutscene: false, push: 0 });
  ferry.reset();
  ferrySim.reset();
  syncRaft();
  wren.tailReady = false;
  cam.yaw = ferrySim.yaw;
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast(input.touch
    ? '<b>The Ferry Race</b>Push the stick up to pole, left and right to steer. Tap Jump for the high coins!'
    : '<b>The Ferry Race</b>Up (W) to pole, left and right (A, D) to steer, Space to jump for the high coins!', 4.5);
}

/** Wren stands on the raft (and hops up off it). */
function syncRaft() {
  Object.assign(body.pos, { x: ferrySim.x, y: ferrySim.feet, z: ferrySim.z });
  Object.assign(body.vel, { x: 0, y: ferrySim.vy, z: 0 });
  body.grounded = ferrySim.hop === 0;
  wren.heading = ferrySim.yaw + Math.PI;
}

function playFerry(dt) {
  input.takeLook();
  const m = input.move();
  run.push = m.y;
  if (!run.started && (m.x || m.y)) run.started = true;
  if (run.started) {
    leftover += dt;
    while (leftover >= STEP && state === 'run') {
      leftover -= STEP;
      run.time += STEP;
      ferryEvents(ferrySim.update(STEP, m.y, -m.x));
    }
  }
  run.hurt = ferrySim.safe;
  syncRaft();

  // Camera: behind the raft and above, turning to follow it.
  cam.yaw += Math.atan2(Math.sin(ferrySim.yaw - cam.yaw), Math.cos(ferrySim.yaw - cam.yaw)) * (1 - Math.exp(-dt * 2.2));
  const [bx, bz] = turn(cam.yaw, 0, 8.5), [fx, fz] = turn(cam.yaw, 0, -7);
  const want = new THREE.Vector3(ferrySim.x + bx, 4.4, ferrySim.z + bz);
  camera.position.lerp(want, 1 - Math.exp(-dt * 6));
  camera.lookAt(ferrySim.x + fx, 0.8, ferrySim.z + fz);
}

function ferryEvents(e) {
  for (const id of e.coins ?? []) { run.coins++; ferry.coins[id].visible = false; sfx.coin(); hud(); }
  if (e.bump) sfx.land(e.bump * 2);
  if (e.landed > 3) { sfx.land(e.landed); wren.land(e.landed); }
  if (e.hit) {
    sfx.hurt();
    flash();
    run.hearts--;
    hud();
    if (run.hearts <= 0) return outOfHearts();
  }
  // The hidden ember (out of reach for now).
  const s = river.secret;
  if (!save.embers.ferry?.secret && Math.hypot(ferrySim.x - s.x, ferrySim.z - s.z) < 1.5 && Math.abs(ferrySim.feet + 0.9 - s.y) < 1.2) {
    (save.embers.ferry ??= {}).secret = true;
    persist();
    ferry.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>High on the rock above the channel…', 4);
    hud();
  }
  if (e.finished && !run.over) finishRun();
}

// --- The Rumbling Cave (a three-lane run) ---------------------------------------------
function startDash(id = game) {
  $('intro').hidden = $('title').hidden = true;
  game = id;
  rn = RUNS[id];
  if (place !== id) goTo(id);
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: true, coins: 0, hearts: maxHearts(save), hurt: 0, over: false, intro: 1.8 });
  rn.view.reset();
  rn.sim.reset();
  syncBody();
  wren.heading = Math.PI;
  wren.tailReady = false;
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  rn.caught();
  toast(rn.go, 1.6, true);
}

/** Wren's model follows the run's simulation. */
/** Where a point of a run is drawn (the mine's rails wind; the others run straight). */
const runAt = (x, y, z) => { const [X, Z, yaw] = rn.view.bend ? rn.view.bend(x, z) : [x, z, 0]; return Object.assign(new THREE.Vector3(X, y, Z), { yaw }); };

function syncBody() {
  const p = runAt(rn.sim.x, rn.sim.y, rn.sim.z), v = run.intro > 0 ? 0 : rn.sim.speed;
  Object.assign(body.pos, { x: p.x, y: p.y, z: p.z });
  Object.assign(body.vel, { x: -Math.sin(p.yaw) * v, y: rn.sim.vy, z: -Math.cos(p.yaw) * v });
  body.grounded = rn.sim.grounded;
}

function playDash(dt) {
  run.intro = Math.max(0, run.intro - dt);
  run.hurt = Math.max(0, run.hurt - dt);
  input.takeLook(); // (lanes come from onKey and onLane, one step per press, swipe or tap)
  if (run.intro <= 0) {
    leftover += dt;
    while (leftover >= STEP && state === 'run') {
      leftover -= STEP;
      dashEvents(rn.sim.update(STEP));
    }
    run.time = rn.sim.time;
  }
  syncBody();

  // Camera: behind and above. At the start it looks back at what is coming.
  const x = rn.sim.x, y = rn.sim.y, z = rn.sim.z, k = smooth(Math.min(1, run.intro / 1.2));
  // (half her height on an ordinary jump; up the secret's perches, all of it)
  run.camY = (run.camY ?? 0) + ((y < 2.5 ? y * 0.5 : 1.25 + (y - 2.5)) - (run.camY ?? 0)) * Math.min(1, dt * 5);
  const cy = run.camY;
  const behind = runAt(x * 0.55, 3.6 + cy, z + 6.3), back = runAt(1.6, 2.0, z - 5.5);
  const want = behind.lerp(back, k);
  camera.position.lerp(want, run.intro > 1.2 ? 1 : 1 - Math.exp(-dt * 8));
  const look = runAt(x * 0.6, 1.2 + cy, z - 6).lerp(runAt(0, 1.8, z + 5), k);
  const close = Math.max(0, 5 - rn.sim.gap) * 0.05;
  camera.position.x += (Math.random() - 0.5) * close;
  camera.position.y += (Math.random() - 0.5) * close;
  camera.lookAt(look);

  const closeness = Math.min(1, Math.max(0, (rn.sim.cfg.gap + 1 - rn.sim.gap) / (rn.sim.cfg.gap + 1 - rn.sim.cfg.caught)));
  $('rumble').querySelector('b').style.width = `${15 + closeness * 85}%`;
  $('rumble').classList.toggle('close', rn.sim.gap < 5);
}

function dashEvents(e) {
  if (e.jumped) sfx.jump();
  if (e.landed > 3) { sfx.land(e.landed); wren.land(e.landed); }
  for (const i of e.coin ?? []) { run.coins++; rn.view.coins[i].visible = false; sfx.coin(); hud(); }
  if (e.boost) sfx.boost();
  if (e.hurt) dashHurt(sfx.hurt);
  if (e.fell) dashHurt(sfx.fall);
  if (e.caught) { rn.caught(); flash(); dashRestart(); }
  // The hidden ember (out of reach for now).
  const s = rn.dash.secret;
  if (!save.embers[game]?.secret && Math.abs(rn.sim.x - s.x) < 1 && Math.abs(rn.sim.z - s.z) < 1 && Math.abs(rn.sim.y + 0.7 - s.y) < 1.3) {
    (save.embers[game] ??= {}).secret = true;
    persist();
    rn.view.hideSecret();
    sfx.ember();
    toast(`<b>A secret ember!</b>${rn.secret}`, 4);
    hud();
  }
  if (e.finished) finishRun();
}

function dashHurt(sound) {
  sound();
  flash();
  run.hearts--;
  run.hurt = rn.sim.cfg.safe;
  hud();
  if (run.hearts <= 0) dashRestart();
}

/** Caught by the boulder, or out of hearts: a short beat, then the run starts again. */
function dashRestart() {
  if (state !== 'run') return;
  state = 'panel';
  setTimeout(() => fade(() => startDash(game)), 700);
}

// --- The Runaway Mine: seen from the side, in a cart that won't stop ---------------------------------
function startMine() {
  $('intro').hidden = $('title').hidden = true;
  game = 'mine';
  if (place !== 'mine') goTo('mine');
  state = 'run';
  paused = false;
  Object.assign(run, { time: 0, started: true, coins: 0, hearts: maxHearts(save), hurt: 0, over: false, intro: 1.2, wait: 0 });
  run.got.clear();
  mine.reset();
  mineSim.reset();
  // (in the cart, just the one leap: no Boots, no glide)
  wren.heading = Math.PI / 2; // (facing along the rails, to the right)
  wren.tailReady = false;
  cam.target.set(mineSim.x + 3, mineSim.y + 1.6, 0);
  syncMineBody();
  $('hud').hidden = false;
  $('timer').classList.remove('fast');
  $('timer').textContent = formatTime(0);
  hud();
  toast('<b>Hold tight!</b>', 1.4, true);
}

/** Wren stands in the cart. */
function syncMineBody() {
  Object.assign(body.pos, { x: mineSim.x, y: mineSim.y + 0.31, z: 0 });
  Object.assign(body.vel, { x: 0, y: 0, z: 0 });
  body.grounded = true;
  wren.heading = Math.PI / 2;
}

function playMine(dt) {
  input.takeLook();
  run.intro = Math.max(0, run.intro - dt);
  run.hurt = Math.max(0, run.hurt - dt);
  const steer = Math.max(-1, Math.min(1, input.move().x));
  if (run.wait > 0) {
    // After a fall: a moment, then back at the last lantern.
    if ((run.wait -= dt) <= 0) { mineSim.place(mineSim.cp); cam.target.set(mineSim.x + 3, mineSim.y + 1.6, 0); }
  } else if (run.intro <= 0) {
    leftover += dt;
    while (leftover >= STEP && state === 'run' && run.wait <= 0) {
      leftover -= STEP;
      for (const e of mineSim.update(STEP, steer)) mineEvent(e);
    }
    if (!run.over) run.time += dt;
  }
  if (state !== 'run' && !run.over) return;
  syncMineBody();

  // Camera: off to the front, looking across at the cart, a little ahead of it.
  const k = 1 - Math.exp(-dt * 5), wantY = mineSim.y + 1.6;
  cam.target.x += (mineSim.x + 3.2 + (mineSim.v - 8) * 0.25 - cam.target.x) * Math.min(1, k * 2);
  cam.target.y += (wantY - cam.target.y) * (mineSim.grounded ? k : k * 0.5);
  camera.position.set(cam.target.x, cam.target.y + 1.4, 13);
  camera.lookAt(cam.target.x, cam.target.y, 0);
}

function mineEvent(e) {
  if (e.jump) sfx.jump();
  if (e.land) sfx.land(4);
  if (e.boost) sfx.boost();
  if ('coin' in e) { run.coins++; mine.coins[e.coin].visible = false; sfx.coin(); hud(); }
  if (e.hit) mineHurt(sfx.hurt);
  if (e.fell) { mineHurt(sfx.fall); if (run.hearts > 0) run.wait = 0.9; }
  if ('checkpoint' in e) { sfx.checkpoint(); mine.lightCheckpoint(e.checkpoint); }
  if (e.secret && !save.embers.mine?.secret) {
    (save.embers.mine ??= {}).secret = true;
    persist();
    mine.hideSecret();
    sfx.ember();
    toast('<b>A secret ember!</b>High in the roof of the old workings, on a rail no cart has run on for years.', 4);
    hud();
  }
  if (e.finish) finishRun();
}

function mineHurt(sound) {
  sound();
  flash();
  run.hearts--;
  run.hurt = 1.2;
  hud();
  if (run.hearts <= 0) outOfHearts();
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
$('p-restart').addEventListener('click', () => { resume(); fade(PLAY[game].start); });
$('p-leave').addEventListener('click', () => { resume(); state = 'panel'; fade(backToMeadow); });
$('p-title-screen').addEventListener('click', () => { resume(); fade(showTitle); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// --- Loop ----------------------------------------------------------------------
/**
 * The Meadow and the Fen are one world. As the camera goes north along the causeway the air and light
 * turn to the Fen's, and whichever land is far behind is not drawn.
 */
function updateHub(dt) {
  const { x, z } = camera.position, open = !!save.gateOpen;
  // West, through the West Gate, into the jungle; north, along the causeway, into the swamp.
  // (far out west, past the Meadow's edge, it is the jungle's air whatever the way north or south)
  const wj = save.westOpen ? smooth(Math.min(1, Math.max(0, (WEST_FROM - x) / (WEST_FROM - WEST_TO)))) * smooth(Math.min(1, Math.max(0, (-28 - z) / 6, (-70 - x) / 6))) : 0;
  const wf = (open ? Math.min(1, Math.max(0, (GATE.z - 3 - z) / (GATE.z - 3 - SEAM))) : 0) * (1 - wj);
  // And beyond the jungle: the Misty Falls' cool air, or the Badlands' hot dust, nearing either.
  const wF = save.fallsOpen ? 1 - smooth(Math.min(1, Math.max(0, (Math.hypot(x - FALLS_O.x, z - FALLS_O.z) - FALLS_R) / 16))) : 0;
  const near = (O, r, open, over) => (open ? 1 - smooth(Math.min(1, Math.max(0, (Math.hypot(x - O.x, z - O.z) - r) / over))) : 0);
  let wB = near(BAD_O, BAD_R, save.badOpen, 18), wC = near(CANYON_O, CANYON_R, save.canyonOpen, 14), wD = near(FOREST_O, FOREST_R, save.forestOpen, 14);
  // (between two lands, on the path from one to the next, the nearer's air: the two nearest, mixed)
  const far = [[wC, canyonLook], [wD, forestLook], ...Object.entries(HIGH).map(([k, v]) => [near(LANDS[k].O, LANDS[k].r, save[LANDS[k].openKey], 14), highLook[k]])].filter(([w]) => w > 0).sort((a, b) => b[0] - a[0]);
  const cw = far.reduce((t, [w]) => t + w, 0), landLook = !far.length ? null : far.length === 1 ? far[0][1] : blendLook(far[0][1], far[1][1], far[1][0] / (far[0][0] + far[1][0]));
  wC = far.length ? far[0][0] : 0; wD = 0;
  let look = blendLook(fenLook, jungleLook, wj / (wf + wj || 1)), w = Math.max(wf, wj);
  const wl = Math.max(wF, wB, wC, wD);
  if (wl > 0) {
    let land = blendLook(fallsLook, badLook, wB / (wF + wB || 1));
    if (cw > 0) { const kc = Math.max(wC, wD); land = blendLook(land, landLook, Math.max(wF, wB) > 0 ? kc / (kc + Math.max(wF, wB)) : 1); }
    look = w > 0 ? blendLook(look, land, wl) : land;
    w = Math.max(w, wl);
  }
  renderer.toneMappingExposure = meadow.mix(look, w);
  fen.root.visible = open && z < 20 && wl < 0.9;
  // (the jungle is drawn from well out in the swamp, so it looms out of the fog as she nears it,
  // rather than popping up all at once)
  jungle.root.visible = !!save.westOpen && ((x < -14 && z < -8) || Math.hypot(x - JUNGLE_O.x, z - JUNGLE_O.z) < JUNGLE_R + 70) && Math.hypot(x - JUNGLE_O.x, z - JUNGLE_O.z) < JUNGLE_R + 95;
  falls.root.visible = !!save.fallsOpen && x < -60 && z > -75;
  badlands.root.visible = !!save.badOpen && x < -75 && z < -80 && Math.hypot(x - BAD_O.x, z - BAD_O.z) < BAD_R + 90;
  canyon.root.visible = !!save.canyonOpen && Math.hypot(x - CANYON_O.x, z - CANYON_O.z) < CANYON_R + 80;
  forest.root.visible = !!save.forestOpen && Math.hypot(x - FOREST_O.x, z - FOREST_O.z) < FOREST_R + 75;
  for (const [k, v] of Object.entries(HIGH)) v.root.visible = !!save[LANDS[k].openKey] && Math.hypot(x - LANDS[k].O.x, z - LANDS[k].O.z) < LANDS[k].r + 85;
  const showMeadow = z > SEAM - 43 && x > -95 && wl < 0.9;
  for (const o of meadowBits) o.visible = showMeadow;
  for (const c of meadow.coins) c.mesh.visible = showMeadow && !save.meadowCoins.includes(c.id);
  meadow.update(time, dt);
  if (fen.root.visible) fen.update(time, dt);
  if (bootsFx?.update(dt, body.pos)) bootsFx = null;
  if (jungle.root.visible) jungle.update(time, dt);
  if (falls.root.visible) falls.update(time, dt);
  if (badlands.root.visible) badlands.update(time, dt);
  if (canyon.root.visible) canyon.update(time, dt);
  if (forest.root.visible) forest.update(time, dt);
  for (const v of Object.values(HIGH)) if (v.root.visible) v.update(time, dt);
}
const WEST_FROM = -31, WEST_TO = -52; // the jungle's air comes in between these, walking west
/** Two places' air and light, mixed: `k` of the way from `a` to `b`. */
function blendLook(a, b, k) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const c = (p, q) => `#${new THREE.Color(p).lerp(new THREE.Color(q), k).getHexString()}`, n = (p, q) => p + (q - p) * k;
  return { fog: c(a.fog, b.fog), density: n(a.density, b.density), hemi: [c(a.hemi[0], b.hemi[0]), c(a.hemi[1], b.hemi[1]), n(a.hemi[2], b.hemi[2])], sun: [c(a.sun[0], b.sun[0]), n(a.sun[1], b.sun[1])], exposure: n(a.exposure, b.exposure) };
}

let last = performance.now();
const fallsDir = new THREE.Vector3();
function frame(now) {
  document.body.classList.toggle('lanes', !!RUNS[place] && state === 'run');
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
    if (state === 'meadow') (place === 'fen' ? playFen : place === 'jungle' ? playJungle : LANDS[place] ? playLand : playMeadow)(dt);
    else if (state === 'run') (RUNS[place] ? playDash : { grotto: playGrotto, temple: playTemple, bell: playBell, ferry: playFerry, wisp: playWisp, storm: playStorm, fogwind: playStorm, eel: playEel, ape: playApe, ...Object.fromEntries(Object.keys(BOSS).map((id) => [id, playBoss])), echo: playEcho, maze: playMaze, mine: playMine, lake: playLake, sled: playSled }[place] ?? playRun)(dt);
  }

  if (HUBS[place] || state === 'title' || state === 'intro') updateHub(dt);
  else if (place === 'bell') bell.update(time, dt, bellSim, bellEel);
  else if (place === 'temple') templeView.update(time, dt, templeSim);
  else if (place === 'lake') lakeView.update(time, dt);
  else if (place === 'sled') slopeView.update(time, dt, state === 'run' || state === 'panel' ? slopeSim : null);
  else if (place === 'grotto') grottoView.update(time, dt, grottoSim, body);
  else if (place === 'wisp') wispView.update(time, dt, wispSim, guide);
  else if (STORMS[place]) STORMS[place].view.update(time, dt, STORMS[place].sim, body.pos);
  else if (place === 'eel') eelView.update(time, dt, eelSim);
  else if (place === 'ape') apeView.update(time, dt, apeSim);
  else if (BOSS[place]) BOSS[place].view.update(time, dt, BOSS[place].sim);
  else if (place === 'mine') mine.update(time, dt, mineSim);
  else if (place === 'echo') echoView.update(time, dt, echoSim);
  else if (place === 'maze') mazeView.update(time, dt, mazeSim);
  else if (place === 'ferry') ferry.update(time, dt, ferrySim, state === 'run' && !paused ? run.push : 0);
  else if (PATHS[place]) PATHS[place].view.update(time, dt, PATHS[place].sim, body);
  else if (RUNS[place]) RUNS[place].view.update(time, dt, RUNS[place].sim);
  flicker.mesh.visible = !!save.flicker && state !== 'title' && state !== 'intro';
  if (flicker.mesh.visible) {
    if (flicker.wait > 0) { flicker.wait -= dt; flicker.mesh.position.copy(flicker.pos); flicker.mesh.userData.update(time, dt); }
    else flicker.update(time, paused ? 0 : dt, body.pos, wren.heading);
  }
  if (run.cutscene && state === 'panel') {
    // Close up on Wren and Flicker, from in front of her.
    const h = wren.heading, want = new THREE.Vector3(body.pos.x + Math.sin(h) * 4, body.pos.y + 2.2, body.pos.z + Math.cos(h) * 4);
    camera.position.lerp(want, 1 - Math.exp(-dt * 2));
    cam.look.lerp(new THREE.Vector3(body.pos.x, body.pos.y + 1.5, body.pos.z), 1 - Math.exp(-dt * 3));
    camera.lookAt(cam.look);
  }
  wren.seated = place === 'sled';
  const floor = place === 'sled' ? slopeGround(body.pos.x, -body.pos.z) ?? body.pos.y - 40 : place === 'mine' ? body.pos.y : RUNS[place] ? (rn.sim.floorAt(rn.sim.x, rn.sim.z) ? 0 : -20) : floorBelow(world(), body.pos.x, body.pos.z, body.pos.y + 0.1).y;
  const held = state === 'run' && PATHS[place]?.sim.hold;
  wren.hang = held ? { angle: held.vine.a, heading: held.vine.f.yaw + Math.PI } : null;
  const rideSim = place === 'mine' ? mineSim : RUNS[place] ? rn.sim : null;
  wren.gliding = !!body.gliding || (state === 'run' && !!rideSim && !!MOVE.glide && rideSim.held && rideSim.vy < 0 && !rideSim.grounded);
  wren.update(paused ? 0 : dt, body.pos, body.vel, body.grounded, floor, run.hurt > 0 && !HUBS[place] && Math.floor(time * 12) % 2 === 0);
  if (!HUBS[place] && state === 'run' && !paused) {
    const t = run.time;
    $('timer').textContent = formatTime(t);
    $('timer').classList.toggle('fast', t <= PLAY[game].level.parTime);
  }

  // Keep the sun's shadows around Wren (or the camera, before she is on screen).
  const focus = state === 'title' || state === 'intro' ? cam.look.set(camera.position.x, 0, camera.position.z) : body.pos;
  const sun = PLACES[place].sun;
  sun.target.position.copy(focus);
  sun.position.copy(focus).addScaledVector(sun.userData.from, 60);

  // The waterfall: heard across the Meadow, loudest close by, from the side it is on.
  // (and the great waterfall at the Misty Falls, louder still)
  const roar = place === 'meadow' ? FALLS_AT : place === 'falls' ? falls.roar : null;
  if (roar && !paused) {
    const ear = state === 'meadow' ? body.pos : camera.position, d = Math.hypot(ear.x - roar.x, ear.z - roar.z);
    const side = fallsDir.set(roar.x, roar.y, roar.z).applyMatrix4(camera.matrixWorldInverse);
    setFalls((1 - Math.min(1, d / (place === 'falls' ? 75 : 50))) ** 2 * (place === 'falls' ? 1.4 : 1), side.x / (Math.hypot(side.x, side.z) || 1));
  } else setFalls(0);

  graphics.render(scene());
  requestAnimationFrame(frame);
}

showTitle();
requestAnimationFrame(frame);

// Handy for testing from the browser console.
window.lamplighter = { ferrySim, THREE, floorBelow, PATHS, backToMeadow, get game() { return game; }, startFinale, openHazel, endCard, get finale() { return finale; }, BOSS, sledSnap: () => syncSled(true), slopeSim, slopeView, lakeSim, lakeView, bossSims: Object.fromEntries(Object.entries(BOSS).map(([k, v]) => [k, v.sim])), get place() { return place; }, wren, renderer, PLAY, eelSim, eelView, apeSim, apeView, startApe, mazeSim, mazeView, fogRun, oakView, echoSim, echoView, rapids, dwellingsView, falls, badlands, canyon, forest, mountain, snowfield, volcano, enterLand, LANDS, temple, templeSim, templeView, startTemple, canopyView, canopySim, canopyCourse, jungle, enterJungle, setTime, vineView, vineSim, vineCourse, startRun, get run() { return run; }, bellEel, wispView, wispSim, guide, startWisp, stormView, stormSim, startStorm, fenToWorld, body, save, bell, bellSim, startBell, ferry, ferrySim, river, startFerry, course, sim, mill, fen, enterFen, showNote, millCourse, millSim, flicker, get pc() { return pc; }, dash, dashSim, cave, flume, flumeSim, mine, mineSim, startMine, ascentView, ascentSim, ascentCourse, hoodooView, hoodooSim, hoodooCourse, grotto, grottoSim, grottoView, startGrotto, finishRun, get rn() { return rn; }, cam, camera, graphics, meadow, get state() { return state; }, startRun, startDash, startMeadow, toast, openCard, run, respawn };
