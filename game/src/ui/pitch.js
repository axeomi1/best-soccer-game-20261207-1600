// The ground: the dot crowd in the surround, the advertising boards, the
// striped pitch with all its chalk, and the two goals with their nets.

import { CENTRE, CROWD_COLOURS, PITCH, VIEW } from '../sim/config.js';

// A fixed crowd of coloured dots in the surround, dealt once per page load.
export function makeCrowd(rng) {
  const dots = [];
  for (let x = 14; x < VIEW.width - 10; x += 17) {
    for (let y = 10; y < 66; y += 16) dots.push(dot(rng, x, y));
  }
  for (let x = 14; x < VIEW.width - 10; x += 17) {
    for (let y = VIEW.height - 58; y < VIEW.height - 8; y += 16) dots.push(dot(rng, x, y));
  }
  for (let y = 76; y < VIEW.height - 66; y += 16) {
    for (let x = 12; x < 52; x += 17) dots.push(dot(rng, x, y));
    for (let x = VIEW.width - 52; x < VIEW.width - 10; x += 17) dots.push(dot(rng, x, y));
  }
  return dots;
}

function dot(rng, x, y) {
  return { x: x + rng.range(-3, 3), y: y + rng.range(-3, 3), c: rng.pick(CROWD_COLOURS), r: rng.range(2.4, 4.2) };
}

export function drawSurround(ctx, crowd, now) {
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < crowd.length; i++) {
    const d = crowd[i];
    const bob = Math.sin(now / 480 + i * 1.7) > 0.86 ? -2 : 0; // a few fans bounce
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y + bob, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Advertising boards along both touchlines.
  ctx.fillStyle = '#1d2a44';
  ctx.fillRect(PITCH.left - 26, PITCH.top - 34, PITCH.right - PITCH.left + 52, 16);
  ctx.fillRect(PITCH.left - 26, PITCH.bottom + 18, PITCH.right - PITCH.left + 52, 16);
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDEPOOL STRIKERS  •  HARBOUR CUP  •  TIDEPOOL STRIKERS  •  HARBOUR CUP', CENTRE.x, PITCH.top - 22);
  ctx.fillText('EST. 2026  •  SEVEN-A-SIDE  •  EST. 2026', CENTRE.x, PITCH.bottom + 31);
}

export function drawPitch(ctx) {
  const w = PITCH.right - PITCH.left;
  const bands = 12;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 ? '#3f9e4d' : '#359846';
    ctx.fillRect(PITCH.left + (w / bands) * i, PITCH.top, w / bands + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, w, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(CENTRE.x, PITCH.top);
  ctx.lineTo(CENTRE.x, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes at both ends, penalty spots and corner arcs.
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 132), PITCH.top + 118, 132, PITCH.bottom - PITCH.top - 236);
    ctx.strokeRect(Math.min(gx, gx + dir * 52), CENTRE.y - 74, 52, 148);
    ctx.beginPath();
    ctx.arc(gx + dir * 88, CENTRE.y, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const cy of [PITCH.top, PITCH.bottom]) {
      // Quarter arcs only, opening into the pitch.
      const a0 = gx === PITCH.left ? (cy === PITCH.top ? 0 : -Math.PI / 2) : cy === PITCH.top ? Math.PI / 2 : Math.PI;
      ctx.beginPath();
      ctx.arc(gx, cy, 14, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
  }
}

export function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? -1 : 1;
    const x0 = Math.min(gx, gx + dir * PITCH.goalDepth);
    ctx.fillStyle = 'rgba(240,244,255,0.28)';
    ctx.fillRect(x0, CENTRE.y - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const nx = x0 + (PITCH.goalDepth / 4) * i;
      ctx.beginPath();
      ctx.moveTo(nx, CENTRE.y - PITCH.goalHalf);
      ctx.lineTo(nx, CENTRE.y + PITCH.goalHalf);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    for (const gy of [CENTRE.y - PITCH.goalHalf, CENTRE.y + PITCH.goalHalf]) {
      ctx.beginPath();
      ctx.arc(gx, gy, PITCH.postRadius + 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, CENTRE.y - PITCH.goalHalf);
    ctx.lineTo(gx, CENTRE.y + PITCH.goalHalf);
    ctx.stroke();
  }
}
