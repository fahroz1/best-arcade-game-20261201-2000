# Comet Courier

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/fahroz1/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/fahroz1/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Fly a little courier skiff through a drifting asteroid field, collect glowing
star-mail parcels, and deliver them to the beacon ring. One rule learned in
ten seconds: collect parcels, dodge rocks, don't let your hull run out.

- **Waves escalate**: more rocks, faster rocks, and amber **splitters** that
  burst into two fast shards when they hit you.
- **Risk pays**: a close pass without a hit earns a near-miss bonus (+5);
  delivering a full hold pays +50 a parcel.
- **Controls**: WASD / arrows to thrust, Space or click to dash (brief
  invulnerability, with a cooldown), P to pause, R to restart instantly.
- **HUD**: score top-center, hull hearts top-left, wave top-right, dash
  cooldown bar at the bottom.
- **Original art and sound**: all sprites are hand-drawn canvas 2D shapes;
  all sounds are synthesized WebAudio beeps. No libraries, no network
  requests — everything is local files under `game/`.

## Play

Serve `game/` with any static server and open `index.html`, e.g.
`python3 -m http.server 8080 --directory game`, then visit
`http://localhost:8080/`.

Deterministic screenshot scenes: `?shot=cover&seed=1`,
`?shot=wave&seed=1`, `?shot=gameover&seed=1`, `?shot=start&seed=1`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
`dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
