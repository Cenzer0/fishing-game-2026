// Boot, input and the frame loop. Keyboard and mouse both fish:
// hold to charge and to reel, release to cast and to let a surge run.
import { createGame, update, pressAction, releaseAction, retrieve, switchSpot, setDepth, buyUpgrade, startDay } from './state.js';
import { drawWorld, W, H } from './world.js';
import { drawEntities, drawHud, drawTitle, drawShop, drawDayEnd, shopButtons } from './ui.js';
import { makeParticles, updateParticles, drawParticles, spawnRipple, spawnSplash, spawnBubbles, spawnSparkles } from './particles.js';
import { initAudio, sfx, toggleMute } from './audio.js';
import { applyShot } from './shots.js';
import { clamp } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'dawnlight-1';

let g = createGame(seed);
const particles = makeParticles();
const input = { held: false };
let mouseHeld = false;
let spaceHeld = false;

if (params.get('shot')) applyShot(g, params.get('shot'));

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.style.position = 'fixed';
  canvas.style.left = `${Math.floor((innerWidth - W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((innerHeight - H * scale) / 2)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}
canvas.addEventListener('mousemove', (event) => {
  const p = toGame(event);
  g.aimX = clamp(p.x, 430, 1225);
});
canvas.addEventListener('mousedown', (event) => {
  initAudio();
  const p = toGame(event);
  if (event.button === 2) { retrieve(g); return; }
  if (g.shopOpen) {
    for (const btn of shopButtons()) {
      if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) buyUpgrade(g, btn.index);
    }
    return;
  }
  if (g.phase === 'dayend') { restart(); return; }
  mouseHeld = true;
  pressAction(g);
});
addEventListener('mouseup', () => {
  if (mouseHeld) { mouseHeld = false; releaseAction(g); }
});
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'tab', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  initAudio();
  if (key === ' ' || key === 'enter') {
    spaceHeld = true;
    if (!g.shopOpen) pressAction(g);
  } else if (key === 'tab' || key === 'l') {
    if (g.phase !== 'title' && g.phase !== 'dayend') { g.shopOpen = !g.shopOpen; sfx.page(); }
  } else if (key === 'escape') {
    g.shopOpen = false;
  } else if (key === 'a' || key === 'arrowleft') switchSpot(g, -1);
  else if (key === 'd' || key === 'arrowright') switchSpot(g, 1);
  else if (key === '1' || key === '2' || key === '3') {
    if (g.shopOpen) buyUpgrade(g, Number(key) - 1);
    else setDepth(g, Number(key) - 1);
  } else if (key === '4' && g.shopOpen) buyUpgrade(g, 3);
  else if (key === 'x') retrieve(g);
  else if (key === 'm') { const muted = toggleMute(); g.message = muted ? 'Sound off' : 'Sound on'; g.messageT = 1.4; }
  else if (key === 'r' && g.phase === 'dayend') restart();
});
addEventListener('keyup', (event) => {
  if (event.key === ' ') { spaceHeld = false; releaseAction(g); }
});

function restart() {
  const fresh = createGame(`${seed}-${Math.floor(performance.now())}`);
  g = fresh;
  startDay(g);
}

function drainFx() {
  for (const e of g.fx) {
    if (e.type === 'ripple') spawnRipple(particles, e.x, e.y, e.power > 1.2);
    else if (e.type === 'splash') spawnSplash(particles, e.x, e.y, e.power);
    else if (e.type === 'bubbles') spawnBubbles(particles, e.x, e.y, Math.round(e.power));
    else if (e.type === 'sparkles') spawnSparkles(particles, e.x, e.y, Math.round(e.power));
    else if (e.type === 'plop') { sfx.plop(e.power > 1.2); }
    else if (e.type === 'catch') { sfx.catchJingle(Math.round(e.x) || 1); sfx.coin(); }
    else if (sfx[e.type]) sfx[e.type]();
  }
  g.fx.length = 0;
}

// A handle for automated playtests and curious consoles; the game needs nothing from it.
window.dawnlightAngler = () => g;

let last = performance.now();
let statusT = 0;
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.033);
  last = now;
  input.held = mouseHeld || spaceHeld;
  update(g, dt, input);
  drainFx();
  updateParticles(particles, dt);
  drawWorld(ctx, g, g.time);
  drawEntities(ctx, g, g.time);
  drawParticles(ctx, particles);
  drawHud(ctx, g, g.time);
  if (g.phase === 'title') drawTitle(ctx, g, g.time);
  if (g.shopOpen) drawShop(ctx, g, g.time);
  if (g.phase === 'dayend') drawDayEnd(ctx, g, g.time);
  statusT -= dt;
  if (statusT <= 0) {
    statusT = 1.2;
    status.textContent = `${g.phase}, ${g.catches.length} fish caught, ${g.coins} coins`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
