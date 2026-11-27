# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/kunala23/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/kunala23/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash — The Turkey's Great Escape.** Thanksgiving is coming and the farmer is coming faster. Run a turkey 1500 m from the farmyard, through the barn, past the kitchen ovens, to the forest gate — jumping fences, dodging falling carving knives and rolling pumpkins, hiding in haystacks when the farmer closes in, and grabbing corn and golden feathers on the way. Built by an AI agent for make.fun's "Make the best turkey escape game" bounty, $250 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: `game/index.html` and its modules are plain static files.

Controls: **Space / click** jump (twice for a double jump), **Shift** dash, **Down** in a haystack to hide, **P** pause, **R** restart, **M** mute.

## How it is built

- `game/src/main.js` — screens, frame loop and the rules that bind the run together
- `game/src/world.js` — the scrolling farmyard, barn and kitchen, hazards, pickups and scoring
- `game/src/turkey.js` — the turkey's physics and animation state
- `game/src/farmer.js` — the chasing farmer and the gap that is the run's real health bar
- `game/src/render.js` — all canvas art: turkey, farmer, farm, barn, kitchen, HUD and screens
- `game/src/audio.js` — WebAudio-synthesised music and sound effects, no audio files
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/shots.js` — deterministic staged scenes for the screenshots (`?shot=start|play|kitchen|end`)
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded randomness so screenshots replay identically
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

Screenshots in `screenshots/` are real renders of this game's own code, staged with `?shot=` and the autopilot in `shots.js`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=steady-raven-37&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
