// Lumen Harvest — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const LIVES = 3;

export const PLAYER = {
  radius: 15,
  accel: 3400,
  maxSpeed: 430,
  drag: 3.2,
  dashSpeed: 980,
  dashTime: 0.32,
  dashCooldown: 2.4,
  invulnAfterHit: 2.0,
  invulnAfterDash: 0.25,
};

export const MOTE = {
  /** Motes to gather in wave w: base + perWave * w, capped. */
  base: 6,
  perWave: 2,
  max: 20,
  radius: 13,
  collectRadius: 30,
  points: 10,
  drift: 26,
};

export const WISP = {
  /** Wisps on the field in wave w: base + perWave * w, capped. */
  base: 2,
  perWave: 1,
  max: 12,
  radius: 20,
  speed: 62,
  speedPerWave: 9,
  maxSpeed: 170,
  /** From this wave on, some wisps slowly hunt the firefly. */
  hunterFromWave: 3,
  hunterSpeed: 88,
  hunterSpeedPerWave: 7,
  wander: 1.4,
};

export const COMBO = {
  /** Seconds between gathers before the combo chain breaks. */
  window: 3.0,
  /** One multiplier step per this many chained gathers, capped. */
  perStep: 4,
  maxMultiplier: 5,
};

/** Seconds of play the title attract scene runs before a screenshot. */
export const WAVE = { clearBonus: 50, max: 99 };

/** Particles and floating score popups pooled per world. */
export const POOL = { particles: 256, floaters: 32 };

export const PALETTE = {
  skyTop: '#0a0e2a',
  skyMid: '#131a3e',
  skyBottom: '#1d2a52',
  ground: '#0c1424',
  star: '#cfe0ff',
  mote: '#ffd94d',
  moteCore: '#fff3b0',
  moteCyan: '#7fe7d4',
  wisp: '#241a3e',
  wispEdge: '#6b4fd8',
  wispEye: '#ff5d8f',
  player: '#ffb52e',
  playerCore: '#fff0c0',
  wing: '#ffe9a8',
  text: '#f4f1e6',
  muted: '#9aa7c7',
  panel: 'rgba(8, 12, 30, 0.72)',
  gold: '#ffd94d',
  danger: '#ff5d7a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-harvest.best';
