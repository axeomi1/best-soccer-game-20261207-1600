// The actors: one footballer's body (shirt, shorts, head, number, boots
// direction) with the human's control ring, stamina gauge and marker, and
// the ball with its shadow, pentagon spots and a speed trail when struck.

import { BALL, PLAYER } from '../sim/config.js';
import { ballSpeed } from '../sim/ball.js';

export function drawPlayer(ctx, p, isActive) {
  const t = p.team;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER.radius * 0.82, PLAYER.radius * 0.95, PLAYER.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isActive) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    // Little marker over the controlled man's head.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x - 7, p.y - PLAYER.radius - 16);
    ctx.lineTo(p.x + 7, p.y - PLAYER.radius - 16);
    ctx.lineTo(p.x, p.y - PLAYER.radius - 8);
    ctx.closePath();
    ctx.fill();
    // Stamina gauge under his boots.
    const w = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y + PLAYER.radius + 5, w, 5);
    ctx.fillStyle = p.stamina > 0.45 ? '#69db7c' : p.stamina > 0.2 ? '#ffd43b' : '#ff6b6b';
    ctx.fillRect(p.x - w / 2, p.y + PLAYER.radius + 5, w * p.stamina, 5);
  }
  // Boots direction tick.
  const fx = Math.cos(p.face);
  const fy = Math.sin(p.face);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + fx * (PLAYER.radius + 3), p.y + fy * (PLAYER.radius + 3));
  ctx.stroke();
  // Shirt.
  const grad = ctx.createLinearGradient(p.x, p.y - PLAYER.radius, p.x, p.y + PLAYER.radius);
  grad.addColorStop(0, t.shirt);
  grad.addColorStop(1, t.shirtDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  // Shorts band across the lower body.
  ctx.fillStyle = t.shorts;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius - 1.5, Math.PI * 0.25, Math.PI * 0.75);
  ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Head.
  ctx.fillStyle = t.skin;
  ctx.beginPath();
  ctx.arc(p.x + fx * 3, p.y + fy * 3, 5.6, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 1);
  ctx.textBaseline = 'alphabetic';
  if (p.stun > 0) {
    ctx.fillStyle = '#ffe66d';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('✦', p.x, p.y - PLAYER.radius - 6);
  }
}

export function drawBall(ctx, ball) {
  // A struck ball drags a fading trail, so a shot reads at a glance.
  const speed = ballSpeed(ball);
  if (speed > 520) {
    const ux = ball.vx / speed;
    const uy = ball.vy / speed;
    for (let i = 1; i <= 3; i++) {
      ctx.fillStyle = `rgba(248,249,250,${0.16 - i * 0.04})`;
      ctx.beginPath();
      ctx.arc(ball.x - ux * i * 15, ball.y - uy * i * 15, BALL.radius - i * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius * 0.8, BALL.radius * 0.9, BALL.radius * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#343a40';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#343a40';
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * BALL.radius * 0.58, ball.y + Math.sin(a) * BALL.radius * 0.58, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 2.4, 0, Math.PI * 2);
  ctx.fill();
}
