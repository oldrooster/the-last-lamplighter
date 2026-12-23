// What the Canyon Rapids look like: the Log Flume's river (flume.js), running instead between sheer
// walls of the canyon's banded rock, the water green-brown, Wren on a raft of lashed logs.
import { buildFlume } from './flume.js';
import { CANYON_BANDS } from './canyon.js';

export const RAPIDS = {
  fog: ['#d6ad94', '#2a2230'], hemi: ['#ffe8d8', '#5a3024', '#8a7aa0'], sunColor: '#ffd8b0', water: '#4f7466',
  rocks: ['#9a4a34', '#8a4a48', '#a65a3c', '#7a4446'], green: ['#8a9a6a', '#7a8a5e', '#9aa878'], far: '#8a4434', bed: '#6a4436',
  tall: 1.3, trees: null, walls: CANYON_BANDS, raft: true, seed: 83,
};
export const buildRapids = (dash) => buildFlume(dash, RAPIDS);
