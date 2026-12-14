// The lake's nine species, three fishing spots and the tackle shop's upgrade tracks.
// Every fish has a home depth, a favourite time of day, a temperament in the fight
// (steady pull, sudden surges, or a heavy dead-weight) and its own painted look.
export const DEPTHS = [
  { name: 'Shallows', key: '1', y: 392 },
  { name: 'Mid-water', key: '2', y: 512 },
  { name: 'The Deep', key: '3', y: 632 },
];

export const SPOTS = [
  { name: 'Reed Shallows', blurb: 'Warm, weedy, full of small bright fish.', tint: '#2e7d6b' },
  { name: 'Sunken Pier', blurb: 'Old posts and a drowned boat hide the hunters.', tint: '#2b6a8a' },
  { name: 'Deep Channel', blurb: 'Cold dark water. Big things move down there.', tint: '#1d4e6e' },
];

// time: favourite slice of the day (0 = dawn, 0.5 = midday, 1 = night); spread: how wide it bites.
// fight: 'steady' | 'surge' | 'heavy' | 'wild'. strength scales the pull; stamina how long it lasts.
export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', depth: 0, spots: [0, 1], time: 0.35, spread: 0.55,
    cm: [9, 16], value: 4, strength: 0.35, stamina: 0.5, fight: 'steady', rarity: 1,
    shape: 'sleek', body: '#f28c3c', belly: '#ffd9a0', fin: '#d95f26', pattern: 'stripe', patternColor: '#b84a1d' },
  { id: 'dace', name: 'Silver Dace', depth: 0, spots: [0, 1, 2], time: 0.5, spread: 0.6,
    cm: [14, 24], value: 7, strength: 0.5, stamina: 0.7, fight: 'surge', rarity: 1,
    shape: 'sleek', body: '#c8d6dd', belly: '#f4f8f9', fin: '#8fb3c2', pattern: 'scales', patternColor: '#9db9c4' },
  { id: 'perch', name: 'Reed Perch', depth: 0, spots: [0, 1], time: 0.25, spread: 0.5,
    cm: [18, 34], value: 13, strength: 0.75, stamina: 1.0, fight: 'surge', rarity: 2,
    shape: 'spiky', body: '#5d9b4a', belly: '#e8e3b0', fin: '#d96f32', pattern: 'bars', patternColor: '#2f5d2e' },
  { id: 'carp', name: 'Mossback Carp', depth: 1, spots: [0, 1, 2], time: 0.55, spread: 0.6,
    cm: [30, 58], value: 24, strength: 1.0, stamina: 1.5, fight: 'heavy', rarity: 2,
    shape: 'round', body: '#8a7a3d', belly: '#e3d29a', fin: '#6e5f2c', pattern: 'scales', patternColor: '#6e5f2c' },
  { id: 'koi', name: 'Lantern Koi', depth: 1, spots: [0, 1], time: 0.08, spread: 0.3,
    cm: [32, 55], value: 65, strength: 0.95, stamina: 1.4, fight: 'wild', rarity: 4,
    shape: 'round', body: '#f6efe2', belly: '#ffffff', fin: '#f2b04a', pattern: 'patches', patternColor: '#e4572e' },
  { id: 'pike', name: 'Pier Pike', depth: 1, spots: [1, 2], time: 0.7, spread: 0.45,
    cm: [45, 85], value: 48, strength: 1.35, stamina: 1.3, fight: 'surge', rarity: 3,
    shape: 'long', body: '#4a7a52', belly: '#dfe6c8', fin: '#39543f', pattern: 'spots', patternColor: '#e8e0a8' },
  { id: 'catfish', name: 'Velvet Catfish', depth: 2, spots: [1, 2], time: 0.85, spread: 0.45,
    cm: [50, 95], value: 70, strength: 1.5, stamina: 2.0, fight: 'heavy', rarity: 3,
    shape: 'catfish', body: '#5b5470', belly: '#b8b0c8', fin: '#453f57', pattern: 'mottle', patternColor: '#3c3750' },
  { id: 'eel', name: 'Moon Eel', depth: 2, spots: [2], time: 0.97, spread: 0.28,
    cm: [60, 110], value: 95, strength: 1.25, stamina: 1.7, fight: 'wild', rarity: 4,
    shape: 'eel', body: '#7fd4c9', belly: '#d8fff4', fin: '#4aa79b', pattern: 'glow', patternColor: '#eafff8' },
  { id: 'captain', name: 'Old Captain', depth: 2, spots: [2], time: 0.8, spread: 0.35,
    cm: [90, 130], value: 220, strength: 1.9, stamina: 2.6, fight: 'wild', rarity: 5,
    shape: 'round', body: '#b8862e', belly: '#f2dd9e', fin: '#8a5f1d', pattern: 'scales', patternColor: '#8a5f1d' },
];

export const UPGRADES = [
  { id: 'rod', name: 'Rod', levels: ['Willow Rod', 'Carbon Rod', 'Moonwood Rod'],
    blurb: 'A kinder bend: tension climbs slower and falls faster.', costs: [60, 160] },
  { id: 'reel', name: 'Reel', levels: ['Tin Reel', 'Brass Reel', 'River Reel'],
    blurb: 'Wind line in faster while the fish rests.', costs: [55, 150] },
  { id: 'line', name: 'Line', levels: ['Hemp Line', 'Silk Line', 'Spider Line'],
    blurb: 'Holds longer in the red before it snaps.', costs: [50, 140] },
  { id: 'lure', name: 'Lure', levels: ['Bread Crust', 'Copper Spinner', 'Glow Lure'],
    blurb: 'Bites come sooner, and rarer fish come looking.', costs: [70, 190] },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }

// How keen a species is right now: home spot, home depth and favourite hour all count.
export function appetite(species, spot, depth, dayT, lureLevel) {
  let w = species.spots.includes(spot) ? 1 : 0.06;
  w *= species.depth === depth ? 1 : (Math.abs(species.depth - depth) === 1 ? 0.3 : 0.05);
  const dt = Math.abs(dayT - species.time);
  w *= Math.max(0.04, 1 - dt / species.spread);
  if (species.rarity >= 4) w *= 0.22 + lureLevel * 0.22;
  if (species.id === 'captain') w *= 0.16;
  return w;
}
