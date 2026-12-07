// Everything the player sees, painted on one canvas: the three rooms, the
// storm outside, Wren, the cat, the lamp's beam, and the HUD — dialogue,
// inventory, objective. All art is drawn in code; there are no image files.

import { FIELD, FONT_SERIF, FONT_UI, PALETTE } from './config.js';
import { ITEMS, OBJECTIVE, STORY } from './data.js';
import { HOTSPOTS, LENS_AIMS, visibleHotspots } from './world.js';

/** Deterministic pseudo-random from two integers (for rain and grain). */
function hash2(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** The beam's angle for each lens aim (radians; 0 is right, positive is down). */
const BEAM_ANGLE = [Math.PI, 0.28, 0.06, 0.62];

/** Draw the stormy sea and the ship inside the window rectangle. */
function drawWindow(ctx, state, time) {
  const r = HOTSPOTS.lamp.find((h) => h.id === 'window').rect;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(r.x + 40, r.y);
  ctx.lineTo(r.x + r.w - 40, r.y);
  ctx.quadraticCurveTo(r.x + r.w, r.y + 30, r.x + r.w, r.y + 60);
  ctx.lineTo(r.x + r.w, r.y + r.h);
  ctx.lineTo(r.x, r.y + r.h);
  ctx.lineTo(r.x, r.y + 60);
  ctx.quadraticCurveTo(r.x, r.y + 30, r.x + 40, r.y);
  ctx.closePath();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  sky.addColorStop(0, '#1c2739');
  sky.addColorStop(0.55, '#2c3d55');
  sky.addColorStop(0.55, PALETTE.sea);
  sky.addColorStop(1, PALETTE.seaDark);
  ctx.fillStyle = sky;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  // Rain streaks outside, deterministic in time.
  ctx.strokeStyle = 'rgba(200, 220, 240, 0.35)';
  ctx.lineWidth = 1;
  const frame = Math.floor(time * 2);
  for (let i = 0; i < 42; i += 1) {
    const x = r.x + hash2(i, 7) * r.w;
    const y = r.y + ((hash2(i, 11) + frame * 0.35 + i * 0.13) % 1) * r.h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 14);
    ctx.stroke();
  }
  // Waves.
  ctx.strokeStyle = 'rgba(160, 200, 230, 0.5)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const y = r.y + r.h * 0.62 + row * 22;
    ctx.beginPath();
    for (let x = r.x; x <= r.x + r.w; x += 12) {
      const yy = y + Math.sin(x * 0.05 + time * 2 + row * 2) * 4;
      if (x === r.x) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // The red buoy.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(r.x + r.w * 0.62, r.y + r.h * 0.66, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e85d3d';
  ctx.fillRect(r.x + r.w * 0.62 - 2, r.y + r.h * 0.66 - 16, 4, 12);
  // The ship, closer to the rocks each moment until the lamp is lit.
  const shipX = r.x + r.w * 0.3 + (state.flags.lampLit ? 0 : Math.min(40, state.elapsed * 0.4));
  const lit = state.flags.lampLit && state.flags.lensAim === 2;
  ctx.fillStyle = lit ? '#d8c9a3' : '#0c1420';
  ctx.beginPath();
  ctx.moveTo(shipX - 34, r.y + r.h * 0.72);
  ctx.lineTo(shipX + 34, r.y + r.h * 0.72);
  ctx.lineTo(shipX + 24, r.y + r.h * 0.8);
  ctx.lineTo(shipX - 24, r.y + r.h * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(shipX - 8, r.y + r.h * 0.72 - 26, 4, 26);
  ctx.fillRect(shipX + 4, r.y + r.h * 0.72 - 18, 4, 18);
  if (lit) {
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(shipX, r.y + r.h * 0.72 - 30, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Window frame and mullions.
  ctx.restore();
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(r.x + 40, r.y);
  ctx.lineTo(r.x + r.w - 40, r.y);
  ctx.quadraticCurveTo(r.x + r.w, r.y + 30, r.x + r.w, r.y + 60);
  ctx.lineTo(r.x + r.w, r.y + r.h);
  ctx.lineTo(r.x, r.y + r.h);
  ctx.lineTo(r.x, r.y + 60);
  ctx.quadraticCurveTo(r.x, r.y + 30, r.x + 40, r.y);
  ctx.closePath();
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(r.x + r.w / 2, r.y + 10);
  ctx.lineTo(r.x + r.w / 2, r.y + r.h);
  ctx.moveTo(r.x, r.y + r.h * 0.55);
  ctx.lineTo(r.x + r.w, r.y + r.h * 0.55);
  ctx.stroke();
}

function drawLens(ctx, state, time) {
  const r = HOTSPOTS.lamp.find((h) => h.id === 'lens').rect;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + 20;
  const lit = state.flags.lampLit;
  // Pedestal.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(cx - 26, cy + 90, 52, 70);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(cx - 60, cy + 80, 120, 16);
  // Brass housing ring.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.fill();
  // Glass facets.
  const glow = lit ? 0.85 + Math.sin(time * 3) * 0.1 : 0.12;
  ctx.fillStyle = lit ? `rgba(255, 214, 106, ${glow})` : '#233340';
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 88, cy + Math.sin(a) * 88);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(cx, cy, 55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.stroke();
  // The beam, when lit.
  if (lit) {
    const angle = BEAM_ANGLE[state.flags.lensAim];
    const spread = 0.16;
    const len = 640;
    const grad = ctx.createLinearGradient(cx, cy, cx + Math.cos(angle) * len, cy + Math.sin(angle) * len);
    grad.addColorStop(0, 'rgba(255, 214, 106, 0.5)');
    grad.addColorStop(1, 'rgba(255, 214, 106, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, len, angle - spread, angle + spread);
    ctx.closePath();
    ctx.fill();
    // Aim marker: where the beam is pointing (hidden on the end screen,
    // where the win text sits in the same place).
    if (state.screen !== 'end') {
      ctx.fillStyle = 'rgba(255, 214, 106, 0.9)';
      ctx.font = `600 15px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.fillText(`aimed at ${LENS_AIMS[state.flags.lensAim]}`, cx + 130, cy - 118);
    }
  }
}

function drawTank(ctx, state) {
  const r = HOTSPOTS.lamp.find((h) => h.id === 'tank').rect;
  ctx.fillStyle = '#2a2f3a';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Gauge.
  ctx.fillStyle = '#10131a';
  ctx.beginPath();
  ctx.arc(r.x + r.w / 2, r.y + 46, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  const full = state.flags.oilFilled;
  const angle = full ? -Math.PI * 0.25 : Math.PI * 1.25;
  ctx.strokeStyle = full ? '#7fd08a' : '#e85d3d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(r.x + r.w / 2, r.y + 46);
  ctx.lineTo(r.x + r.w / 2 + Math.cos(angle) * 22, r.y + 46 + Math.sin(angle) * 22);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 13px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText(full ? 'FULL' : 'EMPTY', r.x + r.w / 2, r.y + 100);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `13px ${FONT_UI}`;
  ctx.fillText('OIL TANK', r.x + r.w / 2, r.y + 130);
}

function drawRoomShell(ctx, floorY) {
  ctx.fillStyle = PALETTE.wallStone;
  ctx.fillRect(0, 44, FIELD.width, floorY - 44);
  ctx.fillStyle = PALETTE.wallStoneDark;
  for (let x = 0; x < FIELD.width; x += 96) {
    ctx.fillRect(x, 44, 2, floorY - 44);
  }
  ctx.fillStyle = PALETTE.floorWood;
  ctx.fillRect(0, floorY, FIELD.width, 600 - floorY);
  ctx.fillStyle = PALETTE.floorWoodDark;
  for (let y = floorY + 18; y < 600; y += 26) ctx.fillRect(0, y, FIELD.width, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, floorY - 6, FIELD.width, 6);
}

function drawLampRoom(ctx, state, time, hover) {
  drawRoomShell(ctx, 520);
  drawWindow(ctx, state, time);
  drawLens(ctx, state, time);
  drawTank(ctx, state);
  // Fuse box.
  const fb = HOTSPOTS.lamp.find((h) => h.id === 'fusebox').rect;
  ctx.fillStyle = '#3d4452';
  roundRect(ctx, fb.x, fb.y, fb.w, fb.h, 6);
  ctx.fill();
  ctx.strokeStyle = '#20242e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e85d3d';
  ctx.beginPath();
  ctx.arc(fb.x + fb.w / 2, fb.y + 26, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `11px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText('FUSE', fb.x + fb.w / 2, fb.y + 70);
  ctx.fillText('DEAD', fb.x + fb.w / 2, fb.y + 88);
  // Brass key on its hook.
  if (!state.flags.keyTaken) {
    const k = HOTSPOTS.lamp.find((h) => h.id === 'keyhook').rect;
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(k.x + k.w / 2, k.y + 22, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(k.x + k.w / 2, k.y + 32);
    ctx.lineTo(k.x + k.w / 2, k.y + 58);
    ctx.moveTo(k.x + k.w / 2, k.y + 48);
    ctx.lineTo(k.x + k.w / 2 + 12, k.y + 48);
    ctx.moveTo(k.x + k.w / 2, k.y + 58);
    ctx.lineTo(k.x + k.w / 2 + 12, k.y + 58);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(k.x + k.w / 2 - 4, k.y + 6, 8, 8);
  }
  // Stairs down.
  const st = HOTSPOTS.lamp.find((h) => h.id === 'stairs').rect;
  ctx.fillStyle = '#241a12';
  ctx.fillRect(st.x, st.y, st.w, st.h);
  ctx.fillStyle = PALETTE.floorWood;
  for (let i = 0; i < 4; i += 1) ctx.fillRect(st.x + 10, st.y + 12 + i * 22, st.w - 20, 8);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText('▼ stairs', st.x + st.w / 2, st.y + st.h - 6);
  drawHotspotGlows(ctx, state, hover, 'lamp');
}

function drawStudy(ctx, state, time, hover) {
  drawRoomShell(ctx, 520);
  // Portrait of the old keeper.
  const p = HOTSPOTS.study.find((h) => h.id === 'portrait').rect;
  ctx.fillStyle = '#5a4a2f';
  ctx.fillRect(p.x - 6, p.y - 6, p.w + 12, p.h + 12);
  ctx.fillStyle = '#22303f';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#c9b18a';
  ctx.beginPath();
  ctx.arc(p.x + p.w / 2, p.y + 62, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e4a3f';
  ctx.beginPath();
  ctx.moveTo(p.x + p.w / 2 - 34, p.y + p.h);
  ctx.lineTo(p.x + p.w / 2 - 20, p.y + 96);
  ctx.lineTo(p.x + p.w / 2 + 20, p.y + 96);
  ctx.lineTo(p.x + p.w / 2 + 34, p.y + p.h);
  ctx.closePath();
  ctx.fill();
  // Shelf with the oil can.
  const sh = HOTSPOTS.study.find((h) => h.id === 'shelf').rect;
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(sh.x - 20, sh.y + sh.h - 8, sh.w + 40, 10);
  if (!state.flags.oilTaken) {
    ctx.fillStyle = '#7d838d';
    ctx.beginPath();
    ctx.moveTo(sh.x + 20, sh.y + sh.h - 8);
    ctx.lineTo(sh.x + 30, sh.y + 30);
    ctx.lineTo(sh.x + 90, sh.y + 30);
    ctx.lineTo(sh.x + 100, sh.y + sh.h - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a6068';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sh.x + 90, sh.y + 34);
    ctx.lineTo(sh.x + 118, sh.y + 10);
    ctx.stroke();
  }
  // Desk and logbook.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(140, 470, 460, 22);
  ctx.fillStyle = '#3a2818';
  ctx.fillRect(150, 492, 18, 68);
  ctx.fillRect(572, 492, 18, 68);
  const lb = HOTSPOTS.study.find((h) => h.id === 'logbook').rect;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(lb.x, lb.y, lb.w, lb.h);
  ctx.fillStyle = PALETTE.paperDark;
  for (let i = 0; i < 3; i += 1) ctx.fillRect(lb.x + 10, lb.y + 12 + i * 14, lb.w - 20, 2);
  ctx.strokeStyle = '#6b5a3a';
  ctx.lineWidth = 2;
  ctx.strokeRect(lb.x, lb.y, lb.w, lb.h);
  // Drawer.
  const dr = HOTSPOTS.study.find((h) => h.id === 'drawer').rect;
  ctx.fillStyle = '#54371f';
  ctx.fillRect(dr.x, dr.y, dr.w, dr.h);
  ctx.strokeStyle = '#2a1c0f';
  ctx.lineWidth = 2;
  ctx.strokeRect(dr.x, dr.y, dr.w, dr.h);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(dr.x + dr.w / 2, dr.y + dr.h / 2, 6, 0, Math.PI * 2);
  ctx.fill();
  // Rug, cat, matchbox.
  ctx.fillStyle = '#5a2e2e';
  ctx.beginPath();
  ctx.ellipse(670, 552, 150, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(670, 552, 128, 18, 0, 0, Math.PI * 2);
  ctx.stroke();
  const cat = HOTSPOTS.study.find((h) => h.id === 'cat').rect;
  drawCat(ctx, cat.x + cat.w / 2, cat.y + cat.h - 8, state.flags.catAwake, time);
  if (state.flags.catAwake && !state.flags.matchesTaken) {
    const m = HOTSPOTS.study.find((h) => h.id === 'matchbox').rect;
    ctx.fillStyle = '#8a2f23';
    ctx.fillRect(m.x, m.y, m.w, m.h);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(m.x + 6, m.y + 6, m.w - 12, 10);
  }
  // Door to the boiler room and stairs up.
  const door = HOTSPOTS.study.find((h) => h.id === 'door').rect;
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(door.x, door.y, door.w, door.h);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(door.x + 8, door.y + 8, door.w - 16, door.h - 8);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(door.x + 18, door.y + door.h / 2, 6, 0, Math.PI * 2);
  ctx.fill();
  const st = HOTSPOTS.study.find((h) => h.id === 'stairs').rect;
  ctx.fillStyle = '#241a12';
  ctx.fillRect(st.x, st.y, st.w, st.h);
  ctx.fillStyle = PALETTE.floorWood;
  for (let i = 0; i < 4; i += 1) ctx.fillRect(st.x + 10, st.y + 12 + i * 22, st.w - 20, 8);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText('▲ stairs', st.x + st.w / 2, st.y + st.h - 6);
  drawHotspotGlows(ctx, state, hover, 'study');
}

function drawBoilerRoom(ctx, state, time, hover) {
  drawRoomShell(ctx, 520);
  // Pipes along the wall.
  ctx.strokeStyle = '#555b66';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.lineTo(FIELD.width, 150);
  ctx.moveTo(660, 150);
  ctx.lineTo(660, 260);
  ctx.stroke();
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 180);
  ctx.lineTo(FIELD.width, 180);
  ctx.stroke();
  // Furnace.
  const fu = HOTSPOTS.boiler.find((h) => h.id === 'furnace').rect;
  ctx.fillStyle = '#26262b';
  roundRect(ctx, fu.x, fu.y, fu.w, fu.h, 10);
  ctx.fill();
  ctx.fillStyle = '#101013';
  roundRect(ctx, fu.x + 40, fu.y + 60, fu.w - 80, 90, 8);
  ctx.fill();
  ctx.strokeStyle = '#3d3d44';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#4a4a52';
  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText('FURNACE — COLD', fu.x + fu.w / 2, fu.y + 190);
  // Coal pile.
  const co = HOTSPOTS.boiler.find((h) => h.id === 'coal').rect;
  ctx.fillStyle = '#141416';
  ctx.beginPath();
  ctx.moveTo(co.x, co.y + co.h);
  ctx.quadraticCurveTo(co.x + co.w / 2, co.y - 30, co.x + co.w, co.y + co.h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#232327';
  for (let i = 0; i < 14; i += 1) {
    ctx.beginPath();
    ctx.arc(co.x + 16 + hash2(i, 3) * (co.w - 32), co.y + co.h - 8 - hash2(i, 5) * 40, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Valve wheel.
  const v = HOTSPOTS.boiler.find((h) => h.id === 'valve').rect;
  const vcx = v.x + v.w / 2;
  const vcy = v.y + v.h / 2;
  ctx.strokeStyle = state.flags.valveOpen ? '#7fd08a' : '#c0392b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(vcx, vcy, 40, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + (state.flags.valveOpen ? 0.5 : 0);
    ctx.beginPath();
    ctx.moveTo(vcx, vcy);
    ctx.lineTo(vcx + Math.cos(a) * 40, vcy + Math.sin(a) * 40);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(vcx, vcy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText(state.flags.valveOpen ? 'VALVE — OPEN' : 'VALVE — SHUT', vcx, v.y + v.h + 16);
  // Cabinet.
  const cb = HOTSPOTS.boiler.find((h) => h.id === 'cabinet').rect;
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(cb.x, cb.y, cb.w, cb.h);
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 3;
  ctx.strokeRect(cb.x, cb.y, cb.w, cb.h);
  ctx.beginPath();
  ctx.moveTo(cb.x + cb.w / 2, cb.y);
  ctx.lineTo(cb.x + cb.w / 2, cb.y + cb.h);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(cb.x + cb.w / 2 - 12, cb.y + cb.h / 2, 5, 0, Math.PI * 2);
  ctx.arc(cb.x + cb.w / 2 + 12, cb.y + cb.h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  if (state.flags.cabinetOpen) {
    ctx.fillStyle = '#241a12';
    ctx.fillRect(cb.x + 12, cb.y + 12, cb.w - 24, cb.h - 24);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `13px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('empty now', cb.x + cb.w / 2, cb.y + cb.h / 2);
  }
  // Door back.
  const door = HOTSPOTS.boiler.find((h) => h.id === 'door').rect;
  ctx.fillStyle = '#241a12';
  ctx.fillRect(door.x, door.y, door.w, door.h);
  ctx.fillStyle = PALETTE.floorWood;
  for (let i = 0; i < 4; i += 1) ctx.fillRect(door.x + 10, door.y + 12 + i * 22, door.w - 20, 8);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText('▲ study', door.x + door.w / 2, door.y + door.h - 6);
  drawHotspotGlows(ctx, state, hover, 'boiler');
}

/** Soft golden rings on the hotspots that matter most right now (staged shots and hover). */
function drawHotspotGlows(ctx, state, hover, sceneId) {
  const pulse = 0.55 + Math.sin(Date.now() / 400) * 0.2;
  const glowing = new Set(state.shotGlow ?? []);
  if (hover && hover.scene === sceneId) glowing.add(hover.id);
  for (const h of visibleHotspots(state)) {
    if (!glowing.has(h.id)) continue;
    const r = h.rect;
    ctx.save();
    ctx.strokeStyle = `rgba(242, 208, 107, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
    ctx.stroke();
    ctx.restore();
  }
}

function drawCat(ctx, x, y, awake, time) {
  ctx.save();
  ctx.translate(x, y);
  if (!awake) {
    // Curled asleep: a grey mound with ears and a tail.
    ctx.fillStyle = PALETTE.cat;
    ctx.beginPath();
    ctx.ellipse(0, -6, 46, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-34, -18, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.catDark;
    ctx.beginPath();
    ctx.moveTo(-44, -28);
    ctx.lineTo(-40, -40);
    ctx.lineTo(-32, -30);
    ctx.closePath();
    ctx.moveTo(-28, -30);
    ctx.lineTo(-24, -42);
    ctx.lineTo(-18, -30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.catDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(34, -4, 18, -0.4, 1.2);
    ctx.stroke();
  } else {
    // Sitting up, tail flicking.
    const flick = Math.sin(time * 2) * 6;
    ctx.fillStyle = PALETTE.cat;
    ctx.beginPath();
    ctx.ellipse(0, -18, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -48, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.catDark;
    ctx.beginPath();
    ctx.moveTo(-12, -58);
    ctx.lineTo(-9, -72);
    ctx.lineTo(-2, -60);
    ctx.closePath();
    ctx.moveTo(2, -60);
    ctx.lineTo(9, -72);
    ctx.lineTo(12, -58);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.cat;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(16, -6);
    ctx.quadraticCurveTo(34 + flick, -20, 30, -34);
    ctx.stroke();
    ctx.fillStyle = '#e8d44d';
    ctx.beginPath();
    ctx.arc(-5, -50, 2, 0, Math.PI * 2);
    ctx.arc(5, -50, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, state, time) {
  const p = state.player;
  const bob = p.walking ? Math.sin(time * 14) * 2 : Math.sin(time * 2) * 1;
  const x = p.x;
  const y = p.y + bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(p.face, 1);
  // Lantern glow in the dark, before the lamp is lit.
  if (!state.flags.lampLit) {
    const glow = ctx.createRadialGradient(26, -46, 4, 26, -46, 46);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(26, -46, 46, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cloak.
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-20, -44, -10, -52);
  ctx.lineTo(10, -52);
  ctx.quadraticCurveTo(20, -44, 16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cloakDark;
  ctx.fillRect(-16, -6, 32, 6);
  // Hood and face.
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.arc(0, -58, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath();
  ctx.arc(4, -57, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(6, -58, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Red scarf.
  ctx.fillStyle = PALETTE.scarf;
  ctx.fillRect(-12, -50, 24, 7);
  ctx.fillRect(8, -46, 6, 16);
  // Lantern in hand.
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, -34);
  ctx.lineTo(24, -40);
  ctx.stroke();
  ctx.fillStyle = state.flags.lampLit ? '#8a7a5a' : PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(26, -46, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawItemIcon(ctx, id, x, y, size) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  if (id === 'brassKey') {
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-8, -6, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(16, -6);
    ctx.moveTo(10, -6);
    ctx.lineTo(10, 2);
    ctx.moveTo(16, -6);
    ctx.lineTo(16, 2);
    ctx.stroke();
  } else if (id === 'oilCan') {
    ctx.fillStyle = '#8b9096';
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.lineTo(-10, -8);
    ctx.lineTo(8, -8);
    ctx.lineTo(12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a6068';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.lineTo(18, -14);
    ctx.stroke();
  } else if (id === 'matchbox') {
    ctx.fillStyle = '#8a2f23';
    ctx.fillRect(-14, -8, 28, 16);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(-10, -4, 20, 6);
    ctx.fillStyle = '#e8d44d';
    ctx.fillRect(-10, 4, 20, 3);
  } else if (id === 'crank') {
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -2, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9, -2);
    ctx.lineTo(16, -2);
    ctx.lineTo(16, 8);
    ctx.stroke();
  } else if (id === 'logbook') {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(-12, -12, 24, 24);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeStyle = '#9a8a6a';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-6, -4 + i * 5);
      ctx.lineTo(6, -4 + i * 5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHud(ctx, state, hover) {
  // Top bar.
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, FIELD.width, 44);
  ctx.fillStyle = PALETTE.hudLine;
  ctx.fillRect(0, 44, FIELD.width, 2);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 17px ${FONT_UI}`;
  ctx.textAlign = 'left';
  const sceneLabel = state.scene === 'lamp' ? 'Lamp Room' : state.scene === 'study' ? 'Keeper’s Study' : 'Boiler Room';
  ctx.fillText(`The Last Light — ${sceneLabel}`, 18, 29);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `14px ${FONT_UI}`;
  ctx.textAlign = 'right';
  ctx.fillText(OBJECTIVE, FIELD.width - 18, 29);
  // Dialogue panel.
  ctx.fillStyle = 'rgba(20, 18, 16, 0.92)';
  ctx.fillRect(0, 600, FIELD.width, 60);
  ctx.fillStyle = PALETTE.hudLine;
  ctx.fillRect(0, 600, FIELD.width, 2);
  const d = state.dialogue;
  if (d.text) {
    if (d.speaker) {
      ctx.fillStyle = d.speaker === 'Cat' ? '#e8d44d' : PALETTE.accentSoft;
      ctx.font = `700 15px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${d.speaker}:`, 22, 622);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 17px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    const lines = wrapText(ctx, d.text, FIELD.width - 140);
    lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, d.speaker ? 110 : 22, 622 + i * 22));
  } else {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `italic 16px ${FONT_SERIF}`;
    ctx.textAlign = 'left';
    ctx.fillText('Click something to look at it — or to use it.', 22, 632);
  }
  // Inventory strip.
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 660, FIELD.width, 60);
  ctx.fillStyle = PALETTE.hudLine;
  ctx.fillRect(0, 660, FIELD.width, 2);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `600 13px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', 18, 695);
  state.inventory.forEach((id, i) => {
    const x = 130 + i * 64;
    const y = 690;
    const selected = state.selected === id;
    ctx.fillStyle = selected ? '#3a3220' : '#252b38';
    roundRect(ctx, x - 26, y - 24, 52, 48, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.brassLight : PALETTE.hudLine;
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    drawItemIcon(ctx, id, x, y + 2, 40);
    if (hover && hover.inventory === id) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `13px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.fillText(ITEMS[id].name, x - 26, y - 30);
    }
  });
  if (state.inventory.length === 0) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `italic 14px ${FONT_SERIF}`;
    ctx.fillText('empty — the lamp room keeps its secrets for now', 130, 693);
  }
  // Hover label for a hotspot (only while playing, never over the title or end screens).
  if (state.screen === 'play' && hover && hover.hotspot) {
    ctx.fillStyle = 'rgba(20, 18, 16, 0.9)';
    const label = hover.hotspot.label;
    ctx.font = `600 14px ${FONT_UI}`;
    const w = ctx.measureText(label).width + 20;
    roundRect(ctx, hover.x + 14, hover.y - 34, w, 26, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassLight;
    ctx.textAlign = 'left';
    ctx.fillText(label, hover.x + 24, hover.y - 16);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 12, 18, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.lensGlow;
  ctx.font = `700 64px ${FONT_SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText(STORY.title, FIELD.width / 2, 190);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `italic 22px ${FONT_SERIF}`;
  ctx.fillText(STORY.subtitle, FIELD.width / 2, 232);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `19px ${FONT_SERIF}`;
  STORY.intro.forEach((line, i) => {
    const wrapped = wrapText(ctx, line, 760);
    wrapped.forEach((w, j) => ctx.fillText(w, FIELD.width / 2, 300 + (i * 2 + j) * 28));
  });
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = `600 20px ${FONT_UI}`;
  ctx.fillText('Click anywhere to begin', FIELD.width / 2, 560);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `14px ${FONT_UI}`;
  ctx.fillText('Mouse to look and use · Click an item, then a hotspot, to use it · Esc deselects', FIELD.width / 2, 600);
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10, 12, 18, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.lensGlow;
  ctx.font = `700 52px ${FONT_SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('The light is back.', FIELD.width / 2, 200);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `19px ${FONT_SERIF}`;
  STORY.win.forEach((line, i) => {
    const wrapped = wrapText(ctx, line, 760);
    wrapped.forEach((w, j) => ctx.fillText(w, FIELD.width / 2, 280 + (i * 2 + j) * 28));
  });
  const minutes = Math.floor(state.finishSeconds / 60);
  const seconds = Math.floor(state.finishSeconds % 60);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `16px ${FONT_UI}`;
  ctx.fillText(`Finished in ${minutes}:${String(seconds).padStart(2, '0')} · ${state.clicks} clicks`, FIELD.width / 2, 500);
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = `600 18px ${FONT_UI}`;
  ctx.fillText('Click or press R to play again', FIELD.width / 2, 550);
}

/** Paint one frame. `time` is seconds since the game started (0 in a staged shot). */
export function draw(ctx, state, time, hover) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#10131a';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (state.scene === 'lamp') drawLampRoom(ctx, state, time, hover);
  else if (state.scene === 'study') drawStudy(ctx, state, time, hover);
  else drawBoilerRoom(ctx, state, time, hover);
  // The cat follows Wren to the lamp room once it has been petted.
  if (state.scene === 'lamp' && state.flags.catAwake) drawCat(ctx, 900, 540, true, time);
  drawPlayer(ctx, state, time);
  // Vignette.
  const vg = ctx.createRadialGradient(640, 330, 300, 640, 360, 760);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawHud(ctx, state, hover);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'end') drawEnd(ctx, state);
}
