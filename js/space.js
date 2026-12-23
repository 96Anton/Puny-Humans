// Chapters 3 and 4 pictures: the listening dishes and the galaxy. Also the dark room where the machine wakes up.
const Awake = (() => {
  let view = { w: 0, h: 0 }, open = 0, want = 0, power = 0, cy = .4, col = COL.elec;
  function draw(c, dpr, t, dt, look) {
    open += (want - open) * Math.min(1, dt * 2.2); power += ((want > .9 ? 1 : .2) - power) * Math.min(1, dt);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#04090b'; c.fillRect(0, 0, view.w, view.h);
    const R = Math.min(view.w * .36, view.h * .26, 270) * (cy < .2 ? .62 : 1);
    Ink.glow(c, view.w / 2, view.h * cy, R * 2.6, col, .12 + power * .16);
    const blink = Math.sin(t * .9) > .992 ? .1 : 1;
    if (open > .02) Ink.eye(c, view.w / 2, view.h * cy, R, { t, open: open * blink, power, look, col });
    else { c.fillStyle = COL.elec; if (Math.floor(t * 1.6) % 2 === 0) c.fillRect(view.w / 2 - 7, view.h * cy - 14, 14, 28); }
  }
  return { draw, resize(w, h) { view = { w, h }; }, set(o, y = .4, k = COL.elec) { want = o; cy = y; col = k; }, reset() { open = want = power = 0; } };
})();

const Signal = (() => {
  // Two short, different games played directly on the sky. mode: 'find' the hum, then 'echo' the pattern.
  let view = { w: 0, h: 0, top: 0, bottom: 0 }, mode = null, emit = () => {}, T = 0, spot = null, src = null, hold = 0, done = false, flash = 0, tick = 0, idle = 0;
  let nodes = [], seq = [], step1 = 0, show = -1, showAt = 0, lit = -1, litT = 0, wrong = 0, round = 0, help = false;
  const ground = () => view.h - view.bottom - 6, hs = () => Math.min(1.25, view.w / 460), skyH = () => ground() - 92 * hs() - view.top;
  const at = p => [18 + p.x * (view.w - 36), view.top + 14 + p.y * (skyH() - 20)];
  function start(m) {
    mode = m; done = false; hold = flash = idle = 0; spot = null; help = false; T = 0;
    if (m === 'find') { src = { x: Math.random() < .5 ? .1 + Math.random() * .22 : .68 + Math.random() * .22, y: .12 + Math.random() * .7 }; }
    if (m === 'echo') { nodes = [[.2, .3], [.5, .12], [.82, .34], [.68, .8], [.28, .76]].map(([x, y]) => ({ x: x + (Math.random() - .5) * .08, y: y + (Math.random() - .5) * .08 })); round = 0; deal(); }
  }
  function deal() { const n = [3, 4][round]; seq = []; while (seq.length < n) { const k = Math.floor(Math.random() * 5); if (k !== seq[seq.length - 1]) seq.push(k); } replay(.9); }
  function replay(wait = .5) { step1 = 0; show = 0; showAt = T + wait; }
  const near = () => { if (!spot) return 0; const p = at(src); return Math.max(0, 1 - Math.hypot(spot[0] - p[0], spot[1] - p[1]) / (view.w * .62)); };
  const locked = () => { if (!spot) return false; const p = at(src); return Math.hypot(spot[0] - p[0], spot[1] - p[1]) < 42; };
  // The finger points; on a phone the listening spot sits a little above it so it stays visible.
  function point(x, y, touch) { if (mode !== 'find' || done) return; spot = [x, y - (touch ? 46 : 0)]; idle = 0; }
  function tap(x, y) {
    if (mode !== 'echo' || done || show >= 0) return;
    const i = nodes.findIndex(n => { const p = at(n); return Math.hypot(p[0] - x, p[1] - y) < 44; }); if (i < 0) return;
    lit = i; litT = .35; idle = 0; emit('note', { i });
    if (i === seq[step1]) { step1++; help = false; if (step1 === seq.length) { round++; if (round === 2) { done = true; flash = 1; emit('done', { mode }); } else { emit('good', {}); deal(); } } }
    else { wrong = .6; help = true; emit('wrong', {}); replay(1); }
  }
  function step(dt) {
    T += dt; idle += dt; flash = Math.max(0, flash - dt); wrong = Math.max(0, wrong - dt); litT = Math.max(0, litT - dt); if (!litT) lit = -1;
    if (mode === 'find' && !done) {
      const n = near(); if (spot && (tick -= dt) < 0) { tick = .5 - n * .43; emit('tick', { n }); }
      hold = locked() ? hold + dt : Math.max(0, hold - dt * 1.5); if (hold > .55) { done = true; flash = 1; spot = at(src); emit('done', { mode }); }
      if (T > 11) help = true;
    }
    if (mode === 'echo' && show >= 0 && T > showAt) { if (show < seq.length) { lit = seq[show]; litT = help ? .5 : .36; emit('note', { i: lit }); show++; showAt = T + (help ? .75 : .55); } else show = -1; }
  }
  function draw(c, dpr, t) {
    const w = view.w, h = view.h, gy = ground(), k = hs();
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = c.lineJoin = 'round'; c.fillStyle = '#060f14'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) { const x = Math.abs(Ink.n(i * 3)) * w, y = Math.abs(Ink.n(i * 7)) * gy; c.globalAlpha = .22 + .5 * Math.abs(Math.sin(t * .7 + i)); c.fillStyle = i % 9 ? COL.chalk : COL.mint; const s = i % 11 ? 1.4 : 2.4; c.fillRect(x, y, s, s); } c.globalAlpha = 1;
    c.beginPath(); for (let i = 0; i < 16; i++) { const x = Math.abs(Ink.n(i * 31)) * w, y = view.top + Math.abs(Ink.n(i * 17)) * skyH(), r = 4 + 3 * Math.abs(Ink.n(i)); Ink.line(c, x - r, y, x + r, y, .6, i); Ink.line(c, x, y - r, x, y + r, .6, i + 40); } Ink.stroke(c, COL.chalk, 1.2, .55);
    // dishes turn towards the place you listen to
    const aim = mode === 'find' && spot ? spot : mode === 'echo' && lit >= 0 ? at(nodes[lit]) : [w / 2 + Math.sin(t * .3) * w * .2, view.top];
    c.beginPath(); c.moveTo(0, h); c.lineTo(0, gy + 6); c.quadraticCurveTo(w / 2, gy - 34, w, gy + 6); c.lineTo(w, h); c.closePath(); Ink.fill(c, '#0c2227'); Ink.stroke(c, COL.chalk, 2);
    [[.17, .8], [.5, 1.25], [.83, .8]].forEach(([fx, s], i) => {
      const X = w * fx, Y = gy - Math.sin(fx * Math.PI) * 18; c.save(); c.translate(X, Y); c.scale(s * k, s * k); c.beginPath(); Ink.line(c, 0, 0, -9, 14, .5, 1 + i); Ink.line(c, 0, 0, 9, 14, .5, 4 + i); Ink.line(c, 0, -22, 0, 4, .5, 8 + i); Ink.stroke(c, COL.chalk, 3); c.translate(0, -26); c.rotate(Math.max(-1.1, Math.min(1.1, Math.atan2(aim[0] - X, Y - aim[1]))));
      c.beginPath(); c.moveTo(-32, -14); c.quadraticCurveTo(0, 26, 32, -14); c.quadraticCurveTo(0, -4, -32, -14); Ink.fill(c, '#1c4046'); Ink.stroke(c, COL.chalk, 2); c.beginPath(); Ink.line(c, 0, 2, 0, -28, .5, 12 + i); Ink.line(c, -18, -6, 0, -28, .5, 13 + i); Ink.line(c, 18, -6, 0, -28, .5, 14 + i); Ink.stroke(c, COL.chalk, 1.4); Ink.glow(c, 0, -28, 12 + 14 * flash, done ? COL.mint : COL.elec, .9); c.restore();
    });
    if (mode === 'find') {
      const n = near(), s = at(src);
      if (spot) {
        const [x, y] = spot, col = n > .8 ? COL.mint : COL.elec;
        c.beginPath(); [.17, .5, .83].forEach(q => { c.moveTo(w * q, gy - 44 * k); c.lineTo(x, y); }); Ink.stroke(c, col, 1.3, .16 + n * .3);
        for (let i = 0; i < 3; i++) { const u = (t * (.6 + n * 2.4) + i / 3) % 1; c.beginPath(); Ink.circle(c, x, y, 14 + u * (34 + n * 26), 1.4, i); Ink.stroke(c, col, 2 + n, (1 - u) * (.3 + n * .7)); }
        c.beginPath(); Ink.circle(c, x, y, 15, 1, 7); Ink.stroke(c, COL.white, 2.2); if (hold > 0) { c.beginPath(); c.arc(x, y, 23, -1.57, -1.57 + 6.283 * Math.min(1, hold / .55)); Ink.stroke(c, COL.mint, 4.5); }
        // the sound itself: noise that turns into a clean wave
        c.beginPath(); const wy = gy - 58 * k; for (let i = 0; i <= 90; i++) { const X = w * i / 90, clean = Math.sin(i * .42 - t * 7) * 20 * n, dirt = (Math.random() - .5) * 26 * (1 - n * n); i ? c.lineTo(X, wy + clean + dirt) : c.moveTo(X, wy + clean + dirt); } Ink.stroke(c, col, 2, .85);
      }
      if (done || help) { Ink.glow(c, s[0], s[1], 46 + 60 * flash, COL.mint, done ? .9 : .35 + .25 * Math.sin(t * 4)); if (done) { c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * .524 + t * .4; c.moveTo(s[0] + Math.cos(a) * 12, s[1] + Math.sin(a) * 12); c.lineTo(s[0] + Math.cos(a) * (26 + 5 * Math.sin(t * 5 + i)), s[1] + Math.sin(a) * (26 + 5 * Math.sin(t * 5 + i))); } Ink.stroke(c, COL.mint, 2.4); } }
    }
    if (mode === 'echo') {
      const P = nodes.map(at), sh = wrong > 0 && !REDUCED ? Math.sin(t * 60) * 7 * wrong : 0;
      c.beginPath(); for (let i = 0; i < 5; i++) Ink.line(c, P[i][0] + sh, P[i][1], P[(i + 1) % 5][0] + sh, P[(i + 1) % 5][1], 2, i); c.setLineDash([3, 6]); Ink.stroke(c, COL.mint, 1.4, .4); c.setLineDash([]);
      if (step1 > 1 || done) { c.beginPath(); const l = done ? seq.length : step1; for (let i = 0; i + 1 < l; i++) Ink.bolt(c, ...P[seq[i]], ...P[seq[i + 1]], 6, 7); Ink.stroke(c, COL.white, 2.2, .9); }
      P.forEach(([x, y], i) => { x += sh; const on = lit === i, tip = help && show < 0 && seq[step1] === i; Ink.glow(c, x, y, on ? 74 : 40, on ? COL.mint : COL.elec, on ? .95 : .35); c.beginPath(); Ink.circle(c, x, y, on ? 27 : 21, 1.3, i); Ink.fill(c, on ? COL.mint : '#0d2b2e'); Ink.stroke(c, wrong > 0 ? COL.red : COL.mint, on ? 3 : 2.2); c.beginPath(); for (let j = 0; j < 3 + i; j++) { const a = j / (3 + i) * 6.283 - 1.57; c.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); } c.closePath(); Ink.stroke(c, on ? '#08171b' : COL.mint, 1.8); if (tip) { c.beginPath(); c.arc(x, y, 31 + 3 * Math.sin(t * 7), 0, 7); Ink.stroke(c, COL.white, 2.6); } });
    }
    if (flash > 0) for (let i = 0; i < 4; i++) { c.beginPath(); Ink.circle(c, w / 2, view.top + skyH() / 2, (1 - flash) * w * .8 + i * 16, 6, i); Ink.stroke(c, COL.mint, 3, flash); }
  }
  return { start, step, draw, point, tap, near, resize(w, h, top, bottom) { view = { w, h, top, bottom }; }, on(g) { emit = g; }, clear() { mode = null; },
    get mode() { return mode; }, get done() { return done; }, info: () => ({ src: src && at(src), nodes: nodes.map(at), seq, step1, showing: show >= 0, round }) };
})();

const GalaxyMap = (() => {
  let view = { w: 0, h: 0, top: 0, bottom: 0 }, sky = null, fx = [], now = 0, shake = 0, trail = [], trailOn = false;
  const OC = [ '#8fa3a3', COL.elec, COL.mint, COL.warm, '#5fc8e8' ];
  const geo = () => { const h = view.h - view.top - view.bottom - 26, s = Math.min((view.w - 30) / 960, 1.5), sy = Math.min(h / 960, s * 1.45, 1.5), sx = Math.min(s, sy * 1.7); return { sx, sy, x: view.w / 2, y: view.top + 15 + h / 2, k: Math.max(.78, Math.min(1.35, Math.min(sx, sy) * 1.75)) }; };
  const P = s => { const g = geo(); return [g.x + (s.x - 500) * g.sx, g.y + (s.y - 500) * g.sy]; };
  function paintSky(dpr) {
    sky = document.createElement('canvas'); sky.width = view.w * dpr; sky.height = view.h * dpr; const c = sky.getContext('2d'), g = geo(); c.scale(dpr, dpr); c.fillStyle = '#050d11'; c.fillRect(0, 0, view.w, view.h);
    Ink.glow(c, g.x, g.y, 420 * g.sy, '#e8c79a', .22); Ink.glow(c, g.x, g.y, 700 * g.sy, '#2a6470', .4);
    for (let i = 0; i < 2600; i++) { const arm = i % 2, u = Math.pow(Math.random(), .7), a = u * 3.9 + arm * Math.PI + (Math.random() - .5) * (.9 - u * .3), r = u * 520 + 26; const x = g.x + Math.cos(a) * r * g.sx + (Math.random() - .5) * 26, y = g.y + Math.sin(a) * r * g.sy + (Math.random() - .5) * 26; c.globalAlpha = .1 + Math.random() * .42; c.strokeStyle = i % 7 ? '#a8c9c9' : i % 3 ? '#e8c79a' : COL.pink; c.lineWidth = .8 + Math.random(); const l = 1 + Math.random() * 7, t = a + 1.45; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); c.stroke(); }
    c.globalAlpha = 1; for (let i = 0; i < 160; i++) { c.globalAlpha = Math.random() * .6; c.fillStyle = COL.chalk; c.fillRect(Math.random() * view.w, Math.random() * view.h, 1.3, 1.3); }
  }
  function pickAt(px, py) { const G = Galaxy.G; let b = -1, bd = 34; G.stars.forEach((s, i) => { const p = P(s), d = Math.hypot(p[0] - px, p[1] - py); if (d < bd) { bd = d; b = i; } }); return b; }
  const fateK = { shepherd: 'c', overseer: 'e', reaper: 'd' };
  // A raider: a small angry moth of a ship, nose first.
  function raider(c, x, y, s, a, t, tough) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); const f = 6 + 3 * Math.sin(t * 30); c.beginPath(); Ink.line(c, -9, 0, -9 - f, 0, 1.5, 3); Ink.stroke(c, COL.warm, 4, .9);
    Ink.shape(c, [[13, 0], [2, -5], [-6, -12], [-4, -3], [-9, 0], [-4, 3], [-6, 12], [2, 5]], tough ? '#6b1f14' : '#3a2410', COL.warm, 1.8, .5, 5); c.beginPath(); c.arc(3, 0, 2, 0, 7); Ink.fill(c, COL.red); c.restore();
  }
  // The Ark: everything the living worlds had left, welded together.
  function ark(c, x, y, s, t, hp) {
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * .6) * .06); c.scale(s, s); Ink.glow(c, 0, 0, 105, COL.red, .35); Ink.glow(c, 0, 8, 60, COL.warm, .5);
    c.beginPath(); for (let i = 0; i < 5; i++) Ink.line(c, -34 + i * 17, 20, -34 + i * 17 + Ink.n(i) * 3, 34 + 5 * Math.sin(t * 20 + i), 1.5, i); Ink.stroke(c, COL.warm, 4);
    Ink.shape(c, [[-62, 4], [-48, -10], [-26, -13], [0, -30], [26, -13], [48, -10], [62, 4], [44, 20], [0, 26], [-44, 20]], hp < .34 ? '#5a1c12' : '#3a2410', COL.warm, 2.6, 1, 21);
    c.beginPath(); Ink.path(c, [[-54, 5], [-20, 0], [20, 0], [54, 5]], .8, 22); Ink.line(c, -26, -13, -22, 22, 1, 23); Ink.line(c, 26, -13, 22, 22, 1, 24); Ink.stroke(c, COL.warm, 1.5, .8); for (let i = 0; i < 9; i++) { c.fillStyle = Ink.n(i + Math.floor(t * 4)) > -.3 ? '#ffe9b8' : '#3a2410'; c.fillRect(-46 + i * 11, 8 + (i % 2) * 5, 4, 4); }
    c.beginPath(); Ink.circle(c, 0, -10, 9, .8, 25); Ink.fill(c, COL.red); Ink.stroke(c, '#ffe9b8', 1.8); if (hp < .67) { c.beginPath(); Ink.bolt(c, -40, -6, -16, 16, 5, 5); if (hp < .34) Ink.bolt(c, 14, -18, 44, 12, 6, 5); Ink.stroke(c, COL.elec, 2); }
    Ink.box(c, -44, -48, 88, 8, '#0d1a1d', COL.white, 1.4, 26, .5); c.fillStyle = COL.red; c.fillRect(-42, -46, 84 * Math.max(0, hp), 4); c.restore();
  }
  function draw(c, dpr, t, dt) {
    now = t; const G = Galaxy.G, g = geo(), k = g.k; if (!sky) paintSky(dpr);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(sky, 0, 0);
    let q0 = 0, q1 = 0; if (shake > 0) { shake -= dt * 1.5; if (!REDUCED) { q0 = (Math.random() - .5) * 12 * shake; q1 = (Math.random() - .5) * 12 * shake; } }
    c.setTransform(dpr, 0, 0, dpr, q0 * dpr, q1 * dpr); c.lineCap = c.lineJoin = 'round';
    // the hole in the middle
    for (let i = 0; i < 4; i++) { c.beginPath(); for (let j = 0; j < 40; j++) { const a = j * .2 + t * (.5 + i * .1) + i * 1.6, r = (8 + j * 1.1 + i * 3) * k; c.lineTo(g.x + Math.cos(a) * r, g.y + Math.sin(a) * r * .8); } Ink.stroke(c, i % 2 ? '#e8c79a' : COL.chalk, 1.4, .35); } c.beginPath(); c.arc(g.x, g.y, 11 * k, 0, 7); Ink.fill(c, '#000');
    const pos = G.stars.map(P), ours = i => G.stars[i].o === 1 || G.stars[i].o === 2;
    c.beginPath(); G.lanes.forEach(([a, b], i) => { if (!ours(a) || !ours(b)) Ink.line(c, ...pos[a], ...pos[b], 2, i); }); c.setLineDash([3, 6]); Ink.stroke(c, COL.chalk, 1.2, .34); c.setLineDash([]);
    [1, 2, 9].forEach(o => { c.beginPath(); let any = 0; G.lanes.forEach(([a, b], i) => { const x = G.stars[a].o, y = G.stars[b].o; if (ours(a) && ours(b) && (o === 9 ? x !== y : x === y && x === o)) { any = 1; Ink.line(c, ...pos[a], ...pos[b], 3, i); } }); if (any) { const col = o === 1 ? COL.elec : o === 2 ? COL.mint : COL.white; Ink.stroke(c, col, 7, .14); Ink.stroke(c, col, o === 9 ? 3 : 1.9, .9); } });
    G.lanes.forEach(([a, b], i) => { const x = G.stars[a].o, y = G.stars[b].o; if (ours(a) && ours(b)) { const u = (t * .7 + i * .37) % 1; Ink.glow(c, pos[a][0] + (pos[b][0] - pos[a][0]) * u, pos[a][1] + (pos[b][1] - pos[a][1]) * u, 8 * k, x === 1 ? COL.elec : COL.mint, .9); } });
    // stars
    const goal = Galaxy.called(), armed = GalaxyMap.armed;
    G.stars.forEach((s, i) => {
      const [x, y] = pos[i], r = (10 + s.size * 2.6) * k, col = OC[s.o];
      if (s.o) Ink.glow(c, x, y, r * 2.5, col, .3 + .1 * Math.sin(t * 3 + i));
      c.beginPath(); Ink.circle(c, x, y, r, 1, i); Ink.fill(c, s.o === 3 ? '#33240f' : s.o === 1 ? '#0e2242' : s.o === 2 ? '#0c2b26' : '#0d1a1d'); Ink.stroke(c, col, s.o ? 2.2 : 1.4, s.o ? 1 : .75);
      if (s.o === 3) { c.beginPath(); c.ellipse(x, y, r * 1.55, r * .42, -.35, 0, 7); Ink.stroke(c, COL.warm, 1.2, .7); const a = t * .9 + i; c.beginPath(); c.arc(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * .7, 2.6 * k, 0, 7); Ink.fill(c, COL.warm); }
      if (s.o === 1 || s.o === 2) { c.beginPath(); c.arc(x, y, r + 3.5, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, s.n / Galaxy.cap(s))); Ink.stroke(c, col, 2, .8); }
      if (s.o === 4) { c.beginPath(); Ink.path(c, [[x - r * .7, y - 2], [x - r * .2, y - 6], [x + r * .2, y + 1], [x + r * .7, y - 3]], .8, 3); Ink.path(c, [[x - r * .6, y + 5], [x, y + 2], [x + r * .6, y + 6]], .8, 4); Ink.stroke(c, '#5fc8e8', 2); Ink.box(c, x - 34, y + r + 5, 68, 14, '#ece6d8', '#0b1a1e', 1.4, 7, .4); c.font = '11px "Patrick Hand"'; c.textAlign = 'center'; c.fillStyle = '#14262a'; c.fillText('DO NOT TOUCH', x, y + r + 16); }
      if (s.was && s.o !== 3) Ink.mark(c, fateK[G.fate], x + r * 1.05, y - r * .95, .55 * k, .3 + i * .07 % 1);
      if (s.o === 0 || s.o === 3) { const p = Galaxy.strength(i); if (p > 0) { const win = p > s.n + 1; c.setLineDash(win ? [] : [3, 5]); c.beginPath(); Ink.circle(c, x, y, r + 7 + (win ? Math.sin(t * 5 + i) * 1.6 : 0), .8, i + 60); Ink.stroke(c, win ? COL.white : COL.elec, win ? 2 : 1.2, win ? .95 : .45); c.setLineDash([]); }
        if (armed) { c.beginPath(); Ink.circle(c, x, y, r + 9 * k + 3 * Math.sin(t * 9), 1.4, i); Ink.stroke(c, COL.warm, 2.4); }
        if (i === goal) { // the Choir has been asked for this one
          c.beginPath(); c.setLineDash([9 * k, 6 * k]); c.lineDashOffset = -t * 26; c.arc(x, y, r + 13 * k, 0, 7); Ink.stroke(c, COL.mint, 3.2); c.setLineDash([]); Ink.glow(c, x, y, r * 3.2, COL.mint, .3 + .15 * Math.sin(t * 6));
        } else if (Galaxy.canCall(i)) { c.beginPath(); for (let j = 0; j < 4; j++) { const a = j * 1.571 + .4; c.moveTo(x + Math.cos(a) * (r + 12 * k), y + Math.sin(a) * (r + 12 * k)); c.arc(x, y, r + 12 * k, a, a + .62); } Ink.stroke(c, COL.mint, 2.2, .85); } }
      c.font = `${Math.round(15 * k)}px "Londrina Solid"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = s.o === 0 ? '#c9d4d2' : COL.white; if (s.o !== 4) c.fillText(Math.floor(s.n), x, y + 1); c.textBaseline = 'alphabetic';
    });
    const tag = (i, s, col) => { c.font = '15px "Patrick Hand"'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#050d11'; const y = pos[i][1] + (pos[i][1] > g.y ? 34 : -26) * k; c.strokeText(s, pos[i][0], y); c.fillStyle = col; c.fillText(s, pos[i][0], y); };
    tag(0, 'Sol', COL.elec); tag(1, 'The Choir', COL.mint);
    // fleets
    G.fleets.forEach(f => { const a = pos[f.a], b = pos[f.b], u = f.p, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, v = Math.max(0, u - .22), col = OC[f.o]; c.beginPath(); Ink.bolt(c, a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, x, y, 5 * k, 5); Ink.stroke(c, col, 2.6); Ink.glow(c, x, y, 15 * k, col); if (f.o === 1 || f.o === 3) { c.font = `${Math.round(13 * k)}px "Londrina Solid"`; c.textAlign = 'center'; c.fillStyle = COL.white; c.fillText(f.n, x, y - 9 * k); } });
    G.ships.forEach(q => { const [x, y] = P(q); raider(c, x, y, k * (q.hp > 1 ? 1.35 : 1.05), (q.a || 0), t, q.hp > 1); c.beginPath(); c.arc(x, y, 19 * k + 2 * Math.sin(t * 8 + q.w), 0, 7); Ink.stroke(c, COL.red, 1.5, .55); });
    G.shots.forEach(q => { if (!G.boss) return; const [x0, y0] = P(G.boss), [x1, y1] = pos[q.to], hot = q.t > .85; c.beginPath(); if (hot) Ink.bolt(c, x0, y0, x1, y1, 7, 9); else { c.setLineDash([6, 8]); c.lineDashOffset = -t * 60; c.moveTo(x0, y0); c.lineTo(x1, y1); } Ink.stroke(c, hot ? COL.warm : COL.red, hot ? 7 : 1.8, hot ? 1 : .75); c.setLineDash([]); if (!hot) { c.beginPath(); Ink.circle(c, x1, y1, 34 * k * (1.7 - q.t), 1.5, 3); Ink.stroke(c, COL.red, 2.4); } });
    if (G.boss) { const [x, y] = P(G.boss); ark(c, x, y, k * 1.25, t, G.boss.hp / G.boss.max); }
    if (trail.length > 1) { c.beginPath(); for (let i = 1; i < trail.length; i++) Ink.bolt(c, trail[i - 1][0], trail[i - 1][1], trail[i][0], trail[i][1], 9, 4); Ink.stroke(c, trailOn ? COL.white : '#5d7f86', trailOn ? 4 : 2, trailOn ? 1 : .6); if (trailOn) trail.forEach((p, i) => { if (i % 3 === 0) Ink.glow(c, p[0], p[1], 34, COL.elec, .5); }); }
    fx = fx.filter(f => { const q = (t - f.t0) / f.dur; if (q >= 1) return false; if (q < 0) return true; const [x, y] = f.at ? P(f.at) : pos[f.i]; if (f.k === 'sun') { Ink.glow(c, x, y, 210 * k * Math.min(1, q * 3), '#fff2d8', 1 - q); for (let j = 0; j < 3; j++) { c.beginPath(); Ink.circle(c, x, y, (30 + 190 * q - j * 18) * k, 5, 7 + j); Ink.stroke(c, j ? COL.red : COL.warm, 5 - j, 1 - q); } c.beginPath(); for (let j = 0; j < 16; j++) { const a = j * .393 + Ink.n(j) * .2; Ink.bolt(c, x + Math.cos(a) * 26 * k, y + Math.sin(a) * 26 * k, x + Math.cos(a) * (60 + 150 * q) * k, y + Math.sin(a) * (60 + 150 * q) * k, 8, 5); } Ink.stroke(c, COL.warm, 2.4, 1 - q); return true; }
      if (f.k === 'shot') { const s0 = pos[f.i]; c.beginPath(); Ink.bolt(c, s0[0], s0[1], P(f.to)[0], P(f.to)[1], 8, 7); Ink.stroke(c, COL.white, 3, 1 - q); return true; } if (f.k === 'text') { c.font = '22px "Reenie Beanie"'; c.textAlign = 'center'; c.globalAlpha = Math.min(1, 2.2 * (1 - q)); c.lineWidth = 4; c.strokeStyle = '#050d11'; c.strokeText(f.s, x, y - 26 - q * 26); c.fillStyle = f.col; c.fillText(f.s, x, y - 26 - q * 26); c.globalAlpha = 1; } else { c.beginPath(); for (let j = 0; j < 10; j++) { const a = j * .628, r0 = (10 + 30 * q) * k, r1 = r0 + 14 * k * (1 - q); Ink.line(c, x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1, 1.5, j); } Ink.circle(c, x, y, (f.r || 44) * q * k, 3, 4); Ink.stroke(c, f.col, 2.6, 1 - q); } return true; });
  }
  return { draw, pickAt, resize(w, h, top, bottom) { view = { w, h, top, bottom }; sky = null; }, burst(i, col, r) { fx.push({ k: 'burst', i, col, r, t0: now, dur: .9 }); }, text(i, s, col) { fx.push({ k: 'text', i, s, col, t0: now, dur: 1.6 }); }, quake(v) { shake = v; }, clear() { fx = []; trail = []; }, sun(i) { fx.push({ k: 'sun', i, t0: now, dur: 1.5 }); }, pop(p, col, r) { fx.push({ k: 'burst', at: { x: p.x, y: p.y }, col, r, t0: now, dur: .7 }); }, shot(i, p) { fx.push({ k: 'shot', i, to: { x: p.x, y: p.y }, t0: now, dur: .28 }); },
    swipe(p, on) { if (!p) { trail = []; return; } trailOn = on; trail.push(p); if (trail.length > 14) trail.shift(); },
    shipAt(px, py) { let b = null, d = 36; Galaxy.G.ships.forEach(q => { const p = P(q), e = Math.hypot(p[0] - px, p[1] - py); if (e < d) { d = e; b = q; } }); return b; },
    bossAt(px, py) { const b = Galaxy.G.boss; if (!b) return false; const p = P(b), k = geo().k; return Math.abs(p[0] - px) < 82 * k && Math.abs(p[1] - py) < 52 * k; } };
})();
