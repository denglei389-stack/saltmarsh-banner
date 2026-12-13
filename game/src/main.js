// Saltmarsh Banner — game state, turn flow, input and screenshot scenes.
// One job: run the battle. Rules maths lives in combat.js / pathfinding.js,
// beast brains in enemy-ai.js, drawing in render-*.js, panels in hud.js.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS, DIFFICULTIES, makeRng, manhattan, tileCenter } from './config.js';
import { MISSIONS, missionById } from './maps.js';
import { makeUnit, abilityReady } from './units.js';
import { reachableTiles, pathTo, tilesInRange, terrainAt, unitAt, effectiveRangeMax } from './pathfinding.js';
import { previewAttack, resolveAttack, canTarget, dealDamage, healUnit, tickTurnStart } from './combat.js';
import { planEnemyTurn, planBossTelegraph } from './enemy-ai.js';
import { drawBackdrop, drawBoard } from './render-board.js';
import { drawUnits } from './render-units.js';
import { Effects } from './effects.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { renderTurnOrder, renderPanel, showOverlay, hideOverlay, overlayVisible } from './hud.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = null;
let generation = 0; // bumped on every new game so stale timers die quietly

// ---------------------------------------------------------------- setup

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById('stage').style.transform =
    'translate(-50%, -50%) scale(' + scale + ')';
}
addEventListener('resize', fitStage);
fitStage();

function loadProgress() {
  try { return JSON.parse(localStorage.getItem('saltmarsh-progress') || '{}'); }
  catch { return {}; }
}
function saveProgress(progress) {
  try { localStorage.setItem('saltmarsh-progress', JSON.stringify(progress)); } catch { /* private mode */ }
}

function newGame(missionIndex, difficultyKey, seed) {
  generation++;
  const mission = MISSIONS[missionIndex];
  const difficulty = DIFFICULTIES[difficultyKey] || DIFFICULTIES.standard;
  const rng = makeRng(seed);
  const units = [
    ...mission.heroes.map((h) => makeUnit(h.kind, 'hero', h.x, h.y, difficulty)),
    ...mission.enemies.map((e) => makeUnit(e.kind, 'enemy', e.x, e.y, difficulty)),
  ];
  state = {
    mission, missionIndex, difficulty, difficultyKey, seed, rng,
    board: { rows: mission.rows }, units,
    round: 1, turnOrder: [], activeId: null, selectedId: null,
    mode: 'move', armedAbility: null, reachable: null, targetTiles: null,
    hover: null, cursor: null, pathPreview: null,
    traps: [], telegraph: null, bossPhase: 'telegraph',
    log: [], hint: '', over: false, busy: false,
    time: 0, frozen: false, effects: new Effects(rng),
    objectiveText: mission.objective,
  };
  log(mission.title + ' — ' + mission.objective + '.', 'info');
  log('Initiative: fastest first. Move, then act — or act, then move.', '');
  buildTurnOrder();
  hideOverlay();
  startActivation(true);
  refresh();
}

function buildTurnOrder() {
  state.turnOrder = state.units.filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || a.id - b.id)
    .map((u) => u.id);
  state.turnIndex = 0;
}

function activeUnit() { return state.units.find((u) => u.id === state.activeId) || null; }
function log(text, kind) {
  state.log.push({ text, kind: kind || '' });
  if (state.log.length > 40) state.log.shift();
  document.getElementById('status').textContent = text;
}

// ---------------------------------------------------------------- turn flow

function startActivation(first) {
  const unit = state.units.find((u) => u.id === state.turnOrder[state.turnIndex]);
  if (!unit || !unit.alive) { advanceTurn(); return; }
  state.activeId = unit.id;
  state.selectedId = unit.id;
  state.armedAbility = null;
  state.pathPreview = null;
  unit.hasMoved = false;
  unit.hasActed = false;

  const rooted = unit.statuses.root > 0;
  tickTurnStart(state, unit, log);
  if (!unit.alive) {
    log(unit.name + ' falls to lingering wounds!', 'bad');
    if (!checkBattleEnd()) advanceTurn();
    return;
  }
  if (rooted) {
    unit.hasMoved = true;
    log(unit.name + ' is ROOTED and cannot move.', 'bad');
  }
  // Warden guard aura: neighbours start their turn shielded.
  if (unit.side === 'hero' && unit.kind !== 'warden') {
    const warden = state.units.find((u) => u.alive && u.kind === 'warden'
      && manhattan(u.x, u.y, unit.x, unit.y) === 1);
    if (warden && unit.shield < 3) {
      unit.shield = 3;
      log('Warden guard: ' + unit.name + ' gains Shield 3.', 'good');
    }
  }
  if (unit.side === 'hero') {
    state.mode = unit.hasMoved ? 'target' : 'move';
    if (state.mode === 'target') armAbility(unit.abilities[0], true);
    state.hint = unit.name + "'s turn — click a blue tile to move, or click a beast in range to attack.";
    sfx.turn();
    refresh();
  } else {
    state.mode = 'enemy';
    state.hint = unit.name + ' is moving… watch the turn order.';
    refresh();
    if (!state.frozen) {
      const gen = generation;
      setTimeout(() => { if (gen === generation) runEnemyActivation(unit); }, first ? 500 : 420);
    }
  }
}

function advanceTurn() {
  if (state.over) return;
  state.turnIndex++;
  while (state.turnIndex < state.turnOrder.length) {
    const unit = state.units.find((u) => u.id === state.turnOrder[state.turnIndex]);
    if (unit && unit.alive) break;
    state.turnIndex++;
  }
  if (state.turnIndex >= state.turnOrder.length) {
    state.round++;
    if (state.mission.objectiveKind === 'survive'
        && state.round > state.mission.surviveRounds) {
      winBattle('The sixth bell rings. The shrine lantern still burns!');
      return;
    }
    log('— Round ' + state.round + ' —', 'info');
    shrineMending();
    if (checkBattleEnd()) return;
    for (const u of state.units) { u.hasMoved = false; u.hasActed = false; }
    buildTurnOrder();
  }
  updateObjectiveText();
  startActivation(false);
}

function updateObjectiveText() {
  if (state.mission.objectiveKind === 'survive') {
    const left = state.mission.surviveRounds - state.round + 1;
    state.objectiveText = 'Protect the shrine: ' + left + ' round' + (left === 1 ? '' : 's') + ' to go';
  } else {
    state.objectiveText = state.mission.objective;
  }
}

function shrineMending() {
  let sx = -1, sy = -1;
  state.board.rows.forEach((row, y) => { const x = row.indexOf('S'); if (x >= 0) { sx = x; sy = y; } });
  if (sx < 0) return;
  for (const hero of state.units.filter((u) => u.alive && u.side === 'hero')) {
    if (manhattan(hero.x, hero.y, sx, sy) <= 1 && hero.hp < hero.maxHp) {
      const healed = healUnit(hero, 3);
      if (healed > 0) log('Shrine light mends ' + hero.name + ' for ' + healed + ' HP.', 'good');
    }
  }
}

function maybeEndActivation() {
  const unit = activeUnit();
  if (!unit || state.over) return;
  if (unit.hasMoved && unit.hasActed) {
    log(unit.name + ' is done.', '');
    advanceTurn();
  } else if (unit.side === 'hero') {
    state.mode = unit.hasActed ? 'move' : 'target';
    if (state.mode === 'target' && !state.armedAbility) armAbility(unit.abilities[0], true);
    state.hint = unit.hasActed
      ? unit.name + ' acted — now click a blue tile to move, or WAIT.'
      : unit.name + ' moved — click a beast to attack, pick an ability, or WAIT.';
    refresh();
  }
}

function checkBattleEnd() {
  if (state.over) return true;
  const heroesAlive = state.units.some((u) => u.alive && u.side === 'hero');
  const enemiesAlive = state.units.some((u) => u.alive && u.side === 'enemy');
  const boss = state.units.find((u) => u.boss);
  if (!heroesAlive) { loseBattle(); return true; }
  if (state.mission.objectiveKind === 'boss' && boss && !boss.alive) {
    winBattle('The Mire King topples into the flood. The causeway is yours!');
    return true;
  }
  if (!enemiesAlive) {
    winBattle(state.mission.objectiveKind === 'survive'
      ? 'Every beast is driven off — the shrine is safe.'
      : 'Every mire beast is driven back into the flood!');
    return true;
  }
  return false;
}

function winBattle(message) {
  state.over = true;
  sfx.win();
  const progress = loadProgress();
  progress.completed = [...new Set([...(progress.completed || []), state.mission.id])];
  saveProgress(progress);
  log('VICTORY — ' + message, 'good');
  refresh();
  const hasNext = state.missionIndex + 1 < MISSIONS.length;
  showOverlay(
    '<h1>🏮 VICTORY</h1><h2>' + state.mission.title + '</h2><p>' + message + '</p>'
    + '<p>Won in round ' + state.round + ' on ' + state.difficulty.name
    + ' · seed ' + state.seed + '.</p>'
    + '<div class="row">'
    + (hasNext ? '<button class="primary" data-action="next">NEXT MISSION →</button>' : '')
    + '<button data-action="restart">PLAY AGAIN</button>'
    + '<button data-action="menu">MISSIONS</button></div>');
}

function loseBattle() {
  state.over = true;
  sfx.lose();
  log('DEFEAT — the lanterns go out one by one…', 'bad');
  refresh();
  showOverlay(
    '<h1>The lanterns go out…</h1><h2>' + state.mission.title + '</h2>'
    + '<p>The wardens fall back across the causeway. Reeds are cover (-25% hit), '
    + 'planks are high ground (+10% hit, +1 range), and a flare mark helps everyone hit.</p>'
    + '<div class="row"><button class="primary" data-action="restart">TRY AGAIN</button>'
    + '<button data-action="menu">MISSIONS</button></div>');
}

// ---------------------------------------------------------------- hero actions

function computeReachable(unit) {
  state.reachable = (unit.hasMoved || unit.statuses.root > 0)
    ? new Map() : reachableTiles(state.board, state.units, unit);
}

function armAbility(ability, silent) {
  const unit = activeUnit();
  if (!unit || unit.hasActed || !abilityReady(unit, ability)) return;
  if (ability.kind === 'self') { useShieldWall(unit, ability); return; }
  state.armedAbility = ability.id;
  if (ability.kind === 'attack') {
    state.mode = 'target';
    state.targetTiles = tilesInRange(state.board, unit, unit.rangeMin, effectiveRangeMax(state.board, unit));
    state.hint = ability.name + ': click a beast in the red zone. Esc cancels.';
  } else if (ability.kind === 'aoe') {
    state.mode = 'aoe';
    state.targetTiles = tilesInRange(state.board, unit, 1, 3);
    state.hint = ability.name + ': click the centre of the 3x3 area.';
  } else if (ability.kind === 'heal') {
    state.mode = 'heal';
    state.targetTiles = tilesInRange(state.board, unit, 0, 3);
    state.hint = 'Mend: click a wounded ally in the green zone.';
  } else if (ability.kind === 'trap') {
    state.mode = 'trap';
    state.targetTiles = tilesInRange(state.board, unit, 1, 2)
      .filter((t) => !unitAt(state.units, t.x, t.y) && terrainAt(state.board, t.x, t.y).passable);
    state.hint = 'Root Trap: click an empty tile a beast will cross.';
  }
  if (!silent) sfx.select();
  refresh();
}

function currentAbility() {
  const unit = activeUnit();
  if (!unit) return null;
  return unit.abilities.find((a) => a.id === state.armedAbility) || unit.abilities[0];
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, state.frozen ? 0 : ms));

async function animateMove(unit, path) {
  const gen = generation;
  state.busy = true;
  for (const step of path.slice(1)) {
    if (gen !== generation) return false;
    unit.x = step.x; unit.y = step.y;
    sfx.move();
    const trapIndex = state.traps.findIndex((t) => t.x === step.x && t.y === step.y);
    if (trapIndex >= 0 && unit.side === 'enemy') {
      state.traps.splice(trapIndex, 1);
      dealDamage(unit, 4);
      unit.statuses.root = Math.max(unit.statuses.root || 0, 2);
      const c = tileCenter(step.x, step.y);
      state.effects.floatText(c.px, c.py - 44, 'ROOTED! -4', '#7bf1a8', true);
      state.effects.burst(c.px, c.py, '#7bf1a8', 20);
      sfx.trap();
      log('Root trap! ' + unit.name + ' takes 4 and is rooted.', 'good');
      refresh();
      await sleep(420);
      break;
    }
    refresh();
    await sleep(150);
  }
  state.busy = false;
  return gen === generation;
}

async function heroMoveTo(x, y) {
  const unit = activeUnit();
  computeReachable(unit);
  const entry = state.reachable.get(x + ',' + y);
  if (!entry || entry.cost === 0) return;
  const path = pathTo(state.reachable, x, y);
  state.pathPreview = null;
  if (await animateMove(unit, path)) {
    unit.hasMoved = true;
    log(unit.name + ' moves to ' + terrainAt(state.board, x, y).name.toLowerCase() + '.', '');
    maybeEndActivation();
  }
  refresh();
}

function strikeEffects(attacker, defender, result) {
  const c = tileCenter(defender.x, defender.y);
  if (result.hit) {
    state.effects.floatText(c.px, c.py - 52, '-' + result.damage, '#ffffff', true);
    if (result.absorbed) state.effects.floatText(c.px, c.py - 80, 'shield -' + result.absorbed, '#ffd166');
    if (result.applied) {
      state.effects.floatText(c.px, c.py - 80, result.applied.toUpperCase() + '!', '#ffb703');
    }
    state.effects.burst(c.px, c.py, defender.color, 18);
    state.effects.addShake(defender.boss ? 7 : 4);
    sfx.hit();
    if (result.killed) { sfx.death(); state.effects.ring(c.px, c.py, defender.color); }
  } else {
    state.effects.floatText(c.px, c.py - 52, 'MISS', '#bfe3dd', true);
    sfx.miss();
  }
}

async function heroAttack(defender, ability) {
  const unit = activeUnit();
  state.busy = true;
  sfx.swing();
  await sleep(200);
  const result = resolveAttack(state, unit, defender, ability);
  strikeEffects(unit, defender, result);
  if (result.hit) {
    log(unit.name + ' hits ' + defender.name + ' for ' + result.damage
      + (result.killed ? ' — it falls!' : ' (HP ' + defender.hp + ')')
      + (result.applied ? ' ' + result.applied.toUpperCase() + ' applied.' : ''),
      defender.side === 'enemy' ? 'good' : 'bad');
  } else {
    log(unit.name + ' misses ' + defender.name + ' — ' + result.why
      + ' (needed ' + result.preview.hit + '%, rolled ' + result.roll + ').', 'bad');
  }
  unit.hasActed = true;
  if (ability.cooldown) unit.cooldowns[ability.id] = ability.cooldown + 1;
  state.armedAbility = null;
  refresh();
  await sleep(480);

  // Counterattack: a surviving defender in range strikes back once.
  if (!checkBattleEnd() && result.preview.counter && defender.alive && unit.alive) {
    const counter = resolveAttack(state, defender, unit, null);
    strikeEffects(defender, unit, counter);
    log(counter.hit
      ? defender.name + ' counterattacks ' + unit.name + ' for ' + counter.damage + '!'
      : defender.name + ' counterattacks and misses — ' + counter.why + '.',
      counter.hit ? 'bad' : 'good');
    refresh();
    await sleep(480);
  }
  state.busy = false;
  if (ability.id === 'dashstrike' && unit.alive) {
    unit.hasMoved = false;
    log('Dash Strike: ' + unit.name + ' may move again.', 'good');
  }
  if (!checkBattleEnd()) maybeEndActivation();
  refresh();
}

async function heroAreaAttack(cx, cy, ability) {
  const unit = activeUnit();
  state.busy = true;
  const targets = state.units.filter((u) => u.alive && u.side === 'enemy'
    && Math.abs(u.x - cx) <= 1 && Math.abs(u.y - cy) <= 1);
  const c = tileCenter(cx, cy);
  state.effects.ring(c.px, c.py, ability.id === 'wave' ? '#4cc9f0' : '#ffd166');
  state.effects.addShake(5);
  sfx.slam();
  await sleep(260);
  if (!targets.length) log(ability.name + ' splashes harmlessly — no beasts inside.', 'bad');
  for (const target of targets) {
    const ghost = { ...unit, rangeMin: 0, rangeMax: 9 };
    const result = resolveAttack(state, ghost, target, ability);
    strikeEffects(unit, target, result);
    log(result.hit
      ? ability.name + ' hits ' + target.name + ' for ' + result.damage + (result.killed ? ' — it falls!' : '.')
      : ability.name + ' misses ' + target.name + ' — ' + result.why + '.',
      result.hit ? 'good' : 'bad');
    if (ability.id === 'wave' && target.alive) pushBack(target, unit);
  }
  unit.hasActed = true;
  unit.cooldowns[ability.id] = ability.cooldown + 1;
  state.armedAbility = null;
  refresh();
  await sleep(520);
  state.busy = false;
  if (!checkBattleEnd()) maybeEndActivation();
  refresh();
}

function pushBack(target, from) {
  const dx = Math.sign(target.x - from.x), dy = Math.sign(target.y - from.y);
  const nx = target.x + dx, ny = target.y + dy;
  if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS
      && terrainAt(state.board, nx, ny).passable && !unitAt(state.units, nx, ny)) {
    target.x = nx; target.y = ny;
    log(target.name + ' is pushed back by the wave!', 'good');
  }
}

function useShieldWall(unit, ability) {
  unit.shield = Math.max(unit.shield, 6);
  const c = tileCenter(unit.x, unit.y);
  state.effects.ring(c.px, c.py, '#ffd166');
  for (const ally of state.units.filter((u) => u.alive && u.side === 'hero'
      && manhattan(u.x, u.y, unit.x, unit.y) === 1)) {
    ally.shield = Math.max(ally.shield, 6);
    const ac = tileCenter(ally.x, ally.y);
    state.effects.floatText(ac.px, ac.py - 50, 'SHIELD 6', '#ffd166');
  }
  state.effects.floatText(c.px, c.py - 54, 'SHIELD WALL!', '#ffd166', true);
  sfx.shield();
  log('Shield Wall! ' + unit.name + ' and neighbours gain Shield 6.', 'good');
  unit.hasActed = true;
  unit.cooldowns[ability.id] = ability.cooldown + 1;
  state.armedAbility = null;
  if (!checkBattleEnd()) maybeEndActivation();
  refresh();
}

async function heroHeal(target, ability) {
  const unit = activeUnit();
  const healed = healUnit(target, ability.heal);
  const c = tileCenter(target.x, target.y);
  state.effects.floatText(c.px, c.py - 54, '+' + healed + ' HP', '#50dc8c', true);
  state.effects.ring(c.px, c.py, '#50dc8c');
  sfx.heal();
  log(unit.name + ' mends ' + target.name + ' for ' + healed + ' HP.', 'good');
  unit.hasActed = true;
  unit.cooldowns[ability.id] = ability.cooldown + 1;
  state.armedAbility = null;
  state.busy = true;
  refresh();
  await sleep(460);
  state.busy = false;
  if (!checkBattleEnd()) maybeEndActivation();
  refresh();
}

function heroTrap(x, y, ability) {
  const unit = activeUnit();
  state.traps.push({ x, y });
  const c = tileCenter(x, y);
  state.effects.floatText(c.px, c.py - 40, 'TRAP SET', '#7bf1a8');
  sfx.trap();
  log(unit.name + ' sets a root trap. First beast there is rooted.', 'good');
  unit.hasActed = true;
  unit.cooldowns[ability.id] = ability.cooldown + 1;
  state.armedAbility = null;
  if (!checkBattleEnd()) maybeEndActivation();
  refresh();
}

// ---------------------------------------------------------------- enemy turns

async function runEnemyActivation(enemy) {
  if (state.over || !enemy.alive) return;
  state.busy = true;

  // The Mire King's telegraphed slam lands first, as his action.
  if (enemy.boss && state.telegraph) {
    const zone = state.telegraph;
    state.telegraph = null;
    state.busy = true;
    log('The Mire King SLAMS the marked zone!', 'bad');
    sfx.slam();
    state.effects.addShake(9);
    const c = tileCenter(zone.x, zone.y);
    state.effects.burst(c.px, c.py, '#ff7b00', 42);
    state.effects.floatText(c.px, c.py - 60, 'SLAM!', '#ff7b00', true);
    for (const hero of state.units.filter((u) => u.alive && u.side === 'hero'
        && Math.abs(u.x - zone.x) <= 1 && Math.abs(u.y - zone.y) <= 1)) {
      const result = dealDamage(hero, zone.damage);
      const hc = tileCenter(hero.x, hero.y);
      state.effects.floatText(hc.px, hc.py - 52, '-' + zone.damage, '#ff7b00', true);
      log('Slam crushes ' + hero.name + ' for ' + zone.damage
        + (result.killed ? ' — she falls!' : ' (HP ' + hero.hp + ')'), 'bad');
    }
    enemy.hasActed = true;
    state.bossPhase = 'telegraph';
    refresh();
    await sleep(650);
    state.busy = false;
    if (!checkBattleEnd()) {
      // He still lumbers after the slam.
      const plan = planEnemyTurn(state, enemy);
      if (plan.path.length > 1) await animateMove(enemy, plan.path);
      enemy.hasMoved = true;
      advanceTurn();
    }
    refresh();
    return;
  }

  const plan = planEnemyTurn(state, enemy);
  if (plan.path.length > 1) {
    if (!(await animateMove(enemy, plan.path))) return;
  }
  enemy.hasMoved = true;
  if (!enemy.alive) { // died to a trap mid-move
    log(enemy.name + ' dies in the brambles!', 'good');
    state.busy = false;
    if (!checkBattleEnd()) advanceTurn();
    refresh();
    return;
  }

  // Boss alternates: mark a slam zone instead of a plain attack.
  if (enemy.boss && state.bossPhase === 'telegraph') {
    state.telegraph = planBossTelegraph(state, enemy);
    state.bossPhase = 'slam';
    enemy.hasActed = true;
    if (state.telegraph) {
      log('⚠ The Mire King marks a SLAM zone — move out of the orange tiles!', 'bad');
      const c = tileCenter(state.telegraph.x, state.telegraph.y);
      state.effects.floatText(c.px, c.py - 58, 'SLAM NEXT TURN!', '#ff7b00', true);
      sfx.trap();
    }
    state.busy = false;
    refresh();
    await sleep(650);
    if (!checkBattleEnd()) advanceTurn();
    refresh();
    return;
  }

  const target = plan.target && plan.target.alive && canTarget(state, enemy, plan.target)
    ? plan.target : null;
  if (target) {
    sfx.swing();
    await sleep(240);
    const result = resolveAttack(state, enemy, target, null);
    strikeEffects(enemy, target, result);
    log(result.hit
      ? enemy.name + ' hits ' + target.name + ' for ' + result.damage
        + (result.killed ? ' — she falls!' : ' (HP ' + target.hp + ')')
        + (result.applied ? ' POISONED!' : '')
      : enemy.name + ' misses ' + target.name + ' — ' + result.why + '.',
      result.hit ? 'bad' : 'good');
    enemy.hasActed = true;
    refresh();
    await sleep(560);
    // Heroes counterattack beasts too — positioning cuts both ways.
    if (!checkBattleEnd() && result.preview.counter && target.alive && enemy.alive) {
      const counter = resolveAttack(state, target, enemy, null);
      strikeEffects(target, enemy, counter);
      log(counter.hit
        ? target.name + ' counterattacks ' + enemy.name + ' for ' + counter.damage + '!'
        : target.name + ' counterattacks and misses.',
        counter.hit ? 'good' : 'bad');
      refresh();
      await sleep(520);
    }
  } else {
    enemy.hasActed = true;
    log(enemy.name + ' prowls closer, no prey in reach.', '');
    await sleep(300);
  }
  state.busy = false;
  if (!checkBattleEnd()) advanceTurn();
  refresh();
}

// ---------------------------------------------------------------- input

function tileFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (1280 / rect.width);
  const py = (event.clientY - rect.top) * (720 / rect.height);
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

function heroCanAct() {
  const unit = activeUnit();
  return unit && unit.side === 'hero' && !state.busy && !state.over && !overlayVisible();
}

function clickTile(x, y) {
  if (!heroCanAct()) return;
  const unit = activeUnit();
  const occupant = unitAt(state.units, x, y);
  state.cursor = { x, y };

  if (occupant && occupant.side === 'hero' && state.mode !== 'heal') {
    state.selectedId = occupant.id;
    if (occupant.id === unit.id && !unit.hasMoved && !unit.hasActed) {
      state.mode = state.mode === 'move' ? 'target' : 'move';
      if (state.mode === 'target') armAbility(unit.abilities[0], true);
      state.hint = state.mode === 'move'
        ? 'Click a blue tile to move.' : 'Click a beast in the red zone to attack.';
    }
    sfx.select();
    refresh();
    return;
  }
  if (state.mode === 'heal' && occupant && occupant.side === 'hero'
      && state.targetTiles.some((t) => t.x === x && t.y === y)) {
    heroHeal(occupant, currentAbility());
    return;
  }
  if (state.mode === 'aoe' && state.targetTiles.some((t) => t.x === x && t.y === y)) {
    heroAreaAttack(x, y, currentAbility());
    return;
  }
  if (state.mode === 'trap' && state.targetTiles.some((t) => t.x === x && t.y === y)) {
    heroTrap(x, y, currentAbility());
    return;
  }
  if (occupant && occupant.side === 'enemy' && !unit.hasActed) {
    const ability = currentAbility();
    if (ability.kind === 'attack' && canTarget(state, unit, occupant)) {
      heroAttack(occupant, ability);
      return;
    }
    state.selectedId = occupant.id;
    state.hint = occupant.name + ' is out of range (range '
      + unit.rangeMin + '-' + effectiveRangeMax(state.board, unit)
      + '). Move closer or pick another target.';
    sfx.miss();
    refresh();
    return;
  }
  if (!unit.hasMoved) {
    computeReachable(unit);
    if (state.reachable.has(x + ',' + y)) { heroMoveTo(x, y); return; }
  }
  refresh();
}

canvas.addEventListener('click', (event) => {
  const tile = tileFromEvent(event);
  if (tile) clickTile(tile.x, tile.y);
});
canvas.addEventListener('mousemove', (event) => {
  const tile = tileFromEvent(event);
  state.hover = tile;
  state.pathPreview = null;
  const unit = activeUnit();
  if (tile && unit && unit.side === 'hero' && !unit.hasMoved && state.mode === 'move') {
    computeReachable(unit);
    if (state.reachable.has(tile.x + ',' + tile.y)) {
      state.pathPreview = pathTo(state.reachable, tile.x, tile.y);
    }
  }
  refresh();
});

function computePreview() {
  const unit = activeUnit();
  if (!unit || unit.side !== 'hero' || !state.hover) return null;
  const occupant = unitAt(state.units, state.hover.x, state.hover.y);
  const ability = currentAbility();
  if (state.mode === 'heal' && occupant && occupant.side === 'hero') {
    return { kind: 'heal', target: occupant, amount: ability.heal };
  }
  if (state.mode === 'aoe' && state.targetTiles
      && state.targetTiles.some((t) => t.x === state.hover.x && t.y === state.hover.y)) {
    const inside = state.units.filter((u) => u.alive && u.side === 'enemy'
      && Math.abs(u.x - state.hover.x) <= 1 && Math.abs(u.y - state.hover.y) <= 1);
    return {
      kind: 'aoe', dmgMin: unit.dmgMin, dmgMax: unit.dmgMax, hit: 82,
      note: inside.length
        ? inside.length + ' beast' + (inside.length > 1 ? 's' : '') + ' inside: '
          + inside.map((u) => u.name).join(', ') + '.'
        : 'No beasts inside the 3x3.',
    };
  }
  if (occupant && occupant.side === 'enemy' && !unit.hasActed
      && ability.kind === 'attack' && canTarget(state, unit, occupant)) {
    return { kind: 'attack', target: occupant, data: previewAttack(state, unit, occupant, ability) };
  }
  return null;
}

function refresh() {
  if (!state) return;
  const unit = activeUnit();
  if (unit && unit.side === 'hero' && state.mode === 'move') computeReachable(unit);
  renderTurnOrder(state);
  renderPanel(state, computePreview(), { onAbility: (ability) => { if (heroCanAct()) armAbility(ability); } });
}

document.getElementById('btn-wait').addEventListener('click', () => {
  if (!heroCanAct()) return;
  const unit = activeUnit();
  unit.hasMoved = true;
  unit.hasActed = true;
  log(unit.name + ' waits, lantern raised.', '');
  advanceTurn();
  refresh();
});
document.getElementById('btn-move').addEventListener('click', () => {
  if (!heroCanAct()) return;
  state.mode = 'move';
  state.armedAbility = null;
  state.hint = 'Click a blue tile to move. Water costs +1.';
  refresh();
});
document.getElementById('btn-undo').addEventListener('click', cancelMode);
document.getElementById('btn-help').addEventListener('click', showHelp);
document.getElementById('btn-menu').addEventListener('click', showMissionSelect);
document.getElementById('btn-mute').addEventListener('click', toggleMute);

function toggleMute() {
  setMuted(!isMuted());
  document.getElementById('btn-mute').textContent = isMuted() ? 'SOUND OFF' : 'SOUND ON';
}

function cancelMode() {
  if (overlayVisible()) { hideOverlay(); return; }
  const unit = activeUnit();
  state.armedAbility = null;
  if (unit && unit.side === 'hero') {
    state.mode = unit.hasMoved ? 'target' : 'move';
    if (state.mode === 'target' && !unit.hasActed) armAbility(unit.abilities[0], true);
    state.selectedId = unit.id;
  }
  refresh();
}

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h' || key === '?') { overlayVisible() ? hideOverlay() : showHelp(); return; }
  if (key === 'm') { toggleMute(); return; }
  if (key === 'escape') { cancelMode(); return; }
  if (!heroCanAct()) return;
  const unit = activeUnit();
  const cursor = state.cursor || { x: unit.x, y: unit.y };
  const moves = {
    arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
    arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
  };
  if (moves[key]) {
    event.preventDefault();
    state.cursor = {
      x: Math.max(0, Math.min(COLS - 1, cursor.x + moves[key][0])),
      y: Math.max(0, Math.min(ROWS - 1, cursor.y + moves[key][1])),
    };
    state.hover = state.cursor;
    refresh();
  } else if (key === 'enter') {
    clickTile(cursor.x, cursor.y);
  } else if (key === ' ') {
    event.preventDefault();
    document.getElementById('btn-wait').click();
  } else if (key === 'tab') {
    event.preventDefault();
    const heroes = state.units.filter((u) => u.alive && u.side === 'hero');
    const index = heroes.findIndex((u) => u.id === state.selectedId);
    const next = heroes[(index + 1) % heroes.length];
    state.selectedId = next.id;
    state.cursor = { x: next.x, y: next.y };
    state.hover = state.cursor;
    refresh();
  } else if (['1', '2', '3'].includes(key)) {
    const ability = unit.abilities[Number(key) - 1];
    if (ability) armAbility(ability);
  }
});

// ---------------------------------------------------------------- overlays

function showMissionSelect() {
  const progress = loadProgress();
  const completed = progress.completed || [];
  const difficultyKey = state ? state.difficultyKey : 'standard';
  const seed = state ? state.seed : 42;
  showOverlay(
    '<h1>🏮 SALTMARSH BANNER</h1>'
    + '<p>Lantern wardens hold a flooded causeway against the mire beasts. '
    + 'Initiative turns, terrain that matters: reeds cover (-25% hit), high planks '
    + '(+10% hit, +1 range), slow floodwater, and a shrine that mends.</p>'
    + MISSIONS.map((mission, i) =>
      '<button class="mission-btn" data-mission="' + i + '">'
      + (completed.includes(mission.id) ? '<span class="done-mark">✓ DONE</span> ' : '')
      + mission.title + ' — ' + mission.objective
      + '<small>' + mission.briefing + '</small></button>').join('')
    + '<div class="row"><span style="font-weight:900;padding-top:11px">DIFFICULTY:</span>'
    + Object.entries(DIFFICULTIES).map(([key, d]) =>
      '<button data-difficulty="' + key + '" class="'
      + (key === difficultyKey ? 'primary' : '') + '">' + d.name.toUpperCase() + '</button>').join('')
    + '<button data-action="help">HOW TO PLAY (H)</button></div>'
    + '<p>Seed ' + seed + ' · progress saves in your browser · keyboard + mouse.</p>');
  document.querySelectorAll('[data-mission]').forEach((btn) => {
    btn.addEventListener('click', () => {
      newGame(Number(btn.dataset.mission), difficultyKey, seed);
    });
  });
  document.querySelectorAll('[data-difficulty]').forEach((btn) => {
    btn.addEventListener('click', () => {
      newGame(state ? state.missionIndex : 0, btn.dataset.difficulty, seed);
      showMissionSelect();
    });
  });
  bindOverlayActions();
}

function showHelp() {
  showOverlay(
    '<h1>How to play</h1>'
    + '<p>Each round, everyone acts in <b>turn order</b> (top bar, fastest first). '
    + 'On a warden\'s turn: <b>move once and act once, in either order</b>. '
    + 'Hover any beast in range for the full damage preview — hit chance with every reason, '
    + 'and a counterattack warning.</p>'
    + '<table>'
    + '<tr><td>Click</td><td>Blue tile = move · red beast = attack · ally = inspect</td></tr>'
    + '<tr><td>1 / 2 / 3</td><td>Arm an ability (attack, special, signature)</td></tr>'
    + '<tr><td>Tab</td><td>Cycle through wardens to inspect</td></tr>'
    + '<tr><td>WASD / arrows</td><td>Move the gold cursor · Enter confirms</td></tr>'
    + '<tr><td>Space</td><td>Wait / end this warden\'s turn</td></tr>'
    + '<tr><td>Esc</td><td>Cancel targeting</td></tr>'
    + '<tr><td>H · M</td><td>This help · mute sound</td></tr>'
    + '</table>'
    + '<h2>Terrain &amp; status</h2>'
    + '<p><b>Reeds</b> cover -25% hit · <b>high planks</b> +10% hit and +1 ranged range · '
    + '<b>floodwater</b> costs +1 move · <b>broken stone</b> blocks movement and sight · '
    + '<b>shrine</b> mends adjacent wardens each round. Flare marks (+15% hit taken), '
    + 'poison ticks, roots stop movement, shields absorb. Flanking a beast adds +15% hit.</p>'
    + '<div class="row"><button class="primary" data-action="close">BACK TO BATTLE</button></div>');
  bindOverlayActions();
}

function bindOverlayActions() {
  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'close') hideOverlay();
      else if (action === 'help') showHelp();
      else if (action === 'menu') showMissionSelect();
      else if (action === 'restart') newGame(state.missionIndex, state.difficultyKey, state.seed);
      else if (action === 'next') newGame(state.missionIndex + 1, state.difficultyKey, state.seed);
    });
  });
}

// ---------------------------------------------------------------- render loop

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state) {
    if (!state.frozen) {
      state.time += dt;
      state.effects.update(dt);
      for (const unit of state.units) unit.flash = Math.max(0, unit.flash - dt * 3);
    }
    const shake = state.effects.shakeOffset();
    ctx.save();
    ctx.translate(shake.dx, shake.dy);
    drawBackdrop(ctx, state.time);
    drawBoard(ctx, state);
    drawUnits(ctx, state);
    state.effects.draw(ctx);
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- screenshot scenes
// ?shot=cover|battle|ability|boss — frozen, seeded, rich mid-battle states.
// No timers run, effects hold still, and the same frame renders every time.

function place(kind, x, y, hp, statuses) {
  const unit = state.units.find((u) => u.kind === kind && u.alive);
  unit.x = x; unit.y = y;
  if (hp !== undefined) unit.hp = hp;
  if (statuses) Object.assign(unit.statuses, statuses);
  return unit;
}
function placeNth(kind, n, x, y, hp, statuses) {
  const unit = state.units.filter((u) => u.kind === kind)[n];
  unit.x = x; unit.y = y;
  if (hp !== undefined) unit.hp = hp;
  if (statuses) Object.assign(unit.statuses, statuses);
  return unit;
}
function setActive(unit, mode, hover) {
  state.activeId = unit.id;
  state.selectedId = unit.id;
  state.mode = mode;
  state.hover = hover;
  state.cursor = hover;
  unit.hasMoved = mode !== 'move';
  unit.hasActed = false;
  state.turnOrder = [...state.units].filter((u) => u.alive)
    .sort((a, b) => (a.id === unit.id ? -1 : b.id === unit.id ? 1 : b.speed - a.speed))
    .map((u) => u.id);
  state.turnIndex = 0;
}
function frozenLog(lines) {
  state.log = lines.map(([text, kind]) => ({ text, kind: kind || '' }));
}
function frozenEffects(items) {
  for (const [x, y, text, color] of items) {
    const c = tileCenter(x, y);
    state.effects.floatText(c.px, c.py - 54, text, color, true);
    state.effects.burst(c.px, c.py, color, 14);
  }
}

function setupShot(name) {
  const seed = Number(params.get('seed') || 42);
  if (name === 'cover') {
    newGame(0, 'standard', seed);
    state.round = 2;
    const archer = place('archer', 5, 1, 17);
    place('warden', 4, 4, 24).shield = 6;
    place('tidecaller', 6, 5, 19);
    place('runner', 7, 3, 22);
    placeNth('hound', 0, 3, 3, 11);
    placeNth('hound', 1, 9, 3, 16);
    placeNth('hound', 2, 2, 4, 9, { root: 1 });
    placeNth('spitter', 0, 8, 2, 15);
    placeNth('spitter', 1, 8, 5, 12, { flare: 2 });
    place('shellback', 9, 3, 27);
    state.traps = [{ x: 6, y: 3 }];
    setActive(archer, 'move', { x: 8, y: 2 });
    state.pathPreview = [{ x: 5, y: 1 }, { x: 4, y: 1 }, { x: 4, y: 2 }];
    state.hint = "Lantern Archer's turn — blue = move range · hover shows DMG / HIT preview";
    frozenLog([
      ['Warden hits Mire Hound for 8 (HP 11).', 'good'],
      ['Bog Spitter poisons Tidecaller!', 'bad'],
      ['Root trap! Mire Hound takes 4 and is rooted.', 'good'],
      ['Flare Shot marks Bog Spitter: +15% hit taken.', 'info'],
      ['— Round 2 — shrine mends Warden +3.', 'info'],
    ]);
    frozenEffects([[3, 3, '-8', '#ffffff'], [8, 5, 'FLARE!', '#ffb703']]);
  } else if (name === 'battle') {
    newGame(1, 'standard', seed);
    state.round = 3;
    updateObjectiveText();
    const warden = place('warden', 4, 4, 21);
    warden.shield = 6;
    place('archer', 5, 5, 14, { poison: 1 });
    place('tidecaller', 5, 3, 18);
    place('runner', 3, 5, 20);
    placeNth('hound', 0, 4, 3, 10);
    placeNth('hound', 1, 7, 3, 16);
    placeNth('hound', 2, 2, 6, 13);
    placeNth('hound', 3, 9, 6, 16);
    placeNth('spitter', 0, 5, 1, 15);
    placeNth('spitter', 1, 8, 6, 9, { flare: 1 });
    place('shellback', 1, 4, 29);
    setActive(warden, 'target', { x: 4, y: 3 });
    armAbility(warden.abilities[0], true);
    state.hover = { x: 4, y: 3 };
    state.cursor = { x: 4, y: 3 };
    state.hint = "Warden's turn — red zone = attack range · flanking the hound (+15% hit)";
    frozenLog([
      ['Bog Spitter misses Lantern Archer — the reeds swallowed the shot.', 'good'],
      ['Shield Wall! Warden and neighbours gain Shield 6.', 'good'],
      ['Mire Hound hits Warden for 5 (shield absorbs 5).', 'bad'],
      ['Tidecaller mends Lantern Archer for 9 HP.', 'good'],
      ['Protect the shrine: 4 rounds to go.', 'info'],
    ]);
    frozenEffects([[4, 3, '-7', '#ffffff'], [5, 5, '+9 HP', '#50dc8c']]);
  } else if (name === 'ability') {
    newGame(0, 'standard', seed);
    state.round = 2;
    const tide = place('tidecaller', 5, 5, 20);
    place('warden', 4, 4, 26).shield = 6;
    place('archer', 3, 6, 18);
    place('runner', 7, 5, 19);
    placeNth('hound', 0, 5, 3, 12);
    placeNth('hound', 1, 6, 3, 16);
    placeNth('hound', 2, 4, 3, 8, { flare: 2 });
    placeNth('spitter', 0, 5, 2, 15);
    placeNth('spitter', 1, 9, 2, 15);
    place('shellback', 8, 4, 31);
    setActive(tide, 'aoe', { x: 5, y: 3 });
    armAbility(tide.abilities[2], true);
    state.hover = { x: 5, y: 3 };
    state.cursor = { x: 5, y: 3 };
    state.hint = 'Breaking Wave armed — gold 3x3 hits 4 beasts and pushes them back';
    frozenLog([
      ['Flare Shot marks Mire Hound: +15% hit taken.', 'info'],
      ['Bramble Runner flanks Shellback for 11!', 'good'],
      ['Shellback hits Warden for 7 (HP 26).', 'bad'],
      ['Tidecaller readies Breaking Wave…', 'info'],
    ]);
    frozenEffects([[4, 3, 'FLARE!', '#ffb703'], [8, 4, '-11', '#ffffff']]);
  } else if (name === 'boss') {
    newGame(2, 'standard', seed);
    state.round = 4;
    const runner = place('archer', 4, 4, 15);
    place('warden', 4, 5, 19).shield = 6;
    place('runner', 5, 5, 16);
    place('tidecaller', 7, 6, 21);
    place('boss', 5, 2, 38, { flare: 2 });
    placeNth('hound', 0, 2, 3, 10);
    placeNth('hound', 1, 8, 3, 14);
    placeNth('spitter', 0, 1, 1, 15);
    placeNth('spitter', 1, 9, 1, 11);
    place('shellback', 9, 5, 26);
    state.telegraph = {
      x: 5, y: 5, damage: 11,
      tiles: [4, 5, 6].flatMap((x) => [4, 5, 6].map((y) => ({ x, y }))),
    };
    setActive(runner, 'move', { x: 5, y: 2 });
    state.pathPreview = [{ x: 4, y: 4 }, { x: 3, y: 4 }, { x: 3, y: 5 }, { x: 3, y: 6 }];
    state.hint = '⚠ SLAM zone marked — move out of the orange tiles, then strike the King!';
    frozenLog([
      ['⚠ The Mire King marks a SLAM zone — move out!', 'bad'],
      ['Flare Shot marks the Mire King: +15% hit taken.', 'info'],
      ['Warden hits Mire King for 9 (HP 38).', 'good'],
      ['Bog Spitter poisons Bramble Runner!', 'bad'],
      ['Defeat the Mire King to win.', 'info'],
    ]);
    frozenEffects([[5, 2, '-9', '#ffffff']]);
  }
  state.frozen = true;
  state.time = 1.25;
  state.effects.frozen = true;
  state.busy = false;
  hideOverlay();
  refresh();
}

// ---------------------------------------------------------------- boot

const bootSeed = Number(params.get('seed') || 42);
if (SHOT && ['cover', 'battle', 'ability', 'boss'].includes(SHOT)) {
  setupShot(SHOT);
} else {
  const missionParam = params.get('mission');
  const startIndex = missionParam
    ? Math.max(0, MISSIONS.findIndex((m) => m.id === missionParam)) : 0;
  newGame(startIndex, params.get('difficulty') || 'standard', bootSeed);
  if (!missionParam) showMissionSelect();
}
requestAnimationFrame(frame);
