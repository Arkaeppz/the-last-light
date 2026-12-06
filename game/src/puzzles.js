// puzzles.js — the story chain and the radio NPC's memory.
// The puzzles are solved from the story, never by combining everything with
// everything: each step needs the right object in the right place, and the
// wireless voice of Keeper Aldous answers from what the player already did.
// Flags: fedCat, hasSardines, hasKey, chestOpen, oiled, lit, signalled,
// hasPage, hasMatches, hasOilCan, ropeTaken, metAldous.

// The logbook rewrites its entries as events resolve: a scene worth re-reading.
function logbookEntries(S) {
  const f = S.flags;
  const entries = [
    '6 Dec, dusk — The light is dark. Aldous never misses a lighting. Not once in forty years.'
  ];
  if (f.fedCat) {
    entries.push('Mabel fed first, as always. She runs this station, not me.');
  } else {
    entries.push('Mabel has not been fed. She will not move until she is.');
  }
  if (f.chestOpen) {
    entries.push('Chest opened. The oil can is mine; the torn page is Aldous’s hand.');
  } else {
    entries.push('The sea chest is locked. The key hangs where Mabel sleeps.');
  }
  if (f.hasPage) {
    entries.push('The torn page: THREE SHORT, ONE LONG. That is the warning for the rocks.');
  }
  if (f.oiled) {
    entries.push('Lens oiled. She turns smooth now — never crank her dry.');
  }
  if (f.lit) {
    entries.push('THE LAMP IS LIT. The Meridian will see us. God keep her off the rocks.');
  }
  if (f.signalled) {
    entries.push('She answered — three short, one long, back at us. She is turning away.');
  }
  return entries;
}

// Aldous on the wireless. What he says depends on what the player did.
function radioLine(S) {
  const f = S.flags;
  if (f.signalled) {
    return 'Three short, one long — that’s her, lad. You read my page right.';
  }
  if (f.lit && !f.hasPage) {
    return 'She’s lit, good. But you never read my page — the signal is three short, one long. Work the shutter.';
  }
  if (f.lit) {
    return 'She’s burning bright, Wren. Now the shutter — three short, one long, and the Meridian turns.';
  }
  if (f.oiled) {
    return 'Oiled her before you cranked — good. Most lads strip the gear. Now light her.';
  }
  if (f.chestOpen) {
    return 'The chest, eh? The oil’s in there, and my page. Read it before you touch the shutter.';
  }
  if (f.fedCat) {
    return 'You fed Mabel first. Heh. She runs this station, not me.';
  }
  if (f.hasKey) {
    return 'That key opens my chest. Mind the oil can — half full is plenty.';
  }
  return '…that you, Wren? Then listen — don’t crank her dry. And feed Mabel first. She’s hungry.';
}

// Use an inventory item on a hotspot. Returns dialogue lines, or null when
// the combination means nothing (the game says so, instead of staying silent).
function useItemOn(itemId, hotspotId, S) {
  const f = S.flags;
  // Feed the cat.
  if (hotspotId === 'cat' && itemId === 'sardines') {
    f.fedCat = true;
    f.hasKey = true;
    Inventory.remove('sardines');
    Inventory.add('key');
    return [
      'Mabel eats like a queen accepting tribute. Then she stands, stretches — and something brass glints on her collar.',
      'WREN: A brass key, on her collar. Of course. Aldous, you old fox.'
    ];
  }
  // Unlock the sea chest.
  if (hotspotId === 'chest' && itemId === 'key') {
    if (f.chestOpen) return ['The chest is already open. The oil can and the torn page are inside.'];
    f.chestOpen = true;
    f.hasOilCan = true;
    f.hasPage = true;
    Inventory.add('oilcan');
    Inventory.add('page');
    return [
      'The key turns like it was oiled yesterday. Inside: the brass oil can, and a page torn from the logbook.',
      'WREN: “Three short, one long.” Aldous, what were you warning?'
    ];
  }
  // Oil the lens mechanism.
  if (hotspotId === 'crank' && itemId === 'oilcan') {
    if (f.oiled) return ['The lens is already oiled. She turns smooth as butter.'];
    f.oiled = true;
    return ['WREN: Oil on the gears… there. She turns without a grind now.'];
  }
  // Light the lamp with the cottage matches.
  if (hotspotId === 'crank' && itemId === 'matches') {
    if (!f.oiled) return ['WREN: Not yet — the gears grind dry. Aldous would have my hide. Oil her first.'];
    if (f.lit) return ['The lamp is already burning. The beam is sweeping the strait.'];
    f.lit = true;
    S.light = 'night';
    return [
      'The match catches. The lens wakes — and suddenly the whole strait is gold.',
      'WREN: She’s lit. Now the shutter, before the Meridian rounds the point.'
    ];
  }
  // Read the torn page at the window / shutter.
  if (hotspotId === 'window' && itemId === 'page') {
    if (!f.lit) return ['WREN: The pattern means nothing until the lamp is lit.'];
    if (f.signalled) return ['The Meridian is already turning away from the rocks.'];
    f.signalled = true;
    return [
      'WREN: Three short, one long… three short, one long…',
      'On the horizon, the Meridian’s lights swing — she is turning away from the rocks.'
    ];
  }
  return null;
}

// Use a hotspot with no item selected: the plain action for that spot.
function useHotspot(hotspot, S) {
  const f = S.flags;
  const id = hotspot.id;
  if (id === 'logbook') {
    S.logbookOpen = true;
    return null;
  }
  if (id === 'oilcan') {
    if (f.hasOilCan) return ['WREN: Already carrying the oil can. The lens is what needs it.'];
    f.hasOilCan = true;
    Inventory.add('oilcan');
    return ['WREN: The brass oil can. Half full — plenty for one lighting.'];
  }
  if (id === 'crank') {
    if (f.lit) return ['The lens turns, the beam sweeping the strait. The lamp is lit.'];
    if (!f.oiled) return ['WREN: The crank grinds — dry as a bone. It needs oil before it turns.'];
    return ['The lens is oiled and ready. It needs a flame — the cottage matches.'];
  }
  if (id === 'wireless') {
    return ['ALDOUS (wireless): ' + radioLine(S)];
  }
  if (id === 'window') {
    if (f.signalled) return ['The Meridian is turning away from the rocks, her lights swinging wide.'];
    if (f.lit) return ['The beam sweeps the strait. The Meridian is out there — and the rocks are between her and the point.'];
    return ['The strait, grey and rolling. The Meridian rounds the point at nine, and the light is dark.'];
  }
  if (id === 'stove') {
    if (!f.hasMatches) {
      f.hasMatches = true;
      Inventory.add('matches');
      return ['WREN: Matches on the shelf. Aldous keeps them dry in a tin — a keeper’s habit.'];
    }
    return ['The stove is banked low, the kettle steaming. Warmth, at least, is not in short supply.'];
  }
  if (id === 'cat') {
    if (f.fedCat) return ['Mabel purrs, full and pleased. The brass key still hangs on her collar — already taken.'];
    return ['Mabel stares at you, then at the sardine tin on the chart table, then back at you. The message is clear.'];
  }
  if (id === 'chest') {
    if (f.chestOpen) return ['The chest stands open. The oil can and the torn page are already in your pocket.'];
    return ['Locked. The lock is brass, old, and oiled — it wants a key, not a crowbar.'];
  }
  if (id === 'chart') {
    if (!f.hasSardines && !f.fedCat) {
      f.hasSardines = true;
      Inventory.add('sardines');
      return ['WREN: A tin of sardines on the chart table. Aldous always leaves one for Mabel.'];
    }
    return ['Charts of the strait, inked in Aldous’s hand. The rocks are marked in red, and the Meridian’s course in blue.'];
  }
  if (id === 'rope') {
    if (f.ropeTaken) return ['The rope is in your pocket now, coiled and ready.'];
    f.ropeTaken = true;
    Inventory.add('rope');
    return ['WREN: Good rope, dry and ready. Someone out there will need hauling in.'];
  }
  if (id === 'flares') {
    return ['Three red flares, dry in their box. Aldous’s last resort — the lamp is the first, and the lamp is lit.'];
  }
  if (id === 'boathouse') {
    if (f.metAldous) return ['The boathouse door. Inside: the skiff, the oars, and forty years of kept light — and the sign above it says it all.'];
    return ['The boathouse door. Inside: the skiff, the oars, and forty years of kept light.'];
  }
  if (id === 'boat') {
    if (f.metAldous) {
      return ['ALDOUS: Wren! Haul the rope when I call — and mind the lamp. She’s still burning, and so am I, lad.'];
    }
    return ['The rowboat, pulled up above the tide line. Aldous took her out at dusk — and never came back.'];
  }
  if (id === 'cliffdoor') {
    // Out to the cliff path. After the signal, dawn breaks as you step
    // out — and Aldous rows in. The ending plays here, not in a menu.
    S.scene = 'cliff';
    S.wrenX = 640;
    if (f.signalled && !f.metAldous) {
      S.light = 'dawn';
      f.metAldous = true;
      Dialogue.show('ALDOUS', [
        'Wren! Haul the rope when I call — and mind the lamp. She’s still burning, and so am I, lad.',
        'WREN: Aldous! You old fox — forty years, and you pick tonight to go for a row?'
      ]);
      return null;
    }
    if (f.signalled) S.light = 'dawn';
    else S.light = 'dusk';
    return null;
  }
  if (id === 'pathup') {
    S.scene = 'lamp';
    S.wrenX = 640;
    return null;
  }
  if (id === 'door') {
    S.scene = S.scene === 'lamp' ? 'cottage' : 'lamp';
    S.wrenX = 640;
    return null;
  }
  return null;
}
