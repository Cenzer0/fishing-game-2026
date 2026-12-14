// Staged moments for screenshots (?shot=cover|bite|log|dusk): real game states,
// frozen mid-beat so the frame shows the fight, the bite, the log and the night.
import { SPECIES, speciesById } from './species.js';

function addCatch(g, id, cm, value, when) {
  const species = speciesById(id);
  g.catches.push({ species, cm, kg: Math.round(Math.pow(cm / 42, 2.6) * 100) / 100, value, trophy: cm > species.cm[1] * 0.9, perfect: false, when });
}
function ambientFor(g, spot) {
  const pool = SPECIES.filter((s) => s.spots.includes(spot) && s.rarity <= 3);
  g.ambient = [];
  for (let i = 0; i < 9; i++) {
    const sp = pool[i % pool.length];
    g.ambient.push({
      species: sp, dir: i % 2 ? -1 : 1,
      x: 430 + ((i * 173) % 800), y: [392, 512, 632][sp.depth] + ((i * 37) % 70) - 35,
      len: 58 + (i % 4) * 17, speed: 18, phase: i * 1.9, bobSeed: i * 2.7,
    });
  }
}
function daySoFar(g) {
  addCatch(g, 'minnow', 14.2, 6, '06:10');
  addCatch(g, 'perch', 29.5, 18, '06:48');
  addCatch(g, 'dace', 21.0, 9, '07:25');
  addCatch(g, 'carp', 47.8, 31, '08:02');
  addCatch(g, 'perch', 32.1, 22, '08:40');
  g.best = g.catches[3];
}

export function applyShot(g, name) {
  g.shotMode = true;
  g.time = 14.6;
  g.message = ''; g.messageT = 0;
  if (name === 'cover') {
    // Dawn, mid-fight: a Lantern Koi surging against a bowed rod, log already filling.
    g.phase = 'fight'; g.dayT = 0.07; g.spot = 0; g.depth = 1;
    g.coins = 184; g.score = 1240;
    daySoFar(g);
    addCatch(g, 'koi', 41.0, 58, '09:05');
    ambientFor(g, 0);
    g.bait = { x: 820, y: 512 };
    g.hooked = { species: speciesById('koi'), cm: 52.4, kg: 1.74, value: 96, trophy: true,
      x: 748, y: 448, dist: 430, startDist: 780, stamina: 1.1, state: 'surge', stateT: 9, dir: -1, phase: 1.2, len: 178 };
    g.tension = 76;
  } else if (name === 'bite') {
    // Mid-morning at the Sunken Pier: the bobber plunges, a pike is on the bait.
    g.phase = 'bite'; g.dayT = 0.34; g.spot = 1; g.depth = 1;
    g.coins = 96; g.score = 640;
    daySoFar(g);
    ambientFor(g, 1);
    g.bait = { x: 905, y: 512 };
    g.bobber = { x: 905, y: 319 };
    g.biteT = 0.5; g.bobDip = 1.6;
    g.ambient = g.ambient.filter((f) => Math.abs(f.x - 905) > 170 || Math.abs(f.y - 512) > 95);
    g.visitor = { species: speciesById('pike'), x: 862, y: 508, len: 172, phase: 0.8, dir: 1 };
  } else if (name === 'log') {
    // The catch log and tackle shop, midday, seven species already in the book.
    g.phase = 'aim'; g.shopOpen = true; g.dayT = 0.55; g.spot = 1; g.depth = 1;
    g.coins = 263; g.score = 2180;
    g.upgrades = { rod: 1, reel: 1, line: 0, lure: 1 };
    daySoFar(g);
    addCatch(g, 'koi', 44.6, 71, '09:12');
    addCatch(g, 'pike', 68.3, 57, '10:31');
    addCatch(g, 'carp', 55.0, 42, '11:20');
    addCatch(g, 'catfish', 71.9, 64, '12:05');
    g.best = g.catches[5];
    ambientFor(g, 1);
  } else if (name === 'dusk') {
    // Night in the Deep Channel: lantern lit, stars out, a glowing Moon Eel on.
    g.phase = 'fight'; g.dayT = 0.97; g.spot = 2; g.depth = 2;
    g.coins = 342; g.score = 3410;
    daySoFar(g);
    addCatch(g, 'koi', 44.6, 71, '09:12');
    addCatch(g, 'pike', 68.3, 57, '10:31');
    addCatch(g, 'catfish', 83.4, 88, '19:44');
    addCatch(g, 'carp', 52.0, 38, '20:15');
    g.best = g.catches[7];
    ambientFor(g, 2);
    g.bait = { x: 860, y: 632 };
    g.hooked = { species: speciesById('eel'), cm: 98.6, kg: 2.4, value: 128, trophy: true,
      x: 952, y: 508, dist: 634, startDist: 840, stamina: 0.9, state: 'pull', stateT: 9, dir: -1, phase: 2.4, len: 196 };
    g.tension = 57;
  }
}
