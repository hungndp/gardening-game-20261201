# Wrenhollow Garden — 14 crops, 4 seasons, 4 beds, shop, upgrades & 14 feats

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/hungndp/gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/hungndp/gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original 2D canvas gardening game, built for the make.fun best-gardening-game bounty. No libraries, no network requests — plain static files under `game/`, playable in desktop Chrome.

**The game:** you are the keeper of Wrenhollow Garden for one year — 40 days, four seasons. Plant seeds, water the soil, pull weeds, feed crops, spray aphids, harvest ripe crops and sell them at market. Every crop has its own seasons, growth time and price, so the real choice is what to plant now versus what the season rewards.

## What's inside

- **14 crops, 5 growth stages each** — lettuce, carrot, pea, strawberry, tomato, corn, sunflower, pepper, pumpkin, cabbage, beet, basil, potato and the night-blooming moonflower, each drawn procedurally so it is recognisable at every stage
- **4 seasons × 10 days + a season calendar** — the calendar strip shows all 40 days; crops only grow in their seasons, hardy crops survive Winter, and the Glasshouse upgrade grows anything any time
- **Water & soil that carry between days** — soil moisture per plot, rain waters everything free, the watering can refills at the well, fertiliser doubles growth for 3 days
- **Weeds, aphids & compost** — weeds choke crops and become compost; aphids stall growth until sprayed; the scarecrow, ladybird house and sprinkler automate the chores
- **Shop & economy** — buy seeds and 7 upgrades (bigger cans, sprinkler, scarecrow, ladybirds, glasshouse, the Secret Hollow fourth bed); sell the harvest basket at market
- **Goals & feats** — a season goal each season with a coin reward, and 14 feats from First Sprout to Master Gardener
- **Feel & polish** — ripe crops glow gold, toasts announce feats and goals, a day dial, hover inspection of every plot, synthesised sound effects (WebAudio, no files), title and end-of-year screens

## How to play

| Input | Does |
|---|---|
| Click a seed, then a plot | Plant (key 3) |
| Click a plot with the can | Water it (key 2, refill at the well) |
| Click with the hand | Pull weeds, harvest ripe crops (key 1) |
| 4 / 5 / 6 | Fertiliser / pest spray / hoe |
| S | Sell the whole harvest basket |
| B | Shop — seeds & upgrades |
| Space | End the day early |
| H / M | How to play / mute |

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

## Files

- `game/index.html` + `game/src/` — the game: `config.js` (crops, seasons, tools, feats), `world.js` (rules), `render.js` (all drawing), `input.js`, `audio.js`, `shots.js` (screenshot scenes), `main.js` (loop & screens)
- `screenshots/` — 4 real renders of the game's own code: summer garden, rainy planting, autumn harvest, late-autumn upgrades
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
