// main.js — Button & Broom, a complete curling match in the browser.
// You skip the Crimson Otters against the Golden Badgers over eight ends:
// set the broom with the mouse, choose the turn, charge the weight,
// release, then sweep your stone home. Hammer, free-guard zone, blank
// ends and an extra end if tied — the whole club game, top-down.

import { planAiShot } from './ai.js';
import { chime, clack, ensureAudio, setRumble, toggleMute } from './audio.js';
import { TEAMS } from './config.js';
import { advanceCharge, chargeToSpeed, createInput, speedToCharge } from './input.js';
import { anyMoving, describeWeight, predictPath, speedOf, stepAllStones } from './physics.js';
import { drawGame } from './render.js';
import { SHOT_SCENES } from './shots.js';
import {
  advanceAfterEnd, deliver, newMatch, readHouse, scoreEnd, settleShot, teamToThrow,
} from './state.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');

let match = newMatch();
let trail = [];
let spray = [];
let banner = null;
let bannerUntil = 0;
let aiCall = null;
let aiTimer = 0;
let endBreakUntil = 0;
let time = 0;
let rngState = 987654321;
const rng = () => { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; };

const input = createInput(canvas, {
  canAim: () => match.phase === 'aim' && teamToThrow(match) === 0,
  canSweep: () => match.phase === 'sliding' && match.lastShot && match.lastShot.team === 0 && match.lastShot.moving,
  onFirstGesture: () => ensureAudio(),
  onChargeStart: () => {},
  onDeliver: (angle, charge, spin) => {
    if (match.phase !== 'aim' || teamToThrow(match) !== 0) return;
    trail = [];
    aiCall = null;
    deliver(match, angle, chargeToSpeed(charge), spin);
    match.message = 'Otters deliver — hold to sweep it home.';
  },
  onMute: () => { match.message = toggleMute() ? 'Sound off.' : 'Sound on.'; },
  onRestart: () => {
    if (match.phase === 'matchOver') {
      match = newMatch();
      trail = []; spray = []; banner = null; aiCall = null;
    }
  },
});

function showBanner(title, sub, seconds = 2.6) {
  banner = { title, sub };
  bannerUntil = time + seconds;
}

function finishDelivery() {
  const ruling = settleShot(match);
  setRumble(0, false);
  input.sweeping = false;
  const next = teamToThrow(match);
  if (next === null) {
    const { points } = scoreEnd(match);
    match.phase = 'endBreak';
    endBreakUntil = time + 3.4;
    const scored = points[0] > 0 ? 0 : points[1] > 0 ? 1 : null;
    if (scored === null) {
      match.message = `Blank end — hammer stays with the ${TEAMS[match.hammer].name}.`;
      showBanner('Blank end', `No score · Otters ${match.score[0]} — ${match.score[1]} Badgers · hammer stays`);
    } else {
      match.message = `${TEAMS[scored].name} score ${points[scored]}. Hammer passes.`;
      showBanner(`${TEAMS[scored].name} score ${points[scored]}`,
        `End ${match.end} complete · Otters ${match.score[0]} — ${match.score[1]} Badgers · hammer to the ${TEAMS[match.hammer].name}`);
      chime(scored === 0);
    }
    return;
  }
  match.phase = 'aim';
  aiTimer = 0.9;
  if (!ruling) {
    const read = readHouse(match);
    match.message = read.team === null
      ? 'House empty. Next stone sets the end.'
      : `${TEAMS[read.team].name} sit shot, counting ${read.counting}. ${TEAMS[next].name} to throw.`;
  }
}

function maybeAiThrow(dt) {
  if (match.phase !== 'aim' || teamToThrow(match) !== 1) return;
  aiTimer -= dt;
  if (aiTimer > 0) return;
  const plan = planAiShot(match, 1, rng);
  aiCall = plan.call;
  trail = [];
  deliver(match, plan.angle, plan.speed, plan.spin);
  match.message = 'Badgers deliver — watch the line.';
}

function stepGame(dt) {
  time += dt;
  advanceCharge(input, dt);
  maybeAiThrow(dt);
  if (banner && time > bannerUntil) banner = null;

  if (match.phase === 'sliding') {
    const sweeping = input.sweeping && match.lastShot && match.lastShot.team === 0
      ? match.lastShot
      : (match.lastShot && match.lastShot.team === 1 && match.lastShot.moving && rng() < 0.85
        ? match.lastShot : null);
    // Badgers sweep their own stones with club judgement.
    const sweepStone = match.lastShot && match.lastShot.team === 1
      ? (speedOf(match.lastShot) < 300 ? match.lastShot : null)
      : sweeping;
    const sub = 4;
    let hardest = 0;
    for (let i = 0; i < sub; i++) {
      hardest = Math.max(hardest, stepAllStones(match.stones, dt / sub, sweepStone));
    }
    if (hardest > 26) {
      clack(hardest);
      for (let i = 0; i < 14; i++) {
        const s = match.lastShot;
        spray.push({ x: s.x, y: s.y, vx: (rng() - 0.5) * 130, vy: (rng() - 0.5) * 130, r: 1.4 + rng() * 2.2, life: 1 });
      }
    }
    if (sweepStone && sweepStone.moving) {
      trail.push({ x: sweepStone.x + 24, y: sweepStone.y, life: 1 });
      if (trail.length > 90) trail.shift();
      for (let i = 0; i < 2; i++) {
        spray.push({ x: sweepStone.x + 26, y: sweepStone.y + (rng() - 0.5) * 30, vx: 40 + rng() * 60, vy: (rng() - 0.5) * 70, r: 1.2 + rng() * 1.8, life: 0.8 });
      }
    }
    setRumble(match.lastShot ? speedOf(match.lastShot) : 0, Boolean(sweepStone));
    if (!anyMoving(match.stones)) finishDelivery();
  }

  if (match.phase === 'endBreak' && time > endBreakUntil) {
    advanceAfterEnd(match);
    trail = [];
    aiCall = null;
    if (match.phase === 'matchOver') {
      showBanner(`${TEAMS[match.winner].name} win the match`,
        `Final score · Otters ${match.score[0]} — ${match.score[1]} Badgers · press R to play again`, 9999);
      match.message = 'Match over. Press R for a rematch.';
      chime(match.winner === 0);
    } else {
      match.message = match.extraEnd
        ? 'Extra end — next point wins. Hammer decides the order.'
        : `End ${match.end} — ${TEAMS[1 - match.hammer].name} throw first, ${TEAMS[match.hammer].name} hold the hammer.`;
      aiTimer = 1.1;
    }
  }

  for (const mark of trail) mark.life = Math.max(0.25, mark.life - dt * 0.05);
  spray = spray.filter((p) => (p.life -= dt * 1.6) > 0);
  for (const p of spray) { p.x += p.vx * dt; p.y += p.vy * dt; }
}

function currentView() {
  const aiming = match.phase === 'aim' && teamToThrow(match) === 0;
  const power = input.charging ? input.charge : speedToCharge(300);
  const prediction = aiming
    ? predictPath(input.aimAngle, chargeToSpeed(power), input.spin)
    : null;
  return {
    match,
    trail,
    spray,
    time,
    banner,
    aiCall,
    aim: aiming ? { angle: input.aimAngle, spin: input.spin, power } : null,
    prediction,
    weightCall: prediction ? describeWeight(prediction.rest) : '',
    sweepingStone: match.phase === 'sliding' && match.lastShot && match.lastShot.moving &&
      (input.sweeping || match.lastShot.team === 1) ? match.lastShot : null,
  };
}

// Screenshot scenes: a fixed, honest position rendered once, full HUD.
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName && SHOT_SCENES[shotName]) {
  const scene = SHOT_SCENES[shotName]();
  const view = {
    match: scene.match, trail: scene.trail, spray: [], time: 1.35,
    banner: scene.banner, aiCall: scene.aiCall,
    aim: scene.aimAngle !== undefined
      ? { angle: scene.aimAngle, spin: scene.spin, power: scene.power } : null,
    prediction: scene.aimAngle !== undefined
      ? predictPath(scene.aimAngle, chargeToSpeed(scene.power), scene.spin) : null,
    weightCall: 'button weight',
    sweepingStone: scene.sweepingStone,
  };
  drawGame(ctx, view);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepGame(dt);
    drawGame(ctx, currentView());
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
