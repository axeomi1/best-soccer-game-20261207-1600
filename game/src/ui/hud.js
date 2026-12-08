// The boards and banners: the scoreboard pill with its clock and half,
// the momentum tug-of-war bar, the shot-charge gauge, and the full-screen
// moments — title (with the game's spec sheet), kickoff, half time, the
// GOAL celebration with its confetti, and full time.

import { CENTRE, GOAL_BANNER, HALF_SECONDS, PLAYER, TEAMS, VIEW } from '../sim/config.js';

export function drawHud(ctx, match) {
  // Scoreboard pill, top centre.
  const w = 440;
  const x = CENTRE.x - w / 2;
  const y = 12;
  ctx.fillStyle = 'rgba(10,16,28,0.88)';
  roundRect(ctx, x, y, w, 46, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, 46, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText(TEAMS.home.short, x + 54, y + 30);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText(TEAMS.away.short, x + w - 54, y + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(`${match.score.home} — ${match.score.away}`, CENTRE.x - 46, y + 31);
  // Half marker and clock.
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(match.half === 1 ? '1ST' : '2ND', CENTRE.x + 34, y + 30);
  const secs = Math.ceil(match.clock);
  const label = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  ctx.fillStyle = match.clock <= 15 && match.state === 'play' ? '#ff6b6b' : '#ffd43b';
  ctx.font = '800 20px ui-monospace, monospace';
  ctx.fillText(label, CENTRE.x + 104, y + 31);

  // Momentum tug-of-war under the pill.
  const mw = 240;
  const mx = CENTRE.x - mw / 2;
  const my = 102; // just inside the pitch's top chalk, clear of the boards
  ctx.fillStyle = 'rgba(10,16,28,0.65)';
  roundRect(ctx, mx, my, mw, 10, 5);
  ctx.fill();
  const mid = mx + mw / 2;
  const off = (match.momentum * mw) / 2;
  ctx.fillStyle = match.momentum >= 0 ? TEAMS.home.shirt : TEAMS.away.shirt;
  roundRect(ctx, Math.min(mid, mid + off), my, Math.abs(off), 10, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 9.5px system-ui, sans-serif';
  ctx.fillText('MOMENTUM', CENTRE.x, my + 23);

  if (match.state === 'play') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '12.5px system-ui, sans-serif';
    ctx.fillText('WASD / arrows move · SHIFT sprint · hold SPACE to shoot · J pass · L switch', CENTRE.x, VIEW.height - 8);
  }
}

export function drawCharge(ctx, match) {
  const p = match.active;
  const w = 46;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, p.x - w / 2, p.y - PLAYER.radius - 30, w, 7, 3);
  ctx.fill();
  ctx.fillStyle = match.charge > 0.85 ? '#ff6b6b' : '#ffd43b';
  roundRect(ctx, p.x - w / 2, p.y - PLAYER.radius - 30, w * match.charge, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POWER', p.x, p.y - PLAYER.radius - 36);
}

function banner(ctx, title, sub, accent) {
  ctx.fillStyle = 'rgba(8,12,22,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText(title, CENTRE.x, CENTRE.y - 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(sub, CENTRE.x, CENTRE.y + 22);
}

export function drawTitle(ctx, now) {
  ctx.fillStyle = 'rgba(8,12,22,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd43b';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('TIDEPOOL STRIKERS', CENTRE.x, 226);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 21px system-ui, sans-serif';
  // The spec sheet, every number true: 14 players, 2 halves of 75
  // seconds, a 5-kick shootout, and the stamina and momentum systems.
  ctx.fillText('14 players · 2 halves of 75 seconds · 5-kick penalty shootout · stamina + momentum systems', CENTRE.x, 272);
  ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('STRIKERS (amber) vs TIDEPOOL (teal) · you attack right · level scores go to penalties', CENTRE.x, 330);
  ctx.fillText('Move WASD or arrows · Sprint SHIFT (watch the stamina gauge) · Hold SPACE to charge a shot', CENTRE.x, 364);
  ctx.fillText('J passes · L switches player · ride the momentum bar to run faster', CENTRE.x, 394);
  const pulse = 0.65 + 0.35 * Math.sin(now / 320);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText('PRESS ANY KEY TO KICK OFF  ·  P FOR PENALTIES', CENTRE.x, 470);
  ctx.globalAlpha = 1;
}

export function drawGoalBanner(ctx, match) {
  const scorer = match.lastScorer === 'home' ? TEAMS.home : TEAMS.away;
  drawConfetti(ctx, match);
  banner(ctx, 'GOAL!', `${scorer.name} score —  ${match.score.home} — ${match.score.away}`, scorer.shirt);
}

// Confetti in the scoring side's colours, dealt by a fixed hash so a
// staged frame always shows the same celebration.
function drawConfetti(ctx, match) {
  const elapsed = GOAL_BANNER - match.stateTimer;
  const colours = ['#ffb52e', '#2ec4b6', '#ffffff', '#ffd43b', '#e63946'];
  for (let i = 0; i < 110; i++) {
    const seed = i * 2654435761 % 1000;
    const x = ((seed * 37 + i * 61) % 1280) + Math.sin(elapsed * 2 + i) * 14;
    const fall = 130 + (seed % 90);
    const y = ((i * 83 + elapsed * fall) % 880) - 50;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(elapsed * (1 + (seed % 5) * 0.4) + i);
    ctx.fillStyle = colours[i % colours.length];
    ctx.fillRect(-4, -2.5, 8, 5);
    ctx.restore();
  }
}

export function drawKickoff(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText('KICK OFF', CENTRE.x, 140);
}

export function drawHalftime(ctx, match) {
  banner(ctx, 'HALF TIME', `${TEAMS.home.name} ${match.score.home} — ${match.score.away} ${TEAMS.away.name} · second half: Tidepool kick off`, '#8fa8d8');
}

export function drawFulltime(ctx, match) {
  const { home, away } = match.score;
  const drawn = home === away;
  const result = home > away ? 'STRIKERS WIN THE HARBOUR CUP!' : home < away ? 'TIDEPOOL TAKE THE CUP — REMATCH?' : 'HONOURS EVEN — IT GOES TO PENALTIES';
  banner(ctx, 'FULL TIME', `${TEAMS.home.name} ${home} — ${away} ${TEAMS.away.name} · ${result}`, '#ffd43b');
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(drawn ? 'Press P for the penalty shootout · any other key for the title screen' : 'Press any key for the title screen', CENTRE.x, CENTRE.y + 66);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
