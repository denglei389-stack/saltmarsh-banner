// Saltmarsh Banner — procedural unit art. No images anywhere.
// One job: every class reads by silhouette first, colour second, label third.
import { BOARD_X, BOARD_Y, TILE } from './config.js';

function center(unit) {
  return {
    cx: BOARD_X + unit.x * TILE + TILE / 2,
    cy: BOARD_Y + unit.y * TILE + TILE / 2,
  };
}

function shadow(ctx, cx, cy, w) {
  ctx.fillStyle = 'rgba(5,15,20,0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 24, w, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

function face(ctx, cx, cy) {
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath();
  ctx.arc(cx, cy - 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20303a';
  ctx.beginPath();
  ctx.arc(cx - 3, cy - 15, 1.7, 0, Math.PI * 2);
  ctx.arc(cx + 3, cy - 15, 1.7, 0, Math.PI * 2);
  ctx.fill();
}

function drawWarden(ctx, u, cx, cy) {
  shadow(ctx, cx, cy, 24);
  ctx.fillStyle = u.dark;
  ctx.fillRect(cx - 13, cy + 2, 26, 24);
  // The great shield: a gold hexagon that fills the tile front.
  ctx.fillStyle = u.color;
  ctx.strokeStyle = '#5c3d05';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx + 21, cy - 14);
  ctx.lineTo(cx + 21, cy + 10);
  ctx.lineTo(cx, cy + 28);
  ctx.lineTo(cx - 21, cy + 10);
  ctx.lineTo(cx - 21, cy - 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 18);
  ctx.lineTo(cx, cy + 14);
  ctx.stroke();
  face(ctx, cx, cy - 16);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(cx - 3, cy - 40, 6, 12);
}

function drawArcher(ctx, u, cx, cy) {
  shadow(ctx, cx, cy, 20);
  // Hooded cloak: a tall green triangle.
  ctx.fillStyle = u.color;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 32);
  ctx.lineTo(cx + 18, cy + 26);
  ctx.lineTo(cx - 18, cy + 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  face(ctx, cx, cy - 8);
  // Bow arc with a glowing lantern-arrow nocked.
  ctx.strokeStyle = '#6b3410';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx + 16, cy - 4, 20, -1.2, 1.2);
  ctx.stroke();
  ctx.strokeStyle = '#f4ead2';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx + 16 + Math.cos(-1.2) * 20, cy - 4 + Math.sin(-1.2) * 20);
  ctx.lineTo(cx + 16 + Math.cos(1.2) * 20, cy - 4 + Math.sin(1.2) * 20);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(cx + 24, cy - 4, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawTidecaller(ctx, u, cx, cy) {
  shadow(ctx, cx, cy, 21);
  // Flowing blue robe with a wave hem.
  ctx.fillStyle = u.color;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 18);
  ctx.lineTo(cx + 10, cy - 18);
  ctx.lineTo(cx + 19, cy + 22);
  ctx.quadraticCurveTo(cx + 10, cy + 14, cx, cy + 24);
  ctx.quadraticCurveTo(cx - 10, cy + 14, cx - 19, cy + 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  face(ctx, cx, cy - 12);
  // Staff topped with a water orb.
  ctx.strokeStyle = '#5a4326';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + 18, cy + 24);
  ctx.lineTo(cx + 18, cy - 26);
  ctx.stroke();
  const orb = ctx.createRadialGradient(cx + 18, cy - 32, 2, cx + 18, cy - 32, 12);
  orb.addColorStop(0, '#caf0f8');
  orb.addColorStop(1, '#0077b6');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(cx + 18, cy - 32, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e0fbfc';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 6);
  ctx.quadraticCurveTo(cx - 6, cy - 2, cx + 1, cy + 6);
  ctx.quadraticCurveTo(cx + 8, cy + 14, cx + 14, cy + 6);
  ctx.stroke();
}

function drawRunner(ctx, u, cx, cy) {
  shadow(ctx, cx, cy, 18);
  // Slim orange scout, mid-stride, leaf crest.
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy + 6);
  ctx.lineTo(cx - 15, cy + 25);
  ctx.moveTo(cx + 2, cy + 6);
  ctx.lineTo(cx + 14, cy + 22);
  ctx.stroke();
  ctx.fillStyle = u.color;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 6, 12, 17, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  face(ctx, cx + 3, cy - 16);
  ctx.fillStyle = '#3f9d4e';
  ctx.beginPath();
  ctx.ellipse(cx + 8, cy - 36, 11, 5, -0.6, 0, Math.PI * 2);
  ctx.fill();
  // Bramble knife.
  ctx.strokeStyle = '#e8f1f2';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx + 14, cy + 2);
  ctx.lineTo(cx + 27, cy - 9);
  ctx.stroke();
}

function beastEyes(ctx, cx, cy, spread) {
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath();
  ctx.arc(cx - spread, cy, 3, 0, Math.PI * 2);
  ctx.arc(cx + spread, cy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a0a12';
  ctx.beginPath();
  ctx.arc(cx - spread, cy, 1.4, 0, Math.PI * 2);
  ctx.arc(cx + spread, cy, 1.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawHound(ctx, u, cx, cy) {
  shadow(ctx, cx, cy, 25);
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const dx of [-15, -6, 9, 17]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 10);
    ctx.lineTo(cx + dx + (dx < 0 ? -3 : 3), cy + 26);
    ctx.stroke();
  }
  ctx.fillStyle = u.color;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx - 2, cy + 2, 25, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Head with snout, ears and fangs.
  ctx.beginPath();
  ctx.arc(cx + 20, cy - 10, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 12, cy - 20);
  ctx.lineTo(cx + 8, cy - 34);
  ctx.lineTo(cx + 20, cy - 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  for (const dx of [24, 30]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy - 2);
    ctx.lineTo(cx + dx + 3, cy - 2);
    ctx.lineTo(cx + dx + 1.5, cy + 5);
    ctx.closePath();
    ctx.fill();
  }
  beastEyes(ctx, cx + 20, cy - 13, 5);
  ctx.strokeStyle = u.color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy - 4);
  ctx.quadraticCurveTo(cx - 38, cy - 18, cx - 32, cy - 28);
  ctx.stroke();
}

function drawSpitter(ctx, u, cx, cy) {
  shadow(ctx, cx, cy, 20);
  // Bulbous green sac on root legs, tube mouth aimed up.
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const dx of [-13, 0, 13]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 0.6, cy + 14);
    ctx.lineTo(cx + dx, cy + 27);
    ctx.stroke();
  }
  const grad = ctx.createRadialGradient(cx - 6, cy - 8, 4, cx, cy, 30);
  grad.addColorStop(0, '#e4ffa1');
  grad.addColorStop(1, u.color);
  ctx.fillStyle = grad;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 21, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = u.dark;
  ctx.beginPath();
  ctx.ellipse(cx + 4, cy - 26, 8, 11, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9ff6a';
  ctx.beginPath();
  ctx.ellipse(cx + 6, cy - 29, 4.5, 6, 0.4, 0, Math.PI * 2);
  ctx.fill();
  beastEyes(ctx, cx - 2, cy - 8, 7);
  ctx.fillStyle = 'rgba(61,90,6,0.5)';
  for (const [dx, dy] of [[-12, 8], [8, 12], [-4, 18]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShellback(ctx, u, cx, cy) {
  shadow(ctx, cx, cy, 27);
  ctx.fillStyle = '#5e548e';
  for (const dx of [-19, 19]) ctx.fillRect(cx + dx - 6, cy + 12, 12, 15);
  // Domed purple shell with plates — the armored silhouette.
  const grad = ctx.createLinearGradient(cx, cy - 34, cx, cy + 22);
  grad.addColorStop(0, '#e0aaff');
  grad.addColorStop(1, u.color);
  ctx.fillStyle = grad;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(cx, cy + 16, 30, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60,9,108,0.65)';
  ctx.lineWidth = 2.4;
  for (const r of [12, 21]) {
    ctx.beginPath();
    ctx.arc(cx, cy + 16, r, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx, cy - 14);
  ctx.lineTo(cx, cy + 16);
  ctx.stroke();
  ctx.fillStyle = '#9d8fc7';
  ctx.beginPath();
  ctx.arc(cx + 26, cy + 8, 9, 0, Math.PI * 2);
  ctx.fill();
  beastEyes(ctx, cx + 26, cy + 5, 3.6);
}

function drawBoss(ctx, u, cx, cy, time) {
  shadow(ctx, cx, cy, 32);
  // The Mire King fills his tile: horned bulk, reed crown, lantern sceptre.
  ctx.fillStyle = '#3d2b1f';
  ctx.fillRect(cx - 22, cy + 8, 15, 22);
  ctx.fillRect(cx + 8, cy + 8, 15, 22);
  const grad = ctx.createLinearGradient(cx, cy - 40, cx, cy + 26);
  grad.addColorStop(0, '#ffb703');
  grad.addColorStop(0.55, u.color);
  grad.addColorStop(1, '#9d0208');
  ctx.fillStyle = grad;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, 30, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6a4c2f';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, 17, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  // Horns and crown of reeds.
  ctx.strokeStyle = '#e8dcc3';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy - 30);
  ctx.quadraticCurveTo(cx - 36, cy - 40, cx - 34, cy - 54);
  ctx.moveTo(cx + 18, cy - 30);
  ctx.quadraticCurveTo(cx + 36, cy - 40, cx + 34, cy - 54);
  ctx.stroke();
  ctx.strokeStyle = '#3f9d4e';
  ctx.lineWidth = 3.4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 8, cy - 36);
    ctx.lineTo(cx + i * 10, cy - 52 - (2 - Math.abs(i)) * 4);
    ctx.stroke();
  }
  beastEyes(ctx, cx, cy - 24, 9);
  ctx.fillStyle = '#fff';
  for (const dx of [-9, 6]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy - 12);
    ctx.lineTo(cx + dx + 6, cy - 12);
    ctx.lineTo(cx + dx + 3, cy - 3);
    ctx.closePath();
    ctx.fill();
  }
  // Sceptre with a stolen lantern, swinging slowly.
  const sway = Math.sin(time * 1.6) * 4;
  ctx.strokeStyle = '#3d2b1f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx + 30, cy + 22);
  ctx.lineTo(cx + 38 + sway, cy - 30);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(cx + 29 + sway, cy - 46, 18, 18);
  ctx.strokeStyle = '#571f00';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(cx + 29 + sway, cy - 46, 18, 18);
}

const PAINTERS = {
  warden: drawWarden, archer: drawArcher, tidecaller: drawTidecaller, runner: drawRunner,
  hound: drawHound, spitter: drawSpitter, shellback: drawShellback, boss: drawBoss,
};

export function drawUnit(ctx, state, unit) {
  if (!unit.alive) return;
  const { cx, cy } = center(unit);
  const bob = state.frozen ? 0 : Math.sin(state.time * 2.4 + unit.bobSeed) * 2;
  const isActive = state.activeId === unit.id;
  const isSelected = state.selectedId === unit.id;
  const done = unit.hasMoved && unit.hasActed;

  // Team ring on the ground: gold heroes, red beasts.
  ctx.strokeStyle = unit.side === 'hero' ? 'rgba(255,209,102,0.9)' : 'rgba(239,71,111,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 25, 27, 10, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (isActive) {
    const pulse = state.frozen ? 0.85 : 0.65 + Math.sin(state.time * 5) * 0.3;
    ctx.strokeStyle = 'rgba(255,255,255,' + pulse + ')';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 25, 32, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 58);
    ctx.lineTo(cx + 9, cy - 58);
    ctx.lineTo(cx, cy - 45);
    ctx.closePath();
    ctx.fill();
  }
  if (isSelected && !isActive) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 25, 31, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  if (done && unit.side === 'hero') ctx.globalAlpha = 0.55;
  PAINTERS[unit.kind](ctx, unit, cx, cy + bob, state.time);
  if (unit.flash > 0) {
    ctx.globalAlpha = unit.flash * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 30, 36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawHealthBar(ctx, unit, cx, cy);
  drawStatusPips(ctx, unit, cx, cy);
}

function drawHealthBar(ctx, unit, cx, cy) {
  const w = unit.boss ? 66 : 54;
  const x = cx - w / 2, y = cy + 33;
  ctx.fillStyle = 'rgba(8,18,26,0.85)';
  ctx.fillRect(x - 2, y - 2, w + 4, 15);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#50dc8c' : frac > 0.25 ? '#ffb703' : '#ef476f';
  ctx.fillRect(x, y, w * frac, 7);
  if (unit.shield > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(x, y + 8, Math.min(w, unit.shield * 4), 3);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(unit.hp + '/' + unit.maxHp, cx, y + 7);
}

function drawStatusPips(ctx, unit, cx, cy) {
  const pips = [];
  if (unit.shield > 0) pips.push(['S' + unit.shield, '#ffd166']);
  if (unit.statuses.poison > 0) pips.push(['PSN', '#b8f135']);
  if (unit.statuses.root > 0) pips.push(['ROOT', '#7bf1a8']);
  if (unit.statuses.flare > 0) pips.push(['FLARE', '#ffb703']);
  pips.forEach(([label, color], i) => {
    const x = cx - 30 + i * 30;
    ctx.fillStyle = 'rgba(8,18,26,0.88)';
    ctx.fillRect(x - 14, cy - 52, 28, 13);
    ctx.fillStyle = color;
    ctx.font = '900 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, cy - 42);
  });
}

export function drawUnits(ctx, state) {
  const sorted = [...state.units].sort((a, b) => a.y - b.y);
  for (const unit of sorted) drawUnit(ctx, state, unit);
}
