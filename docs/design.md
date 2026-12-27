# The Last Lamplighter: design

A 3D adventure for players aged 9 to 14, played in a web browser on a PC or a tablet.
Built with three.js and Vite. Everything is made in code; there are no imported models.

## The story

For a hundred years the great lanterns of the valley kept the fog away.
**Grandma Hazel** was the Lamplighter. Every night she walked the hills and kept every flame alive.

Then, one autumn, the lanterns began to go out, one by one, and the fog crept in.
Hazel walked into the fog to relight them. She never came back.
All she left behind was her lantern, still burning.

Now only the meadow around the last lit lantern is safe, and her granddaughter
**Wren** is the last Lamplighter.

The mood is **mysterious and a bit spooky**: a misty grey day (or night, from the pause menu), fog, glowing lanterns, things moving
at the edge of the light. It's spooky but not frightening, so it suits the ages above.

### Wren

- 12 years old, Hazel's apprentice.
- Low-poly and faceted: a red cape with its hood down, an olive tunic with leather straps crossed over
  it, a satchel at her hip, dark breeches, tall cuffed boots, brown eyes, brown hair in a braid over her
  shoulder, and Grandma Hazel's lantern in her left hand.
- Hazel's brass lantern on her back. It really lights the fog, the path and the coins around her.
- The camera is mostly behind her, so her look from behind (the cape and the hood lying on it, the lantern glowing at her side) matters most.
- Scared but stubborn.

### Mysteries to grow into

- Hazel's notes, found in each area, get stranger the further you go. What did she find?
- **Flicker**, a small living flame, is trapped in the miller's dead lantern at the top of the
  Old Mill. When Wren lights it the first time, Flicker flies out: Hazel left her there to keep the
  lantern burning, and she tells Wren that Hazel went north, through the old gate, into the fog. From
  then on she bobs beside Wren's shoulder everywhere Wren goes (saved as `flicker` in the save).
  Later she can give hints, and get scared when the lantern dims.

## How the world works

**No spoon-feeding.** Exploring and discovering is the fun: there is no "what to do next" line
on screen, and messages describe what Wren finds (a chained boathouse, a sealed gate and how many
embers its bowl needs) rather than telling the player what to do about it.

- **An open world** that starts small: the **Meadow**, ringed by fog.
- Areas hold **games**, and each game can be a **different style**.
- **Embers** are the main token. Relighting lanterns with them pushes the fog back and opens new areas.
- **Flame coins**: gold coins with a flame on them, scattered through the games.
- **Two kinds of gate:**
  1. **Ember gates** open new areas (the first one is the sealed gate out of the Meadow).
  2. **Power-up gates** open secrets in places you've already been. For example, a ledge in the
     first game that's too high until you have the **Boots** (planned for a later level).
- **Each area is a little harder than the one before** (the Meadow, then the swamp, then the
  jungle, and so on): wider gaps, tighter timing, quicker hazards. Inside an area, the games are
  around the same level, and each game can build up gently from its start to its end. Keep the
  step from one area to the next small: the players are 9 to 14.

### Embers in each game

| Ember | How to earn it |
| --- | --- |
| 1 | Reach the end |
| 2 | Reach the end under the target time |
| 3 | Collect every flame coin in one run |
| Hidden | A secret ember the player isn't told about. It needs a power-up to reach |

Embers can be earned on different runs. The hidden one doesn't appear on the score screen
until it's found.

### Health

- **Hearts, no lives, no game over.**
- Wren has 4 hearts. Touching a hazard or falling costs one heart.
- **The cliff cave's heart.** Up the cliff behind the cottage, five rock ledges stick out of the
  face, each 2.9 m above the last: too high for one jump, so it takes the Boots' double jump. At
  the top is a little cave with a glowing heart in it, shut by a stone door with three round
  hollows: one glows for each secret ember found, and with three it sinks into the floor. Walking in, it flies up over her head and
  into her: from then on she has 5 hearts in every game. The tests climb every ledge with the
  real physics, and check one jump is never enough.
- After a fall she reappears at the last lantern checkpoint she reached. Every checkpoint stands on
  firm ground (not over a gap, a crumbling cap or anything moving): `buildCourse` steps any that
  isn't back along the way until it is, and `test/ground.test.js` checks every course.
- Nothing is drawn as somewhere to stand that isn't solid, and nothing solid is left undrawn:
  rock bands under a top are never wider than it, the stumps left by crumbling caps have broken,
  pointed tops, and a secret ledge's pillar goes straight down under it, on the side away from the
  way (a ledge hung over the way gets only a short neck, so nothing stands in the path).
- If all hearts run out, the run starts again from the beginning with full hearts and the
  clock back at zero. There is no message, just a quick fade.

### Moves

- **Jump** only for now. Holding the button longer makes the jump higher.
- Later moves and power-ups (Boots for a higher jump, and more) come as rewards.

### Controls

| | PC | Tablet |
| --- | --- | --- |
| Move | WASD or arrow keys | Thumbstick on the left of the screen |
| Jump | Space (hold for higher) | Big button on the right (hold for higher) |
| Camera (Meadow) | Mouse (click the game to capture it) | Drag on the right of the screen |
| Pause | Escape or P | Pause button |

## The first slice (version 0.1)

1. **Title screen and intro**: a short story told over shots of the foggy Meadow at night.
   It can be skipped, and replayed from the title screen.
2. **The Meadow**: Hazel's cottage, the last great lantern, tree stumps to practise high and
   low jumps with flame coins on top, and a **sealed gate** in the north that needs **three embers**.
   The Meadow is closed in by thick forest to the west, a sheer wall of cliffs (30 to 50 m) from the east round to
   behind the cottage, and the gate's wall to the north. At first fog sits well inside all
   that, leaving just enough room to reach each game. Each game has a stone **archway** with a
   sign showing the embers earned there, and a **lantern** beside it. Finishing a game the first
   time lights its lantern, and the fog rolls back from that side (and thins inside that game
   on replays). Finish all three Meadow games and the fog lifts completely.
   The games: the **Whispering Wood** (west), the **Rumbling Cave** (south-west, a mine tunnel cut into the cliff face behind its archway)
   and the **Old Mill** (east: a big two-storey mill on the river bank, behind its archway, solid
   so Wren can't walk through it). Its waterwheel stands still until
   Wren has started the mill.
   A **river** pours into the meadow over a **waterfall** in the west, by the Whispering Wood,
   and winds across between the lantern and the gate. Wren can wade
   through it (slowly, leaving ripples), or cross by the wooden bridge on the gate path, or
   by the stepping stones to the east (two coins there).
3. **Game 1: The Whispering Wood**, a winding running path in the classic style, with the camera behind Wren
   following its bends:
   - gaps, stepping stones, platforms that move, a lift, crumbling platforms
   - logs rolling towards you, swinging lanterns to time your way past
   - stone lanterns as checkpoints, which light up as you pass
   - flame coins, a timer, hearts, and a great lantern at the end
   - a hidden ember up four little rock ledges climbing off to the side, each a double jump (the Boots)
4. **Game 2: The Rumbling Cave**, a three-lane run through a mine tunnel with a boulder
   rolling after Wren, about a minute long:
   - left and right step one lane (keys, the stick, or a swipe), and jump (hold for higher)
   - low logs to jump, tall rocks to dodge (or clear with a double jump: a tall thing only hits her if her feet are below its top, `dash.tall`: 2.8 m in the cave, 3.2 in the fog, 1.6 for the river rocks, which a single jump clears), holes in the floor to jump or go round
   - glowing **boost pads** make her run faster for a few seconds: the fast ember needs them
   - a knock costs a heart and slows her, so the boulder closes in (a meter shows how close).
     If it reaches her, or her hearts run out, the run simply starts again.
   - a hidden ember on a ledge too high to reach (for now)
   - the layout is a list of rows in `src/levels/rumblingCave.js`, easy to change together
5. **Game 3: The Old Mill**, a climb. The wheel stopped when the fog came:
   - outside, Wren crosses the still paddle boards of the mill pond to a **lever** by the door.
     Passing it opens the sluice: the waterwheel turns, and everything inside starts moving.
     Until then nothing in the mill moves.
   - inside, plank walkways wind up the tower in a square spiral, a left turn at each corner,
     each floor further in than the one below. Three floors and the open top, about 22 m up.
   - flat **gears** that carry her round as she stands on them (coins ride on them too),
     **bucket wheels** to ride up a floor, **sack lifts**, and **millstones** whose arm sweeps
     round at ankle height: jump it.
   - falling into the water, or dropping more than 4 m onto a lower floor, costs a heart and
     sends her back to the last lantern.
   - at the top, the miller's dead lantern, with Flicker inside. The hidden ember sits on top
     of the mill's great upright shaft, under the weathervane: too high without the Boots.
   - the layout is in `src/levels/oldMill.js`, with notes on how each side is measured so
     floors never run into one another (the tests check this, and that a simple bot can climb it).
6. **Score screen** with the embers earned.
7. **The gate** opens once Wren has three embers. Walking through it takes her north into the swamp.
8. **Saving** in the browser.

## The Lantern Swamp (the second area)

(In the code it is still called the Fen: `fen.js`, `fenWorld.js`, `FEN_O`.)

A drowned marsh north of the gate: islands joined by boardwalks on stilts, black water
that rises and falls with a slow **tide** (about 40 seconds round), and a ruined village.

**One world.** The swamp is not a separate level: it lies in the same world as the Meadow.
Through the open gate lies a strip of deep fen water, with two raised paths across it between
low mossy walls: the **causeway** north to the swamp's broken south wall, and a **path west**,
between the Meadow's wall and Hazel's boathouse, to the **West Gate**. There is no fade or
loading: the ground, the fog, the sky and the light blend from the Meadow's to the swamp's as Wren
walks north (and back). Once the gate is open, the Meadow's ring of fog is gone north of its wall:
the air itself is misty out there.

**The West Gate** has its own ember bowl: it needs **9 embers**. Its doors open onto the path
west, into the Tangled Jungle (below). (In code, the swamp keeps its own measurements from its middle, `FEN_O`, and
`SEAM` is the line between the two lands.)

- **Deep water** sends Wren back to the last dry spot (no heart lost). Shallow water just slows her.
- **Lantern posts** stand dark along the ways. Flicker lights any post Wren passes near, and
  the lit ones show the way through the fog. They stay lit (saved).
- **Tide stones** east of the village only show at low tide: the way to the **ferryman's hut**,
  where Hazel left Wren a note.
- **Three archways**: the Sunken Bell Tower (west), the Ferry Race (east, at the dock) and the
  Wisp Chase (north, in a ring of standing stones).
- **Hazel's boathouse** (north-west) is padlocked. Finishing all three swamp games opens it: the
  chains fall and the doors swing open. On a crate inside are **Hazel's Boots**: a second jump in
  mid-air (press jump again), about 4.4 m in all against 2.1 m. They work in every game, and every
  secret ember (3.2 to 4.4 m up) is in reach with them and out of reach without
  (`test/boots.test.js`). The mill's secret came down from 5 m to 4.2 m for this.
- **A fallen causeway** leads north out of the swamp, for later (six embers or the Boots).
- **The Sunken Bell Tower** (west), a puzzle climb inside a flooded tower, open to the sky.
  Three bells hang inside, each with a rope and a coloured tuft to grab. Walking (or swimming)
  into a rope rings its bell, and the water rises or drains to that bell's mark, painted round
  the walls in its colour. Wren floats on the water and rises with it, and can climb out onto
  ledges just above it. Two barrels float too: stand on one to jump higher.
  The doorway ledge (low bell) → the west and north ledges (middle bell) → the east ledge and
  steps to the south ledge (high bell) → a barrel → the belfry, and the lantern. Each ledge is
  just out of reach until its bell has rung. A drop of more than 6 m onto stone costs a heart;
  water is always safe from falls, but **an eel** lives in it: it winds round the tower just under
  the surface (its fin and yellow eyes show), and comes for Wren when she swims near. It is a bit
  slower than she swims, so she can get away, or climb out where it can't reach. A bite costs a
  heart and knocks her back, then it keeps away for a few seconds. The secret ember is on a
  stone post above the belfry.
  Layout and rules in `src/bellWorld.js`, drawing in `src/bellTower.js`.
- **The Ferry Race** (east, from the dock): Wren poles the ferryman's raft down a winding
  channel to the landing, against the clock. Push forwards to pole, left and right to steer; the
  current always carries the raft gently downstream, and faster through the **rapids** (white
  water). Bumping the banks is harmless; hitting a **snag** (stumps, rocks, fallen logs) costs a
  heart. Two **side channels** loop round islands, slower but full of coins, and a few coins hang
  high over the water from a dead branch: jump for them. The secret ember is on a rock pillar by
  the last bend. The channel is a list of pieces in `src/ferryWorld.js`, like the Whispering Wood's
  path, and `src/ferry.js` draws it. The tests check the channel never runs into itself, there is
  always room round every snag, and that a simple pilot reaches the landing in time.
- **The Wisp Chase** (north, from the wisps' island): a misty marsh at dusk. A will-o'-wisp
  hovers over an island; when Wren gets close it darts off to the next one, flying over each
  piece of the way so its trail of sparks shows where to go. Six islands, and between them:
  tussocks (easy hops), fallen logs, stepping stones, **moss mats** that sink while she stands on
  one (keep moving!), and pale **wisp stones** that rise and fall in a wave towards the lantern
  (wait for one to come up). The last island has the great lantern: reach it once the wisp has
  led her there. Deep water costs a heart and puts her back on the last island where she caught
  up with the wisp. 18 coins, two on a side trip off the stepping stones' island. The secret
  ember is on a tall standing stone by the lantern, too high without the Boots.
  Layout, the sinking and bobbing, and the wisp's flight in `src/wispWorld.js`; drawing in
  `src/wisp.js`. The tests jump every gap along the way with the real physics.
- When all three of the swamp's games are done, every lantern post and the village's great
  lantern blaze into light (and Hazel's boathouse opens).
- 19 flame coins round the hub. The layout lives in `src/fenWorld.js`; `src/fen.js` draws it.

Apart from the eel in the Bell Tower, no enemies here.

## The Tangled Jungle (the third area)

Through the West Gate, the path carries on west as a raised bank of earth across the marsh, over a
little plank bridge, and climbs into a round jungle clearing. It is the same world again: no
loading, and the air and light blend from the Meadow's to the jungle's (warm, green, misty) as Wren
walks west, just as they do walking north into the swamp.

**Blending in.** To the south the jungle's ground runs up into the Meadow's wooded bank, with
the Meadow's grass colours, firs and old trees mixed in where they meet. To the east it slopes
down into the swamp's water: mangroves on stilt roots at the shore, then the swamp's reeds and
dead trees. To the west and north it climbs into wooded hills. The swamp keeps its own reeds and
trees off the jungle's land.

**The clearing.** Giant trees on buttress roots with vines hanging from them, palms, bamboo,
ferns, big leaves, flowers, mossy rocks; butterflies by day, fireflies by night. In the middle,
a ruined stepped temple, four tiers of mossy stone with a stair up the east face, and the
jungle's **great lantern**, dark, on top. 16 flame coins: 13 round the clearing, 3 up on the
temple.

**Games.** Three overgrown archways round the edge: **The Vine Swing**, **The Canopy Walk** and
**The Lost Temple** (below).

- **The Vine Swing** (`src/levels/vineSwing.js`): a platform game high in the canopy, **seen from
  the side**: left and right run Wren along a straight line of walkways (she can't drift towards or
  away from the camera), which makes the vines easy to judge. Monkeys patrol along the decks, to be
  jumped over; throwers, lanterns and trees stay on the far side, so nothing blocks the view; the
  secret ember is up a stair of four little ledges hung over the path, each 2.7 to 2.8 m above
  the last (a double jump each), about 11 m up and out of sight from the walkway. Plank decks on
  giant trunks, a misty gorge far below, and gaps too wide to jump with vines hanging over them.
  Jump at a vine to grab it: Wren slides down to its end and swings, higher and higher by herself.
  Jump again to let go, and she flies off the way she was swinging. Let go on the way up at the
  front of a swing to fly furthest; anywhere from about a third of the way up to the top works. One
  gorge has two vines: let go of the first and catch the second in the air. Coins hang along the
  swings. Falling costs a heart and goes back to the last lantern, as in the Whispering Wood.
  - It is long (about 400 m, 9 lanterns) and builds up gently as it goes, in four stretches:
    **the edge of the canopy** (short gorges, one slow monkey), **the deep canopy** (a climb, a
    fog-thrower, two vines over one gorge), **the heart of the jungle** (gorges a little wider,
    vines that swing a little lower, monkeys a little quicker) and **the far canopy** (three
    vines over one gorge). Kept gentle on purpose: only a step up from the swamp's games.
  - **The fog-possessed monkeys**, the first real enemies: grey, with glowing violet eyes, cross
    brows, and fog streaming off them. *Prowlers* scamper back and forth along some decks,
    hopping, pausing at each end: jump over them. *Throwers* sit up in the trees beside
    the path and lob balls of fog at Wren (not while she is swinging); a ring on the deck shows
    where each will land, so she can step out of the way. A touch or a hit costs a heart.
  - When Wren lights the great lantern at the end, the fog streams out of the monkeys and they are
    just monkeys again: brown, and bouncing for joy.
  - The rules for vines and monkeys are in `src/vines.js` (course.js builds and runs them); the
    drawing is `src/vineSwing.js`. Flung off a vine, Wren keeps her speed through the air
    (`body.coast` in physics.js). The tests swing across every vine with the real physics, letting
    go at many points of the swing; check every vine's coins can be swung through; check the
    monkeys always leave room to get past and the fog misses if she moves; and a bot plays the
    whole level.

- **The Canopy Walk** (`src/levels/canopyWalk.js`): old **rope bridges** strung between the
  treetops, seen from behind Wren like the Whispering Wood. A step harder than the swamp's games
  and about as long (230 m, 6 lanterns, 62 coins, target 80 s). Its archway is on the north side.
  - The bridges **sag** in the middle, **sway** from side to side (more in the middle than at the
    ends), and dip under her feet; she rides along with them.
  - **Rotten planks** (dark and mossy) creak and shake when she steps on them, then drop away:
    keep running, or jump the patch. They come back a few seconds later, and after a fall.
  - **Gusts of fog** blow across some bridges: first leaves stream across (and the wind howls),
    then it pushes her sideways. Those bridges have lost the rope rail on the downwind side, so
    she must lean into the wind against the far rail, or wait at the end for it to pass.
  - **Snapped bridges** stand tied up on end at the near side, with an old axe stuck in a post.
    Walking up to the edge cuts the rope, and the bridge topples across with a thud.
  - It builds up in three stretches: gentle bridges and a small rotten patch; the first snapped
    bridge and first gust; then higher, with gusts and rotten planks together and a fog-thrower.
  - The secret ember is up four little hanging platforms off to the side of the way, each a double
    jump above the last (as in the Cliff Dwellings). The great lantern at the end frees the
    monkeys, as in the Vine Swing.
  - The rules are in `src/bridges.js` (course.js builds and runs them, as `bridge` and `snapped`
    pieces); `src/canopyBridges.js` draws the bridges, and the rest is drawn by `vineSwing.js`.
    The tests check she rides a swaying bridge, rotten planks drop and come back, running over
    them is safe, gusts warn first and push her off if she stands still (but not if she leans on
    the rail), and the snapped bridges come down; and a bot plays the whole level.

- **The Lost Temple** (`src/templeWorld.js`): **the Sliding Stones**, a puzzle game inside the
  temple, seen from high above and behind Wren so the whole room shows. Its archway is on the west
  side of the clearing. Seven rooms on a grid of 2 m tiles (the map is drawn as text in
  templeWorld.js), each a little harder, from the entrance up to the jungle's great lantern:
  1. **One stone, one plate.** Walk into a stone and keep pushing: after a moment it slides one
     tile. On the glowing plate, it holds the door open.
  2. **Bridges.** A pit two rows deep across the room: push one stone in to fill the first row,
     then bring a second stone round, over the first, into the second. Filled pits are floor.
  3. **Two plates, two stones**, each needing pushes in two directions.
  4. **The button.** Standing on it opens the far door for 6.5 seconds (it ticks); run for it,
     weaving between pillars. The secret ember is up on a tall pillar here (Boots only, and no
     stones in that room to climb on).
  5. **The sand pit.** Sand swallows her (a heart, back to the lantern). A stone raft in a groove
     carries her across when she steps on it, and comes back for her if she's waiting at the other
     end. Then one last stone onto a plate.
  6. **The Dart Hall** (bridges + plates + darts): fill a two-deep pit with two stones, cross,
     get round a third stone by crossing a row of dart traps, and push it all the way along onto
     the plate.
  7. **The finale** (button + raft + darts): press the button, ride the raft across the sand,
     and run through the darts to the door before it shuts. Then the great lantern.
  - **Dart traps**: cracked tiles across a row. Stepping on one makes a stone mask in the wall
    at the end of that row shoot a dart along it, a moment later. A dart costs a heart (and
    knocks her aside); keep moving across the row and it misses. Stones and shut doors stop
    darts, and stones won't slide onto trap tiles.
  - Stones can't go onto sand, buttons, lanterns or runes, and only one stone moves at a time.
    **Blue reset runes** in each room with stones send that room's stones home if she gets stuck.
    Falling into a pit or sinking costs a heart; the stones stay where she left them.
  - **No jumping** in the temple (she would just jump the pits), except in the pillar's room,
    where there's nothing to skip. No tips either: working it out is the fun.
  - Lighting the great lantern on top: scratched in the stone beside it, fresh, is an arrow
    pointing north and the letter **H**. Hazel was here.
- When all three jungle games are done, the jungle's great lantern on top of the temple in the
  clearing lights up too.
  - 18 coins, target 190 s (the test's perfect solution takes 74 s, and no dart touches it).
  - `src/temple.js` draws it. The tests play the whole temple through with the real physics
    (walking and pushing), and check each rule: stones blocked by walls and sand, pits filled,
    the button's door shutting, the sand, the raft (and calling it back), the reset runes only
    resetting their own room, and the secret pillar's height.

Layout, ground and edges in `src/jungleWorld.js`; drawing in `src/jungle.js`. The tests walk
Wren from the Meadow, through the gate, into the clearing and up the temple with the real physics.

## Beyond the jungle: the Misty Falls and the Badlands (the fourth and fifth areas)

Two more iron gates stand on the jungle's edge, each with an empty ember bowl: one to the north
(**15 embers**) and one to the south-west (**18 embers**). Both lands are part of the same world
again, with the air, light and sound blending as Wren walks in. All six of their games are built
(below).

**The Misty Falls** (north). The path climbs steeply out of the jungle, through a cut in the
rocks, up about 10 m into a high basin of grey cliffs, behind and above the Meadow's waterfall and
the jungle. This is where the river begins: a great waterfall pours off the west cliffs into a deep
pool, mist and spray hang over it, and a rainbow shows by day. The river runs east out of the
pool and under an old stone bridge, and just past it the river forks. A branch bears off north-east
to its own gap in the cliffs, where the Log Flume's archway stands over it. The main river runs out
through a gorge in the cliffs, and on down a rocky channel, round behind the Meadow's cliffs, to
pour over as the Meadow's waterfall: one river, drawn in both places (`src/upperRiver.js`), so it
matches from either end. Wren can follow it all the way, wading down the bed or walking along the
banks, then step off the lip with the water and drop into the pool at the foot of the Meadow's
waterfall. (The last stretch to the lip is a narrow channel between rocks, and the banks stop.)
Wading is slower, but only in the water itself. Firs, birches, ferns, fireflies at night, dragonflies by day.
- The basin's **great lantern** stands on a rock island in the middle of the pool. The water round
  it is over Wren's head: three stepping stones lead out to it, each a jump. Falling into the deep
  water puts her back on the shore.
- 16 coins: on the stepping stones and the island, up on the bridge, round the basin.
- Archways: The Hidden Grotto, The Misty Ascent, and The Log Flume, which stands over the
  river's branch, so Wren wades up to it and sees the water running off through it. Each lights its lantern when
  cleared; all three light the great lantern on the island.

**The Badlands** (south-west). The path winds down a dry canyon out of the jungle into a hot, dusty
bowl of banded red cliffs. Hoodoos (rock towers with caps), a natural stone arch, the ribs and
skull of something huge half buried in the sand, a dry wash, an old mine entrance with rails and a
cart, dead trees, cacti, agaves and tumbleweeds rolling in the wind.
- The **great lantern** is on top of a tall layered mesa, reached by a stair of rock slabs winding
  round its side. Two of the hoodoos are low enough to jump onto.
- 16 coins: up the mesa's stair and on top, on the low hoodoos, under the arch and the bones, round the bowl.
- Archways: The Runaway Mine, The Hoodoo Hop, The Dust Storm. Each lights its lantern when
  cleared; all three light the great lantern on the mesa.

Shared paths and gates in `src/outlands.js`; layouts in `src/fallsWorld.js` and
`src/badlandsWorld.js`; drawing in `src/falls.js` and `src/badlands.js`, with shared drawing
(ground, cliff rings, water, motes) in `src/landView.js`. The tests (`test/lands.test.js`) walk Wren
out of the jungle into each land with the real physics, check the shut gates hold, the ground meets
the jungle's and Meadow's with no seam, every coin can be reached, the stepping stones and the
mesa's stair can be climbed, and the low hoodoos jumped onto.

### The Falls' games

A little harder than the jungle's, each in a style Wren has met before, with a new twist.

**The Log Flume** (a three-lane run, like the Rumbling Cave). Wren rides a log down the white
water out of the pool. Nothing chases her: getting down the river is challenge enough, and only
losing all her hearts starts it again (`chase: false` in the level's `dash`). Branches across the river to jump, rocks to dodge, whirlpools that slow her, and chutes (arrow pads
on the water) that shoot her forward. About 64 s at normal speed, faster than the cave; under 54 s
for the fast ember means taking the chutes. 84 coins. The secret ember sits in the fork of an old
bough hanging over the river, too high for one jump. Rows in `src/levels/logFlume.js`
(`L` branch, `T` rock, `B` chute, `P` whirlpool); `dash: {}` in a level tunes the run engine
(speed, boost...) for that game only. Drawn by `src/flume.js`.

**The Misty Ascent** (side-on, like the Vine Swing). A climb up the cliff beside the great
waterfall, zig-zagging back and forth across the rock face, one stretch above another, from the
pool to the top of the falls. It needs the Boots: at the end of each stretch a column of rock
stands taller than Wren (the double jump), and on top the way turns back above the stretch below
(`turnback` pieces). High steps take the double jump too. Wet rock (dark, shiny ledges she slides
on: `slick`), mossy ledges that crumble under her and come back, bursts of spray from the falls
(first a few drops drift out, then the spray pushes her back), and rocks tumbling down near the
top. A fall onto the stretch below costs only the climb back; only a fall right down into the mist
costs a heart. The secret ember is hidden on a ledge round the far side of a column, behind a thread
of falling water (`secret: {past}`): two jumps reach it. Layout in `src/levels/mistyAscent.js`
(course pieces `ledges`, with `rise`, `gap`, `moss`, `slick`, `high`; `spray`; `turnback`). Drawn
by `src/ascent.js`.

**The Hidden Grotto** (a puzzle in rooms, like the Lost Temple; the old "Mirror Lamps" idea).
A dark cave behind the great waterfall, five chambers deep. Old stone lamps stand dark: Wren lights
one by walking up to it, and a beam of light shoots out of it. Bronze mirrors on pivots turn a
quarter turn when she leans on them; mirrors on stone sleds can be pushed but not turned. A beam on
a sun-gem makes it blaze, and when all of a door's gems blaze, the door sinks open for good. Fog
creatures hurt to touch (a heart and a knock back); a beam melts them away, and some drift back
and forth across their chamber. Reset runes put a chamber's mirrors back. No tips. The chambers:
1. one lamp, one mirror to turn; 2. two mirrors, with a fog creature blocking the way to the
second until the first beam melts it; 3. a sled to push into the beam, with fog drifting across;
4. two lamps and two gems for one door, a pivot and a sled; 5. everything together, the beam
going up and back down onto the gem by the door you came in. The secret ember is on a tall pillar
in the third chamber (a double jump). The map, as text, is at the top of `src/grottoWorld.js`;
`src/grotto.js` draws it. The camera looks down from high up, and the walls are drawn low, so the
beams are easy to follow.

The tests check the flume's timing and that the careful bot can clear it, collect every coin and
needs the Boots for the secret (`test/flume.test.js`); that the ascent climbs high enough, its moss
crumbles and comes back, wet rock slides, spray warns then pushes, the secret ledges need a double
jump, and the bot can climb it all (`test/ascent.test.js`, `test/bot.test.js`); and that the grotto
can be solved with the real physics without touching the fog, no door opens with nothing touched,
and the runes reset only their own chamber (`test/grotto.test.js`).

### The Badlands' games

A little harder again, the last of this part of the world.

**The Runaway Mine** (seen from the side, in a mine cart that won't stop: something different).
The cart rolls on by itself, left to right; left and right only slow it a little or speed it on,
and Jump makes it leap (held for higher). Only the one leap in the cart: no double jump, no glide. Out of the daylight,
in through the mouth of the old mine, along its dark galleries and out the far side into the
canyon to the end of the line. Chasms where the rails break off, crystal spikes at the bottom (a
fall costs a heart and she's back at the last lantern); boulders on the rails to leap; spiky
stalactites hanging low over some rails, which a leap runs into (stay down!); steep drops where
the cart races. The line runs downhill nearly all the way, steeper towards the end, and the cart
rolls faster down the slopes and faster the further it gets (about a third quicker by the end). In four places a second line of rails runs overhead on timber scaffolds: leap up
for the coins and to miss the chasms and boulders below, or stay low. Four lanterns on posts. The
secret ember is on a short rail high in the roof of the old workings, one full leap up from the
upper rails (out of reach from the low ones), behind a lip of rock that fades when she's up there. About 50 seconds (target 54 s).
Pieces in `src/levels/runawayMine.js`; rules in `src/mineWorld.js`; drawn by `src/mineSide.js`.

**The Hoodoo Hop** (seen from behind, like the Whispering Wood). Across the tops of the
hoodoos, high over a dry wash: hoodoo tops to hop that step upwards (`stones` with `rise`),
crumbling caps, tumbleweeds rolling along the fins of rock that join them (`logs`), and gusts of
dusty wind (`spray`). Six lanterns. The secret ember is up four hoodoo tops climbing off to the side
of the way, each a double jump above the last. Layout in `src/levels/hoodooHop.js`; drawn by `src/hoodoos.js`.

**The Dust Storm** (free roaming, like the Wisp Chase). Across dusty flats in a gully, deep in a
dust storm: Wren can only see a little way. She lights five old beacons one after another (each is
where she comes back to), then the lantern past them. Every 7.5 s the wind moans and the dust
thickens, then a gust blows from the east, hard enough to carry her off across the flats into the
cactus (a prick costs a heart). In a rock's lee she's out of it; leaning hard into the wind she
just about holds on. The secret ember is on a tall stack of rock out in the dust beside a low
step (the Boots). Layout and rules in `src/stormWorld.js`; drawn by `src/storm.js`.

The tests check that the mine's chasms can be leapt even slowed right down, its upper rails reached
with one leap and the secret only with two, that boulders and spikes and chasms hurt, and that a bot
rides it all, with the Boots reaching the secret (`test/mine.test.js`); the hop's hazards, fair gaps and the double-jump secret, and that the bot
can hop it all (`test/hoodoos.test.js`, `test/bot.test.js`); and that each gust is warned of, a
rock's lee is out of the wind, a gust blows her off the way, there's always shelter near, the
secret needs two jumps, and a bot can cross the whole storm without a prick (`test/storm.test.js`).

### The Badlands' second heart

High on the mesa's cliff, well round from the way in, a stair of three rock ledges (each a double
jump) leads to a little cave with a heart in it: one more heart for good (`badHeart` in the save,
so up to 6 in all). No door this time; it is just hard to find, and needs the Boots. The ledges are
`HEART_CLIMB` in `src/badlandsWorld.js`, built by `src/cliffClimb.js` in red rock;
`test/badHeart.test.js` checks each ledge takes a double jump and the heart is far round the mesa.

## Further on: the Echoing Canyon and the Gloomwood (the sixth and seventh areas)

The world goes on as one: a path out of the Badlands (its gate needs 24 embers) winds down into
**the Echoing Canyon**, and a path out of the canyon (30 embers) climbs into **the Gloomwood**.
The paths are `LINKS` in `src/outlands.js`, carved into the ground like the others.

**The Echoing Canyon.** A deep canyon of banded red rock, a stream winding along its floor (she
can wade it, slowly), cottonwoods, a spire of rock in the middle with a stair round it to a great
lantern at the top, old cliff dwellings on a shelf, and a rope bridge overhead. Layout in
`src/canyonWorld.js`; drawn by `src/canyon.js`.

**The Gloomwood.** A dark, foggy forest of giant trees, with a great stump in the middle (roots
like a stair up it, the great lantern on top), a hut, rings of pale toadstools, and old lanterns
hanging in the trees that wake when its three games are won. Somewhere off in the trees lies a
knitted glove, mustard yellow with a red stripe at the cuff: Wren knitted it herself, for Grandma
Hazel (`glove` in the save). Layout in `src/forestWorld.js`; drawn by `src/forest.js`.

**Hazel's swift brooch (gliding).** Once the canyon's three games are won and the great lantern on
the spire is lit, a little silver swift with a red stone glints beside it. It flies onto Wren's
cloak: from then on, holding Jump on the way down, her cloak spreads and she sinks slowly
(`MOVE.glide`, `glide` in the save). It works everywhere: the open world, every game, and the
rides too (the mine cart and the lane runs sink slowly while Jump is held). Out from the spire stands a needle of rock with four coins on
top, too far from the spire for any jump, even the Boots': gliding off the spire, she gets there.
`BROOCH` and `NEEDLE` in `src/canyonWorld.js`; `test/glide.test.js` checks the glide, and that the
needle needs it.

### The canyon's games

A little harder than the Badlands.

**The Cliff Dwellings** (seen from behind, like the Hoodoo Hop). Up the canyon wall from one old
house of mud brick to the next, across roofs and terraces: rock ledges, rope bridges with rotten
planks, old roofs of beams that crack and fall, clay pots swinging on ropes, boulders rolling down
the ramps, and baskets on ropes. The secret is on little ledges above the way (the Boots). Layout in
`src/levels/cliffDwellings.js`; drawn by `src/dwellings.js` (and `src/canopyBridges.js`).

**The Canyon Rapids** (a three-lane run on a raft, like the Log Flume, a little faster and longer).
Fallen cottonwoods, rocks, whirlpools and chutes between sheer banded walls. Rows in
`src/levels/canyonRapids.js`; drawn by `src/rapids.js`, which gives `src/flume.js` a canyon theme.

**The Echo Stones** (free roaming). Up a slot canyon, five round chambers, each shut by a slab of
stone. Standing on the listening stone just inside makes the ring of carved stones (each its own
colour, sign and note) ring a tune, the canyon echoing it back; stepping on them in the same order
sinks the slab. A wrong stone cracks: a heart, and the tune plays again. The tunes grow from 3 notes
to 5 and quicken, and the last chambers' stones are raised (a jump onto each). The secret ember is
in a hollow on top of a column of rock in the middle chamber (the Boots). Layout and rules in
`src/echoWorld.js`; drawn by `src/echo.js`.

### The Gloomwood's games

The hardest yet.

**The Hollow Oak** (seen from the side, like the Misty Ascent; needs the Boots). Up the inside of a
vast dead oak, zig-zagging between shelves of pale fungus: rotten wood that crumbles, acorns rolling
down the shelves, draughts through the knotholes, glow-worms, and daylight far above. The secret ember is down in the dark below the very start: off
the back edge, a stair of four ledges goes down (`below` on the `start` piece), and only the Boots
climb back. The fast ember is a real speed run: 45 s. Layout in
`src/levels/hollowOak.js`; drawn by `src/oak.js`.

**The Fog Chase** (a three-lane run, like the Rumbling Cave, with a chaser). Down an old path
through the deepest wood with a bank of fog rolling after her: logs, great roots, bog holes, low
boughs to stay under (`U`), and rings of glowing toadstools to speed her on. If the fog catches
her, the run starts again. Rows in `src/levels/fogChase.js`; drawn by `src/fogRun.js`.

**The Thorn Maze** (free roaming). A maze of thorn hedges far taller than Wren (made by a seeded
maze generator, so it's the same every time), the lantern in a clearing in the middle. Three dark
lamp stones stand in far dead ends: light all three (three bowls at the lantern's foot light with
them), then the lantern. Fog wraiths hang in the passages, drifting a little, thick for 2.6 s then
thin for about 2: thick, a touch costs a heart. The secret ember is on a column of rock in a fourth
dead end (the Boots). Layout and rules in `src/mazeWorld.js`; drawn by `src/maze.js`.

The tests check the lands' paths, gates and stream (`test/outerLands.test.js`); that a bot can run
the Cliff Dwellings and the Hollow Oak (`test/bot.test.js`); the rapids' and the chase's rows, a
careful rider's run, every coin and the double-jump secret (`test/rapids.test.js`,
`test/fogChase.test.js`); that the slabs stop her, a wrong stone costs a heart and a bot steps every
tune (`test/echo.test.js`); and that the hedges stop her, the wraiths thin long enough, and a bot
lights every lamp stone without a touch (`test/maze.test.js`).

## Bosses: the end of each zone

When a zone's three games are won, the fog draws back off it and gathers at its great lantern, and
takes hold of the biggest creature there. Wren doesn't fight it: she frees it, with light. Freed,
the creature slips away unharmed, the great lantern lights, and something of Grandma Hazel's is
left behind: a trail of clues that she came this way. Hearts as usual; losing them all starts the
fight again from where she began, but whatever she has lit stays lit. No embers, no timer.

**The Great Eel** (the swamp). Once the swamp's three games are won, its lantern posts light, but
the great lantern stays dark, fog swirling round it; walking up to it opens the boss's card. A
ring of boardwalk on stilts round a black pool, the great lantern on a rock in the middle. Three
bells hang round the ring, wrapped in fog at first (muffled: they won't ring), and three short
piers run in towards the rock, a dark lamp at the end of each. The eel circles under the water;
every few seconds the water swells under Wren (a pale ring on the boards) and a moment later it
strikes there. Once the fog leaves a bell, ringing it calls the eel to that bell's pier, where it
lies dazed at the surface for a few seconds (its head lolling, a ring of stars spinning over it): light that pier's lamp in time and a third of the fog
burns off it. Each lamp lit, it gets quicker and the bells stay muffled longer; with two lit, it
sends waves rolling out across the pool to jump. Three lamps, and it's free: it turns silver and
swims away, and Hazel's spectacles float up where it went down (`eelFreed` in the save). Layout
and rules in `src/eelWorld.js`; drawn by `src/eelBoss.js`; `test/eel.test.js` checks the strikes
can be dodged, the lamps only count while it's dazed, there's time to reach each lamp, and a bot
can free it without being hit.

**The Fog Ape** (the jungle). Once the jungle's three games are won, the fog gathers round the
great lantern on top of the temple instead of it lighting; stepping up beside it opens the boss's
card. An old courtyard of mossy flagstones behind the temple, walled in by jungle, the temple's
back wall stepping up on the north side with the dark great lantern on top. Three carved stone
totems stand round it, each with a cold fire bowl at its foot. The great ape prowls after Wren,
keeping its distance, and hurls fog-wrapped coconuts (a dark ring on the flags shows where each
will land). Every so often it stops, roars and beats its chest, picks its line (a streak of dust
on the flags), and charges straight at where she is. Get out of the way: if it runs into a totem,
it's knocked dizzy (sitting slumped, stars spinning round its head). Light that totem's bowl while
it sits there and a third of the fog burns off it. Each bowl lit, it gets quicker; with two lit,
it throws three coconuts at once. Three bowls, and it's free: warm brown again, it sits and holds
out Hazel's moss-green knitted scarf, then knuckle-walks off into the trees (`apeFreed` in the
save). Layout and rules in `src/apeWorld.js`; drawn by `src/apeBoss.js`; `test/ape.test.js` checks
the coconuts and the charge can be dodged, a charge into a totem dazes it, only that totem's bowl
counts, and a bot can free it.

The other zones' bosses are still ideas: the Scarecrow (Meadow), the Mist Heron (Falls), the Dust
Devil (Badlands), the Stone Colossus (canyon) and the Hollow Stag (Gloomwood).

## Ideas for later

- Flicker's hints along the way.
- More of Hazel's notes to find.
- Each new area relights a lantern and visibly pushes the fog back.
- More game styles (puzzle, chase, stealth, race, flying...).
- More enemies.

## Where things live

- `src/levels/` holds each game's layout as plain data. It's easy to edit together and try changes.
- `src/physics.js` handles movement and jumping. All the jump numbers are at the top.
- `src/course.js` turns a level's layout into platforms, coins and hazards.
- `src/rules.js` decides which embers a run earns.
- `src/fenWorld.js` is the swamp's layout and tide; `src/fen.js` draws it.
- `src/jungleWorld.js` is the jungle's layout and ground; `src/jungle.js` draws it.
- `src/outlands.js` is the paths and gates out of the jungle; `src/fallsWorld.js` and `src/falls.js`
  are the Misty Falls, `src/badlandsWorld.js` and `src/badlands.js` the Badlands; `src/landView.js`
  has the drawing they share.
- `src/cliffClimb.js` is the ledges and cave up the cliff behind the cottage; `src/bootsFlight.js`
  flies a power-up (the Boots, the heart) onto Wren.
- `src/upperRiver.js` is the river from the Falls' gorge to the Meadow's waterfall, drawn by both.
- `src/flume.js` draws the Log Flume; `src/ascent.js` the Misty Ascent; `src/grottoWorld.js` and
  `src/grotto.js` are the Hidden Grotto.
- `src/mineWorld.js` and `src/mineSide.js` are the Runaway Mine; `src/hoodoos.js` the Hoodoo Hop; `src/stormWorld.js` and
  `src/storm.js` are the Dust Storm.
- `src/canyonWorld.js` and `src/canyon.js` are the Echoing Canyon; `src/forestWorld.js` and
  `src/forest.js` the Gloomwood.
- `src/dwellings.js` draws the Cliff Dwellings; `src/rapids.js` the Canyon Rapids; `src/echoWorld.js`
  and `src/echo.js` are the Echo Stones.
- `src/oak.js` draws the Hollow Oak; `src/fogRun.js` the Fog Chase; `src/mazeWorld.js` and
  `src/maze.js` are the Thorn Maze.
- `src/vines.js` is the vines and monkeys; `src/vineSwing.js` draws the Vine Swing.
- `src/bridges.js` is the Canopy Walk's rope bridges; `src/canopyBridges.js` draws them.
- `src/templeWorld.js` is the Lost Temple's map and its sliding stones; `src/temple.js` draws it.
- `src/bellWorld.js` is the Bell Tower's layout, water and bells; `src/bellTower.js` draws it.
  The secret's stair rises above the walls: if she goes over them, she's straight back on the last
  ledge she stood on (no heart lost) before she can fall outside.
- `src/ferryWorld.js` is the Ferry Race's channel and raft; `src/ferry.js` draws it.
  The secret ember hangs high over the water near the left bank (held out on a stone lip from a
  pillar on the bank): steer the raft right under it and double jump, with the Boots.
- `src/zone.js` decides where Wren can go in the Meadow, and how far the fog has rolled back.
- `src/wood.js` and `src/mill.js` draw the path games; `src/flicker.js` is Flicker.
- `src/runner.js` is the cave run's rules (lanes, jumps, boosts, the boulder); `src/cave.js` draws it.
- `src/zfight.js` finds z-fighting (two surfaces in the same place, flickering). Every Batch checks itself
  while developing and warns in the console, and `test/zfight.test.js` builds every scene and fails if
  any surfaces fight. When adding scenery, make faces that touch step past each other by a few centimetres.
- `src/surfaces.js` paints the textures (bark, stone, earth, leaves, stone blocks, slates, planks)
  in code. A shape picks one with `batch.as('stone')` before it is added.
- `test/` holds the tests: run `npm test`.

## Secret embers: a stair of ledges

The Cliff Dwellings' secret set the pattern: four little ledges climbing up off to the side of
the way, each a double jump above the last, the ember on the top one. The Whispering Wood, the
Canopy Walk, the Hoodoo Hop and (hung over the path, being side-on) the Vine Swing have the same
now: `{ secret: { ledge: [2.8, 2.7, 2.8, 2.7], side } }` in the course engine. The trees keep clear
of them. `test/secretLedges.test.js` checks, with real physics, that each ledge needs the double
jump and the ember is on the top one. The Old Mill keeps its ember on the great shaft (ledges
would stand outside the tower).

The three-lane runs (the Rumbling Cave, the Log Flume, Canyon Rapids, the Fog Chase) have four
**perches** (`dash.ledges`, `runner.js`): long platforms in a side lane, one after another, each a
double jump higher, the ember on the last. Timber over the rivers, boughs in the fog, rock shelves
up a chimney in the cave's roof. The camera rises with her. `test/runPerches.test.js`. The Misty
Ascent's hidden ledge behind the waterfall now leads on up three more (`secret.then`).

The open games (the Dust Storm, the Wisp Chase, the Thorn Maze, the Echoing Stones, the Lost
Temple, the Bell Tower) have a **spiral stair** (`src/stair.js`): a column with four ledges a
quarter turn apart round it, each a double jump up. `test/stairs.test.js`. The Hidden Grotto keeps
its pillar (a low cave, and the pillar is part of the mirror puzzle), and the Ferry Race its rock
(reached from the moving raft). Canyon Rapids no longer has a chaser: the river is the challenge;
the run starts again only when every heart is lost.

## The zones' bosses

Each zone ends with a boss: a creature the fog has taken hold of, by the zone's dark great
lantern. It appears there once the zone's three games are won (in the Meadow, at the great lantern
by the cottage), and the zone's lantern only lights once it's freed. The Great Eel (the swamp) and
the Fog Ape (the jungle) have their own code; the rest share one engine, `src/bossWorld.js`, set up
in `src/bosses.js` and drawn by `src/bossView.js` with each one's look in `src/bossArt.js`.

Each fight is in a round arena with pillars round it and a cold fire bowl at each one's foot; light
every bowl and the creature is free. The creature prowls after Wren, throws, stamps or strikes, and
every so often winds up and charges at her. Out of hearts, the whole fight starts again, every bowl
cold. So no two fights in a row are won the same way, each has its own way (or ways) to light a
bowl (`ways` in bosses.js), and the later ones have more bowls (`bowls`):

- **crash**: dodge its charge so it runs into a pillar; while it sits dazed (stars round its head),
  light that pillar's bowl. (The first, simplest way.)
- **carry**: now and then a throw falls short, a few steps to one side: an old coal, still glowing.
  Pick it up before it goes out and take it to any cold bowl. A knock makes her drop it. It throws
  less while she carries one.
- **stomp**: after a charge (or running into a pillar) it slumps, worn out, a soft glow on its back:
  jump on it. Then it's dazed, and any cold bowl counts.
- **sneak**: it wanders round the middle, nose down, and keeps stopping to look round (its eyes
  glow). Standing at a bowl kindles it, a little at a time, but only while it isn't looking. Move
  while it looks, or go near it, and it comes for her.
- **flare**: only one bowl at a time is warm, glowing, and the warm one moves on every few seconds:
  get to it and light it.

| Zone | Boss | Way to win | Bowls | Also | Gives back |
|---|---|---|---|---|---|
| Meadow | The Fog Ram | crash | 3 | stamps: rings roll out (jump them) | Hazel's tinderbox |
| Misty Falls | The Fog Otter | carry | 3 | throws stones, slaps up waves | her walking stick |
| Badlands | The Fog Scorpion | stomp | 3 | strikes up from under the sand (a crack warns), spits | her sun hat |
| Echoing Canyon | The Fog Eagle | crash | 4 | flies high, drops rocks, dives along the ground | a map page: *Hurry* |
| Gloomwood | The Fog Stag | sneak | 4 | roots burst up; charges twice in a row | her lamplighter's key |
| Mountains | The Fog Bear | stomp or carry | 5 | throws boulders, stamps | her coat, and a note |
| Snowfields | The Fog Wolf | flare or crash | 5 | howls rings of frost; charges twice | her locket |

Each a little harder than the last (`level` in bosses.js: quicker, shorter dazes, attacks closer
together). `test/bosses.test.js` checks each attack can be dodged, each way to win works, and a bot frees every one.

## North of the canyon: the Mountains, the Snowfields and the Volcano (the last three areas)

A path climbs out of the Echoing Canyon's north side to **the Mountains**; from there, on up to
**the Snowfields**; and from the snow, over the last rise, to **the Volcano**, the end of the
world, where the fog is pouring in over the black rim. They all share one hub builder,
`src/highWorld.js` (the shape of each: its tor, the stair up it to the great lantern, its
archways) and `src/highland.js` (how each looks: grey crags, cairns and grass; snow drifts and
frosted firs; black rock, steam vents and obsidian). The way north goes one land at a time: the
canyon's gate up to the Mountains opens only once the canyon is finished (its three games won and
the Fog Eagle freed), the Snowfields' only once the Mountains are (and the Fog Bear freed), and the
Volcano's only once the Snowfields are (and the Fog Wolf freed), however many embers Wren has. Each
still needs its embers in the bowl too. The Volcano is where the story ends.

The gates between zones sit back in the gaps in the cliffs and trees (`GATE_BACK` in
`outlands.js`), so none sticks forward into a zone where it looks as if she could walk behind it.

### The Mountains' games

- **The Goat Path** (`levels/goatPath.js`): seen from the side, a zig-zag climb up a granite
  mountain face, like the Misty Ascent: ledges, loose scree that slides away, stones bouncing down,
  switchback columns for the Boots, and fog goats pacing the ledges (the course engine's prowlers,
  `monkeys` on a path piece): touch one and it butts her back the way she came, so jump them. Once
  the shepherds' lantern is lit, the fog leaves the goats. The secret is round the back of a column
  and up three more ledges. Drawn by `ascent.js` in its `granite` look (no water: the mountain itself
  behind).
- **The Rockslide** (`levels/rockslide.js`): seen from the side, like the Vine Swing: a run down a
  steep pass, all downhill (drops, gaps, loose ledges, rocks to hop), with a rockslide tumbling down
  the way behind her (`chase`: it starts a little behind each lantern, waits until she moves, comes
  a little slower than she runs, quickening towards the bottom, and `surge`s up whenever it's more
  than `close` m behind, so it's always right on her heels: `chaseSpeed` in `course.js`, shared with
  the test bot). If it catches her, it's the whole run again from the top. Rocks break off above
  and drop straight down onto the way 5 to 12 m ahead of her (`drops`, `Drops` in `course.js`):
  each one's shadow grows where it will land, and it's a heart if she's under it. The secret is up
  four ledges over the way: worth the time if she's quick. Drawn by `ascent.js` in its `granite`
  look, the slide, the stepping stones and the falling rocks with it.
- **The Windy Ridge** (`levels/windyRidge.js`): a course along a knife-edge ridge between two
  peaks, gusts (`spray`) blowing across it, logs rolling down.

### The Snowfields' games

- **The Sled Run** (`slopeWorld.js`, `slope.js`): not a three-lane run but a whole open
  mountainside, ridden freely on Hazel's old sled. Steer left and right (the sled carves round, it
  doesn't step sideways), push forward to tuck and go faster, pull back to brake, Jump to hop.
  Kickers of packed snow throw her into the air; three crevasses
  cut right across the slope: jump them (from about 8 m/s), fly them off their kicker (alone from
  about 14 m/s, or with a jump off the lip from slow), or creep over the narrow snow bridge. Groves
  of firs to weave through and rocks to jump; a fir or a rock is a heart, a crevasse a heart and
  back to the last lantern post. Halfway down, a level shelf with four great steps of ice along
  it, each 2.7 m above the last: the secret is on the top one, Boots only. `test/slope.test.js`
  has a rider (`test/slopeBot.js`) that gets down by the kickers, by the bridges and with no
  jumps, and checks the crevasse speeds, the steps and every coin. Just twelve coins: four lines
  of three straight down easy snow (the push off, the open slope, the shelf, the run out), each
  placed where there's most room, well clear of firs, rocks, kickers and crevasses.
- **The Frozen Lake** (`lakeWorld.js`, `lake.js`): a puzzle seen from straight above, the camera
  fixed and centred on her as in the Thorn Maze. On snow she walks; on ice she slides and can't
  stop or turn until a rock or a bank of snow stops her. Open water costs a heart and sends her
  back to the last bank. Five ponds, each needing more slides than the last (3, 5, 7, 9 and 11:
  `test/lake.test.js` checks this with a breadth-first search, and that every coin lies on some
  slide). The cliffs between ponds are only a little taller than the rocks, so the camera sees past
  them. The secret is up four ledges of ice in the corner of the second bank.
- **The Frozen Falls** (`levels/frozenFalls.js`): seen from the side, like the Misty Ascent, but
  up a frozen waterfall: slick ice ledges, icicles, and the secret round the back of the ice.

All the secrets need the Boots and sit four ledges up. `test/northGames.test.js` has bots that
finish each course and run.

### The Volcano's games

- **The Rising Lava** (`levels/risingLava.js`): seen from the side, a zig-zag climb up the inside
  of the volcano, with the lava rising behind her (`chase` with `rise`: `lavaY` in `course.js` is
  its height at each point). Cinder crusts crumble under her, cinder bombs roll down. If the lava
  reaches her, it costs a heart and she's back at the last lantern (out of hearts, the whole climb
  again). It rises a little quicker the higher she gets. Drawn by `ascent.js` in its `basalt` look.
- **The Cinder Crossing** (`levels/cinderCrossing.js`): a course across black spires over the lava
  (the Hoodoo Hop's pieces): stones, falling rock, rolling logs, steam. Drawn by `hoodoos.js` in its
  `basalt` look.
- **The Fog Wind** (`FOGWIND` in `stormWorld.js`): the Dust Storm's rules, harder: the fog blows
  down from the north in gusts, shelter on the south side of the rocks, light six beacons on the way
  to the lantern. Glowing vents in place of cactus. Drawn by `storm.js` in its `fog` look.

### The last boss: the Heart of the Fog

Up on the Volcano's tor, once its three games are won, the fog that has hold of Hazel gathers
into one great shape round the First Flame, which is almost out. It isn't a creature (no face,
no villain): a heap of boiling fog taller than a house, with a cold light at its heart
(`fogHeart` in `bossArt.js`). The arena is the crater's edge: black rock, glowing cracks, six
columns of basalt with their fire bowls, and at the north the First Flame's old hearth, with
Hazel kneeling by it, wrapped in fog. The shape is many-layered: a column of boiling lumps over a skirt of
fog rolling out across the ground, streams spiralling up round it, two arms trailing into wisps,
and its heart a cold crystal in a shell of mist with splinters of light circling. It slumps and its
heart dims when dazed, and grows a little smaller and thinner with every bowl lit.

Hazel (`hazel()` in `finale.js`) is built like Wren and a little taller: a long moss-green skirt
in folds with a brown apron, a cream blouse, a heather-purple knitted shawl with a fringe, round
wire spectacles, brown eyes, rosy cheeks, silver hair in a bun with a wooden pin, the brass
lantern key on a cord round her neck, and her own lantern, cold, set down beside her.

`test/finale.test.js` checks that every one of the thirty games has a secret ember, so the third
ending can always be reached.

It fights in three `rounds` (in `bossWorld.js`, the round goes by how many bowls are lit, and
`way()` and `has()` follow it): first crash it into the columns, with rings to jump; then carry
the coals it throws, or stomp on its back when it's worn out; then light whichever bowl is warm,
or crash it again, while it charges twice and things burst up from below. It has six bowls, more
than any other fight. `test/bosses.test.js` has a bot that wins it.

### The ending (`finale.js`, and the end of `main.js`)

The last bowl lit, the ending plays in the arena as a short film: the fog tears apart and streams
away; it slips off Hazel and she stands; she tells Wren about the First Flame, which lit every
lantern there ever was (when it began to fail, the fog came down from the north); every ember
Wren has found rises out of her lantern into the hearth, one by one; Flicker flies into the
flame and comes back out bigger and brighter (`save.flickerBright`); a wave of light rolls south
over the whole world and the fog lifts; and the sun comes up. An end card, **Morning**, shows
what she has found, land by land.

Afterwards the First Flame burns on the Volcano's tor, and Hazel waits beside it. Talk to her and
she looks over what Wren has found (`tally` in `rules.js`: embers and secret embers, land by
land). Bring her every ember and she hands over the old brass key that opens every lantern in
the world: **The Lamplighter**. Bring her every secret ember and they set off north over the
crater like a line of stars, to where the fog came from and more lanterns wait: **Beyond the
North**. Three endings in all.
