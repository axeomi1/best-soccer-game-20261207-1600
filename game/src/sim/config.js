// Tidepool Strikers — match constants: the pitch, the clock and the colours
// every other module reads. One place to tune the whole game.

export const VIEW = { width: 1280, height: 800 };

// The chalk lines. The pitch sits inside a surround of crowd boards.
export const PITCH = {
  left: 74,
  right: 1206,
  top: 92,
  bottom: 736,
  goalDepth: 30, // how far each goal box juts out beyond the line
  goalHalf: 52, // half the goal mouth, top to centre
  postRadius: 5,
};

export const CENTRE = {
  x: (PITCH.left + PITCH.right) / 2,
  y: (PITCH.top + PITCH.bottom) / 2,
};

export const HALF_SECONDS = 75; // two halves of 75 seconds, then full time
export const HALVES = 2;
export const KICKOFF_FREEZE = 1.1; // seconds the whistle holds play after a goal or at the start
export const GOAL_BANNER = 2.4; // seconds the GOAL banner stays up
export const HALFTIME_PAUSE = 2.8; // seconds the half-time board stays up

// Stamina: sprinting drains it, jogging refills it, and a tired player's
// top speed fades. Momentum: possession and goals swing it, and the side
// riding it runs a touch quicker.
export const STAMINA = { drain: 0.24, regen: 0.11, floor: 0.68 };
export const MOMENTUM = { possessRate: 0.035, decay: 0.012, goalSwing: 0.4, speedEdge: 0.07 };

export const BALL = {
  radius: 9,
  friction: 1.12, // rolling resistance, per second (exponential)
  bounce: 0.62, // restitution off walls and posts
  maxSpeed: 1180,
};

export const PLAYER = {
  radius: 14,
  walk: 262,
  sprint: 356,
  aiWalk: 246,
  aiSprint: 322,
  accel: 2100,
  dribbleReach: 30, // ball within this of the boots can be carried or kicked
  kickCooldown: 0.28,
};

export const CHARGE_TIME = 0.75; // hold shoot this long for a full-power strike

export const TEAMS = {
  home: {
    id: 'home',
    name: 'STRIKERS',
    short: 'STR',
    shirt: '#ffb52e',
    shirtDark: '#d98f06',
    shorts: '#20304d',
    skin: '#f0c297',
    attacks: 1, // towards the right-hand goal
  },
  away: {
    id: 'away',
    name: 'TIDEPOOL',
    short: 'TID',
    shirt: '#2ec4b6',
    shirtDark: '#159a8c',
    shorts: '#f4f1de',
    skin: '#8d5a3b',
    attacks: -1, // towards the left-hand goal
  },
};

export const CROWD_COLOURS = ['#e63946', '#f1fa8c', '#a8dadc', '#ffb52e', '#f4f1de', '#2ec4b6', '#e5989b'];
