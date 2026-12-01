// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by an autopilot that flies toward the nearest mote and shies away from
// nearby wisps, so the frame is what a short game really looks like and the
// same seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const WAVE_SECONDS = 95;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer toward the nearest mote, pushed away from close wisps. */
function autopilot(state) {
  const p = state.player;
  let mote = null;
  let best = Infinity;
  for (const mo of state.motes) {
    const d = (mo.x - p.x) ** 2 + (mo.y - p.y) ** 2;
    if (d < best) { best = d; mote = mo; }
  }
  let tx = mote ? mote.x : FIELD.width / 2;
  let ty = mote ? mote.y : FIELD.height / 2;
  let dash = false;
  for (const w of state.wisps) {
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 150 * 150) {
      const d = Math.sqrt(d2) || 1;
      const push = (150 - d) * 1.6;
      tx += (dx / d) * push;
      ty += (dy / d) * push;
      if (d < 70 && p.dashCd <= 0) dash = true;
    }
  }
  return { tx, ty, kx: 0, ky: 0, dash };
}

/** Let a wave's flash fade before the frame is painted. */
function settle(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world.state), false);
    if (events & EVENT_OVER) break;
  }
}
function playForward(world, seconds, stop) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world.state), false);
    if (events & EVENT_OVER) return true;
    if (stop && stop(world.state)) return false;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { tx: 0, ty: 0, kx: 0, ky: 0, dash: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, (s) => s.wave >= 2);
    settle(world, 1);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'wave') {
    playForward(world, WAVE_SECONDS, (s) => s.wave >= 3);
    settle(world, 1);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: the autopilot flies on, but the wisps only get faster; it is caught
  // out eventually, as a hurried player is.
  playForward(world, END_LIMIT_SECONDS, null);
  return { screen: world.state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
