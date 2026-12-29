// shots.js — staged scenes for the entry screenshots (?shot=cover and
// friends). Each scene is a real position from a club game, built with
// the same stones, scoreboard and brush trail the live game draws, so
// the screenshots show the game exactly as it plays.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';
import { newMatch } from './state.js';

function place(match, team, x, y, angle = 0) {
  const stone = makeStone(team, x, y);
  stone.angle = angle;
  match.stones.push(stone);
  return stone;
}

// A sweeping trail: paired brush marks along the stone's path.
function brushTrailAlong(points) {
  const trail = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const steps = Math.max(2, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 26));
    for (let s = 0; s < steps; s++) {
      trail.push({
        x: x1 + ((x2 - x1) * s) / steps,
        y: y1 + ((y2 - y1) * s) / steps + Math.sin(s * 1.7) * 7,
        life: 0.55 + 0.45 * (s / steps),
      });
    }
  }
  return trail;
}

function baseMatch() {
  const match = newMatch();
  match.end = 5;
  match.hammer = 0; // Otters hold the hammer in the fifth
  match.endScores = [[0, 2], [1, 0], [0, 1], [2, 0]];
  match.score = [3, 3];
  match.thrown = [5, 6];
  match.message = 'End 5 — tied 3–3, Otters hold the hammer.';
  return match;
}

// Cover: a busy house late in the fifth — guards, counters of both
// colours, a stone still sliding in behind the brushes.
export function coverScene() {
  const match = baseMatch();
  place(match, 1, 905, 352, 0.7);           // Badger guard
  place(match, 0, 948, 448, -0.4);          // Otter guard, low
  place(match, 1, 990, 386, 1.9);           // Badger counting, four-foot
  place(match, 0, 1026, 430, 0.2);          // Otter second shot
  place(match, 1, 1058, 368, -1.2);         // Badger back house
  place(match, 0, 1096, 452, 2.6);          // Otter back eight
  const sliding = place(match, 0, 748, 478, 0.9); // draw coming in, swept
  sliding.vx = 150; sliding.vy = -26; sliding.moving = true; sliding.spin = -1;
  match.lastShot = sliding;
  match.phase = 'sliding';
  const trail = brushTrailAlong([[400, 518], [540, 504], [660, 492], [736, 480]]);
  return { match, trail, sweepingStone: sliding, aiCall: null, banner: null };
}

// Aiming: the broom is set, the predicted curl bends around the guard.
export function aimScene() {
  const match = baseMatch();
  match.thrown = [6, 5];
  place(match, 1, 918, 392, 0.5);           // centre guard
  place(match, 1, 1006, 404, 1.4);          // Badger shot rock
  place(match, 0, 1052, 446, -0.8);         // Otter back
  place(match, 0, 966, 470, 2.2);           // Otter corner guard
  match.phase = 'aim';
  match.message = 'Draw around the guard to sit shot — out-turn, button weight.';
  const trail = brushTrailAlong([[470, 470], [640, 462], [800, 452], [930, 446]]);
  return { match, trail, sweepingStone: null, aiCall: null, banner: null, aimAngle: 0.04, spin: -1, power: 0.31 };
}

// Sweeping a take-out: brushes down, trail fresh, target in the house.
export function sweepScene() {
  const match = baseMatch();
  match.end = 7;
  match.endScores = [[0, 2], [1, 0], [0, 1], [2, 0], [0, 2], [1, 0]];
  match.score = [4, 5];
  match.hammer = 1;
  match.thrown = [7, 6];
  match.message = 'End 7 — Badgers lead 5–4 and hold the hammer.';
  place(match, 1, 1002, 398, 0.9);          // Badger shot rock
  place(match, 1, 1044, 438, -0.5);         // Badger second
  place(match, 0, 1078, 372, 1.8);          // Otter back house
  place(match, 0, 930, 330, 0.1);           // Otter guard, high
  const sliding = place(match, 0, 742, 388, 1.2); // take-out on its way
  sliding.vx = 330; sliding.vy = 9; sliding.moving = true; sliding.spin = 1;
  match.lastShot = sliding;
  match.phase = 'sliding';
  const trail = brushTrailAlong([[400, 402], [540, 396], [660, 392], [732, 389]]);
  return { match, trail, sweepingStone: sliding, aiCall: null, banner: null };
}

// End break: the count is in, scoreboard and hammer tell the story.
export function scoreScene() {
  const match = baseMatch();
  match.end = 6;
  match.endScores = [[0, 2], [1, 0], [0, 1], [2, 0], [3, 0]];
  match.score = [6, 3];
  match.hammer = 1;
  match.thrown = [8, 8];
  match.message = 'Otters score three in the fifth — hammer passes to the Badgers.';
  place(match, 0, 1008, 406, 0.4);
  place(match, 0, 1038, 434, -1.1);
  place(match, 0, 978, 440, 2.0);
  place(match, 1, 1066, 392, 0.8);
  place(match, 1, 940, 356, -0.3);
  match.phase = 'endBreak';
  const trail = brushTrailAlong([[500, 448], [680, 440], [850, 434], [962, 438]]);
  return {
    match, trail, sweepingStone: null, aiCall: null,
    banner: { title: 'Otters score 3', sub: 'End 5 complete · Otters 6 — 3 Badgers · hammer to the Badgers' },
  };
}

export const SHOT_SCENES = { cover: coverScene, aim: aimScene, sweep: sweepScene, score: scoreScene };
export { SHEET };
