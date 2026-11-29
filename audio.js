// ============================================================
// Interstellar Audio Engine:
// Independent Background Music (Hans Zimmer MP3) & Procedural SFX buses!
// - toggleMusic() / [M]: disables/enables ONLY the music track; all SFX stay active!
// - toggleSfx()   / [N]: disables/enables ONLY thrusters, docking, slingshot & Tesseract SFX!
// ============================================================

export class InterstellarAudio {
  constructor() {
    this.musicEnabled = false;
    this.sfxEnabled = false;
    this.ctx = null;
    this.master = null;
    this.sfxMaster = null;
    this.musicEl = null;
    this.musicFilter = null;
    this.musicGain = null;
    this.thrusterGain = null;
    this.thrusterFilter = null;
    this.stressGain = null;
    this.stressOsc = null;
    this.musicLoaded = false;
    this.inTesseract = false;
    this.plungeDepth = 0;
  }

  get enabled() {
    return this.musicEnabled || this.sfxEnabled;
  }

  ensureContext() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;

    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.95;
      this.master.connect(this.ctx.destination);

      // Dedicated SFX bus so music can be muted completely independently!
      this.sfxMaster = this.ctx.createGain();
      this.sfxMaster.gain.value = 0.0001;
      this.sfxMaster.connect(this.master);

      // 1. Hans Zimmer MP3 Background Score routed through Web Audio DSP
      this.musicEl = new Audio('./assets/theme.mp3?v=2');
      this.musicEl.loop = true;
      this.musicEl.preload = 'auto';
      this.musicEl.crossOrigin = 'anonymous';
      this.musicEl.addEventListener('canplay', () => { this.musicLoaded = true; });

      const musicSource = this.ctx.createMediaElementSource(this.musicEl);
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 18000;
      this.musicFilter.Q.value = 0.8;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.0001;

      musicSource.connect(this.musicFilter);
      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.master);

      // 2. Continuous Procedural Plasma Thruster Roar
      const bufSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }
      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      this.thrusterFilter = this.ctx.createBiquadFilter();
      this.thrusterFilter.type = 'bandpass';
      this.thrusterFilter.frequency.value = 180;
      this.thrusterFilter.Q.value = 0.9;

      this.thrusterGain = this.ctx.createGain();
      this.thrusterGain.gain.value = 0.0001;

      noiseSrc.connect(this.thrusterFilter);
      this.thrusterFilter.connect(this.thrusterGain);
      this.thrusterGain.connect(this.sfxMaster);
      noiseSrc.start();

      // 3. Sub-bass Hull Tidal Stress Rumble (for Periapsis & Event Horizon Fall!)
      this.stressOsc = this.ctx.createOscillator();
      this.stressOsc.type = 'sawtooth';
      this.stressOsc.frequency.value = 34;
      const stressFilt = this.ctx.createBiquadFilter();
      stressFilt.type = 'lowpass';
      stressFilt.frequency.value = 95;
      this.stressGain = this.ctx.createGain();
      this.stressGain.gain.value = 0.0001;

      this.stressOsc.connect(stressFilt);
      stressFilt.connect(this.stressGain);
      this.stressGain.connect(this.sfxMaster);
      this.stressOsc.start();
    }

    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  start(withMusic = true, withSfx = true) {
    if (!this.ensureContext()) return;
    this.setSfxEnabled(withSfx);
    this.setMusicEnabled(withMusic);
  }

  setMusicEnabled(on) {
    if (on && !this.ensureContext()) return;
    this.musicEnabled = !!on;
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    if (this.musicEnabled) {
      this.musicEl.play().catch(() => {});
      this.musicGain.gain.linearRampToValueAtTime(0.70, now + 0.55);
    } else {
      this.musicGain.gain.linearRampToValueAtTime(0.0001, now + 0.30);
      setTimeout(() => {
        if (!this.musicEnabled && this.musicEl) this.musicEl.pause();
      }, 330);
    }
  }

  setSfxEnabled(on) {
    if (on && !this.ensureContext()) return;
    this.sfxEnabled = !!on;
    if (!this.ctx || !this.sfxMaster) return;
    const now = this.ctx.currentTime;
    this.sfxMaster.gain.cancelScheduledValues(now);
    this.sfxMaster.gain.linearRampToValueAtTime(this.sfxEnabled ? 1.0 : 0.0001, now + 0.2);
  }

  toggleMusic() {
    this.setMusicEnabled(!this.musicEnabled);
    return this.musicEnabled;
  }

  toggleSfx() {
    this.setSfxEnabled(!this.sfxEnabled);
    return this.sfxEnabled;
  }

  toggle() {
    return this.toggleMusic();
  }

  setTesseractMode(active) {
    this.inTesseract = active;
  }

  update(intensity, thrustLevel, boostActive, plungeDepth = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.plungeDepth = plungeDepth;

    if (this.musicEnabled) {
      const cutoff = plungeDepth > 0.02
        ? Math.max(260, 18000 * Math.pow(1.0 - plungeDepth * 0.85, 3.0))
        : 18000;
      this.musicFilter.frequency.setTargetAtTime(cutoff, now, 0.14);

      const targetVol = 0.58 + intensity * 0.34;
      this.musicGain.gain.setTargetAtTime(targetVol, now, 0.2);
    }

    if (this.sfxEnabled) {
      const tVol = thrustLevel * (boostActive ? 0.24 : 0.13) + 0.0001;
      const tFreq = 135 + thrustLevel * 220 + (boostActive ? 240 : 0);
      this.thrusterGain.gain.setTargetAtTime(tVol, now, 0.06);
      this.thrusterFilter.frequency.setTargetAtTime(tFreq, now, 0.08);

      const stressVol = plungeDepth > 0.05 ? plungeDepth * 0.28 : (intensity > 0.72 ? (intensity - 0.72) * 0.35 : 0.0001);
      this.stressGain.gain.setTargetAtTime(stressVol, now, 0.12);
      this.stressOsc.frequency.setTargetAtTime(32 + plungeDepth * 18, now, 0.15);
    }
  }

  playRcsPuff() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(210, now);
    o.frequency.exponentialRampToValueAtTime(85, now + 0.08);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    o.connect(g); g.connect(this.sfxMaster);
    o.start(now); o.stop(now + 0.1);
  }

  playDockLock() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const clunk = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    clunk.type = 'sine';
    clunk.frequency.setValueAtTime(145, now);
    clunk.frequency.exponentialRampToValueAtTime(36, now + 0.3);
    cg.gain.setValueAtTime(0.42, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    clunk.connect(cg); cg.connect(this.sfxMaster);
    clunk.start(now); clunk.stop(now + 0.38);

    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const ch = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      ch.type = 'sine';
      ch.frequency.setValueAtTime(freq, now + 0.14 + idx * 0.09);
      g.gain.setValueAtTime(0.09, now + 0.14 + idx * 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65 + idx * 0.09);
      ch.connect(g); g.connect(this.sfxMaster);
      ch.start(now + 0.14 + idx * 0.09); ch.stop(now + 0.72 + idx * 0.09);
    });
  }

  playDetachBoom() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const snap = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(420, now);
    snap.frequency.exponentialRampToValueAtTime(55, now + 0.14);
    sg.gain.setValueAtTime(0.24, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    snap.connect(sg); sg.connect(this.sfxMaster);
    snap.start(now); snap.stop(now + 0.18);

    const boom = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(95, now + 0.04);
    boom.frequency.exponentialRampToValueAtTime(24, now + 0.9);
    bg.gain.setValueAtTime(0.32, now + 0.04);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
    boom.connect(bg); bg.connect(this.sfxMaster);
    boom.start(now + 0.04); boom.stop(now + 1.0);
  }

  playHorizonPlunge() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 3.2);
    sg.gain.setValueAtTime(0.38, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    sub.connect(sg); sg.connect(this.sfxMaster);
    sub.start(now); sub.stop(now + 3.6);
  }

  playQuantumPulse(step = 1) {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const base = [293.66, 392.0, 587.33][Math.min(2, Math.max(0, step - 1))];
    [base, base * 1.5, base * 2.0].forEach((freq, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = idx === 0 ? 'triangle' : 'sine';
      const t0 = now + idx * 0.07;
      o.frequency.setValueAtTime(freq, t0);
      o.frequency.exponentialRampToValueAtTime(freq * 1.015, t0 + 1.3);
      g.gain.setValueAtTime(0.13 / (idx + 1), t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.45);
      o.connect(g); g.connect(this.sfxMaster);
      o.start(t0); o.stop(t0 + 1.5);
    });

    const ticks = [0.0, 0.11, 0.22, 0.40, 0.58, 0.70, 0.88];
    ticks.forEach((dt, k) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(k % 3 === 0 ? 1760 : 2349, now + dt);
      g.gain.setValueAtTime(0.065, now + dt);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dt + 0.045);
      o.connect(g); g.connect(this.sfxMaster);
      o.start(now + dt); o.stop(now + dt + 0.05);
    });
  }

  playHarpPluck(xPos = 0) {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 329.63, 349.23, 440.0, 523.25, 587.33, 659.25, 880.0];
    const idx = Math.abs(Math.round((xPos + 4.0) * 1.1)) % notes.length;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(notes[idx], now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    o.connect(g); g.connect(this.sfxMaster);
    o.start(now); o.stop(now + 1.0);
  }

  playTesseractCollapse() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    [146.83, 220.0, 293.66, 440.0, 587.33].forEach((freq, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = i === 0 ? 'sawtooth' : 'sine';
      o.frequency.setValueAtTime(freq, now);
      o.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 4.4);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09 / (i * 0.4 + 1), now + 1.6);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
      o.connect(g); g.connect(this.sfxMaster);
      o.start(now); o.stop(now + 4.9);
    });
  }

  playDiscoveryChime() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 659.25].forEach((freq, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      const t0 = now + i * 0.12;
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
      o.connect(g); g.connect(this.sfxMaster);
      o.start(t0); o.stop(t0 + 0.65);
    });
  }
}
