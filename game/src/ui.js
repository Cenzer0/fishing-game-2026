// Everything the player reads: HUD, the day's catch log pinned to the right edge,
// the tackle shop, the catch banner, and the tension meter that runs the fight.
import { DEPTHS, SPECIES, SPOTS, UPGRADES } from './species.js';
import { clockText, dayPhaseName, logSummary } from './state.js';
import { drawFish } from './fishart.js';
import { W, H, WATER_Y, drawLine } from './world.js';
import { clamp, lerp } from './rng.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

function panel(ctx, x, y, w, h, r = 14, fill = 'rgba(10,26,38,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#f4f1e4', weight = 600, align = 'left', font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function shadowText(ctx, str, x, y, size, color, weight = 800, align = 'center', font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(6,18,28,0.75)';
  ctx.fillText(str, x + 2, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
export function stars(rarity) { return '★'.repeat(rarity) + '☆'.repeat(5 - rarity); }

export function drawEntities(ctx, g, t) {
  // Ambient fish, dimmer the deeper they swim.
  for (const f of g.ambient) {
    const depthFade = clamp((f.y - WATER_Y) / 420, 0, 1);
    drawFish(ctx, f.species, f.x, f.y, f.len, f.dir, t, { phase: f.phase, silhouette: depthFade * 0.34, alpha: 0.92 });
  }
  // The feeding ring: cast into the gold and the lake notices you.
  if (g.phase === 'aim' || g.phase === 'charge') {
    const pulse = 1 + Math.sin(t * 3.2) * 0.07;
    ctx.strokeStyle = 'rgba(255,205,90,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(g.feedingX, WATER_Y + 4, 58 * pulse, 13 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,205,90,0.45)';
    ctx.beginPath(); ctx.ellipse(g.feedingX, WATER_Y + 4, 40 * pulse, 9 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    shadowText(ctx, 'feeding ring', g.feedingX, WATER_Y - 26, 15, '#ffd166', 700);
    for (let i = 0; i < 5; i++) {
      const a = t * 1.4 + i * 1.26;
      ctx.fillStyle = 'rgba(255,225,150,0.9)';
      ctx.beginPath(); ctx.arc(g.feedingX + Math.cos(a) * 52, WATER_Y - 6 + Math.sin(a * 2) * 5, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Aim marker and predicted landing while charging.
  if (g.phase === 'aim' || g.phase === 'charge') {
    const landX = g.phase === 'charge' ? clamp(370 + g.charge * (g.aimX - 370), 400, 1230) : g.aimX;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.setLineDash([5, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(landX, WATER_Y + 4, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(landX, WATER_Y + 4, 3, 0, Math.PI * 2); ctx.fill();
    if (g.phase === 'aim') shadowText(ctx, 'aim', landX, WATER_Y + 26, 13, 'rgba(255,255,255,0.85)', 600);
  }
  // The curious visitor inspecting the bait.
  if (g.visitor && (g.phase === 'wait' || g.phase === 'bite')) {
    const v = g.visitor;
    drawFish(ctx, v.species, v.x, v.y, v.len, v.dir, t, { phase: v.phase, shake: g.phase === 'bite' });
  }
  // Hooked fish, thrashing on the line.
  if (g.hooked && (g.phase === 'fight' || g.phase === 'caught')) {
    const h = g.hooked;
    drawFish(ctx, h.species, h.x, h.y, h.len, h.dir, t, {
      phase: h.phase, shake: g.phase === 'fight', tilt: g.phase === 'caught' ? -0.5 : Math.sin(t * 7) * 0.14,
    });
    if (g.phase === 'fight' && h.state === 'surge') {
      shadowText(ctx, '!', h.x, h.y - h.len * 0.34 - 16, 40, '#ff6b4a', 900);
    }
  }
  // Line, bobber and bait.
  if (g.phase === 'cast') {
    drawLine(ctx, g, g.bobber);
    drawBobber(ctx, g.bobber.x, g.bobber.y, t);
  } else if (g.phase === 'wait' || g.phase === 'bite') {
    drawLine(ctx, g, { x: g.bobber.x, y: g.bobber.y - 8 });
    // Leader down to the glowing bait.
    ctx.strokeStyle = 'rgba(245,250,252,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(g.bobber.x, g.bobber.y + 4); ctx.lineTo(g.bait.x, g.bait.y); ctx.stroke();
    const glowR = 13 + Math.sin(t * 4) * 3 + g.upgrades.lure * 4;
    const glow = ctx.createRadialGradient(g.bait.x, g.bait.y, 1, g.bait.x, g.bait.y, glowR);
    glow.addColorStop(0, 'rgba(255,230,150,0.95)');
    glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(g.bait.x, g.bait.y, glowR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(g.bait.x, g.bait.y, 4.4, 0, Math.PI * 2); ctx.fill();
    drawBobber(ctx, g.bobber.x, g.bobber.y, t);
    if (g.phase === 'bite') {
      const bounce = Math.abs(Math.sin(t * 10)) * 8;
      shadowText(ctx, '!', g.bobber.x, g.bobber.y - 52 - bounce, 54, '#ffd166', 900);
      shadowText(ctx, 'STRIKE!', g.bobber.x, g.bobber.y - 96 - bounce, 24, '#ffffff', 900);
    } else if (g.bobDip > 0.3) {
      shadowText(ctx, '…', g.bobber.x, g.bobber.y - 40, 30, 'rgba(255,255,255,0.9)', 900);
    }
  } else if (g.phase === 'fight' && g.hooked) {
    drawLine(ctx, g, { x: g.hooked.x - g.hooked.len * 0.42, y: g.hooked.y });
  } else if (g.phase === 'aim' || g.phase === 'charge' || g.phase === 'title') {
    // Line dangles from the rod tip, bobber swinging gently.
    const sway = Math.sin(t * 1.8) * 7;
    const tip = { x: 468 + sway * 0.3, y: 122 };
    const bob = { x: 486 + sway, y: 196 + Math.cos(t * 1.8) * 3 };
    if (g.phase !== 'charge') {
      ctx.strokeStyle = 'rgba(245,250,252,0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(tip.x + 14, (tip.y + bob.y) / 2, bob.x, bob.y - 8); ctx.stroke();
      drawBobber(ctx, bob.x, bob.y, t);
    }
  }
}
function drawBobber(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2.4) * 0.14);
  ctx.fillStyle = '#f4f1e4';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-10, -2.4, 20, 4.8);
  ctx.strokeStyle = '#8a4a2b'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -19); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -21, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, g, t) {
  // Top bar.
  panel(ctx, 14, 12, 1252, 56, 14, 'rgba(9,24,36,0.72)');
  // Clock with a little sun-arc.
  text(ctx, clockText(g.dayT), 34, 34, 27, '#ffe9a8', 800);
  text(ctx, dayPhaseName(g.dayT), 34, 57, 14.5, '#bcd6e2', 600);
  ctx.strokeStyle = 'rgba(255,233,168,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(178, 56, 30, Math.PI, Math.PI * 2); ctx.stroke();
  const sa = Math.PI * (1 - g.dayT);
  ctx.fillStyle = g.dayT > 0.9 ? '#f4f0dc' : '#ffd166';
  ctx.beginPath(); ctx.arc(178 + Math.cos(sa) * 30, 56 - Math.sin(sa) * 30, 6, 0, Math.PI * 2); ctx.fill();
  // Spot and depth.
  text(ctx, SPOTS[g.spot].name, 640, 32, 23, '#ffffff', 800, 'center', SERIF);
  const depthLabel = `◀ A · spot ${g.spot + 1}/3 · D ▶      depth: ${DEPTHS.map((d, i) => i === g.depth ? `[${d.key} ${d.name}]` : `${d.key} ${d.name}`).join('  ')}`;
  text(ctx, depthLabel, 640, 57, 14.5, '#bcd6e2', 600, 'center');
  // Coins, catches, score.
  drawCoin(ctx, 916, 40, 11);
  text(ctx, `${g.coins}`, 934, 40, 24, '#ffd166', 800);
  text(ctx, `🐟 ${g.catches.length} caught`, 1012, 40, 19, '#f4f1e4', 700);
  text(ctx, `score ${g.score}`, 1250, 40, 17, '#bcd6e2', 700, 'right');
  drawLogPanel(ctx, g, t);
  drawHint(ctx, g);
  if (g.phase === 'charge') drawChargeBar(ctx, g);
  if (g.phase === 'fight') drawTensionMeter(ctx, g, t);
  if (g.banner && g.phase === 'caught') drawCatchBanner(ctx, g, t);
  if (g.messageT > 0 && g.message) {
    const w = Math.min(760, 60 + g.message.length * 10.5);
    panel(ctx, 640 - w / 2, 84, w, 42, 21, 'rgba(9,24,36,0.8)');
    text(ctx, g.message, 640, 106, 19, '#ffeec2', 700, 'center');
  }
}
function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f2b04a';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b87a1e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.5, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'c', x, y + 0.5, r * 1.15, '#8a5a10', 900, 'center', SERIF);
}

function drawLogPanel(ctx, g, t) {
  const x = 1006, y = 82, w = 260;
  const total = g.catches.reduce((s, c) => s + c.value, 0);
  const rows = g.catches.slice(-4).reverse();
  const h = 74 + Math.max(1, rows.length) * 40 + 34;
  panel(ctx, x, y, w, h, 14, 'rgba(9,24,36,0.72)');
  text(ctx, "TODAY'S LOG", x + 16, y + 24, 16, '#ffd166', 900);
  text(ctx, `${total}c`, x + w - 16, y + 24, 19, '#ffd166', 900, 'right');
  text(ctx, `${g.catches.length} fish · ${new Set(g.catches.map((c) => c.species.id)).size}/9 species`, x + 16, y + 47, 13.5, '#bcd6e2', 600);
  if (rows.length === 0) {
    text(ctx, 'The bucket is empty…', x + 16, y + 86, 15, '#9fb8c4', 600);
    text(ctx, 'for now.', x + 16, y + 108, 15, '#9fb8c4', 600);
  }
  rows.forEach((c, i) => {
    const ry = y + 78 + i * 40;
    drawFish(ctx, c.species, x + 40, ry + 8, 58, 1, t, { phase: i * 2 });
    text(ctx, c.species.name, x + 80, ry, 15.5, '#ffffff', 700);
    text(ctx, `${c.cm.toFixed(0)} cm · ${c.when}`, x + 80, ry + 18, 12.5, '#9fb8c4', 600);
    text(ctx, `+${c.value}c`, x + w - 14, ry + 8, 16, '#ffd166', 800, 'right');
  });
  text(ctx, 'TAB / L — log & tackle shop', x + w / 2, y + h - 17, 13.5, '#ffe9a8', 700, 'center');
}

function drawHint(ctx, g) {
  const hints = {
    title: 'Click or press SPACE to start the day',
    aim: 'Mouse aim · HOLD space/mouse to charge · release to cast · A/D spot · 1/2/3 depth · TAB shop',
    charge: 'Release to cast — land in the gold feeding ring!',
    cast: '…',
    wait: 'Watch the bobber. Nibbles tease; the big plunge is the bite. X reels in.',
    bite: 'STRIKE! Press SPACE or click!',
    fight: 'HOLD to reel · RELEASE when it surges · red = snap risk · slack = it shakes free',
    caught: 'Into the bucket it goes!',
    dayend: 'Press R for another day',
  };
  const hint = hints[g.phase] || '';
  if (!hint) return;
  panel(ctx, 640 - 430, H - 46, 860, 34, 17, 'rgba(9,24,36,0.66)');
  text(ctx, hint, 640, H - 28, 16, '#e8f2f6', 600, 'center');
}

function drawChargeBar(ctx, g) {
  const x = 440, y = 612, w = 400, h = 26;
  panel(ctx, x - 14, y - 34, w + 28, 76, 14, 'rgba(9,24,36,0.8)');
  text(ctx, 'CAST POWER', 640, y - 16, 15, '#ffd166', 900, 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57b06c'); grad.addColorStop(0.65, '#ffd166'); grad.addColorStop(1, '#ff6b4a');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(20, w * g.charge), h, 13); ctx.fill();
  // Where the feeding ring sits on this bar.
  const ringAt = clamp((g.feedingX - 370) / Math.max(60, g.aimX - 370), 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * ringAt - 2, y - 5, 4, h + 10);
  text(ctx, 'ring', x + w * ringAt, y + h + 13, 12, '#ffd166', 700, 'center');
}

function drawTensionMeter(ctx, g, t) {
  const h = g.hooked;
  const x = 390, y = 596, w = 500;
  panel(ctx, x - 18, y - 52, w + 36, 122, 16, 'rgba(9,24,36,0.84)');
  const stateLabel = h.state === 'surge' ? "IT'S SURGING — LET GO!" : h.state === 'rest' ? 'It rests — REEL NOW!' : 'Steady… hold, then ease';
  const stateColor = h.state === 'surge' ? '#ff8a6b' : h.state === 'rest' ? '#8fe3a8' : '#ffe9a8';
  shadowText(ctx, stateLabel, 640, y - 30, 23, stateColor, 900);
  // Tension bar with green / amber / red zones.
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 24, 12); ctx.fill();
  const zones = [[0, 0.55, '#57b06c'], [0.55, 0.82, '#ffd166'], [0.82, 1, '#ff5a3c']];
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w * (g.tension / 100), 24, 12); ctx.clip();
  for (const [a, b, c] of zones) { ctx.fillStyle = c; ctx.fillRect(x + w * a, y, w * (b - a), 24); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, 24, 12); ctx.stroke();
  const shake = g.tension > 82 ? Math.sin(t * 40) * 2.4 : 0;
  text(ctx, `LINE TENSION ${Math.round(g.tension)}%`, 640 + shake, y + 12, 16, g.tension > 82 ? '#ffffff' : '#10222e', 900, 'center');
  if (g.snapT > 0.05) text(ctx, '⚠ IT WILL SNAP!', 640, y - 52 + 26, 17, '#ff6b4a', 900, 'center');
  if (g.slackT > 0.4) text(ctx, '⚠ TOO SLACK — IT WILL SHAKE FREE!', 640, y - 26, 17, '#ffd166', 900, 'center');
  // Distance-to-dock and fish stamina.
  const progress = 1 - clamp(h.dist / h.startDist, 0, 1);
  text(ctx, 'to the dock', x, y + 44, 13, '#9fb8c4', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath(); ctx.roundRect(x + 78, y + 36, 190, 13, 7); ctx.fill();
  ctx.fillStyle = '#6fc3df';
  ctx.beginPath(); ctx.roundRect(x + 78, y + 36, Math.max(12, 190 * progress), 13, 7); ctx.fill();
  text(ctx, 'fish stamina', x + 292, y + 44, 13, '#9fb8c4', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath(); ctx.roundRect(x + 380, y + 36, 120, 13, 7); ctx.fill();
  ctx.fillStyle = '#e8863c';
  ctx.beginPath(); ctx.roundRect(x + 380, y + 36, Math.max(10, 120 * clamp(h.stamina / (h.species.stamina * 1.4), 0, 1)), 13, 7); ctx.fill();
}

function drawCatchBanner(ctx, g, t) {
  const b = g.banner;
  const pop = clamp(g.caughtT / 0.32, 0, 1);
  const scale = 0.8 + 0.2 * (1 - Math.pow(1 - pop, 3)) + Math.sin(clamp(g.caughtT, 0, 1) * Math.PI) * 0.03;
  ctx.save();
  ctx.translate(640, 212);
  ctx.scale(scale, scale);
  panel(ctx, -300, -104, 600, 208, 20, 'rgba(10,28,40,0.9)');
  const tags = [b.isNew ? 'NEW SPECIES!' : null, b.trophy ? 'TROPHY!' : null, b.perfect ? 'PERFECT HOOK +25%' : null].filter(Boolean).join('   ');
  if (tags) text(ctx, tags, 0, -80, 17, '#ffd166', 900, 'center');
  drawFish(ctx, b.species, -158, 6, 218, 1, t, { phase: 1.3 });
  text(ctx, b.species.name, 44, -42, 36, '#ffffff', 800, 'left', SERIF);
  text(ctx, stars(b.species.rarity), 46, -8, 21, '#ffd166', 700, 'left');
  text(ctx, `${b.cm.toFixed(1)} cm · ${b.kg.toFixed(2)} kg`, 46, 24, 20, '#cfe6ef', 600, 'left');
  drawCoin(ctx, 58, 62, 12);
  text(ctx, `+${b.value} coins`, 78, 62, 24, '#ffd166', 900, 'left');
  ctx.restore();
}

export function drawTitle(ctx, g, t) {
  ctx.fillStyle = 'rgba(7,18,30,0.34)';
  ctx.fillRect(0, 0, W, H);
  const x = 330, y = 118, w = 620, h = 452;
  panel(ctx, x, y, w, h, 24, 'rgba(9,26,40,0.88)');
  text(ctx, 'DAWNLIGHT ANGLER', 640, y + 58, 52, '#ffe9a8', 800, 'center', SERIF);
  text(ctx, '— one perfect day —', 640, y + 100, 21, '#bcd6e2', 600, 'center', SERIF);
  drawFish(ctx, SPECIES[4], 640, y + 152, 196, 1, t, { phase: 0.7 });
  const lines = [
    'Aim with the mouse, hold to charge, release to cast.',
    'Land in the gold feeding ring. Read the nibbles,',
    'strike on the plunge, then fight the tension:',
    'hold to reel, let go when it surges.',
    '',
    'Three spots, three depths, nine species —',
    'from dawn minnows to the Moon Eel at night.',
    'Sell the day, upgrade the tackle, fill the log.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, y + 214 + i * 25, 19, '#eef6f8', 600, 'center'));
  const pulse = 0.75 + Math.sin(t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, '▶  CLICK OR PRESS SPACE TO FISH', 640, y + h - 34, 22, '#ffd166', 900, 'center');
  ctx.globalAlpha = 1;
}

// Shop button rectangles, shared by the drawing and the mouse handler.
export function shopButtons() {
  return UPGRADES.map((_, i) => ({ x: 742, y: 240 + i * 104, w: 394, h: 30, index: i }));
}
export function drawShop(ctx, g, t) {
  ctx.fillStyle = 'rgba(6,16,26,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 92, 92, 1096, 536, 22, 'rgba(9,26,40,0.94)');
  text(ctx, 'Catch Log & Tackle Shop', 128, 140, 34, '#ffe9a8', 800, 'left', SERIF);
  drawCoin(ctx, 1010, 138, 13);
  text(ctx, `${g.coins} coins`, 1032, 138, 24, '#ffd166', 900);
  text(ctx, 'TAB / L / ESC to return to the dock', 1152, 606, 15, '#9fb8c4', 600, 'right');
  // Species log grid (left).
  const summary = new Map(logSummary(g).map((r) => [r.species.id, r]));
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = 128 + col * 196, cy = 196 + row * 128;
    const caught = summary.get(sp.id);
    panel(ctx, cx, cy, 182, 114, 12, caught ? 'rgba(23,54,72,0.9)' : 'rgba(16,32,46,0.75)');
    drawFish(ctx, sp, cx + 91, cy + 38, 118, 1, t, { phase: i * 1.7, silhouette: caught ? 0 : 0.82, alpha: caught ? 1 : 0.55 });
    text(ctx, caught ? sp.name : '???', cx + 91, cy + 76, 16, caught ? '#ffffff' : '#7d97a6', 800, 'center');
    text(ctx, caught ? `×${caught.count} · best ${caught.bestCm.toFixed(0)} cm · ${caught.value}c` : `${['shallows', 'mid-water', 'the deep'][sp.depth]} · ${stars(sp.rarity)}`,
      cx + 91, cy + 97, 12.5, '#9fb8c4', 600, 'center');
  });
  const total = g.catches.reduce((s, c) => s + c.value, 0);
  text(ctx, `Day so far: ${g.catches.length} fish · ${total}c of catch · score ${g.score}`, 128, 606, 16, '#cfe6ef', 700);
  // Upgrade rows (right).
  const buttons = shopButtons();
  UPGRADES.forEach((up, i) => {
    const level = g.upgrades[up.id];
    const ry = 196 + i * 104;
    panel(ctx, 726, ry - 14, 430, 92, 12, 'rgba(23,54,72,0.85)');
    text(ctx, up.levels[level], 746, ry + 8, 20, '#ffffff', 800);
    text(ctx, '●'.repeat(level + 1) + '○'.repeat(2 - level), 1052, ry + 8, 16, '#ffd166', 700, 'right');
    text(ctx, up.blurb, 746, ry + 36, 13.5, '#bcd6e2', 600);
    const btn = buttons[i];
    if (level >= 2) {
      text(ctx, 'BEST IN THE SHOP', btn.x + btn.w / 2, ry + 58, 15, '#8fe3a8', 900, 'center');
    } else {
      const cost = up.costs[level];
      const afford = g.coins >= cost;
      ctx.fillStyle = afford ? '#c98f2e' : 'rgba(120,130,140,0.5)';
      ctx.beginPath(); ctx.roundRect(btn.x, ry + 44, btn.w, 30, 9); ctx.fill();
      text(ctx, `${i + 1} · Buy ${up.levels[level + 1]} — ${cost}c`, btn.x + btn.w / 2, ry + 59, 13.5, afford ? '#1d1405' : '#d5dee4', 900, 'center');
    }
  });
}

export function drawDayEnd(ctx, g, t) {
  ctx.fillStyle = 'rgba(6,14,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 320, 104, 640, 500, 24, 'rgba(9,26,40,0.92)');
  text(ctx, 'The Day Is Done', 640, 162, 44, '#ffe9a8', 800, 'center', SERIF);
  text(ctx, 'Lantern lit, bucket heavy, lake asleep.', 640, 202, 18, '#bcd6e2', 600, 'center', SERIF);
  // Grade medallion.
  ctx.fillStyle = '#c98f2e';
  ctx.beginPath(); ctx.arc(640, 282, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b04a';
  ctx.beginPath(); ctx.arc(640, 282, 38, 0, Math.PI * 2); ctx.fill();
  text(ctx, g.grade || 'D', 640, 284, 52, '#4a2f05', 900, 'center', SERIF);
  const total = g.catches.reduce((s, c) => s + c.value, 0);
  const rows = [
    ['Fish caught', `${g.catches.length}`],
    ['Species in the log', `${new Set(g.catches.map((c) => c.species.id)).size} / 9`],
    ['Catch value', `${total} coins`],
    ['Perfect hooks', `${g.stats.perfects}`],
    ['Escaped / snapped', `${g.stats.escapes} / ${g.stats.snaps}`],
    ['Best fish', g.best ? `${g.best.species.name} · ${g.best.cm.toFixed(0)} cm · ${g.best.value}c` : '—'],
    ['Final score', `${g.score}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = 366 + i * 31;
    text(ctx, label, 420, ry, 17.5, '#9fb8c4', 600);
    text(ctx, value, 860, ry, 17.5, '#ffffff', 800, 'right');
  });
  if (g.best) drawFish(ctx, g.best.species, 640, 348, 120, 1, t, { phase: 2.2 });
  const pulse = 0.75 + Math.sin(t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press R or click for another perfect day', 640, 576, 19, '#ffd166', 900, 'center');
  ctx.globalAlpha = 1;
}
export { lerp };
