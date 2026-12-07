// main.js — boot and the game loop for THE LAST LIGHT.
// Canvas 1280x720. Mouse hover over a hotspot glows it and shows a verb
// label near the cursor; a click walks Wren to the hotspot and the action
// runs at once — walking and using answer together, never one after a wait.
// Keyboard: Tab cycles hotspots, number keys pick one, Enter uses it.

// The default flag set: every story fact starts false.
const DEFAULT_FLAGS = {
  fedCat: false, hasSardines: false, hasKey: false, chestOpen: false,
  oiled: false, lit: false, signalled: false, hasPage: false,
  hasMatches: false, hasOilCan: false, ropeTaken: false, metAldous: false
};

// The live game state.
const S = {
  scene: 'lamp',
  light: 'dusk',
  flags: Object.assign({}, DEFAULT_FLAGS),
  wrenX: 640,
  wrenFacing: 1,
  wrenTarget: null,      // x the player is walking to, or null
  pendingAction: null,   // hotspot to use when the walk lands
  walkingPhase: 0,
  hoverSpot: null,
  selectedSpot: null,    // keyboard-cycled hotspot
  mouseX: 640,
  mouseY: 360,
  frame: 0,
  shot: null,
  shotReady: false,
  logbookOpen: false
};

let canvas = null;
let ctx = null;
let shotFramesPainted = 0;

function boot() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(shot, S);
  } else {
    // The live game opens with the hook line, as the cover shows it.
    Dialogue.say('WREN', 'The light’s dark, the Meridian rounds the point at nine — and Aldous never misses a lighting. Not once in forty years.');
  }
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('pointerdown', function () {
    AudioSys.ensure();
    if (S.flags.lit) AudioSys.startHum();
  });
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(loop);
}

function currentSpots() {
  return hotspotsFor(S.scene, S);
}

function spotAt(px, py) {
  const spots = currentSpots();
  for (let i = 0; i < spots.length; i++) {
    const dx = px - spots[i].x;
    const dy = py - spots[i].y;
    if (dx * dx + dy * dy <= spots[i].r * spots[i].r) return spots[i];
  }
  return null;
}

function onMouseMove(e) {
  const rect = canvas.getBoundingClientRect();
  S.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
  S.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  S.hoverSpot = spotAt(S.mouseX, S.mouseY);
}

function onClick(e) {
  AudioSys.ensure();
  if (S.flags.lit) AudioSys.startHum();
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (canvas.width / rect.width);
  const py = (e.clientY - rect.top) * (canvas.height / rect.height);
  // The logbook overlay closes on any click.
  if (S.logbookOpen) {
    S.logbookOpen = false;
    return;
  }
  // Dialogue advances on click, unless the click picked an inventory item.
  if (Dialogue.active) {
    const slot = Inventory.slotAt(px, py);
    if (!slot) {
      Dialogue.next();
      return;
    }
  }
  // Inventory slot click: select (or deselect) the item.
  const slot = Inventory.slotAt(px, py);
  if (slot) {
    Inventory.selected = Inventory.selected === slot ? null : slot;
    AudioSys.blip();
    return;
  }
  // Hotspot click: walk there, then use it.
  const spot = spotAt(px, py);
  if (spot) {
    walkToAndUse(spot);
    return;
  }
  // A click on empty floor: Wren walks there, no action.
  walkTo(px);
}

function onKey(e) {
  AudioSys.ensure();
  if (e.key === 'Escape') {
    if (S.logbookOpen) { S.logbookOpen = false; return; }
    if (Dialogue.active) { Dialogue.close(); return; }
    Inventory.selected = null;
    return;
  }
  if (e.key === 'Enter' || e.key === ' ') {
    if (S.logbookOpen) { S.logbookOpen = false; return; }
    if (Dialogue.active) { Dialogue.next(); return; }
    const spot = S.selectedSpot || S.hoverSpot;
    if (spot) walkToAndUse(spot);
    e.preventDefault();
    return;
  }
  if (e.key === 'Tab') {
    const spots = currentSpots();
    if (spots.length === 0) return;
    let idx = spots.indexOf(S.selectedSpot);
    idx = (idx + 1) % spots.length;
    S.selectedSpot = spots[idx];
    S.hoverSpot = spots[idx];
    e.preventDefault();
    return;
  }
  const num = parseInt(e.key, 10);
  if (num >= 1 && num <= 9) {
    const spots = currentSpots();
    if (num <= spots.length) {
      S.selectedSpot = spots[num - 1];
      S.hoverSpot = spots[num - 1];
      walkToAndUse(spots[num - 1]);
    }
  }
}

// Walk Wren toward x; the pending hotspot runs the moment she arrives.
// The walk is quick (about half a second across the room), so using answers
// at once and never leaves the player waiting.
function walkTo(x) {
  S.wrenTarget = Math.max(60, Math.min(1220, x));
  S.wrenFacing = S.wrenTarget >= S.wrenX ? 1 : -1;
}

function walkToAndUse(spot) {
  walkTo(spot.x);
  S.pendingAction = spot;
  // If she is already there, the action runs on this very frame.
  if (Math.abs(S.wrenX - spot.x) < 8) runAction(spot);
}

function runAction(spot) {
  S.pendingAction = null;
  AudioSys.blip();
  // An item selected in the inventory is tried on the hotspot first.
  if (Inventory.selected) {
    const lines = useItemOn(Inventory.selected, spot.id, S);
    if (lines) {
      Dialogue.show('WREN', lines);
      Inventory.selected = null;
      return;
    }
    Dialogue.say('WREN', 'That doesn’t work there. The story wants the right thing in the right place.');
    Inventory.selected = null;
    return;
  }
  const lines = useHotspot(spot, S);
  if (lines) Dialogue.show(spot.id === 'wireless' ? 'ALDOUS (wireless)' : 'WREN', lines);
  if (spot.id === 'wireless') AudioSys.crackle();
}

// One frame: advance the walk, then paint everything.
function loop() {
  if (!S.shot) S.frame++;
  // Walking: 520 px a second, eased to a stop at the target.
  if (S.wrenTarget !== null) {
    const step = 520 / 60;
    const dx = S.wrenTarget - S.wrenX;
    if (Math.abs(dx) <= step) {
      S.wrenX = S.wrenTarget;
      S.wrenTarget = null;
      if (S.pendingAction) runAction(S.pendingAction);
    } else {
      S.wrenX += Math.sign(dx) * step;
      S.walkingPhase += 0.12;
    }
  }
  paint();
  // After a few painted frames the frame is settled and ready to capture:
  // shot states set window.__shotReady, and the plain page reports ready
  // the same way once it has booted and painted.
  if (!S.shotReady) {
    shotFramesPainted++;
    if (shotFramesPainted >= 3) {
      S.shotReady = true;
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(loop);
}

function paint() {
  const W = 1280, H = 720;
  // The scene itself: rendered in 3D when WebGL is available (v2's
  // rendered rooms), otherwise the painted renderer underneath.
  const use3D = typeof Render3D !== 'undefined' && Render3D.available();
  if (use3D) {
    Render3D.paint(ctx, S, S.frame);
  } else if (S.scene === 'lamp') paintLampRoom(ctx, S, S.frame);
  else if (S.scene === 'cottage') paintCottage(ctx, S, S.frame);
  else paintCliff(ctx, S, S.frame);
  // Hotspot glow rings: every hotspot reads as usable; the hovered one burns bright.
  const spots = currentSpots();
  for (let i = 0; i < spots.length; i++) {
    const active = S.hoverSpot === spots[i] || S.selectedSpot === spots[i];
    paintHotspotRing(ctx, spots[i].x, spots[i].y, spots[i].r, S.frame, active);
  }
  // The logbook's in-fiction title, painted after the rings so their dashes
  // never strike through it: THE LAST LIGHT, on the open book's cover.
  if (S.shot === 'cover') {
    ctx.save();
    ctx.translate(210, 452); ctx.rotate(-0.06);
    ctx.fillStyle = '#2e1c10';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE LAST LIGHT', 0, 18);
    ctx.restore();
  }
  // Wren, standing in the room — in the rendered path she is part of
  // the 3D scene; the painted path draws her here (not in the dawn
  // shot's boat tableau, where she stands on the rocks instead).
  if (!use3D) {
    paintWren(ctx, S.wrenX, S.scene === 'cliff' ? 620 : 600, 1,
      { facing: S.wrenFacing, walking: S.wrenTarget !== null ? S.walkingPhase : 0,
        rope: S.shot === 'dawn' });
  }
  // The logbook overlay, when it is open: its entries rewrite as events resolve.
  if (S.logbookOpen) drawLogbook();
  // Dialogue, then the inventory strip.
  Dialogue.draw(ctx, S.frame);
  Inventory.draw(ctx, S.frame);
  // The cursor: a painted arrow plus the verb label of what it answers.
  drawCursor();
  // Grain and vignette over the whole painted frame.
  const grainRng = makeRng(99 + S.frame * 0);
  paintGrain(ctx, grainRng, W, H, 900);
  paintVignette(ctx, W, H);
}

function drawLogbook() {
  ctx.save();
  ctx.fillStyle = 'rgba(10,8,6,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.roundRect(290, 110, 700, 440, 12); ctx.fill();
  ctx.strokeStyle = '#7a5a28'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(290, 110, 700, 440, 12); ctx.stroke();
  ctx.fillStyle = '#2e1c10';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE LAST LIGHT — KEEPER’S LOGBOOK', 640, 152);
  ctx.strokeStyle = '#7a5a28'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(330, 168); ctx.lineTo(950, 168); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '17px Georgia, serif';
  const entries = logbookEntries(S);
  let y = 200;
  for (let i = 0; i < entries.length; i++) {
    ctx.fillStyle = '#2e1c10';
    wrapText(ctx, '•  ' + entries[i], 330, y, 620, 22);
    y += entries[i].length > 80 ? 48 : 30;
    if (y > 500) break;
  }
  ctx.fillStyle = 'rgba(46,28,16,0.65)';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('click anywhere to close the logbook', 640, 528);
  ctx.restore();
}

function drawCursor() {
  const x = S.mouseX, y = S.mouseY;
  const spot = S.hoverSpot || S.selectedSpot;
  ctx.save();
  // Arrow.
  ctx.fillStyle = '#f2e8d0';
  ctx.strokeStyle = '#1c1712'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x, y + 20); ctx.lineTo(x + 5.5, y + 14.5);
  ctx.lineTo(x + 9, y + 22); ctx.lineTo(x + 12, y + 20.5); ctx.lineTo(x + 8.5, y + 13);
  ctx.lineTo(x + 15, y + 13); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // The verb label: what the cursor answers back. It sits ABOVE the cursor
  // so it never covers the thing it names — on the cover the old below-right
  // label hid half the logbook's title. It flips left near the right edge
  // and drops below near the top edge, so it never clips the frame.
  if (spot) {
    const label = spot.verb + ' ' + spot.label;
    ctx.font = 'bold 14px Georgia, serif';
    const tw = ctx.measureText(label).width;
    let lx = x + 16, ly = y - 46;
    if (lx + tw + 16 > 1272) lx = x - tw - 24;
    if (ly < 8) ly = y + 18;
    ctx.fillStyle = 'rgba(16,12,10,0.9)';
    ctx.beginPath(); ctx.roundRect(lx, ly, tw + 16, 26, 5); ctx.fill();
    ctx.strokeStyle = '#d8a24a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(lx, ly, tw + 16, 26, 5); ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'left';
    ctx.fillText(label, lx + 8, ly + 18);
  }
  ctx.restore();
}

document.addEventListener('DOMContentLoaded', boot);
