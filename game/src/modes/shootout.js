// Penalty shootout: the tie-breaker mode, playable from the title screen
// (P) or offered when a match ends level. Five kicks each, then sudden
// death. When the Strikers kick, the human aims the shot; when Tidepool
// kick, the human is the keeper and dives. The CPU takes the other role
// both times, guessing zones with the seeded dice.

import { TEAMS } from '../sim/config.js';

export const GOAL_RECT = { x: 348, y: 206, w: 584, h: 238 }; // inside the posts
export const SPOT = { x: 640, y: 652 };
const KEEPER_HOME = { x: 640, y: 428 };
const ROUNDS = 5;

export function makeShootout(rng, audio) {
  const so = {
    rng,
    audio,
    kicks: [], // {team, result} in the order taken
    phase: 'aim', // aim | flight | verdict | done
    phaseTimer: 0,
    target: { x: 760, y: 280 }, // the human's reticle (kicking) or glove (keeping)
    keeper: { x: KEEPER_HOME.x, y: KEEPER_HOME.y },
    keeperFrom: { ...KEEPER_HOME },
    keeperTo: { ...KEEPER_HOME },
    ball: { x: SPOT.x, y: SPOT.y, scale: 1 },
    ballFrom: { ...SPOT },
    ballTo: { ...SPOT },
    shotTarget: null,
    verdict: '',
    winner: null,
    tellTimer: 0.9,
    update(dt, input) {
      updateShootout(this, dt, input);
    },
  };
  return so;
}

export function kickingTeam(so) {
  return so.kicks.length % 2 === 0 ? 'home' : 'away';
}

export function tally(so) {
  const t = { home: 0, away: 0, homeTaken: 0, awayTaken: 0 };
  for (const k of so.kicks) {
    t[k.team + 'Taken'] += 1;
    if (k.result === 'goal') t[k.team] += 1;
  }
  return t;
}

// Has the shootout been decided already (a side cannot catch up, or
// sudden death has split a pair)?
function decided(so) {
  const t = tally(so);
  if (t.homeTaken > ROUNDS || t.awayTaken > ROUNDS) {
    // Sudden death: a pair must complete before anyone can win it.
    if (t.homeTaken === t.awayTaken && t.home !== t.away) return t.home > t.away ? 'home' : 'away';
    return null;
  }
  if (t.homeTaken < ROUNDS || t.awayTaken < ROUNDS) {
    const homeLeft = ROUNDS - t.homeTaken;
    const awayLeft = ROUNDS - t.awayTaken;
    if (t.home > t.away + awayLeft) return 'home';
    if (t.away > t.home + homeLeft) return 'away';
    return null;
  }
  if (t.homeTaken === t.awayTaken && t.home !== t.away) return t.home > t.away ? 'home' : 'away';
  return null;
}

function updateShootout(so, dt, input) {
  if (so.phase === 'done') return;
  if (so.phase === 'flight' || so.phase === 'verdict') {
    so.phaseTimer -= dt;
    if (so.phase === 'flight') animateFlight(so);
    if (so.phaseTimer <= 0) {
      if (so.phase === 'flight') settleKick(so);
      else nextKick(so);
    }
    return;
  }
  // phase 'aim': the human steers the reticle or the glove.
  const speed = 430;
  so.target.x += input.moveX * speed * dt;
  so.target.y += input.moveY * speed * dt;
  so.target.x = Math.max(GOAL_RECT.x - 90, Math.min(GOAL_RECT.x + GOAL_RECT.w + 90, so.target.x));
  so.target.y = Math.max(GOAL_RECT.y - 60, Math.min(GOAL_RECT.y + GOAL_RECT.h + 30, so.target.y));

  if (kickingTeam(so) === 'away') {
    // The human keeps: the glove follows the target; Tidepool shoot on
    // their own tell, so read the striker, not the clock.
    so.keeper.x = so.target.x;
    so.keeper.y = Math.max(GOAL_RECT.y + 60, so.target.y);
    so.tellTimer -= dt;
    if (so.tellTimer <= 0) cpuShoots(so);
  } else if (input.shootPressed) {
    input.shootPressed = false;
    humanShoots(so);
  }
}

function humanShoots(so) {
  so.shotTarget = { ...so.target };
  // The CPU keeper picks a zone to defend, with honest error.
  const zones = [
    { x: GOAL_RECT.x + 70, y: GOAL_RECT.y + 55 },
    { x: GOAL_RECT.x + GOAL_RECT.w - 70, y: GOAL_RECT.y + 55 },
    { x: GOAL_RECT.x + 70, y: GOAL_RECT.y + GOAL_RECT.h - 45 },
    { x: GOAL_RECT.x + GOAL_RECT.w - 70, y: GOAL_RECT.y + GOAL_RECT.h - 45 },
    { x: 640, y: GOAL_RECT.y + GOAL_RECT.h - 60 },
  ];
  const pick = so.rng.chance(0.45)
    ? zones.reduce((a, b) => (Math.hypot(b.x - so.shotTarget.x, b.y - so.shotTarget.y) < Math.hypot(a.x - so.shotTarget.x, a.y - so.shotTarget.y) ? b : a))
    : so.rng.pick(zones);
  so.keeperTo = { x: pick.x + so.rng.range(-36, 36), y: pick.y + so.rng.range(-24, 24) };
  beginFlight(so);
}

function cpuShoots(so) {
  // Tidepool aim at a corner, sometimes dragging it wide under pressure.
  const corner = so.rng.pick([
    { x: GOAL_RECT.x + 52, y: GOAL_RECT.y + 48 },
    { x: GOAL_RECT.x + GOAL_RECT.w - 52, y: GOAL_RECT.y + 48 },
    { x: GOAL_RECT.x + 58, y: GOAL_RECT.y + GOAL_RECT.h - 34 },
    { x: GOAL_RECT.x + GOAL_RECT.w - 58, y: GOAL_RECT.y + GOAL_RECT.h - 34 },
  ]);
  so.shotTarget = { x: corner.x + so.rng.range(-26, 26), y: corner.y + so.rng.range(-18, 18) };
  if (so.rng.chance(0.12)) so.shotTarget.x += Math.sign(so.shotTarget.x - 640) * 95; // dragged wide
  so.keeperTo = { x: so.keeper.x, y: so.keeper.y }; // the human's glove is already set
  beginFlight(so);
}

function beginFlight(so) {
  so.phase = 'flight';
  so.phaseTimer = 0.38;
  so.ballFrom = { ...SPOT };
  so.ballTo = { ...so.shotTarget };
  so.keeperFrom = { ...so.keeper };
  so.audio.kick(0.8);
}

function animateFlight(so) {
  const t = 1 - Math.max(0, so.phaseTimer / 0.38);
  const ease = t * t * (3 - 2 * t);
  so.ball.x = so.ballFrom.x + (so.ballTo.x - so.ballFrom.x) * ease;
  so.ball.y = so.ballFrom.y + (so.ballTo.y - so.ballFrom.y) * ease - Math.sin(t * Math.PI) * 26;
  so.ball.scale = 1 - 0.45 * ease;
  so.keeper.x = so.keeperFrom.x + (so.keeperTo.x - so.keeperFrom.x) * ease;
  so.keeper.y = so.keeperFrom.y + (so.keeperTo.y - so.keeperFrom.y) * ease;
}

function settleKick(so) {
  const target = so.shotTarget;
  const inGoal =
    target.x > GOAL_RECT.x && target.x < GOAL_RECT.x + GOAL_RECT.w && target.y > GOAL_RECT.y && target.y < GOAL_RECT.y + GOAL_RECT.h;
  let result;
  if (!inGoal) result = 'miss';
  else if (Math.hypot(so.keeper.x - target.x, so.keeper.y - target.y) < 62) result = 'saved';
  else result = 'goal';
  so.kicks.push({ team: kickingTeam(so), result });
  so.verdict = result === 'goal' ? 'GOAL!' : result === 'saved' ? 'SAVED!' : 'WIDE!';
  if (result === 'goal') so.audio.goal();
  else so.audio.save();
  so.phase = 'verdict';
  so.phaseTimer = 1.3;
}

function nextKick(so) {
  const winner = decided(so);
  if (winner) {
    so.winner = winner;
    so.phase = 'done';
    so.audio.fulltime();
    return;
  }
  so.phase = 'aim';
  so.tellTimer = 0.9;
  so.ball = { x: SPOT.x, y: SPOT.y, scale: 1 };
  so.keeper = { ...KEEPER_HOME };
  so.keeperFrom = { ...KEEPER_HOME };
  so.keeperTo = { ...KEEPER_HOME };
  so.target = kickingTeam(so) === 'home' ? { x: 760, y: 280 } : { ...KEEPER_HOME };
  so.verdict = '';
}

// Stage a shootout mid-drama for the screenshot: the Strikers lead 3–2
// with their fifth kick to come, reticle buried in the top corner.
export function stageShootout(so) {
  so.kicks = [
    { team: 'home', result: 'goal' },
    { team: 'away', result: 'goal' },
    { team: 'home', result: 'goal' },
    { team: 'away', result: 'saved' },
    { team: 'home', result: 'saved' },
    { team: 'away', result: 'goal' },
    { team: 'home', result: 'goal' },
    { team: 'away', result: 'miss' },
  ];
  so.phase = 'aim';
  so.target = { x: GOAL_RECT.x + GOAL_RECT.w - 66, y: GOAL_RECT.y + 52 };
  so.keeper = { x: 700, y: 420 };
  so.ball = { x: SPOT.x, y: SPOT.y, scale: 1 };
}

export { TEAMS };
