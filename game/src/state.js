// The game's memory: where the player is, what they carry, what has happened,
// and what the cat remembers. The world reads this; the renderer draws it.

/** A fresh game, exactly as a new player finds it. */
export function freshState() {
  return {
    screen: 'title', // title | play | end
    scene: 'lamp', // lamp | study | boiler
    player: { x: 640, y: 560, targetX: 640, walking: false, face: 1 },
    inventory: [], // item ids, in the order they were taken
    selected: null, // the inventory item armed for use, or null
    flags: {
      valveOpen: false,
      oilFilled: false,
      catPetted: false,
      catAwake: false,
      lampLit: false,
      lensAim: 0, // 0 town, 1 sea, 2 red buoy (correct), 3 rocks
      crankFitted: false,
      cabinetOpen: false,
      logbookRead: false,
      keyTaken: false,
      oilTaken: false,
      matchesTaken: false,
      crankTaken: false,
    },
    // The dialogue line on screen, and the queue behind it.
    dialogue: { speaker: '', text: '' },
    queue: [],
    // What the player has examined, for lines that change on a second look.
    seen: {},
    elapsed: 0,
    clicks: 0,
    startedAt: 0,
    finishSeconds: 0,
    rainSeed: 1234,
  };
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function giveItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

export function takeItem(state, id) {
  const at = state.inventory.indexOf(id);
  if (at >= 0) state.inventory.splice(at, 1);
}

/** Show a line now, pushing the old one into the queue behind it. */
export function say(state, speaker, text) {
  if (state.dialogue.text) state.queue.push({ speaker: state.dialogue.speaker, text: state.dialogue.text });
  state.dialogue = { speaker, text };
}

/** The next queued line, or null when the queue is empty. */
export function nextLine(state) {
  const line = state.queue.shift();
  if (line) state.dialogue = line;
  return line ?? null;
}

/** Mark a thing examined and say whether it was the first time. */
export function markSeen(state, key) {
  const first = !state.seen[key];
  state.seen[key] = (state.seen[key] ?? 0) + 1;
  return first;
}
