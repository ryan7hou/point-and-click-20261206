// The three rooms and everything clickable in them: what each hotspot is,
// when it shows, what it says, and what it does. The puzzle chain is:
//   key (lamp room) -> cabinet (boiler room) -> crank
//   valve (boiler room) -> oil line open
//   oil can (study) -> fill the tank (lamp room, valve first)
//   pet the cat (study) -> matchbox
//   matchbox on the lens (oil first) -> lamp lit
//   crank on the lens, then turn it to the red buoy -> the ship is saved.

import { CAT_LINES, ITEMS, LOGBOOK_TEXT } from './data.js';
import { giveItem, hasItem, markSeen, say, takeItem } from './state.js';

/** The lens aims: 0 town, 1 open sea, 2 red buoy (correct), 3 rocks. */
export const LENS_AIMS = ['the town', 'the open sea', 'the red buoy', 'the rocks'];
export const CORRECT_AIM = 2;

export const SCENES = {
  lamp: { label: 'Lamp Room' },
  study: { label: 'Keeper’s Study' },
  boiler: { label: 'Boiler Room' },
};

/** Hotspot rectangles in the 1280x720 playfield. The renderer draws each object here. */
export const HOTSPOTS = {
  lamp: [
    { id: 'lens', label: 'Great Lens', rect: { x: 470, y: 130, w: 340, h: 330 } },
    { id: 'tank', label: 'Oil Tank', rect: { x: 80, y: 380, w: 190, h: 180 } },
    { id: 'fusebox', label: 'Fuse Box', rect: { x: 300, y: 170, w: 90, h: 120 } },
    { id: 'keyhook', label: 'Brass Key', rect: { x: 880, y: 290, w: 70, h: 80 }, visible: (s) => !s.flags.keyTaken },
    { id: 'window', label: 'Storm Window', rect: { x: 990, y: 50, w: 250, h: 280 } },
    { id: 'stairs', label: 'Stairs Down', rect: { x: 1080, y: 500, w: 160, h: 100 } },
  ],
  study: [
    { id: 'logbook', label: 'Logbook', rect: { x: 270, y: 428, w: 130, h: 42 } },
    { id: 'drawer', label: 'Desk Drawer', rect: { x: 380, y: 480, w: 110, h: 60 } },
    { id: 'shelf', label: 'Shelf', rect: { x: 1010, y: 170, w: 130, h: 100 }, visible: (s) => !s.flags.oilTaken },
    { id: 'cat', label: 'Grey Cat', rect: { x: 560, y: 500, w: 220, h: 100 } },
    { id: 'matchbox', label: 'Matchbox', rect: { x: 700, y: 560, w: 70, h: 40 }, visible: (s) => s.flags.catAwake && !s.flags.matchesTaken },
    { id: 'portrait', label: 'Portrait', rect: { x: 620, y: 110, w: 120, h: 190 } },
    { id: 'door', label: 'Boiler Room Door', rect: { x: 1150, y: 380, w: 110, h: 220 } },
    { id: 'stairs', label: 'Stairs Up', rect: { x: 40, y: 500, w: 150, h: 100 } },
  ],
  boiler: [
    { id: 'valve', label: 'Oil Valve', rect: { x: 600, y: 190, w: 130, h: 130 } },
    { id: 'cabinet', label: 'Old Cabinet', rect: { x: 950, y: 230, w: 200, h: 300 } },
    { id: 'coal', label: 'Coal Pile', rect: { x: 320, y: 510, w: 200, h: 90 } },
    { id: 'furnace', label: 'Furnace', rect: { x: 100, y: 300, w: 200, h: 260 } },
    { id: 'door', label: 'Door to the Study', rect: { x: 1080, y: 500, w: 160, h: 100 } },
  ],
};

export function visibleHotspots(state) {
  return HOTSPOTS[state.scene].filter((h) => (h.visible ? h.visible(state) : true));
}

export function hotspotAt(state, x, y) {
  // Where hotspots overlap (the matchbox under the cat), the smallest one
  // wins: it is the most specific thing the player meant to touch.
  let best = null;
  let bestArea = Infinity;
  for (const h of visibleHotspots(state)) {
    const inside = x >= h.rect.x && x <= h.rect.x + h.rect.w && y >= h.rect.y && y <= h.rect.y + h.rect.h;
    if (!inside) continue;
    const area = h.rect.w * h.rect.h;
    if (area < bestArea) {
      best = h;
      bestArea = area;
    }
  }
  return best;
}

/** The logbook's current page, following the player's progress. */
export function logbookText(state) {
  const f = state.flags;
  if (f.lampLit) return LOGBOOK_TEXT.lampLit;
  if (f.oilFilled) return LOGBOOK_TEXT.oilFilled;
  if (f.valveOpen) return LOGBOOK_TEXT.valveOpen;
  if (f.lampLit && f.lensAim === CORRECT_AIM) return LOGBOOK_TEXT.done;
  return LOGBOOK_TEXT.closed;
}

/** Has the player won? The lamp is lit and the beam finds the red buoy. */
export function hasWon(state) {
  return state.flags.lampLit && state.flags.lensAim === CORRECT_AIM;
}

function genericUse(state, itemId, label) {
  say(state, '', `The ${ITEMS[itemId].name.toLowerCase()} has no use on the ${label.toLowerCase()}.`);
}

/** Run a hotspot's interaction. `itemId` is the armed inventory item, or null. */
export function act(state, hotspotId, itemId) {
  const scene = state.scene;
  const key = `${scene}:${hotspotId}`;
  const f = state.flags;

  // --- travel ---
  if (hotspotId === 'stairs') {
    state.scene = scene === 'lamp' ? 'study' : 'lamp';
    state.player.x = scene === 'lamp' ? 200 : 1100;
    state.player.targetX = state.player.x;
    state.selected = null;
    say(state, '', scene === 'lamp' ? 'You take the stairs down to the keeper’s study.' : 'You climb back up to the lamp room.');
    return;
  }
  if (hotspotId === 'door') {
    state.scene = scene === 'study' ? 'boiler' : 'study';
    state.player.x = scene === 'study' ? 1100 : 200;
    state.player.targetX = state.player.x;
    state.selected = null;
    say(state, '', scene === 'study' ? 'The boiler room door groans open. Cold air, coal dust, and the smell of oil.' : 'You step back into the study.');
    return;
  }

  switch (key) {
    case 'lamp:lens': {
      if (itemId === 'crank') {
        if (f.crankFitted) { say(state, 'Wren', 'The crank is already fitted.'); return; }
        f.crankFitted = true;
        takeItem(state, 'crank');
        say(state, 'Wren', 'The crank fits the lens housing with a click. Now the lens can be turned.');
        return;
      }
      if (itemId === 'matchbox') {
        if (!f.oilFilled) { say(state, 'Cat', CAT_LINES.noOil); say(state, '', 'A match would do nothing — the tank is empty.'); return; }
        if (f.lampLit) { say(state, 'Wren', 'The lamp is already burning.'); return; }
        f.lampLit = true;
        say(state, '', 'The match catches! The lamp blooms into light — but the beam points at the town.');
        return;
      }
      if (itemId) { genericUse(state, itemId, 'great lens'); return; }
      if (!f.lampLit) {
        say(state, '', f.oilFilled ? 'The lens is cold, but the tank is full now. It only wants a spark.' : 'The great lens is cold and dark. The oil gauge reads empty.');
        return;
      }
      if (!f.crankFitted) { say(state, 'Wren', 'The lens housing is stiff — it will not turn by hand. Something is missing.'); return; }
      f.lensAim = (f.lensAim + 1) % LENS_AIMS.length;
      say(state, '', `The lens grinds around. The beam swings toward ${LENS_AIMS[f.lensAim]}.`);
      return;
    }
    case 'lamp:tank': {
      if (itemId === 'oilCan') {
        if (!f.valveOpen) { say(state, 'Wren', 'Nothing flows — the oil line is shut. The valve is down in the boiler room.'); return; }
        if (f.oilFilled) { say(state, 'Wren', 'The tank is already full.'); return; }
        f.oilFilled = true;
        takeItem(state, 'oilCan');
        say(state, '', 'You pour the last of the oil into the tank. The gauge climbs to FULL.');
        return;
      }
      if (itemId) { genericUse(state, itemId, 'oil tank'); return; }
      say(state, '', f.oilFilled ? 'The oil gauge reads FULL. The lamp has what it needs — all but a spark.' : 'The oil tank. The gauge reads EMPTY.');
      return;
    }
    case 'lamp:fusebox': {
      if (itemId) { genericUse(state, itemId, 'fuse box'); return; }
      say(state, '', 'The starter motor is dead — a burnt smell hangs around it. The old ways will have to do: oil and a match.');
      return;
    }
    case 'lamp:keyhook': {
      if (itemId) { genericUse(state, itemId, 'brass key'); return; }
      f.keyTaken = true;
      giveItem(state, 'brassKey');
      say(state, 'Wren', 'A heavy brass key. It fits the old cabinet down in the boiler room, if I had to guess.');
      return;
    }
    case 'lamp:window': {
      if (itemId) { genericUse(state, itemId, 'storm window'); return; }
      if (f.lampLit && f.lensAim === CORRECT_AIM) { say(state, '', 'Out on the black water, the ship’s lights are turning away from the rocks.'); return; }
      say(state, '', 'Rain hammers the glass. Out in the black water, a ship’s lights are coming closer to the rocks.');
      return;
    }
    case 'study:logbook': {
      if (itemId) { genericUse(state, itemId, 'logbook'); return; }
      f.logbookRead = true;
      if (!hasItem(state, 'logbook')) giveItem(state, 'logbook');
      say(state, 'Logbook', logbookText(state));
      return;
    }
    case 'study:drawer': {
      if (itemId) { genericUse(state, itemId, 'desk drawer'); return; }
      say(state, '', markSeen(state, 'drawer') ? 'The drawer is stuck fast. It rattles — something small is inside, and it is staying there tonight.' : 'Still stuck. Whatever is inside will keep.');
      return;
    }
    case 'study:shelf': {
      if (itemId) { genericUse(state, itemId, 'shelf'); return; }
      f.oilTaken = true;
      giveItem(state, 'oilCan');
      say(state, 'Wren', 'A dented tin oil can, still half full. Lamp oil — the lamp drinks nothing else.');
      return;
    }
    case 'study:cat': {
      if (itemId) { genericUse(state, itemId, 'grey cat'); return; }
      if (!f.catAwake) {
        f.catPetted = true;
        f.catAwake = true;
        say(state, 'Cat', CAT_LINES.wake);
        return;
      }
      say(state, 'Cat', markSeen(state, 'catPet') ? 'The cat purrs and butts its head against your hand. It has decided you may stay.' : 'Mrrp. The cat winds around your ankles, pleased with itself.');
      return;
    }
    case 'study:matchbox': {
      if (itemId) { genericUse(state, itemId, 'matchbox'); return; }
      f.matchesTaken = true;
      giveItem(state, 'matchbox');
      say(state, 'Wren', 'Under the cat: a box of long matches, kept dry in waxed paper. One spark is all the lamp needs.');
      return;
    }
    case 'study:portrait': {
      if (itemId) { genericUse(state, itemId, 'portrait'); return; }
      say(state, '', 'The old keeper, stern as the sea. The plaque reads: E. MARLOWE — KEEPER, 41 YEARS.');
      return;
    }
    case 'boiler:valve': {
      if (itemId) { genericUse(state, itemId, 'oil valve'); return; }
      if (f.valveOpen) { say(state, '', 'The valve is open. The oil line hums.'); return; }
      f.valveOpen = true;
      say(state, 'Wren', 'You haul the valve wheel around. Somewhere below, the oil line hums back to life.');
      return;
    }
    case 'boiler:cabinet': {
      if (itemId === 'brassKey') {
        if (f.cabinetOpen) { say(state, 'Wren', 'The cabinet is already open.'); return; }
        f.cabinetOpen = true;
        f.crankTaken = true;
        giveItem(state, 'crank');
        say(state, '', 'The key turns with a satisfying clunk. Inside the cabinet: a brass crank, oiled and waiting.');
        return;
      }
      if (itemId) { genericUse(state, itemId, 'old cabinet'); return; }
      say(state, '', f.cabinetOpen ? 'The cabinet stands open, empty now.' : 'Locked. The keyhole is old and brass — the lamp room key might fit.');
      return;
    }
    case 'boiler:coal': {
      if (itemId) { genericUse(state, itemId, 'coal pile'); return; }
      say(state, '', 'A heap of coal for the furnace. The furnace is cold tonight — the lamp runs on oil, not coal.');
      return;
    }
    case 'boiler:furnace': {
      if (itemId) { genericUse(state, itemId, 'furnace'); return; }
      say(state, '', 'The furnace is cold and dark. Not tonight’s problem.');
      return;
    }
    default: {
      if (itemId) { genericUse(state, itemId, 'that'); return; }
      say(state, '', 'Nothing happens.');
    }
  }
}
