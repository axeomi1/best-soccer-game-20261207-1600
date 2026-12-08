// One footballer's body: acceleration towards a target point, top speed by
// role and effort, and staying inside the chalk. Shared by the human's
// controlled player and every AI runner so both play by the same physics.

import { PITCH, PLAYER, STAMINA } from './config.js';

// Move `p` towards (tx, ty) for dt seconds. `effort` is 0..1 of top speed;
// `sprint` raises the cap but drains stamina, and a drained player's cap
// fades towards STAMINA.floor of itself. The match sets p.momentumBoost
// (a small multiplier for the side riding the momentum) each tick.
export function moveTowards(p, tx, ty, dt, effort, sprint) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  const base = p.controlled ? PLAYER.walk : PLAYER.aiWalk;
  const tired = STAMINA.floor + (1 - STAMINA.floor) * p.stamina;
  const top = (sprint ? base * 1.34 : base) * p.speedBias * tired * (p.momentumBoost ?? 1) * Math.max(0.15, effort);
  if (sprint && dist > 8) p.stamina = Math.max(0, p.stamina - STAMINA.drain * dt);
  else p.stamina = Math.min(1, p.stamina + STAMINA.regen * dt);
  const arrive = 26;
  const want = dist < arrive ? top * (dist / arrive) : top;
  if (dist > 0.5) {
    const dvx = (dx / dist) * want - p.vx;
    const dvy = (dy / dist) * want - p.vy;
    const dv = Math.hypot(dvx, dvy);
    const maxDv = PLAYER.accel * dt;
    const scale = dv > maxDv ? maxDv / dv : 1;
    p.vx += dvx * scale;
    p.vy += dvy * scale;
    p.face = Math.atan2(p.vy, p.vx);
  } else {
    p.vx *= 0.8;
    p.vy *= 0.8;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  keepInside(p);
  if (p.kickTimer > 0) p.kickTimer -= dt;
  if (p.stun > 0) p.stun -= dt;
}

export function keepInside(p) {
  const r = PLAYER.radius;
  p.x = Math.min(PITCH.right - r * 0.4, Math.max(PITCH.left + r * 0.4, p.x));
  p.y = Math.min(PITCH.bottom - r, Math.max(PITCH.top + r, p.y));
  // Keepers may step into their goal box a little; nobody else lives there.
  if (p.role !== 'keeper') {
    if (p.x < PITCH.left + 6 && Math.abs(p.y - (PITCH.top + PITCH.bottom) / 2) < 58) p.x = PITCH.left + 6;
    if (p.x > PITCH.right - 6 && Math.abs(p.y - (PITCH.top + PITCH.bottom) / 2) < 58) p.x = PITCH.right - 6;
  }
}

export function distanceTo(p, x, y) {
  return Math.hypot(p.x - x, p.y - y);
}

// The closest outfield player of a squad to a point (keepers sit out the
// chase unless asked for).
export function closestOf(squad, x, y, includeKeeper = false) {
  let best = null;
  let bestD = Infinity;
  for (const p of squad) {
    if (!includeKeeper && p.role === 'keeper') continue;
    const d = distanceTo(p, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
