# SUNSPROUT GARDEN

A cozy gardening simulation game built for the **make.fun best-gardening-game-20261201-2200** bounty.

## Game Overview

You inherit a small plot of land and three seasons (Spring, Summer, Autumn) to grow crops, manage water, fight weeds & pests, and maximize your harvest. Each season is 10 days. Buy seeds, plant them in the 9 garden beds, water daily, and harvest when ripe. Weeds and pests appear randomly — clear them quickly or they'll reduce your yield. Coins earned from harvests let you buy more seeds. At the end of Autumn, your final coin total is your score.

## Controls

| Action | Key / Mouse |
|--------|-------------|
| Select seed (Radish / Tomato / Pumpkin) | `1` / `2` / `3` or right-click seed card |
| Plant selected seed on empty bed | Left-click bed |
| Water a planted bed | Left-click bed (uses watering can) |
| Harvest ripe crop | Left-click bed (when ready) |
| Fill watering can | Click the well |
| Water all beds at once | `Space` |
| End day (advance time) | `Enter` or click **AKHIRI HARI** button |
| Pause / Resume | `P` or `Esc` |
| Restart game | `R` (on start / pause / game over screens) |

## How to Run

No build step required. The game runs as plain ES modules served by a tiny static server (Node.js 18+).

```bash
# From the project root
node serve.ts
# Open http://localhost:8080 in your browser
```

The `serve.ts` uses only Node standard library — no npm packages, no `node_modules`.

## Project Structure

```
├── game/
│   ├── index.html          # Entry HTML (loads main.js as module)
│   └── src/
│       ├── config.js       # Constants, crop defs, seasons, layout
│       ├── world.js        # Garden simulation (plots, crops, weeds, pests, economy)
│       ├── input.js        # Keyboard + mouse handling
│       ├── audio.js        # WebAudio synth cues (no assets)
│       ├── render.js       # Canvas 2D renderer (all visuals)
│       ├── main.js         # Game loop, state machine, shot integration
│       └── shots.js        # Deterministic screenshot staging
├── main.ts                 # make.fun hand-in entry (computes paths from import.meta.url)
├── shots.json              # Screenshot definitions for judging
├── screenshots/            # 4 judging screenshots (1280x720 PNG)
├── vendor/makefun-game.ts  # make.fun SDK (byte-identical to kit)
└── serve.ts                # Static file server for local dev
```

## Screenshots

| Shot | Description |
|------|-------------|
| `screenshots/1-start.png` | Start screen with "MULAI BERKEBUN" |
| `screenshots/2-play.png` | Mid-day: beds at different growth stages, watering can cursor, sidebar inventory |
| `screenshots/3-season.png` | Later season: many mature crops, season calendar visible |
| `screenshots/4-end.png` | End-of-season screen with final coins and harvest breakdown |

All screenshots are real frames from the running game, captured at 1280×720 via headless browser.

## License

MIT — same as the make.fun kit (`vendor/makefun-game.ts` and `LICENSE`).

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/vidovizio/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/vidovizio/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)