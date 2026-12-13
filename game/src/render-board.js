// Saltmarsh Banner — drawing the flooded causeway itself.
// One job: terrain, overlays (move / attack / telegraph), traps and cursor.
// Units are render-units.js; text panels are hud.js.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS, COLORS, tileKey } from './config.js';

function tileRect(x, y) {
  return { px: BOARD_X + x * TILE, py: BOARD_Y + y * TILE };
}

// Deterministic per-tile variation so the board looks hand-placed, not tiled.
function hash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

export function drawBackdrop(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#0d2733');
  grad.addColorStop(0.55, '#123a44');
  grad.addColorStop(1, '#0a1f2b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Drifting mist bands behind the board.
  ctx.fillStyle = 'rgba(180,230,220,0.05)';
  for (let i = 0; i < 4; i++) {
    const y = 120 + i * 150 + Math.sin(time * 0.3 + i * 2) * 8;
    ctx.beginPath();
    ctx.ellipse(400 + i * 60, y, 520, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fireflies / lantern motes.
  for (let i = 0; i < 36; i++) {
    const fx = hash(i, 3, 7) * 1280;
    const fy = 80 + hash(i, 9, 11) * 600 + Math.sin(time * 1.3 + i) * 6;
    ctx.fillStyle = 'rgba(255,214,120,' + (0.25 + hash(i, 5, 13) * 0.5) + ')';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCauseway(ctx, x, y) {
  const { px, py } = tileRect(x, y);
  const v = hash(x, y, 1);
  ctx.fillStyle = v > 0.5 ? '#5d6d5a' : '#55654f';
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = 'rgba(244,234,210,0.16)';
  ctx.fillRect(px + 4, py + 4, TILE - 8, 3);
  ctx.strokeStyle = 'rgba(16,32,43,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + 8 + v * 20, py + TILE - 10);
  ctx.lineTo(px + 30 + v * 24, py + 14);
  ctx.stroke();
  if (v > 0.72) {
    ctx.fillStyle = 'rgba(255,200,87,0.5)';
    ctx.beginPath();
    ctx.arc(px + 14 + v * 40, py + 16 + v * 34, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWater(ctx, x, y, time) {
  const { px, py } = tileRect(x, y);
  const grad = ctx.createLinearGradient(px, py, px, py + TILE);
  grad.addColorStop(0, '#17617e');
  grad.addColorStop(1, '#0d435f');
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(160,225,240,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wy = py + 16 + i * 20 + Math.sin(time * 1.6 + x + i * 2) * 2;
    ctx.beginPath();
    ctx.moveTo(px + 8, wy);
    ctx.quadraticCurveTo(px + TILE / 2, wy - 6, px + TILE - 8, wy);
    ctx.stroke();
  }
}

function drawReeds(ctx, x, y, time) {
  drawCauseway(ctx, x, y);
  const { px, py } = tileRect(x, y);
  ctx.fillStyle = 'rgba(38,92,52,0.35)';
  ctx.fillRect(px, py, TILE, TILE);
  for (let i = 0; i < 9; i++) {
    const rx = px + 8 + hash(x, y, 20 + i) * (TILE - 16);
    const tall = 34 + hash(x, y, 40 + i) * 26;
    const sway = Math.sin(time * 1.4 + i + x) * 3;
    ctx.strokeStyle = i % 3 ? '#3f9d4e' : '#7bc950';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx, py + TILE - 4);
    ctx.quadraticCurveTo(rx + sway, py + TILE - tall * 0.6, rx + sway * 1.6, py + TILE - tall);
    ctx.stroke();
    ctx.fillStyle = '#a9713a';
    ctx.beginPath();
    ctx.ellipse(rx + sway * 1.6, py + TILE - tall, 3.4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStone(ctx, x, y) {
  const { px, py } = tileRect(x, y);
  ctx.fillStyle = '#31424e';
  ctx.fillRect(px, py, TILE, TILE);
  const grad = ctx.createLinearGradient(px, py, px + TILE, py + TILE);
  grad.addColorStop(0, '#7d8b96');
  grad.addColorStop(1, '#46555f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(px + 10, py + TILE - 8);
  ctx.lineTo(px + 16, py + 22);
  ctx.lineTo(px + 34, py + 8);
  ctx.lineTo(px + 56, py + 20);
  ctx.lineTo(px + TILE - 8, py + TILE - 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,28,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,240,245,0.35)';
  ctx.beginPath();
  ctx.moveTo(px + 34, py + 10);
  ctx.lineTo(px + 30, py + 38);
  ctx.lineTo(px + 44, py + 52);
  ctx.stroke();
}

function drawPlanks(ctx, x, y) {
  const { px, py } = tileRect(x, y);
  ctx.fillStyle = '#0d435f';
  ctx.fillRect(px, py, TILE, TILE);
  for (let i = 0; i < 4; i++) {
    const by = py + 5 + i * 16;
    ctx.fillStyle = i % 2 ? '#9a6a35' : '#b07d40';
    ctx.fillRect(px + 3, by, TILE - 6, 13);
    ctx.fillStyle = 'rgba(60,36,12,0.55)';
    ctx.fillRect(px + 8, by + 4, 4, 4);
    ctx.fillRect(px + TILE - 12, by + 4, 4, 4);
  }
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
}

function drawShrine(ctx, x, y, time) {
  drawCauseway(ctx, x, y);
  const { px, py } = tileRect(x, y);
  const cx = px + TILE / 2, cy = py + TILE / 2;
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
  glow.addColorStop(0, 'rgba(255,209,102,0.75)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(px - 14, py - 14, TILE + 28, TILE + 28);
  ctx.fillStyle = '#5a4326';
  ctx.fillRect(cx - 4, cy - 6, 8, 30);
  ctx.fillStyle = '#2b1d0e';
  ctx.fillRect(cx - 15, cy - 30, 30, 26);
  const flicker = 0.85 + Math.sin(time * 7 + x) * 0.15;
  ctx.fillStyle = 'rgba(255,' + Math.floor(190 * flicker) + ',80,1)';
  ctx.fillRect(cx - 10, cy - 25, 20, 16);
  ctx.fillStyle = '#8a2f2b';
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy - 30);
  ctx.lineTo(cx, cy - 44);
  ctx.lineTo(cx + 20, cy - 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4ead2';
  ctx.font = '900 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHRINE', cx, py + TILE - 5);
}

const PAINTERS = {
  '.': (c, x, y) => drawCauseway(c, x, y),
  '~': drawWater,
  'r': drawReeds,
  '#': (c, x, y) => drawStone(c, x, y),
  '=': (c, x, y) => drawPlanks(c, x, y),
  'S': drawShrine,
};

export function drawBoard(ctx, state) {
  const { board, time } = state;
  // Board frame and drop shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(BOARD_X - 8, BOARD_Y - 2, COLS * TILE + 16, ROWS * TILE + 16);
  ctx.fillStyle = '#1b2f3a';
  ctx.fillRect(BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const ch = board.rows[y][x];
      (PAINTERS[ch] || PAINTERS['.'])(ctx, x, y, time);
    }
  }
  // Grid lines: readable but never hiding the terrain.
  ctx.strokeStyle = 'rgba(10,24,32,0.4)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X + x * TILE, BOARD_Y);
    ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X, BOARD_Y + y * TILE);
    ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE);
    ctx.stroke();
  }
  drawOverlays(ctx, state);
  drawTraps(ctx, state);
}

function overlayTile(ctx, x, y, fill, stroke) {
  const { px, py } = tileRect(x, y);
  ctx.fillStyle = fill;
  ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
}

export function drawOverlays(ctx, state) {
  if (state.mode === 'move' && state.reachable) {
    for (const tile of state.reachable.values()) {
      if (tile.cost === 0) continue;
      overlayTile(ctx, tile.x, tile.y, COLORS.moveBlue, 'rgba(150,205,255,0.8)');
    }
  }
  if ((state.mode === 'target' || state.mode === 'aoe' || state.mode === 'heal' || state.mode === 'trap')
      && state.targetTiles) {
    const fill = state.mode === 'heal' ? COLORS.healGreen : COLORS.attackRed;
    const stroke = state.mode === 'heal' ? '#50dc8c' : '#ff8fab';
    for (const t of state.targetTiles) overlayTile(ctx, t.x, t.y, fill, stroke);
  }
  if (state.mode === 'aoe' && state.hover) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = state.hover.x + dx, y = state.hover.y + dy;
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS) {
          overlayTile(ctx, x, y, 'rgba(255,200,60,0.68)', '#ffffff');
        }
      }
    }
  }
  // Telegraph last: the slam zone must read over move/attack overlays.
  if (state.telegraph) {
    for (const t of state.telegraph.tiles) {
      if (t.x < 0 || t.y < 0 || t.x >= COLS || t.y >= ROWS) continue;
      overlayTile(ctx, t.x, t.y, COLORS.telegraph, '#ff7b00');
    }
    const { px, py } = tileRect(state.telegraph.x, Math.max(0, state.telegraph.y - 1));
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(60,20,0,0.95)';
    ctx.lineWidth = 5;
    ctx.strokeText('⚠ SLAM NEXT TURN!', px + TILE / 2, py - 8);
    ctx.fillText('⚠ SLAM NEXT TURN!', px + TILE / 2, py - 8);
  }
  // Path preview: dotted line through the tiles the unit will walk.
  if (state.pathPreview && state.pathPreview.length > 1) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.setLineDash([2, 9]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    state.pathPreview.forEach((p, i) => {
      const cx = BOARD_X + p.x * TILE + TILE / 2;
      const cy = BOARD_Y + p.y * TILE + TILE / 2;
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (state.hover) {
    const { px, py } = tileRect(state.hover.x, state.hover.y);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  if (state.cursor) {
    const { px, py } = tileRect(state.cursor.x, state.cursor.y);
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    const c = 14;
    for (const [cx, cy, sx, sy] of [[px, py, 1, 1], [px + TILE, py, -1, 1],
                                    [px, py + TILE, 1, -1], [px + TILE, py + TILE, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * c, cy + 3 * sy);
      ctx.lineTo(cx + 3 * sx, cy + 3 * sy);
      ctx.lineTo(cx + 3 * sx, cy + sy * c);
      ctx.stroke();
    }
  }
}

export function drawTraps(ctx, state) {
  for (const trap of state.traps) {
    const { px, py } = tileRect(trap.x, trap.y);
    const cx = px + TILE / 2, cy = py + TILE / 2 + 12;
    ctx.strokeStyle = '#7bf1a8';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 8, cy + 10);
      ctx.quadraticCurveTo(cx + i * 10, cy - 8, cx + i * 6, cy - 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#eaffea';
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRAP', cx, cy + 24);
  }
}

export { tileKey };
