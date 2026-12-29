[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/StarsN/makefun-curling-20261229/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/StarsN/makefun-curling-20261229/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

# Button & Broom

A complete curling match for the make.fun bounty
[Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125).

You skip the Crimson Otters against the Golden Badgers over eight ends,
seen from directly above the sheet: hack on the left, house on the right,
guards in the free-guard zone, and a scoreboard that always shows the
end, the hammer and the score. Stones curl harder as they slow, sweeping
polishes the pebble so a stone runs farther and straighter, take-outs
roll out on granite physics, and the Badgers' skip reads the house and
calls draws, guards and hits of her own.

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and
visit the printed address). Static files only — no network, no build
step, all art and sound drawn and synthesized in code.

- **Mouse:** move to set the broom; the dotted line is the stone's real
  predicted curl. Hold to charge the weight (guard / draw / take-out are
  marked on the meter), release to deliver.
- **Sweep:** hold the mouse button or Space while your stone slides —
  the brushes bend its line straighter and carry it farther.
- **Q / E:** out-turn / in-turn. **Arrow keys:** nudge the broom.
- **M:** mute. **R:** rematch after the final end.

Hammer changes hands only when the other team scores; a blank end keeps
it. Among the first five stones of an end, an opponent guard in the
free-guard zone may not be removed. Tied after eight ends goes to an
extra end.

## Layout

- `game/src/config.js` — sheet geometry, teams, ice tuning
- `game/src/physics.js` — slide, curl, sweep and collision simulation
- `game/src/state.js` — ends, hammer, free-guard zone, scoring
- `game/src/ai.js` — the Badgers' skip: reads the house, searches shots
- `game/src/render.js` — overhead ice, house, stones, brush trail, scoreboard
- `game/src/input.js` — broom, weight charge, sweeping controls
- `game/src/audio.js` — synthesized rumble, clack and chimes
- `game/src/shots.js` — staged positions for the entry screenshots
- `game/src/main.js` — match loop and delivery flow

---

<sub>Entered on [make.fun](https://make.fun/?ref=8fnx6nps&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
