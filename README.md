# saltmarsh-banner

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/denglei389-stack/saltmarsh-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/denglei389-stack/saltmarsh-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Saltmarsh Banner**

A complete turn-based tactics game in the browser. Lantern wardens hold a
flooded causeway against mire beasts: initiative turn order, terrain that
changes the plan, damage previews that explain every percentage, and a boss
who telegraphs his slam a turn ahead. Pure static files — no build step, no
libraries, no network requests, all art drawn procedurally on canvas and all
sound synthesized with WebAudio.

## Run

```sh
node serve.ts            # serves game/ on http://localhost:8080
# or any static server pointed at game/
```

Bundle check (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

Each round everyone acts in **turn order** (top bar, fastest first). On a
warden's turn you may **move once and act once, in either order**. Hover a
beast in range for the damage preview: damage band, hit chance with every
reason (reeds cover −25%, high planks +10%, flanking +15%, flare mark +15%),
and whether it will counterattack.

- **Warden** — tank. Shield Wall shields neighbours; Causeway Slam roots.
- **Lantern Archer** — range 2–3. Flare Shot marks prey; Reed Volley is a 3×3.
- **Tidecaller** — Mend heals 9; Breaking Wave damages and pushes a 3×3.
- **Bramble Runner** — move 6, flank damage, Root Traps, Dash Strike.

Beasts: fast **Mire Hounds** hunt the weakest warden, **Bog Spitters** poison
from range 2–3 and keep their distance, armored **Shellbacks** shrug off 2
damage per hit, and the **Mire King** marks an orange 3×3 slam zone that lands
next turn — step out.

Terrain: floodwater costs +1 move, reeds give cover, high planks give +10%
hit and +1 ranged range, broken stone blocks movement and sight, and the
lantern shrine mends adjacent wardens each round.

Three missions: rout the beasts, protect the shrine for 6 rounds, defeat the
Mire King. Story / Standard / Hard difficulty, seeded RNG, campaign progress
in `localStorage`.

## Controls

| Input | Action |
|---|---|
| Click blue tile / red beast | Move / attack (ally = inspect) |
| `1` `2` `3` | Arm an ability |
| `Tab` | Cycle wardens to inspect |
| `WASD` / arrows + `Enter` | Gold cursor, confirm |
| `Space` | Wait / end turn |
| `Esc` | Cancel targeting |
| `H` / `M` | Help / mute |

## URL parameters

- `?seed=42` — deterministic RNG seed (shown in the HUD).
- `?mission=causeway|shrine|mireking` — jump straight into a mission.
- `?difficulty=story|standard|hard`
- `?shot=cover|battle|ability|boss` — frozen, seeded screenshot scenes
  (move range + preview, attack range + log, AoE targeting, boss slam
  telegraph). `shots.json` lists the captures in `screenshots/`.

## Source layout

`game/src/` is split one job per file: `config.js` (constants, terrain,
seeded RNG), `maps.js` (missions), `units.js` (classes, abilities, status),
`pathfinding.js` (movement, sight), `combat.js` (hit maths, previews),
`enemy-ai.js` (beast brains, boss telegraph), `render-board.js`,
`render-units.js`, `effects.js`, `audio.js`, `hud.js`, and `main.js`
(state, turn flow, input, screenshot scenes).

## License

MIT — see `LICENSE`.
