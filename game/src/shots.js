// The screenshot scenes behind ?shot=play|start|boiler|end. Each one sets the
// real game state to a moment a short play-through really reaches — the same
// flags, inventory and dialogue a player would have there — and renders one
// fixed frame, so the same shot always looks the same.

import { CAT_LINES } from './data.js';
import { freshState, giveItem, say } from './state.js';

/** Build the staged state for a shot name; any other name is the start scene. */
export function stageShot(name) {
  const state = freshState();
  state.screen = 'play';
  state.elapsed = 0;
  if (name === 'play') {
    state.scene = 'study';
    state.flags.keyTaken = true;
    state.flags.oilTaken = true;
    state.flags.catAwake = true;
    state.flags.catPetted = true;
    state.flags.matchesTaken = true;
    giveItem(state, 'brassKey');
    giveItem(state, 'oilCan');
    giveItem(state, 'matchbox');
    // Stand left of the rug so the cat reads clearly beside Wren.
    state.player.x = 420;
    state.player.targetX = 420;
    say(state, 'Cat', 'The cat purrs and butts its head against your hand. It has decided you may stay.');
    state.shotGlow = ['logbook', 'cat', 'shelf'];
    return state;
  }
  if (name === 'boiler') {
    state.scene = 'boiler';
    state.flags.keyTaken = true;
    state.flags.oilTaken = true;
    state.flags.catAwake = true;
    state.flags.catPetted = true;
    state.flags.matchesTaken = true;
    state.flags.valveOpen = true;
    state.flags.cabinetOpen = true;
    state.flags.crankTaken = true;
    giveItem(state, 'brassKey');
    giveItem(state, 'oilCan');
    giveItem(state, 'matchbox');
    giveItem(state, 'crank');
    state.player.x = 640;
    state.player.targetX = 640;
    say(state, 'Wren', 'You haul the valve wheel around. Somewhere below, the oil line hums back to life.');
    state.shotGlow = ['valve', 'cabinet', 'furnace'];
    return state;
  }
  if (name === 'end') {
    state.screen = 'end';
    state.scene = 'lamp';
    state.flags.keyTaken = true;
    state.flags.oilTaken = true;
    state.flags.catAwake = true;
    state.flags.catPetted = true;
    state.flags.matchesTaken = true;
    state.flags.valveOpen = true;
    state.flags.cabinetOpen = true;
    state.flags.crankTaken = true;
    state.flags.oilFilled = true;
    state.flags.lampLit = true;
    state.flags.lensAim = 2;
    state.flags.crankFitted = true;
    giveItem(state, 'brassKey');
    giveItem(state, 'matchbox');
    giveItem(state, 'crank');
    giveItem(state, 'logbook');
    state.player.x = 640;
    state.player.targetX = 640;
    state.finishSeconds = 317;
    state.clicks = 24;
    say(state, '', 'The beam swings out across the water and finds the red buoy — and beyond it, the ship.');
    state.shotGlow = ['lens', 'window'];
    return state;
  }
  // start: the lamp room, just after taking the brass key.
  state.scene = 'lamp';
  state.flags.keyTaken = true;
  giveItem(state, 'brassKey');
  state.player.x = 640;
  state.player.targetX = 640;
  say(state, '', 'The great lens is cold and dark. The oil gauge reads empty.');
  state.shotGlow = ['lens', 'tank', 'window'];
  return state;
}

export { CAT_LINES };
