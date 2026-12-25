// Who each zone's boss is: its arena's shape, its attacks, how hard it is, and what it gives back.
// No three.js here (bossArt.js draws them); bossWorld.js runs them. The Great Eel (the swamp) and
// the Fog Ape (the jungle) came first, and have their own code.
//
// Each zone a little harder than the last: quicker charges, shorter dizzy spells, attacks closer
// together. The first, the Fog Ram in the Meadow, is the gentlest of all.

const phases = (k) => [0, 1, 2].map((i) => ({
  prowl: 5.2 - i * 0.5 - k * 0.15,
  every: 2.3 - i * 0.25 - k * 0.08,
  flight: 1.2 - i * 0.05 - k * 0.02,
  windup: 1.5 - i * 0.15 - k * 0.04,
  speed: 9.5 + i + k * 0.4,
  daze: 6.4 - i * 0.7 - k * 0.2,
  spread: i === 2 ? 2.2 : 0,
}));

export const BOSSES = {
  ram: {
    zone: 'meadow', name: 'The Fog Ram', level: 0, attacks: ['wave'], ways: ['crash'], bowls: 3,
    body: { r: 1.15, high: 2.2, keep: 5 },
    pillar: { r: 0.85, high: 3.4, ring: 6.5 },
    blurb: 'The fog has crept back down off the hills, and gathered in the old stone circle on the high field. Something is stamping in there: an old ram, huge, with fog streaming off its horns. Three standing stones lean round the circle, their fire bowls cold.',
    go: 'Climb into the stone circle',
    freed: 'It streams off the ram in rags and is gone. The old ram shakes its head, blinks, and starts calmly cropping the grass.',
    gift: 'Caught in its fleece: a little brass tinderbox, worn smooth, with an <b>H</b> scratched on the lid. Grandma Hazel’s. She lit the Meadow’s lanterns with it, every night.',
  },
  otter: {
    zone: 'falls', name: 'The Fog Otter', level: 1, attacks: ['throw', 'wave'], ways: ['carry'], bowls: 3,
    body: { r: 1.1, high: 1.9, keep: 5.5 },
    pillar: { r: 0.9, high: 3.6, ring: 6.8 },
    blurb: 'Up above the falls, the fog has gathered over the still pool where the river begins. An otter as long as a boat is thrashing in the shallows, hurling stones and slapping up waves. Some of the stones are old coals from the bottom of the pool, still faintly glowing. Three mossy rocks stand round the pool, their fire bowls cold.',
    go: 'Wade into the pool',
    freed: 'It streams off the otter in rags and is gone. Sleek and brown again, the otter rolls onto its back in the shallows, and floats there, watching her.',
    gift: 'It swims over with something in its mouth and drops it at her feet: a walking stick, with a fox’s head carved on the handle. Grandma Hazel’s. She’d never go far without it.',
  },
  scorpion: {
    zone: 'badlands', name: 'The Fog Scorpion', level: 2, attacks: ['strike', 'throw'], ways: ['stomp'], bowls: 3,
    body: { r: 1.3, high: 1.7, keep: 5.5 },
    pillar: { r: 0.95, high: 3.8, ring: 7 },
    blurb: 'The fog has gathered in the dry hollow under the mesa. Something is scuttling under the sand: a scorpion, as big as a cart, its tail curled high and dripping fog. Three red rock stacks stand round the hollow, their fire bowls cold.',
    go: 'Climb down into the hollow',
    freed: 'It streams off the scorpion in rags and is gone. Glossy black again, it lowers its tail, clicks its claws once, politely, and buries itself in the cool sand.',
    gift: 'Where it buried itself, something is left on the sand: a straw sun hat, its ribbon faded pale. Grandma Hazel’s. It still smells of her lavender.',
  },
  eagle: {
    zone: 'canyon', name: 'The Fog Eagle', level: 3, attacks: ['fly', 'throw'], ways: ['crash'], bowls: 4,
    body: { r: 1.2, high: 2.0, keep: 6 },
    pillar: { r: 0.9, high: 4.2, ring: 7 },
    blurb: 'High up the canyon, the fog has gathered round a ledge of rock above the drop. An eagle, wings wider than a house, circles in it, screaming, and dives. Four rock spires stand round the ledge, their fire bowls cold.',
    go: 'Climb up onto the ledge',
    freed: 'It streams off the eagle in rags and is gone. Golden again, the eagle lands on a spire, folds its great wings, and bows its head to her.',
    gift: 'It drops something from its talons: a page, torn from a notebook, a map drawn on it in Hazel’s hand. Over the mountains, an arrow pointing north, and one word: <b>Hurry</b>.',
  },
  stag: {
    zone: 'forest', name: 'The Fog Stag', level: 4, attacks: ['strike', 'twice'], ways: ['sneak'], bowls: 4,
    body: { r: 1.2, high: 2.8, keep: 5.5 },
    pillar: { r: 1.1, high: 5, ring: 7 },
    blurb: 'Deep in the Gloomwood, the fog has gathered in a ring of ancient oaks. A stag stands in it, taller than a cottage, its antlers hung with fog, and the roots of the trees writhe under the ground round it. Four of the oaks have fire bowls at their feet, cold.',
    go: 'Step into the ring of oaks',
    freed: 'It streams off the stag in rags and is gone. The stag lowers its great head, breathes warm on her hands, and walks away into the trees without a sound.',
    gift: 'Where it stood: a heavy iron key on a red cord. A lamplighter’s key, for the great lanterns. Grandma Hazel’s. Why would she leave this behind?',
  },
  bear: {
    zone: 'mountain', name: 'The Fog Bear', level: 5, attacks: ['throw', 'wave'], ways: ['stomp', 'carry'], bowls: 5,
    body: { r: 1.35, high: 2.9, keep: 5.5 },
    pillar: { r: 1.0, high: 4, ring: 7 },
    blurb: 'Up by the high pass, the fog has gathered on a shelf of rock below the peaks. A bear the size of a hayrick rears up out of it, roaring, and the whole mountain shakes. Five cairns of stones stand round the shelf, their fire bowls cold.',
    go: 'Climb up onto the shelf',
    freed: 'It streams off the bear in rags and is gone. The bear sits down heavily, rubs its nose with a paw, and yawns an enormous yawn.',
    gift: 'It shuffles to its cave and back with something hooked on a claw: Hazel’s coat, the thick one with wooden toggles. Folded in a pocket, a note: <i>Wren, if you find this, the fire is in the north. Keep it lit.</i>',
  },
  wolf: {
    zone: 'snow', name: 'The Fog Wolf', level: 6, attacks: ['wave', 'twice'], ways: ['flare', 'crash'], bowls: 5,
    body: { r: 1.15, high: 2.2, keep: 5 },
    pillar: { r: 0.95, high: 4, ring: 7 },
    blurb: 'Out on the ice, the fog has gathered round the frozen lake. A great white wolf paces in it, its breath freezing as it howls, and the ice rings with it. Five pillars of ice stand round the lake, their fire bowls cold.',
    go: 'Step out onto the ice',
    freed: 'It streams off the wolf in rags and is gone. The wolf sits, tall and calm, and turns its head to the north, towards the smoke on the horizon.',
    gift: 'It noses something across the ice to her: a silver locket on a chain. Inside, a tiny picture: Wren, aged six, gap-toothed and grinning. Grandma Hazel’s. She’s close now.',
  },
  // The last of all: not a creature, but the fog itself, gathered at the crater's edge round the
  // dying First Flame. It fights in three rounds, each with ways from the fights before.
  heart: {
    zone: 'volcano', name: 'The Heart of the Fog', level: 7, attacks: ['wave', 'throw', 'strike', 'twice'], ways: ['crash', 'carry', 'stomp', 'flare'], bowls: 6, last: true,
    rounds: [
      { ways: ['crash'], attacks: ['wave'] },
      { ways: ['carry', 'stomp'], attacks: ['throw'] },
      { ways: ['flare', 'crash'], attacks: ['twice', 'strike'] },
    ],
    body: { r: 1.6, high: 4.2, keep: 6 },
    pillar: { r: 1.0, high: 4.4, ring: 8.4 },
    R: 14,
    blurb: 'At the top of the world, on the edge of the crater, the fog is thickest of all. It has gathered into something taller than a house, with a cold light at its heart, and it moves as if it means to. Behind it, at the crater’s edge, an old stone hearth, and a flame so small it’s hardly there. And someone kneeling beside it. Six columns of black rock stand round the edge, their fire bowls cold.',
    go: 'Step up onto the crater’s edge',
    freed: 'The great shape of fog tears apart, and streams away into the cold sky.',
    gift: '',
  },
};
for (const [id, b] of Object.entries(BOSSES)) Object.assign(b, { id, phases: phases(b.level), freedKey: `${id}Freed` });

/** The boss of a zone, if it has one here. */
export const bossOf = (zone) => Object.values(BOSSES).find((b) => b.zone === zone);
