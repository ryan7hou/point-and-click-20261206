// Mouse and keyboard: where the pointer is, what it hovers, what a click
// means. Clicking a hotspot walks Wren there first and then acts; clicking
// an inventory item arms it for use on a hotspot.

import { FIELD } from './config.js';
import { ITEMS } from './data.js';
import { hasItem, say } from './state.js';
import { act, hotspotAt } from './world.js';

/** Convert a pointer event on the canvas to playfield coordinates. */
export function toField(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

/** What the pointer is over right now, for the cursor and the tooltip. */
export function hoverAt(state, x, y) {
  if (y >= 660) {
    const index = Math.floor((x - 104) / 64);
    if (index >= 0 && index < state.inventory.length) return { inventory: state.inventory[index], x, y };
    return { x, y };
  }
  if (y >= 600) return { x, y };
  const hotspot = hotspotAt(state, x, y);
  return { hotspot: hotspot ?? null, scene: state.scene, x, y };
}

/**
 * Handle a click. Returns a pending action {hotspotId, itemId} for main.js to
 * run once Wren has walked there, or null when the click did something at once.
 */
export function clickAt(state, x, y, sounds) {
  state.clicks += 1;
  if (state.screen === 'title') return { start: true };
  if (state.screen === 'end') return { restart: true };
  // Inventory strip: arm or disarm an item.
  if (y >= 660) {
    const index = Math.floor((x - 104) / 64);
    if (index >= 0 && index < state.inventory.length) {
      const id = state.inventory[index];
      if (state.selected === id) {
        state.selected = null;
      } else {
        state.selected = id;
        say(state, '', ITEMS[id].blurb);
      }
      sounds.click();
      return null;
    }
    state.selected = null;
    return null;
  }
  if (y >= 600) return null;
  const hotspot = hotspotAt(state, x, y);
  if (!hotspot) {
    // Walking to empty floor: just move.
    state.player.targetX = Math.max(60, Math.min(FIELD.width - 60, x));
    state.player.face = state.player.targetX >= state.player.x ? 1 : -1;
    state.player.walking = true;
    state.selected = null;
    return null;
  }
  // Walk to the hotspot, then act on it (with the armed item, if any).
  state.player.targetX = Math.max(60, Math.min(FIELD.width - 60, hotspot.rect.x + hotspot.rect.w / 2));
  state.player.face = state.player.targetX >= state.player.x ? 1 : -1;
  state.player.walking = true;
  const itemId = state.selected;
  state.selected = null;
  sounds.step();
  return { hotspotId: hotspot.id, itemId };
}

/** Keyboard shortcuts: Esc disarms, 1-5 arm inventory items, M mutes, R restarts. */
export function keyDown(state, key, sounds, onRestart) {
  if (key === 'Escape') {
    state.selected = null;
    return;
  }
  if (key === 'm' || key === 'M') {
    sounds.toggleMute();
    return;
  }
  if ((key === 'r' || key === 'R') && state.screen === 'end') {
    onRestart();
    return;
  }
  if (state.screen !== 'play') return;
  const index = Number.parseInt(key, 10) - 1;
  if (index >= 0 && index < state.inventory.length) {
    const id = state.inventory[index];
    state.selected = state.selected === id ? null : id;
    if (state.selected) say(state, '', ITEMS[id].blurb);
  }
}

/** Run a pending action now that Wren has arrived. Returns true on a win. */
export function runPending(state, pending, sounds) {
  if (!pending) return false;
  const before = { ...state.flags };
  act(state, pending.hotspotId, pending.itemId);
  if (state.flags.lampLit && !before.lampLit) sounds.success();
  else if (state.flags.valveOpen && !before.valveOpen) sounds.success();
  else if (state.inventory.length > 0) sounds.pickup();
  return state.flags.lampLit && state.flags.lensAim === 2;
}

export { hasItem };
