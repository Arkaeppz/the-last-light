// puzzles.js — the story chain. Every puzzle is solved from the story, never
// by combining everything with everything: feed the cat for her key, the key
// for the chest, the chest for oil and the torn page, oil before flame, the
// page for the signal pattern, the signal for the dawn.

import { radioLine, logbookLines, ENDING } from './dialogue.js';

const W = (text) => ({ who: 'Wren', text });
const A = (text) => ({ who: 'Aldous \u2014 wireless', text });

export function interact(S, id, fx) {
  const f = S.flags;
  switch (id) {
    case 'door_cottage': fx.goto('cottage'); return;
    case 'door_lamp': fx.goto('lamp'); return;
    case 'door_cliff': fx.goto('cliff'); return;
    case 'path': fx.goto('cottage'); return;

    case 'logbook': fx.say(logbookLines(S)); return;
    case 'wireless': fx.sfx('crackle'); fx.say(radioLine(S)); return;
    case 'window':
      if (f.signaled) fx.say([W("The Meridian is past the shoal and making for open water. Safe. She's safe.")]);
      else if (S.phase === 'night') fx.say([W("There — her lights, rounding the point. Closer to the rocks than she knows.")]);
      else fx.say([W("Grey sea, rising wind, and a ship's lights far off. The Meridian. She'll be on the point by nine.")]);
      return;

    case 'fishtin':
      if (S.inv.includes('fish')) fx.say([W("One tin is enough. Mabel eats better than I do.")]);
      else { fx.give('fish'); fx.sfx('pickup'); fx.say([W("A tin of fish from the pantry shelf. Somebody in this station eats before I do, if she has anything to say about it.")]); }
      return;

    case 'cat':
      if (!f.fedCat) {
        if (S.inv.includes('fish')) {
          f.fedCat = true; fx.take('fish'); fx.sfx('cat');
          fx.say([W("There you are, your ladyship. Fish first, questions later — the Aldous rule, I expect."),
                  A("You fed Mabel first. Heh. She runs this station, not me.")]);
        } else fx.say([W("Mabel, the station cat, sits on the chart like she owns the latitude. Something glints on her collar — but she won't be handled hungry.")]);
      } else if (!f.hasKey) {
        f.hasKey = true; fx.give('key'); fx.sfx('pickup');
        fx.say([W("Purring like a dynamo — and look at this. A brass key on her collar. The keeper's safe-deposit, forty years on duty.")]);
      } else fx.say([W("Mabel approves of the new management. Provisionally.")]);
      return;

    case 'chest':
      if (f.chestOpen) fx.say([W("The sea chest: oil can, the torn log page, a spare wick, and forty years of tide tables. Everything a keeper is, in a box.")]);
      else if (f.hasKey) {
        f.chestOpen = true; fx.give('oil'); fx.give('page'); fx.sfx('unlock');
        fx.say([W("The brass key turns like it was oiled yesterday. Inside: a can of lamp oil — and a page, torn from the logbook and folded twice."),
                W("Whatever Aldous couldn't leave in the log, he left here. I'll read it when the lamp's seen to.")]);
      } else fx.say([W("A keeper's sea chest, locked hard. No forcing it — whatever's inside has waited this long.")]);
      return;

    case 'chart':
      fx.say([W("The chart of Meridian Shoal, corrected in Aldous's hand every year since before I was born. The rocks are marked in red. So is the safe water — a keeper's whole argument with the sea.")]);
      return;

    case 'matches':
      if (f.tookMatches) fx.say([W("The dry shelf. I have what I need.")]);
      else { f.tookMatches = true; fx.give('matches'); fx.sfx('pickup'); fx.say([W("One box of matches, kept dry by the stove. A lighthouse runs on small certainties like that.")]); }
      return;

    case 'stove':
      fx.say([S.phase === 'dusk'
        ? W("The stove's still warm. Aldous didn't leave long before I came — or Mabel's been keeping it up. I wouldn't put it past her.")
        : W("The kettle's coming up to it. Tea after the light, Wren. Light first.")]);
      return;

    case 'lens':
      if (!f.oiled) {
        if (S.inv.includes('oil')) {
          f.oiled = true; fx.take('oil'); fx.sfx('pickup');
          fx.say([W("Oil on the gear, oil on the bearing, a keeper's patience in every tooth of it. She'll turn sweet now."),
                  A("Oiled her before you cranked — good. Most lads strip the gear.")]);
        } else fx.say([W("The great lens, dark. Her turning gear is bone dry — crank her now and I'd strip forty years of brass. She wants oil before anything.")]);
      } else if (!f.lit) {
        if (S.inv.includes('matches')) {
          f.lit = true; S.phase = 'night'; fx.sfx('hum');
          fx.say([W("The wick takes. The lens wakes up ring by ring — and there it goes, out over the strait. The light is lit."),
                  A("There she burns. I can see her from the rocks, Wren. I can see her.")]);
        } else fx.say([W("Oiled and ready — but a lamp is a promise until there's a flame. I need matches.")]);
      } else fx.say([W("She burns steady, turning on her oiled gear, throwing her light clear past the shoal. Beautiful, and entirely Aldous's doing.")]);
      return;

    case 'crank':
      if (!f.oiled) { fx.sfx('crackle'); fx.say([W("The crank won't budge — and the wireless crackles in my head: don't crank her dry. Oil first.")]); }
      else if (!f.lit) fx.say([W("The crank turns sweet and silent now. The lens creeps round, dark as a held breath.")]);
      else fx.say([W("One turn of the crank and the lens answers at once. Oiled machinery is a kind of honesty.")]);
      return;

    case 'shutter':
      if (!f.lit) fx.say([W("The signal shutter. A dark lamp has nothing to say — light her first.")]);
      else if (!f.pageRead) fx.say([W("I could work the shutter all night and say nothing. The pattern was on the torn page. Read it first.")]);
      else if (!f.signaled) {
        f.signaled = true; S.phase = 'dawn'; fx.sfx('signal');
        fx.say([W("Three short — one long. The shutter eats the beam and throws it back, eats it and throws it back. Out on the water, the Meridian's lights swing — she's turning. She's turning away from the rocks."),
                A("That's her, lad. You read my page right. Coming in on the dawn tide — stand by the boathouse, Wren.")]);
      } else fx.say([W("The Meridian is past the shoal. The shutter can rest.")]);
      return;

    case 'readpage':
      if (!f.pageRead) {
        f.pageRead = true;
        fx.say([{ who: 'Torn page', text: "'If I don't come back to this page: the signal for the shoal is three short, one long, worked on the shutter. And Wren — the wireless in the boathouse reaches the tower set. Forgive the static. — A.'" },
                W("He wrote himself a rescue and left it in a chest. Right. Three short, one long.")]);
      } else fx.say([{ who: 'Torn page', text: "'Three short, one long, worked on the shutter.' I've got it by heart now." }]);
      return;

    case 'boathouse':
      if (S.phase === 'dawn') fx.say([W("The boathouse door stands open. Inside: oars, oilskins, and a wireless set with its battery flat — the other end of Aldous's voice.")]);
      else fx.say([W("The boathouse. Barred from inside, which is a strange thing for an empty building. Something scratched at the wireless all evening — or someone.")]);
      return;

    case 'rocks':
      if (S.phase === 'dawn') fx.say([W("The signal rocks, bare in the morning. A split oar, a gull, and the whole story told in wrack and foam.")]);
      else fx.say([W("The signal rocks. At low water a man could stand there. At this tide, he'd be standing in the sea — with a very good reason, or none.")]);
      return;

    case 'rope':
      if (S.phase === 'dawn' && !f.metAldous) fx.say([W("The rope's ready to haul his boat the last few yards. Hail him first — a keeper likes to be announced.")]);
      else fx.say([W("Good hemp, tarred against the weather. Everything on this station is kept like it matters, because it does.")]);
      return;

    case 'aldous':
      if (!f.metAldous) {
        f.metAldous = true; S.pendingFinish = true; fx.sfx('bell');
        fx.say(ENDING);
      } else fx.say([W("Aldous is already telling Mabel the whole story. She is pretending she knew it all along.")]);
      return;
  }
}
