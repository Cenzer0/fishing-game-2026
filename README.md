# Dawnlight Angler — One Perfect Day

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Cenzer0/fishing-game-2026/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Cenzer0/fishing-game-2026/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing day in the browser, dawn to night: cast into the gold feeding
ring, read the nibbles, strike on the plunge, then fight the line tension —
hold to reel, let go when the fish surges, and never let it go slack.

![Dawn fight with a Lantern Koi](screenshots/1-cover.jpg)

## The day

- **One lake, one day.** 05:30 to 21:30 in five minutes. The sky, the light and
  the fish all change with the hour: dawn koi, midday carp, a glowing Moon Eel
  that only bites at night.
- **Three spots, three depths.** Reed Shallows, the Sunken Pier and the Deep
  Channel (A/D), fished shallow, mid-water or deep (1/2/3). Every species has a
  home spot, a home depth and a favourite hour.
- **Nine original species**, each hand-painted on canvas with its own silhouette,
  markings and temperament: Ember Minnow, Silver Dace, Reed Perch, Mossback Carp,
  Lantern Koi, Pier Pike, Velvet Catfish, Moon Eel — and the Old Captain, if the
  deep water is feeling generous.
- **A catch you have to read.** Nibbles tease before the real bite; striking early
  spooks the fish. In the fight, surges are telegraphed: reel through one and the
  line snaps, go slack and the hook shakes free.
- **A log and a shop.** Every catch is counted in Today's Log with its size, hour
  and value. Spend the day's coins on rod, reel, line and lure upgrades (TAB),
  fill all nine pages of the species log, and earn the day's grade at nightfall.
- **All sound is synthesized** with WebAudio — lake ambience, dawn birds, the
  plop, the reel clicks, the catch jingle. No audio files, no network, no build.

## How to play

| Input | Action |
| --- | --- |
| Mouse | Aim the cast |
| Hold SPACE / mouse, release | Charge and cast (land in the feeding ring!) |
| SPACE / click on the plunge | Strike and hook |
| Hold SPACE / mouse | Reel in |
| Release | Let a surge run, save the line |
| A / D | Change fishing spot |
| 1 / 2 / 3 | Fishing depth (in the shop: buy upgrades 1–4) |
| TAB / L | Catch log & tackle shop |
| X | Reel in and recast |
| M | Mute |

## Run it

Static files, no build step:

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server. `main.ts` is the make.fun hand-in
program: it copies `game/` and `screenshots/` to the output directory and writes
the judge's `dossier.json`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source is split by job under `game/src/`: `species.js` (the lake's fish, spots
and shop), `state.js` (cast/wait/hook/fight logic), `world.js` (sky, water,
dock, angler), `fishart.js` (painted fish), `ui.js` (HUD, log, shop, tension
meter), `audio.js` (synthesized sound), `particles.js`, `shots.js`, `main.js`.

MIT licensed. Built for the make.fun best fishing game bounty:
https://make.fun/bounty/best-fishing-game-20261213-1200?ref=7gqwf76w
