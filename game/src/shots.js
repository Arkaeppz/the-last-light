// shots.js — the deterministic ?shot= states the screenshots are taken from.
// Each one is a real state of the game's own systems (same flags, same
// inventory, same dialogue), staged at a story beat the contact sheet needs:
// the checklist cover, the cottage with the chest open, the signal, the dawn.

export function applyShot(S, name) {
  S.shot = name;
  if (name === 'cover') {
    S.scene = 'lamp'; S.phase = 'dusk';
    S.flags.hasKey = true;
    S.inv = ['key', 'oil'];
    S.wren.x = 292; S.wren.y = 480; S.wren.tx = 292; S.wren.ty = 480;
    S.spotlight = ['logbook', 'lens', 'crank'];
    S.cursorPos = { x: 1006, y: 427 };
    S.say([{ who: 'Wren', text: "The light's dark, the Meridian rounds the point at nine \u2014 and Aldous never misses a lighting. Not once in forty years." }]);
  } else if (name === 'cottage') {
    S.scene = 'cottage'; S.phase = 'night';
    S.flags.fedCat = true; S.flags.hasKey = true; S.flags.chestOpen = true; S.flags.tookMatches = true;
    S.inv = ['key', 'oil', 'matches', 'page'];
    S.wren.x = 345; S.wren.y = 488; S.wren.tx = 345; S.wren.ty = 488;
    S.spotlight = ['chest', 'cat', 'chart'];
    S.cursorPos = { x: 931, y: 512 };
    S.say([{ who: 'Aldous \u2014 wireless', text: "\u2026that you, Wren? Then listen \u2014 don't crank her dry. *crackle*" }]);
  } else if (name === 'signal') {
    S.scene = 'lamp'; S.phase = 'night';
    S.flags.oiled = true; S.flags.lit = true; S.flags.pageRead = true; S.flags.hasKey = true; S.flags.chestOpen = true;
    S.inv = ['key', 'matches', 'page'];
    S.wren.x = 498; S.wren.y = 472; S.wren.tx = 498; S.wren.ty = 472;
    S.spotlight = ['shutter', 'lens'];
    S.cursorPos = { x: 461, y: 434 };
    S.say([{ who: 'Aldous \u2014 wireless', text: "Three short, one long \u2014 that's her, lad. You read my page right." }]);
  } else if (name === 'dawn') {
    S.scene = 'cliff'; S.phase = 'dawn';
    S.flags.lit = true; S.flags.signaled = true; S.flags.metAldous = true;
    S.finished = true;
    S.inv = ['key', 'page'];
    S.wren.x = 812; S.wren.y = 632; S.wren.tx = 812; S.wren.ty = 632;
    S.spotlight = ['aldous', 'boathouse'];
    S.cursorPos = { x: 940, y: 580 };
    // No dialogue box on the ending frame: the end card on the boathouse door
    // is the text here, and Aldous and Wren stand clear of it.
  }
}
