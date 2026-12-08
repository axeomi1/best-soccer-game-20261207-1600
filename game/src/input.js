// Keyboard and mouse input. The match reads a plain state object each
// frame: a movement vector, whether sprint is held, the shoot charge, and
// one-shot flags for pass and player-switch that the match consumes.

export function makeInput() {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    shootHeld: false,
    charge: 0, // 0..1, filled by the match while shoot is held near the ball
    passPressed: false,
    switchPressed: false,
    shootPressed: false,
    pPressed: false,
    escPressed: false,
    anyPressed: false,
  };

  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) {
      if (k === 'j' || k === 'x') input.passPressed = true;
      if (k === 'l' || k === 'k' || k === 'tab') input.switchPressed = true;
      if (k === ' ') input.shootPressed = true;
      if (k === 'p') input.pPressed = true;
      if (k === 'escape') input.escPressed = true;
      input.anyPressed = true;
    }
    keys.add(k);
    readAxes();
  };
  const up = (e) => {
    keys.delete(e.key.toLowerCase());
    readAxes();
  };
  const readAxes = () => {
    input.moveX = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    input.moveY = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    input.sprint = keys.has('shift');
    input.shootHeld = keys.has(' ') || keys.has('enter');
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => {
    keys.clear();
    readAxes();
  });
  return input;
}
