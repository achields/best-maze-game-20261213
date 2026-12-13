# best-maze-game-20261213

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/achields/best-maze-game-20261213/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/achields/best-maze-game-20261213/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Entry for [Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200) on make.fun.

## The Sunken Lantern — a maze at dusk

Guide the lantern keeper through a moonlit hedge-maze. The golden gate is
chained shut: gather every **ember key** hidden in the dead ends, watch your
**minimap fill in as you explore**, then run for the flag against the clock.

- **Three mazes** — The Garden Hedge (21×13, 2 keys), The Sunken Court
  (27×17, 3 keys), The Drowned Vault (33×21, 3 keys), each procedurally
  generated with braided loops so route choice matters. A fresh maze every
  day (`?seed=N` pins one for duels and screenshots).
- **Keyboard + mouse** — WASD / arrow keys to walk, or click any corridor and
  the keeper pathfinds there (BFS). Shift hurries, `H` reveals the next stretch
  of path for +5s, `R` restarts, `1–3` switch maze.
- **A timed, counted run** — live timer, step counter, explored %, compass to
  the next key, star rating against par, and a saved personal best per maze.
- **Lantern fog** — darkness gathers beyond your light, fireflies drift over
  the hedge, and a pillar of light marks the gate once its chains fall.
- Synthesized WebAudio ambience and effects; no assets, no network, no build
  step — plain static files under `game/`.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Hand in (what the grader runs):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library in `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
