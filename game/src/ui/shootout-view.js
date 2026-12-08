// The shootout stage: one big goal seen from behind the penalty spot.
// Draws the net and posts, the keeper on his line, the taker over the
// ball, the human's reticle or glove, the kick tally as filled and empty
// dots, and the verdict and winner banners.

import { TEAMS, VIEW } from '../sim/config.js';
import { GOAL_RECT, SPOT, kickingTeam, tally } from '../modes/shootout.js';
import { roundRect } from './hud.js';

export function drawShootout(ctx, so, now) {
  // Night grass, darker towards the edges.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#12351c');
  grad.addColorStop(0.55, '#2c7a3f');
  grad.addColorStop(1, '#359846');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Mowing stripes, fanned by perspective.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 6; i++) ctx.fillRect((VIEW.width / 6) * i, 0, VIEW.width / 12, VIEW.height);

  drawGoalFrame(ctx);
  drawKeeper(ctx, so);
  drawTaker(ctx, so);
  drawSpotBall(ctx, so);
  if (so.phase === 'aim') drawAim(ctx, so, now);
  drawTally(ctx, so);
  if (so.phase === 'verdict') centreText(ctx, so.verdict, so.verdict === 'GOAL!' ? '#ffd43b' : '#ffffff');
  if (so.phase === 'done') drawWinner(ctx, so);
  // Instruction line.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const kicking = kickingTeam(so) === 'home';
  ctx.fillText(
    so.phase === 'done'
      ? 'Press ESC for the title screen'
      : kicking
        ? 'STRIKERS TO KICK — aim with WASD / arrows, SPACE to shoot'
        : 'TIDEPOOL TO KICK — you are the keeper: WASD / arrows to set your dive',
    640,
    VIEW.height - 14,
  );
}

function drawGoalFrame(ctx) {
  const g = GOAL_RECT;
  // Net behind the line.
  ctx.fillStyle = 'rgba(230,238,255,0.16)';
  ctx.fillRect(g.x - 14, g.y - 16, g.w + 28, g.h + 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let x = g.x - 14; x <= g.x + g.w + 14; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, g.y - 16);
    ctx.lineTo(x, g.y + g.h);
    ctx.stroke();
  }
  for (let y = g.y - 16; y <= g.y + g.h; y += 22) {
    ctx.beginPath();
    ctx.moveTo(g.x - 14, y);
    ctx.lineTo(g.x + g.w + 14, y);
    ctx.stroke();
  }
  // Posts and bar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 9;
  ctx.strokeRect(g.x, g.y, g.w, g.h + 4);
  // Goal line on the grass.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(g.x - 90, g.y + g.h + 2, g.w + 180, 4);
}

function drawKeeper(ctx, so) {
  const team = kickingTeam(so) === 'home' ? TEAMS.away : TEAMS.home;
  const { x, y } = so.keeper;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y - 30, x, y + 30);
  grad.addColorStop(0, team.shirt);
  grad.addColorStop(1, team.shirtDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fill();
  // Gloves, spread wide.
  ctx.fillStyle = '#ffffff';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + s * 36, y - 4, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(x, y - 6, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1', x, y + 16);
}

function drawTaker(ctx, so) {
  if (so.phase === 'flight' || so.phase === 'verdict') return; // he has struck it and stepped back
  const team = kickingTeam(so) === 'home' ? TEAMS.home : TEAMS.away;
  const x = SPOT.x - 52;
  const y = SPOT.y + 16;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 20, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y - 24, x, y + 24);
  grad.addColorStop(0, team.shirt);
  grad.addColorStop(1, team.shirtDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(x + 5, y - 4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('9', x, y + 10);
}

function drawSpotBall(ctx, so) {
  const { x, y, scale } = so.ball;
  const r = 15 * scale;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.8, r * 0.9, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#343a40';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#343a40';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

function drawAim(ctx, so, now) {
  const kicking = kickingTeam(so) === 'home';
  const { x, y } = so.target;
  const pulse = 1 + 0.12 * Math.sin(now / 140);
  ctx.strokeStyle = kicking ? '#ffd43b' : '#ffffff';
  ctx.lineWidth = 3;
  if (kicking) {
    // Reticle: a ring and cross over the chosen corner.
    ctx.beginPath();
    ctx.arc(x, y, 17 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 26, y);
    ctx.lineTo(x - 9, y);
    ctx.moveTo(x + 9, y);
    ctx.lineTo(x + 26, y);
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x, y - 9);
    ctx.moveTo(x, y + 9);
    ctx.lineTo(x, y + 26);
    ctx.stroke();
  } else {
    // The keeper's dive marker: a big glove ring where he will go.
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(x, y, 30 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DIVE', x, y - 40);
  }
}

function drawTally(ctx, so) {
  const t = tally(so);
  const w = 470;
  const x = 640 - w / 2;
  const y = 18;
  ctx.fillStyle = 'rgba(10,16,28,0.88)';
  roundRect(ctx, x, y, w, 62, 10);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText('PENALTY SHOOTOUT', 640, y + 27);
  // Kick dots for each side.
  drawDots(ctx, so, 'home', x + 92, y + 48);
  drawDots(ctx, so, 'away', x + w - 92, y + 48);
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText(TEAMS.home.short, x + 30, y + 52);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText(TEAMS.away.short, x + w - 30, y + 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`${t.home} — ${t.away}`, 640, y + 52);
}

function drawDots(ctx, so, team, cx, cy) {
  const mine = so.kicks.filter((k) => k.team === team);
  const total = Math.max(5, mine.length + (kickingTeam(so) === team && so.phase !== 'done' ? 1 : 0));
  for (let i = 0; i < total; i++) {
    const x = cx + (i - (total - 1) / 2) * 21;
    const k = mine[i];
    ctx.beginPath();
    ctx.arc(x, cy, 7, 0, Math.PI * 2);
    if (!k) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      ctx.fillStyle = k.result === 'goal' ? '#69db7c' : k.result === 'saved' ? '#ffd43b' : '#ff6b6b';
      ctx.fill();
    }
  }
}

function centreText(ctx, text, colour) {
  ctx.textAlign = 'center';
  ctx.fillStyle = colour;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(text, 640, 560);
}

function drawWinner(ctx, so) {
  const team = so.winner === 'home' ? TEAMS.home : TEAMS.away;
  const t = tally(so);
  ctx.fillStyle = 'rgba(8,12,22,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = team.shirt;
  ctx.font = '900 62px system-ui, sans-serif';
  ctx.fillText(`${team.name} WIN THE SHOOTOUT`, 640, 350);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.fillText(`${t.home} — ${t.away} on penalties`, 640, 398);
}
