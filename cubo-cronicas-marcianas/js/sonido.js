// Sonidos ambientales de ciencia ficción sintetizados con Web Audio (sin archivos externos).
export class Sonido {
  constructor() { this.ctx = null; this.muted = false; this.listo = false; }

  // Debe llamarse dentro de un gesto del usuario (toque) para iOS/Android.
  desbloquear() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.ambBus = this.ctx.createGain();
    this.ambBus.gain.value = 0;
    this.ambBus.connect(this.master);
    // búfer de ruido reutilizable
    const len = this.ctx.sampleRate * 2;
    this.ruido = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // tono silencioso para "despertar" el audio en iOS
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain(); g.gain.value = 0;
    o.connect(g).connect(this.master); o.start(); o.stop(this.ctx.currentTime + 0.05);
    this.listo = true;
  }

  get t() { return this.ctx.currentTime; }

  iniciarAmbiente() {
    if (!this.listo || this.ambOn) return;
    this.ambOn = true;
    const c = this.ctx;
    // Zumbido grave (dron) con filtro que respira
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 6;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.06;
    const lfoG = c.createGain(); lfoG.gain.value = 220; lfo.connect(lfoG).connect(lp.frequency); lfo.start();
    const g = c.createGain(); g.gain.value = 0.16;
    [55, 55.6, 82.4].forEach((f, i) => {
      const o = c.createOscillator(); o.type = i === 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start();
    });
    lp.connect(g).connect(this.ambBus);
    // Brillo espacial agudo con trémolo
    const s = c.createOscillator(); s.type = 'sine'; s.frequency.value = 1318;
    const sg = c.createGain(); sg.gain.value = 0.0;
    const trem = c.createOscillator(); trem.frequency.value = 0.21;
    const tg = c.createGain(); tg.gain.value = 0.012; trem.connect(tg).connect(sg.gain); trem.start();
    s.connect(sg).connect(this.ambBus); s.start();
    // Viento marciano (ruido filtrado)
    const n = c.createBufferSource(); n.buffer = this.ruido; n.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.7;
    const wl = c.createOscillator(); wl.frequency.value = 0.09; const wg = c.createGain(); wg.gain.value = 300;
    wl.connect(wg).connect(bp.frequency); wl.start();
    const ng = c.createGain(); ng.gain.value = 0.07;
    n.connect(bp).connect(ng).connect(this.ambBus); n.start();
    this.ambBus.gain.setTargetAtTime(this.muted ? 0 : 1, c.currentTime, 1.2);
    // Pitidos tipo theremin aleatorios
    const programar = () => {
      this._blip = setTimeout(() => { this.theremin(); programar(); }, 4000 + Math.random() * 6000);
    };
    programar();
  }

  atenuarAmbiente(nivel) {
    if (!this.listo || this.muted) return;
    this.ambBus.gain.setTargetAtTime(nivel, this.t, 0.4);
  }

  theremin() {
    if (!this.listo || this.muted) return;
    const c = this.ctx, t = this.t;
    const o = c.createOscillator(); o.type = 'sine';
    const vib = c.createOscillator(); vib.frequency.value = 6; const vg = c.createGain(); vg.gain.value = 14;
    vib.connect(vg).connect(o.frequency); vib.start(t);
    const f0 = 500 + Math.random() * 500;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * (0.6 + Math.random() * 1.2), t + 1.4);
    const g = c.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.3); g.gain.linearRampToValueAtTime(0, t + 1.6);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 1.7); vib.stop(t + 1.7);
  }

  saludo() { // "biip-buup" alienígena
    if (!this.listo || this.muted) return;
    const c = this.ctx, t = this.t;
    [[880, 1320, 0], [660, 440, 0.18], [990, 1480, 0.36]].forEach(([a, b, d]) => {
      const o = c.createOscillator(); o.type = 'square';
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
      const g = c.createGain();
      o.frequency.setValueAtTime(a, t + d); o.frequency.exponentialRampToValueAtTime(b, t + d + 0.14);
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.06, t + d + 0.02); g.gain.linearRampToValueAtTime(0, t + d + 0.16);
      o.connect(f).connect(g).connect(this.master); o.start(t + d); o.stop(t + d + 0.2);
    });
  }

  zumbidoPortal() { // whoosh ascendente al salir del dibujo
    if (!this.listo || this.muted) return;
    const c = this.ctx, t = this.t;
    const n = c.createBufferSource(); n.buffer = this.ruido;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
    bp.frequency.setValueAtTime(200, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 1.6);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.8); g.gain.linearRampToValueAtTime(0, t + 1.8);
    n.connect(bp).connect(g).connect(this.master); n.start(t); n.stop(t + 1.9);
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(900, t + 1.6);
    const og = c.createGain(); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(0.08, t + 0.6); og.gain.linearRampToValueAtTime(0, t + 1.7);
    o.connect(og).connect(this.master); o.start(t); o.stop(t + 1.8);
  }

  motor(encendido) { // rugido de la nave
    if (!this.listo) return;
    const c = this.ctx, t = this.t;
    if (encendido && !this._motor && !this.muted) {
      const n = c.createBufferSource(); n.buffer = this.ruido; n.loop = true;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 42;
      const ol = c.createBiquadFilter(); ol.type = 'lowpass'; ol.frequency.value = 160;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.45, t + 1.2);
      n.connect(lp).connect(g); o.connect(ol).connect(g); g.connect(this.master);
      n.start(t); o.start(t);
      this._motor = { n, o, g, lp };
    } else if (!encendido && this._motor) {
      const m = this._motor; this._motor = null;
      m.g.gain.setTargetAtTime(0, t, 0.5);
      m.n.stop(t + 2.5); m.o.stop(t + 2.5);
    }
  }

  motorIntensidad(k) {
    if (this._motor) this._motor.lp.frequency.setTargetAtTime(200 + 600 * k, this.t, 0.2);
  }

  destello() { // campanita de la estrella
    if (!this.listo || this.muted) return;
    const c = this.ctx, t = this.t;
    [2093, 2637, 3136].forEach((f, i) => {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const g = c.createGain(); const d = t + i * 0.07;
      g.gain.setValueAtTime(0, d); g.gain.linearRampToValueAtTime(0.025, d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, d + 0.9);
      o.connect(g).connect(this.master); o.start(d); o.stop(d + 1);
    });
  }

  clic() {
    if (!this.listo || this.muted) return;
    const c = this.ctx, t = this.t;
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(1200, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.08);
    const g = c.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.12);
  }

  alternarSilencio() {
    this.muted = !this.muted;
    if (this.listo) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.t, 0.1);
      if (this.muted) this.motor(false);
    }
    return this.muted;
  }
}
