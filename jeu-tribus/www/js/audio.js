// Tous les sons sont synthétisés. Aucun fichier audio.
export class Sound {
  constructor(opt) { this.opt = opt; this.last = {}; this.step = 0; this.mood = 'home'; }
  // À appeler depuis un geste de l'utilisateur.
  wake() {
    if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { this.ctx = new C(); } catch { return; }
      const c = this.ctx, lim = c.createDynamicsCompressor(); lim.connect(c.destination); this.fx = c.createGain(); this.fx.gain.value = 0.5; this.fx.connect(lim); this.mu = c.createGain(); this.mu.gain.value = 0.16; this.mu.connect(lim);
      const n = this.noise = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.next = c.currentTime + 0.1; this.timer = setInterval(() => this.#music(), 90); }
    if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => {});
  }
  sleep() { this.ctx?.suspend().catch(() => {}); }
  #tone(f, t, d, { type = 'sine', to = f, v = 0.3, out = this.fx, a = 0.005 } = {}) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02); }
  #hiss(t, d, f, v = 0.3, q = 1, to = f, out = this.fx) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.3); s.stop(t + d + 0.02); }
  // Charabia : quelques syllabes rigolotes, hauteur propre à chaque personnage.
  #voice(pitch, n = 2) { const c = this.ctx; let t = c.currentTime; for (let i = 0; i < n; i++) { const d = 0.09 + Math.random() * 0.08, o = c.createOscillator(), f1 = c.createBiquadFilter(), g = c.createGain(), p = pitch * (0.85 + Math.random() * 0.5), F = [500, 750, 400, 1100][Math.floor(Math.random() * 4)]; o.type = 'sawtooth'; o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * (0.7 + Math.random() * 0.7), t + d); f1.type = 'bandpass'; f1.Q.value = 4; f1.frequency.setValueAtTime(F * 0.7, t); f1.frequency.linearRampToValueAtTime(F * 1.5, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(f1).connect(g).connect(this.fx); o.start(t); o.stop(t + d + 0.02); t += d * 0.9; } }
  play(k, arg) {
    if (!this.ctx || !this.opt.sfx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, gap = { hit: 0.06, shot: 0.07, death: 0.08, gold: 0.1, spawn: 0.12, voice: 0.5, bolt: 0.1 }[k] || 0.03; if (t - (this.last[k] || 0) < gap) return; this.last[k] = t; const T = (...a) => this.#tone(...a), N = (...a) => this.#hiss(...a);
    switch (k) {
      case 'tap': T(520, t, 0.07, { to: 780, v: 0.18, type: 'triangle' }); break;
      case 'no': T(190, t, 0.12, { to: 130, v: 0.25, type: 'square' }); break;
      case 'card': N(t, 0.12, 1800, 0.25, 0.8, 4200); T(440, t, 0.14, { to: 880, v: 0.2, type: 'triangle' }); break;
      case 'spawn': T(260, t, 0.1, { to: 520, v: 0.12 }); break;
      case 'built': [392, 523, 659].forEach((f, i) => T(f, t + i * 0.07, 0.16, { v: 0.2, type: 'triangle' })); N(t, 0.15, 300, 0.4); break;
      case 'hit': N(t, 0.07, 500 + Math.random() * 700, 0.22, 2); T(170, t, 0.07, { to: 80, v: 0.2 }); break;
      case 'shot': T(700, t, 0.08, { to: 300, v: 0.08, type: 'triangle' }); break;
      case 'bolt': N(t, 0.14, 3200, 0.2, 3, 900); T(1400, t, 0.1, { to: 200, v: 0.06, type: 'sawtooth' }); break;
      case 'death': T(620, t, 0.22, { to: 160, v: 0.14 }); break;
      case 'gold': T(1180, t, 0.07, { v: 0.07, type: 'triangle' }); T(1570, t + 0.05, 0.12, { v: 0.07, type: 'triangle' }); break;
      case 'meteore': T(1300, t, 0.85, { to: 260, v: 0.14 }); break;
      case 'duck': T(75, t, 0.5, { to: 30, v: 0.9 }); N(t, 0.45, 260, 0.9, 0.6); [0.1, 0.27].forEach(d => T(620, t + d, 0.13, { to: 820, v: 0.3, type: 'sawtooth' })); break;
      case 'gel': [1568, 2093, 2637].forEach((f, i) => T(f, t + i * 0.05, 0.4, { v: 0.1 })); N(t, 0.5, 5000, 0.15, 2); break;
      case 'pluie': N(t, 0.9, 700, 0.35, 0.7, 1600); break;
      case 'rage': T(110, t, 0.5, { to: 330, v: 0.3, type: 'sawtooth' }); break;
      case 'calin': [523, 659, 784, 1046].forEach((f, i) => T(f, t + i * 0.08, 0.3, { v: 0.12 })); break;
      case 'ruin': T(60, t, 1, { to: 24, v: 1 }); N(t, 1.1, 200, 1, 0.5); break;
      case 'chest': N(t, 0.3, 500, 0.4, 1, 2500); [523, 659, 784, 1046, 1318].forEach((f, i) => T(f, t + 0.12 + i * 0.07, 0.3, { v: 0.16, type: 'triangle' })); break;
      case 'win': [523, 523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => T(f, t + i * 0.13, 0.24, { v: 0.22, type: 'triangle' })); break;
      case 'lose': [392, 370, 349, 262].forEach((f, i) => T(f, t + i * 0.26, 0.34, { to: f * 0.94, v: 0.22, type: 'sawtooth' })); break;
      case 'tick': T(900, t, 0.05, { v: 0.15, type: 'square' }); break;
      case 'voice': this.#voice({ cogneur: 120, poele: 95, mamie: 260, moustachu: 80, caillou: 230, sarbacane: 190, piment: 250, harpon: 90, cochon: 300, tortue: 70, ptero: 340, mammouth: 55, chamane: 210, tisane: 150, pasteque: 110, grenouille: 280, barbak: 72, oracle: 240, sieste: 58, abeille: 380, osselet: 130 }[arg] || 160, 2 + Math.floor(Math.random() * 3)); break;
    }
  }
  #music() { // petite fanfare de marimba, générée à la volée
    const c = this.ctx; if (!this.opt.music || c.state !== 'running') { this.next = c.currentTime + 0.1; return; } const fight = this.mood !== 'home', bpm = this.mood === 'rush' ? 156 : fight ? 128 : 104, d = 60 / bpm / 2;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.02;
    while (this.next < c.currentTime + 0.22) {
      const i = this.step++, t = this.next, bar = Math.floor(i / 8) % 8, root = (fight ? [0, 0, -4, -2, 0, 0, 3, -2] : [0, 5, 0, 7, 9, 5, 7, 7])[bar], n = s => 220 * 2 ** (s / 12), sc = fight ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12], m = { out: this.mu, type: 'triangle' };
      if (i % 4 === 0) this.#tone(n(root - 12), t, 0.3, { ...m, v: 0.6 }); if (i % 4 === 2) this.#tone(n(root + (fight ? 3 : 4)), t, 0.12, { ...m, v: 0.25 });
      const h = Math.sin((i % 32) * 12.9898 + bar * 3.1) * 43758.5; const r = h - Math.floor(h); if (r > (i % 2 ? 0.55 : 0.2)) this.#tone(n(root + 12 + sc[Math.floor(r * 97) % 6]), t, 0.22, { out: this.mu, v: 0.4 });
      if (i % 2 === 0) this.#hiss(t, 0.04, 6000, 0.18, 1, 6000, this.mu); if (fight && i % 4 === 0) this.#tone(110, t, 0.14, { out: this.mu, to: 40, v: 0.9 }); if (fight && i % 8 === 4) this.#hiss(t, 0.1, 1500, 0.5, 0.7, 1200, this.mu);
      this.next += d * (i % 2 ? 0.92 : 1.08);
    }
  }
}
