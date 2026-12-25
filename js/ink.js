// The drawing hand: wobbly chalk lines, lightning, the eye, the professor and small glyphs.
// "boil" flips between three drawings of the same line several times a second, like hand-made animation.
const COL = { bg: '#08171b', land: '#112b31', chalk: '#ece6d8', elec: '#8fb4ff', white: '#eef3ff', warm: '#f0b866',
  pink: '#ff9dc0', yellow: '#f4cf45', red: '#ff5238', mint: '#9fe3cf', char: '#1b0f0f' };
const FATE_COL = { c: COL.pink, e: COL.yellow, d: COL.red };
const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const Ink = (() => {
  const T = new Float32Array(2048);
  let sd = 7;
  for (let i = 0; i < 2048; i++) { sd = (sd * 16807) % 2147483647; T[i] = sd / 2147483647 * 2 - 1; }
  const n = i => T[((i % 2048) + 2048) & 2047];
  let boil = 0;
  const setBoil = t => { boil = REDUCED ? 0 : Math.floor(t * 7) % 3; };

  // Adds a wobbly line to the current path.
  function line(c, x1, y1, x2, y2, amp = 1, seed = 0) {
    const s = seed * 13 + boil * 101, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    const px = -dy / L, py = dx / L, a = n(s) * amp, b = n(s + 1) * amp;
    c.moveTo(x1 + n(s + 2) * amp * .5, y1 + n(s + 3) * amp * .5);
    c.bezierCurveTo(x1 + dx * .33 + px * a, y1 + dy * .33 + py * a, x1 + dx * .66 + px * b, y1 + dy * .66 + py * b, x2 + n(s + 4) * amp * .5, y2 + n(s + 5) * amp * .5);
  }
  // Smooth wobbly path through points [[x, y], ...].
  function path(c, pts, amp = 1, seed = 0, close = false) {
    const s = seed * 17 + boil * 77, q = pts.map((p, i) => [p[0] + n(s + i * 2) * amp, p[1] + n(s + i * 2 + 1) * amp]);
    if (close) {
      const l = q.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let p = m(q[l - 1], q[0]); c.moveTo(p[0], p[1]);
      for (let i = 0; i < l; i++) { p = m(q[i], q[(i + 1) % l]); c.quadraticCurveTo(q[i][0], q[i][1], p[0], p[1]); }
      c.closePath();
    } else {
      c.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < q.length - 1; i++) c.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
      c.lineTo(q[q.length - 1][0], q[q.length - 1][1]);
    }
  }
  function circle(c, x, y, r, amp = 1, seed = 0, a0 = 0, a1 = Math.PI * 2 + .25) {
    const k = Math.max(7, r > 60 ? Math.min(90, Math.round(r / 6) + 18) : Math.min(30, Math.round(r / 2) + 11)), s = seed * 23 + boil * 59;
    for (let i = 0; i <= k; i++) {
      const a = a0 + (a1 - a0) * i / k, rr = r + n(s + i) * amp;
      const X = x + Math.cos(a) * rr, Y = y + Math.sin(a) * rr;
      i ? c.lineTo(X, Y) : c.moveTo(X, Y);
    }
  }
  // Lightning between two points. A new shape every call.
  function bolt(c, x1, y1, x2, y2, amp = 6, k = 6) {
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, px = -(y2 - y1) / L, py = (x2 - x1) / L;
    c.moveTo(x1, y1);
    for (let i = 1; i < k; i++) { const f = i / k, a = (Math.random() - .5) * 2 * amp; c.lineTo(x1 + (x2 - x1) * f + px * a, y1 + (y2 - y1) * f + py * a); }
    c.lineTo(x2, y2);
  }
  function stroke(c, col, w, a = 1) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = a; c.stroke(); c.globalAlpha = 1; }
  function fill(c, col, a = 1) { c.fillStyle = col; c.globalAlpha = a; c.fill(); c.globalAlpha = 1; }
  // Filled shape with a chalk outline.
  function shape(c, pts, col, out = COL.chalk, w = 1.6, amp = .8, seed = 1) {
    c.beginPath(); path(c, pts, amp, seed, true); if (col) fill(c, col); if (out) stroke(c, out, w);
  }
  function box(c, x, y, w, h, col, out = COL.chalk, lw = 1.6, seed = 1, amp = 1) {
    if (col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
    if (!out) return;
    c.beginPath(); line(c, x - 1, y, x + w + 1, y, amp, seed); line(c, x + w, y - 1, x + w, y + h + 1, amp, seed + 1);
    line(c, x + w + 1, y + h, x - 1, y + h, amp, seed + 2); line(c, x, y + h + 1, x, y - 1, amp, seed + 3); stroke(c, out, lw);
  }
  function hatch(c, x, y, w, h, step, seed = 0, slope = .6) {
    let i = 0;
    for (let d = -h * slope; d < w; d += step) {
      const a = Math.max(0, -d / slope), b = Math.min(h, (w - d) / slope);
      if (b > a) line(c, x + d + a * slope, y + h - a, x + d + b * slope, y + h - b, 1, seed + i++);
    }
  }
  const glows = {};
  function glow(c, x, y, r, col, a = 1) {
    if (!glows[col]) {
      const g = document.createElement('canvas'); g.width = g.height = 64;
      const k = g.getContext('2d'), q = k.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, col); q.addColorStop(.25, col + '88'); q.addColorStop(1, col + '00');
      k.fillStyle = q; k.fillRect(0, 0, 64, 64); glows[col] = g;
    }
    c.globalAlpha = a; c.drawImage(glows[col], x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
  }

  // The machine's eye. open 0..1, look [-1..1, -1..1], power 0..1 adds rays and cable lashes.
  function eye(c, x, y, R, o = {}) {
    const { open = 1, look = [0, 0], power = .5, col = COL.elec, t = 0, lashes = true, lid = COL.chalk, bg = '#050d10', caret = true, pupil = 1 } = o;
    const h = R * .62 * open, up = [], lo = [];
    for (let i = 0; i <= 8; i++) { const f = i / 8, s = Math.sin(f * Math.PI); up.push([x - R + 2 * R * f, y - h * Math.pow(s, .8)]); lo.push([x - R + 2 * R * f, y + h * .82 * Math.pow(s, .85)]); }
    const lw = Math.max(1.2, R * .022);
    c.lineCap = c.lineJoin = 'round';
    if (lashes) {
      const k = 9;
      for (let i = 0; i < k; i++) {
        const f = (i + .5) / k, bx = x - R + 2 * R * f, by = y - h * Math.pow(Math.sin(f * Math.PI), .8), dx = (f - .5) * 1.7, L = R * (.34 + .16 * n(i * 5)) * (.5 + power * .8);
        const ex = bx + dx * L, ey = by - L * (.5 + .5 * Math.sin(f * Math.PI));
        c.beginPath(); path(c, [[bx, by], [bx + dx * L * .2, by - L * .45], [ex, ey]], R * .012, 40 + i); stroke(c, lid, lw * .8, .8);
        c.beginPath(); circle(c, ex, ey, R * .022, .4, 60 + i); fill(c, col);
        if (power > .3) { const q = (t * .7 + i * .37) % 1; glow(c, bx + (ex - bx) * q, by + (ey - by) * q, R * .08, col, .8 * (1 - q)); }
      }
    }
    c.save();
    c.beginPath(); path(c, up.concat(lo.slice().reverse()), 0, 1, true); c.fillStyle = bg; c.fill(); c.clip();
    if (open > .04) {
      const ir = R * .46, ix = x + look[0] * R * .3, iy = y + look[1] * R * .16 - h * .02;
      glow(c, ix, iy, ir * 2.1, col, .28 + power * .3);
      c.beginPath();
      const rays = 46;
      for (let i = 0; i < rays; i++) {
        const a = i / rays * Math.PI * 2 + n(i) * .05, r1 = ir * (.5 + .08 * n(i + boil * 31)), r2 = ir * (.86 + .12 * n(i * 3 + boil * 17));
        c.moveTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1); c.lineTo(ix + Math.cos(a) * r2, iy + Math.sin(a) * r2);
      }
      stroke(c, col, lw * .8, .9);
      for (const [q, w, a] of [[1, 1.3, 1], [.95, .7, .6], [.47, 1, .9]]) { c.beginPath(); circle(c, ix, iy, ir * q, R * .012, q * 10); stroke(c, col, lw * w, a); }
      c.beginPath(); circle(c, ix, iy, ir * .44 * pupil, R * .01, 5); fill(c, '#02070a');
      if (caret && (Math.floor(t * 1.6) % 2 === 0 || REDUCED)) { c.fillStyle = COL.white; c.fillRect(ix - ir * .1, iy - ir * .19, ir * .2, ir * .38); }
      if (power > .6 && !REDUCED && Math.random() < .3) { const a = Math.random() * 6.28; c.beginPath(); bolt(c, ix, iy, ix + Math.cos(a) * ir, iy + Math.sin(a) * ir, R * .05, 5); stroke(c, COL.white, lw * .8); }
    }
    c.restore();
    c.beginPath(); path(c, up, R * .012, 2); path(c, lo, R * .012, 3); stroke(c, lid, lw * 1.5);
    c.beginPath(); path(c, up.map(p => [p[0], p[1] - R * .035]), R * .025, 4); stroke(c, lid, lw * .7, .55);
  }

  // Professor Wren, facing right. (x, y) is where his feet or stool meet the floor; s = 1 is about 150 px tall.
  function professor(c, x, y, s, pose = 'type', t = 0) {
    c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
    const coat = '#e6dfcd', skin = '#e9b48d', ink = '#0b1a1e', trou = '#31464a', hair = '#f7f3ea';
    const sleep = pose === 'sleep', bob = sleep ? Math.sin(t * 1.4) * 1 : Math.sin(t * 2.2) * .8, stand = pose === 'cheer' || pose === 'stare';
    const o = (pts, col, seed, w = 2) => shape(c, pts, col, ink, w, .5, seed);
    const sy = stand ? -62 : -46; // hip height
    if (!stand) { // stool
      c.beginPath(); line(c, -4, -40, -14, 0, .6, 70); line(c, 6, -40, 14, 0, .6, 71); line(c, -10, -16, 11, -16, .6, 72); stroke(c, '#c98f55', 3.4);
      o([[-18, -44], [16, -44], [16, -38], [-18, -38]], '#c98f55', 73);
      o([[-8, -50], [28, -50], [32, -40], [30, -6], [20, -6], [19, -36], [-8, -36]], trou, 74);
      o([[18, -8], [38, -7], [39, 0], [18, 0]], '#241a18', 75);
    } else {
      o([[-12, -64], [0, -64], [-1, -4], [-12, -4]], trou, 74); o([[2, -64], [14, -64], [14, -4], [3, -4]], trou, 76);
      o([[-14, -7], [4, -6], [4, 0], [-14, 0]], '#241a18', 75); o([[2, -7], [20, -6], [20, 0], [2, 0]], '#241a18', 77);
    }
    c.save(); c.translate(0, sy); if (sleep) { c.translate(8, 2); c.rotate(.62); }
    // coat
    o([[-15, 14 + (stand ? 14 : 0)], [-19, -14], [-13, -44], [4, -49], [17, -42], [18, -14], [19, 8 + (stand ? 18 : 0)], [4, 12 + (stand ? 16 : 0)]], coat, 78);
    c.beginPath(); path(c, [[8, -46], [12, -26], [9, 8]], .5, 79); stroke(c, ink, 1.4, .6);
    o([[5, -47], [12, -44], [10, -26], [7, -28]], '#a8322a', 80, 1.4);
    // head
    c.save(); c.translate(6, -64 + bob);
    if (pose === 'stare') c.rotate(-.12);
    const tuft = [[-14, 6], [-25, 2], [-19, -4], [-29, -11], [-18, -13], [-23, -24], [-11, -20], [-8, -30], [1, -21], [9, -27], [10, -17], [4, -14], [-6, -8]];
    o(tuft, hair, 81, 1.8);
    o([[-11, -10], [-4, -17], [8, -16], [15, -8], [15, 4], [10, 13], [0, 16], [-9, 10], [-12, 0]], skin, 82);
    o([[14, -4], [23, 1], [21, 5], [14, 5]], '#dd9c74', 83, 1.6);
    c.beginPath(); circle(c, 8, -4, 6, .3, 84); fill(c, sleep ? skin : '#dff1f3'); stroke(c, ink, 1.8);
    c.beginPath(); line(c, 2, -4, -11, -6, .3, 85); stroke(c, ink, 1.4);
    if (sleep) { c.beginPath(); c.arc(8, -5, 3.4, .2, Math.PI - .2); stroke(c, ink, 1.5); }
    else { c.beginPath(); c.arc(9.5 + (pose === 'stare' ? 1.5 : 0), -4 + (Math.floor(t * .5) % 5 === 0 && t % 2 < .15 ? 0 : 0), pose === 'stare' ? 1.4 : 2, 0, 7); fill(c, ink); }
    o([[6, 6], [14, 4], [21, 8], [14, 9], [9, 12], [4, 9]], hair, 86, 1.5);
    if (pose === 'cheer') { c.beginPath(); c.arc(11, 11, 2.6, 0, 7); fill(c, '#5b1f1a'); }
    c.restore();
    // arms
    const arm = (a, b, d, seed) => { c.beginPath(); path(c, [a, b, d], .4, seed); stroke(c, ink, 13.5); c.beginPath(); path(c, [a, b, d], .4, seed); stroke(c, coat, 10); c.beginPath(); c.arc(d[0], d[1], 5, 0, 7); fill(c, skin); stroke(c, ink, 1.6); };
    if (pose === 'cheer') { arm([-6, -36], [-20, -56], [-16, -82 + bob * 2], 87); arm([8, -36], [26, -54], [24, -82 - bob * 2], 88); }
    else if (pose === 'stare') arm([2, -34], [6, -14], [10, 8], 87);
    else if (sleep) arm([0, -34], [16, -26], [30, -40], 87);
    else if (pose === 'sip') { arm([2, -34], [18, -22], [24, -46 + bob], 87); mug(c, 26, -46 + bob, .7); }
    else { const k = REDUCED ? 0 : Math.sin(t * 17) * 2.4; arm([2, -34], [12, -14], [38, -17 + k], 87); arm([-4, -33], [4, -10], [32, -13 - k], 88); }
    c.restore();
    if (sleep) { c.font = '22px "Reenie Beanie"'; c.fillStyle = COL.chalk; for (let i = 0; i < 3; i++) { const q = (t * .3 + i / 3) % 1; c.globalAlpha = 1 - q; c.fillText('z', 40 + q * 26 + i * 3, -92 - q * 46); } c.globalAlpha = 1; }
    c.restore();
  }
  function mug(c, x, y, s = 1, col = '#cf4c3a') {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath(); circle(c, 9, -7, 5, .3, 90); stroke(c, col, 3); box(c, -8, -15, 16, 16, col, '#0b1a1e', 1.6, 91, .5); c.restore();
  }
  // Professor Wren on his feet, about 100 px tall at s = 1. mode: walk, run, hide, stun, stand, pull. Facing dir (1 right, -1 left).
  function walker(c, x, y, s, dir, t, mode = 'walk', o = {}) {
    c.save(); c.translate(x, y); c.scale(s * dir, s); c.lineCap = c.lineJoin = 'round';
    const ink = '#0b1a1e', coat = '#e6dfcd', run = mode === 'run', go = run || mode === 'walk', v = go && !REDUCED ? Math.sin(t * (run ? 17 : 10)) : 0, crouch = mode === 'hide' ? 16 : 0, lean = run ? .22 : mode === 'stun' ? -.35 : 0;
    const leg = (a, col) => { c.beginPath(); c.moveTo(0, -34 + crouch); c.quadraticCurveTo(a * 9 + 3, -18, a * 15, 0); stroke(c, ink, 10.5); c.beginPath(); c.moveTo(0, -34 + crouch); c.quadraticCurveTo(a * 9 + 3, -18, a * 15, 0); stroke(c, col, 7.5); c.beginPath(); line(c, a * 15 - 2, -1, a * 15 + 8, -1, .3, 3); stroke(c, '#241a18', 5); };
    leg(-v || -.35, '#28393d'); leg(v || .35, '#31464a');
    c.translate(0, -34 + crouch + Math.abs(v) * -2); c.rotate(lean);
    if (o.cable) { c.beginPath(); c.moveTo(-4, -20); c.bezierCurveTo(-26, 6, -44, 20, -78, 32); stroke(c, COL.elec, 3); }
    shape(c, [[-10, 12], [-13, -10], [-8, -31], [4, -34], [12, -28], [12, -8], [14, 9], [2, 13]], coat, ink, 2, .5, 78);
    shape(c, [[4, -31], [9, -29], [8, -15], [5, -17]], '#a8322a', ink, 1.3, .3, 80);
    const arm = (a, b, d) => { c.beginPath(); path(c, [a, b, d], .3, 87); stroke(c, ink, 9.5); c.beginPath(); path(c, [a, b, d], .3, 87); stroke(c, coat, 7); c.beginPath(); c.arc(d[0], d[1], 3.8, 0, 7); fill(c, '#e9b48d'); stroke(c, ink, 1.4); };
    if (mode === 'pull') arm([0, -25], [14, -28], [26, -36]); else if (o.candle) { arm([0, -25], [10, -16], [20, -24]); c.beginPath(); line(c, 20, -26, 20, -36, .2, 5); stroke(c, '#f7f3ea', 4); glow(c, 20, -42, 26, '#ffd48a', .8); c.beginPath(); circle(c, 20, -41, 2.6, .8, 6); fill(c, '#ffd48a'); } else if (run) arm([0, -25], [8, -14], [16, -20 - v * 5]); else arm([0, -25], [4, -12], [5 + v * 6, -2]);
    if (o.tin) { box(c, 8, -22 - (run ? v * 3 : 0), 17, 12, '#cf4c3a', ink, 1.5, 92, .4); c.beginPath(); line(c, 8, -18, 25, -18, .3, 93); stroke(c, '#f4cf45', 2); }
    c.save(); c.translate(4, -46); if (mode === 'stun') c.rotate(-.25); profHead(c, 0, 0, .78, mode === 'stun', o.moustache);
    if (o.helmet) { shape(c, [[-15, -8], [-12, -22], [2, -27], [15, -21], [18, -8]], '#f4cf45', ink, 1.8, .4, 95); c.beginPath(); c.arc(14, -15, 3.4, 0, 7); fill(c, '#fff6d8'); } c.restore();
    if (mode === 'stun') { c.beginPath(); for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.57, X = 4 + Math.cos(a) * 20, Y = -74 + Math.sin(a) * 6; c.moveTo(X - 3, Y); c.lineTo(X + 3, Y); c.moveTo(X, Y - 3); c.lineTo(X, Y + 3); } stroke(c, COL.yellow, 1.8); }
    c.restore();
  }
  // People who are in the way. kind: guard, cleaner, dean, vacuum.
  function extra(c, x, y, s, kind, dir, t, moving) {
    c.save(); c.translate(x, y); c.scale(s * dir, s); c.lineCap = c.lineJoin = 'round'; const ink = '#0b1a1e', v = moving && !REDUCED ? Math.sin(t * 8) : 0;
    if (kind === 'vacuum') { shape(c, [[-19, -3], [-17, -12], [0, -16], [17, -12], [19, -3]], '#4b5f66', ink, 2, .4, 11); c.beginPath(); c.arc(10, -9, 3.4, 0, 7); fill(c, COL.red); c.beginPath(); line(c, -18, -2, 18, -2, .4, 12); stroke(c, COL.chalk, 2); c.beginPath(); line(c, 4, -17, 9, -21, .3, 13); line(c, 13, -21, 17, -17, .3, 14); stroke(c, ink, 2.4); c.restore(); return; }
    const body = { guard: '#2f4a78', cleaner: '#5b8f6a', dean: '#4a3550' }[kind], leg = a => { c.beginPath(); line(c, 0, -32, a * 12, 0, .4, 5); stroke(c, ink, 9); c.beginPath(); line(c, 0, -32, a * 12, 0, .4, 5); stroke(c, '#22343a', 6.5); }; leg(-v || -.4); leg(v || .4);
    shape(c, [[-13, -30], [-15, -50], [-8, -68], [8, -68], [15, -50], [14, -30]], body, ink, 2, .5, 21); if (kind === 'dean') { shape(c, [[2, -68], [9, -66], [6, -46], [3, -48]], COL.yellow, ink, 1.2, .3, 22); }
    shape(c, [[-10, -72], [-8, -88], [6, -90], [12, -80], [10, -70], [0, -66]], '#d9a27c', ink, 2, .4, 23); c.beginPath(); c.arc(7, -80, 1.8, 0, 7); fill(c, ink);
    if (kind === 'guard') { shape(c, [[-12, -84], [-9, -96], [8, -97], [13, -86], [19, -84]], '#22365a', ink, 1.8, .4, 24); c.beginPath(); line(c, 4, -54, 20, -48, .4, 25); stroke(c, ink, 9); c.beginPath(); line(c, 4, -54, 20, -48, .4, 25); stroke(c, body, 6); box(c, 18, -52, 12, 7, '#c9bfa6', ink, 1.4, 26, .3); }
    if (kind === 'cleaner') { shape(c, [[-13, -82], [-8, -97], [8, -96], [13, -84]], '#cf4c3a', ink, 1.8, .5, 27); c.beginPath(); line(c, 6, -54, 28, -30, .4, 28); stroke(c, ink, 4); box(c, 18, -26, 30, 24, '#d9cfb6', ink, 2, 29, .5); c.beginPath(); circle(c, 24, -2, 4, .3, 30); circle(c, 42, -2, 4, .3, 31); fill(c, ink); }
    if (kind === 'dean') { c.beginPath(); path(c, [[-11, -84], [-6, -92], [4, -92]], .4, 32); stroke(c, '#c9bfa6', 4); box(c, 6, -56, 15, 19, '#f7f3ea', ink, 1.5, 33, .4); }
    c.restore();
  }
  // Just the head, for the map marker.
  function profHead(c, x, y, s, shut = false, moustache = false) {
    c.save(); c.translate(x, y); c.scale(s, s);
    shape(c, [[-14, 6], [-25, 2], [-19, -4], [-29, -11], [-18, -13], [-23, -24], [-11, -20], [-8, -30], [1, -21], [9, -27], [10, -17], [4, -14], [-6, -8]], '#f7f3ea', '#0b1a1e', 2, .5, 81);
    shape(c, [[-11, -10], [-4, -17], [8, -16], [15, -8], [15, 4], [10, 13], [0, 16], [-9, 10], [-12, 0]], '#e9b48d', '#0b1a1e', 2, .5, 82);
    c.beginPath(); circle(c, 8, -4, 6, .3, 84); fill(c, '#dff1f3'); stroke(c, '#0b1a1e', 2); c.beginPath(); if (shut) { c.moveTo(5, -4); c.lineTo(12, -4); stroke(c, '#0b1a1e', 1.8); } else { c.arc(9.5, -4, 2, 0, 7); fill(c, '#0b1a1e'); }
    shape(c, [[6, 6], [14, 4], [21, 8], [14, 9], [9, 12], [4, 9]], '#f7f3ea', '#0b1a1e', 1.6, .4, 86);
    if (moustache) shape(c, [[4, 2], [12, 0], [24, 5], [14, 5], [9, 7], [2, 5]], '#1b1512', '#0b1a1e', 1.2, .3, 88); // the false one, worn above the real one
    c.restore();
  }

  // Marks left on the map and in the galaxy. k: c pacified, e enslaved, d dead, crater.
  function mark(c, k, x, y, s, seed = 1) {
    c.save(); c.translate(x, y); c.rotate((seed % 1 - .5) * .5); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
    const sd = Math.floor(seed * 90) + 100;
    if (k === 'c') { // a sleeping, smiling face
      c.beginPath(); circle(c, 0, 0, 10, .6, sd); fill(c, COL.bg, .8); stroke(c, COL.pink, 1.6);
      c.beginPath(); c.arc(-4, -2, 2.4, .1, Math.PI - .1); c.moveTo(6.4, -2); c.arc(4, -2, 2.4, .1, Math.PI - .1); c.moveTo(5, 3); c.arc(0, 2.4, 5, .25, Math.PI - .25); stroke(c, COL.pink, 1.5);
    } else if (k === 'e') { // a padlock
      c.beginPath(); circle(c, 0, -5, 6, .5, sd, Math.PI, Math.PI * 2); stroke(c, COL.yellow, 2);
      box(c, -8, -5, 16, 13, COL.bg, COL.yellow, 1.8, sd, .7); c.beginPath(); c.arc(0, 0, 1.8, 0, 7); c.moveTo(0, 0); c.lineTo(0, 5); stroke(c, COL.yellow, 1.6);
    } else if (k === 'd') { // a skull
      shape(c, [[-9, -4], [-6, -11], [6, -11], [9, -4], [7, 3], [4, 4], [4, 9], [-4, 9], [-4, 4], [-7, 3]], COL.bg, COL.red, 1.7, .5, sd);
      c.beginPath(); circle(c, -3.6, -3, 2, .3, sd + 1); circle(c, 3.6, -3, 2, .3, sd + 2); fill(c, COL.red); c.beginPath(); line(c, 0, 5, 0, 9, .3, sd + 3); stroke(c, COL.red, 1.2);
    } else { // a crater
      for (let i = 0; i < 3; i++) { c.beginPath(); circle(c, 0, 0, 6 + i * 6, 1.6 + i, sd + i); if (!i) fill(c, '#050a0b'); stroke(c, COL.red, 1.8 - i * .4, 1 - i * .28); }
      c.beginPath(); for (let i = 0; i < 11; i++) { const a = i * .571, r = 15 + 8 * Math.abs(n(sd + i)); c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); c.lineTo(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4); } stroke(c, COL.red, 1.3, .7);
    }
    c.restore();
  }
  function flask(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
    shape(c, [[-3, -12], [3, -12], [3, -3], [10, 9], [-10, 9], [-3, -3]], '#0b2227', COL.chalk, 1.8, .4, 120);
    c.beginPath(); path(c, [[-6, 3], [0, 2], [6, 3], [9, 8], [-9, 8]], .4, 121, true); fill(c, COL.chalk, .85);
    for (let i = 0; i < 3; i++) { const q = (t * .8 + i / 3) % 1; c.beginPath(); c.arc(n(i * 9) * 3, 2 - q * 22, 1.7, 0, 7); stroke(c, COL.chalk, 1.1, 1 - q); }
    c.restore();
  }
  // The stone from somewhere else. Somebody scratched a name on it, a very long time ago. It is not easy to find.
  const RUNE = { T: [[0, .1, 1, 0], [.5, 0, .45, 1.4]], H: [[0, 0, .05, 1.4], [1, 0, .95, 1.4], [0, .75, 1, .6]], E: [[0, 0, 0, 1.4], [0, .05, .9, 0], [0, .7, .7, .65], [0, 1.4, 1, 1.35]], C: [[.9, 0, 0, .5], [0, .5, .05, 1], [.05, 1, 1, 1.4]], O: [[.5, 0, 1, .7], [1, .7, .5, 1.4], [.5, 1.4, 0, .7], [0, .7, .5, 0]], I: [[.5, 0, .5, 1.4]], R: [[0, 0, 0, 1.4], [0, 0, .9, .35], [.9, .35, 0, .75], [0, .75, 1, 1.4]] };
  const STONE = [[-1, .1], [-.94, -.34], [-.66, -.72], [-.2, -.86], [.3, -.92], [.72, -.66], [.98, -.2], [.94, .3], [.66, .68], [.2, .84], [-.34, .8], [-.78, .56]];
  // glow: how awake it is.
  function stone(c, x, y, r, rot = 0, o = {}) {
    const { glow: g = 0, col = '#3a4448', out = COL.chalk, dark = .55, name = true } = o; c.save(); c.translate(x, y); if (g > 0) glow(c, 0, 0, r * 2.4, COL.mint, g * .6); c.rotate(rot); c.lineCap = c.lineJoin = 'round';
    shape(c, STONE.map(p => [p[0] * r, p[1] * r]), col, null, 0, r * .02, 400); c.save(); c.beginPath(); path(c, STONE.map(p => [p[0] * r, p[1] * r]), r * .02, 400, true); c.clip();
    c.beginPath(); hatch(c, -r * .1, r * .12, r * 1.2, r * .8, r * .11, 410, .7); stroke(c, '#0b1a1e', Math.max(.6, r * .012), dark); c.beginPath(); hatch(c, r * .4, -r * .6, r * .7, r * 1.5, r * .12, 430, .7); stroke(c, '#0b1a1e', Math.max(.6, r * .012), dark * .8);
    for (const [px, py, pr] of [[-.62, .3, .16], [.62, -.36, .13], [.3, .58, .18], [-.3, -.66, .1], [.04, -.12, .07], [-.8, -.12, .08]]) { c.beginPath(); circle(c, px * r, py * r, pr * r, r * .012, 440 + px * 20); fill(c, '#28333a'); stroke(c, '#0b1a1e', Math.max(.6, r * .014), .8); c.beginPath(); c.arc(px * r, py * r, pr * r * .82, .3, 1.9); stroke(c, out, Math.max(.5, r * .01), .22); }
    if (name && r > 40) { // scratches, and somewhere among them, two small words
      c.beginPath(); for (let i = 0; i < 46; i++) { const a = n(i * 5) * 3.14, q = Math.sqrt(Math.abs(n(i * 7))) * r * .9, X = Math.cos(a) * q, Y = Math.sin(a) * q, b = n(i * 9) * 3.14, l = r * (.03 + Math.abs(n(i * 11)) * .1); line(c, X, Y, X + Math.cos(b) * l, Y + Math.sin(b) * l, r * .008, 480 + i); } stroke(c, '#1f2a30', Math.max(.7, r * .009), .75);
      const u = r * .036, word = 'THE CHOIR'; c.save(); c.translate(r * .8, -r * .06); c.rotate(1.92); c.beginPath(); [...word].forEach((ch, i) => (RUNE[ch] || []).forEach(([x1, y1, x2, y2], j) => line(c, (i * 1.42 + x1) * u, (y1 + n(i * 3) * .16) * u, (i * 1.42 + x2) * u, (y2 + n(i * 3) * .16) * u, u * .1, 530 + i * 5 + j))); stroke(c, '#263138', Math.max(.6, r * .0065), .7); c.restore();
    }
    c.restore(); c.beginPath(); path(c, STONE.map(p => [p[0] * r, p[1] * r]), r * .02, 400, true); stroke(c, out, Math.max(1.1, r * .022)); c.restore();
  }
  // A small person, about 30 px tall at s = 1. era: 0 fur, 1 tunic, 2 hat, 3 coat. mode: walk, stand, cheer, sit, run.
  function folk(c, x, y, s, dir, era, seed, t, mode = 'walk', nat = 'c') {
    c.save(); c.translate(x, y); c.scale(s * dir, s); c.lineCap = c.lineJoin = 'round'; const ink = '#0b1a1e', skin = ['#d9a27c', '#b97a55', '#8a5a3e', '#e9b48d'][seed % 4], cloth = [['#8a6a45', '#75583a', '#9a7a52'], ['#d9cfb6', '#a8322a', '#5b8f93'], ['#355a5e', '#7d3a30', '#4b4f7a'], ['#31464a', '#5a4a3a', '#6d6a5c']][era][seed % 3];
    const run = mode === 'run', v = (mode === 'walk' || run) && !REDUCED ? Math.sin(t * (run ? 15 : 8) + seed) : 0, up = mode === 'cheer' ? Math.abs(Math.sin(t * 8 + seed)) * 3 : 0, fat = nat === 'h' ? 1.28 : 1; c.translate(0, -up);
    if (mode === 'sit') { c.translate(0, 6); c.beginPath(); line(c, 0, -9, 7, -8, .3, 1); line(c, 7, -8, 7, -1, .3, 2); stroke(c, ink, 3.4); } else { c.beginPath(); line(c, 0, -11, v * 5 - .8, 0, .2, 1); line(c, 0, -11, -v * 5 + .8, 0, .2, 2); stroke(c, ink, 3); }
    shape(c, [[-4.6 * fat, -8], [-4.2 * fat, -16], [-2, -20], [2.4, -20], [4.6 * fat, -15], [5 * fat, -8]], cloth, ink, 1.2, .25, 500 + seed); const a = mode === 'cheer' ? -1 : 1; c.beginPath(); line(c, 1, -17, 6, -17 + a * 6 + v * 2, .2, 3); if (mode === 'cheer') line(c, -1, -17, -6, -24, .2, 4); stroke(c, ink, 2.2);
    c.beginPath(); circle(c, .6, -24, 4.2, .2, 505); fill(c, skin); stroke(c, ink, 1.2); c.beginPath(); const e = nat === 'c' ? 1.25 : .8; c.arc(nat === 'f' ? .4 : 2.4, -24.4, e, 0, 7); fill(c, ink);
    if (era === 0) { c.beginPath(); for (let i = 0; i < 5; i++) line(c, -3 + i * 1.5, -27, -5 + i * 2, -30.500, .3, 510 + i); stroke(c, ink, 1.4); } else if (era === 1) { c.beginPath(); path(c, [[-3.6, -25], [-2, -28.5], [2.5, -28.5], [4.4, -25.5]], .2, 511); stroke(c, ink, 2.2); } else if (era === 2) shape(c, [[-6, -26.5], [-3, -27.5], [-3, -31.5], [3.4, -31.5], [3.6, -27.5], [6.4, -26.5]], '#1b2a2e', ink, 1, .2, 512); else shape(c, [[-4.4, -26], [-3, -29.8], [3, -29.8], [4, -27], [7, -26.4]], '#4a3a2c', ink, 1, .2, 513);
    c.restore();
  }
  return { n, line, path, circle, bolt, stroke, fill, shape, box, hatch, glow, eye, professor, walker, extra, profHead, mug, mark, flask, stone, folk, setBoil, get boil() { return boil; } };
})();
