// Boot and the game loop. A normal visit plays the game; ?shot=<name> stages
// one fixed frame for a screenshot instead, with no animation loop.

import { FIELD, WALK } from './config.js';
import { makeSounds } from './audio.js';
import { clickAt, hoverAt, keyDown, runPending, toField } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { freshState, say } from './state.js';
import { hasWon } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const sounds = makeSounds();

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

function announce(state) {
  const d = state.dialogue;
  status.textContent = d.speaker ? `${d.speaker}: ${d.text}` : d.text;
}

if (shot) {
  // Screenshot mode: one deterministic frame, no loop, no input.
  const state = stageShot(shot);
  resize();
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  draw(ctx, state, 0, null);
  announce(state);
} else {
  let state = freshState();
  let hover = null;
  let pending = null;
  let last = performance.now();

  function restart() {
    state = freshState();
    pending = null;
    say(state, '', 'Gullrock Lighthouse. The lamp has gone dark, and a ship is coming toward the rocks.');
  }

  function start() {
    state.screen = 'play';
    state.startedAt = performance.now();
    say(state, '', 'The great lens is cold and dark. The oil gauge reads empty.');
    sounds.click();
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event, canvas);
    hover = hoverAt(state, p.x, p.y);
    canvas.style.cursor = hover.hotspot || hover.inventory ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event, canvas);
    if (state.screen === 'title') { start(); announce(state); return; }
    if (state.screen === 'end') { restart(); announce(state); return; }
    const result = clickAt(state, p.x, p.y, sounds);
    if (result && result.hotspotId) pending = result;
    announce(state);
  });
  window.addEventListener('keydown', (event) => {
    keyDown(state, event.key, sounds, restart);
    announce(state);
  });

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state.screen === 'play') {
      state.elapsed += dt;
      const p = state.player;
      if (p.walking) {
        const step = WALK.speed * dt;
        const dx = p.targetX - p.x;
        if (Math.abs(dx) <= Math.max(step, WALK.arrive)) {
          p.x = p.targetX;
          p.walking = false;
          if (pending) {
            const won = runPending(state, pending, sounds);
            pending = null;
            announce(state);
            if (won) {
              state.screen = 'end';
              state.finishSeconds = state.elapsed;
              sounds.success();
            }
          }
        } else {
          p.x += Math.sign(dx) * step;
          p.face = Math.sign(dx);
        }
      }
    }
    const scale = canvas.width / FIELD.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw(ctx, state, now / 1000, hover);
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  draw(ctx, state, 0, null);
  requestAnimationFrame(frame);
}

export { hasWon };
