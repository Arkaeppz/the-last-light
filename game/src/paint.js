// paint.js — the painted renderer for THE LAST LIGHT.
// Every brush stroke comes from a small seeded generator written here, so a
// scene painted twice with the same seed is pixel-identical. No Math.random
// and no Date.now anywhere in the paint path: determinism is a feature, the
// screenshots are renders of this code and must come out the same every run.

// Seeded pseudo-random generator (mulberry32). Deterministic by construction.
function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rngRange(rng, lo, hi) { return lo + rng() * (hi - lo); }
function rngPick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

// One soft brush dab: a low-alpha ellipse, the basic unit of the painted look.
function dab(ctx, rng, x, y, rx, ry, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rngRange(rng, -0.6, 0.6), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Scatter many dabs over a rectangle to give a surface a hand-painted grain.
function brushField(ctx, rng, x, y, w, h, colors, count, sizeLo, sizeHi, alphaLo, alphaHi) {
  for (let i = 0; i < count; i++) {
    const px = x + rng() * w;
    const py = y + rng() * h;
    const s = rngRange(rng, sizeLo, sizeHi);
    dab(ctx, rng, px, py, s, s * rngRange(rng, 0.4, 0.9),
      rngPick(rng, colors), rngRange(rng, alphaLo, alphaHi));
  }
}

// A horizontal band of sea with painted wave strokes and distant lights.
function paintSea(ctx, rng, x, y, w, h, palette) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, palette.seaTop);
  g.addColorStop(1, palette.seaBottom);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // Wave strokes: short horizontal dabs, lighter near the horizon.
  for (let i = 0; i < 90; i++) {
    const wy = y + rng() * h;
    const depth = (wy - y) / h;
    ctx.save();
    ctx.globalAlpha = 0.10 + depth * 0.16;
    ctx.strokeStyle = rngPick(rng, [palette.waveLight, palette.waveDark]);
    ctx.lineWidth = rngRange(rng, 1.5, 4);
    ctx.beginPath();
    const wx = x + rng() * w;
    const wl = rngRange(rng, 14, 60);
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + wl, wy + rngRange(rng, -2, 2));
    ctx.stroke();
    ctx.restore();
  }
}

// The ship Meridian on the horizon: dark hull, three warm cabin lights.
function paintShip(ctx, x, y, scale, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#10141d';
  ctx.beginPath();
  ctx.moveTo(-46, 0); ctx.lineTo(46, 0); ctx.lineTo(36, 12); ctx.lineTo(-36, 12);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-18, -16, 34, 16);
  ctx.fillRect(8, -26, 10, 10);
  ctx.strokeStyle = '#10141d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(18, -26); ctx.lineTo(26, -40); ctx.stroke();
  if (lit) {
    ctx.fillStyle = '#ffd98a';
    for (const lx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.arc(lx, -8, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(24, -34, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Wren, the relief keeper: red oilskin coat, hood up, readable by silhouette.
// (x, y) is the ground point under her boots; scale ~1 gives a 150px figure.
function paintWren(ctx, x, y, scale, opts) {
  const o = opts || {};
  const facing = o.facing || 1;
  const walking = o.walking || 0; // 0..1 walk-cycle phase
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  const swing = Math.sin(walking * Math.PI * 2) * 7;
  // Shadow on the floor.
  ctx.fillStyle = 'rgba(10,8,14,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 2, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Boots and legs.
  ctx.fillStyle = '#1c1712';
  ctx.fillRect(-14 + swing * 0.4, -34, 11, 32);
  ctx.fillRect(4 - swing * 0.4, -34, 11, 32);
  ctx.fillRect(-16 + swing * 0.4, -6, 14, 7);
  ctx.fillRect(3 - swing * 0.4, -6, 14, 7);
  // The red oilskin coat: wide shoulders, flared skirt, belted waist.
  ctx.fillStyle = '#a42422';
  ctx.beginPath();
  ctx.moveTo(-26, -96); ctx.quadraticCurveTo(0, -108, 26, -96);
  ctx.lineTo(34, -52); ctx.lineTo(40, -30); ctx.lineTo(-40, -30);
  ctx.lineTo(-34, -52); ctx.closePath(); ctx.fill();
  // Coat shading and folds.
  ctx.fillStyle = 'rgba(60,8,8,0.55)';
  ctx.beginPath();
  ctx.moveTo(-8, -100); ctx.lineTo(6, -100); ctx.lineTo(10, -32); ctx.lineTo(-4, -32);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,90,0.35)';
  ctx.beginPath();
  ctx.moveTo(-26, -96); ctx.lineTo(-16, -94); ctx.lineTo(-20, -34); ctx.lineTo(-30, -36);
  ctx.closePath(); ctx.fill();
  // Belt and brass buckle.
  ctx.fillStyle = '#241a12'; ctx.fillRect(-30, -58, 60, 7);
  ctx.fillStyle = '#d8a24a'; ctx.fillRect(-5, -59, 10, 9);
  // Hooded head: hood is the coat's red, face a warm shadow with a cheek line.
  ctx.fillStyle = '#a42422';
  ctx.beginPath(); ctx.arc(0, -112, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(3, -110, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a42422';
  ctx.beginPath(); ctx.arc(0, -114, 13, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  // A held object: lantern in the right hand when asked.
  if (o.lantern) {
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(26, -60); ctx.lineTo(34, -44); ctx.stroke();
    ctx.fillStyle = '#2b2118'; ctx.fillRect(28, -46, 12, 14);
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(30, -44, 8, 10);
  }
  // Rope coil over the shoulder when asked (dawn shot).
  if (o.rope) {
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(-2, -78, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(-2, -78, 9, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// Aldous, the missing keeper: grey-blue oilskin, white beard, flat cap,
// standing in the rowboat and waving — dripping wet from the rocks.
// (x, y) is the waterline point under his boots; the wave is frame-driven
// so a fixed shot frame renders the same pixels every run.
function paintAldous(ctx, x, y, scale, frame) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const wave = Math.sin(frame * 0.05) * 6;
  // Shadow on the water under the boat.
  ctx.fillStyle = 'rgba(10,10,18,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 2, 30, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Boots and legs, down inside the boat.
  ctx.fillStyle = '#1c1a16';
  ctx.fillRect(-13, -30, 10, 28);
  ctx.fillRect(3, -30, 10, 28);
  // Grey-blue oilskin coat, flared, belted.
  ctx.fillStyle = '#5a6a7a';
  ctx.beginPath();
  ctx.moveTo(-24, -88); ctx.quadraticCurveTo(0, -98, 24, -88);
  ctx.lineTo(30, -48); ctx.lineTo(36, -28); ctx.lineTo(-36, -28);
  ctx.lineTo(-30, -48); ctx.closePath(); ctx.fill();
  // Coat shading and a pale highlight on the wet shoulder.
  ctx.fillStyle = 'rgba(30,40,55,0.5)';
  ctx.beginPath(); ctx.moveTo(-6, -92); ctx.lineTo(6, -92); ctx.lineTo(9, -30); ctx.lineTo(-3, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(200,215,235,0.35)';
  ctx.beginPath(); ctx.moveTo(-24, -88); ctx.lineTo(-14, -86); ctx.lineTo(-18, -34); ctx.lineTo(-28, -36); ctx.closePath(); ctx.fill();
  // Belt and brass buckle.
  ctx.fillStyle = '#241a12'; ctx.fillRect(-28, -54, 56, 6);
  ctx.fillStyle = '#d8a24a'; ctx.fillRect(-4, -55, 8, 8);
  // Raised waving arm, open hand.
  ctx.strokeStyle = '#5a6a7a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(22, -84); ctx.lineTo(44, -112 + wave); ctx.stroke();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(46, -116 + wave, 7, 0, Math.PI * 2); ctx.fill();
  // Left arm down, hand on the gunwale.
  ctx.strokeStyle = '#5a6a7a'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-22, -84); ctx.lineTo(-30, -52); ctx.stroke();
  // Head: weathered face, white beard, flat cap.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(0, -104, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2ede0';
  ctx.beginPath(); ctx.arc(2, -94, 9, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#3a4a5a';
  ctx.beginPath(); ctx.arc(0, -110, 13, Math.PI, 0); ctx.fill();
  ctx.fillRect(-13, -112, 26, 4);
  // Drips falling from his coat hem and waving sleeve.
  ctx.fillStyle = 'rgba(180,200,230,0.85)';
  for (const d of [[-30, -18], [28, -12], [46, -100 + wave]]) {
    ctx.beginPath(); ctx.ellipse(d[0], d[1], 2, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Aldous's rowboat: a small wooden skiff at the waterline, oar shipped.
function paintRowboat(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Hull, dark below the waterline, warm wood above.
  ctx.fillStyle = '#4a3423';
  ctx.beginPath();
  ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(74, 18); ctx.lineTo(-74, 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6a4a2a';
  ctx.fillRect(-88, -4, 176, 6);
  // Planks and the thwart seat.
  ctx.strokeStyle = 'rgba(20,12,8,0.5)'; ctx.lineWidth = 2;
  for (const px of [-40, 0, 40]) {
    ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, 17); ctx.stroke();
  }
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(-60, 2, 120, 5);
  // Oar shipped along the gunwale, blade out over the water.
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-80, -2); ctx.lineTo(60, -26); ctx.stroke();
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath(); ctx.ellipse(66, -28, 10, 5, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// The wreck on the outer rocks: a broken hull and a tilted mast. Its lamp
// blinks on a fixed frame cycle — deterministic, so a shot frame is stable.
function paintWreck(ctx, x, y, frame, lampOn) {
  ctx.save();
  ctx.translate(x, y);
  // Broken hull, half sunk on the rocks.
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.moveTo(-46, 0); ctx.lineTo(30, 0); ctx.lineTo(18, 14); ctx.lineTo(-34, 14);
  ctx.closePath(); ctx.fill();
  // Tilted mast with a torn spar.
  ctx.strokeStyle = '#14101c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-26, -44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-26, -44); ctx.lineTo(-8, -36); ctx.stroke();
  // The wreck light: blinking while the coast is dark, dark by daylight.
  if (lampOn) {
    const blink = (frame % 48) < 30;
    if (blink) {
      const g = ctx.createRadialGradient(-26, -48, 1, -26, -48, 22);
      g.addColorStop(0, 'rgba(255,120,60,0.95)');
      g.addColorStop(1, 'rgba(255,120,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(-26, -48, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff8a3a';
      ctx.beginPath(); ctx.arc(-26, -48, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#5a3a28';
      ctx.beginPath(); ctx.arc(-26, -48, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// The signal rocks: jagged teeth in the sea with foam breaking on them.
function paintSignalRocks(ctx, rng, x, y, w, h) {
  ctx.fillStyle = '#1c1826';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w * 0.08, y + h * 0.25);
  ctx.lineTo(x + w * 0.22, y + h * 0.55);
  ctx.lineTo(x + w * 0.34, y);
  ctx.lineTo(x + w * 0.48, y + h * 0.45);
  ctx.lineTo(x + w * 0.62, y + h * 0.15);
  ctx.lineTo(x + w * 0.78, y + h * 0.5);
  ctx.lineTo(x + w * 0.92, y + h * 0.2);
  ctx.lineTo(x + w, y + h);
  ctx.closePath(); ctx.fill();
  // Foam breaking on the rock feet.
  for (let i = 0; i < 26; i++) {
    const fx = x + rng() * w;
    const fy = y + h - rng() * 10;
    ctx.fillStyle = 'rgba(240,240,230,' + rngRange(rng, 0.25, 0.6) + ')';
    ctx.beginPath(); ctx.ellipse(fx, fy, rngRange(rng, 4, 12), rngRange(rng, 1.5, 3), 0, 0, Math.PI * 2); ctx.fill();
  }
}

// Mabel, the station cat: grey tabby, curled on the chart table.
function paintCat(ctx, x, y, scale, awake) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Tail curled round the body.
  ctx.strokeStyle = '#6f6a63'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, 26, Math.PI * 0.1, Math.PI * 1.4); ctx.stroke();
  // Body: a loaf with tabby stripes.
  ctx.fillStyle = '#8a847c';
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(40,36,30,0.6)'; ctx.lineWidth = 3;
  for (const sx of [-18, -6, 6, 18]) {
    ctx.beginPath(); ctx.moveTo(sx, -16); ctx.lineTo(sx - 3, 14); ctx.stroke();
  }
  // Head, ears, closed (or open) eyes.
  ctx.fillStyle = '#8a847c';
  ctx.beginPath(); ctx.arc(24, -16, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, -26); ctx.lineTo(16, -36); ctx.lineTo(23, -27); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(26, -28); ctx.lineTo(32, -37); ctx.lineTo(35, -26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.moveTo(16, -27); ctx.lineTo(17, -33); ctx.lineTo(21, -27); ctx.closePath(); ctx.fill();
  if (awake) {
    ctx.fillStyle = '#1c2a1c';
    ctx.beginPath(); ctx.arc(20, -17, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(28, -17, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#1c2a1c'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(17, -17); ctx.quadraticCurveTo(20, -14, 23, -17); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(25, -17); ctx.quadraticCurveTo(28, -14, 31, -17); ctx.stroke();
  }
  // Pink nose and whiskers.
  ctx.fillStyle = '#d98a8a';
  ctx.beginPath(); ctx.moveTo(33, -12); ctx.lineTo(37, -12); ctx.lineTo(35, -9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(240,230,210,0.8)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(34, -11); ctx.lineTo(46, -14); ctx.moveTo(34, -10); ctx.lineTo(46, -8); ctx.stroke();
  ctx.restore();
}

// The great lens: concentric glass rings in a brass frame, dark or lit.
function paintLens(ctx, x, y, r, lit, frame) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
    glow.addColorStop(0, 'rgba(255,220,140,0.85)');
    glow.addColorStop(0.5, 'rgba(255,190,90,0.28)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2); ctx.fill();
  }
  // Brass frame.
  ctx.fillStyle = '#7a5a28';
  ctx.beginPath(); ctx.arc(0, 0, r + 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c14';
  ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fill();
  // Glass: rings of the Fresnel lens.
  const glass = lit ? '#ffe9a8' : '#5d6d84';
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lit ? 'rgba(120,70,10,0.55)' : 'rgba(20,30,50,0.55)';
  ctx.lineWidth = 3;
  for (let rr = r * 0.25; rr < r; rr += r * 0.22) {
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
  }
  // Central bullseye.
  ctx.fillStyle = lit ? '#fff6cf' : '#8fa0b8';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
  // A diagonal glint when dark, a hot core when lit.
  if (!lit) {
    ctx.strokeStyle = 'rgba(220,230,245,0.5)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 0.5); ctx.lineTo(-r * 0.1, -r * 0.5); ctx.stroke();
  }
  ctx.restore();
}

// A lit lamp's beam sweeping the strait: a translucent cone from the lens.
function paintBeam(ctx, x, y, angle, length, width, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, 0, length, 0);
  g.addColorStop(0, 'rgba(255,225,150,' + alpha + ')');
  g.addColorStop(1, 'rgba(255,225,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(length, -width);
  ctx.lineTo(length, width);
  ctx.lineTo(0, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Hotspot marker: a warm pulsing ring with a dot, drawn over the hotspot.
function paintHotspotRing(ctx, x, y, r, frame, active) {
  const pulse = 0.55 + 0.35 * Math.sin(frame * 0.06);
  ctx.save();
  ctx.globalAlpha = active ? 0.95 : pulse * 0.8;
  ctx.strokeStyle = active ? '#ffe9a8' : '#ffd98a';
  ctx.lineWidth = active ? 3.5 : 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Film grain: many faint specks, seeded so the frame is stable.
function paintGrain(ctx, rng, w, h, count) {
  for (let i = 0; i < count; i++) {
    const v = rng();
    ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rng() * w, rng() * h, 1.4, 1.4);
  }
}

// Soft darkening at the frame edges, the painted-canvas vignette.
function paintVignette(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(8,6,12,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Inventory icons, painted on canvas: key, oil can, matches, torn page, sardines.
function paintIcon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  if (kind === 'key') {
    ctx.strokeStyle = '#d8a24a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-6, 0, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(20, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(14, 7); ctx.moveTo(19, 0); ctx.lineTo(19, 7); ctx.stroke();
  } else if (kind === 'oilcan') {
    ctx.fillStyle = '#5d6d84';
    ctx.beginPath(); ctx.roundRect(-12, -4, 22, 16, 3); ctx.fill();
    ctx.strokeStyle = '#3a4658'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(20, -8); ctx.stroke();
    ctx.fillStyle = '#d8a24a'; ctx.fillRect(-14, -8, 6, 8);
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(21, -9, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'matches') {
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-12, -8, 20, 14);
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(-10, -6, 16, 10);
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(18, -2); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(19, -2, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'page') {
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(10, -12); ctx.lineTo(10, 12); ctx.lineTo(-10, 12);
    ctx.lineTo(-6, 6); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 1.6;
    for (const ly of [-6, -1, 4]) {
      ctx.beginPath(); ctx.moveTo(-7, ly); ctx.lineTo(7, ly); ctx.stroke();
    }
    ctx.fillStyle = '#a42422'; ctx.beginPath(); ctx.arc(4, 8, 2, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'rope') {
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, 4); ctx.quadraticCurveTo(16, 10, 12, 14); ctx.stroke();
  } else if (kind === 'sardines') {
    ctx.fillStyle = '#b8b0a0';
    ctx.beginPath(); ctx.roundRect(-13, -8, 26, 16, 4); ctx.fill();
    ctx.strokeStyle = '#6a6258'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-13, -8, 26, 16, 4); ctx.stroke();
    ctx.fillStyle = '#3a5a7a';
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
