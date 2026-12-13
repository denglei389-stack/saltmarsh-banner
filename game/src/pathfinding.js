// Saltmarsh Banner — movement ranges, paths and line of sight.
// One job: where a unit can go and what it can see. Pure functions, testable in Node.
import { TERRAIN, inBounds, tileKey, manhattan } from './config.js';

export function terrainAt(board, x, y) {
  if (!inBounds(x, y)) return TERRAIN['#'];
  return TERRAIN[board.rows[y][x]] || TERRAIN['.'];
}

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs (water costs 2). Occupied tiles block, except the
// mover's own start. Returns Map key -> {x, y, cost, prevKey} for tiles in budget.
export function reachableTiles(board, units, unit, budget) {
  const budgetLeft = budget === undefined ? unit.move : budget;
  const best = new Map();
  const startKey = tileKey(unit.x, unit.y);
  best.set(startKey, { x: unit.x, y: unit.y, cost: 0, prevKey: null });
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    const curEntry = best.get(tileKey(cur.x, cur.y));
    if (!curEntry || cur.cost > curEntry.cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const terrain = terrainAt(board, nx, ny);
      if (!terrain.passable) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.id !== unit.id) continue;
      const cost = cur.cost + terrain.moveCost;
      if (cost > budgetLeft) continue;
      const key = tileKey(nx, ny);
      const known = best.get(key);
      if (!known || cost < known.cost) {
        best.set(key, { x: nx, y: ny, cost, prevKey: tileKey(cur.x, cur.y) });
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  return best;
}

export function pathTo(reachable, x, y) {
  const path = [];
  let key = tileKey(x, y);
  let guard = 0;
  while (key && guard++ < 64) {
    const entry = reachable.get(key);
    if (!entry) return [];
    path.unshift({ x: entry.x, y: entry.y });
    key = entry.prevKey;
  }
  return path;
}

// Bresenham line; broken stone between the two tiles blocks the shot.
export function hasLineOfSight(board, ax, ay, bx, by) {
  let x = ax, y = ay;
  const dx = Math.abs(bx - ax), dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
  let err = dx - dy, guard = 0;
  while (guard++ < 32) {
    if (x === bx && y === by) return true;
    if (!(x === ax && y === ay) && terrainAt(board, x, y).blocksSight) return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return true;
}

// Effective attack range: high planks extend ranged weapons by one.
export function effectiveRangeMax(board, unit) {
  const ranged = unit.rangeMax >= 2;
  const high = terrainAt(board, unit.x, unit.y).high;
  return unit.rangeMax + (ranged && high ? 1 : 0);
}

export function tilesInRange(board, unit, rangeMin, rangeMax) {
  const out = [];
  for (let y = 0; y < board.rows.length; y++) {
    for (let x = 0; x < board.rows[0].length; x++) {
      const d = manhattan(unit.x, unit.y, x, y);
      if (d >= rangeMin && d <= rangeMax && hasLineOfSight(board, unit.x, unit.y, x, y)) {
        out.push({ x, y });
      }
    }
  }
  return out;
}

export function isFlanking(units, attacker, defender) {
  return units.some((u) => u.alive && u.side === attacker.side && u.id !== attacker.id
    && manhattan(u.x, u.y, defender.x, defender.y) === 1);
}
