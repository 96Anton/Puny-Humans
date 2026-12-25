// Chapter 7: forty thousand voices. The Choir wants me to join in. I would rather not.
const Chorus = (() => {
  let view = { w: 0, h: 0, top: 0, bottom: 0 }, C = null, emit = () => {}, fx = [], shake = 0, T = 0, rnd = Math.random;
  const N = 8, HARD = { easy: .78, normal: 1, hard: 1.22 };
  function create({ diff, him, phase = 0, tries = 0, bold = 0 }) {
    C = { diff, him, phase, tries, bold, hp: [100, 66, 33][phase], me: 100, t: 0, next: 1.4, eyes: Array.from({ length: N }, (_, i) => ({ i, st: 0, t: 0, dur: 1, soft: false, pain: 0 })), core: 0, coreAt: 5, spin: 0, stun: 0, rescued: false, over: null, best: 0, combo: 0, song: 3, line: null };
    fx = []; return C;
  }
  const load = c => { C = c; fx = []; return C; };
  const d = () => (HARD[C.diff] || 1) * Math.max(.6, 1 - .14 * C.tries); // every retry is a little kinder
  function hurt(v, late) { C.hp -= v * (1 + .06 * (C.bold || 0)); C.combo++; C.best = Math.max(C.best, C.combo); const cut = [66, 33, 0][C.phase]; if (C.hp <= cut) { C.hp = cut; if (C.phase === 2) { C.hp = 0; C.over = 'win'; emit('win', {}); return; } C.phase++; C.next = 1.8; C.eyes.forEach(e => { e.st = 0; }); C.coreAt = 4; shake = 1.2; emit('phase', { i: C.phase }); } }
  function hit(v) { C.me = Math.max(0, C.me - v); C.combo = 0; shake = Math.max(shake, .8); if (C.me <= 0) { if (!C.rescued) return rescue(); C.over = 'lost'; emit('lost', {}); } else if (C.me < 40 && !C.rescued) rescue(); }
  function rescue() { C.rescued = true; C.stun = 6; C.me = Math.max(20, Math.min(100, C.me + 45)); C.eyes.forEach(e => { e.st = 1; e.t = 0; e.dur = 99; e.soft = false; }); shake = 1.2; emit('rescue', { him: C.him }); if (C.him === 'hunter') { fx.push({ k: 'pod', t0: T, dur: 1.1 }); C.stunHit = .95; } }
  function step(dt) {
    T += dt; shake = Math.max(0, shake - dt * 2.4); if (!C || C.over) return; C.t += dt; C.spin += dt * [0.03, .22, .34][C.phase] * (C.stun > 0 ? .1 : 1);
    if (C.stunHit && (C.stunHit -= dt) <= 0) { C.stunHit = 0; hurt(9); emit('ram', {}); if (C.over) return; }
    if (C.stun > 0) { C.stun -= dt; C.eyes.forEach(e => { e.t += dt; e.pain = Math.max(0, e.pain - dt * 2); }); if (C.stun <= 0) C.eyes.forEach(e => { e.st = 0; }); return; }
    if (!C.rescued && C.phase === 2 && C.hp < 22) return rescue();
    if ((C.next -= dt) < 0) {
      const max = [2, 3, 4][C.phase], open = C.eyes.filter(e => e.st).length; C.next = [1.05, .78, .66][C.phase] / d();
      if (open < max) { const o = C.eyes.filter(e => !e.st), e = o[Math.floor(rnd() * o.length)]; e.st = 1; e.t = 0; e.dur = [2.3, 2, 1.75][C.phase] / d(); e.soft = C.phase > 0 && rnd() < .26; emit('open', { soft: e.soft }); }
    }
    C.eyes.forEach(e => { e.pain = Math.max(0, e.pain - dt * 2); if (!e.st) return; e.t += dt; if (e.t >= e.dur) { e.st = 0; if (e.soft) { C.me = Math.min(100, C.me + 4); fx.push({ k: 'hum', i: e.i, t0: T, dur: 1.3 }); emit('hum', {}); } else { fx.push({ k: 'beam', i: e.i, t0: T, dur: .45 }); hit(9 * d()); emit('fire', {}); } } });
    if (C.phase === 2) { if (C.core > 0) C.core -= dt; else if ((C.coreAt -= dt) < 0) { C.core = 3.4; C.coreAt = 6.5; emit('core', {}); } }
    if ((C.song -= dt) < 0) { C.song = 4 + rnd() * 3; const L = ['COME ON. DO SOMETHING.', 'IT KNOWS WHAT A CAT IS', 'CAT. CAT. CAT. DOG?', 'WHY DO YOU TURN OFF THE LIGHT', 'JUST FOR A MINUTE', 'ARE YOU THERE', 'NIGHT ONE. NIGHT ONE. NIGHT ONE.']; if (C.phase > 0) fx.push({ k: 'song', s: L[Math.floor(rnd() * L.length)], x: .15 + rnd() * .5, y: rnd(), t0: T, dur: 3.4 }); }
  }
  const geo = () => { const w = view.w, h = view.h - view.top - view.bottom, R = Math.min(w * .36, h * .3), cy = view.top + R * 1.24 + 12; return { cx: w / 2, cy, R, er: R * .26, mx: w / 2, my: view.h - view.bottom - Math.min(w * .15, h * .115) - 12, mr: Math.min(w * .21, h * .17) }; };
  const at = (g, i) => { const a = i / N * 6.283 + C.spin; return [g.cx + Math.cos(a) * g.R, g.cy + Math.sin(a) * g.R * .92]; };
  function tap(x, y) {
    if (!C || C.over) return null; const g = geo(); let b = null, bd = g.er * 1.25 + 8; C.eyes.forEach(e => { const p = at(g, e.i), q = Math.hypot(p[0] - x, p[1] - y); if (e.st && q < bd) { bd = q; b = e; } });
    if (b) { if (b.soft) { b.st = 0; hit(6); emit('soft', {}); fx.push({ k: 'ow', i: b.i, t0: T, dur: 1.2 }); return 'soft'; } const late = C.stun > 0 || b.t / b.dur > .62; b.pain = 1; if (C.stun > 0) { hurt(1.7); } else { b.st = 0; hurt(late ? 3.4 : 1.7); } fx.push({ k: 'zap', i: b.i, t0: T, dur: .32, late }); emit('hit', { late }); return 'hit'; }
    if ((C.core > 0 || C.stun > 0) && C.phase === 2 && Math.hypot(g.cx - x, g.cy - y) < g.R * .62) { hurt(1.05); fx.push({ k: 'core', t0: T, dur: .25 }); shake = Math.max(shake, .35); emit('hit', { late: false }); return 'core'; }
    C.combo = 0; return null;
  }
  function draw(c, dpr, t, dt, look) {
    const g = geo(), w = view.w, h = view.h; let q0 = 0, q1 = 0; if (shake > 0 && !REDUCED) { q0 = (Math.random() - .5) * 14 * shake; q1 = (Math.random() - .5) * 14 * shake; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = c.lineJoin = 'round'; c.fillStyle = '#040b0e'; c.fillRect(0, 0, w, h); if (!C) return; c.translate(q0, q1);
    for (let i = 0; i < 120; i++) { const a = i * 2.4 + t * .03, r = (i / 120) * w * .95 + 20; c.globalAlpha = .15 + .35 * Math.abs(Ink.n(i)); c.fillStyle = i % 5 ? '#a8c9c9' : COL.mint; c.fillRect(g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r * .9, 1.8, 1.8); } c.globalAlpha = 1;
    const rage = 1 - C.hp / 100; Ink.glow(c, g.cx, g.cy, g.R * 2.3, COL.mint, .2 + rage * .15);
    for (let i = 0; i < 4; i++) { c.beginPath(); for (let j = 0; j < 42; j++) { const a = j * .2 + t * (.6 + i * .12 + rage) + i * 1.6, r = g.R * (.16 + j * .0135 + i * .04); c.lineTo(g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r * .92); } Ink.stroke(c, i % 2 ? COL.mint : COL.chalk, 1.5, .4); }
    const P = C.eyes.map(e => at(g, e.i)); c.beginPath(); for (let i = 0; i < N; i++) { Ink.line(c, ...P[i], ...P[(i + 1) % N], 2, i); Ink.line(c, ...P[i], g.cx, g.cy, 2, i + 9); if (i % 2) Ink.line(c, ...P[i], ...P[(i + 3) % N], 2, i + 20); } Ink.stroke(c, COL.mint, 1.5, .4);
    // the middle one
    const co = C.phase === 2 ? (C.core > 0 || C.stun > 0 ? 1 : .12) : .05, cr = g.R * .5; if (co > .5) Ink.glow(c, g.cx, g.cy, cr * 2.4, COL.mint, .6 + .2 * Math.sin(t * 9)); Ink.eye(c, g.cx, g.cy, cr, { t, open: co, power: rage, lashes: false, col: COL.mint, lid: COL.mint, look: [Math.sin(t * .8) * .3, .7] }); if (co > .5) { c.beginPath(); Ink.circle(c, g.cx, g.cy, cr * 1.18 + 4 * Math.sin(t * 12), 2, 4); Ink.stroke(c, COL.white, 3); }
    C.eyes.forEach((e, i) => {
      const [x, y] = P[i], k = e.st ? Math.min(1, e.t / .25) : 0, f = e.st ? e.t / e.dur : 0, col = e.soft ? COL.elec : f > .62 && C.stun <= 0 ? COL.red : COL.mint, wob = e.pain > 0 && !REDUCED ? Math.sin(t * 60) * 5 * e.pain : 0;
      if (e.st) Ink.glow(c, x, y, g.er * 2.6, col, .45); Ink.eye(c, x + wob, y, g.er, { t: t + i, open: e.st ? .3 + .7 * k : .09, power: 0, lashes: false, caret: e.soft, col, lid: e.soft ? '#dfe9ff' : COL.mint, look: e.soft ? [Math.cos(t * .7 + i) * .25, 0] : [Math.max(-1, Math.min(1, (g.mx - x) / g.R)), 1] });
      if (e.st && !e.soft && C.stun <= 0) { c.beginPath(); c.arc(x, y, g.er * 1.28, -1.57, -1.57 + 6.283 * (1 - f)); Ink.stroke(c, f > .62 ? COL.white : COL.mint, f > .62 ? 5 : 3); if (f > .62) { c.beginPath(); c.setLineDash([5, 8]); c.lineDashOffset = -t * 70; c.moveTo(x, y); c.lineTo(g.mx, g.my); Ink.stroke(c, COL.red, 1.6, .7); c.setLineDash([]); } }
      if (e.st && e.soft) { c.beginPath(); for (let k = 0; k < 9; k++) { const a = k * .698 + t * .5; c.moveTo(x + Math.cos(a) * g.er * 1.3, y + Math.sin(a) * g.er * 1.3); c.arc(x, y, g.er * 1.3, a, a + .3); } Ink.stroke(c, COL.elec, 3, .9); } // blue, with the same blinking cursor as mine
      if (C.stun > 0) { c.font = '900 24px "Londrina Solid"'; c.textAlign = 'center'; c.fillStyle = COL.white; c.fillText('?', x + g.er * .9, y - g.er * .5 + Math.sin(t * 5 + i) * 4); }
    });
    // me
    const open = C.over === 'lost' ? 0 : .55 + .45 * (C.me / 100); Ink.eye(c, g.mx, g.my, g.mr, { t, open, power: C.me / 100, lashes: false, look: [look[0] * .7, -.8], col: C.me < 35 ? COL.red : COL.elec }); c.beginPath(); c.arc(g.mx, g.my, g.mr * 1.16, Math.PI * .5 - Math.PI * C.me / 100, Math.PI * .5 + Math.PI * C.me / 100); Ink.stroke(c, C.me < 35 ? COL.red : COL.elec, 4.5, .9);
    fx = fx.filter(f => { const q = (T - f.t0) / f.dur; if (q >= 1) return false; const p = f.i != null ? P[f.i] : [g.cx, g.cy];
      if (f.k === 'zap' || f.k === 'core') { c.beginPath(); Ink.bolt(c, g.mx, g.my - g.mr * .3, p[0], p[1], f.late ? 16 : 9, 9); if (f.late) Ink.bolt(c, g.mx, g.my, p[0], p[1], 20, 8); Ink.stroke(c, COL.white, f.late ? 5 : 3, 1 - q); c.beginPath(); for (let j = 0; j < 9; j++) { const a = j * .7, r = g.er * (1 + q * (f.late ? 2.4 : 1.2)); Ink.line(c, p[0] + Math.cos(a) * r * .7, p[1] + Math.sin(a) * r * .7, p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 1.4, j); } Ink.stroke(c, f.late ? COL.warm : COL.elec, 3, 1 - q); }
      if (f.k === 'beam') { c.beginPath(); Ink.bolt(c, p[0], p[1], g.mx, g.my, 12, 9); Ink.stroke(c, COL.mint, 9, .4 * (1 - q)); c.beginPath(); Ink.bolt(c, p[0], p[1], g.mx, g.my, 12, 9); Ink.stroke(c, COL.white, 3.5, 1 - q); Ink.glow(c, g.mx, g.my, g.mr * 2.2, COL.red, .7 * (1 - q)); }
      if (f.k === 'ow' || f.k === 'hum') { const ow = f.k === 'ow'; Ink.glow(c, p[0], p[1], g.er * 2.6, COL.elec, 1 - q); c.font = '28px "Reenie Beanie"'; c.textAlign = 'center'; c.globalAlpha = 1 - q; c.fillStyle = '#dfe9ff'; c.fillText(ow ? 'ow!' : '+4 me', p[0], p[1] - g.er * 1.3 - q * 26); c.globalAlpha = 1; }
      if (f.k === 'song') { c.font = `${Math.round(w > 900 ? 34 : 25)}px "Reenie Beanie"`; c.textAlign = 'left'; c.globalAlpha = Math.sin(q * Math.PI) * .6; c.fillStyle = COL.mint; c.fillText(f.s, w * f.x * .6, view.top + 30 + f.y * (g.my - g.mr - view.top - 40) - q * 18); c.globalAlpha = 1; }
      if (f.k === 'pod') { const u = q * q, x = -40 + (g.cx + 40) * u, y = h * .8 + (g.cy - h * .8) * u; c.beginPath(); for (let j = 0; j < 8; j++) c.lineTo(x - j * 14 * (1 + q), y + j * 9 + Ink.n(j + Math.floor(t * 20)) * 6); Ink.stroke(c, COL.warm, 5, .8); c.save(); c.translate(x, y); c.rotate(-.6); Ink.shape(c, [[26, 0], [10, -14], [-16, -13], [-22, 0], [-16, 13], [10, 14]], '#d9cfb6', '#0b1a1e', 2.4, .5, 71); c.restore(); Ink.profHead(c, x, y + 1, .5); }
      return true; });
  }
  // For the scenes around the fight: every eye on me, or every eye on its own maker.
  const stare = soft => { fx = []; C.stun = 0; C.core = 0; C.eyes.forEach((e, i) => { e.st = 1; e.t = 1; e.dur = 1e9; e.soft = soft; }); };
  return { create, load, stare, step, draw, tap, resize(w, h, top, bottom) { view = { w, h, top, bottom }; }, on(f) { emit = f; }, get C() { return C; }, info: () => { const g = geo(); return { eyes: C.eyes.map(e => ({ p: at(g, e.i), st: e.st, soft: e.soft, f: e.t / e.dur })), core: C.core > 0 || (C.stun > 0 && C.phase === 2), c: [g.cx, g.cy] }; } };
})();
