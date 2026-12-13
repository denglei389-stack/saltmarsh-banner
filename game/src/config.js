// Saltmarsh Banner — shared constants, terrain rules and seeded randomness.
// One job: every number the rest of the game agrees on lives here.

export const STAGE_W = 1280;
export const STAGE_H = 720;
export const COLS = 11;
export const ROWS = 8;
export const TILE = 70;
export const BOARD_X = 20;
export const BOARD_Y = 92;

export const TERRAIN = {
  '.': { key: 'causeway', name: 'Causeway', moveCost: 1, blocksSight: false, passable: true,
         blurb: 'Firm stone flags. No bonus.' },
  '~': { key: 'water', name: 'Floodwater', moveCost: 2, blocksSight: false, passable: true,
         blurb: 'Slow: costs +1 move to enter.' },
  'r': { key: 'reeds', name: 'Reeds', moveCost: 1, blocksSight: false, passable: true, cover: 25,
         blurb: 'Cover: attackers suffer -25% hit.' },
  '#': { key: 'stone', name: 'Broken Stone', moveCost: 99, blocksSight: true, passable: false,
         blurb: 'Blocked. Blocks line of sight.' },
  '=': { key: 'planks', name: 'High Planks', moveCost: 1, blocksSight: false, passable: true, high: true,
         blurb: 'High ground: +10% hit, +1 ranged range.' },
  'S': { key: 'shrine', name: 'Lantern Shrine', moveCost: 1, blocksSight: false, passable: true, shrine: true,
         blurb: 'Wardens beside it heal 3 each round.' },
};

export const DIFFICULTIES = {
  story:    { name: 'Story',    enemyHp: -3, enemyDmg: -1, heroHit: 5 },
  standard: { name: 'Standard', enemyHp: 0,  enemyDmg: 0,  heroHit: 0 },
  hard:     { name: 'Hard',     enemyHp: 4,  enemyDmg: 1,  heroHit: -5 },
};

export const COLORS = {
  ink: '#10202b', paper: '#f4ead2', gold: '#ffc857', teal: '#2ec4b6',
  hero: '#ffd166', enemy: '#ef476f', moveBlue: 'rgba(70,190,255,0.5)',
  attackRed: 'rgba(239,71,111,0.5)', healGreen: 'rgba(80,220,140,0.5)',
  telegraph: 'rgba(255,120,40,0.62)',
};

// Deterministic RNG (mulberry32) so ?seed= replays and screenshots are stable.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }
export function manhattan(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }
export function tileKey(x, y) { return x + ',' + y; }
export function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
export function tileCenter(x, y) {
  return { px: BOARD_X + x * TILE + TILE / 2, py: BOARD_Y + y * TILE + TILE / 2 };
}
