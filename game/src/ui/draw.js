// The frame painter: puts the ground down, then the goals, the players,
// the ball, and finally the boards and banners the match state calls for.
// Pure drawing — this module never changes the game.

import { drawSurround, drawPitch, drawGoals } from './pitch.js';
import { drawPlayer, drawBall } from './actors.js';
import { drawHud, drawCharge, drawTitle, drawGoalBanner, drawKickoff, drawHalftime, drawFulltime } from './hud.js';

export function draw(ctx, match, crowd, now) {
  drawSurround(ctx, crowd, now);
  drawPitch(ctx);
  drawGoals(ctx);
  for (const p of match.all) drawPlayer(ctx, p, p === match.active && match.state === 'play');
  drawBall(ctx, match.ball);
  drawHud(ctx, match);
  if (match.state === 'title') drawTitle(ctx, now);
  if (match.state === 'goal') drawGoalBanner(ctx, match);
  if (match.state === 'kickoff') drawKickoff(ctx, match);
  if (match.state === 'halftime') drawHalftime(ctx, match);
  if (match.state === 'fulltime') drawFulltime(ctx, match);
  if (match.state === 'play' && match.charging) drawCharge(ctx, match);
}
