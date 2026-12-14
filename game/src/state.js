// The day's logic: cast, wait, read the nibble, hook on the bite, then a tension
// fight where holding winds the fish in and letting go keeps the line alive.
import { DEPTHS, SPECIES, UPGRADES, appetite, speciesById } from './species.js';
import { clamp, lerp, makeRng } from './rng.js';
import { WATER_Y } from './world.js';

export const DAY_SECONDS = 300; // dawn 05:30 to night 21:30 in five real minutes

export function createGame(seed) {
  const rng = makeRng(seed);
  const g = {
    rng, time: 0, phase: 'title', paused: false, shopOpen: false,
    dayT: 0.02, spot: 0, depth: 1,
    coins: 25, score: 0, catches: [], best: null,
    upgrades: { rod: 0, reel: 0, line: 0, lure: 0 },
    aimX: 880, charge: 0, chargeDir: 1, castT: 0,
    bobber: { x: 470, y: 128 }, bait: { x: 880, y: DEPTHS[1].y }, sinking: 0,
    feedingX: 940, inRing: false,
    visitor: null, waitT: 0, nibbleT: 0, nibblesLeft: 0, biteT: 0, bobDip: 0,
    hooked: null, tension: 0, snapT: 0, slackT: 0, reeling: false, reelClickT: 0,
    banner: null, message: '', messageT: 0, caughtT: 0, perfect: false,
    stats: { casts: 0, hooks: 0, escapes: 0, snaps: 0, perfects: 0 },
    ambient: [], fx: [], grade: null,
  };
  for (let i = 0; i < 10; i++) g.ambient.push(spawnAmbient(g, true));
  return g;
}

function spawnAmbient(g, anywhere = false) {
  const pool = SPECIES.filter((s) => s.spots.includes(g.spot) && s.rarity <= 3);
  const sp = pool[Math.floor(g.rng.next() * pool.length)] || SPECIES[0];
  const dir = g.rng.chance(0.5) ? 1 : -1;
  return {
    species: sp, dir,
    x: anywhere ? g.rng.range(380, 1240) : (dir > 0 ? 350 : 1270),
    y: DEPTHS[sp.depth].y + g.rng.range(-46, 46),
    len: g.rng.range(72, 118) * clamp(sp.cm[1] / 55, 0.55, 1.45),
    speed: g.rng.range(14, 34), phase: g.rng.range(0, 9), bobSeed: g.rng.range(0, 9),
  };
}

export function clockText(dayT) {
  const mins = 330 + dayT * 960; // 05:30 -> 21:30
  const hh = Math.floor(mins / 60), mm = Math.floor(mins % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
export function dayPhaseName(dayT) {
  if (dayT < 0.12) return 'Dawn';
  if (dayT < 0.38) return 'Morning';
  if (dayT < 0.62) return 'Midday';
  if (dayT < 0.8) return 'Golden hour';
  if (dayT < 0.92) return 'Dusk';
  return 'Night';
}

function setMessage(g, text, dur = 2.6) { g.message = text; g.messageT = dur; }
function fx(g, type, x = 0, y = 0, power = 1) { g.fx.push({ type, x, y, power }); }

export function startDay(g) {
  if (g.phase === 'title') { g.phase = 'aim'; setMessage(g, 'Aim with the mouse. Hold SPACE or mouse to charge your cast.', 4); }
}
export function switchSpot(g, delta) {
  if (!['aim', 'title'].includes(g.phase) || g.shopOpen) return;
  g.spot = (g.spot + delta + 3) % 3;
  g.ambient = [];
  for (let i = 0; i < 10; i++) g.ambient.push(spawnAmbient(g, true));
  newFeedingRing(g);
  fx(g, 'page');
}
export function setDepth(g, depth) {
  if (g.shopOpen) return;
  g.depth = clamp(depth, 0, 2);
  if (g.phase === 'wait') g.bait.y = DEPTHS[g.depth].y;
}
function newFeedingRing(g) { g.feedingX = g.rng.range(540, 1170); }

export function pressAction(g) {
  if (g.shopOpen || g.phase === 'dayend') return;
  if (g.phase === 'title') { startDay(g); return; }
  if (g.phase === 'aim') { g.phase = 'charge'; g.charge = 0; g.chargeDir = 1; fx(g, 'castCharge'); }
  else if (g.phase === 'bite') hookFish(g);
  else if (g.phase === 'wait') {
    // Striking at a nibble usually scares the fish off.
    if (g.bobDip > 0.25 && g.rng.chance(0.62)) {
      setMessage(g, 'Too soon — you spooked it!');
      fx(g, 'escape');
      g.visitor = null;
      scheduleBite(g, 2.2);
    } else setMessage(g, 'Not yet… watch the bobber.', 1.4);
  }
}
export function releaseAction(g) {
  if (g.phase !== 'charge') return;
  const targetX = clamp(370 + g.charge * (g.aimX - 370), 400, 1230);
  g.castFrom = { x: 468, y: 122 };
  g.castTo = targetX;
  g.castT = 0;
  g.castDur = 0.55 + g.charge * 0.55;
  g.phase = 'cast';
  g.stats.casts++;
  fx(g, 'castThrow');
}
export function retrieve(g) {
  if (g.phase === 'wait' || g.phase === 'bite') {
    g.phase = 'aim'; g.visitor = null; g.bobDip = 0;
    setMessage(g, 'Reeled in. Pick a new spot or depth.', 1.8);
    fx(g, 'page');
  }
}

function scheduleBite(g, extra = 0) {
  const lure = g.upgrades.lure;
  g.waitT = Math.max(1.6, g.rng.range(3.2, 7.5) - lure * 0.9 - (g.inRing ? 1.6 : 0)) + extra;
  g.nibblesLeft = g.rng.int(1, 3);
  g.nibbleT = g.waitT * g.rng.range(0.35, 0.6);
  g.visitor = null;
}

function pickSpecies(g) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const w = appetite(s, g.spot, g.depth, g.dayT, g.upgrades.lure) * (g.inRing && s.rarity >= 3 ? 1.7 : 1);
    total += w;
    return w;
  });
  let roll = g.rng.next() * total;
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}
function rollSize(g, sp) {
  const t = Math.pow(g.rng.next(), 1.35); // big ones are rare
  const cm = Math.round(lerp(sp.cm[0], sp.cm[1], t) * 10) / 10;
  const kg = Math.round(Math.pow(cm / 42, 2.6) * 100) / 100;
  const mid = (sp.cm[0] + sp.cm[1]) / 2;
  const value = Math.max(2, Math.round(sp.value * Math.pow(cm / mid, 1.7)));
  return { cm, kg, value, trophy: t > 0.86 };
}

function hookFish(g) {
  const sp = g.visitor ? g.visitor.species : pickSpecies(g);
  const size = rollSize(g, sp);
  g.perfect = g.biteT > 0.42;
  if (g.perfect) g.stats.perfects++;
  g.stats.hooks++;
  const dist = clamp(g.bait.x - 300, 180, 900);
  g.hooked = {
    species: sp, ...size,
    x: g.bait.x, y: g.bait.y, dist, startDist: dist,
    stamina: sp.stamina * (0.75 + size.cm / sp.cm[1] * 0.6),
    state: 'pull', stateT: g.rng.range(0.9, 1.6), dir: 1, phase: g.rng.range(0, 9),
    len: clamp(52 + size.cm * 1.15, 62, 205),
  };
  g.tension = g.perfect ? 34 : 52;
  g.snapT = 0; g.slackT = 0;
  g.phase = 'fight';
  g.visitor = null;
  setMessage(g, g.perfect ? 'PERFECT HOOK! Hold to reel — ease off when it surges!' : 'Hooked! Hold to reel — ease off when it surges!', 3);
  fx(g, 'hook'); fx(g, 'splash', g.bobber.x, WATER_Y, 1.1); fx(g, 'bubbles', g.hooked.x, g.hooked.y, 8);
}

function landFish(g) {
  const h = g.hooked;
  const bonus = g.perfect ? Math.round(h.value * 0.25) : 0;
  const earned = h.value + bonus;
  const isNew = !g.catches.some((c) => c.species.id === h.species.id);
  const record = { species: h.species, cm: h.cm, kg: h.kg, value: earned, trophy: h.trophy, perfect: g.perfect, when: clockText(g.dayT) };
  g.catches.push(record);
  g.coins += earned;
  g.score += earned * 10 + (h.trophy ? 250 : 0) + (g.perfect ? 100 : 0);
  if (!g.best || h.value > g.best.value) g.best = record;
  g.banner = { ...record, isNew, bonus, t: 0 };
  g.phase = 'caught';
  g.caughtT = 0;
  fx(g, 'splash', 330, WATER_Y, 1.5);
  fx(g, 'catch', h.species.rarity);
  fx(g, 'sparkles', 340, 240, 16 + h.species.rarity * 4);
  setMessage(g, '', 0);
}
function loseFish(g, snapped) {
  if (snapped) { g.stats.snaps++; fx(g, 'snap'); setMessage(g, 'The line snapped! Ease off in the red.', 3); }
  else { g.stats.escapes++; fx(g, 'escape'); setMessage(g, 'It slipped the hook… keep some tension on.', 3); }
  fx(g, 'splash', g.hooked.x, WATER_Y, 1);
  g.hooked = null;
  g.phase = 'aim';
  newFeedingRing(g);
}

export function buyUpgrade(g, index) {
  const up = UPGRADES[index];
  const level = g.upgrades[up.id];
  if (level >= 2) { fx(g, 'denied'); return false; }
  const cost = up.costs[level];
  if (g.coins < cost) { fx(g, 'denied'); setMessage(g, `Need ${cost} coins for the ${up.levels[level + 1]}.`, 2.2); return false; }
  g.coins -= cost;
  g.upgrades[up.id] = level + 1;
  fx(g, 'buy');
  setMessage(g, `${up.levels[level + 1]} equipped!`, 2.4);
  return true;
}

export function update(g, dt, input) {
  g.time += dt;
  if (g.messageT > 0) g.messageT -= dt;
  if (g.banner) { g.banner.t += dt; if (g.banner.t > 3.4 && g.phase !== 'caught') g.banner = null; }
  // Ambient fish always drift by, title screen included.
  for (const f of g.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(g.time * 0.8 + f.bobSeed) * 7 * dt;
    if (f.x < 330 && f.dir < 0) { f.dir = 1; }
    if (f.x > 1265 && f.dir > 0) { f.dir = -1; }
    if (g.rng.chance(dt * 0.004)) fx(g, 'bubbles', f.x, f.y - 8, 2);
  }
  if (g.shotMode) return; // screenshot staging: the scene breathes, the beat holds
  if (g.phase === 'title' || g.shopOpen || g.phase === 'dayend') return;
  g.dayT = clamp(g.dayT + dt / DAY_SECONDS, 0, 1);
  g.reeling = !!(input.held && g.phase === 'fight');

  if (g.phase === 'charge') {
    g.charge += g.chargeDir * dt / 1.05;
    if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
    if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
  } else if (g.phase === 'cast') {
    g.castT += dt / g.castDur;
    const t = clamp(g.castT, 0, 1);
    g.bobber.x = lerp(g.castFrom.x, g.castTo, t);
    g.bobber.y = lerp(g.castFrom.y, WATER_Y, t) - Math.sin(t * Math.PI) * (120 + g.charge * 90);
    if (g.castT >= 1) {
      g.bobber.y = WATER_Y;
      g.bait.x = g.castTo;
      g.bait.y = WATER_Y + 16;
      g.sinking = 0;
      g.inRing = Math.abs(g.castTo - g.feedingX) < 58;
      g.phase = 'wait';
      scheduleBite(g);
      fx(g, 'plop', g.bobber.x, WATER_Y, g.inRing ? 1.4 : 1);
      fx(g, 'ripple', g.bobber.x, WATER_Y, g.inRing ? 1.4 : 1);
      if (g.inRing) setMessage(g, 'Right in the feeding ring! Something will notice…', 2.6);
    }
  } else if (g.phase === 'wait') {
    // Bait sinks to the chosen depth; the bobber rides the surface.
    const targetY = DEPTHS[g.depth].y;
    g.bait.y += clamp(targetY - g.bait.y, -dt * 130, dt * 130);
    g.bobDip = Math.max(0, g.bobDip - dt * 2.2);
    g.bobber.y = WATER_Y + Math.sin(g.time * 2.1) * 2.4 + g.bobDip * 13;
    if (g.rng.chance(dt * 0.5)) fx(g, 'ripple', g.bobber.x, WATER_Y, 0.7);
    // A curious fish slides in to inspect the bait.
    if (!g.visitor && g.waitT < 3.4) {
      const sp = pickSpecies(g);
      g.visitor = { species: sp, x: g.bait.x + (g.rng.chance(0.5) ? 330 : -300), y: g.bait.y + g.rng.range(-24, 24),
        len: clamp(48 + sp.cm[1] * 0.8, 56, 160), phase: g.rng.range(0, 9), dir: 1 };
      g.visitor.dir = g.visitor.x < g.bait.x ? 1 : -1;
    }
    if (g.visitor) {
      const v = g.visitor;
      const dx = g.bait.x - v.x, dy = g.bait.y - v.y;
      const d = Math.hypot(dx, dy);
      const speed = d > 90 ? 105 : 42;
      if (d > 34) { v.x += (dx / d) * speed * dt; v.y += (dy / d) * speed * dt; v.dir = dx >= 0 ? 1 : -1; }
      else { v.y += Math.sin(g.time * 2.4 + v.phase) * 9 * dt; v.dir = g.bait.x >= v.x ? 1 : -1; }
    }
    g.waitT -= dt;
    g.nibbleT -= dt;
    if (g.nibbleT <= 0 && g.nibblesLeft > 0 && g.waitT > 0.7) {
      g.nibblesLeft--;
      g.nibbleT = g.rng.range(0.8, 1.7);
      g.bobDip = 0.55;
      fx(g, 'nibble'); fx(g, 'ripple', g.bobber.x, WATER_Y, 0.8);
    }
    if (g.waitT <= 0) {
      g.phase = 'bite';
      g.biteT = 0.62;
      g.bobDip = 1.6;
      fx(g, 'bite'); fx(g, 'splash', g.bobber.x, WATER_Y, 0.9);
      setMessage(g, 'NOW! Strike!', 0.9);
    }
  } else if (g.phase === 'bite') {
    g.biteT -= dt;
    g.bobber.y = WATER_Y + 17 + Math.sin(g.time * 16) * 2;
    if (g.visitor) { g.visitor.x += (g.bait.x - g.visitor.x) * dt * 6; g.visitor.y += (g.bait.y - g.visitor.y) * dt * 6; }
    if (g.biteT <= 0) {
      setMessage(g, 'It spat the hook. A hair sooner next time.', 2.6);
      fx(g, 'escape');
      g.phase = 'wait';
      g.bobDip = 0;
      scheduleBite(g, 1.4);
    }
  } else if (g.phase === 'fight') {
    updateFight(g, dt, input);
  } else if (g.phase === 'caught') {
    g.caughtT += dt;
    const h = g.hooked;
    if (h) { // the fish arcs out of the water toward the bucket
      const t = clamp(g.caughtT / 0.85, 0, 1);
      h.x = lerp(345, 196, t);
      h.y = lerp(WATER_Y - 6, WATER_Y - 52, t) - Math.sin(t * Math.PI) * 130;
      h.dir = -1;
    }
    if (g.caughtT > 2.9) {
      g.hooked = null;
      g.phase = 'aim';
      newFeedingRing(g);
      if (g.dayT >= 1) endDay(g);
    }
  }
  if (g.dayT >= 1 && g.phase === 'aim') endDay(g);
}

function updateFight(g, dt, input) {
  const h = g.hooked;
  const sp = h.species;
  h.stateT -= dt;
  if (h.stateT <= 0) {
    // Temperament: surgers lunge, heavy fish grind, wild fish do both.
    const roll = g.rng.next();
    if (sp.fight === 'surge') h.state = roll < 0.42 ? 'surge' : roll < 0.75 ? 'pull' : 'rest';
    else if (sp.fight === 'heavy') h.state = roll < 0.18 ? 'surge' : roll < 0.82 ? 'pull' : 'rest';
    else if (sp.fight === 'wild') h.state = roll < 0.4 ? 'surge' : roll < 0.65 ? 'pull' : 'rest';
    else h.state = roll < 0.15 ? 'surge' : roll < 0.6 ? 'pull' : 'rest';
    h.stateT = h.state === 'surge' ? g.rng.range(0.65, 1.15) : g.rng.range(0.9, 1.8);
    if (h.state === 'surge') { fx(g, 'surge'); fx(g, 'bubbles', h.x, h.y, 7); }
  }
  const tired = clamp(1 - h.stamina / (sp.stamina * 1.4), 0, 0.55);
  const pull = sp.strength * (1 - tired) * (h.state === 'surge' ? 1.9 : h.state === 'pull' ? 1 : 0.32);
  const rodEase = 1 - g.upgrades.rod * 0.16;
  // Tension chases a target set by your hands and the fish's mood.
  let target;
  if (input.held) target = 38 + pull * 34 * rodEase;
  else target = 6 + pull * 20;
  const rate = target > g.tension ? 46 * rodEase : 62 + g.upgrades.rod * 14;
  g.tension = clamp(g.tension + clamp(target - g.tension, -rate * dt, rate * dt), 0, 100);
  // Distance: reeling gains line, a surging fish steals it back.
  const reelSpeed = (86 + g.upgrades.reel * 30) * (h.state === 'rest' ? 1.25 : 1);
  if (input.held) {
    h.dist -= (reelSpeed - pull * 26) * dt;
    g.reelClickT -= dt;
    if (g.reelClickT <= 0) { g.reelClickT = 0.09; fx(g, 'reelClick'); }
    h.stamina -= dt * (0.16 + g.tension / 420);
  } else {
    h.dist += pull * 30 * dt;
    h.stamina -= dt * 0.03;
  }
  h.dist = clamp(h.dist, 0, 980);
  h.stamina = Math.max(0.12, h.stamina);
  // Fish position: out in the lake, thrashing toward the surface as it nears the dock.
  const near = 1 - clamp(h.dist / h.startDist, 0, 1);
  h.x = 318 + h.dist;
  h.y = lerp(g.bait.y, WATER_Y + 42, near * near) + Math.sin(g.time * (h.state === 'surge' ? 9 : 4) + h.phase) * (h.state === 'surge' ? 17 : 8);
  h.dir = -1;
  if (h.y < WATER_Y + 56 && g.rng.chance(dt * 7)) fx(g, 'splash', h.x, WATER_Y, 0.8);
  if (g.rng.chance(dt * 2.2)) fx(g, 'bubbles', h.x - 20, h.y, 3);
  // The two ways to lose: snap in the red, or go slack and let it shake free.
  const snapGrace = 0.55 + g.upgrades.line * 0.45;
  if (g.tension > 90) { g.snapT += dt; if (g.snapT > snapGrace) return loseFish(g, true); }
  else g.snapT = Math.max(0, g.snapT - dt * 1.6);
  if (g.tension < 11 && !input.held) { g.slackT += dt; if (g.slackT > 2.4) return loseFish(g, false); }
  else g.slackT = Math.max(0, g.slackT - dt * 1.4);
  if (h.dist <= 26) landFish(g);
}

function endDay(g) {
  g.phase = 'dayend';
  const total = g.catches.reduce((s, c) => s + c.value, 0);
  const speciesCount = new Set(g.catches.map((c) => c.species.id)).size;
  const points = total + speciesCount * 40 + g.stats.perfects * 15;
  g.grade = points >= 650 ? 'S' : points >= 420 ? 'A' : points >= 260 ? 'B' : points >= 130 ? 'C' : 'D';
  fx(g, 'catch', 4);
}

export function logSummary(g) {
  const bySpecies = new Map();
  for (const c of g.catches) {
    const row = bySpecies.get(c.species.id) || { species: c.species, count: 0, bestCm: 0, value: 0 };
    row.count++; row.bestCm = Math.max(row.bestCm, c.cm); row.value += c.value;
    bySpecies.set(c.species.id, row);
  }
  return [...bySpecies.values()].sort((a, b) => b.value - a.value);
}
export { speciesById };
