// The match itself: the state machine (title, kickoff, play, goal banner,
// half time, full time), the clock and score, who the human controls,
// dribbling and tackling, and the verbs — kick and pass — that the AI and
// the human both use. Rendering and sound hang off the state kept here.

import { BALL, CENTRE, CHARGE_TIME, GOAL_BANNER, HALF_SECONDS, HALFTIME_PAUSE, KICKOFF_FREEZE, MOMENTUM, PITCH, PLAYER, TEAMS } from '../sim/config.js';
import { makeBall, resetBall, kickBall, stepBall, ballSpeed } from '../sim/ball.js';
import { buildSquad, pitchPoint } from '../sim/teams.js';
import { moveTowards, closestOf, distanceTo } from '../sim/player.js';
import { think, attackGoal } from '../ai/brain.js';

export function makeMatch(rng, audio) {
  const home = buildSquad(TEAMS.home, false);
  const away = buildSquad(TEAMS.away, true);
  const match = {
    rng,
    audio,
    home,
    away,
    all: [...home, ...away],
    ball: makeBall(),
    state: 'title',
    stateTimer: 0,
    half: 1,
    clock: HALF_SECONDS,
    momentum: 0, // -1 (Tidepool riding it) .. 1 (Strikers riding it)
    score: { home: 0, away: 0 },
    active: home[3], // the human starts on the home midfielder
    charge: 0,
    charging: false,
    lastScorer: null,
    kickoffSide: 'home',
    update(dt, input) {
      updateMatch(this, dt, input);
    },
    kickToward(p, tx, ty, power) {
      if (p.kickTimer > 0) return;
      kickBall(this.ball, Math.atan2(ty - p.y, tx - p.x), power, p);
      p.kickTimer = PLAYER.kickCooldown;
      this.audio.kick(Math.min(1, power / 1100));
    },
    passTo(p, mate) {
      if (!mate || p.kickTimer > 0) return;
      const lead = 0.32;
      const tx = mate.x + mate.vx * lead;
      const ty = mate.y + mate.vy * lead;
      const dist = distanceTo(p, tx, ty);
      this.kickToward(p, tx, ty, Math.min(780, Math.max(330, dist * 2.4)));
      this.passTarget = mate;
    },
  };
  home[3].controlled = true;
  return match;
}

export function resetForKickoff(match, possession) {
  for (const p of match.all) {
    const spot = formationSpot(match, p);
    p.x = spot.x;
    p.y = spot.y;
    p.vx = 0;
    p.vy = 0;
    p.plan = null;
  }
  resetBall(match.ball);
  match.kickoffSide = possession;
  // The side taking kickoff starts with its striker on the ball.
  const squad = possession === 'home' ? match.home : match.away;
  const taker = squad.find((p) => p.role === 'striker');
  taker.x = CENTRE.x - taker.team.attacks * 16;
  taker.y = CENTRE.y;
  match.ball.carrier = taker;
  match.ball.x = taker.x + taker.team.attacks * (PLAYER.radius + BALL.radius - 2);
  match.ball.y = taker.y;
}

function formationSpot(match, p) {
  return pitchPoint(p.home.x, p.home.y);
}

function startMatch(match) {
  match.score.home = 0;
  match.score.away = 0;
  match.half = 1;
  match.clock = HALF_SECONDS;
  match.momentum = 0;
  for (const p of match.all) p.stamina = 1;
  resetForKickoff(match, 'home');
  match.state = 'kickoff';
  match.stateTimer = KICKOFF_FREEZE;
  match.audio.whistle();
}

function updateMatch(match, dt, input) {
  const ball = match.ball;
  switch (match.state) {
    case 'title': {
      driftToFormation(match, dt);
      if (input.anyPressed) {
        input.anyPressed = false;
        match.audio.unlock();
        startMatch(match);
      }
      return;
    }
    case 'kickoff': {
      driftToFormation(match, dt, true);
      match.stateTimer -= dt;
      if (match.stateTimer <= 0) match.state = 'play';
      return;
    }
    case 'goal': {
      match.stateTimer -= dt;
      celebrate(match, dt);
      if (match.stateTimer <= 0) {
        resetForKickoff(match, match.lastScorer === 'home' ? 'away' : 'home');
        match.state = 'kickoff';
        match.stateTimer = KICKOFF_FREEZE;
      }
      return;
    }
    case 'halftime': {
      driftToFormation(match, dt);
      match.stateTimer -= dt;
      if (match.stateTimer <= 0) {
        match.half = 2;
        match.clock = HALF_SECONDS;
        resetForKickoff(match, 'away'); // the second half kicks off the other way
        match.state = 'kickoff';
        match.stateTimer = KICKOFF_FREEZE;
      }
      return;
    }
    case 'fulltime': {
      driftToFormation(match, dt);
      if (input.anyPressed) {
        input.anyPressed = false;
        match.state = 'title';
      }
      return;
    }
    default:
      playTick(match, dt, input);
  }
}

// Players walk back to their formation spots (used on title and kickoff).
function driftToFormation(match, dt, holdBall = false) {
  for (const p of match.all) {
    const spot = formationSpot(match, p);
    moveTowards(p, spot.x, spot.y, dt, 0.75, false);
  }
  const carrier = match.ball.carrier;
  if (holdBall && carrier) {
    match.ball.x = carrier.x + carrier.team.attacks * (PLAYER.radius + BALL.radius - 2);
    match.ball.y = carrier.y;
  } else if (!holdBall) {
    match.ball.x = CENTRE.x;
    match.ball.y = CENTRE.y;
  }
}

function celebrate(match, dt) {
  // The scoring team hops around the scorer; the rest drift to shape.
  for (const p of match.all) {
    const spot = formationSpot(match, p);
    moveTowards(p, spot.x, spot.y, dt, 0.6, false);
  }
  stepBall(match.ball, dt);
}

function playTick(match, dt, input) {
  const ball = match.ball;
  match.clock = Math.max(0, match.clock - dt);
  if (match.clock <= 0) {
    ball.carrier = null;
    if (match.half < 2) {
      match.state = 'halftime';
      match.stateTimer = HALFTIME_PAUSE;
      match.audio.whistle(true);
    } else {
      match.state = 'fulltime';
      match.audio.fulltime();
    }
    return;
  }

  // Momentum: possession feeds it, idleness bleeds it, and every player carries his side's edge into his running.
  if (ball.carrier) {
    const sign = ball.carrier.team.id === 'home' ? 1 : -1;
    match.momentum = clampMomentum(match.momentum + sign * MOMENTUM.possessRate * dt);
  } else {
    match.momentum -= Math.sign(match.momentum) * Math.min(Math.abs(match.momentum), MOMENTUM.decay * dt);
  }
  for (const p of match.all) {
    p.momentumBoost = 1 + (p.team.id === 'home' ? match.momentum : -match.momentum) * MOMENTUM.speedEdge;
  }

  pickActive(match, input);
  controlHuman(match, dt, input);

  for (const p of match.all) {
    if (!p.controlled) think(match, p, dt);
  }

  separatePlayers(match);
  updatePossession(match, dt);

  if (ball.carrier) {
    carryBallAlong(ball, ball.carrier);
  } else {
    const event = stepBall(ball, dt);
    keeperSave(match);
    if (event === 'goal-home' || event === 'goal-away') onGoal(match, event);
  }

  if (input.passPressed) input.passPressed = false;
  if (input.switchPressed) input.switchPressed = false;
}

// The human controls the home outfield player nearest the ball; a switch press hands over to the next nearest.
function pickActive(match, input) {
  const squad = match.home;
  const sorted = squad
    .filter((p) => p.role !== 'keeper')
    .sort((a, b) => distanceTo(a, match.ball.x, match.ball.y) - distanceTo(b, match.ball.x, match.ball.y));
  let next = sorted[0];
  if (match.ball.carrier && match.ball.carrier.team === TEAMS.home) next = match.ball.carrier;
  if (input.switchPressed) {
    const i = sorted.indexOf(match.active);
    next = sorted[(i + 1) % Math.min(3, sorted.length)];
  }
  if (next !== match.active) {
    match.active.controlled = false;
    match.active = next;
    match.active.controlled = true;
    match.charge = 0;
    match.charging = false;
  }
}

function controlHuman(match, dt, input) {
  const p = match.active;
  const ball = match.ball;
  const moving = input.moveX !== 0 || input.moveY !== 0;
  if (moving) {
    const len = Math.hypot(input.moveX, input.moveY);
    const tx = p.x + (input.moveX / len) * 120;
    const ty = p.y + (input.moveY / len) * 120;
    moveTowards(p, tx, ty, dt, 1, input.sprint);
  } else {
    moveTowards(p, p.x, p.y, dt, 0, false); // ease to a stop
    if (ball.carrier !== p) p.face = Math.atan2(ball.y - p.y, ball.x - p.x);
  }

  if (ball.carrier !== p) {
    match.charge = 0;
    match.charging = false;
    return;
  }
  // With the ball: J passes; holding Space charges a shot, releasing fires.
  if (input.passPressed) {
    input.passPressed = false;
    match.passTo(p, bestPassTarget(match, p));
    return;
  }
  if (input.shootHeld) {
    match.charging = true;
    match.charge = Math.min(1, match.charge + dt / CHARGE_TIME);
  } else if (match.charging) {
    const goal = attackGoal(p);
    let angle = p.face;
    if (moving) angle = Math.atan2(input.moveY, input.moveX);
    else angle = Math.atan2(goal.y - p.y, goal.x - p.x);
    kickBall(ball, angle, 470 + match.charge * 690, p);
    p.kickTimer = PLAYER.kickCooldown;
    match.audio.kick(match.charge);
    match.charge = 0;
    match.charging = false;
  }
}

// The team-mate a pass should find: furthest up the pitch with a clear lane.
function bestPassTarget(match, p) {
  const mates = match.home.filter((q) => q !== p && q.role !== 'keeper');
  let best = null;
  let bestScore = -Infinity;
  for (const q of mates) {
    const gain = (q.x - p.x) * p.team.attacks;
    let nearestFoe = Infinity;
    for (const f of match.away) nearestFoe = Math.min(nearestFoe, distanceTo(q, f.x, f.y));
    const score = gain * 1.4 + Math.min(160, nearestFoe) - distanceTo(p, q.x, q.y) * 0.35;
    if (score > bestScore) {
      bestScore = score;
      best = q;
    }
  }
  return best;
}

// Pickups, dribble touches and tackles: who owns the ball this frame.
function updatePossession(match, dt) {
  const ball = match.ball;
  if (ball.carrier) {
    const carrier = ball.carrier;
    // A tackle lands when an opponent gets bootside of the carrier.
    if (carrier.kickTimer <= 0) {
      for (const foe of match.all) {
        if (foe.team === carrier.team || foe.stun > 0) continue;
        if (distanceTo(foe, carrier.x, carrier.y) < PLAYER.radius * 1.55) {
          if (match.rng.chance(dt * 1.5)) {
            ball.carrier = foe;
            carrier.stun = 0.4;
            foe.kickTimer = 0.15;
            match.audio.bounce();
          }
          break;
        }
      }
    }
    return;
  }
  if (ballSpeed(ball) > 430) return; // too hot to control
  let best = null;
  let bestD = Infinity;
  for (const p of match.all) {
    if (p.stun > 0) continue;
    const d = distanceTo(p, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && bestD < PLAYER.radius + BALL.radius + 7) {
    ball.carrier = best;
    ball.vx = best.vx;
    ball.vy = best.vy;
    if (match.passTarget === best) match.passTarget = null;
  }
}

// While carried, the ball sits a boot's length ahead of its owner.
function carryBallAlong(ball, carrier) {
  const reach = PLAYER.radius + BALL.radius - 3;
  ball.x = carrier.x + Math.cos(carrier.face) * reach;
  ball.y = carrier.y + Math.sin(carrier.face) * reach;
  ball.vx = carrier.vx;
  ball.vy = carrier.vy;
}

// A fast loose ball reaching the keeper is parried away, not gathered.
function keeperSave(match) {
  const ball = match.ball;
  if (ball.carrier || ballSpeed(ball) < 360) return;
  for (const p of match.all) {
    if (p.role !== 'keeper') continue;
    if (distanceTo(p, ball.x, ball.y) < PLAYER.radius + BALL.radius + 8) {
      const dirX = ball.x < CENTRE.x ? 1 : -1; // parry it back upfield
      const out = Math.atan2((ball.y - CENTRE.y) * 0.8 + match.rng.range(-30, 30), dirX * 300);
      const power = ballSpeed(ball) * 0.55 + 190;
      kickBall(ball, out, power, p);
      match.audio.save();
      return;
    }
  }
}

function onGoal(match, event) {
  const scorer = event === 'goal-home' ? 'home' : 'away';
  match.score[scorer] += 1;
  match.momentum = clampMomentum(match.momentum + (scorer === 'home' ? MOMENTUM.goalSwing : -MOMENTUM.goalSwing));
  match.lastScorer = scorer;
  match.state = 'goal';
  match.stateTimer = GOAL_BANNER;
  match.audio.goal();
  match.audio.whistle();
}

// Keep team-mates from standing inside each other.
function separatePlayers(match) {
  const all = match.all;
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius * 1.7;
      if (d > 0.01 && d < min) {
        const push = ((min - d) / 2) * 0.7;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

function clampMomentum(v) {
  return v < -1 ? -1 : v > 1 ? 1 : v;
}
