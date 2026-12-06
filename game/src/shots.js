// shots.js — the four deterministic screenshot states.
// The game reads ?shot= from the URL, sets a full fixed state, paints it,
// and sets window.__shotReady once the scene has fully painted (after the
// first painted frames settle). No animation randomness: every shot renders
// the same pixels every run, because the paint path is seeded and the frame
// counter is fixed for shots.

const SHOT_STATES = {
  // 1-cover.jpg — lamp room, dusk. Wren centre-frame; logbook, oil can and
  // lens crank glowing; cursor over the logbook with its Read label; the hook
  // line in the dialogue box; brass key and oil can in the inventory.
  cover: {
    scene: 'lamp', light: 'dusk', wrenX: 640, wrenFacing: 1,
    flags: { hasKey: true, hasOilCan: true },
    inventory: ['key', 'oilcan'],
    hover: 'logbook',
    dialogue: ['WREN', 'The light’s dark, the Meridian rounds the point at nine — and Aldous never misses a lighting. Not once in forty years.'],
    frame: 24
  },
  // 2-cottage.jpg — cottage, night coming on. Stove glow, Mabel on the chart
  // table, Wren at the opened sea chest; Aldous on the wireless; key, oil
  // can, matches and torn page in the inventory.
  cottage: {
    scene: 'cottage', light: 'night', wrenX: 1000, wrenFacing: -1,
    flags: { fedCat: true, hasKey: true, chestOpen: true, hasOilCan: true, hasMatches: true, hasPage: true, hasSardines: true },
    inventory: ['key', 'oilcan', 'matches', 'page'],
    hover: 'cat',
    dialogue: ['ALDOUS (wireless)', '…that you, Wren? Then listen — don’t crank her dry.'],
    frame: 24
  },
  // 3-signal.jpg — lamp room, night, the lamp LIT. The beam sweeps the strait,
  // Wren works the shutter, the Meridian turns away; the radio line proves the
  // NPC remembers the page was read right.
  signal: {
    scene: 'lamp', light: 'night', wrenX: 880, wrenFacing: 1,
    flags: { fedCat: true, hasKey: true, chestOpen: true, oiled: true, lit: true, signalled: true, hasPage: true, hasMatches: true, hasOilCan: true },
    inventory: ['key', 'oilcan', 'matches', 'page'],
    hover: 'crank',
    dialogue: ['ALDOUS (wireless)', 'Three short, one long — that’s her, lad. You read my page right.'],
    frame: 40
  },
  // 4-dawn.jpg — cliff path, dawn. Aldous standing in the rowboat waving,
  // dripping wet, the lamp still burning pale; Wren on the path with the
  // rope; the end card nailed to the boathouse wall.
  dawn: {
    scene: 'cliff', light: 'dawn', wrenX: 640, wrenFacing: 1,
    flags: { fedCat: true, hasKey: true, chestOpen: true, oiled: true, lit: true, signalled: true, hasPage: true, hasMatches: true, hasOilCan: true, ropeTaken: true, metAldous: true },
    inventory: ['key', 'oilcan', 'matches', 'page', 'rope'],
    hover: 'boat',
    dialogue: ['ALDOUS', 'Wren! Haul the rope when I call — and mind the lamp. She’s still burning, and so am I, lad.'],
    frame: 24
  }
};

// Apply a shot state to the live game state. Returns the shot name, or null.
function applyShot(name, S) {
  const shot = SHOT_STATES[name];
  if (!shot) return null;
  S.shot = name;
  S.scene = shot.scene;
  S.light = shot.light;
  S.wrenX = shot.wrenX;
  S.wrenFacing = shot.wrenFacing;
  S.frame = shot.frame;
  S.flags = Object.assign({}, DEFAULT_FLAGS, shot.flags);
  Inventory.clear();
  for (let i = 0; i < shot.inventory.length; i++) Inventory.add(shot.inventory[i]);
  Dialogue.show(shot.dialogue[0], [shot.dialogue[1]]);
  // Hover the named hotspot so its ring and verb label show in the frame.
  // The cursor sits just above the hotspot's centre, so its arrow never
  // covers the thing it points at (on the cover it hid the logbook title).
  const spots = hotspotsFor(shot.scene, S);
  for (let i = 0; i < spots.length; i++) {
    if (spots[i].id === shot.hover) {
      S.hoverSpot = spots[i];
      S.mouseX = spots[i].x;
      S.mouseY = spots[i].y - 26;
      break;
    }
  }
  S.shotReady = false;
  return name;
}
