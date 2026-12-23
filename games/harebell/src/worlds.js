// What makes each world what it is: its ground and its paths, what grows and
// stands there, its light, what floats in its air. No drawing here.
//
//   things   [sprite, how often, nearest to the paths, farthest, how much it sways]
//   verge    small things that line the paths, and `grass` what stands between them
//   ink      rim: the dark edge of a path. pool: the shade on the hill, top, middle, foot
//   blades   two colours for the strokes on the ground, and what they are
//   sky      how strongly the hour gives way to the world's own light, and that light
//   air      what drifts by; `thick` air has twice as much of it
//   far      which set of far hills stands behind it (see vistas.js)
//   sky2     sprites that only its sky uses
//   birds    whether cranes and butterflies come here. open: whether there is a sky with a sun

import { mix } from './paint.js?v=51980154';

const GRASS = ['rgba(255,250,180,.32)', 'rgba(12,72,70,.3)', 'grass'];
const GREEN = { rim: 'rgba(26,74,62,.3)', pool: [[255, 243, 183, .36], [42, 113, 97, .07], [16, 76, 92, .54]] };
const green = { far: 'hills', birds: true, open: true, lilies: true, grass: 'grass', verge: ['harebell', 'daisy', 'gold', 'heather'], ink: GREEN, blades: GRASS, water: [44, 126, 152], sky: 0 };

export const LANDS = {
  meadow: { ...green, air: 'seed', ground: [116, 168, 100], path: [236, 206, 150], bloom: [[255, 246, 214], [246, 204, 110], [232, 132, 100]], n: 7, things: [['treeRound', 1.4, 3.9, 15, 1], ['treeCloud', 1.6, 4.2, 15, 1], ['hawthorn', 1.1, 4, 14, 1], ['willow', 0.6, 4.2, 13, 1.4], ['bush', 2, 3.2, 14, 0.6], ['sheep', 1.2, 3, 11, 0], ['haystack', 0.5, 3.8, 12, 0], ['fence', 0.7, 3, 8, 0], ['poppy', 3, 2, 8, 3], ['daisy', 2, 2, 8, 3], ['gold', 1.6, 2, 8, 3], ['harebell', 2.6, 2, 8, 3], ['tuft', 2, 2, 9, 3]] },
  wood: { ...green, air: 'leaf', ground: [74, 140, 106], path: [214, 182, 138], bloom: [[206, 226, 150], [248, 238, 212], [150, 146, 226]], n: 13, things: [['treeCloud', 4, 3.9, 15, 1], ['treeTall', 1.6, 3.4, 15, 0.7], ['pine', 4, 3.4, 15, 0.6], ['birch', 3, 3.2, 14, 1], ['stag', 0.3, 3.6, 8, 0], ['fern', 3, 2, 9, 2.4], ['foxglove', 2.4, 2.1, 7, 2], ['mushroom', 2, 2, 7, 0], ['bush', 2, 3.1, 12, 0.6], ['harebell', 1.8, 2, 7, 3]] },
  moor: { ...green, far: 'heath', air: 'heath', verge: ['heather', 'harebell', 'heather', 'daisy'], ground: [144, 140, 124], path: [226, 208, 190], bloom: [[196, 146, 200], [222, 176, 214], [250, 232, 190]], n: 9, things: [['menhir', 2.6, 3.1, 13, 0], ['cross', 0.8, 3, 7, 0], ['stag', 0.5, 3.6, 10, 0], ['boulder', 2.4, 2.8, 13, 0], ['heather', 9, 2, 10, 2.4], ['tuft', 2, 2, 9, 3], ['hawthorn', 0.5, 5, 14, 1], ['harebell', 2, 2, 8, 3], ['tower', 0.16, 7, 13, 0], ['bush', 1, 3.2, 12, 0.6]],
    ink: { rim: 'rgba(62,48,82,.3)', pool: [[255, 236, 214, .36], [120, 84, 130, .1], [58, 52, 104, .5]] }, sky: .4, light: { top: [96, 130, 186], mid: [206, 196, 214], low: [255, 220, 186] } },
  village: { ...green, air: 'petal', ground: [140, 174, 92], path: [240, 210, 166], bloom: [[250, 206, 122], [240, 150, 130], [255, 246, 220]], n: 8, things: [['cottage', 2.2, 5.2, 13, 0], ['windmill', 0.5, 6, 13, 0], ['lantern', 2, 2.5, 3.4, 0], ['sheep', 1.4, 3, 10, 0], ['haystack', 0.9, 4, 12, 0], ['fence', 2, 2.9, 8, 0], ['hawthorn', 1, 4, 15, 1], ['treeCloud', 1, 4.2, 15, 1], ['bush', 2, 3.2, 13, 0.6], ['foxglove', 2, 2.1, 7, 2], ['poppy', 2, 2, 8, 3], ['gold', 2, 2, 8, 3]] },

  shore: { far: 'shore', birds: true, open: true, grass: 'marram', verge: ['thrift', 'shells', 'thrift', 'shells'], air: 'spray',
    ground: [226, 200, 150], path: [252, 236, 204], bloom: [[255, 250, 232], [240, 160, 150], [120, 176, 180]], n: 8,
    things: [['seastack', 1.5, 4.6, 15, 0], ['currach', 1.3, 3.5, 11, 0], ['lighthouse', 0.34, 6, 13, 0], ['nets', 1, 3.6, 9, 0.3], ['seal', 1.3, 3.1, 9, 0], ['gull', 1.6, 2.5, 10, 0], ['driftwood', 1.2, 2.9, 10, 0], ['boulder', 1, 3, 13, 0], ['marram', 5, 2, 13, 2.6], ['thrift', 3, 2, 8, 2], ['shells', 3, 1.95, 7, 0]],
    ink: { rim: 'rgba(150,104,84,.34)', pool: [[255, 248, 214, .4], [214, 160, 120, .06], [92, 104, 132, .44]] },
    blades: ['rgba(255,250,226,.5)', 'rgba(150,104,84,.26)', 'ripple'], patch: ['rgba(255,248,218,.32)', 'rgba(120,164,170,.2)'], water: [38, 128, 156], sky: .55,
    light: { top: [66, 158, 190], mid: [178, 224, 214], low: [255, 232, 192] } },

  snow: { far: 'snow', birds: true, open: true, thick: true, grass: 'frostgrass', verge: ['snowdrop', 'frostgrass', 'snowdrop', 'frostgrass'], air: 'snow',
    ground: [226, 236, 246], path: [166, 188, 220], bloom: [[255, 255, 255], [190, 214, 236], [246, 224, 224]], n: 9,
    things: [['snowfir', 5, 3.5, 15, 0.4], ['curltree', 1.7, 4, 14, 0.5], ['snowcot', 0.9, 5.4, 13, 0], ['snowman', 0.5, 2.9, 7, 0], ['icelantern', 1.3, 2.5, 5, 0], ['drift', 2.4, 2.9, 13, 0], ['reindeer', 0.6, 3.5, 9, 0], ['snowdrop', 2.4, 2, 7, 2], ['frostgrass', 3, 2, 9, 2]],
    ink: { rim: 'rgba(92,122,170,.32)', pool: [[255, 246, 232, .5], [150, 184, 224, .1], [84, 112, 170, .5]] },
    blades: ['rgba(255,255,255,.85)', 'rgba(112,146,192,.28)', 'ripple'], patch: ['rgba(255,255,255,.5)', 'rgba(128,164,208,.2)'], water: [96, 152, 196], sky: .72,
    light: { top: [112, 152, 204], mid: [198, 214, 234], low: [255, 232, 218] } },

  amber: { far: 'amber', birds: true, open: true, lilies: true, grass: 'drygrass', verge: ['fallen', 'fallen', 'gold', 'mushroom'], air: 'maple',
    ground: [206, 150, 82], path: [246, 220, 172], bloom: [[214, 92, 62], [244, 186, 92], [255, 236, 190]], n: 12,
    things: [['maple', 6, 3.9, 15, 1], ['goldbirch', 2.6, 3.3, 14, 1], ['rowan', 1.6, 3.1, 12, 0.6], ['pumpkin', 1.6, 2.6, 8, 0], ['sheaf', 1.2, 3, 10, 0], ['scarecrow', 0.4, 3.4, 8, 0], ['leafpile', 1.2, 2.8, 9, 0], ['fox', 0.5, 2.7, 6, 0], ['hedgehog', 0.7, 2.2, 5, 0], ['fallen', 4, 2, 9, 0], ['mushroom', 1.6, 2, 7, 0], ['drygrass', 3, 2, 10, 2.6]],
    ink: { rim: 'rgba(122,60,48,.32)', pool: [[255, 240, 180, .42], [196, 88, 52, .08], [104, 48, 84, .46]] },
    blades: ['rgba(255,232,160,.42)', 'rgba(136,62,44,.28)', 'grass'], patch: ['rgba(255,226,140,.24)', 'rgba(170,66,48,.18)'], water: [62, 122, 142], sky: .7,
    light: { top: [116, 150, 176], mid: [244, 208, 158], low: [255, 190, 116] } },

  deep: { far: 'deep', thick: true, grass: 'eelgrass', verge: ['anemone', 'shells', 'eelgrass', 'anemone'], air: 'bubble', dark: true,
    ground: [112, 168, 158], path: [240, 224, 184], bloom: [[246, 160, 130], [250, 220, 160], [150, 220, 210]], n: 11,
    things: [['kelp', 5, 3.5, 15, 2.6], ['coral', 3, 2.9, 12, 0.7], ['seafan', 2.2, 3, 12, 1], ['vases', 1.8, 2.9, 11, 0], ['wreck', 0.35, 6, 12, 0], ['ruin', 0.7, 4, 13, 0], ['jelly', 1.5, 2.9, 10, 1, 1.3, 3.4], ['shoal', 1.3, 3, 10, 0, 0.7, 2.6], ['anemone', 3, 2, 8, 2], ['shells', 1.6, 2, 7, 0], ['eelgrass', 4, 2, 10, 4]],
    ink: { rim: 'rgba(14,66,92,.36)', pool: [[176, 236, 214, .34], [30, 124, 140, .16], [12, 44, 96, .62]] },
    blades: ['rgba(214,255,232,.34)', 'rgba(10,64,92,.3)', 'ripple'], patch: ['rgba(214,250,220,.2)', 'rgba(12,72,104,.2)'], water: [18, 62, 104], sky: 1, fixed: { tint: [22, 60, 120], a: .1, night: .2 },
    light: { top: [128, 214, 202], mid: [44, 146, 168], low: [92, 184, 184] }, dusk: { top: [30, 92, 132], mid: [18, 66, 114], low: [40, 106, 142] } },

  hollow: { far: 'hollow', grass: 'glowfern', verge: ['littlecaps', 'glowfern', 'littlecaps', 'glowfern'], air: 'spore', dark: true,
    ground: [92, 88, 140], path: [186, 172, 204], bloom: [[150, 240, 226], [226, 176, 246], [255, 222, 160]], n: 10,
    things: [['bigcaps', 5, 3.7, 15, 0.3], ['crystals', 2.4, 3, 13, 0], ['root', 1.7, 4, 14, 0], ['dripstone', 2.4, 3, 13, 0], ['fairydoor', 0.9, 3.9, 9, 0], ['littlecaps', 4, 2, 8, 0.8], ['glowfern', 4, 2, 9, 2.4]],
    ink: { rim: 'rgba(36,26,74,.42)', pool: [[196, 170, 230, .26], [66, 56, 130, .12], [26, 20, 74, .6]] },
    blades: ['rgba(170,240,232,.26)', 'rgba(30,22,74,.34)', 'grass'], patch: ['rgba(150,226,224,.13)', 'rgba(36,26,90,.24)'], water: [50, 110, 150], sky: 1, fixed: { tint: [44, 30, 104], a: .2, night: .82 },
    light: { top: [38, 32, 78], mid: [78, 66, 128], low: [150, 118, 170] }, dusk: { top: [24, 22, 62], mid: [52, 48, 106], low: [104, 88, 146] } },

  // an old orchard in blossom, with red bridges and lanterns of stone
  blossom: { far: 'blossom', birds: true, open: true, lilies: true, thick: true, grass: 'softgrass', verge: ['petals', 'iris', 'petals', 'petals'], air: 'sakura',
    ground: [178, 196, 142], path: [252, 226, 214], bloom: [[250, 178, 192], [255, 222, 218], [236, 142, 170]], n: 10,
    things: [['cherry', 6, 3.9, 15, 0.8], ['weeping', 2, 3.8, 13, 1], ['bamboo', 1.6, 4, 14, 1.2], ['moonbridge', 1.1, 3.9, 11, 0], ['stonelamp', 1.6, 2.6, 7, 0], ['parasol', 1, 2.7, 8, 0], ['crane', 1, 2.7, 9, 0], ['iris', 2.6, 2, 8, 2], ['petals', 5, 1.95, 9, 0], ['softgrass', 3, 2, 10, 2.6]],
    ink: { rim: 'rgba(160,84,108,.3)', pool: [[255, 240, 226, .4], [226, 140, 166, .1], [96, 82, 140, .44]] },
    blades: ['rgba(255,238,228,.42)', 'rgba(96,120,110,.26)', 'grass'], patch: ['rgba(255,206,212,.42)', 'rgba(120,150,120,.16)'], water: [92, 150, 178], sky: .64,
    light: { top: [138, 160, 214], mid: [248, 202, 214], low: [255, 230, 206] } },

  // rose-red sand, striped rock and the tents of people passing through
  dunes: { far: 'dunes', open: true, sky2: ['balloon'], grass: 'sandgrass', verge: ['aloe', 'sandgrass', 'aloe', 'sandgrass'], air: 'sand',
    ground: [228, 142, 108], path: [255, 226, 180], bloom: [[255, 214, 150], [214, 90, 78], [250, 236, 206]], n: 9,
    things: [['palm', 3, 3.7, 14, 1], ['cactus', 2.6, 2.9, 12, 0], ['sandrock', 2.2, 4.2, 15, 0], ['tent', 1.5, 5, 12, 0], ['camel', 1.1, 3.6, 10, 0], ['waterjars', 1.1, 2.6, 7, 0], ['rugline', 0.8, 3.5, 8, 0.2], ['fennec', 1, 2.5, 6, 0], ['aloe', 3, 2, 9, 0.8], ['sandgrass', 4, 2, 11, 2.6]],
    ink: { rim: 'rgba(150,66,58,.36)', pool: [[255, 238, 196, .42], [206, 84, 76, .1], [112, 50, 96, .46]] },
    blades: ['rgba(255,226,176,.6)', 'rgba(150,58,66,.3)', 'ripple'], patch: ['rgba(255,222,160,.34)', 'rgba(166,58,76,.16)'], water: [38, 142, 152], sky: .68,
    light: { top: [46, 134, 166], mid: [244, 210, 168], low: [255, 178, 126] } },

  // where the hill is warm from inside: trees of flame, and somebody asleep on gold
  ember: { far: 'ember', grass: 'cinder', verge: ['emberflower', 'cinder', 'emberflower', 'cinder'], air: 'spark', dark: true,
    ground: [92, 66, 90], path: [206, 158, 152], bloom: [[255, 160, 80], [240, 96, 76], [255, 214, 130]], n: 9,
    things: [['firetree', 5, 3.8, 15, 0.7], ['basalt', 2.6, 3.4, 14, 0], ['vent', 1.6, 3.6, 12, 0], ['obsidian', 2, 2.9, 11, 0], ['dragon', 0.7, 4.4, 9, 0], ['salamander', 1, 2.3, 5, 0], ['emberflower', 4, 2, 8, 2], ['cinder', 4, 2, 10, 2]],
    ink: { rim: 'rgba(255,124,58,.42)', pool: [[255, 168, 108, .26], [140, 50, 66, .12], [30, 18, 50, .6]] },
    blades: ['rgba(255,164,92,.34)', 'rgba(28,14,36,.38)', 'grass'], patch: ['rgba(255,136,66,.15)', 'rgba(28,14,38,.26)'], water: [44, 158, 170], sky: 1, fixed: { tint: [92, 22, 56], a: .1, night: .6 },
    light: { top: [66, 36, 82], mid: [168, 64, 88], low: [255, 160, 92] }, dusk: { top: [36, 20, 58], mid: [110, 40, 74], low: [228, 110, 70] } },

  // the country on top of the clouds
  aloft: { far: 'aloft', birds: true, open: true, thick: true, grass: 'wispgrass', verge: ['starflower', 'wispgrass', 'starflower', 'wispgrass'], air: 'feather',
    ground: [226, 214, 238], path: [255, 224, 176], bloom: [[255, 255, 252], [255, 206, 196], [190, 200, 244]], n: 9,
    things: [['puff', 5, 3.1, 15, 0], ['islet', 2.4, 4, 13, 0, 0.6, 2.2], ['balloon', 1.8, 3.8, 13, 0, 0.3, 1.8], ['mast', 1.4, 2.8, 9, 0], ['swan', 1.4, 2.8, 9, 0], ['starflower', 4, 2, 8, 2], ['wispgrass', 4, 2, 10, 1.6]],
    ink: { rim: 'rgba(168,118,176,.34)', pool: [[255, 246, 228, .5], [220, 176, 226, .12], [118, 116, 200, .46]] },
    blades: ['rgba(255,255,255,.85)', 'rgba(152,130,200,.28)', 'ripple'], patch: ['rgba(255,255,255,.5)', 'rgba(170,150,220,.22)'], water: [112, 166, 224], sky: .7,
    light: { top: [88, 136, 216], mid: [196, 198, 242], low: [255, 212, 200] } },

  // a page of the old book, still wet
  vellum: { far: 'vellum', open: true, sky2: ['wheel'], grass: 'inkgrass', verge: ['inkvine', 'inkvine', 'inkgrass', 'inkvine'], air: 'gild',
    ground: [234, 208, 154], path: [138, 184, 176], bloom: [[208, 70, 54], [54, 90, 164], [240, 186, 76]], n: 8,
    things: [['knottree', 5, 3.8, 14, 0], ['initial', 2, 3.2, 11, 0], ['quill', 1.4, 3.2, 10, 0.4], ['bookstack', 1.4, 2.8, 8, 0], ['peacock', 1.2, 3.5, 9, 0], ['candle', 1.3, 2.6, 6, 0], ['snail', 1.3, 2.2, 6, 0], ['inkvine', 4, 2, 9, 1.4], ['inkgrass', 3, 2, 9, 2]],
    ink: { rim: 'rgba(54,60,120,.5)', pool: [[255, 246, 214, .42], [214, 150, 84, .08], [108, 60, 88, .42]] },
    blades: ['rgba(190,70,54,.34)', 'rgba(54,90,164,.28)', 'ripple'], patch: ['rgba(255,240,196,.4)', 'rgba(196,120,72,.16)'], water: [54, 104, 172], sky: .95,
    light: { top: [236, 170, 108], mid: [252, 216, 172], low: [255, 240, 208] } },
};

// little things, which stand close to the paths and are not seen from far off
export const SMALL = new Set(['tuft', 'daisy', 'gold', 'harebell', 'heather', 'fern', 'mushroom', 'poppy', 'foxglove', 'reeds', 'grass',
  'marram', 'thrift', 'shells', 'snowdrop', 'frostgrass', 'fallen', 'drygrass', 'hedgehog', 'anemone', 'eelgrass', 'littlecaps', 'glowfern',
  'petals', 'iris', 'softgrass', 'aloe', 'sandgrass', 'fennec', 'emberflower', 'cinder', 'salamander', 'starflower', 'wispgrass', 'inkvine', 'inkgrass', 'snail']);
// how wide a shadow each lies on; things not listed get .82
export const SHADE = { cottage: 2, snowcot: 2, windmill: 1.3, lantern: .3, seastack: 1.15, lighthouse: 1, currach: 1.3, wreck: 2, gull: .3, jelly: .4, shoal: .6, fairydoor: 1.5, icelantern: .45, snowman: .5, pumpkin: .6,
  stonelamp: .5, moonbridge: 1.7, parasol: .6, crane: .4, bamboo: .9, tent: 1.9, camel: 1.1, sandrock: 1.2, rugline: 1.4, basalt: 1.1, vent: 1.1, dragon: 1.8, puff: 1.6, islet: 1, balloon: .5, mast: .4, candle: .4, quill: .55, bookstack: .8, initial: .6 };

const lerp = (a, b, t) => a + (b - a) * t;
// The hour as it looks in one world. It bends to the world's own light by day
// and less so by night, except where the sky does not reach at all.
export function lightIn(P, name) {
  const L = LANDS[name], Q = { ...P, open: L.open ? 1 : 0, dark: L.dark ? 1 : P.night, pool: L.ink.pool };
  if (!L.sky) return Q;
  const low = 1 - (P.sun ? P.sun.up : 0), k = L.open ? L.sky * (1 - P.night) * (P.sun ? 1 - low * low * .5 : .5) : 1;
  const to = L.dusk ? { top: mix(L.light.top, L.dusk.top, P.night), mid: mix(L.light.mid, L.dusk.mid, P.night), low: mix(L.light.low, L.dusk.low, P.night) } : L.light;
  for (const c of ['top', 'mid', 'low']) Q[c] = mix(P[c], to[c], k);
  if (L.fixed) { Q.tint = L.fixed.tint; Q.a = L.fixed.a + .16 * P.night; Q.night = Math.max(L.fixed.night, P.night * .85); }
  return Q;
}
// somewhere between two worlds
export function between(A, B, u) {
  if (!u) return A;
  const Q = { ...A };
  for (const c of ['top', 'mid', 'low', 'tint']) Q[c] = mix(A[c], B[c], u);
  for (const c of ['a', 'night', 'open', 'dark']) Q[c] = lerp(A[c], B[c], u);
  Q.pool = A.pool.map((c, i) => [...mix(c, B.pool[i], u), lerp(c[3], B.pool[i][3], u)]);
  return Q;
}
