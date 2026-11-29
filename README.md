[![Make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ChristaNavisa/wreckyard-physics-sandbox/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ChristaNavisa/wreckyard-physics-sandbox/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

# WRECKYARD — Physics Sandbox

Build it, break it, rebuild it better. WRECKYARD is a complete 2D physics
sandbox game that runs offline in a desktop browser from static files.

## The game

A verlet physics yard with breakable structures: drag wood and steel beams
between points, hang ropes, stack crates, roll iron balls, build carts from
wheels, float things with balloons, and blow it all up with TNT. Joints snap
under real load, towers topple, bridges sag and snap, and the cannon fires
iron balls across the river gap.

Three yard challenges give the sandbox goals beyond free play:

1. **Bridge the Gap** — span the river, then roll a ball across your bridge.
2. **Topple the Tower** — knock the red-flag tower flat.
3. **Reach the Star** — touch the gold star with any part you built.

## Controls

- **Mouse** — drag to place beams and ropes; click to drop balls, wheels,
  crates, balloons and TNT; grab and fling any part; click TNT again to
  detonate it.
- **1–0** — switch build tools (wood, steel, rope, ball, wheel, crate,
  balloon, TNT, grab, erase).
- **Shift + drag** — snap a beam to 15° angles for precise placement.
- **Scroll** — aim the cannon. **F** — fire the cannon.
- **Space** — pause. **G** — toggle gravity. **R** — reset the yard.
  **C** — clear your builds.

## How it is built

- `game/src/physics.js` — a small verlet rigid-body engine written for this
  game: points, distance constraints with break strain, circle collision,
  water drag, explosions.
- `game/src/materials.js` — the buildable parts table (wood, steel, rope,
  iron, crates, balloons, TNT).
- `game/src/builder.js` — toolbar tools, mouse placement, grabbing, the
  cannon.
- `game/src/challenges.js` — the three yard challenges and scoring.
- `game/src/render.js` — canvas drawing: sky, river, cliffs, materials with
  grain and rivets, debris, smoke and screen shake.
- `game/src/audio.js` — procedural WebAudio sounds (thuds, snaps, booms,
  chimes). No audio files.
- `game/src/scenes.js` — the yard fixtures and the staged screenshot scenes.
- `game/src/main.js` — game loop, input, HUD, screenshot staging mode.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.

Play it locally with `node serve.ts`, then open http://localhost:8080.

Built for the [Make the best physics sandbox game](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
competition on make.fun.
