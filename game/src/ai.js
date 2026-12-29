// ai.js — the Golden Badgers' skip. She reads the house the way a skip
// does — who is shot, who holds hammer, how many stones are left — picks
// a call (draw, guard, freeze or take-out), then searches angle, weight
// and turn through the same physics the ice will use, with a human-sized
// wobble on the release so the Otters always have a game.

import { SHEET, SHOT, STONE_R } from './config.js';
import { anyMoving, makeStone, stepAllStones } from './physics.js';
import { distanceToButton, liveStones, readHouse, stonesLeft } from './state.js';

function cloneStones(match) {
  return match.stones.filter((s) => !s.out).map((s) => ({ ...s, vx: 0, vy: 0, moving: false }));
}

// Simulate one candidate delivery against the stones as they lie and
// grade where everything finishes for the throwing team.
function gradeCandidate(match, team, angle, speed, spin) {
  const stones = cloneStones(match);
  const thrown = makeStone(team, SHEET.hackX, SHEET.centerY);
  thrown.vx = Math.cos(angle) * speed;
  thrown.vy = Math.sin(angle) * speed;
  thrown.spin = spin;
  thrown.moving = true;
  stones.push(thrown);
  const dt = 1 / 120;
  for (let i = 0; i < 120 * 16 && anyMoving(stones); i++) stepAllStones(stones, dt, null);
  for (const s of stones) {
    if (s.x - STONE_R > SHEET.backX || s.y - STONE_R < SHEET.top || s.y + STONE_R > SHEET.bottom) s.out = true;
    if (s === thrown && s.x + STONE_R < SHEET.farHogX) s.out = true;
  }
  const fake = { stones };
  const read = readHouse(fake);
  let grade = 0;
  if (read.team === team) grade += 120 + read.counting * 55;
  else if (read.team !== null) grade -= 90 + read.counting * 45;
  const mine = stones.filter((s) => s.team === team && !s.out);
  const theirs = stones.filter((s) => s.team !== team && !s.out);
  for (const s of mine) grade += Math.max(0, 60 - distanceToButton(s) * 0.45);
  for (const s of theirs) grade -= Math.max(0, 60 - distanceToButton(s) * 0.45);
  // A guard in front of our shot rock is worth real points late in an end.
  if (read.team === team && read.shot) {
    for (const s of mine) {
      const guarding = s.x < SHEET.house.x - 60 && Math.abs(s.y - read.shot.y) < 46 &&
        s.x > SHEET.farHogX && distanceToButton(s) > SHEET.rings[0];
      if (guarding) grade += 38;
    }
  }
  if (thrown.out) grade -= 25;
  return grade;
}

function search(match, team, speeds) {
  let best = null;
  for (const spin of [1, -1]) {
    for (const speed of speeds) {
      for (let a = -SHOT.maxAimAngle; a <= SHOT.maxAimAngle; a += 0.006) {
        const grade = gradeCandidate(match, team, a, speed, spin);
        if (!best || grade > best.grade) best = { angle: a, speed, spin, grade };
      }
    }
  }
  // Refine around the winner at a finer grain.
  for (let ds = -14; ds <= 14; ds += 4) {
    for (let da = -0.006; da <= 0.006; da += 0.0015) {
      const grade = gradeCandidate(match, team, best.angle + da, best.speed + ds, best.spin);
      if (grade > best.grade) best = { angle: best.angle + da, speed: best.speed + ds, spin: best.spin, grade };
    }
  }
  return best;
}

// The call, in words a skip would shout down the sheet.
export function planAiShot(match, team, rng) {
  const read = readHouse(match);
  const left = stonesLeft(match, team);
  const hasHammer = match.hammer === team;
  let call, speeds;
  if (read.team !== null && read.team !== team && read.counting >= 2) {
    call = 'Take-out — clear the house!';
    speeds = [450, 480, 512];
  } else if (read.team === team && left <= 3) {
    call = 'Guard the shot rock.';
    speeds = [248, 260, 272, 284];
  } else if (read.team !== null && read.team !== team) {
    call = hasHammer ? 'Draw around it, sit shot.' : 'Hit and roll.';
    speeds = hasHammer ? [284, 296, 308, 320] : [410, 450, 480];
  } else if (left === 1 && hasHammer) {
    call = 'Last stone — draw for the point.';
    speeds = [288, 300, 312];
  } else {
    call = 'Draw to the button.';
    speeds = [284, 296, 308, 320];
  }
  const best = search(match, team, speeds);
  // Release wobble: good club curling, not a robot.
  const wobbleAngle = (rng() - 0.5) * 0.007;
  const wobbleSpeed = (rng() - 0.5) * 13;
  return {
    call,
    angle: best.angle + wobbleAngle,
    speed: Math.max(SHOT.minSpeed, Math.min(SHOT.maxSpeed, best.speed + wobbleSpeed)),
    spin: best.spin,
  };
}
