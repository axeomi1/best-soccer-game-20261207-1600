// The brains every non-controlled player plays with: keepers guard their
// line, the nearest man presses the ball, carriers dribble, shoot and
// pass, and everyone else holds the team's shape. The human's team-mates
// run the same code as the opposition — only the one player under the
// human's keys is exempt.

import { CENTRE, PITCH, PLAYER } from '../sim/config.js';
import { ballSpeed } from '../sim/ball.js';
import { moveTowards, closestOf, distanceTo } from '../sim/player.js';
import { shapeTarget } from '../sim/teams.js';

// Decide one AI player's movement (and any kick) for this tick.
// `match` gives: ball, squads {home, away}, rng, and the verbs
// kickToward(player, tx, ty, power) and passTo(player, mate).
export function think(match, p, dt) {
  const ball = match.ball;
  const mine = p.team.id === 'home' ? match.home : match.away;
  const theirs = p.team.id === 'home' ? match.away : match.home;
  p.thinkTimer = (p.thinkTimer ?? match.rng.range(0, 0.2)) - dt;

  if (p.role === 'keeper') return thinkKeeper(match, p, dt);

  const carrier = ball.carrier;
  const iCarry = carrier === p;
  const mateCarries = carrier !== null && carrier.team === p.team;
  const foeCarries = carrier !== null && carrier.team !== p.team;
  const loose = carrier === null;

  if (iCarry) return carryBall(match, p, dt);

  // Who chases a loose ball or presses the carrier: the closest outfield
  // player, plus the second man when the carrier is in our half.
  const chaser = closestOf(mine, ball.x, ball.y);
  const amChaser = chaser === p;
  const danger = foeCarries && ballInOurHalf(p, ball);

  if ((loose && amChaser) || (foeCarries && (amChaser || (danger && isSecondClosest(mine, p, ball))))) {
    // Run to where the ball is going, not where it is.
    const lead = 0.22;
    moveTowards(p, ball.x + ball.vx * lead, ball.y + ball.vy * lead, dt, 1, true);
    return;
  }

  if (mateCarries) {
    // Support the carrier: forwards push beyond him, others offer a lane.
    const target = shapeTarget(p, ball);
    if (p.role === 'striker' || p.role === 'wing') {
      const goal = attackGoal(p);
      target.x += (goal.x - target.x) * 0.35;
      target.y += (CENTRE.y - target.y) * 0.2;
    }
    moveTowards(p, target.x, target.y, dt, 0.85, distanceTo(p, target.x, target.y) > 130);
    faceBall(p, ball);
    return;
  }

  // Out of possession and not pressing: hold shape, backs goal-side.
  const target = shapeTarget(p, ball);
  if (p.role === 'back') {
    const goal = defendGoal(p);
    target.x += (goal.x - target.x) * 0.22;
  }
  moveTowards(p, target.x, target.y, dt, 0.8, false);
  faceBall(p, ball);
}

function thinkKeeper(match, p, dt) {
  const ball = match.ball;
  const goalX = p.team.attacks === 1 ? PITCH.left : PITCH.right;
  const lineX = p.team.attacks === 1 ? PITCH.left + 20 : PITCH.right - 20;

  if (ball.carrier === p) {
    // Claimed it: a beat to settle, then launch it towards a winger.
    p.holdTimer = (p.holdTimer ?? 0.55) - dt;
    moveTowards(p, lineX, CENTRE.y, dt, 0.5, false);
    if (p.holdTimer <= 0) {
      p.holdTimer = 0.55;
      const squad = p.team.id === 'home' ? match.home : match.away;
      const winger = squad.find((q) => q.role === 'wing' && q.index !== p.index) || squad[3];
      match.kickToward(p, winger.x + p.team.attacks * 160, winger.y, 880);
    }
    return;
  }

  // Rush a loose ball that has spilled close to goal.
  const looseClose = ball.carrier === null && ballSpeed(ball) < 260 && distanceTo(p, ball.x, ball.y) < 110;
  if (looseClose) {
    moveTowards(p, ball.x, ball.y, dt, 1, true);
    return;
  }

  // Guard the line: shade towards the ball's height, a step out.
  const shade = CENTRE.y + (ball.y - CENTRE.y) * 0.62;
  const clamped = Math.max(CENTRE.y - PITCH.goalHalf - 6, Math.min(CENTRE.y + PITCH.goalHalf + 6, shade));
  const out = ballSpeed(ball) > 500 && Math.sign(ball.vx) === -p.team.attacks ? 10 : 26;
  const guardX = goalX + (goalX < CENTRE.x ? out : -out);
  moveTowards(p, guardX, clamped, dt, 1, true);
  p.face = Math.atan2(ball.y - p.y, ball.x - p.x);
}

function carryBall(match, p, dt) {
  const ball = match.ball;
  const goal = attackGoal(p);
  const distGoal = distanceTo(p, goal.x, goal.y);
  const foe = closestOf(p.team.id === 'home' ? match.away : match.home, p.x, p.y, true);
  const pressure = foe ? distanceTo(p, foe.x, foe.y) : Infinity;

  if (p.thinkTimer <= 0) {
    p.thinkTimer = 0.24;
    p.plan = decideCarry(match, p, distGoal, pressure);
  }
  const plan = p.plan || { kind: 'dribble' };

  if (plan.kind === 'shoot') {
    match.kickToward(p, goal.x, goal.y + plan.offset, plan.power);
    p.plan = { kind: 'dribble' };
    return;
  }
  if (plan.kind === 'pass') {
    match.passTo(p, plan.mate);
    p.plan = { kind: 'dribble' };
    return;
  }
  // Dribble: at the goal, veering away from the nearest marker.
  let tx = goal.x;
  let ty = goal.y + Math.sin(p.index * 2.3) * 60;
  if (foe && pressure < 120) {
    ty = p.y + (p.y < foe.y ? -130 : 130);
    tx = p.x + p.team.attacks * 190;
  }
  moveTowards(p, tx, ty, dt, 0.94, pressure < 110);
}

function decideCarry(match, p, distGoal, pressure) {
  const rng = match.rng;
  const goal = attackGoal(p);
  // Shoot when close, or when a lane opens from mid-range.
  const shootChance = distGoal < 215 ? 0.85 : distGoal < 330 ? 0.3 : 0.05;
  if (rng.chance(shootChance)) {
    return {
      kind: 'shoot',
      offset: rng.range(-PITCH.goalHalf * 0.62, PITCH.goalHalf * 0.62),
      power: Math.min(1120, 560 + distGoal * 1.5),
    };
  }
  // Pass when pressed and a team-mate is further up the pitch.
  if (pressure < 105) {
    const squad = p.team.id === 'home' ? match.home : match.away;
    const mates = squad.filter((q) => q !== p && q.role !== 'keeper');
    const better = mates
      .map((q) => ({ q, gain: (q.x - p.x) * p.team.attacks }))
      .filter((m) => m.gain > 30)
      .sort((a, b) => b.gain - a.gain)[0];
    if (better && rng.chance(0.75)) return { kind: 'pass', mate: better.q };
    if (rng.chance(0.3)) {
      // No lane: knock it into space towards the corner.
      return { kind: 'shoot', offset: Math.sign(goal.y - p.y) * 190, power: 640 };
    }
  }
  return { kind: 'dribble' };
}

export function attackGoal(p) {
  return { x: p.team.attacks === 1 ? PITCH.right : PITCH.left, y: CENTRE.y };
}

export function defendGoal(p) {
  return { x: p.team.attacks === 1 ? PITCH.left : PITCH.right, y: CENTRE.y };
}

function ballInOurHalf(p, ball) {
  return (ball.x - CENTRE.x) * p.team.attacks < 40;
}

function isSecondClosest(squad, p, ball) {
  const sorted = squad
    .filter((q) => q.role !== 'keeper')
    .sort((a, b) => distanceTo(a, ball.x, ball.y) - distanceTo(b, ball.x, ball.y));
  return sorted[1] === p;
}

function faceBall(p, ball) {
  if (Math.hypot(p.vx, p.vy) < 24) p.face = Math.atan2(ball.y - p.y, ball.x - p.x);
}
