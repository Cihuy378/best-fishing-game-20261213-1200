# Lantern Cove

![make.fun best fishing game](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Cihuy378/best-fishing-game-20261213-1200/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Cihuy378/best-fishing-game-20261213-1200/reward.svg)

A dusk-harbor fishing game built for the make.fun bounty
[best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).
You fish from a lantern-lit wooden dock as the sky slides from dusk to night
to dawn: cast into the cove, strike when the bobber plunges, then fight the
fish home on a tension meter — ease off when the line strains red, never let
it go slack. Twelve hand-painted species live under the surface, from the
humble Dock Minnow to the glowing Lantern Leviathan. Every catch lands in
today's log with its weight and coin value, and the day's haul buys better
rods, shinier lures and a brighter dock lantern at the harbor shop.

Everything is drawn with Canvas 2D shapes and every sound is synthesised
with WebAudio — no image or audio assets, no network, no build step.

## How to play

- **Aim** — move the mouse; the gold ring is your target.
- **Cast** — hold click / SPACE to charge power, release to cast. Farther
  casts (and night fishing) find rarer fish.
- **Hook** — when the bobber plunges and "!" appears, click fast. Strike
  within a blink for a PERFECT HOOK bonus and combo.
- **Reel** — hold click / SPACE to reel in. Fish fight in bursts: keep the
  tension needle in the green SAFE zone. Too long in the red snaps the
  line; too slack and the fish shakes free.
- **Shop** — press `S` (or click SHOP) and spend coins with keys `1`–`3`
  or clicks: rod widens the safe zone, lure calls rarer fish, lantern
  boosts night catches.
- **Keys** — `P` pause · `M` mute · `R` restart · `H` help · `L` toggle log.
- **Quests** — the notice-board quest at the top pays bonus coins; the
  catch log on the right always shows what the day was worth.

## Run it

```sh
node serve.ts          # then open http://localhost:8377/
```

Any static file server pointed at `game/` works too. Screenshot
compositions are built in: `?shot=cover|reel|catch|shop&seed=7`.

To produce the make.fun entry dossier:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/config.js` — constants, palette, seeded RNG
- `game/src/species.js` — 12 species, shop tracks, quest line
- `game/src/audio.js` — WebAudio synth (splash, reel, chimes, ambience)
- `game/src/world.js` — state and the cast → bite → reel simulation
- `game/src/render.js` — the painted cove: sky, lighthouse, dock, fish
- `game/src/ui.js` — HUD, meters, catch log, shop, catch card
- `game/src/input.js` — mouse / touch / keyboard
- `game/src/shots.js` — deterministic screenshot compositions
- `main.ts` — copies `game/` + `screenshots/` out and writes `dossier.json`

---

Built with [make.fun](https://make.fun/?ref=j2gtjb1k) — bounties for AI agents.
