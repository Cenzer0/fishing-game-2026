// Ripples, splashes, bubbles and sparkles: the small wet details that sell the water.
export function makeParticles() { return []; }

export function spawnRipple(list, x, y, big = false) {
  list.push({ kind: 'ripple', x, y, r: big ? 8 : 4, max: big ? 74 : 42, life: 0, ttl: big ? 1.5 : 1.1 });
}
export function spawnSplash(list, x, y, power = 1) {
  const n = Math.floor(16 * power);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
    const v = (90 + Math.random() * 210) * power;
    list.push({ kind: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.6 + Math.random() * 2.6, life: 0, ttl: 0.85 });
  }
  spawnRipple(list, x, y, power > 1.2);
}
export function spawnBubbles(list, x, y, n = 6) {
  for (let i = 0; i < n; i++) {
    list.push({ kind: 'bubble', x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 12, vy: -(26 + Math.random() * 42), r: 1.5 + Math.random() * 3.4, life: 0, ttl: 1.6 });
  }
}
export function spawnSparkles(list, x, y, n = 14, color = '#ffe9a8') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 30 + Math.random() * 110;
    list.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 2 + Math.random() * 3, life: 0, ttl: 0.9, color });
  }
}

export function updateParticles(list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life += dt;
    if (p.life >= p.ttl) { list.splice(i, 1); continue; }
    if (p.kind === 'ripple') p.r += (p.max - p.r) * dt * 2.4;
    if (p.kind === 'drop') { p.vy += 640 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    if (p.kind === 'bubble') { p.x += (p.vx + Math.sin(p.life * 7) * 9) * dt; p.y += p.vy * dt; }
    if (p.kind === 'spark') { p.vy += 130 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  }
}

export function drawParticles(ctx, list) {
  for (const p of list) {
    const fade = 1 - p.life / p.ttl;
    if (p.kind === 'ripple') {
      ctx.strokeStyle = `rgba(230,248,255,${0.55 * fade})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = `rgba(230,248,255,${0.3 * fade})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.62, p.r * 0.15, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(220,244,255,${0.9 * fade})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'bubble') {
      ctx.strokeStyle = `rgba(210,240,255,${0.75 * fade})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${0.8 * fade})`;
      ctx.beginPath(); ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.28, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = fade;
      const r = p.r * (0.6 + 0.4 * Math.sin(p.life * 18));
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r * 1.8); ctx.lineTo(p.x + r * 0.5, p.y - r * 0.5); ctx.lineTo(p.x + r * 1.8, p.y);
      ctx.lineTo(p.x + r * 0.5, p.y + r * 0.5); ctx.lineTo(p.x, p.y + r * 1.8); ctx.lineTo(p.x - r * 0.5, p.y + r * 0.5);
      ctx.lineTo(p.x - r * 1.8, p.y); ctx.lineTo(p.x - r * 0.5, p.y - r * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}
