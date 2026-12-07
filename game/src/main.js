// main.js — boot, the game loop, walking, the cursor that says what answers
// back, the dialogue box and the inventory strip. Scenes paint themselves,
// puzzles decide what happens; this file only moves Wren between the two.

import { SCENES, spotsFor } from './scenes.js';
import { paintWren, paintAldous, grain, vignette } from './paint.js';
import { drawStrip, ITEMS } from './inventory.js';
import { interact } from './puzzles.js';
import { HOOK } from './dialogue.js';
import { applyShot } from './shots.js';
import * as sfx from './audio.js';

const W = 1280, H = 720, STRIP_Y = 656;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function newState() {
  return {
    scene: 'lamp', phase: 'dusk', shot: null,
    flags: {}, inv: [], queue: [], line: null,
    wren: { x: 716, y: 578, tx: 716, ty: 578, flip: false, bob: 0 },
    mouse: { x: -99, y: -99 }, hover: null, hoverItem: null,
    pending: null, spotlight: [], cursorPos: null,
    finished: false, pendingFinish: false, started: false,
  };
}

const S = newState();
S.say = (lines) => { S.queue.push(...lines); if (!S.line) advance(); };
function advance() {
  S.line = S.queue.shift() || null;
  if (!S.line && S.pendingFinish) { S.finished = true; S.pendingFinish = false; }
}

const fx = {
  say: (lines) => S.say(lines),
  give: (id) => { if (!S.inv.includes(id)) S.inv.push(id); },
  take: (id) => { S.inv = S.inv.filter((i) => i !== id); },
  goto: (scene) => {
    S.scene = scene;
    const entries = { lamp: [1150, 560], cottage: S.scene === 'lamp' ? [90, 560] : [90, 560], cliff: [1150, 625] };
    const [x, y] = entries[scene] || [640, 560];
    S.wren.x = x; S.wren.y = y; S.wren.tx = x; S.wren.ty = y;
  },
  sfx: (name) => {
    if (name === 'crackle') sfx.cueCrackle();
    else if (name === 'pickup') sfx.cuePickup();
    else if (name === 'unlock') sfx.cueUnlock();
    else if (name === 'signal') sfx.cueSignal();
    else if (name === 'bell') sfx.cueBell();
    else if (name === 'cat') sfx.cueCat();
    else if (name === 'hum') sfx.cueLampHum(true);
  },
};
// Entering the cottage from the cliff path should land Wren by the outer door.
const gotoRaw = fx.goto;
fx.goto = (scene) => {
  const from = S.scene;
  gotoRaw(scene);
  if (scene === 'cottage' && from === 'cliff') { S.wren.x = 1200; S.wren.y = 560; S.wren.tx = 1200; S.wren.ty = 560; }
  if (scene === 'cottage' && from === 'lamp') { S.wren.x = 90; S.wren.y = 560; S.wren.tx = 90; S.wren.ty = 560; }
};

function spotAt(x, y) {
  for (const h of spotsFor(S)) if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  return null;
}

function itemAt(x, y) {
  if (y < STRIP_Y) return null;
  for (let i = 0; i < S.inv.length; i++) {
    const sx = 118 + i * 86;
    if (x >= sx && x <= sx + 74 && y >= STRIP_Y + 6 && y <= STRIP_Y + 58) return S.inv[i];
  }
  return null;
}

function click(x, y) {
  if (!S.started) { S.started = true; sfx.cueSea(); }
  if (S.line) { advance(); return; }
  const item = itemAt(x, y);
  if (item) {
    if (item === 'page') interact(S, 'readpage', fx);
    else S.say([{ who: ITEMS[item].name, text: ITEMS[item].hint + '.' }]);
    return;
  }
  const spot = spotAt(x, y);
  const floor = SCENES[S.scene].floorY;
  if (spot) {
    S.wren.tx = spot.stand.x; S.wren.ty = spot.stand.y;
    S.pending = spot.id;
  } else {
    S.wren.tx = Math.max(40, Math.min(W - 40, x));
    S.wren.ty = Math.max(floor[0], Math.min(floor[1], y));
    S.pending = null;
  }
}

function tick(dt, t) {
  const w = S.wren;
  const dx = w.tx - w.x, dy = w.ty - w.y;
  const d = Math.hypot(dx, dy);
  if (d > 3) {
    const step = Math.min(d, 300 * dt);
    w.x += (dx / d) * step; w.y += (dy / d) * step;
    w.flip = dx < 0;
    w.bob = Math.abs(Math.sin(t / 90)) * 3;
    if (Math.random() < dt * 3) sfx.cueStep();
  } else {
    w.bob = 0;
    if (S.pending) { const id = S.pending; S.pending = null; interact(S, id, fx); }
  }
}

function wrap(text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? cur + ' ' + word : word;
    if (ctx.measureText(next).width > maxW && cur) { lines.push(cur); cur = word; }
    else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawDialogue() {
  if (!S.line) return;
  ctx.fillStyle = 'rgba(12,14,20,0.88)';
  ctx.fillRect(36, 446, 1208, 196);
  ctx.strokeStyle = '#5d4c33'; ctx.lineWidth = 2; ctx.strokeRect(36, 446, 1208, 196);
  const radio = S.line.who.includes('wireless');
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = radio ? '#9fd8c9' : '#e8c98a';
  ctx.fillText(S.line.who.toUpperCase(), 62, 482);
  ctx.font = S.line.who === 'Logbook' || S.line.who === 'Torn page' ? 'italic 21px Georgia, serif' : '21px Georgia, serif';
  ctx.fillStyle = '#f0e7d3';
  const lines = wrap(S.line.text, 1150);
  lines.slice(0, 4).forEach((ln, i) => ctx.fillText(ln, 62, 520 + i * 30));
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#8fa3bd';
  ctx.fillText(S.queue.length ? 'click \u25b8' : 'click \u25b8', 1180, 626);
}

function drawSpotGlow(h, t) {
  const pulse = 0.55 + Math.sin(t / 240) * 0.25;
  ctx.save();
  ctx.strokeStyle = `rgba(255,214,120,${pulse})`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(h.x - 4, h.y - 4, h.w + 8, h.h + 8);
  ctx.setLineDash([]);
  ctx.font = 'bold 14px Georgia, serif';
  const label = h.verb(S) + ' ' + h.id.replace(/_/g, ' ').replace('door ', '').replace('fishtin', 'fish tin');
  const tw = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(12,14,20,0.85)';
  ctx.fillRect(h.x + h.w / 2 - tw / 2, h.y - 34, tw, 24);
  ctx.fillStyle = '#ffd873';
  ctx.textAlign = 'center';
  ctx.fillText(label, h.x + h.w / 2, h.y - 17);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawCursor(x, y, verb) {
  ctx.save();
  ctx.strokeStyle = '#ffd873'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd873';
  ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
  if (verb) {
    ctx.font = 'bold 15px Georgia, serif';
    const tw = ctx.measureText(verb).width + 16;
    ctx.fillStyle = 'rgba(12,14,20,0.88)';
    ctx.fillRect(x + 14, y - 12, tw, 25);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(verb, x + 22, y + 6);
  }
  ctx.restore();
}

function render(t) {
  const scene = SCENES[S.scene];
  scene.paint(ctx, S, t);
  for (const id of S.spotlight) {
    const h = spotsFor(S).find((s) => s.id === id);
    if (h) drawSpotGlow(h, t);
  }
  if (S.scene === 'cliff' && S.phase === 'dawn') paintAldous(ctx, 898, 640, 1.02, true);
  paintWren(ctx, S.wren.x, S.wren.y, 1.06, S.wren.flip, S.wren.bob);
  grain(ctx, W, H, 42, 0.05);
  vignette(ctx, W, H, 0.32);
  drawDialogue();
  drawStrip(ctx, S.inv, W, STRIP_Y, S.hoverItem);
  // the cursor: the game's own, and in shot mode the staged one
  const cp = S.cursorPos || S.mouse;
  let verb = null;
  if (S.cursorPos) {
    const h = spotAt(cp.x, cp.y);
    verb = h ? h.verb(S) + ' ' + h.id.replace(/_/g, ' ').replace('door ', '').replace('fishtin', 'fish tin') : null;
  } else if (S.hover) verb = S.hover.verb(S) + ' ' + S.hover.id.replace(/_/g, ' ').replace('door ', '').replace('fishtin', 'fish tin');
  if (cp.x > 0) drawCursor(cp.x, cp.y, verb);
}

let last = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  tick(dt, ts);
  render(ts);
  requestAnimationFrame(frame);
}

// --- wiring -----------------------------------------------------------------
function pos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('mousemove', (ev) => {
  const p = pos(ev);
  S.mouse = p;
  S.hover = S.line ? null : spotAt(p.x, p.y);
  S.hoverItem = itemAt(p.x, p.y);
});
canvas.addEventListener('click', (ev) => { const p = pos(ev); click(p.x, p.y); });

// --- boot -------------------------------------------------------------------
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(S, shot);
  render(1400);
  window.__shotReady = true;
} else {
  S.say(HOOK);
}
window.__game = { S, act: (id) => interact(S, id, fx), goto: (sc) => fx.goto(sc) };
requestAnimationFrame(frame);
