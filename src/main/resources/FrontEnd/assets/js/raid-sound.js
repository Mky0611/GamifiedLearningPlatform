/**
 * LexRaid Hybrid Audio Engine — Orchestral Cutscene Score (.wav/.ogg/.mp3) + Zero-Latency Web Audio SFX
 * Supports smooth fade-out on Skip, slow-motion rate sync, and localStorage mute preference.
 */
(function () {
  const MUTE_KEY = 'glp.soundMuted';

  class LexRaidSoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.reverb = null;
      this.bufferCache = new Map();
      this.activeScore = null;
      this.muted = this.readMuted();
    }

    readMuted() {
      try {
        return localStorage.getItem(MUTE_KEY) === '1';
      } catch (_) {
        return false;
      }
    }

    isMuted() {
      return this.muted;
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      } catch (_) {}
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.85, this.ctx.currentTime, 0.03);
      }
      if (this.muted) this.stopScore(180);
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.85;
        this.master.connect(this.ctx.destination);

        // Lightweight synthetic hall reverb for procedural SFX
        const sr = this.ctx.sampleRate;
        const len = Math.floor(sr * 1.4);
        const buf = this.ctx.createBuffer(2, len, sr);
        for (let c = 0; c < 2; c++) {
          const d = buf.getChannelData(c);
          for (let i = 0; i < len; i++) {
            d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.0) * 0.35;
          }
        }
        this.reverb = this.ctx.createConvolver();
        this.reverb.buffer = buf;
        const revGain = this.ctx.createGain();
        revGain.gain.value = 0.3;
        this.reverb.connect(revGain);
        revGain.connect(this.master);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    async preloadBuffer(url) {
      if (!url) return null;
      if (this.bufferCache.has(url)) return this.bufferCache.get(url);
      const ctx = this.ensureContext();
      if (!ctx) return null;
      const promise = fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
        .catch(() => null);
      this.bufferCache.set(url, promise);
      return promise;
    }

    async playScore(url, opts = {}) {
      this.stopScore(120);
      if (this.muted || !url) return false;
      const ctx = this.ensureContext();
      if (!ctx) return false;
      try {
        const buffer = await this.preloadBuffer(url);
        if (!buffer || this.muted) return false;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = Number(opts.playbackRate || 1.0);
        const gain = ctx.createGain();
        const targetVol = Number(opts.volume ?? 0.92);
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(targetVol, ctx.currentTime + 0.08);
        src.connect(gain);
        gain.connect(this.master);
        const offset = Math.max(0, Number(opts.offsetSec || 0));
        src.start(ctx.currentTime, offset);
        const handle = { src, gain };
        this.activeScore = handle;
        src.onended = () => {
          if (this.activeScore === handle) this.activeScore = null;
        };
        return true;
      } catch (_) {
        return false;
      }
    }

    stopScore(fadeMs = 250) {
      if (!this.activeScore || !this.ctx) return;
      const { src, gain } = this.activeScore;
      this.activeScore = null;
      try {
        const now = this.ctx.currentTime;
        const dur = Math.max(0.03, fadeMs / 1000);
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.stop(now + dur + 0.02);
      } catch (_) {}
    }

    tone(freq, delay, dur, type = 'triangle', vol = 0.14, slideTo = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.master);
      if (this.reverb) g.connect(this.reverb);
      o.start(t);
      o.stop(t + dur + 0.03);
    }

    noise(delay, dur, bpFreq, q, vol, slideTo = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(bpFreq, t);
      if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(80, slideTo), t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(t);
    }

    playAttackSlash(combo = 1) {
      const boost = Math.min(1.3, 1 + (Math.max(1, combo) - 1) * 0.08);
      this.noise(0, 0.16, 2600 * boost, 1.5, 0.28, 480);
      this.tone(175, 0.05, 0.13, 'sine', 0.32, 50);
      this.tone(1750 * boost, 0.04, 0.16, 'triangle', 0.09, 860);
    }

    playDodgeWhoosh() {
      this.noise(0, 0.2, 1100, 2.0, 0.22, 3200);
      this.tone(480, 0, 0.15, 'sine', 0.09, 880);
    }

    playScreenSlash() {
      this.noise(0, 0.24, 5200, 2.4, 0.36, 700);
      this.tone(2480, 0, 0.35, 'sine', 0.12, 1520);
    }

    playSpaceShatter() {
      this.tone(140, 0, 0.7, 'sine', 0.48, 30);
      for (let i = 0; i < 10; i++) {
        const f = 1500 + Math.random() * 3800;
        this.tone(f, i * 0.045, 0.22, 'sine', 0.06, f * 0.72);
      }
    }

    playAscendChime() {
      [587.33, 739.99, 880.0, 1174.66].forEach((f, idx) => {
        this.tone(f, idx * 0.07, 0.55, 'triangle', 0.11);
      });
    }
  }

  window.LexRaidSound = new LexRaidSoundEngine();
})();
