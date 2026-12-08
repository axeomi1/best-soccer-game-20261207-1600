// The two squads: formations, shirt numbers and the jobs each player does
// when his team has the ball, loses it, or restarts. Positions are fractions
// of the pitch (x across, y down) for a team attacking right; the away side
// is mirrored when the match is built.

import { PITCH } from './config.js';

// role: keeper | back | mid | wing | striker
// home: where the player stands when the ball is at the centre spot.
const FORMATION = [
  { role: 'keeper', number: 1, home: { x: 0.035, y: 0.5 } },
  { role: 'back', number: 4, home: { x: 0.24, y: 0.24 } },
  { role: 'back', number: 5, home: { x: 0.24, y: 0.76 } },
  { role: 'mid', number: 8, home: { x: 0.44, y: 0.5 } },
  { role: 'wing', number: 7, home: { x: 0.55, y: 0.14 } },
  { role: 'wing', number: 11, home: { x: 0.55, y: 0.86 } },
  { role: 'striker', number: 9, home: { x: 0.68, y: 0.5 } },
];

export function pitchPoint(fx, fy) {
  return {
    x: PITCH.left + fx * (PITCH.right - PITCH.left),
    y: PITCH.top + fy * (PITCH.bottom - PITCH.top),
  };
}

// Build one squad. `mirror` flips the formation for the team attacking left.
export function buildSquad(team, mirror) {
  return FORMATION.map((slot, i) => {
    const fx = mirror ? 1 - slot.home.x : slot.home.x;
    const spot = pitchPoint(fx, slot.home.y);
    return {
      team,
      index: i,
      role: slot.role,
      number: slot.number,
      home: { x: fx, y: slot.home.y },
      x: spot.x,
      y: spot.y,
      vx: 0,
      vy: 0,
      face: mirror ? Math.PI : 0, // radians; 0 faces right
      speedBias: 0.92 + ((i * 37) % 10) / 62, // fixed per-player pace, no dice at run time
      stamina: 1, // 0..1, drained by sprinting (see sim/player.js)
      kickTimer: 0,
      stun: 0,
    };
  });
}

// Where a player should drift to, given where the ball is: the whole
// formation slides towards the ball's half and squeezes up or back. The
// lean is worked out in the team's own attacking frame, then flipped back
// onto the pitch for the side attacking left.
export function shapeTarget(player, ball) {
  const rawBallFx = (ball.x - PITCH.left) / (PITCH.right - PITCH.left);
  const ballFx = player.team.attacks === 1 ? rawBallFx : 1 - rawBallFx;
  const ballFy = (ball.y - PITCH.top) / (PITCH.bottom - PITCH.top);
  const lean = player.role === 'keeper' ? 0.05 : 0.16;
  const leanY = player.role === 'keeper' ? 0.08 : 0.3;
  const homeAttack = player.team.attacks === 1 ? player.home.x : 1 - player.home.x;
  const fxAttack = homeAttack + (ballFx - 0.5) * 2 * lean;
  const fx = player.team.attacks === 1 ? fxAttack : 1 - fxAttack;
  const fy = player.home.y + (ballFy - 0.5) * 2 * leanY;
  return pitchPoint(clamp01(fx), clamp01(fy));
}

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
