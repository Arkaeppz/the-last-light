// audio.js — a tiny WebAudio synth for the lamp hum and the radio crackle.
// No audio files: every sound is synthesised. Audio starts only after a user
// gesture (a click or a key press), never on load, so the screenshots never
// depend on it and the page stays silent until the player touches it.

const AudioSys = {
  ctx: null,
  humNodes: null,
  started: false,
  // Create the context on the first gesture. Safe to call repeatedly.
  ensure: function () {
    if (this.started) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.started = true;
    } catch (e) {
      this.ctx = null;
    }
  },
  // The lamp's low hum: two detuned oscillators through a soft gain.
  startHum: function () {
    if (!this.ctx || this.humNodes) return;
    try {
      const gain = this.ctx.createGain();
      gain.gain.value = 0.035;
      gain.connect(this.ctx.destination);
      const o1 = this.ctx.createOscillator();
      o1.type = 'sine'; o1.frequency.value = 58;
      const o2 = this.ctx.createOscillator();
      o2.type = 'triangle'; o2.frequency.value = 116.5;
      const g2 = this.ctx.createGain(); g2.gain.value = 0.4;
      o1.connect(gain); o2.connect(g2); g2.connect(gain);
      o1.start(); o2.start();
      this.humNodes = { o1: o1, o2: o2, gain: gain };
    } catch (e) { /* silent without audio */ }
  },
  stopHum: function () {
    if (!this.humNodes) return;
    try {
      this.humNodes.o1.stop(); this.humNodes.o2.stop();
      this.humNodes.gain.disconnect();
    } catch (e) { /* already stopped */ }
    this.humNodes = null;
  },
  // A short burst of radio crackle: filtered noise, like a valve set warming.
  crackle: function () {
    if (!this.ctx) return;
    try {
      const dur = 0.25;
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let seed = 12345;
      for (let i = 0; i < data.length; i++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        data[i] = (seed / 0x7fffffff - 0.5) * 0.5 * (1 - i / data.length);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 1800;
      const gain = this.ctx.createGain(); gain.gain.value = 0.12;
      src.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      src.start();
    } catch (e) { /* silent without audio */ }
  },
  // A soft click for hotspot use.
  blip: function () {
    if (!this.ctx) return;
    try {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = 660;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.06, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(); o.stop(this.ctx.currentTime + 0.13);
    } catch (e) { /* silent without audio */ }
  }
};
