(function (global) {
  'use strict';

  const DoceTurno = (global.DoceTurno = global.DoceTurno || {});

  class SoundManager {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, duration, type, volume, delay) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(volume || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playClick() {
      this.tone(520, 0.06, 'triangle', 0.06);
    }

    playSuccess() {
      this.tone(587, 0.09, 'sine', 0.07, 0);
      this.tone(880, 0.14, 'sine', 0.07, 0.07);
    }

    playCash() {
      this.tone(987, 0.08, 'triangle', 0.08, 0);
      this.tone(1318, 0.16, 'triangle', 0.08, 0.07);
    }

    playQteBoost() {
      this.tone(660, 0.07, 'sine', 0.09, 0);
      this.tone(990, 0.09, 'sine', 0.09, 0.05);
      this.tone(1320, 0.12, 'sine', 0.08, 0.1);
    }

    playError() {
      this.tone(220, 0.14, 'sawtooth', 0.06, 0);
      this.tone(165, 0.18, 'sawtooth', 0.06, 0.1);
    }

    playComplaint() {
      this.tone(310, 0.12, 'sawtooth', 0.07, 0);
      this.tone(230, 0.16, 'sawtooth', 0.07, 0.11);
      this.tone(175, 0.22, 'sawtooth', 0.06, 0.22);
    }

    playBell() {
      this.tone(1046, 0.25, 'sine', 0.09, 0);
      this.tone(1568, 0.35, 'sine', 0.06, 0.05);
    }

    playLevelUp() {
      this.tone(523, 0.1, 'triangle', 0.08, 0);
      this.tone(659, 0.1, 'triangle', 0.08, 0.09);
      this.tone(784, 0.12, 'triangle', 0.08, 0.18);
      this.tone(1046, 0.22, 'triangle', 0.09, 0.28);
    }
  }

  DoceTurno.SoundManager = SoundManager;
})(window);
