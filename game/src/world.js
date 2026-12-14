// The lake itself: a dawn-to-night sky, layered hills, cutaway water you can see
// into, three distinct spots, and the little angler on the dock with a bending rod.
import { clamp, lerp } from './rng.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 302;
export const DOCK_END = 308;
export const ANGLER_X = 232;

// Palette keyframes across the day: dawn, morning, noon, golden hour, dusk, night.
const SKY = [
  { t: 0.0, top: '#3a4a7a', mid: '#c96f4a', bot: '#f7c873', sun: '#ffd98a', far: '#5a5f8e', near: '#33456b', wTop: '#3f7d8c', wDeep: '#173f57', glow: 0.9 },
  { t: 0.18, top: '#5b93c9', mid: '#a8cdea', bot: '#fdeec9', sun: '#fff3c4', far: '#7d9bb8', near: '#4a6b52', wTop: '#3f96a8', wDeep: '#1a546e', glow: 0.55 },
  { t: 0.5, top: '#3f8fd2', mid: '#8fd0f0', bot: '#e8f7ff', sun: '#fffbe8', far: '#8fb4c9', near: '#527a58', wTop: '#35a3b5', wDeep: '#17607e', glow: 0.4 },
  { t: 0.76, top: '#4a6aa8', mid: '#e08a52', bot: '#ffc46b', sun: '#ffb347', far: '#6b5f8e', near: '#3d4a5e', wTop: '#3d7d94', wDeep: '#173f57', glow: 0.95 },
  { t: 0.9, top: '#2c3560', mid: '#8a4a6e', bot: '#e07a4a', sun: '#ff9a5c', far: '#454a75', near: '#28334e', wTop: '#2f5f7d', wDeep: '#102f47', glow: 0.8 },
  { t: 1.0, top: '#0d1730', mid: '#1d2c4e', bot: '#2c4066', sun: '#f4f0dc', far: '#22304e', near: '#16233a', wTop: '#1d4a66', wDeep: '#0a2438', glow: 0.35 },
];
function hexRgb(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; }
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}
export function palette(dayT) {
  let i = 0;
  while (i < SKY.length - 2 && dayT > SKY[i + 1].t) i++;
  const a = SKY[i], b = SKY[i + 1];
  const t = clamp((dayT - a.t) / (b.t - a.t), 0, 1);
  const out = {};
  for (const k of ['top', 'mid', 'bot', 'sun', 'far', 'near', 'wTop', 'wDeep']) out[k] = mix(a[k], b[k], t);
  out.glow = lerp(a.glow, b.glow, t);
  out.night = clamp((dayT - 0.86) / 0.14, 0, 1);
  return out;
}
export function sunPosition(dayT) {
  const a = Math.PI * (1 - clamp(dayT, 0, 1));
  return { x: 640 + Math.cos(a) * 520, y: WATER_Y - Math.sin(a) * 235 - 12 };
}

// Where the rod tip is right now: pulled back while charging, bowed under a fighting fish.
export function rodTip(g) {
  const hand = { x: ANGLER_X + 34, y: 232 };
  let angle = -0.62;
  let bend = 0;
  if (g.phase === 'charge') angle = -0.62 - g.charge * 0.85;
  else if (g.phase === 'cast') angle = -0.15 + g.castT * 0.5;
  else if (g.phase === 'fight') { angle = -0.78; bend = g.tension / 100; }
  else if (g.phase === 'wait' || g.phase === 'bite') angle = -0.55 + Math.sin(g.time * 1.4) * 0.02;
  const len = 235;
  const tip = { x: hand.x + Math.cos(angle) * len, y: hand.y + Math.sin(angle) * len + bend * 92 };
  const ctrl = { x: hand.x + Math.cos(angle) * len * 0.55, y: hand.y + Math.sin(angle) * len * 0.55 + bend * 30 };
  return { hand, ctrl, tip, angle };
}

export function drawWorld(ctx, g, t) {
  const pal = palette(g.dayT);
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, pal.top); sky.addColorStop(0.62, pal.mid); sky.addColorStop(1, pal.bot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // Stars fade in at night.
  if (pal.night > 0.05) {
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173) % W, sy = (i * 97) % 240;
      ctx.fillStyle = `rgba(255,252,230,${pal.night * (0.35 + 0.65 * ((i * 31) % 10) / 10) * (0.7 + 0.3 * Math.sin(t * 2 + i))})`;
      ctx.beginPath(); ctx.arc(sx, sy, i % 5 === 0 ? 1.8 : 1.1, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Sun (or the moon, late) with a halo.
  const sun = sunPosition(g.dayT);
  const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
  halo.addColorStop(0, pal.sun); halo.addColorStop(0.18, pal.sun + ''); halo.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.globalAlpha = 0.5 * pal.glow + 0.12;
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, pal.night > 0.6 ? 26 : 34, 0, Math.PI * 2); ctx.fill();
  if (pal.night > 0.6) {
    ctx.fillStyle = 'rgba(180,185,200,0.5)';
    for (const [dx, dy, r] of [[-8, -4, 5], [7, 6, 4], [10, -9, 3]]) {
      ctx.beginPath(); ctx.arc(sun.x + dx, sun.y + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawClouds(ctx, t, pal);
  drawHills(ctx, pal);
  drawWater(ctx, g, t, pal, sun);
  drawSpotProps(ctx, g, t, pal);
  drawDockAndAngler(ctx, g, t, pal);
}

function drawClouds(ctx, t, pal) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  if (pal.night > 0.4) ctx.fillStyle = `rgba(200,210,235,${0.75 - pal.night * 0.4})`;
  const clouds = [[180, 64, 1], [520, 42, 0.7], [860, 84, 1.15], [1150, 52, 0.85], [700, 130, 0.55]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + t * 6 * s) % (W + 260)) - 130;
    ctx.beginPath();
    ctx.ellipse(x, cy, 62 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 38 * s, cy + 6 * s, 40 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 42 * s, cy + 5 * s, 44 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 4 * s, cy - 12 * s, 38 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds drifting home at the golden hours.
  if (pal.night < 0.5) {
    ctx.strokeStyle = 'rgba(40,50,70,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 260 + t * 22) % (W + 120)) - 60;
      const by = 92 + (i % 3) * 26 + Math.sin(t * 1.3 + i * 2) * 5;
      const flap = Math.sin(t * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, pal) {
  ctx.fillStyle = pal.far;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  const farPts = [[0, 238], [170, 176], [330, 224], [520, 150], [700, 210], [880, 140], [1060, 205], [1280, 168]];
  for (const [x, y] of farPts) ctx.lineTo(x, y);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  // Snowy caps on the two tall peaks.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [px, py] of [[520, 150], [880, 140]]) {
    ctx.beginPath();
    ctx.moveTo(px - 34, py + 30); ctx.lineTo(px, py); ctx.lineTo(px + 34, py + 30);
    ctx.lineTo(px + 14, py + 20); ctx.lineTo(px, py + 30); ctx.lineTo(px - 15, py + 19);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = pal.near;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  const nearPts = [[0, 272], [220, 240], [430, 276], [660, 238], [900, 274], [1120, 244], [1280, 268]];
  for (const [x, y] of nearPts) ctx.lineTo(x, y);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  // Pine silhouettes along the near shore.
  ctx.fillStyle = pal.near;
  for (let i = 0; i < 26; i++) {
    const x = 330 + i * 38 + ((i * 53) % 17);
    const base = 282 - Math.sin(i * 1.7) * 9;
    const hgt = 26 + ((i * 29) % 22);
    ctx.beginPath();
    ctx.moveTo(x, base - hgt); ctx.lineTo(x - 9, base); ctx.lineTo(x + 9, base);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 1.6, base - 4, 3.2, 6);
  }
}

function drawWater(ctx, g, t, pal, sun) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.wTop);
  grad.addColorStop(0.55, pal.wDeep);
  grad.addColorStop(1, pal.wDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun glitter path on the surface.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, WATER_Y, W, 90); ctx.clip();
  for (let i = 0; i < 46; i++) {
    const gy = WATER_Y + 4 + ((i * 37) % 82);
    const spread = 26 + (gy - WATER_Y) * 1.5;
    const gx = sun.x + Math.sin(i * 12.9 + t * 1.6) * spread;
    ctx.fillStyle = `rgba(255,236,180,${0.35 * pal.glow * (1 - (gy - WATER_Y) / 95)})`;
    ctx.beginPath(); ctx.ellipse(gx, gy, 9 + (i % 4) * 5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Light rays slanting into the cutaway.
  ctx.save();
  ctx.globalAlpha = 0.1 + pal.glow * 0.08;
  ctx.fillStyle = '#dff6ff';
  for (let i = 0; i < 5; i++) {
    const rx = 420 + i * 190 + Math.sin(t * 0.24 + i * 2.1) * 26;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y); ctx.lineTo(rx + 54, WATER_Y);
    ctx.lineTo(rx + 170, H); ctx.lineTo(rx + 60, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Caustic shimmer bands.
  ctx.strokeStyle = 'rgba(190,240,255,0.13)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    const cy = WATER_Y + 60 + i * 52;
    ctx.beginPath();
    for (let x = 320; x <= W; x += 32) {
      const yy = cy + Math.sin(x * 0.02 + t * 1.1 + i * 1.9) * 5;
      if (x === 320) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Sandy lake bed.
  ctx.fillStyle = 'rgba(194,168,110,0.5)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H - 16 - Math.sin(x * 0.008 + 2) * 9);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  // Surface line with moving wavelets.
  ctx.strokeStyle = 'rgba(240,252,255,0.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const yy = WATER_Y + Math.sin(x * 0.045 + t * 2.2) * 2.2 + Math.sin(x * 0.013 - t * 1.1) * 1.6;
    if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
}

function drawSpotProps(ctx, g, t, pal) {
  const spot = g.spot;
  // Underwater plants sway in every spot.
  for (let i = 0; i < 14; i++) {
    const x = 360 + i * 68 + ((i * 41) % 29);
    const hgt = 60 + ((i * 37) % 90);
    ctx.strokeStyle = i % 3 ? 'rgba(46,125,90,0.75)' : 'rgba(72,160,105,0.75)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x, H - 12);
    ctx.quadraticCurveTo(x + Math.sin(t * 0.9 + i * 1.4) * 13, H - hgt * 0.6, x + Math.sin(t * 0.9 + i) * 20, H - hgt);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 7, H - 12);
    ctx.quadraticCurveTo(x + 7 + Math.sin(t * 0.8 + i * 2) * 10, H - hgt * 0.45, x + 12 + Math.sin(t + i) * 14, H - hgt * 0.72);
    ctx.stroke();
  }
  if (spot === 0) {
    // Reeds and lily pads.
    for (let i = 0; i < 12; i++) {
      const x = 1010 + i * 24 + ((i * 31) % 13);
      const hgt = 92 + ((i * 43) % 66);
      ctx.strokeStyle = '#3d7a4a'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 26);
      ctx.quadraticCurveTo(x + Math.sin(t * 1.1 + i) * 6, WATER_Y - hgt * 0.5, x + Math.sin(t * 1.1 + i * 1.3) * 11, WATER_Y - hgt);
      ctx.stroke();
      ctx.fillStyle = '#7a4a2b';
      ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 1.1 + i * 1.3) * 11, WATER_Y - hgt - 8, 4.5, 13, 0.1, 0, Math.PI * 2); ctx.fill();
    }
    for (const [lx, s] of [[560, 1], [700, 0.75], [900, 1.1], [1120, 0.8]]) {
      const ly = WATER_Y + 7 + Math.sin(t * 1.6 + lx) * 2;
      ctx.fillStyle = '#3f9155';
      ctx.beginPath(); ctx.ellipse(lx, ly, 34 * s, 8 * s, 0, 0.25, Math.PI * 2 - 0.25); ctx.fill();
      ctx.fillStyle = '#57b06c';
      ctx.beginPath(); ctx.ellipse(lx - 6 * s, ly - 2, 22 * s, 5.5 * s, 0, 0.25, Math.PI * 2 - 0.25); ctx.fill();
    }
    // One pink lotus.
    const fx = 905, fy = WATER_Y - 4 + Math.sin(t * 1.6 + 900) * 2;
    ctx.fillStyle = '#f2a7c3';
    for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, -9, 5.5, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(fx, fy - 4, 4, 0, Math.PI * 2); ctx.fill();
  } else if (spot === 1) {
    // Drowned pier posts and a sunken rowboat.
    for (const px of [620, 800, 980, 1150]) {
      ctx.fillStyle = '#4c3a28';
      ctx.fillRect(px, WATER_Y - 34, 17, 250);
      ctx.fillStyle = '#5d4832';
      ctx.fillRect(px, WATER_Y - 34, 6, 250);
      ctx.fillStyle = 'rgba(70,140,100,0.8)';
      ctx.fillRect(px - 2, WATER_Y + 60, 21, 9);
      ctx.fillRect(px - 2, WATER_Y + 130, 21, 7);
    }
    ctx.save();
    ctx.translate(880, 648); ctx.rotate(0.1);
    ctx.fillStyle = '#5a4130';
    ctx.beginPath();
    ctx.moveTo(-130, 0); ctx.lineTo(130, 0); ctx.lineTo(96, 44); ctx.lineTo(-96, 44);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6e5138';
    ctx.fillRect(-130, -8, 260, 10);
    ctx.fillRect(-60, 12, 120, 8);
    ctx.strokeStyle = 'rgba(40,26,16,0.6)'; ctx.lineWidth = 3;
    for (const yy of [12, 26, 38]) { ctx.beginPath(); ctx.moveTo(-118, yy); ctx.lineTo(118, yy); ctx.stroke(); }
    ctx.restore();
  } else {
    // Deep channel: boulders, a drowned tree, darker ledges.
    for (const [rx, ry, r] of [[560, 676, 62], [760, 692, 84], [1010, 680, 70], [1200, 694, 92], [430, 694, 46]]) {
      ctx.fillStyle = '#3c4c5c';
      ctx.beginPath(); ctx.ellipse(rx, ry, r, r * 0.55, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#54687c';
      ctx.beginPath(); ctx.ellipse(rx - r * 0.25, ry - r * 0.28, r * 0.55, r * 0.3, -0.2, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(80,160,120,0.55)';
      ctx.beginPath(); ctx.ellipse(rx + r * 0.2, ry - r * 0.42, r * 0.4, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#2e2a33'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1080, 700); ctx.quadraticCurveTo(1060, 580, 1105, 500); ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(1072, 590); ctx.quadraticCurveTo(1010, 545, 965, 552); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1092, 535); ctx.quadraticCurveTo(1150, 500, 1195, 512); ctx.stroke();
    ctx.lineCap = 'butt';
  }
  // Fireflies gather as the light goes.
  if (pal.night > 0.15 || g.dayT > 0.72) {
    const a = clamp((g.dayT - 0.72) / 0.2, 0, 1);
    for (let i = 0; i < 16; i++) {
      const fx = 380 + ((i * 211 + Math.sin(t * 0.5 + i * 3) * 60) % 860);
      const fy = 250 + ((i * 67) % 90) + Math.sin(t * 1.2 + i * 2.2) * 12;
      ctx.fillStyle = `rgba(255,240,160,${a * (0.25 + 0.75 * Math.max(0, Math.sin(t * 2.4 + i * 1.9)))})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawDockAndAngler(ctx, g, t, pal) {
  // Dock planks and posts.
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(0, WATER_Y - 14, DOCK_END, 15);
  ctx.fillStyle = '#85643f';
  ctx.fillRect(0, WATER_Y - 14, DOCK_END, 5);
  ctx.strokeStyle = 'rgba(50,34,20,0.55)'; ctx.lineWidth = 2;
  for (let x = 26; x < DOCK_END; x += 38) { ctx.beginPath(); ctx.moveTo(x, WATER_Y - 14); ctx.lineTo(x, WATER_Y + 1); ctx.stroke(); }
  ctx.fillStyle = '#543c26';
  for (const px of [36, 150, 272]) ctx.fillRect(px, WATER_Y, 16, 190);
  ctx.fillStyle = 'rgba(70,140,100,0.7)';
  for (const px of [36, 150, 272]) ctx.fillRect(px - 2, WATER_Y + 66, 20, 8);
  // Tackle box and the catch bucket (tails flip when the day is going well).
  ctx.fillStyle = '#b8433a';
  ctx.fillRect(96, WATER_Y - 44, 58, 30);
  ctx.fillStyle = '#93332c';
  ctx.fillRect(96, WATER_Y - 44, 58, 9);
  ctx.strokeStyle = '#6e2620'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(125, WATER_Y - 44, 15, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8fa3ad';
  ctx.beginPath();
  ctx.moveTo(168, WATER_Y - 42); ctx.lineTo(214, WATER_Y - 42); ctx.lineTo(207, WATER_Y - 14); ctx.lineTo(175, WATER_Y - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b9cbd4';
  ctx.fillRect(166, WATER_Y - 46, 50, 6);
  if (g.catches.length > 0) {
    ctx.fillStyle = '#e8863c';
    const flip = Math.sin(t * 6) * 0.35;
    ctx.save(); ctx.translate(196, WATER_Y - 44); ctx.rotate(-0.5 + flip);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -13); ctx.lineTo(15, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Lantern on a post, lit from golden hour on.
  ctx.fillStyle = '#4c3a28';
  ctx.fillRect(24, WATER_Y - 118, 8, 104);
  ctx.fillRect(24, WATER_Y - 118, 34, 7);
  const lit = clamp((g.dayT - 0.66) / 0.18, 0, 1);
  if (lit > 0) {
    const glow = ctx.createRadialGradient(52, WATER_Y - 92, 2, 52, WATER_Y - 92, 95);
    glow.addColorStop(0, `rgba(255,205,110,${0.55 * lit})`);
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-45, WATER_Y - 190, 195, 195);
  }
  ctx.fillStyle = lit > 0.1 ? '#ffd98a' : '#c9d4d8';
  ctx.fillRect(42, WATER_Y - 104, 20, 24);
  ctx.strokeStyle = '#33302c'; ctx.lineWidth = 3;
  ctx.strokeRect(42, WATER_Y - 104, 20, 24);
  ctx.beginPath(); ctx.moveTo(40, WATER_Y - 104); ctx.lineTo(52, WATER_Y - 116); ctx.lineTo(64, WATER_Y - 104); ctx.stroke();

  drawAngler(ctx, g, t);
}

function drawAngler(ctx, g, t) {
  const x = ANGLER_X;
  const feetY = WATER_Y - 14;
  const bob = Math.sin(t * 1.7) * 1.6;
  const lean = g.phase === 'fight' ? -0.1 - g.tension / 900 : g.phase === 'charge' ? 0.08 : 0.02;
  ctx.save();
  ctx.translate(x, feetY);
  // Legs and boots.
  ctx.strokeStyle = '#3d4a5c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-9, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -52); ctx.lineTo(16, -6); ctx.stroke();
  ctx.fillStyle = '#5a3d28';
  ctx.fillRect(-20, -9, 24, 9);
  ctx.fillRect(8, -9, 26, 9);
  ctx.rotate(lean);
  ctx.translate(0, bob);
  // Coat.
  ctx.fillStyle = '#1f7a72';
  ctx.beginPath();
  ctx.moveTo(-17, -108);
  ctx.quadraticCurveTo(-22, -58, -15, -46);
  ctx.lineTo(17, -46);
  ctx.quadraticCurveTo(23, -78, 15, -108);
  ctx.quadraticCurveTo(0, -118, -17, -108);
  ctx.fill();
  ctx.fillStyle = '#17635c';
  ctx.fillRect(-3, -112, 6, 64);
  ctx.fillStyle = '#ffd166';
  for (const by of [-98, -82, -66]) { ctx.beginPath(); ctx.arc(0, by, 2.6, 0, Math.PI * 2); ctx.fill(); }
  // Scarf.
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.ellipse(1, -112, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
  const scarfWave = Math.sin(t * 2.6) * 4;
  ctx.beginPath();
  ctx.moveTo(-10, -110); ctx.quadraticCurveTo(-26, -96 + scarfWave, -22, -74 + scarfWave);
  ctx.lineTo(-11, -76); ctx.quadraticCurveTo(-14, -94, -4, -104);
  ctx.closePath(); ctx.fill();
  // Head, hair, hat.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(3, -128, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3226';
  ctx.beginPath(); ctx.arc(-4, -134, 13, Math.PI * 0.7, Math.PI * 1.75); ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.ellipse(3, -140, 27, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -141, 15, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c98f2e';
  ctx.fillRect(-12, -144, 30, 5);
  // Eye and smile (or a strained grin mid-fight).
  ctx.fillStyle = '#26313c';
  ctx.beginPath(); ctx.arc(11, -128, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2;
  ctx.beginPath();
  if (g.phase === 'fight' && g.tension > 72) ctx.arc(12, -116, 4.5, 0.2, Math.PI - 0.6);
  else ctx.arc(11, -121, 5, 0.25, Math.PI * 0.75);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,110,0.55)';
  ctx.beginPath(); ctx.arc(15, -121, 4, 0, Math.PI * 2); ctx.fill();
  // Arms reaching to the rod grip.
  const rod = rodTip(g);
  const handLocal = { x: rod.hand.x - x, y: rod.hand.y - feetY - bob };
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(8, -100); ctx.quadraticCurveTo(24, -82, handLocal.x - 4, handLocal.y + 2); ctx.stroke();
  ctx.strokeStyle = '#17635c';
  ctx.beginPath(); ctx.moveTo(4, -96); ctx.quadraticCurveTo(16, -74, handLocal.x - 16, handLocal.y + 9); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(handLocal.x - 3, handLocal.y + 2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(handLocal.x - 16, handLocal.y + 9, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.lineCap = 'butt';
  drawRod(ctx, g);
}

function drawRod(ctx, g) {
  const { hand, ctrl, tip } = rodTip(g);
  const butt = { x: hand.x - 34, y: hand.y + 15 };
  ctx.strokeStyle = '#5a3d28'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(butt.x, butt.y); ctx.lineTo(hand.x + 8, hand.y - 3); ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(hand.x - 8, hand.y + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d14';
  ctx.beginPath(); ctx.arc(hand.x - 8, hand.y + 13, 3.4, 0, Math.PI * 2); ctx.fill();
  const spin = g.reeling ? g.time * 14 : 0.6;
  ctx.strokeStyle = '#8a6d14'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(hand.x - 8, hand.y + 13);
  ctx.lineTo(hand.x - 8 + Math.cos(spin) * 12, hand.y + 13 + Math.sin(spin) * 12);
  ctx.stroke();
  // Blank, tapering, bowed by the fight.
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 4.6;
  ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#96603a'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(lerp(hand.x, ctrl.x, 0.45), lerp(hand.y, ctrl.y, 0.45));
  ctx.quadraticCurveTo(lerp(ctrl.x, tip.x, 0.5), lerp(ctrl.y, tip.y, 0.5), tip.x, tip.y);
  ctx.stroke();
  // Guides.
  ctx.fillStyle = '#d8dee2';
  for (const f of [0.35, 0.6, 0.82, 1]) {
    const gx = (1 - f) * (1 - f) * hand.x + 2 * (1 - f) * f * ctrl.x + f * f * tip.x;
    const gy = (1 - f) * (1 - f) * hand.y + 2 * (1 - f) * f * ctrl.y + f * f * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 2.6 - f, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineCap = 'butt';
}

// The line from rod tip to bobber or hooked fish, sagging when slack, singing when tight.
export function drawLine(ctx, g, target) {
  const { tip } = rodTip(g);
  const tension = g.phase === 'fight' ? g.tension : 26;
  const sag = clamp(46 - tension * 0.45, 2, 46);
  const midX = (tip.x + target.x) / 2;
  const midY = (tip.y + target.y) / 2 + sag;
  ctx.strokeStyle = tension > 82 ? 'rgba(255,214,170,0.95)' : 'rgba(245,250,252,0.88)';
  ctx.lineWidth = tension > 82 ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
  if (tension > 82) {
    ctx.strokeStyle = 'rgba(255,120,80,0.35)';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(midX, midY, target.x, target.y); ctx.stroke();
  }
}
