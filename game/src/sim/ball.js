// The ball: position, velocity, rolling friction, wall and post bounces,
// and the goal test. The ball knows nothing about players except through
// the kicks the match feeds it.

import { BALL, CENTRE, PITCH } from './config.js';

export function makeBall() {
  return {
    x: CENTRE.x,
    y: CENTRE.y,
    vx: 0,
    vy: 0,
    spin: 0, // visual roll angle, advanced by travel
    lastTouch: null, // team object of whoever kicked or carried it last
    carrier: null, // player currently dribbling it, or null when loose
  };
}

export function resetBall(ball) {
  ball.x = CENTRE.x;
  ball.y = CENTRE.y;
  ball.vx = 0;
  ball.vy = 0;
  ball.carrier = null;
  ball.lastTouch = null;
}

export function kickBall(ball, angle, power, by) {
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.carrier = null;
  ball.lastTouch = by ? by.team : ball.lastTouch;
}

// Advance the ball one step. Returns 'goal-home' or 'goal-away' when the
// ball crosses a goal line inside the mouth (the named side scored),
// 'net' while it is inside a goal box, or null otherwise.
export function stepBall(ball, dt) {
  const damp = Math.exp(-BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += (speed * dt) / BALL.radius;

  const inMouth = Math.abs(ball.y - CENTRE.y) < PITCH.goalHalf - BALL.radius * 0.4;

  // Top and bottom chalk: always a bounce.
  if (ball.y < PITCH.top + BALL.radius) {
    ball.y = PITCH.top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * BALL.bounce;
  } else if (ball.y > PITCH.bottom - BALL.radius) {
    ball.y = PITCH.bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * BALL.bounce;
  }

  // Goal lines: bounce unless the ball is in the mouth, where it may
  // travel into the net and slow to a stop.
  if (ball.x < PITCH.left - PITCH.goalDepth + BALL.radius) {
    if (inMouth) {
      ball.x = PITCH.left - PITCH.goalDepth + BALL.radius;
      ball.vx = 0;
      ball.vy *= 0.6;
      return 'goal-away'; // the left goal is the home side's: away scored
    }
    ball.x = PITCH.left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * BALL.bounce;
  } else if (ball.x < PITCH.left + BALL.radius && !inMouth) {
    ball.x = PITCH.left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * BALL.bounce;
  }
  if (ball.x > PITCH.right + PITCH.goalDepth - BALL.radius) {
    if (inMouth) {
      ball.x = PITCH.right + PITCH.goalDepth - BALL.radius;
      ball.vx = 0;
      ball.vy *= 0.6;
      return 'goal-home';
    }
    ball.x = PITCH.right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * BALL.bounce;
  } else if (ball.x > PITCH.right - BALL.radius && !inMouth) {
    ball.x = PITCH.right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * BALL.bounce;
  }

  // Posts: a small hard circle at each end of both mouths.
  for (const gx of [PITCH.left, PITCH.right]) {
    for (const gy of [CENTRE.y - PITCH.goalHalf, CENTRE.y + PITCH.goalHalf]) {
      const dx = ball.x - gx;
      const dy = ball.y - gy;
      const d = Math.hypot(dx, dy);
      const min = BALL.radius + PITCH.postRadius;
      if (d > 0.001 && d < min) {
        const nx = dx / d;
        const ny = dy / d;
        ball.x = gx + nx * min;
        ball.y = gy + ny * min;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx;
          ball.vy -= 2 * dot * ny;
          ball.vx *= BALL.bounce;
          ball.vy *= BALL.bounce;
        }
      }
    }
  }
  return null;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}
