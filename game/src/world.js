// The night garden's rules: a firefly gathers light motes, dodges shadow
// wisps, chains gathers into a combo, and clears a wave by gathering every
// mote. Waves grow harder: more motes to gather, more and faster wisps, and
// from wave 3 some wisps hunt the firefly. Three lantern lights (lives);
// a touch from a wisp costs one. Dash (Space / click) bursts forward and
// is briefly untouchable, on a cooldown.
//
// The world is pure simulation: step(dt, input, attract) advances it one
// fixed step and returns an event bitmask. Nothing here touches the DOM.

import { COMBO, FIELD, LIVES, MOTE, PLAYER, POOL, WAVE, WISP } from './config.js';

export const EVENT_COLLECT = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE = 4;
export const EVENT_OVER = 8;
export const EVENT_DASH = 16;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const state = {
    time: 0,
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    motesLeft: 0,
    motesTotal: 0,
    player: {
      x: FIELD.width / 2,
      y: FIELD.height / 2 + 60,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      invuln: 0,
      dashT: 0,
      dashCd: 0,
      wing: 0,
    },
    motes: [],
    wisps: [],
    particles: [],
    floaters: [],
    shake: 0,
    over: false,
    waveFlash: 0,
  };

  function spawnParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= POOL.particles) state.particles.shift();
      const a = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        size: random.range(2, 5),
        color,
      });
    }
  }

  function addFloater(x, y, text, color) {
    if (state.floaters.length >= POOL.floaters) state.floaters.shift();
    state.floaters.push({ x, y, text, life: 1.1, color });
  }

  function moteCount(wave) {
    return Math.min(MOTE.base + MOTE.perWave * wave, MOTE.max);
  }

  function wispCount(wave) {
    return Math.min(WISP.base + WISP.perWave * wave, WISP.max);
  }

  function spawnMote() {
    const margin = 90;
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries += 1) {
      x = random.range(margin, FIELD.width - margin);
      y = random.range(110, FIELD.height - 110);
      if (dist2(x, y, state.player.x, state.player.y) > 160 * 160) break;
    }
    state.motes.push({
      x, y,
      baseX: x, baseY: y,
      phase: random.range(0, Math.PI * 2),
      drift: random.range(0.5, 1.2),
      cyan: random.next() < 0.25,
      r: MOTE.radius,
    });
  }

  function spawnWisp(hunter) {
    const edge = random.int(0, 3);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = random.range(60, FIELD.width - 60); y = -30; }
    else if (edge === 1) { x = random.range(60, FIELD.width - 60); y = FIELD.height + 30; }
    else if (edge === 2) { x = -30; y = random.range(90, FIELD.height - 60); }
    else { x = FIELD.width + 30; y = random.range(90, FIELD.height - 60); }
    const speed = hunter
      ? Math.min(WISP.hunterSpeed + WISP.hunterSpeedPerWave * state.wave, 150)
      : Math.min(WISP.speed + WISP.speedPerWave * state.wave, WISP.maxSpeed);
    state.wisps.push({
      x, y,
      vx: 0, vy: 0,
      speed,
      hunter,
      phase: random.range(0, Math.PI * 2),
      wander: random.range(0.6, 1.4),
      r: WISP.radius,
      turn: random.range(0.4, 1.0),
    });
  }

  function startWave(wave) {
    state.wave = wave;
    state.motes = [];
    state.wisps = [];
    const n = moteCount(wave);
    state.motesTotal = n;
    state.motesLeft = n;
    for (let i = 0; i < n; i += 1) spawnMote();
    const w = wispCount(wave);
    for (let i = 0; i < w; i += 1) {
      spawnWisp(wave >= WISP.hunterFromWave && i % 3 === 2);
    }
    state.waveFlash = 1;
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.multiplier = 1;
    state.over = false;
    state.shake = 0;
    state.waveFlash = 0;
    state.particles = [];
    state.floaters = [];
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height / 2 + 60;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.angle = -Math.PI / 2;
    state.player.invuln = 0;
    state.player.dashT = 0;
    state.player.dashCd = 0;
    startWave(1);
  }

  function stepPlayer(dt, input, attract) {
    const p = state.player;
    p.wing += dt * (p.dashT > 0 ? 34 : 16);
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.dashT > 0) p.dashT -= dt;

    // Attract mode: the firefly drifts in a slow circle on its own.
    let tx = p.x;
    let ty = p.y;
    let kx = 0;
    let ky = 0;
    let wantDash = false;
    if (attract) {
      const t = state.time * 0.45;
      tx = FIELD.width / 2 + Math.cos(t) * 260;
      ty = FIELD.height / 2 + Math.sin(t * 1.3) * 130;
    } else {
      tx = input.tx;
      ty = input.ty;
      kx = input.kx;
      ky = input.ky;
      wantDash = input.dash;
    }

    if (wantDash && p.dashCd <= 0 && p.dashT <= 0) {
      let dx = tx - p.x + kx * 120;
      let dy = ty - p.y + ky * 120;
      const len = Math.hypot(dx, dy);
      if (len < 1) { dx = Math.cos(p.angle); dy = Math.sin(p.angle); }
      else { dx /= len; dy /= len; }
      p.vx = dx * PLAYER.dashSpeed;
      p.vy = dy * PLAYER.dashSpeed;
      p.dashT = PLAYER.dashTime;
      p.dashCd = PLAYER.dashCooldown;
      p.invuln = Math.max(p.invuln, PLAYER.dashTime + PLAYER.invulnAfterDash);
      spawnParticles(p.x, p.y, '#ffe9a8', 10, 160);
      return EVENT_DASH;
    }

    if (p.dashT > 0) {
      // Dashing: keep the burst velocity, no steering.
    } else {
      const dx = tx - p.x;
      const dy = ty - p.y;
      const d = Math.hypot(dx, dy);
      let ax = kx * PLAYER.accel;
      let ay = ky * PLAYER.accel;
      if (d > 6) {
        ax += (dx / d) * PLAYER.accel * 0.9;
        ay += (dy / d) * PLAYER.accel * 0.9;
      }
      p.vx += ax * dt;
      p.vy += ay * dt;
      const drag = Math.max(0, 1 - PLAYER.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > PLAYER.maxSpeed) {
        p.vx = (p.vx / sp) * PLAYER.maxSpeed;
        p.vy = (p.vy / sp) * PLAYER.maxSpeed;
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const m = 26;
    if (p.x < m) { p.x = m; p.vx = Math.max(0, p.vx); }
    if (p.x > FIELD.width - m) { p.x = FIELD.width - m; p.vx = Math.min(0, p.vx); }
    if (p.y < 84) { p.y = 84; p.vy = Math.max(0, p.vy); }
    if (p.y > FIELD.height - m) { p.y = FIELD.height - m; p.vy = Math.min(0, p.vy); }
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > 30) p.angle = Math.atan2(p.vy, p.vx);
    return 0;
  }

  function step(dt, input, attract) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
    if (state.waveFlash > 0) state.waveFlash = Math.max(0, state.waveFlash - dt * 2.0);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.multiplier = 1;
      }
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }

    let events = stepPlayer(dt, input, attract);

    // Motes drift and pulse; gathering one chains the combo.
    for (let i = state.motes.length - 1; i >= 0; i -= 1) {
      const mo = state.motes[i];
      mo.phase += dt * 1.6;
      mo.x = mo.baseX + Math.sin(mo.phase * mo.drift) * 14;
      mo.y = mo.baseY + Math.cos(mo.phase * mo.drift * 0.8) * 10;
      if (!attract && dist2(mo.x, mo.y, state.player.x, state.player.y) < MOTE.collectRadius * MOTE.collectRadius) {
        state.motes.splice(i, 1);
        state.motesLeft -= 1;
        state.combo += 1;
        state.comboTimer = COMBO.window;
        state.multiplier = Math.min(1 + Math.floor(state.combo / COMBO.perStep), COMBO.maxMultiplier);
        const gained = MOTE.points * state.multiplier;
        state.score += gained;
        spawnParticles(mo.x, mo.y, mo.cyan ? '#7fe7d4' : '#ffd94d', 14, 200);
        addFloater(mo.x, mo.y - 18, `+${gained}`, mo.cyan ? '#7fe7d4' : '#ffd94d');
        events |= EVENT_COLLECT;
      }
    }

    // Wisps wander; hunters steer toward the firefly.
    const p = state.player;
    for (const w of state.wisps) {
      w.phase += dt * w.wander;
      let steerX = Math.cos(w.phase) * 0.7;
      let steerY = Math.sin(w.phase * 1.3) * 0.7;
      if (w.hunter && !attract) {
        const dx = p.x - w.x;
        const dy = p.y - w.y;
        const d = Math.hypot(dx, dy) || 1;
        steerX = (dx / d) * 1.6;
        steerY = (dy / d) * 1.6;
      }
      w.vx += steerX * w.speed * w.turn * dt * 2;
      w.vy += steerY * w.speed * w.turn * dt * 2;
      const sp = Math.hypot(w.vx, w.vy);
      const cap = w.speed * 1.4;
      if (sp > cap) { w.vx = (w.vx / sp) * cap; w.vy = (w.vy / sp) * cap; }
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      const m = 30;
      if (w.x < -m) w.x = FIELD.width + m;
      if (w.x > FIELD.width + m) w.x = -m;
      if (w.y < 60) { w.y = 60; w.vy = Math.abs(w.vy); }
      if (w.y > FIELD.height + m) w.y = -m;
      if (!attract && p.invuln <= 0 && !state.over) {
        const rr = w.r + PLAYER.radius - 6;
        if (dist2(w.x, w.y, p.x, p.y) < rr * rr) {
          state.lives -= 1;
          state.combo = 0;
          state.comboTimer = 0;
          state.multiplier = 1;
          state.shake = 1;
          p.invuln = PLAYER.invulnAfterHit;
          p.vx = (p.x - w.x) * 4;
          p.vy = (p.y - w.y) * 4;
          spawnParticles(p.x, p.y, '#ff5d7a', 22, 260);
          addFloater(p.x, p.y - 26, 'OUCH!', '#ff5d7a');
          events |= EVENT_HIT;
          if (state.lives <= 0) {
            state.lives = 0;
            state.over = true;
            events |= EVENT_OVER;
          }
        }
      }
    }

    // Clearing every mote ends the wave with a bonus and a harder next one.
    if (!attract && !state.over && state.motesLeft <= 0 && state.motes.length === 0) {
      const bonus = WAVE.clearBonus * state.wave;
      state.score += bonus;
      addFloater(FIELD.width / 2, FIELD.height / 2 - 40, `WAVE ${state.wave} CLEAR  +${bonus}`, '#ffd94d');
      spawnParticles(p.x, p.y, '#ffd94d', 26, 300);
      events |= EVENT_WAVE;
      if (state.wave < WAVE.max) startWave(state.wave + 1);
    }
    return events;
  }

  reset();
  return { state, reset, step, startWave };
}
