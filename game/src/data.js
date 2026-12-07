// All the words in the game: story, dialogue, item text and the keeper's
// logbook. Nothing here is code the player runs; it is the script the scenes
// perform.

export const STORY = {
  title: 'The Last Light',
  subtitle: 'a point-and-click lighthouse mystery',
  intro: [
    'Gullrock Lighthouse. A storm is coming in off the sea, and the great lamp has gone dark.',
    'Somewhere out there a ship is feeling its way toward the rocks. You are Wren, the new keeper’s apprentice.',
    'Relight the lamp, and aim the beam at the red buoy — before the ship reaches the reef.',
  ],
  win: [
    'The beam swings out across the water and finds the red buoy — and beyond it, the ship.',
    'Its running lights dip twice in thanks, and it turns away from the rocks.',
    'The light is back. Gullrock keeps its watch tonight.',
  ],
};

export const ITEMS = {
  brassKey: {
    name: 'Brass Key',
    blurb: 'A heavy brass key, warm from the lamp room. It fits the old cabinet down in the boiler room.',
  },
  oilCan: {
    name: 'Oil Can',
    blurb: 'A dented tin oil can, still half full. Lamp oil — the lamp drinks nothing else.',
  },
  matchbox: {
    name: 'Matchbox',
    blurb: 'A box of long matches, kept dry in waxed paper. One spark is all the lamp needs.',
  },
  crank: {
    name: 'Brass Crank',
    blurb: 'A crank handle that fits the lens housing. With it, the great lens can be turned by hand.',
  },
  logbook: {
    name: 'Logbook',
    blurb: 'The keeper’s logbook. Its last entries are in a careful hand — and they keep changing as you work.',
  },
};

export const LOGBOOK_TEXT = {
  closed:
    'The keeper’s logbook lies open on the desk. The last entry reads: “Valve, then oil, then a spark. The beam must find the red buoy — never the town.”',
  valveOpen:
    'The logbook’s margin, in your own hand now: “Valve open. The oil line is humming again.”',
  oilFilled:
    'Your note under the keeper’s: “Tank full. The lamp has oil — it only wants a spark now.”',
  lampLit:
    'Your note: “The lamp is lit! But the beam points at the town. The lens must be turned to the red buoy.”',
  done:
    'Your final note: “Beam on the buoy. Ship safe. The light is back — Gullrock keeps its watch.”',
};

/** The cat’s lines. The cat remembers whether you petted it, and where you are. */
export const CAT_LINES = {
  asleep: 'A grey cat sleeps curled on the rug, on top of something small and rectangular.',
  wake:
    'The cat stretches, blinks at you, and pads over to wind around your ankles. It has decided you may stay.',
  followLamp:
    'Mrrp! The cat trots in after you and sits by the lens, tail curled neatly around its paws.',
  hintLens:
    'The cat bats at the lens housing with one paw, then looks pointedly out at the sea. It wants the light to move.',
  hintTank: 'The cat sniffs the oil tank and sneezes. It smells of lamp oil — a good sign.',
  noOil: 'The cat gives you a look that says, very clearly: no oil, no fire.',
};

export const OBJECTIVE = 'Relight the lamp and aim the beam at the red buoy.';
