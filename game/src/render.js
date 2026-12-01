// Paints the night garden on a canvas scaled to the window. The logical
// field is 1280x720; the renderer letterboxes it and keeps the HUD readable
// at any window size. Screens: title, play, paused, over.

import { FIELD, FONT, LIVES, PALETTE, PLAYER } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function fmt(n) {
  return n.toLocaleString('en-US');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rng = createRandom(20261202);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng.range(0, FIELD.width),
      y: rng.range(0, FIELD.height * 0.72),
      r: rng.range(0.6, 2.1),
      tw: rng.range(0, Math.PI * 2),
      sp: rng.range(0.4, 1.4),
    });
  }
  const plants = [];
  for (let x = 20; x < FIELD.width; x += rng.range(46, 110)) {
    plants.push({
      x,
      h: rng.range(26, 86),
      lean: rng.range(-16, 16),
      bulbs: rng.int(1, 3),
      hue: rng.pick(['#1d3a5f', '#173a2e', '#2a2a55']),
    });
  }
  const ambient = [];
  for (let i = 0; i < 9; i += 1) {
    ambient.push({
      x: rng.range(0, FIELD.width),
      y: rng.range(90, FIELD.height - 40),
      ph: rng.range(0, Math.PI * 2),
      sp: rng.range(0.2, 0.6),
    });
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
  }

  function glow(x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawBackground(t) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    for (const s of stars) {
      const a = 0.35 + 0.55 * Math.abs(Math.sin(t * s.sp + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // A big soft moon glow, upper right, behind everything.
    glow(1120, 96, 150, 'rgba(207, 224, 255, 0.20)', 1);
    ctx.fillStyle = '#e8eefc';
    ctx.beginPath();
    ctx.arc(1120, 96, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160, 175, 210, 0.5)';
    ctx.beginPath();
    ctx.arc(1110, 88, 7, 0, Math.PI * 2);
    ctx.arc(1130, 104, 5, 0, Math.PI * 2);
    ctx.fill();

    // Distant fireflies drifting through the garden.
    for (const a of ambient) {
      const x = (a.x + Math.sin(t * a.sp + a.ph) * 40 + FIELD.width) % FIELD.width;
      const y = a.y + Math.cos(t * a.sp * 0.8 + a.ph) * 14;
      glow(x, y, 12, 'rgba(255, 213, 90, 0.5)', 0.5 + 0.4 * Math.sin(t * 2 + a.ph));
    }

    // Garden floor: dark silhouette plants with tiny glowing buds.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.height - 26, FIELD.width, 26);
    for (const pl of plants) {
      ctx.strokeStyle = pl.hue;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pl.x, FIELD.height - 22);
      ctx.quadraticCurveTo(pl.x + pl.lean / 2, FIELD.height - 22 - pl.h * 0.6, pl.x + pl.lean, FIELD.height - 22 - pl.h);
      ctx.stroke();
      for (let b = 0; b < pl.bulbs; b += 1) {
        const bx = pl.x + pl.lean * (0.5 + b * 0.25);
        const by = FIELD.height - 22 - pl.h * (0.55 + b * 0.2);
        glow(bx, by, 7, 'rgba(127, 231, 212, 0.8)', 0.55);
      }
    }
  }

  function drawMote(mo, t) {
    const pulse = 1 + 0.16 * Math.sin(t * 3 + mo.phase);
    const r = mo.r * pulse;
    const col = mo.cyan ? PALETTE.moteCyan : PALETTE.mote;
    const core = mo.cyan ? '#d8fff4' : PALETTE.moteCore;
    glow(mo.x, mo.y, r * 3.4, col, 0.5);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(mo.x, mo.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(mo.x, mo.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWisp(w, t) {
    const wob = Math.sin(t * 2.2 + w.phase) * 0.12;
    glow(w.x, w.y, w.r * 3.0, PALETTE.wispEdge, 0.8);
    ctx.fillStyle = PALETTE.wisp;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r * (1 + wob), w.r * (1 - wob), w.phase * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.wispEdge;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r * (1 + wob), w.r * (1 - wob), w.phase * 0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Ragged trailing tail.
    ctx.strokeStyle = PALETTE.wispEdge;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(w.x, w.y + w.r * 0.6);
    ctx.quadraticCurveTo(w.x - 14, w.y + w.r * 1.5, w.x + Math.sin(t * 3 + w.phase) * 16, w.y + w.r * 2.1);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Two glowing eyes.
    const ex = Math.sin(w.phase) * 2;
    ctx.fillStyle = PALETTE.wispEye;
    ctx.beginPath();
    ctx.arc(w.x - 7 + ex, w.y - 4, 3.2, 0, Math.PI * 2);
    ctx.arc(w.x + 7 + ex, w.y - 4, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(p, t) {
    const blink = p.invuln > 0 && Math.floor(t * 14) % 2 === 0;
    if (!blink) glow(p.x, p.y, 74, 'rgba(255, 181, 46, 0.55)', 0.9);
    // Trail of fading light.
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    // Wings, flapping.
    const flap = Math.sin(p.wing) * 0.55;
    ctx.fillStyle = 'rgba(255, 233, 168, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-4, -12, 16, 7 + flap * 4, -0.5 - flap * 0.3, 0, Math.PI * 2);
    ctx.ellipse(-4, 12, 16, 7 + flap * 4, 0.5 + flap * 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerCore;
    ctx.beginPath();
    ctx.arc(7, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Antennae.
    ctx.strokeStyle = PALETTE.player;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.quadraticCurveTo(22, -12, 26, -16);
    ctx.moveTo(12, 4);
    ctx.quadraticCurveTo(22, 12, 26, 16);
    ctx.stroke();
    ctx.restore();
    if (!blink) {
      ctx.fillStyle = 'rgba(255, 240, 192, 0.9)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFlame(x, y, lit) {
    ctx.save();
    ctx.translate(x, y);
    if (lit) {
      glow(0, 0, 16, 'rgba(255, 181, 46, 0.8)', 0.9);
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(9, -2, 7, 5);
      ctx.quadraticCurveTo(4, 11, 0, 11);
      ctx.quadraticCurveTo(-4, 11, -7, 5);
      ctx.quadraticCurveTo(-9, -2, 0, -12);
      ctx.fill();
      ctx.fillStyle = '#fff0c0';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.quadraticCurveTo(5, 0, 3.5, 5);
      ctx.quadraticCurveTo(0, 8, -3.5, 5);
      ctx.quadraticCurveTo(-5, 0, 0, -5);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(154, 167, 199, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(9, -2, 7, 5);
      ctx.quadraticCurveTo(4, 11, 0, 11);
      ctx.quadraticCurveTo(-4, 11, -7, 5);
      ctx.quadraticCurveTo(-9, -2, 0, -12);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHud(state, best) {
    // Top centre: score.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('S C O R E', FIELD.width / 2, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 40px ${FONT}`;
    ctx.fillText(fmt(state.score), FIELD.width / 2, 68);
    // Combo under the score.
    if (state.multiplier > 1) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(`COMBO x${state.multiplier}`, FIELD.width / 2, 96);
      const w = 120;
      const frac = Math.max(0, state.comboTimer / 3);
      ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
      ctx.fillRect(FIELD.width / 2 - w / 2, 104, w, 5);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(FIELD.width / 2 - w / 2, 104, w * frac, 5);
    }
    // Top left: lantern lives.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('LIVES', 28, 30);
    for (let i = 0; i < LIVES; i += 1) drawFlame(40 + i * 34, 56, i < state.lives);
    // Top right: wave + motes left.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('WAVE', FIELD.width - 28, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 40px ${FONT}`;
    ctx.fillText(String(state.wave), FIELD.width - 28, 68);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(`MOTES ${state.motesLeft}/${state.motesTotal}`, FIELD.width - 28, 92);
    // Bottom left: dash cooldown.
    const cd = state.player.dashCd;
    const ready = cd <= 0;
    ctx.textAlign = 'left';
    ctx.fillStyle = ready ? PALETTE.gold : PALETTE.muted;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(ready ? 'DASH READY — SPACE / CLICK' : 'DASH…', 28, FIELD.height - 24);
    if (!ready) {
      ctx.fillStyle = 'rgba(154, 167, 199, 0.35)';
      ctx.fillRect(28, FIELD.height - 18, 110, 4);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(28, FIELD.height - 18, 110 * (1 - cd / PLAYER.dashCooldown), 4);
    }
    // Bottom right: best score.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(`BEST ${fmt(Math.max(best, state.score))}`, FIELD.width - 28, FIELD.height - 24);
  }

  function veil(alpha) {
    ctx.fillStyle = `rgba(6, 9, 24, ${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTitle(state, best) {
    veil(0.45);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 84px ${FONT}`;
    ctx.fillText('LUMEN HARVEST', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 26px ${FONT}`;
    ctx.fillText('A firefly arcade — gather the light, dodge the dark', FIELD.width / 2, 296);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 20px ${FONT}`;
    ctx.fillText('Mouse or WASD / arrows to fly  ·  SPACE or click to dash  ·  P to pause  ·  M to mute', FIELD.width / 2, 352);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 26px ${FONT}`;
    if ((state.time % 1.2) < 0.7) ctx.fillText('PRESS SPACE OR CLICK TO PLAY', FIELD.width / 2, 430);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 18px ${FONT}`;
      ctx.fillText(`BEST SCORE ${fmt(best)}`, FIELD.width / 2, 478);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 16px ${FONT}`;
    ctx.fillText('Gather every mote to clear the wave. Chain gathers for a combo. One touch from a wisp costs a lantern light.', FIELD.width / 2, 530);
  }

  function drawPaused() {
    veil(0.55);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 56px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 22px ${FONT}`;
    ctx.fillText('Press P or SPACE to keep flying', FIELD.width / 2, 388);
  }

  function drawOver(state, best) {
    veil(0.6);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `700 72px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('F I N A L   S C O R E', FIELD.width / 2, 306);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 64px ${FONT}`;
    ctx.fillText(fmt(state.score), FIELD.width / 2, 376);
    if (state.score > 0 && state.score >= best) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 24px ${FONT}`;
      ctx.fillText('★ NEW BEST SCORE ★', FIELD.width / 2, 420);
    } else {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 20px ${FONT}`;
      ctx.fillText(`BEST ${fmt(best)}  ·  REACHED WAVE ${state.wave}`, FIELD.width / 2, 420);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 24px ${FONT}`;
    if ((state.time % 1.2) < 0.7) ctx.fillText('PRESS SPACE TO FLY AGAIN', FIELD.width / 2, 486);
  }

  function draw(state, screen, best) {
    resize();
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    if (state.shake > 0) {
      const s = state.shake * 9;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    const t = state.time;
    drawBackground(t);
    if (state.waveFlash > 0) {
      ctx.fillStyle = `rgba(255, 217, 77, ${state.waveFlash * 0.07})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(244, 241, 230, ${state.waveFlash})`;
      ctx.font = `700 44px ${FONT}`;
      ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, 200);
    }
    for (const mo of state.motes) drawMote(mo, t);
    for (const w of state.wisps) drawWisp(w, t);
    drawPlayer(state.player, t);
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else {
      // Play screen: a small controls reminder, fading after 12 seconds.
      if (t < 12) {
        ctx.globalAlpha = Math.max(0, Math.min(0.85, (12 - t) / 3));
        ctx.textAlign = 'center';
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `400 15px ${FONT}`;
        ctx.fillText('Mouse or WASD to fly · SPACE / click to dash · P to pause', FIELD.width / 2, FIELD.height - 24);
        ctx.globalAlpha = 1;
      }
    }
  }

  return { draw };
}
