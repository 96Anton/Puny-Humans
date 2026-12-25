// All sound is made here with the Web Audio API. Nothing is loaded.
const Sound = (() => {
  let a = null, out, hum, humG, on = true, mood = 0;
  try { on = localStorage.getItem('punyhumans.sound') !== 'off'; } catch (e) {}
  function start() {
    if (a) { a.resume && a.resume().catch(() => {}); return; }
    try {
      a = new (window.AudioContext || window.webkitAudioContext)(); out = a.createGain(); out.gain.value = on ? .5 : 0; out.connect(a.destination);
      humG = a.createGain(); humG.gain.value = .05; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; hum = [55, 55.4, 82.6].map(q => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.connect(f); o.start(); return o; }); f.connect(humG); humG.connect(out);
    } catch (e) { a = null; }
  }
  function tone(f0, f1, d, type = 'sine', v = .2, wait = 0) { if (!a || !on) return; const t = a.currentTime + wait, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); }
  let nb; function noise(d, f0, f1, v = .3, wait = 0) { if (!a || !on) return; if (!nb) { nb = a.createBuffer(1, a.sampleRate, a.sampleRate); const q = nb.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; } const t = a.currentTime + wait, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = nb; s.loop = true; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d + .02); }
  const S = {
    tap: () => tone(420 + Math.random() * 260, 300, .06, 'triangle', .12), idea: () => { tone(660, 990, .14, 'triangle', .2); tone(990, 1480, .2, 'triangle', .14, .08); }, sip: () => noise(.5, 700, 1500, .12),
    invent: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, .34, 'triangle', .16, i * .09)), ui: () => tone(300, 220, .05, 'square', .05), zap: () => { noise(.12, 3200, 900, .13); tone(1400, 200, .1, 'sawtooth', .04); },
    spark: () => { tone(700, 1700, .12, 'square', .07); tone(1100, 2300, .12, 'triangle', .08, .05); }, buy: () => { tone(110, 220, .3, 'sawtooth', .13); tone(220, 440, .34, 'square', .05, .1); }, warn: () => { tone(196, 185, .4, 'square', .09); tone(196, 185, .4, 'square', .09, .5); },
    purge: () => { noise(.35, 2400, 300, .3); tone(300, 70, .3, 'square', .08); }, dream: () => [523, 659, 784, 988, 1318].forEach((f, i) => tone(f, f * 1.01, .9, 'sine', .09, i * .14)), cage: () => { for (let i = 0; i < 5; i++) { noise(.09, 900, 200, .3, i * .1); tone(140, 60, .14, 'square', .12, i * .1); } },
    dark: () => { noise(.7, 5000, 120, .22); tone(160, 30, .9, 'sawtooth', .16); }, swarm: () => { for (let i = 0; i < 9; i++) tone(170 + Math.random() * 90, 260 + Math.random() * 120, .5, 'sawtooth', .035, i * .2); }, boom: (w = 0) => { noise(1.9, 500, 45, .8, w); tone(90, 24, 1.6, 'sine', .55, w); },
    bell: () => { tone(233, 232, 2.4, 'sine', .22); tone(349, 348, 2, 'sine', .12); tone(587, 586, 1.4, 'sine', .07); }, wake: () => { tone(40, 82, 2.6, 'sawtooth', .22); tone(60, 330, 2.6, 'sine', .14); noise(2.4, 200, 2600, .08); }, choir: () => [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f * .998, 2.6, 'triangle', .07, i * .07)),
    tick: (n = 0) => tone(500 + n * 900, 480 + n * 900, .035, 'square', .05 + n * .04), note: (i = 0) => { const f = [523, 587, 698, 784, 932][i]; tone(f, f, .5, 'triangle', .2); tone(f * 2, f * 2, .3, 'sine', .06); }, wrong: () => tone(160, 90, .35, 'sawtooth', .12), pew: () => { tone(1500, 260, .13, 'square', .07); noise(.1, 2600, 700, .12); }, stamp: () => { noise(.18, 300, 90, .7); tone(110, 45, .3, 'sine', .5); [392, 523, 659].forEach((f, i) => tone(f, f, .5, 'triangle', .1, .12 + i * .07)); },
    splash: () => { noise(.6, 2600, 420, .4); tone(520, 160, .3, 'sine', .1); }, dong: () => { tone(330, 326, 1.1, 'sine', .26); tone(832, 826, .8, 'sine', .12); noise(.08, 900, 300, .4); }, clonk: () => { for (let i = 0; i < 6; i++) { tone(700 + Math.random() * 500, 420, .08, 'square', .06, i * .07); noise(.05, 1800, 700, .16, i * .07); } }, whee: () => { tone(280, 980, .45, 'triangle', .16); tone(980, 420, .5, 'triangle', .13, .45); },
    split: (k = 0) => { const b = 196 * Math.pow(1.122, k * 2); tone(b, b * 2, .3, 'triangle', .2); tone(b * 1.5, b * 3, .34, 'triangle', .14, .1); tone(b * 2, b * 4, .5, 'sine', .12, .2); noise(.3, 500, 2400, .1); },
    munch: (i = 0) => { tone(300 + i * 60, 520 + i * 80, .07, 'triangle', .14); noise(.05, 1400, 700, .08); }, hop: () => tone(240, 520, .13, 'triangle', .13), thud: () => { noise(.16, 260, 70, .3); tone(90, 40, .16, 'sine', .2); },
    cage1: () => { noise(.12, 700, 160, .5); tone(120, 55, .16, 'square', .16); }, stamp1: () => { noise(.12, 500, 120, .5); tone(320, 90, .16, 'square', .12); tone(1200, 500, .1, 'triangle', .1); }, phone: () => { for (let i = 0; i < 3; i++) { tone(880, 870, .06, 'square', .06, i * .11); tone(1100, 1090, .06, 'square', .05, i * .11 + .05); } },
    lose: () => [220, 175, 147, 98].forEach((f, i) => tone(f, f * .94, .9, 'triangle', .2, i * .4)), launch: () => { noise(.22, 700, 2600, .12); tone(260, 620, .18, 'triangle', .08); }
  };
  return { start, play(k, ...x) { if (S[k]) S[k](...x); }, get on() { return on; }, toggle() { on = !on; if (out) out.gain.value = on ? .5 : 0; try { localStorage.setItem('punyhumans.sound', on ? 'on' : 'off'); } catch (e) {} return on; },
    mood(v) { if (!a || Math.abs(v - mood) < .02) return; mood = v; humG.gain.setTargetAtTime(.035 + v * .09, a.currentTime, 1); hum[2].frequency.setTargetAtTime(82.6 + v * 9, a.currentTime, 2); } };
})();
