// audio.js — a tiny WebAudio synth: no audio files, every cue is oscillators
// and filtered noise. Sea wash under everything, a lamp hum once the light
// burns, radio crackle before Aldous speaks, a ship's bell at the ending.

let ac = null;
let humOsc = null;

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function noiseBuffer(a) {
  const buf = a.createBuffer(1, a.sampleRate * 1.2, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

export function cueSea() {
  const a = ctx(); if (!a) return;
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a); src.loop = true;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = a.createGain(); g.gain.value = 0.015;
  const lfo = a.createOscillator(); lfo.frequency.value = 0.09;
  const lg = a.createGain(); lg.gain.value = 0.008;
  lfo.connect(lg); lg.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(a.destination);
  src.start(); lfo.start();
}

export function cueCrackle() {
  const a = ctx(); if (!a) return;
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7;
  const g = a.createGain();
  g.gain.setValueAtTime(0.06, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.35);
  src.connect(f); f.connect(g); g.connect(a.destination);
  src.start(); src.stop(a.currentTime + 0.4);
}

export function cueLampHum(on) {
  const a = ctx(); if (!a) return;
  if (on && !humOsc) {
    humOsc = a.createOscillator(); humOsc.type = 'sawtooth'; humOsc.frequency.value = 118;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
    const g = a.createGain(); g.gain.value = 0.012;
    humOsc.connect(f); f.connect(g); g.connect(a.destination);
    humOsc.start();
  } else if (!on && humOsc) {
    humOsc.stop(); humOsc = null;
  }
}

function tone(freq, at, dur, gain, type = 'sine') {
  const a = ctx(); if (!a) return;
  const o = a.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, a.currentTime + at);
  g.gain.exponentialRampToValueAtTime(gain, a.currentTime + at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + dur);
  o.connect(g); g.connect(a.destination);
  o.start(a.currentTime + at); o.stop(a.currentTime + at + dur + 0.05);
}

export function cueStep() { tone(140 + Math.random() * 30, 0, 0.07, 0.02, 'triangle'); }
export function cuePickup() { tone(660, 0, 0.09, 0.05); tone(990, 0.07, 0.12, 0.05); }
export function cueUnlock() { tone(320, 0, 0.08, 0.06, 'square'); tone(520, 0.09, 0.14, 0.05, 'square'); }
export function cueSignal() { tone(740, 0, 0.16, 0.05); tone(740, 0.3, 0.16, 0.05); tone(740, 0.6, 0.16, 0.05); tone(740, 1.05, 0.42, 0.06); }
export function cueBell() { tone(1244, 0, 0.7, 0.05); tone(1866, 0, 0.5, 0.02); tone(1244, 0.8, 0.7, 0.05); }
export function cueCat() { tone(880, 0, 0.1, 0.03, 'sawtooth'); tone(1174, 0.1, 0.16, 0.03, 'sawtooth'); }
