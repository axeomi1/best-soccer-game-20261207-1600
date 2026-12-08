// Tidepool Strikers — entry point: wires the canvas, the input, the sound
// and the two screens (the match and the penalty shootout) together and
// runs the frame loop. The shootout opens from the title screen or a drawn
// match with P, and ESC returns. With a `?shot=` in the address it stages
// one screenshot frame instead of playing.

import { VIEW } from './sim/config.js';
import { makeRandom, seedFromText } from './sim/random.js';
import { makeInput } from './input.js';
import { makeAudio } from './fx/audio.js';
import { makeMatch } from './modes/match.js';
import { makeShootout } from './modes/shootout.js';
import { makeCrowd } from './ui/pitch.js';
import { draw } from './ui/draw.js';
import { drawShootout } from './ui/shootout-view.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const rng = makeRandom(seedFromText(params.get('seed'), 20261207));
const audio = makeAudio();
const input = makeInput();
const match = makeMatch(rng, audio);
let shootout = makeShootout(rng, audio);
let screen = 'match';
const crowd = makeCrowd(makeRandom(987654321));

// A handle for play-testing and review: the live screens, nothing more.
window.__strikers = { match, getShootout: () => shootout, getScreen: () => screen };

const status = document.getElementById('status');
let lastStatus = '';
function announce() {
  const text =
    screen === 'shootout'
      ? `penalty shootout, kick ${shootout.kicks.length + 1}`
      : `${match.state}: Strikers ${match.score.home}, Tidepool ${match.score.away}, half ${match.half}, ${Math.ceil(match.clock)} seconds left`;
  if (text !== lastStatus) {
    lastStatus = text;
    if (status) status.textContent = text;
  }
}

function routeKeys() {
  if (input.pPressed) {
    input.pPressed = false;
    if (screen === 'match' && (match.state === 'title' || match.state === 'fulltime')) {
      shootout = makeShootout(rng, audio);
      screen = 'shootout';
      audio.unlock();
    }
  }
  if (input.escPressed) {
    input.escPressed = false;
    if (screen === 'shootout') {
      screen = 'match';
      match.state = 'title';
    }
  }
}

if (params.has('shot')) {
  screen = stageShot(match, shootout, params.get('shot'));
  if (screen === 'shootout') drawShootout(ctx, shootout, 900);
  else draw(ctx, match, crowd, 900);
  announce();
} else {
  let last = performance.now();
  const frame = (now) => {
    let dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    routeKeys();
    // Two half-steps keep the ball and bodies stable at full sprint.
    while (dt > 0) {
      const step = Math.min(dt, 1 / 120);
      if (screen === 'shootout') shootout.update(step, input);
      else match.update(step, input);
      dt -= step;
    }
    input.anyPressed = false;
    if (screen === 'shootout') drawShootout(ctx, shootout, now);
    else draw(ctx, match, crowd, now);
    announce();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
