// Saltmarsh Banner — the DOM heads-up display around the canvas.
// One job: turn order queue, unit card, damage preview, abilities, log.
// Game rules never live here; main.js owns state and passes it in.
import { terrainAt } from './pathfinding.js';
import { statusLabels, abilityReady } from './units.js';

const $ = (id) => document.getElementById(id);

export function renderTurnOrder(state) {
  const wrap = $('turn-order');
  wrap.innerHTML = '';
  const order = state.turnOrder
    .map((id) => state.units.find((u) => u.id === id))
    .filter((u) => u && u.alive);
  // Rotate so the active unit leads the queue the player reads.
  const activeIndex = Math.max(0, order.findIndex((u) => u.id === state.activeId));
  const queue = order.slice(activeIndex).concat(order.slice(0, activeIndex));
  for (const unit of queue.slice(0, 9)) {
    const chip = document.createElement('div');
    chip.className = 'turn-chip ' + unit.side
      + (unit.id === state.activeId ? ' active' : '')
      + (unit.hasMoved && unit.hasActed ? ' done' : '');
    const shortName = {
      warden: 'Warden', archer: 'Archer', tidecaller: 'Tide', runner: 'Runner',
      hound: 'Hound', spitter: 'Spitter', shellback: 'Shell', boss: 'KING',
    }[unit.kind] || unit.name;
    chip.innerHTML = '<div class="chip-icon" style="color:' + unit.color + '">'
      + unit.icon + '</div><div class="chip-name">' + shortName + '</div>';
    chip.title = unit.name + ' · HP ' + unit.hp + '/' + unit.maxHp + ' · speed ' + unit.speed;
    wrap.appendChild(chip);
  }
}

export function renderPanel(state, preview, callbacks) {
  $('mission-line').textContent = state.mission.title;
  $('objective-text').textContent = state.objectiveText;
  $('round-line').textContent = 'ROUND ' + state.round
    + (state.mission.surviveRounds ? ' / ' + state.mission.surviveRounds : '')
    + ' · SEED ' + state.seed + ' · ' + state.difficulty.name.toUpperCase()
    + ' · BEASTS LEFT ' + state.units.filter((u) => u.alive && u.side === 'enemy').length;

  const unit = state.units.find((u) => u.id === state.selectedId)
    || state.units.find((u) => u.id === state.activeId);
  if (unit) {
    $('unit-card').style.borderLeftColor = unit.color;
    $('unit-name').textContent = unit.name + (unit.id === state.activeId ? ' — YOUR TURN' : '');
    $('unit-role').textContent = unit.role;
    $('hp-text').textContent = 'HP ' + unit.hp + '/' + unit.maxHp;
    const fill = $('hp-fill');
    fill.style.width = Math.max(0, (unit.hp / unit.maxHp) * 100) + '%';
    fill.style.background = unit.hp / unit.maxHp > 0.5 ? '#50dc8c'
      : unit.hp / unit.maxHp > 0.25 ? '#ffb703' : '#ef476f';
    $('unit-stats').textContent = 'MOVE ' + unit.move
      + ' · RANGE ' + unit.rangeMin + (unit.rangeMax > unit.rangeMin ? '-' + unit.rangeMax : '')
      + ' · DMG ' + unit.dmgMin + '-' + unit.dmgMax
      + (unit.armor ? ' · ARMOR ' + unit.armor : '')
      + ' · SPEED ' + unit.speed;
    const labels = statusLabels(unit);
    $('unit-status').textContent = labels.length ? labels.join('   ') : '';
  }

  renderPreview(state, preview);
  renderAbilities(state, callbacks);
  renderTerrain(state);
  renderLog(state);

  const active = state.units.find((u) => u.id === state.activeId);
  const heroTurn = active && active.side === 'hero' && !state.over && !state.busy;
  $('btn-move').disabled = !heroTurn || active.hasMoved || active.statuses.root > 0;
  $('btn-move').textContent = active && active.hasMoved ? 'MOVED' : 'MOVE';
  $('btn-wait').disabled = !heroTurn;
  $('hint').textContent = state.hint;
}

function renderPreview(state, preview) {
  const body = $('preview-body');
  if (!preview) {
    body.innerHTML = state.mode === 'move'
      ? 'Blue tiles are in move range. Water costs +1. Hover a tile to preview the path.'
      : 'Hover a beast in range to see damage, hit chance and why.';
    return;
  }
  if (preview.kind === 'heal') {
    body.innerHTML = '<span class="big">HEAL ' + preview.amount + ' HP</span> → '
      + preview.target.name + ' (' + preview.target.hp + '/' + preview.target.maxHp + ')'
      + '<div class="why">Mend always lands. Click to heal.</div>';
    return;
  }
  if (preview.kind === 'aoe') {
    body.innerHTML = '<span class="big">AREA DMG ' + preview.dmgMin + '-' + preview.dmgMax
      + '</span> · HIT ' + preview.hit + '%'
      + '<div class="why">' + preview.note + ' Click the centre tile to unleash.</div>';
    return;
  }
  const p = preview.data;
  body.innerHTML = '<span class="big">DMG ' + p.dmgMin + '-' + p.dmgMax
    + ' · HIT ' + p.hit + '%</span> vs ' + preview.target.name
    + ' (HP ' + preview.target.hp + ')'
    + '<div class="why">' + p.reasons.join(' · ')
    + (p.applies ? ' · applies ' + p.applies.toUpperCase() : '')
    + (p.counter ? ' · ⚠ counterattack if it survives' : ' · no counterattack')
    + '</div>';
}

function renderAbilities(state, callbacks) {
  const wrap = $('abilities');
  wrap.innerHTML = '';
  const active = state.units.find((u) => u.id === state.activeId);
  if (!active || active.side !== 'hero') {
    wrap.innerHTML = '<button class="ability" disabled><span class="ab-name">Enemy turn…</span>'
      + '<span class="ab-text">Watch the turn order. Your next warden is coming.</span></button>';
    return;
  }
  active.abilities.forEach((ability, i) => {
    const btn = document.createElement('button');
    const cd = active.cooldowns[ability.id] || 0;
    btn.className = 'ability' + (state.armedAbility === ability.id ? ' armed' : '');
    btn.disabled = active.hasActed || cd > 0 || state.busy || state.over;
    btn.innerHTML = '<span class="ab-name"><span class="ab-key">[' + (i + 1) + ']</span> '
      + ability.name + (cd > 0 ? ' · CD ' + cd : '') + '</span>'
      + '<span class="ab-text">' + ability.text + '</span>';
    btn.addEventListener('click', () => callbacks.onAbility(ability));
    wrap.appendChild(btn);
  });
}

function renderTerrain(state) {
  if (!state.hover) return;
  const terrain = terrainAt(state.board, state.hover.x, state.hover.y);
  const occupant = state.units.find((u) => u.alive && u.x === state.hover.x && u.y === state.hover.y);
  $('terrain-name').textContent = terrain.name
    + (occupant ? ' — ' + occupant.name + ' HP ' + occupant.hp + '/' + occupant.maxHp : '');
  $('terrain-text').textContent = terrain.blurb;
}

function renderLog(state) {
  const list = $('log');
  list.innerHTML = '';
  for (const entry of state.log.slice(-4)) {
    const li = document.createElement('li');
    li.className = entry.kind || '';
    li.textContent = entry.text;
    list.appendChild(li);
  }
}

export function showOverlay(html) {
  $('overlay-card').innerHTML = html;
  $('overlay').classList.remove('hidden');
}
export function hideOverlay() {
  $('overlay').classList.add('hidden');
}
export function overlayVisible() {
  return !$('overlay').classList.contains('hidden');
}
export { abilityReady };
