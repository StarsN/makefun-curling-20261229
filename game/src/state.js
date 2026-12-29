// state.js — the match: ends, hammer, free-guard zone and scoring.
// Button & Broom plays a full eight-end game against the Golden Badgers.
// The team without hammer throws first each end; last stone is the hammer
// and it changes hands only when the other team scores.

import { ENDS, SHEET, STONES_PER_END, STONE_R } from './config.js';
import { makeStone } from './physics.js';

export function newMatch() {
  return {
    phase: 'aim', // aim | charge | sliding | endBreak | matchOver
    end: 1,
    hammer: 1, // Badgers hold hammer in the first end; Otters throw first
    thrown: [0, 0],
    stones: [],
    score: [0, 0],
    endScores: [], // per end: [otters, badgers]
    message: 'End 1 — Otters throw first, Badgers hold the hammer.',
    lastShot: null,
    winner: null,
    extraEnd: false,
  };
}

export function teamToThrow(match) {
  const first = 1 - match.hammer;
  const total = match.thrown[0] + match.thrown[1];
  if (total >= STONES_PER_END * 2) return null;
  return total % 2 === 0 ? first : match.hammer;
}

export function stonesLeft(match, team) {
  return STONES_PER_END - match.thrown[team];
}

export function deliver(match, angle, speed, spin) {
  const team = teamToThrow(match);
  const stone = makeStone(team, SHEET.hackX, SHEET.centerY);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  // Snapshot for the free-guard-zone ruling before anything moves.
  match.beforeShot = match.stones.map((s) => ({ stone: s, x: s.x, y: s.y, out: s.out }));
  match.stones.push(stone);
  match.thrown[team] += 1;
  match.phase = 'sliding';
  match.lastShot = stone;
  return stone;
}

function inFreeGuardZone(stone) {
  return stone.x + STONE_R > SHEET.farHogX && stone.x < SHEET.teeX &&
    Math.hypot(stone.x - SHEET.house.x, stone.y - SHEET.house.y) > SHEET.rings[0] + STONE_R * 0.4;
}

// Settle a finished delivery: hog-line and boundary removals, then the
// free-guard-zone rule — among the first five stones of an end, an
// opponent guard may not be removed; the guard is replaced and the
// delivered stone comes off.
export function settleShot(match) {
  const delivered = match.lastShot;
  const total = match.thrown[0] + match.thrown[1];
  for (const stone of match.stones) {
    if (stone.out) continue;
    const beyondBack = stone.x - STONE_R > SHEET.backX;
    const offSide = stone.y - STONE_R < SHEET.top || stone.y + STONE_R > SHEET.bottom;
    const shortOfHog = stone === delivered && stone.x + STONE_R < SHEET.farHogX;
    if (beyondBack || offSide || shortOfHog) stone.out = true;
  }
  if (total <= 5 && delivered && !delivered.out) {
    const removedGuard = (match.beforeShot || []).find(({ stone, x, y, out }) =>
      !out && stone.team !== delivered.team && stone.out &&
      inFreeGuardZone({ x, y }));
    if (removedGuard) {
      for (const snap of match.beforeShot) {
        snap.stone.x = snap.x; snap.stone.y = snap.y; snap.stone.out = snap.out;
        snap.stone.vx = 0; snap.stone.vy = 0; snap.stone.moving = false;
      }
      delivered.out = true;
      match.message = 'Free-guard zone: the guard is replaced and the delivered stone is removed.';
      return 'fgz';
    }
  }
  return null;
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.house.x, stone.y - SHEET.house.y);
}

export function liveStones(match) {
  return match.stones.filter((s) => !s.out);
}

// Shot rock and the count, as the skips read it standing in the house.
export function readHouse(match) {
  const inHouse = liveStones(match)
    .filter((s) => distanceToButton(s) <= SHEET.rings[0] + STONE_R)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (inHouse.length === 0) return { shot: null, counting: 0, team: null, inHouse };
  const team = inHouse[0].team;
  let counting = 0;
  for (const stone of inHouse) {
    if (stone.team !== team) break;
    counting += 1;
  }
  return { shot: inHouse[0], counting, team, inHouse };
}

export function scoreEnd(match) {
  const read = readHouse(match);
  const points = [0, 0];
  if (read.team !== null) points[read.team] = read.counting;
  match.endScores.push(points);
  match.score[0] += points[0];
  match.score[1] += points[1];
  if (read.team !== null) match.hammer = 1 - read.team; // blank end: hammer stays
  return { points, read };
}

export function advanceAfterEnd(match) {
  const tied = match.score[0] === match.score[1];
  if (match.end >= ENDS && !tied) {
    match.phase = 'matchOver';
    match.winner = match.score[0] > match.score[1] ? 0 : 1;
    return;
  }
  match.extraEnd = match.end >= ENDS && tied;
  match.end += 1;
  match.thrown = [0, 0];
  match.stones = [];
  match.lastShot = null;
  match.phase = 'aim';
}
