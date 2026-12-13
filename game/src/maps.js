// Saltmarsh Banner — the three campaign missions.
// One job: map layouts, briefings, objectives and starting forces.
// Legend: . causeway  ~ floodwater  r reeds  # broken stone  = high planks  S shrine

export const MISSIONS = [
  {
    id: 'causeway',
    title: 'Mission 1 · The Flooded Causeway',
    short: 'Flooded Causeway',
    briefing: 'Mire beasts are crossing at dusk. Hold the causeway, use the reeds for cover, and drive every beast back into the flood.',
    objective: 'Defeat all mire beasts',
    objectiveKind: 'rout',
    rows: [
      '~~r..#..r~~',
      '~r..===..r~',
      '..r.~~~.r..',
      '.#..~S~..#.',
      '..r.~~~.r..',
      '~r..===..r~',
      '~~r..#..r~~',
      '...r...r...',
    ],
    heroes: [
      { kind: 'warden', x: 4, y: 6 }, { kind: 'archer', x: 3, y: 7 },
      { kind: 'tidecaller', x: 6, y: 7 }, { kind: 'runner', x: 7, y: 6 },
    ],
    enemies: [
      { kind: 'hound', x: 2, y: 1 }, { kind: 'hound', x: 8, y: 1 },
      { kind: 'spitter', x: 5, y: 0 }, { kind: 'hound', x: 1, y: 3 },
      { kind: 'shellback', x: 9, y: 3 }, { kind: 'spitter', x: 5, y: 2 },
    ],
  },
  {
    id: 'shrine',
    title: 'Mission 2 · Six Bells at the Shrine',
    short: 'Shrine of Six Bells',
    briefing: 'The shrine lantern must burn until the sixth bell. Beasts will throw themselves at the wardens — heal beside the shrine and root the fast ones.',
    objective: 'Protect the shrine: survive 6 rounds',
    objectiveKind: 'survive',
    surviveRounds: 6,
    rows: [
      'r~~..#..~~r',
      '~r.===== .r'.replace(' ', '.'),
      '..r.~~~.r..',
      '.#..rSr..#.',
      '..r.~~~.r..',
      '~..=====..~',
      'r~~..#..~~r',
      '..r.....r..',
    ],
    heroes: [
      { kind: 'warden', x: 4, y: 4 }, { kind: 'archer', x: 5, y: 5 },
      { kind: 'tidecaller', x: 6, y: 4 }, { kind: 'runner', x: 5, y: 3 },
    ],
    enemies: [
      { kind: 'hound', x: 0, y: 0 }, { kind: 'hound', x: 10, y: 0 },
      { kind: 'spitter', x: 5, y: 0 }, { kind: 'shellback', x: 0, y: 7 },
      { kind: 'hound', x: 10, y: 7 }, { kind: 'spitter', x: 2, y: 7 },
      { kind: 'hound', x: 8, y: 7 },
    ],
  },
  {
    id: 'mireking',
    title: 'Mission 3 · The Mire King',
    short: 'The Mire King',
    briefing: 'Something old has put on a crown of reeds. When the orange zone appears, the King slams it next turn — step out, mark him with flare, and strike together.',
    objective: 'Defeat the Mire King',
    objectiveKind: 'boss',
    rows: [
      '~~r..#..r~~',
      '~r.===== .r'.replace(' ', '.'),
      '..#..~..#..',
      '.r..rSr..r.',
      '..r.~~~.r..',
      '~r..===..r~',
      '~~..#.#..~~',
      '...r...r...',
    ],
    heroes: [
      { kind: 'warden', x: 4, y: 6 }, { kind: 'archer', x: 3, y: 7 },
      { kind: 'tidecaller', x: 7, y: 7 }, { kind: 'runner', x: 7, y: 6 },
    ],
    enemies: [
      { kind: 'boss', x: 5, y: 1 }, { kind: 'hound', x: 2, y: 2 },
      { kind: 'hound', x: 8, y: 2 }, { kind: 'spitter', x: 1, y: 0 },
      { kind: 'shellback', x: 9, y: 4 }, { kind: 'spitter', x: 9, y: 0 },
    ],
  },
];

export function missionById(id) {
  return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
}
