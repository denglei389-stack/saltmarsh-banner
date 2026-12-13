// Saltmarsh Banner — how the mire beasts think.
// One job: pick a destination and a target for one enemy activation.
// Hounds hunt the weakest hero, spitters keep range 2-3, shellbacks lumber
// at the nearest, and the Mire King telegraphs his slam a turn ahead.
import { manhattan } from './config.js';
import { reachableTiles, pathTo } from './pathfinding.js';
import { canTarget, previewAttack } from './combat.js';

function livingHeroes(state) {
  return state.units.filter((u) => u.alive && u.side === 'hero');
}

// Score a tile for this enemy: can it attack from there, how good is the
// target, and how exposed is the tile (reeds cover and planks help).
function scoreTile(state, enemy, tile, heroes) {
  const ghost = { ...enemy, x: tile.x, y: tile.y };
  let best = -Infinity;
  let target = null;
  for (const hero of heroes) {
    if (!canTarget(state, ghost, hero)) continue;
    const preview = previewAttack(state, ghost, hero, null);
    const expected = (preview.hit / 100) * (preview.dmgMin + preview.dmgMax) / 2;
    const killBonus = preview.dmgMax >= hero.hp + hero.shield ? 14 : 0;
    const weakBonus = enemy.kind === 'hound' ? (30 - hero.hp) * 0.35 : (24 - hero.hp) * 0.12;
    const score = 40 + expected * 2 + killBonus + weakBonus;
    if (score > best) { best = score; target = hero; }
  }
  const terrain = state.board.rows[tile.y][tile.x];
  if (terrain === 'r') best += 3;
  if (terrain === '=') best += 2;
  if (terrain === '~') best -= 2;
  // Spitters hate being adjacent: their weapon cannot fire point blank.
  if (enemy.kind === 'spitter') {
    const nearest = Math.min(...heroes.map((h) => manhattan(tile.x, tile.y, h.x, h.y)));
    if (nearest < 2) best -= 18;
    if (nearest >= 2 && nearest <= 3) best += 5;
  }
  return { score: best, target };
}

export function planEnemyTurn(state, enemy) {
  const heroes = livingHeroes(state);
  if (!heroes.length) return { path: [], target: null };
  const rooted = enemy.statuses.root > 0;
  const reachable = reachableTiles(state.board, state.units, enemy, rooted ? 0 : enemy.move);

  let bestPlan = null;
  for (const tile of reachable.values()) {
    const { score, target } = scoreTile(state, enemy, tile, heroes);
    const approach = -Math.min(...heroes.map((h) => manhattan(tile.x, tile.y, h.x, h.y))) * 1.6;
    const total = (target ? score : approach) - tile.cost * 0.15;
    if (!bestPlan || total > bestPlan.total) {
      bestPlan = { total, tile, target: target && score > -Infinity ? target : null };
    }
  }
  const path = pathTo(reachable, bestPlan.tile.x, bestPlan.tile.y);
  return { path, target: bestPlan.target, destX: bestPlan.tile.x, destY: bestPlan.tile.y };
}

// The King marks a 3x3 zone centred on the hero cluster; it lands next turn.
export function planBossTelegraph(state, boss) {
  const heroes = livingHeroes(state);
  let best = null;
  for (const hero of heroes) {
    const inside = heroes.filter((h) => Math.abs(h.x - hero.x) <= 1 && Math.abs(h.y - hero.y) <= 1).length;
    const dist = manhattan(boss.x, boss.y, hero.x, hero.y);
    const score = inside * 10 - dist;
    if (!best || score > best.score) best = { score, x: hero.x, y: hero.y };
  }
  if (!best) return null;
  const tiles = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) tiles.push({ x: best.x + dx, y: best.y + dy });
  }
  return { x: best.x, y: best.y, tiles, damage: 11 };
}
