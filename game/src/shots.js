// Staged frames for the screenshots: each `?shot=` name sets a screen into
// a hand-placed moment — the title, a charged shot in open play, a goal
// celebration, and the shootout's deciding kick — so the maker's
// screenshots show the real game at its most expressive, rendered by the
// game's own code.

import { CENTRE, PITCH } from './sim/config.js';
import { pitchPoint } from './sim/teams.js';
import { stageShootout } from './modes/shootout.js';

function place(match, team, index, fx, fy, faceDeg) {
  const squad = team === 'home' ? match.home : match.away;
  const p = squad[index];
  const spot = pitchPoint(fx, fy);
  p.x = spot.x;
  p.y = spot.y;
  p.vx = 0;
  p.vy = 0;
  p.face = (faceDeg * Math.PI) / 180;
  return p;
}

function ballAt(match, fx, fy, carrier = null) {
  const spot = pitchPoint(fx, fy);
  match.ball.x = spot.x;
  match.ball.y = spot.y;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.carrier = carrier;
}

// Returns 'match' or 'shootout': which screen the shot belongs to.
export function stageShot(match, shootout, name) {
  if (name === 'play') {
    match.state = 'play';
    match.score.home = 1;
    match.score.away = 0;
    match.half = 2;
    match.clock = 34;
    match.momentum = 0.55; // the Strikers are riding it: the bar shows amber
    // The number 9 is mid-charge at the edge of the box, power bar high;
    // his winger overlaps, Tidepool's keeper is set, the chasers close in.
    const carrier = place(match, 'home', 6, 0.78, 0.44, -8);
    carrier.stamina = 0.62;
    place(match, 'home', 0, 0.04, 0.5, 0);
    place(match, 'home', 1, 0.3, 0.24, 20);
    place(match, 'home', 2, 0.32, 0.72, -15);
    place(match, 'home', 3, 0.52, 0.6, 10);
    place(match, 'home', 4, 0.86, 0.13, 35);
    place(match, 'home', 5, 0.7, 0.85, -25);
    match.active.controlled = false;
    match.active = carrier;
    carrier.controlled = true;
    match.charging = true;
    match.charge = 0.72;
    ballAt(match, 0.8, 0.435, carrier);
    place(match, 'away', 0, 0.955, 0.47, 180);
    place(match, 'away', 1, 0.84, 0.3, 195);
    place(match, 'away', 2, 0.86, 0.66, 165);
    place(match, 'away', 3, 0.66, 0.55, 185);
    place(match, 'away', 4, 0.5, 0.18, 200);
    place(match, 'away', 5, 0.48, 0.84, 160);
    place(match, 'away', 6, 0.6, 0.38, 175);
    return 'match';
  }
  if (name === 'goal') {
    match.state = 'goal';
    match.lastScorer = 'home';
    match.score.home = 2;
    match.score.away = 1;
    match.half = 2;
    match.clock = 41;
    match.stateTimer = 1.5; // confetti already falling
    match.momentum = 0.8;
    // The scorer wheels away in front of the right-hand goal; the ball
    // sits in the net and the beaten keeper is on the line.
    place(match, 'home', 6, 0.9, 0.42, -60);
    place(match, 'home', 4, 0.82, 0.2, -30);
    place(match, 'home', 5, 0.84, 0.68, -120);
    place(match, 'home', 3, 0.68, 0.5, 0);
    place(match, 'home', 1, 0.3, 0.3, 0);
    place(match, 'home', 2, 0.3, 0.7, 0);
    place(match, 'home', 0, 0.04, 0.5, 0);
    place(match, 'away', 0, 0.975, 0.56, 180);
    place(match, 'away', 1, 0.86, 0.34, 180);
    place(match, 'away', 2, 0.88, 0.66, 180);
    place(match, 'away', 3, 0.6, 0.5, 180);
    place(match, 'away', 4, 0.45, 0.18, 180);
    place(match, 'away', 5, 0.45, 0.82, 180);
    place(match, 'away', 6, 0.55, 0.44, 180);
    match.ball.x = PITCH.right + PITCH.goalDepth - 12;
    match.ball.y = CENTRE.y - 14;
    match.ball.carrier = null;
    return 'match';
  }
  if (name === 'shootout') {
    stageShootout(shootout);
    return 'shootout';
  }
  return 'match'; // 'title' and anything else: the match already sits at title
}
