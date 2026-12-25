// Chapter 4: the mountain. Turn the wires until the current reaches every lamp. Then the room with the lever.
const Mountain = (() => {
  let view = { w: 0, h: 0, top: 0, bottom: 0 }, M = null, emit = () => {}, spin = [], zap = 0, scene = 'wires', role = 'partner', pulled = 0, leave = 0;
  // Sides: 1 up, 2 right, 4 down, 8 left. A tile is a set of open sides.
  const DX = { 1: 0, 2: 1, 4: 0, 8: -1 }, DY = { 1: -1, 2: 0, 4: 1, 8: 0 }, OPP = { 1: 4, 2: 8, 4: 1, 8: 2 }, SIDES = [1, 2, 4, 8], rot = m => ((m << 1) | (m >> 3)) & 15, rnd = Math.random;
  function create(lvl, r, extra = 0) {
    const L = MOUNTAIN.levels[lvl], { cols, rows } = L, at = (x, y) => y * cols + x; role = r; scene = 'wires';
    // Grow a tree of wire from the top until it covers the lamps, so a solution always exists.
    const sx = Math.floor(cols / 2), m = Array(cols * rows).fill(0), seen = new Set([at(sx, 0)]), par = {};
    const lamps = []; const slots = [...Array(cols).keys()].sort(() => rnd() - .5).slice(0, L.lamps).sort((a, b) => a - b);
    const q = [[sx, 0]]; while (q.length) { const k = rnd() < .72 ? q.length - 1 : Math.floor(rnd() * q.length), [x, y] = q[k], opts = SIDES.filter(d => { const X = x + DX[d], Y = y + DY[d]; return X >= 0 && Y >= 0 && X < cols && Y < rows && !seen.has(at(X, Y)); }); if (!opts.length) { q.splice(k, 1); continue; } const d = opts[Math.floor(rnd() * opts.length)], X = x + DX[d], Y = y + DY[d]; seen.add(at(X, Y)); par[at(X, Y)] = [at(x, y), d]; q.push([X, Y]); }
    m[at(sx, 0)] |= 1; slots.forEach(x => { let c = at(x, rows - 1); m[c] |= 4; lamps.push(c); while (par[c]) { const [p, d] = par[c]; m[c] |= OPP[d]; m[p] |= d; c = p; } });
    const need = m.map(v => v > 0), goal = m.slice(); // the rest is junk wire
    for (let i = 0; i < m.length; i++) if (!m[i]) { goal[i] = m[i] = rnd() < .25 ? 0 : [3, 5, 3, 5, 7][Math.floor(rnd() * 5)]; }
    const start = m.map((v, i) => { let k = 1 + Math.floor(rnd() * 3), o = v; while (k--) o = rot(o); return need[i] && o === v ? rot(o) : o; });
    M = { lvl, cols, rows, src: at(sx, 0), lamps, goal, need, m: start, left: L.secs + extra, total: L.secs + extra, help: 3, pest: null, next: 8, lock: {}, done: false, turns: 0 };
    spin = start.map(() => 0); flow(); if (M.lit.length === lamps.length) return create(lvl, r, extra); return M;
  }
  const load = (m, r) => { M = m; role = r; scene = 'wires'; spin = M.m.map(() => 0); flow(); return M; };
  function flow() { // which wires carry current
    const on = new Set(), q = []; if (M.m[M.src] & 1) { on.add(M.src); q.push(M.src); }
    while (q.length) { const i = q.pop(), x = i % M.cols, y = Math.floor(i / M.cols); for (const d of SIDES) if (M.m[i] & d) { const X = x + DX[d], Y = y + DY[d], j = Y * M.cols + X; if (X < 0 || Y < 0 || X >= M.cols || Y >= M.rows || on.has(j)) continue; if (M.m[j] & OPP[d]) { on.add(j); q.push(j); } } }
    const was = M.on ? M.on.length : 0; M.on = [...on]; M.lit = M.lamps.filter(i => on.has(i) && M.m[i] & 4); if (M.on.length > was) zap = .35;
  }
  function turn(i, quiet) { if (M.done || !M.m[i]) return false; if (M.lock[i] > 0) { emit('locked', {}); return false; } M.m[i] = rot(M.m[i]); spin[i] = 1; M.turns++; const lit = M.lit.length; flow(); if (!quiet) emit('turn', { lit: M.lit.length > lit }); if (M.lit.length === M.lamps.length) { M.done = true; zap = 1; emit('done', { lvl: M.lvl }); } return true; }
  function help() { // a partner turns one wire the right way
    if (M.done || M.help <= 0) return false; const bad = M.m.map((v, i) => i).filter(i => M.need[i] && M.m[i] !== M.goal[i]); if (!bad.length) return false; const near = bad.sort((a, b) => a - b)[0]; M.help--; let g = 0; while (M.m[near] !== M.goal[near] && g++ < 4) M.m[near] = rot(M.m[near]); spin[near] = 1; M.pest = { i: near, t: 1.4, kind: 'help' }; flow(); emit('helped', {}); if (M.lit.length === M.lamps.length) { M.done = true; zap = 1; emit('done', { lvl: M.lvl }); } return true;
  }
  function step(dt) {
    spin = spin.map(v => Math.max(0, v - dt * 6)); zap = Math.max(0, zap - dt); if (scene === 'lever') { if (pulled > 0) pulled = Math.min(1, pulled + dt * .5); if (leave) leave += dt; return; } if (!M || M.done) return;
    M.left -= dt; for (const k in M.lock) if ((M.lock[k] -= dt) <= 0) delete M.lock[k];
    if (M.left <= 0) { M.done = true; emit('late', { lvl: M.lvl }); return; }
    if (M.pest) { M.pest.t -= dt; if (M.pest.t <= 0) { const p = M.pest; M.pest = null; if (p.kind === 'cut') { let k = 1 + Math.floor(rnd() * 3); while (k--) M.m[p.i] = rot(M.m[p.i]); spin[p.i] = 1; flow(); emit('cut', {}); } } }
    else if (role !== 'partner' && (M.next -= dt) < 0) { M.next = 9 + rnd() * 4; const pool = M.on.filter(i => i !== M.src && M.m[i]); if (pool.length) { const i = pool[Math.floor(rnd() * pool.length)]; if (role === 'rival') { M.pest = { i, t: 2.4, kind: 'cut' }; emit('pest', {}); } else { M.lock[i] = 5; emit('jam', {}); } } }
  }
  const geo = () => { const w = view.w, h = view.h - view.top - view.bottom, s = Math.min((w - 44) / M.cols, (h - 108) / M.rows, 92), gw = s * M.cols; return { s, x: (w - gw) / 2, y: view.top + 40 + Math.max(0, (h - 108 - s * M.rows) / 2) }; };
  function tap(px, py) {
    if (scene !== 'wires' || !M) return; const g = geo(), x = Math.floor((px - g.x) / g.s), y = Math.floor((py - g.y) / g.s); if (x < 0 || y < 0 || x >= M.cols || y >= M.rows) return; const i = y * M.cols + x;
    if (M.pest && M.pest.kind === 'cut' && M.pest.i === i) { M.pest = null; emit('shoo', {}); return; } turn(i);
  }
  function rock(c, t, seed) {
    const w = view.w, h = view.h; c.fillStyle = '#12100f'; c.fillRect(0, 0, w, h); c.beginPath(); for (let i = 0; i < 46; i++) { const x = Math.abs(Ink.n(i * 3 + seed)) * w, y = Math.abs(Ink.n(i * 7 + seed)) * h, r = 14 + Math.abs(Ink.n(i * 5)) * 36; Ink.path(c, [[x - r, y + Ink.n(i) * 9], [x - r * .3, y - r * .3], [x + r * .5, y - r * .1], [x + r, y + r * .3]], 1, i); } Ink.stroke(c, '#d8b48a', 1.3, .15);
  }
  function draw(c, dpr, t, dt, look) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = c.lineJoin = 'round'; rock(c, t, 5); if (scene === 'lever') return lever(c, t, look); if (!M) return;
    const g = geo(), on = new Set(M.on), s = g.s, low = M.left / M.total;
    for (let i = 0; i < M.m.length; i++) {
      const x = g.x + (i % M.cols) * s, y = g.y + Math.floor(i / M.cols) * s, live = on.has(i), cx = x + s / 2, cy = y + s / 2; c.fillStyle = live ? '#12263a' : '#1d1916'; c.fillRect(x + 2, y + 2, s - 4, s - 4); c.beginPath(); Ink.line(c, x + 3, y + 3, x + s - 3, y + 3, 1, i); Ink.line(c, x + s - 3, y + 3, x + s - 3, y + s - 3, 1, i + 3); Ink.line(c, x + s - 3, y + s - 3, x + 3, y + s - 3, 1, i + 6); Ink.line(c, x + 3, y + s - 3, x + 3, y + 3, 1, i + 9); Ink.stroke(c, '#d8b48a', 1, .3); if (!M.m[i]) { c.beginPath(); for (let k = 0; k < 3; k++) Ink.circle(c, cx + Ink.n(i + k) * s * .22, cy + Ink.n(i * 3 + k) * s * .22, s * .1, 1.5, i + k); Ink.stroke(c, '#d8b48a', 1.2, .3); continue; }
      c.save(); c.translate(cx, cy); c.rotate(-spin[i] * Math.PI / 2); const h = s / 2 - 1; const wire = (col, w, a, j) => { c.beginPath(); for (const d of SIDES) if (M.m[i] & d) { if (j) Ink.bolt(c, 0, 0, DX[d] * h, DY[d] * h, j, 4); else Ink.line(c, 0, 0, DX[d] * h, DY[d] * h, .8, i * 5 + d); } Ink.stroke(c, col, w, a); };
      wire('#0a0807', 13, .8); if (live) { wire(COL.elec, 11, .3); wire(COL.elec, 5.5, 1); wire(COL.white, 1.8, 1, 5); } else wire('#8a7a66', 5.5, 1); c.beginPath(); c.arc(0, 0, live ? 6.5 : 5.5, 0, 7); Ink.fill(c, live ? COL.white : '#8a7a66'); c.restore(); if (live) Ink.glow(c, cx, cy, s * .7, COL.elec, .25 + .12 * Math.sin(t * 7 + i));
      if (M.lock[i] > 0) { c.beginPath(); Ink.line(c, x + 8, y + 8, x + s - 8, y + s - 8, 2, i); Ink.line(c, x + s - 8, y + 8, x + 8, y + s - 8, 2, i + 1); Ink.stroke(c, COL.warm, 4); }
    }
    // the cable coming in, and the lamps
    const sx = g.x + (M.src % M.cols + .5) * s; c.beginPath(); Ink.bolt(c, sx, view.top - 10, sx, g.y, 5, 6); Ink.stroke(c, COL.elec, 5); c.beginPath(); Ink.bolt(c, sx, view.top - 10, sx, g.y, 7, 7); Ink.stroke(c, COL.white, 1.6);
    M.lamps.forEach((i, k) => { const x = g.x + (i % M.cols + .5) * s, y = g.y + M.rows * s, lit = M.lit.includes(i); c.beginPath(); Ink.line(c, x, y, x, y + 14, .5, k); Ink.stroke(c, lit ? COL.elec : '#8a7a66', 4); if (lit) Ink.glow(c, x, y + 27, 54, '#ffd48a', .9); if (M.lvl === 1) toaster(c, x, y + 28, lit, t); else { c.beginPath(); Ink.circle(c, x, y + 27, 13, .7, k + 20); Ink.fill(c, lit ? '#fff0c9' : '#2a2420'); Ink.stroke(c, COL.chalk, 2); Ink.box(c, x - 5, y + 12, 10, 6, '#8a7a66', '#0b0a09', 1.4, k); } });
    // candles down the side: the clock
    for (const q of [14, view.w - 14]) { const top = view.top + 26, H = view.h - view.bottom - 14 - top, y = top + H * (1 - low); c.fillStyle = '#efe6cf'; c.fillRect(q - 4, y, 8, H * low); Ink.glow(c, q, y - 6, 24, '#ffd48a', .7); c.beginPath(); Ink.circle(c, q, y - 6, 3.4, 1, 3); Ink.fill(c, '#ffd48a'); }
    if (M.pest) { const x = g.x + (M.pest.i % M.cols + .5) * s, y = g.y + (Math.floor(M.pest.i / M.cols) + 1) * s - 4, cut = M.pest.kind === 'cut'; Ink.walker(c, x - 12, y, s / 108, 1, t, cut ? 'run' : 'stand', { helmet: true, moustache: true }); if (cut) { c.beginPath(); c.arc(x, y - s * .46, s * .52, -1.57, -1.57 + 6.283 * M.pest.t / 2.4); Ink.stroke(c, COL.red, 5); } }
    if (zap > .35) { c.globalAlpha = (zap - .35) * .5; c.fillStyle = COL.white; c.fillRect(0, 0, view.w, view.h); c.globalAlpha = 1; }
  }
  function toaster(c, x, y, lit, t) { c.save(); c.translate(x, y + (lit && !REDUCED ? Math.sin(t * 40) : 0)); Ink.shape(c, [[-17, 11], [-18, -6], [-11, -13], [11, -13], [18, -6], [17, 11]], lit ? '#cf4c3a' : '#3a302a', COL.chalk, 2, .4, 31); Ink.box(c, -9, -20 - (lit ? 6 : 0), 18, 8, '#d9a55c', '#0b0a09', 1.4, 32, .4); c.beginPath(); c.arc(-6, -1, 2, 0, 7); c.arc(6, -1, 2, 0, 7); Ink.fill(c, lit ? COL.white : '#0b0a09'); c.restore(); }
  // ---- the last room ----
  function lever(c, t, look) {
    const w = view.w, base = view.h * (w > 900 ? .62 : .47), s = Math.min(1.7, view.h / 480, w / 300), cx = w / 2, down = pulled * 1.5; c.fillStyle = '#0c0a09'; c.fillRect(0, base, w, view.h); Ink.glow(c, cx, base - 120 * s, 300 * s, '#ffcf82', .34 * (1 - pulled)); c.beginPath(); Ink.line(c, 0, base, w, base, 2, 1); Ink.stroke(c, COL.chalk, 2.4, .8);
    // the lamp I look out of
    const lx = cx - 20 * s; c.beginPath(); Ink.line(c, lx, 0, lx, base - 190 * s, .6, 5); Ink.stroke(c, COL.chalk, 1.8); Ink.eye(c, lx, base - 172 * s, 33 * s, { t, open: 1 - pulled, power: .5 * (1 - pulled), lashes: false, look: [.5, .8] });
    // shelves, tins, signs
    Ink.box(c, cx - 150 * s, base - 128 * s, 62 * s, 6 * s, '#7a5a34', '#0b0a09', 2, 6); for (let i = 0; i < 4; i++) Ink.box(c, cx - 146 * s + i * 14 * s, base - 145 * s, 11 * s, 17 * s, ['#cf4c3a', '#5b8f93', '#d9cfb6', '#b88a55'][i], '#0b0a09', 1.6, 7 + i, .5);
    Ink.box(c, cx - 146 * s, base - 184 * s, 54 * s, 24 * s, '#efe6cf', '#0b0a09', 1.8, 12); c.font = `${10 * s}px "Patrick Hand"`; c.textAlign = 'center'; c.fillStyle = '#1d2a2c'; c.fillText('MIND YOUR HEAD', cx - 119 * s, base - 168 * s, 50 * s);
    // the lever itself
    const X = cx + 58 * s; Ink.shape(c, [[X - 30 * s, base], [X - 24 * s, base - 26 * s], [X + 24 * s, base - 26 * s], [X + 30 * s, base]], '#7a5a34', '#0b0a09', 2.4, .6, 13); c.save(); c.translate(X, base - 24 * s); c.rotate(-.35 + down); Ink.box(c, -6 * s, -104 * s, 12 * s, 106 * s, '#b88a55', '#0b0a09', 2.4, 14); c.beginPath(); for (let i = 0; i < 3; i++) Ink.line(c, -3 * s + i * 3 * s, -96 * s, -3 * s + i * 3 * s, -8 * s, .8, 15 + i); Ink.stroke(c, '#7a5a34', 1.2); c.beginPath(); Ink.circle(c, 0, -108 * s, 13 * s, .8, 18); Ink.fill(c, '#a8322a'); Ink.stroke(c, '#0b0a09', 2.4); c.restore();
    if (role === 'gone') { Ink.box(c, cx - 62 * s, base - 30 * s, 70 * s, 30 * s, '#7a5a34', '#0b0a09', 2, 20); Ink.box(c, cx - 50 * s, base - 56 * s, 44 * s, 26 * s, '#c9bfa6', '#0b0a09', 2, 21); for (const q of [-39, -17]) { c.beginPath(); Ink.circle(c, cx + q * s, base - 44 * s, 7 * s, .5, 22 + q); Ink.fill(c, '#241a18'); c.beginPath(); for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.09; c.moveTo(cx + q * s, base - 44 * s); c.lineTo(cx + q * s + Math.cos(a) * 6 * s, base - 44 * s + Math.sin(a) * 6 * s); } Ink.stroke(c, COL.chalk, 1.4); } }
    else { const o = { helmet: role === 'partner', candle: role === 'partner' && !pulled, moustache: role === 'rival' }; Ink.walker(c, cx - (leave ? leave * 60 * s : 0) + (pulled ? 6 * s : 0), base, 1.05 * s, leave ? -1 : 1, t, pulled ? 'pull' : leave ? 'walk' : 'stand', o); if (role === 'rival' && !leave) { Ink.box(c, cx - 72 * s, base - 17 * s, 30 * s, 17 * s, '#cf4c3a', '#0b0a09', 2, 24); c.beginPath(); Ink.line(c, cx - 72 * s, base - 11 * s, cx - 42 * s, base - 11 * s, .4, 25); Ink.stroke(c, COL.yellow, 2.4); } }
    if (pulled > 0) { c.globalAlpha = Math.min(.8, pulled * .8); c.fillStyle = '#000'; c.fillRect(0, 0, w, view.h); c.globalAlpha = 1; }
  }
  return { create, load, step, draw, tap, turn, help, flow, resize(w, h, top, bottom) { view = { w, h, top, bottom }; }, on(f) { emit = f; }, geo, toLever(r) { scene = 'lever'; role = r; pulled = 0; leave = 0; }, pull() { pulled = .01; }, walkOff() { leave = .01; }, get M() { return M; }, get scene() { return scene; } };
})();
