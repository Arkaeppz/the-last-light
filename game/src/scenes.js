// scenes.js — the three rooms of the station, each repainted by the hour:
// dusk, night, dawn. A scene paints the room and declares its hotspots with
// the same geometry, so what glows is always what can be used.

import { makeRng, vgrad, poly, ellipse, line, blob, strokes, paintSea, paintShip, paintLens, paintTower, paintCat } from './paint.js';

export const PALETTES = {
  dusk:  { sky: [[0, '#e9a869'], [0.55, '#8a5f74'], [1, '#3d4663']], seaDeep: '#2b4157', seaMid: '#51748f', foam: '#cfe0ea', tint: 'rgba(64,38,44,0.10)', star: 0 },
  night: { sky: [[0, '#0a1220'], [0.6, '#16233c'], [1, '#1d2c47']], seaDeep: '#101e2e', seaMid: '#1d3449', foam: '#9fb8cc', tint: 'rgba(8,12,30,0.22)', star: 1 },
  dawn:  { sky: [[0, '#f4cf8d'], [0.5, '#dd9068'], [1, '#7e8cab']], seaDeep: '#2f4f6a', seaMid: '#5d84a0', foam: '#e8f0f2', tint: 'rgba(70,50,30,0.05)', star: 0 },
};

function stars(ctx, rng, w, h) {
  ctx.fillStyle = '#dfe9f5';
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = 0.25 + rng() * 0.6;
    ctx.fillRect(rng() * w, rng() * h * 0.5, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
}

function windowView(ctx, S, x, y, w, h) {
  const P = PALETTES[S.phase];
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  vgrad(ctx, x, y, w, h * 0.62, P.sky);
  if (P.star) stars(ctx, makeRng(7), w, h);
  paintSea(ctx, makeRng(31), x, y + h * 0.55, w, h * 0.45, P.seaDeep, P.seaMid, P.foam);
  if (S.phase !== 'dawn' || S.flags.signaled) {
    paintShip(ctx, x + w * (S.flags.signaled ? 0.78 : 0.62), y + h * 0.56, 0.62, S.flags.signaled);
  }
  ctx.restore();
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 8;
  ctx.strokeRect(x, y, w, h);
  line(ctx, x + w / 2, y, x + w / 2, y + h, 5, '#2c2118');
  line(ctx, x, y + h * 0.45, x + w, y + h * 0.45, 5, '#2c2118');
}

// ---------------------------------------------------------------- lamp room
function paintLamp(ctx, S, t) {
  const rng = makeRng(101);
  const P = PALETTES[S.phase];
  vgrad(ctx, 0, 0, 1280, 656, [[0, '#4b3a2e'], [0.7, '#3a2c22'], [1, '#2c2019']]);
  strokes(ctx, rng, 0, 40, 1280, 380, '#5a4634', 0.25, 90, 60);
  // floor boards
  vgrad(ctx, 0, 470, 1280, 186, [[0, '#54402a'], [1, '#33261a']]);
  for (let i = 0; i < 9; i++) line(ctx, 0, 492 + i * 19, 1280, 492 + i * 19, 2, 'rgba(0,0,0,0.25)');
  strokes(ctx, rng, 0, 480, 1280, 160, '#6b5236', 0.3, 70, 40);
  // arched window, left, onto the strait
  windowView(ctx, S, 120, 96, 300, 330);
  poly(ctx, [[104, 96], [436, 96], [436, 80], [104, 80]], '#2c2118');
  // the beam, once lit, sweeping out of the window side
  if (S.flags.lit) {
    const a = Math.sin(t / 2600) * 0.5 - 0.4;
    ctx.save();
    ctx.translate(640, 268);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(0, 0, 620, 0);
    g.addColorStop(0, 'rgba(255,222,130,0.34)');
    g.addColorStop(1, 'rgba(255,222,130,0)');
    ctx.fillStyle = g;
    poly(ctx, [[0, -16], [620, -86], [620, 86], [0, 16]], 'rgba(255,222,130,0.001)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(620, -86); ctx.lineTo(620, 86); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // pedestal and the great lens
  poly(ctx, [[520, 656], [760, 656], [716, 430], [564, 430]], '#3d4450');
  poly(ctx, [[564, 430], [716, 430], [700, 392], [580, 392]], '#59626f');
  paintLens(ctx, 640, 268, 118, S.flags.lit, Math.sin(t / 300));
  ctx.fillStyle = '#2c3038';
  ctx.fillRect(560, 148, 160, 12);
  line(ctx, 580, 160, 566, 392, 5, '#2c3038');
  line(ctx, 700, 160, 714, 392, 5, '#2c3038');
  // crank wheel on the pedestal, right side
  ctx.save();
  ctx.translate(806, 452);
  ctx.strokeStyle = '#8a6f3c'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + (S.flags.oiled ? 0.7 : 0); line(ctx, 0, 0, Math.cos(a) * 24, Math.sin(a) * 24, 5, '#8a6f3c'); }
  ellipse(ctx, 0, 0, 6, 6, '#5e4a26');
  ctx.restore();
  // shutter lever, left of the pedestal
  line(ctx, 486, 470, 458, 408, 8, '#6e5636');
  ellipse(ctx, 456, 402, 10, 10, '#a83a2e');
  // desk with the logbook, right
  poly(ctx, [[872, 470], [1140, 470], [1116, 420], [896, 420]], '#4a3826');
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(896, 470, 18, 90); ctx.fillRect(1098, 470, 18, 90);
  ctx.save(); ctx.translate(1006, 428); ctx.rotate(-0.06);
  ctx.fillStyle = '#5e2f26'; ctx.fillRect(-64, -26, 128, 52);
  ctx.fillStyle = '#e6dbc2'; ctx.fillRect(-58, -20, 112, 40);
  ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) line(ctx, -48, -10 + i * 9, 44, -10 + i * 9, 1.4, '#8a7a5c');
  ctx.font = 'bold 13px Georgia, serif'; ctx.fillStyle = '#3a2c1e'; ctx.textAlign = 'center';
  ctx.fillText('THE LAST LIGHT', 0, -30 + 4 - 26 + 30);
  ctx.restore();
  // wireless set on its table, left of the lens
  poly(ctx, [[428, 478], [560, 478], [548, 440], [440, 440]], '#43331f');
  ctx.fillStyle = '#2e2318'; ctx.fillRect(446, 478, 14, 66); ctx.fillRect(528, 478, 14, 66);
  ctx.fillStyle = '#59391f'; ctx.fillRect(438, 386, 112, 56);
  ctx.fillStyle = '#d9b45c'; ellipse(ctx, 470, 414, 9, 9, '#d9b45c'); ellipse(ctx, 518, 414, 9, 9, '#d9b45c');
  ctx.fillStyle = '#14100c'; ctx.fillRect(482, 396, 24, 12);
  line(ctx, 494, 386, 494, 322, 3, '#8a8f96');
  ellipse(ctx, 494, 318, 4, 4, S.flags.lit ? '#9fd8c9' : '#5d6d7d');
  // oil shelf, high right: bottles and a spare wick jar
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(930, 196, 220, 12);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#37503e' : '#54452a';
    ctx.fillRect(950 + i * 48, 156, 26, 40);
    ctx.fillStyle = '#241b13'; ctx.fillRect(958 + i * 48, 146, 10, 10);
  }
  blob(ctx, rng, 1010, 320, 60, '#000000', 0.08, 5);
  // door to the stairs, far right
  ctx.fillStyle = '#241a12'; ctx.fillRect(1176, 250, 104, 310);
  ctx.fillStyle = '#31241a'; ctx.fillRect(1188, 262, 80, 286);
  ellipse(ctx, 1252, 410, 5, 5, '#d9b45c');
  ctx.fillStyle = P.tint; ctx.fillRect(0, 0, 1280, 656);
}

const LAMP_SPOTS = [
  { id: 'logbook', x: 936, y: 396, w: 140, h: 62, stand: { x: 1000, y: 545 }, verb: () => 'Read' },
  { id: 'lens', x: 522, y: 150, w: 236, h: 236, stand: { x: 560, y: 545 }, verb: (S) => S.flags.lit ? 'Look at' : (S.flags.oiled ? 'Light' : 'Oil') },
  { id: 'crank', x: 772, y: 418, w: 68, h: 68, stand: { x: 806, y: 545 }, verb: () => 'Crank' },
  { id: 'shutter', x: 428, y: 388, w: 66, h: 92, stand: { x: 470, y: 545 }, verb: () => 'Signal' },
  { id: 'wireless', x: 432, y: 380, w: 124, h: 66, stand: { x: 494, y: 560 }, verb: () => 'Listen' },
  { id: 'window', x: 120, y: 96, w: 300, h: 330, stand: { x: 272, y: 545 }, verb: () => 'Look out' },
  { id: 'door_cottage', x: 1176, y: 250, w: 104, h: 310, stand: { x: 1210, y: 560 }, verb: () => 'Go down' },
];

// ------------------------------------------------------------------ cottage
function paintCottage(ctx, S, t) {
  const rng = makeRng(202);
  vgrad(ctx, 0, 0, 1280, 656, [[0, '#54432e'], [0.75, '#453423'], [1, '#332619']]);
  strokes(ctx, rng, 0, 30, 1280, 420, '#66502f', 0.22, 100, 70);
  vgrad(ctx, 0, 486, 1280, 170, [[0, '#4c3823'], [1, '#2c2015']]);
  for (let i = 0; i < 8; i++) line(ctx, 0, 506 + i * 19, 1280, 506 + i * 19, 2, 'rgba(0,0,0,0.22)');
  // window, centre top
  windowView(ctx, S, 520, 84, 240, 190);
  // stove, left, with kettle; warm glow at night
  ctx.fillStyle = '#22252b'; ctx.fillRect(84, 330, 180, 230);
  ctx.fillStyle = '#2e3238'; ctx.fillRect(84, 330, 180, 26);
  ellipse(ctx, 174, 452, 40, 48, '#15181d');
  ctx.strokeStyle = '#c96f2e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(174, 452, 30, 38, 0, 0, Math.PI * 2); ctx.stroke();
  blob(ctx, rng, 174, 452, 30, S.phase === 'dusk' ? '#b3541e' : '#e07b2a', 0.5, 6);
  ctx.fillStyle = '#3c4148'; ctx.fillRect(132, 268, 84, 62);
  poly(ctx, [[140, 268], [208, 268], [196, 244], [152, 244]], '#454b53');
  line(ctx, 210, 282, 232, 268, 6, '#454b53');
  if (S.phase !== 'dusk') {
    const g = ctx.createRadialGradient(174, 452, 10, 174, 452, 240);
    g.addColorStop(0, 'rgba(255,150,60,0.20)'); g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 210, 460, 446);
  }
  // match shelf above the stove
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(96, 218, 150, 10);
  if (!S.flags.tookMatches) { ctx.fillStyle = '#a83a2e'; ctx.fillRect(120, 196, 34, 22); ctx.fillStyle = '#e8dcc0'; ctx.fillRect(120, 196, 34, 8); }
  ctx.fillStyle = '#54452a'; ctx.fillRect(196, 188, 16, 30);
  // chart table, centre; Mabel on it
  poly(ctx, [[420, 486], [800, 486], [772, 428], [448, 428]], '#4a3826');
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(452, 486, 16, 74); ctx.fillRect(752, 486, 16, 74);
  ctx.save(); ctx.translate(560, 452); ctx.rotate(0.05);
  ctx.fillStyle = '#d8c9a4'; ctx.fillRect(-104, -26, 208, 52);
  ctx.strokeStyle = '#7d94a8'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 17, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-30, 2, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
  line(ctx, -96, -18, 60, 20, 1.4, '#a85f4c');
  ctx.fillStyle = '#a85f4c'; ctx.font = '11px Georgia, serif'; ctx.fillText('MERIDIAN SHOAL', 24, -12);
  ctx.restore();
  paintCat(ctx, 706, 428, 1.15, S.shot === 'cottage' ? 'yawn' : 'loaf');
  // sea chest, right of the table
  ctx.fillStyle = '#4f3a20'; ctx.fillRect(836, 470, 190, 92);
  ctx.fillStyle = '#5e4626'; ctx.fillRect(836, 470, 190, 26);
  ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 4; ctx.strokeRect(836, 470, 190, 92);
  if (S.flags.chestOpen) {
    poly(ctx, [[836, 470], [1026, 470], [1052, 420], [862, 420]], '#3a2a16');
    blob(ctx, rng, 930, 500, 42, '#d9b45c', 0.25, 5);
  } else {
    ctx.fillStyle = '#8a6f3c'; ctx.fillRect(918, 500, 26, 30);
    ellipse(ctx, 931, 512, 5, 5, '#2c2118');
  }
  // pantry shelf, high right: tins, one of them fish
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(930, 216, 240, 12);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#5d7d8c', '#7d4b26', '#37503e', '#6d5a34'][i];
    ctx.fillRect(948 + i * 56, 178, 34, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(948 + i * 56, 186, 34, 5);
  }
  // hanging oil lamp, unlit clutter: ropes, a sou'wester on a peg, boots
  line(ctx, 330, 0, 330, 84, 3, '#241b13');
  ellipse(ctx, 330, 108, 26, 18, '#8a6f3c');
  poly(ctx, [[1080, 300], [1112, 300], [1104, 348], [1088, 348]], '#d9a83c');
  ctx.fillStyle = '#20242c'; ctx.fillRect(1052, 540, 34, 18); ctx.fillRect(1096, 540, 34, 18);
  // doors: up to the lamp room (left), out to the cliff path (right)
  ctx.fillStyle = '#241a12'; ctx.fillRect(16, 250, 96, 310);
  ctx.fillStyle = '#31241a'; ctx.fillRect(26, 262, 76, 286);
  ctx.fillStyle = '#1d150e'; ctx.fillRect(1168, 250, 96, 310);
  ctx.fillStyle = '#2c2016'; ctx.fillRect(1178, 262, 76, 286);
  ellipse(ctx, 84, 410, 5, 5, '#d9b45c'); ellipse(ctx, 1196, 410, 5, 5, '#d9b45c');
  ctx.fillStyle = PALETTES[S.phase].tint; ctx.fillRect(0, 0, 1280, 656);
}

const COTTAGE_SPOTS = [
  { id: 'cat', x: 648, y: 372, w: 118, h: 62, stand: { x: 700, y: 560 }, verb: (S) => S.flags.fedCat ? 'Take key' : 'Feed' },
  { id: 'fishtin', x: 940, y: 170, w: 190, h: 52, stand: { x: 1030, y: 545 }, verb: () => 'Take' },
  { id: 'chest', x: 836, y: 462, w: 190, h: 100, stand: { x: 930, y: 590 }, verb: (S) => S.flags.chestOpen ? 'Look in' : 'Open' },
  { id: 'chart', x: 452, y: 424, w: 200, h: 56, stand: { x: 545, y: 560 }, verb: () => 'Study' },
  { id: 'matches', x: 108, y: 186, w: 130, h: 42, stand: { x: 180, y: 575 }, verb: () => 'Take' },
  { id: 'stove', x: 84, y: 330, w: 180, h: 230, stand: { x: 200, y: 585 }, verb: () => 'Warm hands' },
  { id: 'door_lamp', x: 16, y: 250, w: 96, h: 310, stand: { x: 90, y: 560 }, verb: () => 'Go up' },
  { id: 'door_cliff', x: 1168, y: 250, w: 96, h: 310, stand: { x: 1200, y: 560 }, verb: () => 'Go out' },
];

// -------------------------------------------------------------------- cliff
function paintCliff(ctx, S, t) {
  const rng = makeRng(303);
  const P = PALETTES[S.phase];
  vgrad(ctx, 0, 0, 1280, 400, P.sky);
  if (P.star) stars(ctx, makeRng(9), 1280, 380);
  if (S.phase === 'dawn') ellipse(ctx, 1060, 330, 44, 44, '#ffe9b0');
  paintSea(ctx, makeRng(77), 430, 330, 850, 326, P.seaDeep, P.seaMid, P.foam);
  if (S.phase !== 'dawn' || S.flags.signaled) paintShip(ctx, S.flags.signaled ? 1090 : 950, 356, 1.05, S.flags.signaled);
  // cliff mass, left and centre
  poly(ctx, [[0, 656], [0, 300], [180, 268], [430, 330], [620, 470], [700, 656]], '#4c4438');
  poly(ctx, [[0, 656], [0, 380], [240, 360], [520, 470], [640, 656]], '#5d5342');
  strokes(ctx, rng, 10, 380, 560, 240, '#77694e', 0.35, 130, 18);
  strokes(ctx, rng, 10, 300, 380, 120, '#3a342a', 0.4, 60, 14);
  // the path, lighter, winding to the boathouse
  poly(ctx, [[640, 656], [760, 540], [900, 520], [1180, 560], [1280, 600], [1280, 656]], '#8a7a5c');
  strokes(ctx, rng, 660, 540, 560, 100, '#6d5f45', 0.4, 60, 16);
  // the lighthouse on the headland — drawn axis-true, it cannot lean
  paintTower(ctx, 268, 330, 118, 300, ['#ddd6c4', '#a83a2e'], S.flags.lit);
  // boathouse, right
  ctx.fillStyle = '#3a3128'; ctx.fillRect(884, 420, 300, 176);
  poly(ctx, [[868, 420], [1200, 420], [1140, 356], [928, 356]], '#2c2118');
  strokes(ctx, rng, 900, 366, 260, 44, '#453626', 0.5, 40, 26);
  ctx.fillStyle = '#241b13'; ctx.fillRect(972, 452, 120, 144);
  ctx.strokeStyle = '#171310'; ctx.lineWidth = 4; ctx.strokeRect(972, 452, 120, 144);
  line(ctx, 1032, 452, 1032, 596, 3, '#171310');
  if (S.finished) {
    ctx.fillStyle = '#e6dbc2'; ctx.fillRect(946, 470, 172, 96);
    ctx.fillStyle = '#33302a'; ctx.textAlign = 'center';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('THE LAST LIGHT', 1032, 500);
    ctx.font = '13px Georgia, serif';
    ctx.fillText('the light kept', 1032, 524);
    ctx.font = '11px Georgia, serif';
    ctx.fillText('Meridian safe \u00b7 keeper home', 1032, 546);
    ctx.textAlign = 'left';
  }
  // signal rocks and the rope coil
  poly(ctx, [[452, 656], [520, 566], [620, 580], [690, 656]], '#3f382e');
  strokes(ctx, rng, 470, 590, 200, 50, '#5d5342', 0.5, 30, 12);
  ctx.strokeStyle = '#9a8256'; ctx.lineWidth = 6;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(782, 606 - i * 7, 30 - i * 4, 10, 0, 0, Math.PI * 2); ctx.stroke(); }
  // Aldous's boat at dawn, riding high enough to read above the shore path
  if (S.phase === 'dawn') {
    poly(ctx, [[872, 598], [1010, 598], [982, 622], [898, 622]], '#4f3a20');
    line(ctx, 920, 598, 892, 566, 4, '#6e5636');
  }
  ctx.fillStyle = P.tint; ctx.fillRect(0, 0, 1280, 656);
}

const CLIFF_SPOTS = [
  { id: 'aldous', x: 880, y: 520, w: 130, h: 130, stand: { x: 950, y: 640 }, verb: () => 'Hail', when: (S) => S.phase === 'dawn' },
  { id: 'boathouse', x: 884, y: 420, w: 300, h: 176, stand: { x: 1030, y: 620 }, verb: () => 'Knock' },
  { id: 'rocks', x: 452, y: 560, w: 238, h: 96, stand: { x: 570, y: 620 }, verb: () => 'Look' },
  { id: 'rope', x: 744, y: 576, w: 78, h: 44, stand: { x: 782, y: 630 }, verb: () => 'Take up' },
  { id: 'path', x: 1080, y: 596, w: 200, h: 60, stand: { x: 1150, y: 625 }, verb: () => 'Go back' },
];

export const SCENES = {
  lamp: { paint: paintLamp, spots: LAMP_SPOTS, floorY: [500, 625] },
  cottage: { paint: paintCottage, spots: COTTAGE_SPOTS, floorY: [505, 630] },
  cliff: { paint: paintCliff, spots: CLIFF_SPOTS, floorY: [545, 645] },
};

export function spotsFor(S) {
  return SCENES[S.scene].spots.filter((h) => !h.when || h.when(S));
}
