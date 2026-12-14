// Hand-painted canvas fish: each species gets its own silhouette, fins and markings,
// so a perch reads as a perch and the Moon Eel glows in the dark water.
const SHAPES = {
  sleek:   { h: 0.30, snout: 0.52, tail: 0.30 },
  spiky:   { h: 0.44, snout: 0.46, tail: 0.30 },
  round:   { h: 0.46, snout: 0.44, tail: 0.28 },
  long:    { h: 0.24, snout: 0.58, tail: 0.26 },
  catfish: { h: 0.36, snout: 0.48, tail: 0.30 },
  eel:     { h: 0.17, snout: 0.52, tail: 0.16 },
};

// Draws a fish centred at (x, y), `len` pixels nose-to-tail, facing `dir` (1 right, -1 left).
// `t` animates the tail; opts.shake adds a hooked thrash, opts.silhouette darkens for deep water.
export function drawFish(ctx, sp, x, y, len, dir, t, opts = {}) {
  const shape = SHAPES[sp.shape] || SHAPES.sleek;
  const h = len * shape.h;
  const wag = Math.sin(t * (opts.shake ? 22 : 6) + (opts.phase || 0)) * (opts.shake ? 0.1 : 0.07);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.tilt) ctx.rotate(opts.tilt * dir);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (sp.pattern === 'glow' || opts.glow) {
    ctx.shadowColor = 'rgba(150,255,230,0.9)';
    ctx.shadowBlur = 22;
  }
  const noseX = len * shape.snout;
  const tailBaseX = -len * (1 - shape.snout) + len * shape.tail * 0.55;
  const tailTipX = -len * (1 - shape.snout);

  // Tail fin, wagging.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(tailBaseX, 0);
  ctx.quadraticCurveTo(tailTipX + len * 0.04, -h * 0.62 + wag * len * 0.35, tailTipX, -h * 0.54 + wag * len * 0.5);
  ctx.quadraticCurveTo(tailTipX + len * 0.1, wag * len * 0.4, tailTipX, h * 0.54 + wag * len * 0.5);
  ctx.quadraticCurveTo(tailTipX + len * 0.04, h * 0.62 + wag * len * 0.35, tailBaseX, 0);
  ctx.fill();

  // Body.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(noseX - len * 0.18, -h * 0.62, tailBaseX + len * 0.16, -h * 0.55, tailBaseX, -h * 0.1);
  ctx.quadraticCurveTo(tailBaseX - len * 0.02, 0, tailBaseX, h * 0.1);
  ctx.bezierCurveTo(tailBaseX + len * 0.16, h * 0.55, noseX - len * 0.18, h * 0.62, noseX, 0);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Markings, clipped to the body.
  ctx.save();
  ctx.clip();
  drawPattern(ctx, sp, len, h, noseX, tailBaseX, opts.phase || 0);
  // Gill curve and a soft top-light.
  ctx.strokeStyle = 'rgba(20,40,50,0.28)';
  ctx.lineWidth = Math.max(1.4, len * 0.014);
  ctx.beginPath();
  ctx.arc(noseX - len * 0.24, 0, h * 0.52, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(len * 0.02, -h * 0.3, len * 0.34, h * 0.2, -0.08, 0, Math.PI * 2);
  ctx.fill();
  if (opts.silhouette) { ctx.fillStyle = `rgba(6,24,38,${opts.silhouette})`; ctx.fillRect(-len, -h, len * 2, h * 2); }
  ctx.restore();

  // Dorsal fin (spiky for the perch, a flowing ribbon for the koi and eel).
  ctx.fillStyle = sp.fin;
  if (sp.shape === 'spiky') {
    ctx.beginPath();
    const spikes = 7;
    for (let i = 0; i <= spikes; i++) {
      const fx = noseX - len * 0.3 - (i / spikes) * len * 0.42;
      const fy = -h * 0.42 + Math.sin(i / spikes * Math.PI) * -h * 0.08;
      if (i === 0) ctx.moveTo(fx, fy);
      else { ctx.lineTo(fx + len * 0.03, fy - h * 0.34); ctx.lineTo(fx, fy); }
    }
    ctx.lineTo(tailBaseX + len * 0.08, -h * 0.3);
    ctx.closePath(); ctx.fill();
  } else if (sp.shape !== 'eel') {
    ctx.beginPath();
    ctx.moveTo(noseX - len * 0.34, -h * 0.44);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.72 + wag * len * 0.12, tailBaseX + len * 0.1, -h * 0.32);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.52, noseX - len * 0.34, -h * 0.44);
    ctx.fill();
  } else {
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = Math.max(2, h * 0.22);
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const fx = noseX - len * 0.2 - (i / 10) * len * 0.62;
      const fy = -h * 0.42 + Math.sin(t * 6 + i * 0.9) * h * 0.16;
      if (i === 0) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
    }
    ctx.stroke();
  }
  // Pectoral fin, paddling.
  const paddle = Math.sin(t * (opts.shake ? 18 : 5) + (opts.phase || 0)) * 0.5;
  ctx.save();
  ctx.translate(noseX - len * 0.3, h * 0.18);
  ctx.rotate(0.7 + paddle * 0.45);
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.ellipse(-len * 0.07, 0, len * 0.1, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Catfish whiskers.
  if (sp.shape === 'catfish') {
    ctx.strokeStyle = 'rgba(230,225,245,0.85)';
    ctx.lineWidth = Math.max(1.3, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(noseX - len * 0.02, s * h * 0.12);
      ctx.quadraticCurveTo(noseX + len * 0.16, s * h * 0.4, noseX + len * 0.05, s * h * 0.85 + Math.sin(t * 4 + s) * 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(noseX - len * 0.06, s * h * 0.2);
      ctx.quadraticCurveTo(noseX + len * 0.08, s * h * 0.62, noseX - len * 0.08, s * h * 1.0);
      ctx.stroke();
    }
  }
  // Eye and mouth.
  const eyeX = noseX - len * 0.13;
  ctx.fillStyle = '#fdfdf8';
  ctx.beginPath(); ctx.arc(eyeX, -h * 0.14, Math.max(2.2, len * 0.032), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14222c';
  ctx.beginPath(); ctx.arc(eyeX + len * 0.012, -h * 0.14, Math.max(1.3, len * 0.019), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(eyeX + len * 0.02, -h * 0.2, Math.max(0.7, len * 0.008), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.lineWidth = Math.max(1.2, len * 0.011);
  ctx.beginPath();
  ctx.arc(noseX - len * 0.015, h * (opts.shake ? 0.1 : 0.04), len * 0.045, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

function drawPattern(ctx, sp, len, h, noseX, tailBaseX, phase) {
  ctx.fillStyle = sp.patternColor;
  ctx.strokeStyle = sp.patternColor;
  const seed = Math.floor(phase * 100) % 7;
  if (sp.pattern === 'stripe') {
    ctx.globalAlpha = 0.75;
    ctx.fillRect(tailBaseX, -h * 0.1, noseX - tailBaseX, h * 0.2);
  } else if (sp.pattern === 'bars') {
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 5; i++) {
      const bx = noseX - len * (0.3 + i * 0.13);
      ctx.beginPath();
      ctx.moveTo(bx, -h * 0.55); ctx.lineTo(bx + len * 0.05, -h * 0.55);
      ctx.lineTo(bx - len * 0.01, h * 0.55); ctx.lineTo(bx - len * 0.06, h * 0.55);
      ctx.closePath(); ctx.fill();
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'mottle') {
    ctx.globalAlpha = sp.pattern === 'spots' ? 0.8 : 0.45;
    for (let i = 0; i < 16; i++) {
      const px = tailBaseX + ((i * 37 + seed * 13) % 90) / 90 * (noseX - tailBaseX);
      const py = (((i * 53 + seed * 7) % 70) / 70 - 0.5) * h * 0.85;
      ctx.beginPath(); ctx.arc(px, py, len * (0.02 + (i % 3) * 0.008), 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'patches') {
    ctx.globalAlpha = 0.92;
    const patches = [[0.16, -0.18, 0.15], [-0.08, 0.1, 0.19], [-0.3, -0.12, 0.13], [0.3, 0.16, 0.09]];
    for (const [fx, fy, fr] of patches) {
      ctx.beginPath();
      ctx.ellipse(len * fx, h * fy, len * fr, h * fr * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2b04a';
    ctx.beginPath(); ctx.ellipse(len * 0.02, -h * 0.3, len * 0.1, h * 0.16, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (sp.pattern === 'scales') {
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = Math.max(1, len * 0.008);
    const r = len * 0.055;
    for (let row = -2; row <= 2; row++) {
      for (let i = 0; i < 9; i++) {
        const px = tailBaseX + i * r * 1.5 + (row % 2) * r * 0.7;
        const py = row * r * 1.1;
        ctx.beginPath(); ctx.arc(px, py, r, -0.4, Math.PI + 0.4); ctx.stroke();
      }
    }
  } else if (sp.pattern === 'glow') {
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 9; i++) {
      const px = noseX - len * (0.16 + i * 0.085);
      ctx.beginPath(); ctx.arc(px, 0, Math.max(1.6, len * 0.016), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
