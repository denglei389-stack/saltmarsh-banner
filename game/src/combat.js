// Saltmarsh Banner — hit maths, damage previews and resolving attacks.
// One job: every number shown in the preview panel is computed here, once.
import { clamp, manhattan } from './config.js';
import { terrainAt, hasLineOfSight, effectiveRangeMax, isFlanking } from './pathfinding.js';

// The full forecast a player sees before committing: damage band, hit chance
// with every reason spelled out, and whether the defender strikes back.
export function previewAttack(state, attacker, defender, ability) {
  const board = state.board;
  const reasons = [];
  const ranged = attacker.rangeMax >= 2;
  let hit = ranged ? 80 : 88;
  reasons.push((ranged ? 'ranged' : 'melee') + ' base ' + hit + '%');
  const defTerrain = terrainAt(board, defender.x, defender.y);
  const atkTerrain = terrainAt(board, attacker.x, attacker.y);
  if (defTerrain.cover) { hit -= defTerrain.cover; reasons.push('reeds cover -' + defTerrain.cover + '%'); }
  if (atkTerrain.high) { hit += 10; reasons.push('high planks +10%'); }
  const flank = manhattan(attacker.x, attacker.y, defender.x, defender.y) === 1
    && isFlanking(state.units, attacker, defender);
  if (flank) { hit += 15; reasons.push('flanking +15%'); }
  if (defender.statuses.flare > 0) { hit += 15; reasons.push('flare mark +15%'); }
  if (attacker.side === 'hero') hit += state.difficulty.heroHit;
  hit = clamp(hit, 15, 97);

  let dmgMin = attacker.dmgMin, dmgMax = attacker.dmgMax;
  if (ability && ability.dmgBonus) { dmgMin += ability.dmgBonus; dmgMax += ability.dmgBonus; }
  if (flank && attacker.kind === 'runner') { dmgMin += 3; dmgMax += 3; reasons.push('runner flank +3 DMG'); }
  if (attacker.side === 'enemy') { dmgMin += state.difficulty.enemyDmg; dmgMax += state.difficulty.enemyDmg; }
  if (defender.armor) reasons.push('armor -' + defender.armor + ' DMG');
  if (defender.shield > 0) reasons.push('shield absorbs ' + defender.shield);

  const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  const counter = defender.alive
    && dist >= defender.rangeMin && dist <= effectiveRangeMax(board, defender)
    && hasLineOfSight(board, defender.x, defender.y, attacker.x, attacker.y);
  return {
    hit, reasons, flank, counter,
    dmgMin: Math.max(1, dmgMin - defender.armor),
    dmgMax: Math.max(1, dmgMax - defender.armor),
    applies: (ability && ability.applies) || attacker.applies || null,
  };
}

export function canTarget(state, attacker, defender) {
  const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  return dist >= attacker.rangeMin
    && dist <= effectiveRangeMax(state.board, attacker)
    && hasLineOfSight(state.board, attacker.x, attacker.y, defender.x, defender.y);
}

// Applies damage through shield, then HP. Returns what actually landed.
export function dealDamage(unit, amount) {
  let left = amount;
  let absorbed = 0;
  if (unit.shield > 0) {
    absorbed = Math.min(unit.shield, left);
    unit.shield -= absorbed;
    left -= absorbed;
  }
  unit.hp -= left;
  unit.flash = 1;
  if (unit.hp <= 0) { unit.hp = 0; unit.alive = false; }
  return { hpLost: left, absorbed, killed: !unit.alive };
}

export function healUnit(unit, amount) {
  const before = unit.hp;
  unit.hp = Math.min(unit.maxHp, unit.hp + amount);
  return unit.hp - before;
}

// Rolls one attack with the seeded RNG. The result explains itself, so the log
// and floating text can say exactly why a shot missed.
export function resolveAttack(state, attacker, defender, ability) {
  const preview = previewAttack(state, attacker, defender, ability);
  const roll = Math.floor(state.rng() * 100) + 1;
  if (roll > preview.hit) {
    const cover = terrainAt(state.board, defender.x, defender.y).cover;
    const why = cover ? 'the reeds swallowed the shot' : 'the beast slipped aside';
    return { hit: false, roll, preview, why };
  }
  const raw = preview.dmgMin + Math.floor(state.rng() * (preview.dmgMax - preview.dmgMin + 1));
  const result = dealDamage(defender, raw);
  let applied = null;
  if (preview.applies && defender.alive) {
    defender.statuses[preview.applies] = Math.max(defender.statuses[preview.applies] || 0, 2);
    applied = preview.applies;
  }
  return { hit: true, roll, preview, damage: raw, ...result, applied };
}

// Turn-start ticks: poison and flare burn, shrine mending, cooldowns.
export function tickTurnStart(state, unit, log) {
  if (unit.statuses.poison > 0) {
    dealDamage(unit, 3);
    unit.statuses.poison -= 1;
    log(unit.name + ' takes 3 poison damage.', 'bad');
  }
  if (unit.alive && unit.statuses.flare > 0) {
    dealDamage(unit, 2);
    unit.statuses.flare -= 1;
    log(unit.name + ' burns for 2 from the flare mark.', 'bad');
  }
  if (unit.statuses.root > 0) unit.statuses.root -= 1;
  for (const key of Object.keys(unit.cooldowns)) {
    if (unit.cooldowns[key] > 0) unit.cooldowns[key] -= 1;
  }
}
