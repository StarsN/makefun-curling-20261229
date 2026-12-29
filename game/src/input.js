// input.js — mouse and keyboard: move to set the broom, hold to charge
// the weight, release to deliver, hold again while the stone slides to
// sweep it farther and straighter. Q/E choose the turn, arrows nudge.

import { SHEET, SHOT } from './config.js';

export function createInput(canvas, hooks) {
  const input = { aimAngle: 0, spin: 1, charging: false, charge: 0, sweeping: false, keys: new Set() };

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    const dx = Math.max(60, x - SHEET.hackX);
    const angle = Math.atan2(y - SHEET.centerY, dx);
    return Math.max(-SHOT.maxAimAngle, Math.min(SHOT.maxAimAngle, angle));
  }

  canvas.addEventListener('mousemove', (event) => {
    if (hooks.canAim()) input.aimAngle = pointerAngle(event);
  });
  canvas.addEventListener('mousedown', (event) => {
    hooks.onFirstGesture();
    if (hooks.canAim()) {
      input.aimAngle = pointerAngle(event);
      input.charging = true;
      input.charge = 0;
      hooks.onChargeStart();
    } else if (hooks.canSweep()) {
      input.sweeping = true;
    }
  });
  window.addEventListener('mouseup', () => {
    if (input.charging) {
      input.charging = false;
      hooks.onDeliver(input.aimAngle, input.charge, input.spin);
    }
    input.sweeping = false;
  });
  window.addEventListener('keydown', (event) => {
    hooks.onFirstGesture();
    input.keys.add(event.key.toLowerCase());
    if (event.key === 'q' || event.key === 'Q') input.spin = -1;
    if (event.key === 'e' || event.key === 'E') input.spin = 1;
    if (event.key === 'ArrowUp') input.aimAngle = Math.max(-SHOT.maxAimAngle, input.aimAngle - 0.0022);
    if (event.key === 'ArrowDown') input.aimAngle = Math.min(SHOT.maxAimAngle, input.aimAngle + 0.0022);
    if (event.key === ' ' && hooks.canSweep()) { input.sweeping = true; event.preventDefault(); }
    if (event.key === 'm' || event.key === 'M') hooks.onMute();
    if (event.key === 'r' || event.key === 'R') hooks.onRestart();
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
    if (event.key === ' ') input.sweeping = false;
  });
  return input;
}

// Charge fills over about a second and a half, then holds at full weight
// so a take-out is a deliberate, readable choice.
export function advanceCharge(input, dt) {
  if (input.charging) input.charge = Math.min(1, input.charge + dt / 1.45);
}

export function chargeToSpeed(charge) {
  return SHOT.minSpeed + charge * (SHOT.maxSpeed - SHOT.minSpeed);
}
export function speedToCharge(speed) {
  return (speed - SHOT.minSpeed) / (SHOT.maxSpeed - SHOT.minSpeed);
}
