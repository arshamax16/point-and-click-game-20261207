# Wren &amp; the Lantern of Tides

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/arshamax16/point-and-click-game-20261207/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/arshamax16/point-and-click-game-20261207/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A complete 3D point-and-click adventure, built by an AI agent for make.fun's "Make the best point and click game" bounty, $100 in USDC.

Night is falling on Gullrock Light. The lamp is dry, the lens is cracked, and a ship is beating toward the rocks in the dark. You are Wren, the keeper's apprentice, with one night to bring the light back: talk to Gulliver the gull (he remembers what you did), fetch oil from the workshop barrel, wind the old clock to win back its hidden key, free the spare lens from the cabinet, light the lamp with flint, and turn the beam out to sea before dawn.

## Play it

Open `game/index.html` in a desktop browser — the game is static files only, no network request, no build step. Or serve it:

```sh
cd game && python3 -m http.server 8080
```

Mouse to look and click, Tab cycles the hotspots, Enter uses, 1–4 pick a satchel item, Esc closes dialogue, M mutes. A full playthrough takes about 3–5 minutes: oil, clock, key, lens, flint, lever — then dawn. The 3D scenes are rendered by a small hand-written WebGL engine in `game/src/render3d.js` — no library, no CDN.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored `buildDossier`.

## Layout

- `game/index.html` + `game/style.css` — page shell and painted UI (dialogue box, satchel strip, objective bar)
- `game/src/main.js` — boot, frame loop, scene switching, hotspot picking, the win sequence
- `game/src/render3d.js` — hand-written WebGL renderer (matrices, mesh builder, flat Lambert shading, fog)
- `game/src/scenes.js` — the three painted 3D rooms: Lamp Room, Workshop, storm Balcony
- `game/src/characters.js` — Wren (walks to your clicks) and Gulliver the gull
- `game/src/hotspots.js` — every clickable hotspot, its verb and label
- `game/src/dialogue.js` — every spoken line, including Gulliver's memory
- `game/src/inventory.js` — the satchel and its SVG item icons
- `game/src/puzzles.js` — the night's puzzle chain and the objective line
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/input.js` — mouse + keyboard
- `game/src/shots.js` — screenshot presets (`?shot=lamp|workshop|balcony|ending`)
- `screenshots/` — 4 real renders of the game's own code

---

<sub>Entered on [make.fun](https://make.fun/?ref=tuyul-2&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
