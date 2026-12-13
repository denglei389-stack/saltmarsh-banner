// Saltmarsh Banner — unit classes, abilities and status effects.
// One job: who everyone is. Behaviour lives in combat.js and enemy-ai.js.

export const HERO_CLASSES = {
  warden: {
    name: 'Warden', role: 'Tank · Shield', hp: 30, move: 4, speed: 5,
    rangeMin: 1, rangeMax: 1, dmgMin: 6, dmgMax: 9, color: '#ffd166', dark: '#8a5a12',
    icon: 'SHIELD', blurb: 'Holds the causeway. Guard aura shields neighbours.',
    abilities: [
      { id: 'attack', name: 'Lantern Mace', key: '1', kind: 'attack', cooldown: 0,
        text: 'Melee strike, DMG 6-9.' },
      { id: 'shieldwall', name: 'Shield Wall', key: '2', kind: 'self', cooldown: 3,
        text: 'You + neighbours: Shield 6.' },
      { id: 'slam', name: 'Causeway Slam', key: '3', kind: 'attack', cooldown: 3,
        dmgBonus: 3, applies: 'root', text: 'Melee +3 DMG and Roots the target.' },
    ],
  },
  archer: {
    name: 'Lantern Archer', role: 'Ranged · Flare', hp: 20, move: 4, speed: 8,
    rangeMin: 2, rangeMax: 3, dmgMin: 5, dmgMax: 8, color: '#7bf1a8', dark: '#14532d',
    icon: 'BOW', blurb: 'Shoots over water. Flare marks prey for everyone.',
    abilities: [
      { id: 'attack', name: 'Lantern Arrow', key: '1', kind: 'attack', cooldown: 0,
        text: 'Range 2-3 shot, DMG 5-8.' },
      { id: 'flare', name: 'Flare Shot', key: '2', kind: 'attack', cooldown: 2,
        applies: 'flare', text: 'Marks: +15% hit taken, burns 2.' },
      { id: 'volley', name: 'Reed Volley', key: '3', kind: 'aoe', cooldown: 4, radius: 1,
        text: '3x3 arrow rain, DMG 4-6.' },
    ],
  },
  tidecaller: {
    name: 'Tidecaller', role: 'Healer · Wave', hp: 21, move: 4, speed: 6,
    rangeMin: 1, rangeMax: 2, dmgMin: 4, dmgMax: 7, color: '#4cc9f0', dark: '#0b3b54',
    icon: 'WAVE', blurb: 'Mends wardens and pushes beasts off the stones.',
    abilities: [
      { id: 'attack', name: 'Tide Bolt', key: '1', kind: 'attack', cooldown: 0,
        text: 'Range 1-2 bolt, DMG 4-7.' },
      { id: 'mend', name: 'Mend', key: '2', kind: 'heal', cooldown: 1, heal: 9,
        text: 'Heal an ally in range 3 for 9 HP.' },
      { id: 'wave', name: 'Breaking Wave', key: '3', kind: 'aoe', cooldown: 3, radius: 1,
        text: '3x3 wave DMG 4-7 + push.' },
    ],
  },
  runner: {
    name: 'Bramble Runner', role: 'Scout · Traps', hp: 22, move: 6, speed: 10,
    rangeMin: 1, rangeMax: 1, dmgMin: 5, dmgMax: 9, color: '#f4a261', dark: '#6b3410',
    icon: 'LEAF', blurb: 'Fastest warden. Flanking hits harder; roots hounds.',
    abilities: [
      { id: 'attack', name: 'Bramble Knife', key: '1', kind: 'attack', cooldown: 0,
        text: 'Melee strike, DMG 5-9. Flank +3.' },
      { id: 'trap', name: 'Root Trap', key: '2', kind: 'trap', cooldown: 2,
        text: 'Trap: first beast Rooted + 4 DMG.' },
      { id: 'dashstrike', name: 'Dash Strike', key: '3', kind: 'attack', cooldown: 3,
        dmgBonus: 2, text: 'Melee +2 DMG, then move again after.' },
    ],
  },
};

export const ENEMY_CLASSES = {
  hound: {
    name: 'Mire Hound', role: 'Fast melee', hp: 16, move: 6, speed: 9,
    rangeMin: 1, rangeMax: 1, dmgMin: 4, dmgMax: 7, color: '#ef476f', dark: '#5c1030',
    icon: 'HOUND', blurb: 'Runs down the weakest warden it can reach.',
  },
  spitter: {
    name: 'Bog Spitter', role: 'Poison ranged', hp: 15, move: 4, speed: 7,
    rangeMin: 2, rangeMax: 3, dmgMin: 3, dmgMax: 6, color: '#b8f135', dark: '#3d5a06',
    icon: 'SPIT', blurb: 'Keeps its distance and poisons from range 2-3.',
    applies: 'poison',
  },
  shellback: {
    name: 'Shellback', role: 'Armored slow', hp: 34, move: 3, speed: 3,
    rangeMin: 1, rangeMax: 1, dmgMin: 6, dmgMax: 10, color: '#c77dff', dark: '#3c096c',
    icon: 'SHELL', armor: 2, blurb: 'Armor shrugs off 2 damage from every hit.',
  },
  boss: {
    name: 'Mire King', role: 'BOSS · Slam', hp: 62, move: 3, speed: 4,
    rangeMin: 1, rangeMax: 1, dmgMin: 8, dmgMax: 12, color: '#ff7b00', dark: '#571f00',
    icon: 'KING', armor: 1, boss: true,
    blurb: 'Telegraphs an orange slam zone, then crushes it.',
  },
};

export const STATUS_INFO = {
  poison: { label: 'POISON', color: '#b8f135', text: 'Takes 3 damage at turn start.' },
  root:   { label: 'ROOT',   color: '#7bf1a8', text: 'Cannot move this turn.' },
  shield: { label: 'SHIELD', color: '#ffd166', text: 'Absorbs damage first.' },
  flare:  { label: 'FLARE',  color: '#ffb703', text: '+15% hit taken, burns 2/turn.' },
};

let nextUnitId = 1;
export function makeUnit(kind, side, x, y, difficulty) {
  const def = side === 'hero' ? HERO_CLASSES[kind] : ENEMY_CLASSES[kind];
  const hpBonus = side === 'enemy' && difficulty ? difficulty.enemyHp : 0;
  return {
    id: nextUnitId++, kind, side, x, y,
    name: def.name, role: def.role, icon: def.icon,
    color: def.color, dark: def.dark, blurb: def.blurb,
    hp: def.hp + hpBonus, maxHp: def.hp + hpBonus,
    move: def.move, speed: def.speed,
    rangeMin: def.rangeMin, rangeMax: def.rangeMax,
    dmgMin: def.dmgMin, dmgMax: def.dmgMax,
    armor: def.armor || 0, boss: !!def.boss, applies: def.applies || null,
    abilities: def.abilities || [{ id: 'attack', name: 'Attack', key: '1', kind: 'attack', cooldown: 0, text: '' }],
    cooldowns: {}, statuses: {}, shield: 0,
    hasMoved: false, hasActed: false, alive: true, flash: 0, bobSeed: (x * 7 + y * 13) % 10,
  };
}

export function abilityReady(unit, ability) {
  return (unit.cooldowns[ability.id] || 0) <= 0;
}
export function statusLabels(unit) {
  const out = [];
  if (unit.shield > 0) out.push('SHIELD ' + unit.shield);
  for (const key of Object.keys(unit.statuses)) {
    if (unit.statuses[key] > 0) out.push(STATUS_INFO[key].label + ' ' + unit.statuses[key]);
  }
  return out;
}
