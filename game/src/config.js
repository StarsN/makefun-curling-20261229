// config.js — sheet geometry, teams and tuning for Button & Broom.
// The sheet runs left to right: hack on the left, house on the right,
// seen from directly above, as a television overhead camera would show it.

export const VIEW = { w: 1280, h: 720 };

export const SHEET = {
  left: 64, right: 1216, top: 168, bottom: 652,
  centerY: 410,
  hackX: 168,
  nearHogX: 372,
  farHogX: 806,
  teeX: 1012,
  backX: 1152,
  house: { x: 1012, y: 410 },
  rings: [118, 79, 43, 15], // 12-foot, 8-foot, 4-foot, button
};

export const STONE_R = 17;
export const STONES_PER_END = 8;
export const ENDS = 8;

export const TEAMS = [
  { id: 0, name: 'Crimson Otters', short: 'OTT', handle: '#c62f3b', handleDark: '#8e1f29', jacket: '#a62633' },
  { id: 1, name: 'Golden Badgers', short: 'BAD', handle: '#e9b81c', handleDark: '#b98a0e', jacket: '#c9970f' },
];

// Ice physics, in pixels and seconds. A draw to the button leaves the
// hack near DRAW_SPEED; a firm take-out is up near TAKEOUT_SPEED.
export const ICE = {
  friction: 52,        // px/s^2 of straight-line deceleration on keen ice
  curl: 13,            // peak lateral acceleration from the turn, px/s^2
  sweepFrictionCut: 0.18, // sweeping polishes the pebble: less drag …
  sweepCurlCut: 0.62,     // … and the stone holds its line instead of curling
  restitution: 0.94,   // granite on granite keeps almost all its pace
  stopSpeed: 4,        // below this a stone is at rest
};

export const SHOT = {
  minSpeed: 170,
  maxSpeed: 590,
  drawSpeed: 300,
  guardSpeed: 262,
  takeoutSpeed: 480,
  maxAimAngle: 0.16, // radians off the centre line the broom may sit
};
