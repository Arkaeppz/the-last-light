// scenes.js — the three rooms of THE LAST LIGHT and their light-states.
// Each scene paints itself procedurally on the canvas and declares its
// hotspots (id, painted position, verb, look and use lines). The same room is
// repainted at dusk, at night and at dawn as the story advances, and the
// lamp's state (dark / oiled / lit) changes what every scene shows.

// Light-state palettes: the whole coast repainted three times a day.
const PALETTES = {
  dusk: {
    skyTop: '#2c2a55', skyMid: '#7a4a6e', skyLow: '#e0784a',
    seaTop: '#4a3a5e', seaBottom: '#1c2238',
    waveLight: '#e89a6a', waveDark: '#2c2a55',
    wall: '#6a5a4e', wallDark: '#4a3c34', floor: '#5a4636',
    fog: 'rgba(224,120,74,0.16)', lampGlow: 'rgba(255,200,110,0)',
    windowGlow: 'rgba(224,120,74,0.25)', interior: '#8a6a52'
  },
  night: {
    skyTop: '#060814', skyMid: '#141a38', skyLow: '#2c3454',
    seaTop: '#141a30', seaBottom: '#05070f',
    waveLight: '#8a9ac0', waveDark: '#0a0e20',
    wall: '#4a4038', wallDark: '#2e2620', floor: '#3a2e24',
    fog: 'rgba(40,60,110,0.20)', lampGlow: 'rgba(255,210,120,0.55)',
    windowGlow: 'rgba(90,120,190,0.22)', interior: '#5a4636'
  },
  dawn: {
    skyTop: '#7a8ab0', skyMid: '#d8a878', skyLow: '#f2d8a0',
    seaTop: '#8a9ab0', seaBottom: '#3a4a60',
    waveLight: '#f2d8a0', waveDark: '#5a6a84',
    wall: '#7a6a58', wallDark: '#56483c', floor: '#6a5844',
    fog: 'rgba(242,216,160,0.18)', lampGlow: 'rgba(255,220,150,0.25)',
    windowGlow: 'rgba(242,216,160,0.3)', interior: '#9a7a58'
  }
};

// Shared sky: a three-stop gradient, a low sun or moon glow, painted clouds.
function paintSky(ctx, rng, pal, w, h, sunX, sunY, sunColor) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Low sun / moon glow on the horizon.
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, sunColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  // Painted cloud banks, long soft dabs. Dawn clouds stay paler and calmer
  // so the morning sky reads clean at small size instead of streaked.
  const cloudAlpha = pal === PALETTES.dawn ? [0.07, 0.14] : [0.10, 0.22];
  for (let i = 0; i < 26; i++) {
    const cy = rng() * h * 0.55;
    const cx = rng() * w;
    dab(ctx, rng, cx, cy, rngRange(rng, 60, 150), rngRange(rng, 8, 20),
      rngPick(rng, [pal.skyMid, pal.skyLow, pal.skyTop]), rngRange(rng, cloudAlpha[0], cloudAlpha[1]));
  }
  // A few early stars at night.
  if (pal === PALETTES.night) {
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + rngRange(rng, 0.3, 0.9) + ')';
      ctx.fillRect(rng() * w, rng() * h * 0.4, 1.6, 1.6);
    }
  }
}

// The lamp room, seen from inside: the great lens in its brass frame, the
// logbook lectern, the oil shelf, the wireless set, the window onto the
// strait. S is the live game state; frame drives the beam and the glow.
function paintLampRoom(ctx, S, frame) {
  const pal = PALETTES[S.light];
  const rng = makeRng(1107 + (S.light === 'night' ? 31 : S.light === 'dawn' ? 57 : 0));
  const W = 1280, H = 720;
  // The strait through the great window, behind the room.
  paintSky(ctx, rng, pal, W, 470, 980, 180, S.light === 'night'
    ? 'rgba(200,215,255,0.5)' : 'rgba(255,170,90,0.75)');
  paintSea(ctx, rng, 0, 380, W, 90, pal);
  // The Meridian: off the point at dusk; once she has answered the signal
  // she swings wide to the left of the window, turning away from the rocks.
  if (S.flags.signalled) paintShip(ctx, 400, 392, 1.2, true);
  else paintShip(ctx, 820, 392, 1, true);
  // Rocks at the point, the danger the Meridian must miss.
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.moveTo(0, 470); ctx.lineTo(90, 400); ctx.lineTo(180, 440); ctx.lineTo(260, 470);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(860, 470); ctx.lineTo(920, 408); ctx.lineTo(966, 446); ctx.lineTo(966, 470);
  ctx.closePath(); ctx.fill();
  // Fog drifting over the water.
  ctx.fillStyle = pal.fog;
  ctx.fillRect(0, 360, W, 60);
  // The room itself: stone walls around the window, plank floor.
  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, 300, 470);
  ctx.fillRect(980, 0, 300, 470);
  ctx.fillRect(0, 0, W, 46);
  brushField(ctx, rng, 0, 0, 300, 470, [pal.wallDark, pal.interior, '#8a7a6a'], 260, 6, 22, 0.08, 0.2);
  brushField(ctx, rng, 980, 0, 300, 470, [pal.wallDark, pal.interior, '#8a7a6a'], 260, 6, 22, 0.08, 0.2);
  // Window mullions.
  ctx.fillStyle = '#241c14';
  ctx.fillRect(300, 0, 14, 470); ctx.fillRect(966, 0, 14, 470);
  ctx.fillRect(300, 46, 680, 10); ctx.fillRect(300, 220, 680, 10);
  // Floor planks.
  ctx.fillStyle = pal.floor;
  ctx.fillRect(0, 470, W, 190);
  ctx.strokeStyle = 'rgba(20,14,10,0.5)'; ctx.lineWidth = 2;
  for (let fy = 500; fy < 660; fy += 26) {
    ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
  }
  brushField(ctx, rng, 0, 470, W, 190, [pal.wallDark, '#7a5a3a'], 200, 8, 26, 0.08, 0.18);
  // The great lens, centre-frame, in its brass frame on a pedestal.
  ctx.fillStyle = '#3a2c14';
  ctx.fillRect(560, 470, 160, 60);
  ctx.fillStyle = '#5a4423';
  ctx.fillRect(548, 452, 184, 20);
  paintLens(ctx, 640, 300, 148, S.flags.lit, frame);
  // The beam, only once the lamp is lit: sweeping the strait.
  if (S.flags.lit) {
    const ang = -0.42 + 0.30 * Math.sin(frame * 0.012);
    paintBeam(ctx, 640, 300, ang, 560, 46, 0.55);
    paintBeam(ctx, 640, 300, ang + Math.PI, 260, 30, 0.22);
  }
  // Logbook lectern, left: the book open, its cover reading THE LAST LIGHT.
  ctx.fillStyle = '#4a3423';
  ctx.beginPath(); ctx.moveTo(150, 470); ctx.lineTo(170, 540); ctx.lineTo(250, 540); ctx.lineTo(270, 470); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2014'; ctx.fillRect(140, 536, 140, 12);
  ctx.save();
  ctx.translate(210, 452); ctx.rotate(-0.06);
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(-58, -26, 116, 52);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(-54, -22, 52, 44);
  ctx.fillStyle = '#d8c8a8';
  ctx.fillRect(4, -22, 50, 44);
  ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 1.4;
  for (const ly of [-12, -2, 8]) {
    ctx.beginPath(); ctx.moveTo(-48, ly); ctx.lineTo(-8, ly); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, ly); ctx.lineTo(48, ly); ctx.stroke();
  }
  // (The logbook's in-fiction title is painted by main.js after the hotspot
  // rings, so the ring's dashes never strike through it — see paint().)
  ctx.restore();
  // Oil shelf, right: cans, a rag, the brass oil can.
  ctx.fillStyle = '#4a3423'; ctx.fillRect(1020, 380, 180, 12);
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(1030, 392, 8, 78); ctx.fillRect(1180, 392, 8, 78);
  paintIcon(ctx, 'oilcan', 1075, 362, 1.5);
  ctx.fillStyle = '#5d6d84';
  ctx.fillRect(1115, 348, 26, 34); ctx.fillRect(1150, 352, 22, 30);
  ctx.fillStyle = '#c9a86a'; ctx.fillRect(1120, 340, 16, 8);
  // Lens crank wheel, right of the lens.
  ctx.save();
  ctx.translate(880, 430);
  ctx.strokeStyle = '#7a5a28'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
  for (let a = 0; a < 6; a++) {
    const an = (a / 6) * Math.PI * 2 + (S.flags.oiled ? frame * 0.002 : 0);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(an) * 34, Math.sin(an) * 34); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#4a3423'; ctx.fillRect(872, 464, 16, 66);
  // The wireless set, far right — kept clear of the frame edge so its
  // dials and hotspot ring are fully visible, never clipped.
  ctx.fillStyle = '#2e2620'; ctx.fillRect(1050, 500, 130, 70);
  ctx.fillStyle = '#4a3a28'; ctx.fillRect(1050, 500, 130, 10);
  ctx.fillStyle = '#d8c8a0';
  ctx.beginPath(); ctx.arc(1080, 530, 12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1120, 530, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a2a1a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(1080, 530); ctx.lineTo(1086, 522); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1120, 530); ctx.lineTo(1114, 522); ctx.stroke();
  if (S.light === 'night') {
    ctx.fillStyle = 'rgba(255,180,90,0.8)';
    ctx.beginPath(); ctx.arc(1162, 528, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2e2620'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1170, 500); ctx.quadraticCurveTo(1190, 440, 1175, 400); ctx.stroke();
  // A coiled rope by the door, and the door itself to the cottage path.
  // The door sits clear of the frame edge so its hotspot ring reads whole.
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(170, 645, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(170, 645, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#2e2014'; ctx.fillRect(60, 500, 74, 160);
  ctx.fillStyle = '#4a3423'; ctx.fillRect(66, 508, 62, 146);
  ctx.fillStyle = '#d8a24a'; ctx.beginPath(); ctx.arc(118, 585, 4, 0, Math.PI * 2); ctx.fill();
  // A small chart pinned to the wall, and a spare oilskin coat on a hook.
  ctx.fillStyle = '#e8dcc0'; ctx.fillRect(330, 90, 60, 44);
  ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(336, 120); ctx.lineTo(384, 100); ctx.moveTo(340, 96); ctx.lineTo(378, 128); ctx.stroke();
  // A spare oilskin coat on a wall hook, with sleeves hanging.
  ctx.fillStyle = '#2e2014';
  ctx.beginPath(); ctx.arc(1020, 108, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a1f1d';
  ctx.beginPath();
  ctx.moveTo(1000, 118); ctx.quadraticCurveTo(1020, 108, 1040, 118);
  ctx.lineTo(1048, 168); ctx.lineTo(1032, 172); ctx.lineTo(1028, 140);
  ctx.lineTo(1012, 140); ctx.lineTo(1008, 172); ctx.lineTo(992, 168);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6a1414';
  ctx.fillRect(1014, 140, 12, 34);
}

// The keeper's cottage: stove and kettle, the chart table where Mabel sleeps,
// the locked sea chest, a window onto the night sea, shelves of jars.
function paintCottage(ctx, S, frame) {
  const pal = PALETTES[S.light];
  const rng = makeRng(2403 + (S.light === 'night' ? 31 : S.light === 'dawn' ? 57 : 0));
  const W = 1280, H = 720;
  // Walls and floor.
  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, W, 470);
  brushField(ctx, rng, 0, 0, W, 470, [pal.wallDark, pal.interior, '#8a7a6a'], 420, 6, 24, 0.08, 0.2);
  ctx.fillStyle = pal.floor;
  ctx.fillRect(0, 470, W, 190);
  ctx.strokeStyle = 'rgba(20,14,10,0.5)'; ctx.lineWidth = 2;
  for (let fy = 500; fy < 660; fy += 26) {
    ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
  }
  // A big framed chart of the strait on the upper wall, and the brass clock
  // stopped at nine — the hour the Meridian rounds the point. The wall
  // above the table was bare; now it carries the story.
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(420, 84, 280, 160);
  ctx.fillStyle = '#e8dcc0'; ctx.fillRect(430, 94, 260, 140);
  ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(440, 200); ctx.lineTo(680, 130); ctx.moveTo(450, 120); ctx.lineTo(670, 220); ctx.stroke();
  ctx.strokeStyle = '#2e5a7a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(440, 210); ctx.lineTo(560, 190); ctx.lineTo(680, 205); ctx.stroke();
  ctx.strokeStyle = '#a42422'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(560, 160, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(560, 148); ctx.lineTo(560, 172); ctx.moveTo(548, 160); ctx.lineTo(572, 160); ctx.stroke();
  ctx.fillStyle = '#2e5a7a'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('THE STRAIT', 560, 112);
  ctx.fillStyle = '#7a3a2a'; ctx.font = '11px Georgia, serif';
  ctx.fillText('rocks marked red', 560, 226);
  // The brass clock, hands at nine.
  ctx.fillStyle = '#7a5a28';
  ctx.beginPath(); ctx.arc(810, 150, 36, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2e8d0';
  ctx.beginPath(); ctx.arc(810, 150, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e1c10'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(810, 150); ctx.lineTo(810, 128); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(810, 150); ctx.lineTo(788, 150); ctx.stroke();
  ctx.fillStyle = '#2e1c10';
  ctx.beginPath(); ctx.arc(810, 150, 3, 0, Math.PI * 2); ctx.fill();
  // The window onto the sea, night coming on.
  ctx.save();
  ctx.translate(60, 96);
  paintSky(ctx, rng, pal, 240, 210, 90, 60, S.light === 'night'
    ? 'rgba(200,215,255,0.45)' : 'rgba(255,170,90,0.6)');
  ctx.restore();
  paintSea(ctx, rng, 60, 250, 240, 50, pal);
  paintShip(ctx, 200, 262, 0.7, true);
  ctx.fillStyle = '#241c14';
  ctx.fillRect(52, 86, 8, 220); ctx.fillRect(300, 86, 8, 220);
  ctx.fillRect(52, 86, 256, 10); ctx.fillRect(52, 296, 256, 10);
  ctx.fillRect(176, 86, 8, 220); ctx.fillRect(52, 190, 256, 8);
  // Stove, left, with its warm glow and the kettle steaming.
  const stoveGlow = ctx.createRadialGradient(130, 430, 10, 130, 430, 170);
  stoveGlow.addColorStop(0, 'rgba(255,150,60,0.5)');
  stoveGlow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = stoveGlow;
  ctx.fillRect(0, 260, 320, 340);
  ctx.fillStyle = '#1c1a18'; ctx.fillRect(70, 380, 130, 130);
  ctx.fillStyle = '#33302c'; ctx.fillRect(62, 368, 146, 16);
  ctx.fillStyle = '#ff9a3a';
  ctx.beginPath(); ctx.arc(135, 440, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e07820';
  ctx.beginPath(); ctx.arc(135, 440, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(135, 440, 8, 0, Math.PI * 2); ctx.fill();
  // Kettle on the stove top.
  ctx.fillStyle = '#3a3a3a';
  ctx.beginPath(); ctx.ellipse(135, 360, 26, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(128, 340, 14, 10);
  ctx.strokeStyle = 'rgba(240,240,240,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(135, 336);
  ctx.quadraticCurveTo(128 + Math.sin(frame * 0.05) * 6, 312, 138, 292); ctx.stroke();
  // Matches on the stove shelf, and a tin mug.
  ctx.fillStyle = '#4a3423'; ctx.fillRect(230, 330, 90, 10);
  paintIcon(ctx, 'matches', 258, 318, 1.1);
  ctx.fillStyle = '#7a5a28'; ctx.fillRect(292, 306, 16, 22);
  // The chart table, centre: charts, a compass, a brass lamp, Mabel asleep.
  ctx.fillStyle = '#4a3423'; ctx.fillRect(430, 470, 420, 18);
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(450, 488, 14, 90); ctx.fillRect(816, 488, 14, 90);
  ctx.fillStyle = '#e8dcc0'; ctx.fillRect(460, 420, 150, 48);
  ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(470, 452); ctx.lineTo(600, 428); ctx.moveTo(480, 424); ctx.lineTo(590, 464); ctx.stroke();
  ctx.fillStyle = '#e8dcc0'; ctx.fillRect(640, 424, 130, 44);
  ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(705, 446, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(705, 446); ctx.lineTo(715, 436); ctx.stroke();
  // The sardine tin on the table (the cat's supper, before it is taken).
  if (!S.flags.hasSardines && !S.flags.fedCat) paintIcon(ctx, 'sardines', 800, 448, 1.2);
  // Mabel, curled on the chart table.
  paintCat(ctx, 560, 440, 1, S.flags.fedCat);
  // The brass lamp on the table, lit at night.
  ctx.fillStyle = '#7a5a28'; ctx.fillRect(790, 400, 6, 50);
  ctx.fillStyle = '#d8a24a';
  ctx.beginPath(); ctx.moveTo(772, 400); ctx.lineTo(814, 400); ctx.lineTo(806, 378); ctx.lineTo(780, 378); ctx.closePath(); ctx.fill();
  if (S.light !== 'dawn') {
    const lg = ctx.createRadialGradient(793, 392, 4, 793, 392, 90);
    lg.addColorStop(0, 'rgba(255,210,130,0.55)');
    lg.addColorStop(1, 'rgba(255,210,130,0)');
    ctx.fillStyle = lg; ctx.fillRect(700, 300, 190, 190);
  }
  // The sea chest, right of the table: locked with brass bands until the
  // key turns. (Shifted left of the back door to the cliff path.)
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.moveTo(900, 470); ctx.lineTo(900, 560); ctx.lineTo(1120, 560); ctx.lineTo(1120, 470);
  ctx.quadraticCurveTo(1010, 420, 900, 470); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d8a24a';
  ctx.fillRect(940, 470, 12, 90); ctx.fillRect(1068, 470, 12, 90);
  ctx.fillStyle = '#3a2418'; ctx.fillRect(990, 500, 40, 26);
  if (S.flags.chestOpen) {
    // Lid swung open, the oil can and the torn page inside.
    ctx.fillStyle = '#6a4526';
    ctx.beginPath(); ctx.moveTo(900, 470); ctx.lineTo(840, 400); ctx.lineTo(860, 392); ctx.lineTo(924, 462); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#241812'; ctx.fillRect(920, 470, 180, 30);
    paintIcon(ctx, 'oilcan', 970, 488, 1.3);
    paintIcon(ctx, 'page', 1040, 488, 1.3);
  } else {
    ctx.fillStyle = '#d8a24a';
    ctx.beginPath(); ctx.arc(1010, 513, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241812';
    ctx.fillRect(1007, 511, 6, 10);
  }
  // Shelves of jars and a hanging oilskin on the right wall.
  ctx.fillStyle = '#4a3423'; ctx.fillRect(940, 180, 220, 10);
  ctx.fillStyle = '#7a6a4a'; ctx.fillRect(960, 150, 22, 30); ctx.fillRect(1000, 146, 22, 34);
  ctx.fillStyle = '#8a7a5a'; ctx.fillRect(1040, 152, 20, 28); ctx.fillRect(1080, 148, 24, 32);
  // A spare oilskin coat on a wall hook, sleeves hanging, by the shelves.
  ctx.fillStyle = '#2e2014';
  ctx.beginPath(); ctx.arc(1212, 200, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a1f1d';
  ctx.beginPath();
  ctx.moveTo(1194, 210); ctx.quadraticCurveTo(1212, 200, 1230, 210);
  ctx.lineTo(1238, 262); ctx.lineTo(1222, 266); ctx.lineTo(1218, 232);
  ctx.lineTo(1206, 232); ctx.lineTo(1202, 266); ctx.lineTo(1186, 262);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6a1414';
  ctx.fillRect(1206, 232, 12, 36);
  // A braided rug under the table.
  ctx.fillStyle = '#7a3a2a';
  ctx.beginPath(); ctx.ellipse(640, 610, 220, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a44a34';
  ctx.beginPath(); ctx.ellipse(640, 610, 170, 22, 0, 0, Math.PI * 2); ctx.fill();
  // The door back to the lamp room, far left.
  ctx.fillStyle = '#2e2014'; ctx.fillRect(8, 330, 74, 240);
  ctx.fillStyle = '#4a3423'; ctx.fillRect(14, 338, 62, 226);
  ctx.fillStyle = '#d8a24a'; ctx.beginPath(); ctx.arc(66, 450, 4, 0, Math.PI * 2); ctx.fill();
  // A pair of muddy boots by the door, left where Aldous kicked them off.
  ctx.fillStyle = '#1c1712';
  ctx.fillRect(100, 628, 16, 22); ctx.fillRect(120, 628, 16, 22);
  ctx.fillRect(98, 646, 20, 8); ctx.fillRect(118, 646, 20, 8);
  // The back door, right wall: out to the cliff path and the boathouse.
  // It sits clear of the frame edge so its hotspot ring reads whole.
  ctx.fillStyle = '#2e2014'; ctx.fillRect(1150, 380, 74, 240);
  ctx.fillStyle = '#4a3423'; ctx.fillRect(1156, 388, 62, 226);
  ctx.strokeStyle = 'rgba(20,14,10,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(1156, 460); ctx.lineTo(1218, 460); ctx.moveTo(1156, 540); ctx.lineTo(1218, 540); ctx.stroke();
  ctx.fillStyle = '#d8a24a'; ctx.beginPath(); ctx.arc(1166, 500, 4, 0, Math.PI * 2); ctx.fill();
  // A small nailed sign above the back door: the way out to the sea.
  ctx.fillStyle = '#c9a86a'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('CLIFF PATH', 1187, 372);
}

// The cliff path and boathouse, painted in full: dusk before the signal,
// dawn after it. The signal rocks and the wreck light offshore, the rope
// coil and the flare box on the path, the boathouse with its door — and at
// dawn, Aldous in the rowboat waving, the lamp still burning pale, and the
// end card nailed to the boathouse wall.
function paintCliff(ctx, S, frame) {
  const pal = PALETTES[S.light];
  const rng = makeRng(3701 + (S.light === 'night' ? 31 : S.light === 'dawn' ? 57 : 0));
  const W = 1280, H = 720;
  const dawn = S.light === 'dawn';
  const met = S.flags.metAldous;
  // Sky and sea.
  paintSky(ctx, rng, pal, W, 380, 900, 120, dawn
    ? 'rgba(255,210,140,0.8)' : 'rgba(200,215,255,0.4)');
  paintSea(ctx, rng, 0, 300, W, 120, pal);
  // The Meridian on the horizon, turning away at dawn.
  paintShip(ctx, 950, 318, dawn ? 1.15 : 1, true);
  // The wreck on the outer rocks, its lamp blinking while the coast is dark.
  paintWreck(ctx, 790, 340, frame, !dawn);
  // The signal rocks, foam breaking on them.
  paintSignalRocks(ctx, rng, 350, 352, 130, 58);
  // The lighthouse tower in the distance, its lamp still burning pale.
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath(); ctx.moveTo(150, 300); ctx.lineTo(168, 120); ctx.lineTo(196, 120); ctx.lineTo(214, 300); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a42422'; ctx.fillRect(158, 180, 48, 22); ctx.fillRect(154, 250, 56, 22);
  ctx.fillStyle = '#2e2620'; ctx.fillRect(162, 96, 40, 26);
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(168, 102, 28, 14);
  if (S.flags.lit) paintBeam(ctx, 182, 109, -0.15, 520, 34, dawn ? 0.4 : 0.3);
  // Aldous in the rowboat at the waterline — or, before the signal, the
  // boat pulled up empty where he left it at dusk.
  paintRowboat(ctx, 630, 408, 1);
  if (met) paintAldous(ctx, 630, 410, 1, frame);
  // The cliff and the path down to the boathouse.
  ctx.fillStyle = '#3a3230';
  ctx.beginPath();
  ctx.moveTo(0, 420); ctx.lineTo(520, 380); ctx.lineTo(760, 460); ctx.lineTo(1280, 420);
  ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  brushField(ctx, rng, 0, 420, W, 300, ['#4a4038', '#5a4a3a', '#2e2824'], 300, 8, 26, 0.10, 0.22);
  // Grass tufts and stones along the cliff top.
  ctx.strokeStyle = '#6a7a4a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const gx = rng() * W;
    const gy = 420 + rng() * 130;
    const gl = rngRange(rng, 6, 14);
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - gl); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - gl); ctx.stroke();
  }
  ctx.fillStyle = '#5a5248';
  for (let i = 0; i < 18; i++) {
    ctx.beginPath(); ctx.ellipse(rng() * W, 430 + rng() * 260, rngRange(rng, 5, 14), rngRange(rng, 3, 7), 0, 0, Math.PI * 2); ctx.fill();
  }
  // Gorse bushes, dark and wind-bent, at the cliff edges.
  for (const [bx, by, br] of [[180, 480, 46], [1120, 660, 54], [80, 660, 40]]) {
    ctx.fillStyle = '#3a4a2a';
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a5a34';
    ctx.beginPath(); ctx.arc(bx - br * 0.4, by - br * 0.3, br * 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a86a';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath(); ctx.arc(bx - br + rng() * br * 2, by - br * 0.7 + rng() * br, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The worn path: down the cliff, past the flare box, to the boathouse.
  ctx.fillStyle = '#8a7a62';
  ctx.beginPath();
  ctx.moveTo(560, 470); ctx.lineTo(700, 480); ctx.lineTo(980, 630); ctx.lineTo(820, 660);
  ctx.lineTo(620, 560); ctx.closePath(); ctx.fill();
  brushField(ctx, rng, 560, 470, 420, 190, ['#7a6a52', '#9a8a6a'], 60, 6, 16, 0.10, 0.2);
  // The signpost at the top of the path: the way back up to the lamp room.
  ctx.fillStyle = '#4a3423'; ctx.fillRect(116, 470, 10, 110);
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(84, 478, 74, 24);
  ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('LAMP ROOM', 121, 494);
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(84, 506, 74, 24);
  ctx.fillText('BOATHOUSE', 121, 522);
  // The rope coil on the grass, until Wren takes it.
  if (!S.flags.ropeTaken) {
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(330, 600, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(330, 600, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(354, 606); ctx.quadraticCurveTo(372, 616, 366, 630); ctx.stroke();
  }
  // The flare box on the path: red box, white flares, Aldous's last resort.
  // It sits high on the path, clear of the dialogue box at the frame bottom.
  ctx.fillStyle = '#8a2a1a'; ctx.fillRect(668, 484, 64, 40);
  ctx.fillStyle = '#a42422'; ctx.fillRect(668, 484, 64, 10);
  ctx.fillStyle = '#e8e0d0';
  ctx.fillRect(680, 466, 8, 22); ctx.fillRect(696, 464, 8, 24); ctx.fillRect(712, 466, 8, 22);
  ctx.fillStyle = '#a42422';
  ctx.fillRect(680, 466, 8, 5); ctx.fillRect(696, 464, 8, 5); ctx.fillRect(712, 466, 8, 5);
  ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('FLARES', 700, 538);
  // A rocky knoll behind the boathouse, so the house sits against rock
  // at the waterline instead of floating over the sea.
  ctx.fillStyle = '#2e2824';
  ctx.beginPath();
  ctx.moveTo(850, 470); ctx.lineTo(930, 380); ctx.lineTo(1030, 350);
  ctx.lineTo(1130, 382); ctx.lineTo(1210, 470); ctx.closePath(); ctx.fill();
  brushField(ctx, rng, 850, 350, 360, 120, ['#4a4038', '#5a4a3a'], 90, 6, 18, 0.10, 0.22);
  // The boathouse, bigger now, with its door — and at dawn the end card
  // nailed to the wall above it, big enough to read at small size.
  ctx.fillStyle = '#4a3423';
  ctx.beginPath(); ctx.moveTo(880, 580); ctx.lineTo(880, 400); ctx.lineTo(1030, 356); ctx.lineTo(1180, 400); ctx.lineTo(1180, 580); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.moveTo(880, 400); ctx.lineTo(1030, 356); ctx.lineTo(1180, 400); ctx.lineTo(1180, 420); ctx.lineTo(880, 420); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2014'; ctx.fillRect(986, 470, 88, 110);
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(992, 478, 76, 102);
  ctx.strokeStyle = 'rgba(20,14,10,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(992, 520); ctx.lineTo(1068, 520); ctx.stroke();
  ctx.fillStyle = '#d8a24a'; ctx.beginPath(); ctx.arc(1058, 528, 4, 0, Math.PI * 2); ctx.fill();
  if (met) {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(896, 398, 268, 64);
    ctx.strokeStyle = '#7a5a28'; ctx.lineWidth = 2.5;
    ctx.strokeRect(896, 398, 268, 64);
    ctx.fillStyle = '#2e1c10';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE LAST LIGHT', 1030, 426);
    ctx.font = '19px Georgia, serif';
    ctx.fillText('— the light kept —', 1030, 452);
  }
}

// Hotspot tables: id, painted centre, radius, verb, and the look/use lines.
// Positions are in the 1280x720 frame and match the painted props above.
function hotspotsFor(sceneId, S) {
  if (sceneId === 'lamp') {
    return [
      { id: 'logbook', x: 210, y: 452, r: 52, verb: 'Read', label: 'the logbook',
        look: 'The logbook, open at the last entry. The next page is torn out — the tear is fresh.',
        use: 'logbook' },
      { id: 'oilcan', x: 1075, y: 360, r: 44, verb: 'Take', label: 'the oil can',
        look: 'A brass oil can, half full. Aldous keeps the lens oiled like a watch.',
        use: 'oilcan' },
      { id: 'crank', x: 880, y: 430, r: 48, verb: 'Crank', label: 'the lens crank',
        look: 'The crank that turns the lens. It grinds — dry as a bone. It needs oil first.',
        use: 'crank' },
      { id: 'wireless', x: 1115, y: 535, r: 48, verb: 'Talk', label: 'the wireless set',
        look: 'The wireless set, valves warm. Someone has been talking on it recently.',
        use: 'wireless' },
      { id: 'window', x: 640, y: 240, r: 60, verb: 'Look', label: 'the window',
        look: 'The strait, grey and rolling. The Meridian rounds the point at nine.',
        use: 'window' },
      { id: 'door', x: 97, y: 580, r: 44, verb: 'Go', label: 'the cottage door',
        look: 'The door down to the cottage. Warmth and a kettle, if Aldous left either.',
        use: 'door' }
    ];
  }
  if (sceneId === 'cottage') {
    return [
      { id: 'stove', x: 135, y: 430, r: 56, verb: 'Take', label: 'the stove',
        look: 'The stove, banked low. Matches on the shelf beside it, and the kettle steaming.',
        use: 'stove' },
      { id: 'cat', x: 560, y: 440, r: 52, verb: 'Pet', label: 'Mabel the cat',
        look: 'Mabel, the station cat, curled on the charts. She runs this station, not Aldous.',
        use: 'cat' },
      { id: 'chest', x: 1010, y: 500, r: 60, verb: 'Open', label: 'the sea chest',
        look: 'Aldous’s sea chest, locked. The lock is brass, old, and oiled — it turns easy.',
        use: 'chest' },
      { id: 'chart', x: 690, y: 445, r: 48, verb: 'Read', label: 'the chart table',
        look: 'Charts of the strait, inked in Aldous’s hand. The rocks are marked in red.',
        use: 'chart' },
      { id: 'door', x: 64, y: 530, r: 40, verb: 'Go', label: 'the lamp room door',
        look: 'The door back up to the lamp room. The light is still dark up there.',
        use: 'door' },
      { id: 'cliffdoor', x: 1187, y: 500, r: 40, verb: 'Go', label: 'the cliff path',
        look: 'The back door, out to the cliff path and the boathouse. The sea is loud out there.',
        use: 'cliffdoor' }
    ];
  }
  // Cliff: the rope coil, the flare box, the boathouse door, the rowboat
  // (Aldous himself, once he rows in), and the signpost path back up.
  return [
    { id: 'rope', x: 330, y: 600, r: 44, verb: 'Take', label: 'the rope coil',
      look: 'A coil of good rope, dry and ready. Someone will need hauling in.',
      use: 'rope' },
    { id: 'flares', x: 700, y: 504, r: 44, verb: 'Take', label: 'the flare box',
      look: 'Three red flares, dry in their box. Aldous’s last resort, if the lamp fails.',
      use: 'flares' },
    { id: 'boathouse', x: 1030, y: 515, r: 52, verb: 'Open', label: 'the boathouse door',
      look: 'The boathouse door. The light is kept, and the sea gives back what it took.',
      use: 'boathouse' },
    { id: 'boat', x: 630, y: 410, r: 54,
      verb: S.flags.metAldous ? 'Call' : 'Look',
      label: S.flags.metAldous ? 'Aldous' : 'the rowboat',
      look: S.flags.metAldous
        ? 'Aldous, rowing in through the dawn, dripping wet and waving. Forty years, and he never missed a lighting — until tonight.'
        : 'The rowboat, pulled up above the tide line. Aldous took her out at dusk — and never came back.',
      use: 'boat' },
    { id: 'pathup', x: 121, y: 505, r: 44, verb: 'Go', label: 'the lamp room path',
      look: 'The signpost path back up to the lamp room. The lamp is still burning up there.',
      use: 'pathup' }
  ];
}
