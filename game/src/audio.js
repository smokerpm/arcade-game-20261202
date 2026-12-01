// Synthesised sound, no audio files: a tiny WebAudio synth. Every effect is
// a couple of oscillators with a gain envelope, so the game ships no media.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    ensure,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    collect(combo) {
      if (!ensure()) return;
      const base = 620 + Math.min(combo, 20) * 22;
      tone(base, 0.16, 'sine', 0.5);
      tone(base * 1.5, 0.2, 'sine', 0.32, 0.05);
    },
    dash() {
      if (!ensure()) return;
      tone(300, 0.22, 'sine', 0.3, 0, 720);
    },
    hit() {
      if (!ensure()) return;
      tone(160, 0.35, 'sawtooth', 0.5, 0, 55);
      tone(90, 0.3, 'square', 0.3, 0.02, 40);
    },
    waveClear() {
      if (!ensure()) return;
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.4, i * 0.09));
    },
    gameOver() {
      if (!ensure()) return;
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.38, i * 0.16));
    },
    start() {
      if (!ensure()) return;
      tone(440, 0.14, 'triangle', 0.35);
      tone(660, 0.2, 'triangle', 0.35, 0.1);
    },
  };
}
