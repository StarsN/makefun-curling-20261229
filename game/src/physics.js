// physics.js — how a curling stone slides, curls, sweeps and collides.
// Pure simulation with no drawing: the aim guide and the AI opponent run
// the same stepStone the live game does, so a called weight is the weight
// the ice actually gives back.

import { ICE, SHEET, STONE_R } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 1, angle: 0, moving: false, out: false, swept: 0 };
}

export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

// One fixed step of a sliding stone. The turn bites harder as the stone
// slows, which is why a draw bends late and a take-out barely bends at
// all. Sweeping warms the pebble ahead of the stone: it travels farther
// and holds a straighter line while the brushes are down.
export function stepStone(stone, dt, sweeping) {
  const speed = speedOf(stone);
  if (speed <= ICE.stopSpeed) { stone.vx = 0; stone.vy = 0; stone.moving = false; return; }
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const drag = ICE.friction * (sweeping ? 1 - ICE.sweepFrictionCut : 1);
  const bite = Math.max(0, 1 - speed / 620);
  const curl = ICE.curl * bite * bite * (sweeping ? 1 - ICE.sweepCurlCut : 1);
  // Lateral acceleration, perpendicular to travel, signed by the turn.
  const ax = -drag * ux + curl * stone.spin * -uy;
  const ay = -drag * uy + curl * stone.spin * ux;
  stone.vx += ax * dt;
  stone.vy += ay * dt;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt * (0.6 + 26 / (speed + 30));
  if (sweeping) stone.swept += dt;
  if (speedOf(stone) <= ICE.stopSpeed) { stone.vx = 0; stone.vy = 0; stone.moving = false; }
}

// Equal granite, near-elastic: the struck stone takes the component of
// velocity along the line of centres, the shooter keeps the tangent and
// rolls out. Returns the impact strength for sound and spray.
export function collideStones(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = STONE_R * 2;
  if (dist === 0 || dist >= min) return 0;
  const nx = dx / dist, ny = dy / dist;
  const push = (min - dist) / 2 + 0.01;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return 0;
  const impulse = rel * ICE.restitution;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  b.moving = true;
  if (speedOf(a) > ICE.stopSpeed) a.moving = true;
  return rel;
}

export function stepAllStones(stones, dt, sweepingId) {
  let hardestHit = 0;
  for (const stone of stones) {
    if (stone.moving && !stone.out) stepStone(stone, dt, stone === sweepingId);
  }
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      if (stones[i].out || stones[j].out) continue;
      if (!stones[i].moving && !stones[j].moving) continue;
      hardestHit = Math.max(hardestHit, collideStones(stones[i], stones[j]));
    }
  }
  return hardestHit;
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.out);
}

// Forward-simulate a delivery on empty ice: the dotted line the player
// aims by, and the search space the AI skip thinks in.
export function predictPath(angle, speed, spin, sweeping = false) {
  const ghost = makeStone(0, SHEET.hackX, SHEET.centerY);
  ghost.vx = Math.cos(angle) * speed;
  ghost.vy = Math.sin(angle) * speed;
  ghost.spin = spin;
  ghost.moving = true;
  const points = [{ x: ghost.x, y: ghost.y }];
  const dt = 1 / 120;
  for (let i = 0; i < 120 * 14 && ghost.moving; i++) {
    stepStone(ghost, dt, sweeping);
    if (i % 9 === 0) points.push({ x: ghost.x, y: ghost.y });
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, rest: { x: ghost.x, y: ghost.y } };
}

// Where a stone finishes relative to the house, for weight calls.
export function describeWeight(rest) {
  const d = Math.hypot(rest.x - SHEET.house.x, rest.y - SHEET.house.y);
  if (rest.x < SHEET.farHogX - 30) return 'short of the hog line';
  if (rest.x < SHEET.house.x - SHEET.rings[0] - 26) return 'guard weight';
  if (d <= SHEET.rings[3] + STONE_R) return 'button weight';
  if (d <= SHEET.rings[2]) return 'four-foot weight';
  if (d <= SHEET.rings[0]) return 'house weight';
  if (rest.x > SHEET.backX) return 'through the house';
  return 'back-house weight';
}
