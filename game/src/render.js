// render.js — the overhead camera: pebbled ice, painted house, granite
// stones with coloured handles, brush trails where the sweepers worked,
// and a scoreboard that always shows the end, the hammer and the score.

import { ENDS, SHEET, STONE_R, TEAMS, VIEW } from './config.js';
import { readHouse, stonesLeft, teamToThrow } from './state.js';

const INK = '#12314a';
const PAPER = '#f4f9fc';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Deterministic pebble speckle so the ice texture never shimmers.
const PEBBLES = [];
{
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 2600; i++) {
    PEBBLES.push({ x: SHEET.left + rand() * (SHEET.right - SHEET.left), y: SHEET.top + rand() * (SHEET.bottom - SHEET.top), r: 0.7 + rand() * 1.5, a: 0.05 + rand() * 0.13 });
  }
}

function drawBoards(ctx) {
  ctx.fillStyle = '#0b1622';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Advertising boards around the sheet, the rink's own sponsors.
  const boards = [
    ['LANTERN ICE CLUB', '#173a56'], ['AURORA BROOMS', '#5b2a6e'], ['PEBBLE & SONS GRANITE', '#14532d'],
    ['NORTHLIGHT TEA', '#7c2d12'], ['BUTTON & BROOM', '#173a56'],
  ];
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const bw = (SHEET.right - SHEET.left) / boards.length;
  boards.forEach(([label, colour], i) => {
    ctx.fillStyle = colour;
    ctx.fillRect(SHEET.left + i * bw, SHEET.bottom + 10, bw - 4, 34);
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.fillText(label, SHEET.left + i * bw + bw / 2 - 2, SHEET.bottom + 28);
  });
  ctx.fillStyle = '#dbeafe';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Sheet 3 · club night · ice keen, −4.5 °C', SHEET.left, VIEW.h - 12);
  ctx.textAlign = 'right';
  ctx.fillText('Mouse aim · hold to charge, release to deliver · hold while sliding to sweep · Q/E turn · M mute', SHEET.right, VIEW.h - 12);
}

function drawIce(ctx) {
  const grad = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  grad.addColorStop(0, '#e8f3f9');
  grad.addColorStop(0.55, '#dceef7');
  grad.addColorStop(1, '#cfe6f2');
  ctx.fillStyle = grad;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.clip();
  for (const p of PEBBLES) {
    ctx.fillStyle = `rgba(90,140,175,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  // Skate and brush scratches along the running lanes.
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const y = SHEET.top + 24 + i * 17.5;
    ctx.beginPath();
    ctx.moveTo(SHEET.left + 30 + (i % 5) * 90, y);
    ctx.lineTo(SHEET.right - 60 - (i % 7) * 60, y + ((i % 3) - 1) * 4);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#7fb2cc';
  ctx.lineWidth = 3;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.stroke();
}

function drawLinesAndHouse(ctx) {
  const { house, rings } = SHEET;
  // Painted rings, outside in: blue 12-foot, white, red 8-foot… as painted.
  const ringPaint = ['#2f6fb2', '#f7fbff', '#c62f3b', '#f7fbff'];
  for (let i = 0; i < rings.length; i++) {
    ctx.fillStyle = ringPaint[i];
    ctx.beginPath(); ctx.arc(house.x, house.y, rings[i], 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#2f6fb2';
  ctx.beginPath(); ctx.arc(house.x, house.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(18,49,74,.35)';
  ctx.lineWidth = 1.5;
  for (const r of rings) { ctx.beginPath(); ctx.arc(house.x, house.y, r, 0, Math.PI * 2); ctx.stroke(); }

  ctx.strokeStyle = 'rgba(198,47,59,.75)';
  ctx.lineWidth = 4;
  for (const x of [SHEET.nearHogX, SHEET.farHogX]) { // hog lines
    ctx.beginPath(); ctx.moveTo(x, SHEET.top + 6); ctx.lineTo(x, SHEET.bottom - 6); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(18,49,74,.55)';
  ctx.lineWidth = 2.5;
  for (const x of [SHEET.teeX, SHEET.backX]) { // tee and back lines
    ctx.beginPath(); ctx.moveTo(x, SHEET.top + 6); ctx.lineTo(x, SHEET.bottom - 6); ctx.stroke();
  }
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(18,49,74,.4)';
  ctx.beginPath(); ctx.moveTo(SHEET.left + 10, SHEET.centerY); ctx.lineTo(SHEET.right - 10, SHEET.centerY); ctx.stroke();
  ctx.setLineDash([]);
  // The hack: two rubber footholds the delivery pushes from.
  ctx.fillStyle = '#334155';
  roundRect(ctx, SHEET.hackX - 26, SHEET.centerY - 30, 16, 22, 4); ctx.fill();
  roundRect(ctx, SHEET.hackX - 26, SHEET.centerY + 8, 16, 22, 4); ctx.fill();
  ctx.fillStyle = 'rgba(18,49,74,.65)';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG', SHEET.farHogX, SHEET.top + 20);
  ctx.fillText('TEE', SHEET.teeX, SHEET.top + 20);
  ctx.fillText('BACK', SHEET.backX, SHEET.top + 20);
  ctx.fillText('FREE-GUARD ZONE', (SHEET.farHogX + SHEET.teeX - 90) / 2 + 20, SHEET.bottom - 16);
}

function drawBrushTrail(ctx, trail) {
  for (const mark of trail) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * mark.life})`;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mark.x - 16, mark.y - 13);
    ctx.lineTo(mark.x + 14, mark.y + 13);
    ctx.stroke();
    ctx.strokeStyle = `rgba(147,197,227,${0.55 * mark.life})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mark.x - 16, mark.y + 13);
    ctx.lineTo(mark.x + 14, mark.y - 13);
    ctx.stroke();
  }
}

export function drawStone(ctx, stone, highlight = false) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.fillStyle = 'rgba(15,45,70,.28)'; // soft shadow on the ice
  ctx.beginPath(); ctx.ellipse(3, 6, STONE_R + 2, STONE_R - 3, 0, 0, Math.PI * 2); ctx.fill();
  const granite = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R);
  granite.addColorStop(0, '#f2f5f7');
  granite.addColorStop(0.55, '#c3ccd2');
  granite.addColorStop(1, '#77828b');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#525d66'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(82,93,102,.65)'; // the running band
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 3.5, 0, Math.PI * 2); ctx.stroke();
  // Handle: a coloured grip on a stem, turned by the stone's rotation.
  ctx.rotate(stone.angle);
  ctx.fillStyle = team.handleDark;
  roundRect(ctx, -3.5, -11, 7, 15, 3); ctx.fill();
  ctx.fillStyle = team.handle;
  roundRect(ctx, -11, -14, 22, 8, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  roundRect(ctx, -9, -13, 18, 2.6, 1.3); ctx.fill();
  ctx.restore();
  if (highlight) {
    ctx.strokeStyle = 'rgba(255,196,0,.95)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

// Two sweepers, seen from above: team jackets, heads, and brush heads
// working the ice just ahead of the stone.
function drawSweepers(ctx, stone, time) {
  if (!stone || !stone.moving) return;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const px = -uy, py = ux;
  for (const side of [-1, 1]) {
    const scrub = Math.sin(time * 26 + side * 2.1) * 15;
    const bx = stone.x + ux * (STONE_R + 20) + px * (side * 20 + scrub * 0.35);
    const by = stone.y + uy * (STONE_R + 20) + py * (side * 20 + scrub * 0.35);
    const bodyX = bx - ux * 34 + px * side * 12;
    const bodyY = by - uy * 34 + py * side * 12;
    ctx.strokeStyle = '#7c5a36'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bodyX, bodyY); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = TEAMS[stone.team].jacket; // jacket
    ctx.beginPath(); ctx.arc(bodyX, bodyY, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c9a0'; // head
    ctx.beginPath(); ctx.arc(bodyX + ux * 4, bodyY + uy * 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = TEAMS[stone.team].handleDark; // cap
    ctx.beginPath(); ctx.arc(bodyX + ux * 4, bodyY + uy * 4, 7, Math.PI, Math.PI * 2); ctx.fill();
    ctx.save(); // brush head, scrubbing across the line
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux) + scrub * 0.012);
    ctx.fillStyle = '#e9b81c';
    roundRect(ctx, -5, -17, 10, 34, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = -14; i <= 14; i += 4) ctx.fillRect(-5, i, 10, 1.6);
    ctx.restore();
  }
}

function drawAimGuide(ctx, view) {
  const { prediction, aim } = view;
  if (!prediction) return;
  ctx.fillStyle = 'rgba(18,49,74,.75)';
  prediction.points.forEach((p, i) => {
    if (i % 2 === 1) return;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
  });
  const rest = prediction.rest;
  ctx.strokeStyle = TEAMS[0].handle;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(rest.x, rest.y, STONE_R, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(rest.x - 7, rest.y); ctx.lineTo(rest.x + 7, rest.y);
  ctx.moveTo(rest.x, rest.y - 7); ctx.lineTo(rest.x, rest.y + 7);
  ctx.stroke();
  // The skip's broom on the ice where the aim sits, turn arrow beside it.
  const broomX = SHEET.house.x - 150;
  const broomY = SHEET.centerY + Math.tan(aim.angle) * (broomX - SHEET.hackX);
  ctx.strokeStyle = '#7c5a36'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(broomX, broomY - 34); ctx.lineTo(broomX, broomY + 6); ctx.stroke();
  ctx.fillStyle = TEAMS[0].handle;
  roundRect(ctx, broomX - 6, broomY + 4, 12, 26, 3); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(aim.spin > 0 ? 'in-turn ↻' : 'out-turn ↺', broomX, broomY + 52);
}

function drawHammerIcon(ctx, x, y, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#8a5a2b';
  roundRect(ctx, -2.5, -2, 5, 22, 2); ctx.fill();
  ctx.fillStyle = colour;
  roundRect(ctx, -11, -12, 22, 11, 3); ctx.fill();
  ctx.restore();
}

// The scoreboard: end by end, hammer marker, stones in hand, big totals.
function drawScoreboard(ctx, match) {
  ctx.fillStyle = 'rgba(10,32,52,.94)';
  roundRect(ctx, SHEET.left, 18, SHEET.right - SHEET.left, 132, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(147,197,227,.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, SHEET.left, 18, SHEET.right - SHEET.left, 132, 12);
  ctx.stroke();

  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('BUTTON & BROOM', SHEET.left + 22, 48);
  ctx.fillStyle = '#bcd8ec';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(match.extraEnd ? 'Extra end — next point wins the match' : `End ${Math.min(match.end, ENDS)} of ${ENDS}`, SHEET.left + 22, 80);
  const read = readHouse(match);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = PAPER;
  const shotText = read.team === null
    ? 'House empty — first stone sets the end.'
    : `${TEAMS[read.team].name} sit shot, counting ${read.counting}.`;
  ctx.fillText(shotText, SHEET.left + 22, 110);
  ctx.fillStyle = '#8fb8d4';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(match.message || '', SHEET.left + 22, 134);

  // End-by-end grid.
  const gx = 560, gy = 34, cell = 44, rowH = 34;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let e = 0; e < ENDS; e++) {
    ctx.fillStyle = e + 1 === match.end ? '#ffd166' : '#8fb8d4';
    ctx.fillText(String(e + 1), gx + e * cell + cell / 2, gy);
  }
  ctx.fillStyle = '#8fb8d4';
  ctx.fillText('TOTAL', gx + ENDS * cell + 34, gy);
  TEAMS.forEach((team, t) => {
    const y = gy + 26 + t * rowH;
    ctx.fillStyle = team.handle;
    ctx.beginPath(); ctx.arc(gx - 74, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(team.short, gx - 58, y);
    if (match.hammer === t) drawHammerIcon(ctx, gx - 96, y, '#ffd166');
    ctx.textAlign = 'center';
    for (let e = 0; e < ENDS; e++) {
      ctx.strokeStyle = 'rgba(147,197,227,.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx + e * cell + 2, y - 15, cell - 4, 30);
      const pts = match.endScores[e];
      if (pts) {
        ctx.fillStyle = pts[t] > 0 ? '#ffd166' : '#5f87a3';
        ctx.font = '700 17px system-ui, sans-serif';
        ctx.fillText(String(pts[t]), gx + e * cell + cell / 2, y);
      }
    }
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(String(match.score[t]), gx + ENDS * cell + 34, y);
    // Stones still in hand, as little handles beside the team name.
    const left = stonesLeft(match, t);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < left ? team.handle : 'rgba(147,197,227,.22)';
      ctx.beginPath(); ctx.arc(382 + i * 13, y, 5, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.fillStyle = '#8fb8d4';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('hammer', gx - 96, gy + 26 + 2 * rowH - 12);
}

function drawPowerMeter(ctx, view) {
  if (!view.aim || view.match.phase === 'sliding') return;
  const x = SHEET.left + 18, y = SHEET.bottom - 196, w = 26, h = 150;
  ctx.fillStyle = 'rgba(10,32,52,.88)';
  roundRect(ctx, x - 8, y - 34, w + 76, h + 62, 10); ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WEIGHT', x - 2, y - 18);
  const frac = view.aim.power; // 0..1 across the speed range
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#38b2ac'); grad.addColorStop(0.55, '#e9b81c'); grad.addColorStop(1, '#c62f3b');
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = grad;
  const filled = Math.max(6, frac * h);
  roundRect(ctx, x, y + h - filled, w, filled, 6); ctx.fill();
  // Called weights marked on the meter.
  const marks = [[0.22, 'guard'], [0.31, 'draw'], [0.74, 'take-out']];
  ctx.font = '600 12px system-ui, sans-serif';
  for (const [f, label] of marks) {
    const my = y + h - f * h;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 3, my); ctx.lineTo(x + w + 3, my); ctx.stroke();
    ctx.fillStyle = PAPER;
    ctx.fillText(label, x + w + 7, my);
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(view.weightCall || '', x - 2, y + h + 16);
}

function drawBanner(ctx, view) {
  if (!view.banner) return;
  ctx.fillStyle = 'rgba(10,32,52,.9)';
  const w = 620, h = 92, x = (VIEW.w - w) / 2, y = 268;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(view.banner.title, VIEW.w / 2, y + 34);
  ctx.fillStyle = PAPER;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(view.banner.sub, VIEW.w / 2, y + 66);
}

export function drawGame(ctx, view) {
  const { match } = view;
  drawBoards(ctx);
  drawIce(ctx);
  drawLinesAndHouse(ctx);
  drawBrushTrail(ctx, view.trail || []);
  if (view.aim && match.phase !== 'sliding' && match.phase !== 'matchOver') drawAimGuide(ctx, view);
  const read = readHouse(match);
  const stones = [...match.stones].filter((s) => !s.out).sort((a, b) => a.y - b.y);
  for (const stone of stones) drawStone(ctx, stone, read.shot === stone);
  if (view.sweepingStone) drawSweepers(ctx, view.sweepingStone, view.time);
  // Ice spray kicked up by collisions and hard sweeping.
  for (const p of view.spray || []) {
    ctx.fillStyle = `rgba(255,255,255,${0.75 * p.life})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  if (view.aiCall && match.phase === 'sliding') {
    ctx.fillStyle = 'rgba(10,32,52,.88)';
    roundRect(ctx, SHEET.right - 430, SHEET.top + 14, 412, 40, 9); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'italic 700 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Badgers' skip: “${view.aiCall}”`, SHEET.right - 224, SHEET.top + 35);
  }
  drawScoreboard(ctx, match);
  drawPowerMeter(ctx, view);
  drawBanner(ctx, view);
  const toThrow = teamToThrow(match);
  if (toThrow !== null && match.phase === 'aim') {
    ctx.fillStyle = 'rgba(10,32,52,.88)';
    roundRect(ctx, SHEET.left + 14, SHEET.top + 14, 330, 40, 9); ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(toThrow === 0 ? 'Your stone — aim, hold, release.' : 'Badgers to throw…', SHEET.left + 30, SHEET.top + 35);
  }
}
