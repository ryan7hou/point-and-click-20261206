# The Last Light — a point-and-click lighthouse mystery

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/ryan7hou/point-and-click-20261206/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/ryan7hou/point-and-click-20261206/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Entry for the make.fun bounty [“Make the best point and click game”](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
($100, 50 places, top prize $20; deadline 2026-12-08 04:00 CST).

Gullrock Lighthouse. A storm is coming in off the sea, and the great lamp
has gone dark. Somewhere out there a ship is feeling its way toward the
rocks. You are Wren, the new keeper's apprentice: relight the lamp, and aim
the beam at the red buoy — before the ship reaches the reef.

## How to play

- Click things to look at them — or to use them. Wren walks over first,
  then acts.
- Click an inventory item to arm it, then click a hotspot to use it on
  that thing. Click it again (or press Esc) to put it away.
- Keys 1–5 arm inventory items. M mutes. R restarts from the end screen.
- Hovering a hotspot shows what it is and changes the cursor.

## The puzzles

- The lamp needs oil, a spark, and a lens that points the right way.
- The oil line is shut: the valve is down in the boiler room.
- The starter motor is dead, so the old ways will have to do — oil and a
  match. The cat knows where the matches are.
- The lens is stiff: the brass crank is locked in the old cabinet, and the
  key hangs in the lamp room.
- The keeper's logbook says it plainly: "Valve, then oil, then a spark.
  The beam must find the red buoy — never the town." The cat remembers
  whether you were kind to it, and it will tell you when the light is
  pointing wrong.

## Run it

No build step, no network: everything is static files under `game/`.

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshots live in `screenshots/` (the first by name is the cover).
`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` with the vendored make.fun
library. Outside the grader, `MAKEFUN_OUTPUT_DIR` stands in for `/output`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell, one canvas.
- `game/src/config.js` — tuning numbers and colours.
- `game/src/data.js` — story, dialogue, item and logbook text.
- `game/src/state.js` — game state, inventory, dialogue queue.
- `game/src/world.js` — the three rooms, hotspots, and the puzzle chain.
- `game/src/render.js` — everything painted on the canvas.
- `game/src/input.js` — mouse and keyboard, walk-then-act.
- `game/src/audio.js` — procedural WebAudio sounds, no audio files.
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=`).
- `game/src/main.js` — boot and the game loop.
- `main.ts` — the hand-in program. `serve.ts` — a tiny static server.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
