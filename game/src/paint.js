// paint.js — the painted renderer: seeded, deterministic, layered shapes and
// gradients with a grain pass, so every scene reads as brushed paint rather
// than flat vector fills. Also holds the figure painters (Wren, Aldous,
// Mabel the cat), the great lens, the sea and the lighthouse tower — whose
// sides are drawn at fixed x coordinates so the tower always stands vertical.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function vgrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [at, col] of stops) g.addColorStop(at, col);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  return g;
}

export function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function ellipse(ctx, cx, cy, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function line(ctx, x1, y1, x2, y2, width, color) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// A painterly splotch: several jittered translucent circles, one brush-load.
export function blob(ctx, rng, cx, cy, r, color, alpha, n = 7) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * r * 0.45;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, r * (0.45 + rng() * 0.5), r * (0.3 + rng() * 0.4), a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Dry-brush strokes across a band — cliff grass, roof shingles, sea chop.
export function strokes(ctx, rng, x, y, w, h, color, alpha, n, len) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  for (let i = 0; i < n; i++) {
    const sx = x + rng() * w;
    const sy = y + rng() * h;
    const l = len * (0.5 + rng());
    ctx.lineWidth = 1 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + l, sy + (rng() - 0.5) * 4);
    ctx.stroke();
  }
  ctx.restore();
}

let grainCanvas = null;
export function grain(ctx, w, h, seed, alpha) {
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = w; grainCanvas.height = h;
    const g = grainCanvas.getContext('2d');
    const rng = makeRng(seed);
    const img = g.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 118 + Math.floor(rng() * 60);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(grainCanvas, 0, 0);
  ctx.restore();
}

export function vignette(ctx, w, h, strength) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.36, w / 2, h / 2, h * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(4,6,10,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// The sea: layered bands with a lighter chop near the top of each band.
export function paintSea(ctx, rng, x, y, w, h, deep, mid, foam) {
  vgrad(ctx, x, y, w, h, [[0, mid], [0.25, deep], [1, deep]]);
  strokes(ctx, rng, x, y + h * 0.08, w, h * 0.5, foam, 0.16, Math.floor(w / 14), 16);
  strokes(ctx, rng, x, y + h * 0.45, w, h * 0.5, foam, 0.08, Math.floor(w / 20), 22);
}

// A ship as distant lit windows and a hull smudge — the Meridian.
export function paintShip(ctx, x, y, s, turn) {
  ctx.save();
  ctx.translate(x, y);
  if (turn) ctx.rotate(0.1);
  poly(ctx, [[-46 * s, 0], [40 * s, 0], [28 * s, 9 * s], [-32 * s, 9 * s]], '#141a24');
  ctx.fillStyle = '#0e131c';
  ctx.fillRect(-26 * s, -10 * s, 46 * s, 10 * s);
  ctx.fillRect(8 * s, -17 * s, 10 * s, 8 * s);
  ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 5; i++) ctx.fillRect((-22 + i * 9) * s, -7 * s, 3.4 * s, 3.4 * s);
  ellipse(ctx, 30 * s, -14 * s, 2.4 * s, 2.4 * s, '#ffedb8');
  ellipse(ctx, -34 * s, -12 * s, 2 * s, 2 * s, '#ffb3a0');
  ctx.restore();
}

// The great Fresnel lens: concentric prism rings in a brass frame.
export function paintLens(ctx, cx, cy, r, lit, flicker) {
  ctx.save();
  ctx.translate(cx, cy);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 3.1);
    glow.addColorStop(0, `rgba(255,214,120,${0.5 + flicker * 0.08})`);
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-r * 3.2, -r * 3.2, r * 6.4, r * 6.4);
  }
  ellipse(ctx, 0, 0, r * 1.06, r * 1.06, '#3a2c17');
  ellipse(ctx, 0, 0, r, r, lit ? '#ffca66' : '#5d6d7d');
  for (let i = 5; i >= 1; i--) {
    const rr = (r / 5.6) * i;
    ctx.beginPath();
    ctx.ellipse(0, 0, rr, rr, 0, 0, Math.PI * 2);
    ctx.strokeStyle = lit ? 'rgba(255,240,200,0.75)' : 'rgba(220,232,244,0.4)';
    ctx.lineWidth = r * 0.075;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, rr * 0.92, rr * 0.92, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(40,30,14,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ellipse(ctx, 0, 0, r * 0.16, r * 0.16, lit ? '#fff3cf' : '#39434f');
  ctx.restore();
}

// The lighthouse tower, exterior. Both sides share the same x at top and
// bottom — the tower cannot lean; the geometric check confirms it per shot.
export function paintTower(ctx, cx, baseY, w, h, bands, lit) {
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const topY = baseY - h;
  ctx.fillStyle = bands[0];
  ctx.fillRect(x0, topY, w, h);
  const bandH = h / 5;
  for (let i = 0; i < 5; i += 2) {
    ctx.fillStyle = bands[1];
    ctx.fillRect(x0, topY + bandH * i, w, bandH);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ctx.fillRect(x1 - w * 0.18, topY, w * 0.18, h);
  ctx.fillStyle = '#232a35';
  ctx.fillRect(x0 - 8, topY - 14, w + 16, 14);
  ctx.fillRect(cx - w * 0.3, topY - 52, w * 0.6, 40);
  if (lit) {
    const glow = ctx.createRadialGradient(cx, topY - 32, 4, cx, topY - 32, 90);
    glow.addColorStop(0, 'rgba(255,220,130,0.85)');
    glow.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 90, topY - 122, 180, 180);
    ctx.fillStyle = '#ffd873';
    ctx.fillRect(cx - w * 0.2, topY - 48, w * 0.4, 32);
  } else {
    ctx.fillStyle = '#7d8ea1';
    ctx.fillRect(cx - w * 0.2, topY - 48, w * 0.4, 32);
  }
  ctx.fillStyle = '#1c232e';
  poly(ctx, [[cx - w * 0.34, topY - 52], [cx + w * 0.34, topY - 52], [cx, topY - 84]], '#1c232e');
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(cx - 13, baseY - 46, 26, 46);
  ellipse(ctx, cx, baseY - 34, 3, 3, '#d9b45c');
}

// Wren, the relief keeper: red oilskin coat, sou'wester, boots — a silhouette
// that reads at contact-sheet size. bob is the walk-cycle lift in pixels.
export function paintWren(ctx, x, y, s, flip, bob) {
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(flip ? -s : s, s);
  poly(ctx, [[-17, 0], [-11, -58], [11, -58], [17, 0], [7, 0], [3, -26], [-3, -26], [-7, 0]], '#8e2f26');
  poly(ctx, [[-11, -58], [11, -58], [13, -38], [-13, -38]], '#a83a2e');
  line(ctx, -4, -30, -14, -8, 5, '#8e2f26');
  line(ctx, 5, -30, 13, -12, 5, '#8e2f26');
  ellipse(ctx, 0, -68, 10.5, 11.5, '#e8b98f');
  poly(ctx, [[-14, -74], [14, -74], [7, -84], [-7, -84]], '#d9a83c');
  ctx.fillStyle = '#d9a83c';
  ctx.fillRect(-15, -76, 30, 4);
  line(ctx, -6, -2, -7, 4, 6, '#20242c');
  line(ctx, 7, -2, 8, 4, 6, '#20242c');
  ctx.restore();
}

// Aldous, the keeper: tall, grey-bearded, navy peacoat, waving at dawn.
export function paintAldous(ctx, x, y, s, wave) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  poly(ctx, [[-15, 0], [-10, -62], [10, -62], [15, 0], [6, 0], [3, -28], [-3, -28], [-6, 0]], '#26324e');
  line(ctx, -5, -34, -13, -12, 5, '#26324e');
  if (wave) line(ctx, 6, -34, 20, -56, 5, '#26324e');
  else line(ctx, 6, -34, 14, -14, 5, '#26324e');
  ellipse(ctx, 0, -73, 10, 11, '#d9a37e');
  poly(ctx, [[-8, -66], [8, -66], [5, -52], [-5, -52]], '#cfd4d8');
  poly(ctx, [[-13, -80], [13, -80], [6, -90], [-6, -90]], '#1d2739');
  ctx.fillStyle = '#1d2739';
  ctx.fillRect(-14, -82, 28, 4);
  ctx.restore();
}

// Mabel the cat: a round grey loaf with ears; pose 'yawn' opens the mouth.
export function paintCat(ctx, x, y, s, pose) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, 0, -8, 20, 11, '#6d6a66');
  ellipse(ctx, -14, -16, 10, 9, '#767370');
  poly(ctx, [[-21, -21], [-17, -30], [-12, -22]], '#6d6a66');
  poly(ctx, [[-9, -23], [-4, -30], [-2, -21]], '#6d6a66');
  ellipse(ctx, -16, -17, 1.8, 2.4, '#20211e');
  if (pose === 'yawn') ellipse(ctx, -20, -11, 3.4, 4.4, '#7c3f46');
  ctx.strokeStyle = '#5b5855';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(16, -6, 9, -0.6, 1.8);
  ctx.stroke();
  ctx.restore();
}
