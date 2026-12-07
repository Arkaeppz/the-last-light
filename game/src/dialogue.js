// dialogue.js — every spoken line in the game. Aldous, the missing keeper, is
// present from the first minute as a voice on the wireless, and what he says
// depends on what the player has already done: the radio is the game's memory.

export const HOOK = [
  { who: 'Wren', text: "The light's dark, the Meridian rounds the point at nine \u2014 and Aldous never misses a lighting. Not once in forty years." },
  { who: 'Wren', text: "So I climb his tower, I keep his light, and I find out where a keeper goes when he vanishes. Starting with this room." },
];

export function radioLine(S) {
  const f = S.flags;
  const head = { who: 'Aldous \u2014 wireless', text: '*crackle* \u2026' };
  if (f.signaled) return [head,
    { who: 'Aldous \u2014 wireless', text: "That's her turning, Wren. You kept my light. I'm rowing in now \u2014 put the kettle on, and mind Mabel gets her share." }];
  if (f.lit && f.pageRead) return [head,
    { who: 'Aldous \u2014 wireless', text: "You've read my page and the lamp's burning. Work the shutter when she's abeam \u2014 three short, one long. She'll know the rocks by it." }];
  if (f.lit) return [head,
    { who: 'Aldous \u2014 wireless', text: "There she burns. I can see her from the rocks. Now the page, Wren \u2014 the torn one. Three short, one long, or the Meridian won't know rock from water." }];
  if (f.oiled) return [head,
    { who: 'Aldous \u2014 wireless', text: "Oiled her before you cranked \u2014 good. Most lads strip the gear and call it the lamp's fault. A match next, if you've a dry one." }];
  if (f.chestOpen) return [head,
    { who: 'Aldous \u2014 wireless', text: "You found the chest, then. Oil first, lad. Then the flame. Never the other way round \u2014 a dry lens cracks, and a cracked lens lights nothing." }];
  if (f.hasKey) return [head,
    { who: 'Aldous \u2014 wireless', text: "Found her key, did you? The chest's by the chart table \u2014 my whole life in a box, and Mabel standing guard over it forty years." }];
  if (f.fedCat) return [head,
    { who: 'Aldous \u2014 wireless', text: "You fed Mabel first. Heh. She runs this station, not me. Mind her collar, Wren \u2014 she carries more than fleas." }];
  return [head,
    { who: 'Aldous \u2014 wireless', text: "\u2026that you, Wren? Then listen \u2014 don't crank her dry. And whatever you do, feed the cat before you touch my chest. *crackle*" }];
}

export function logbookLines(S) {
  const f = S.flags;
  const lines = [
    { who: 'Logbook', text: "'THE LAST LIGHT \u2014 station log, Keeper A. Aldous.' Forty years of entries, every one in the same steady hand." },
  ];
  if (f.signaled) lines.push({ who: 'Logbook', text: "The last entry, finished now in Wren's hand: 'Light kept. Ship warned. Keeper home by dawn.'" });
  else if (f.lit) lines.push({ who: 'Logbook', text: "The last entry breaks off mid-line: 'Lamp lit at dusk, wind rising, Meridian due at nine. If I don't come back to this page\u2014' The page after it is torn out." });
  else lines.push({ who: 'Logbook', text: "The last entry breaks off mid-line: 'Wind rising. Meridian due at nine. If I don't come back to this page\u2014' The page after it is torn out." });
  if (f.pageRead) lines.push({ who: 'Wren', text: "And now I know what was on the torn page. The book reads different when you hold its ending in your pocket." });
  return lines;
}

export const ENDING = [
  { who: 'Aldous', text: "Caught the ebb on the signal rocks with a split oar and a dead set \u2014 the boathouse wireless barely reached. You heard the rest." },
  { who: 'Aldous', text: "Forty years I kept this light, and the one night I can't climb to it, it burns anyway. That's what a relief keeper is, Wren. That's the whole job." },
  { who: 'Wren', text: "The Meridian passed safe at dawn. The light kept. Somebody write that in the log." },
];
