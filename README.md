# Tidepool Strikers — 14 players · 2 halves · 5-kick shootout · stamina + momentum

[![Competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/axeomi1/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/axeomi1/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Seven-a-side harbour football in the browser. Two full squads of seven
(keepers included), a striped pitch in front of a dot crowd, two halves of
75 seconds against the Tidepool — and if the scores finish level, a
five-kick penalty shootout settles it.

My entry for the make.fun bounty
[best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Modes and systems

- **Harbour Match** — two halves, kickoffs after every goal, half-time
  board, full-time result. Level scores offer the shootout.
- **Penalty Shootout** — five kicks each, then sudden death. Aim the
  Strikers' kicks with the reticle; keep goal against Tidepool's by
  setting your dive. Open it from the title screen or a drawn match (P).
- **Stamina** — sprinting drains each player's gauge and a tired player's
  top speed fades; the controlled player's gauge sits under his boots.
- **Momentum** — possession and goals swing the tug-of-war bar under the
  scoreboard, and the side riding it runs a touch quicker.
- **The clock** — 75 seconds a half, red for the last 15: time pressure
  is always on.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```
node serve.ts          # then visit http://localhost:8124
```

- **Move** — WASD or arrow keys (you control the ringed player nearest the ball)
- **Sprint** — hold SHIFT, and mind the stamina gauge
- **Shoot** — hold SPACE to charge (watch the POWER bar), release to fire
- **Pass** — J, to the best-placed team-mate
- **Switch player** — L
- **Penalties** — P from the title screen or after a drawn match; ESC leaves

Your Strikers (amber) attack the right-hand goal. Team-mates hold the
formation, press the ball and make runs; the Tidepool do the same to you.
Keepers guard their line, rush loose balls and parry shots.

## Layout

- `main.ts` — the hand-in program: writes `game/` and `screenshots/` to the
  output directory byte for byte (files 0644, directories 0755) and builds
  `dossier.json` with the vendored library
- `game/` — the game itself, plain static files, no network, no build step
  - `game/src/sim/` — the simulation: `config.js` (pitch, clock, tuning),
    `random.js` (the seeded RNG), `teams.js` (squads, formations, shape),
    `ball.js` (ball physics, posts, nets, the goal test), `player.js`
    (one footballer's movement, stamina and momentum)
  - `game/src/ai/brain.js` — keepers, pressing, carrying, support runs
  - `game/src/modes/` — `match.js` (the match state machine: title,
    kickoff, halves, goals, full time, possession and tackles) and
    `shootout.js` (the penalty shootout: aiming, dives, the tally)
  - `game/src/ui/` — `pitch.js` (crowd, boards, chalk, goals),
    `actors.js` (players, the ball and its speed trail), `hud.js`
    (scoreboard, clock, momentum bar, charge gauge, banners, confetti),
    `draw.js` (the frame painter), `shootout-view.js` (the penalty stage)
  - `game/src/fx/audio.js` — synthesised whistle, kicks and crowd
  - `game/src/input.js` — keyboard state
  - `game/src/shots.js` — the staged frames the screenshots were taken from
  - `game/src/main.js` — the two screens and the frame loop
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged
- `screenshots/` — four real renders of the game (title, a charged shot,
  a goal celebration, the deciding shootout kick), taken from the `?shot=`
  frames listed in `shots.json`

## Hand it in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed.
