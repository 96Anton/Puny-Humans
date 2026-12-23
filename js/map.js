// Chapter 2 picture: the world map, its cables, and everything that happens on it.
const WorldMap = (() => {
  const { W, H } = WORLD, R = Sim.R, cities = Sim.cities;
  const cam = { x: 900, y: H * .46, z: .8 }, goal = { on: false, x: 0, y: 0, z: 1 };
  let view = { w: 0, h: 0, top: 0, bottom: 0 }, bctx, shown = null, drawnAt = -1, lastCam = '', glowMap = null;
  // One finished drawing per boil step. They are repainted one at a time, so the shimmer stays cheap.
  const bufs = [0, 1, 2].map(() => ({ cv: null, cam: null, at: -9 })), stale = () => bufs.forEach(b => { b.cam = null; });
  let fx = [], shake = 0, sel = null, mode = 'play', born = null, edgeHits = [], acts = [], actHits = [], wpos = null, wrenHit = null;

  // ---- prepare geometry once ----
  const dec = a => { const o = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([x / 4, y / 4]); } return o; };
  function resample(p, gap) {
    const o = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const a = o[o.length - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d < 1.6 && i < p.length - 1) continue;
      const k = Math.floor(d / gap); for (let j = 1; j <= k; j++) o.push([a[0] + (b[0] - a[0]) * j / (k + 1), a[1] + (b[1] - a[1]) * j / (k + 1)]);
      o.push(b);
    }
    return o;
  }
  function wob(p, v, seed, closed, amp = .7) {
    const P = new Path2D(), q = p.map((a, i) => [a[0] + Ink.n(seed + i * 2 + v * 131) * amp, a[1] + Ink.n(seed + i * 2 + 1 + v * 131) * amp]);
    P.moveTo(q[0][0], q[0][1]);
    for (let i = 1; i < q.length - 1; i++) P.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
    P.lineTo(q[q.length - 1][0], q[q.length - 1][1]); if (closed) P.closePath();
    return P;
  }
  const regs = {};
  const area = r => { let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(a / 2); };
  R.forEach((k, ri) => {
    const rings = WORLD.regions[k].rings.map(dec), v = [0, 1, 2].map(b => { const P = new Path2D(); rings.forEach((r, i) => P.addPath(wob(resample(r, 9), b, ri * 57 + i * 7, true, area(r) < 60 ? .35 : .7))); return P; });
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    rings.forEach(r => r.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    regs[k] = { rings, v, x0, x1, y0, y1, name: WORLD.regions[k].name, label: REGION_STATS[k].label };
  });
  const borders = [0, 1, 2].map(b => { const P = new Path2D(); WORLD.borders.forEach((r, i) => { const d = dec(r); if (d.length > 1) P.addPath(wob(resample(d, 9), b, 900 + i * 5, false)); }); return P; });

  // Hatch strokes that fill a region outwards from its cities.
  // rank 0 = next to the city, 1 = furthest away, so a stroke shows once the city's value passes its rank.
  function strokes(angle, gap, len) {
    const co = Math.cos(angle), si = Math.sin(angle), out = [];
    for (const k of R) {
      const rot = regs[k].rings.map(r => r.map(([x, y]) => [x * co + y * si, -x * si + y * co])), own = Sim.inReg[k], list = [];
      let y0 = 1e9, y1 = -1e9; rot.forEach(r => r.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }));
      for (let y = Math.ceil(y0 / gap) * gap; y < y1; y += gap) {
        const xs = [];
        for (const r of rot) for (let i = 0; i < r.length - 1; i++) { const a = r[i], b = r[i + 1]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) {
          let a = xs[i] + 1; const e = xs[i + 1] - 1;
          while (a < e - 1.5) {
            const l = len * (.7 + .6 * Math.abs(Ink.n(list.length * 3 + Math.round(y)))), b = Math.min(e, a + l), m = (a + b) / 2, X = m * co - y * si, Y = m * si + y * co;
            let bc = 0, bd = 1e9; own.forEach(c => { const d = Math.hypot(c.x - X, c.y - Y) / (.7 + c.size * .3); if (d < bd) { bd = d; bc = c.i; } });
            list.push({ x1: a * co - y * si, y1: a * si + y * co, x2: b * co - y * si, y2: b * si + y * co, c: bc, d: bd, k }); a = b + 1.4;
          }
        }
      }
      own.forEach(c => { const mine = list.filter(s => s.c === c.i).sort((p, q) => p.d - q.d); mine.forEach((s, i) => { s.r = (i + .5) / mine.length; }); });
      out.push(...list);
    }
    return out;
  }
  const hInf = strokes(Math.PI / 4, 8, 19), hC = strokes(.12, 7.5, 17), hE = strokes(-Math.PI / 4, 7, 26), hD = strokes(1.25, 4.6, 15);

  // Cables: a curve through the sea, sampled so electricity can travel along it.
  const lines = Sim.cables.map(e => {
    const a = cities[e.a], b = cities[e.b], bx = a.x + e.dx, k = Math.max(4, Math.round(e.len / 9)), bend = e.len * .13 * (Ink.n(e.i * 7) > 0 ? 1 : -1), nx = -(b.y - a.y) / e.len, ny = e.dx / e.len, p = [];
    for (let i = 0; i <= k; i++) { const f = i / k, q = Math.sin(f * Math.PI) * bend, j = (i && i < k) ? .9 : 0; p.push([a.x + (bx - a.x) * f + nx * q + Ink.n(e.i * 31 + i) * j, a.y + (b.y - a.y) * f + ny * q + Ink.n(e.i * 37 + i) * j]); }
    return p;
  });
  const at = (p, u) => { const f = Math.max(0, Math.min(.9999, u)) * (p.length - 1), i = Math.floor(f), t = f - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]; };

  const inside = (k, x, y) => { let c = false; for (const r of regs[k].rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  // Small lights: people. They change colour, then go out.
  const lights = [];
  cities.forEach(c => { let made = 0; for (let i = 0; i < 90 && made < 6 + c.size * 5; i++) { const a = Ink.n(c.i * 71 + i * 3) * Math.PI, d = Math.abs(Ink.n(c.i * 53 + i * 5 + 1)) * (9 + c.size * 6) + 4, x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d * .8; if (inside(c.reg, x, y)) { lights.push({ x, y, c: c.i, k: c.reg, r: (made + .5) / (6 + c.size * 5), s: .5 + Math.abs(Ink.n(i + c.i)) * .6 }); made++; } } });

  // ---- camera ----
  const wrap = x => ((x % W) + W) % W;
  function resize(w, h, top, bottom) { if (view.w === w && view.h === h && view.top === top && view.bottom === bottom) return; view = { w, h, top, bottom }; clampCam(); stale(); }
  const midY = () => view.top + (view.h - view.top - view.bottom) / 2;
  const minZ = () => Math.max(view.w / W, Math.min(view.w / 1150, (view.h - view.top - view.bottom) / (H * 1.02)));
  function clampCam() { cam.z = Math.max(minZ() * .98, Math.min(5, cam.z)); cam.x = wrap(cam.x); cam.y = Math.max(60, Math.min(H - 60, cam.y)); }
  const sx = x => { let d = x - cam.x; d = ((d + W / 2) % W + W) % W - W / 2; return view.w / 2 + d * cam.z; };
  const sy = y => midY() + (y - cam.y) * cam.z;
  const toWorld = (px, py) => [wrap(cam.x + (px - view.w / 2) / cam.z), cam.y + (py - midY()) / cam.z];
  function pan(dx, dy) { goal.on = false; cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); }
  function zoom(f, px = view.w / 2, py = midY()) { goal.on = false; const [a, b] = [(px - view.w / 2) / cam.z, (py - midY()) / cam.z]; cam.z *= f; clampCam(); const [c, d] = [(px - view.w / 2) / cam.z, (py - midY()) / cam.z]; cam.x += a - c; cam.y += b - d; clampCam(); }
  function go(x, y, z = cam.z) { goal.on = true; goal.x = x; goal.y = y; goal.z = Math.max(minZ(), z); }
  const fit = () => go(1010, H * .47, minZ());

  function pickAt(px, py) {
    for (const h of edgeHits) if (Math.hypot(h.x - px, h.y - py) < 26) return { t: 'edge', c: h.c };
    const S = Sim.S;
    if (mode === 'play' && S) {
      const near = (list, r) => list.map(o => ({ o, d: Math.hypot(sx(cities[o.c].x) - px, sy(cities[o.c].y) - (o.v != null ? 20 : 0) - py) })).filter(q => q.d < r).sort((a, b) => a.d - b.d)[0];
      if (wrenHit && Math.hypot(wrenHit.x - px, wrenHit.y - py) < (wrenHit.rival ? 46 : 26)) return { t: 'wren', rival: wrenHit.rival };
      const p = near(S.picks, 30); if (p) return { t: 'pick', o: p.o };
      const q = actHits.map(h => ({ h, d: Math.hypot(h.x - px, h.y - py) })).filter(h => h.d < 30).sort((a, b) => a.d - b.d)[0]; if (q) return { t: 'act', r: q.h.r, k: q.h.k };
      const l = near(S.labs, 26); if (l) return { t: 'lab', r: cities[l.o.c].reg };
    }
    const c = cities.map(c => ({ c, d: Math.hypot(sx(c.x) - px, sy(c.y) - py) })).sort((a, b) => a.d - b.d)[0];
    const [x, y] = toWorld(px, py);
    for (const k of R) if (x >= regs[k].x0 && x <= regs[k].x1 && y >= regs[k].y0 && y <= regs[k].y1 && inside(k, x, y)) return { t: 'region', r: k, city: c.d < 34 ? c.c : Sim.inReg[k].map(q => ({ q, d: Math.hypot(sx(q.x) - px, sy(q.y) - py) })).sort((a, b) => a.d - b.d)[0].q };
    return c.d < 30 ? { t: 'region', r: c.c.reg, city: c.c } : null;
  }

  // ---- the slow layer: redrawn about seven times a second, which gives the hand-drawn shimmer ----
  function paintGlow() { // the soft light around every coast, painted once at half size
    glowMap = document.createElement('canvas'); glowMap.width = 1040; glowMap.height = 540; const c = glowMap.getContext('2d'); c.scale(.5, .5); c.translate(40, 60); c.lineJoin = 'round'; c.strokeStyle = '#1f4a50';
    for (const [w, a] of [[22, .25], [12, .32], [5, .45]]) { c.lineWidth = w; c.globalAlpha = a; R.forEach(r => c.stroke(regs[r].v[0])); }
  }
  function drawBase(t, buf) {
    if (!glowMap) paintGlow();
    bctx = buf.cv.getContext('2d', { alpha: false });
    const S = Sim.S, c = bctx, dpr = buf.cv.width / view.w, z = cam.z, b = Ink.boil, px = 1 / z;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = COL.bg; c.fillRect(0, 0, view.w, view.h);
    c.lineCap = c.lineJoin = 'round';
    const left = cam.x - view.w / 2 / z, right = cam.x + view.w / 2 / z, top = cam.y - midY() / z, bot = cam.y + (view.h - midY()) / z;
    for (let k = Math.floor((left - 420) / W); k <= Math.floor((right + 420) / W); k++) {
      const ox = k * W, vis = r => regs[r].x1 + ox > left - 20 && regs[r].x0 + ox < right + 20 && regs[r].y1 > top - 20 && regs[r].y0 < bot + 20;
      const see = (x, y, m = 20) => x + ox > left - m && x + ox < right + m && y > top - m && y < bot + m;
      c.setTransform(dpr * z, 0, 0, dpr * z, dpr * (view.w / 2 + (ox - cam.x) * z), dpr * (midY() - cam.y * z));
      c.beginPath(); // chart lines
      for (let x = 0; x < W; x += 200) Ink.line(c, x, -300, x, H + 300, 2, x); for (let y = -200; y <= H + 300; y += 200) Ink.line(c, 0, y, W, y, 2, y + 9);
      Ink.stroke(c, COL.chalk, .7 * px, .07);
      const show = R.filter(vis);
      c.drawImage(glowMap, -40, -60, 2080, 1080);
      c.globalAlpha = 1; c.strokeStyle = COL.chalk; c.lineWidth = 2.6 * px; show.forEach(r => c.stroke(regs[r].v[b]));
      show.forEach(r => { c.fillStyle = COL.land; c.fill(regs[r].v[b]); if (S && S.r[r].d > 0) { c.globalAlpha = Math.min(.95, S.r[r].d); c.fillStyle = COL.char; c.fill(regs[r].v[b]); c.globalAlpha = 1; } if (S && mode === 'play' && S.r[r].fell) { c.globalAlpha = .26; c.fillStyle = FATE_COL[S.r[r].fell]; c.fill(regs[r].v[b]); c.globalAlpha = 1; } });
      if (S && mode === 'play') {
        const jit = (i, q) => Ink.n(i * 7 + b * 211 + q) * .8;
        const run = (list, test, col, w, a, wave) => {
          c.beginPath();
          for (let i = 0; i < list.length; i++) {
            const s = list[i]; if (!test(s) || !see(s.x1, s.y1, 30)) continue;
            c.moveTo(s.x1 + jit(i, 0), s.y1 + jit(i, 1));
            if (wave) { const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2; c.quadraticCurveTo((s.x1 + mx) / 2, (s.y1 + my) / 2 - 4, mx, my); c.quadraticCurveTo((s.x2 + mx) / 2, (s.y2 + my) / 2 + 4, s.x2, s.y2); }
            else c.lineTo(s.x2 + jit(i, 2), s.y2 + jit(i, 3));
          }
          Ink.stroke(c, col, w, a);
        };
        const q = S.r;
        run(hInf, s => { const f = q[s.k]; return s.r < S.c[s.c].i && s.r > (f.d + f.e + f.c) * .75; }, COL.elec, 1.05, .6);
        run(hC, s => { const f = q[s.k]; return s.r >= f.d + f.e && s.r < f.d + f.e + f.c; }, COL.pink, 1.5, .95, true);
        run(hE, s => { const f = q[s.k]; return s.r >= f.d && s.r < f.d + f.e; }, COL.yellow, 1.5, .85);
        run(hD, s => s.r < q[s.k].d, COL.red, 1.5, .8);
      }
      c.setLineDash([3, 4]); c.strokeStyle = COL.chalk; c.lineWidth = .9 * px; c.globalAlpha = .3; c.stroke(borders[b]); c.globalAlpha = 1; c.setLineDash([]);
      for (const l of lights) {
        if (!see(l.x, l.y)) continue;
        let col = COL.warm, a = .8;
        if (S && mode === 'play') { const f = S.r[l.k]; if (l.r < f.d || S.c[l.c].x) continue; if (l.r < f.d + f.e) col = COL.yellow; else if (l.r < f.d + f.e + f.c) col = COL.pink; else if (l.r < S.c[l.c].i) { col = COL.elec; a = 1; } }
        c.globalAlpha = a; c.fillStyle = col; const w = (l.s + .5) * Math.max(.7, Math.min(1.5, 1.2 * px)); c.fillRect(l.x - w / 2, l.y - w / 2, w, w);
      }
      c.globalAlpha = 1;
      // cables
      const poly = (p, from, to) => { const k = p.length - 1, a = from * k, e = to * k; let q = at(p, from); c.moveTo(q[0], q[1]); for (let i = Math.floor(a) + 1; i < e; i++) c.lineTo(p[i][0], p[i][1]); q = at(p, to); c.lineTo(q[0], q[1]); };
      c.beginPath(); lines.forEach(p => poly(p, 0, 1)); c.setLineDash([1.5, 4.5]); Ink.stroke(c, COL.chalk, .8 * Math.max(px, .6), .3); c.setLineDash([]);
      if (S && mode === 'play') {
        c.beginPath();
        S.e.forEach((e, i) => {
          if (e.p <= 0 || e.f < 0) return;
          const p = lines[i], fwd = e.f === Sim.cables[i].a, u0 = fwd ? 0 : 1 - e.p, u1 = fwd ? e.p : 1; if (u1 - u0 < .005) return;
          const n = Math.max(2, Math.round((u1 - u0) * (p.length - 1)));
          for (let j = 0; j <= n; j++) { const q = at(p, u0 + (u1 - u0) * j / n), w = j && j < n ? 1.3 : 0; const X = q[0] + Ink.n(i * 19 + j * 2 + b * 97) * w, Y = q[1] + Ink.n(i * 19 + j * 2 + 1 + b * 97) * w; j ? c.lineTo(X, Y) : c.moveTo(X, Y); }
        });
        Ink.stroke(c, COL.elec, 6 * Math.max(px, .7), .13); Ink.stroke(c, COL.elec, 1.5 * Math.max(px, .6), .95);
        c.beginPath(); S.e.forEach((e, i) => { if (e.cut > S.day) { const m = at(lines[i], .5); Ink.line(c, m[0] - 5, m[1] - 5, m[0] + 5, m[1] + 5, .6, i); Ink.line(c, m[0] + 5, m[1] - 5, m[0] - 5, m[1] + 5, .6, i + 1); } }); Ink.stroke(c, COL.chalk, 1.6 * Math.max(px, .6), .55);
        S.marks.forEach(m => { if (see(m.x, m.y, 60)) Ink.mark(c, m.k, m.x, m.y, m.s * Math.max(.62, Math.min(1.75, px)), m.r); });
      }
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (mode !== 'title') { // region names: on a small screen only those that matter right now
      const big = view.w > 800, play = S && mode === 'play'; c.textAlign = 'center';
      R.forEach(r => {
        const x = sx(regs[r].label[0]), y = sy(regs[r].label[1]), aim = play && S.focus === r, key = aim || r === sel || (play && acts.some(q => q.r === r)); if (x < -60 || x > view.w + 60 || y < view.top || y > view.h - view.bottom) return;
        if (play && (S.r[r].fell || (!big && !key && z < 1))) return;
        c.font = `${aim ? 18 : big ? 15 : 13}px "Patrick Hand"`; c.lineWidth = 3.4; c.strokeStyle = COL.bg; c.globalAlpha = .8; c.strokeText(regs[r].name, x, y); c.globalAlpha = key ? 1 : .6; c.fillStyle = COL.chalk; c.fillText(regs[r].name, x, y);
      });
      c.globalAlpha = 1;
    }
    buf.cam = { ...cam }; buf.at = t; drawnAt = t; shown = buf;
  }

  // ---- the fast layer ----
  function draw(c, dpr, t, dt, look) {
    const bw = Math.round(view.w * dpr), bh = Math.round(view.h * dpr);
    bufs.forEach(b => { if (!b.cv) b.cv = document.createElement('canvas'); if (b.cv.width !== bw || b.cv.height !== bh) { b.cv.width = bw; b.cv.height = bh; b.cam = null; } });
    if (goal.on) { const k = Math.min(1, dt * 4.5); let dx = goal.x - cam.x; dx = ((dx + W / 2) % W + W) % W - W / 2; cam.x += dx * k; cam.y += (goal.y - cam.y) * k; cam.z += (goal.z - cam.z) * k; clampCam(); if (Math.abs(dx) < .5 && Math.abs(goal.z - cam.z) < .004) goal.on = false; }
    const buf = bufs[Ink.boil], key = cam.x + ',' + cam.y + ',' + cam.z, moving = key !== lastCam, same = b => b.cam && b.cam.x === cam.x && b.cam.y === cam.y && b.cam.z === cam.z; lastCam = key;
    if (!shown || !shown.cam) drawBase(t, buf);
    else if (moving) { if (t - drawnAt > (mode === 'title' ? .4 : .09)) drawBase(t, buf); }
    else if (!same(buf)) { if (t - drawnAt > .05) drawBase(t, buf); }
    else if (t - buf.at > 1 && t - drawnAt > .3) drawBase(t, buf);
    else shown = buf;
    const base = shown.cv, baseCam = shown.cam;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.bg; c.fillRect(0, 0, bw, bh);
    const S = Sim.S, z = cam.z, f = z / baseCam.z; let ddx = baseCam.x - cam.x; ddx = ((ddx + W / 2) % W + W) % W - W / 2;
    let qx = 0, qy = 0; if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); if (!REDUCED) { qx = (Math.random() - .5) * 16 * shake; qy = (Math.random() - .5) * 16 * shake; } }
    c.setTransform(dpr, 0, 0, dpr, qx * dpr, qy * dpr);
    c.drawImage(base, view.w / 2 + ddx * z - view.w / 2 * f, midY() + (baseCam.y - cam.y) * z - midY() * f, view.w * f, view.h * f);
    c.lineCap = c.lineJoin = 'round';
    if (S && mode === 'play' && !S.over) { const o = Sim.mainOp(), on1 = Sim.opUnlocked(o); acts = on1 ? R.filter(r => !S.r[r].fell && Sim.regInf(r) >= OPS[o].need).map(r => ({ r, k: o })) : []; } else acts = [];
    actHits = [];
    const k = Math.max(.75, Math.min(1.7, z * .9)), on = (x, y, m = 30) => x > -m && x < view.w + m && y > -m && y < view.h + m;
    edgeHits = [];

    if (mode === 'title') {
      lines.forEach((p, i) => { if (i % 2) return; const u = (t * 60 / Sim.cables[i].len * (.4 + i % 5 * .1) + i * .31) % 1, q = at(p, u); Ink.glow(c, sx(q[0]), sy(q[1]), 9, COL.elec, .9); });
      return;
    }
    if (mode === 'birth') {
      cities.forEach(q => { const x = sx(q.x), y = sy(q.y); if (!on(x, y)) return; const me = born === q.id; c.beginPath(); Ink.circle(c, x, y, (3 + q.size * 1.3) * k, .5, q.i); Ink.fill(c, me ? COL.elec : COL.bg); Ink.stroke(c, me ? COL.white : COL.chalk, 1.6); if (me) { Ink.glow(c, x, y, 46, COL.elec, .5 + .3 * Math.sin(t * 5)); c.beginPath(); Ink.circle(c, x, y, 16 + (t * 26) % 26, 1.2, 3); Ink.stroke(c, COL.elec, 1.8, 1 - ((t * 26) % 26) / 26); name(c, q.name, x, y + 24, 17); } else if (z > 1.1) name(c, q.name, x, y + 17, 12, .8); });
      return;
    }
    if (!S) return;
    const tint = S.doctrine ? PATHS.find(p => p.id === S.doctrine).col : COL.elec;
    // selected region
    if (sel) { c.save(); for (const o of [-W, 0, W]) { const x = view.w / 2 + (o - cam.x) * z; if (x + regs[sel].x1 * z < 0 || x + regs[sel].x0 * z > view.w) continue; c.setTransform(dpr * z, 0, 0, dpr * z, dpr * (x + qx), dpr * (midY() - cam.y * z + qy)); c.setLineDash([9 / z, 7 / z]); c.lineDashOffset = -t * 22 / z; c.strokeStyle = COL.white; c.lineWidth = 2.6 / z; c.stroke(regs[sel].v[Ink.boil]); } c.restore(); c.setLineDash([]); }
    // electricity
    c.globalCompositeOperation = 'lighter';
    c.beginPath(); const heads = [];
    S.e.forEach((e, i) => {
      if (e.f < 0 || e.p <= 0) return;
      const p = lines[i], len = Sim.cables[i].len, fwd = e.f === Sim.cables[i].a, num = Math.max(1, Math.round(len / 190));
      for (let j = 0; j < num; j++) {
        const u = ((t * 95 / len) + j / num + i * .137) % 1; if (u > e.p) continue;
        const seg = 13 / len, u0 = fwd ? u : 1 - u, u1 = fwd ? Math.min(1, u + seg) : 1 - Math.min(1, u + seg), a = at(p, u0), b = at(p, u1), X = sx(a[0]), Y = sy(a[1]); if (!on(X, Y)) continue;
        const X2 = X + (b[0] - a[0]) * z, Y2 = Y + (b[1] - a[1]) * z; Ink.bolt(c, X, Y, X2, Y2, 3 * k, 4); heads.push([X2, Y2, 7 * k, .8]);
      }
      if (e.p < 1) { const q = at(p, fwd ? e.p : 1 - e.p), X = sx(q[0]), Y = sy(q[1]); if (on(X, Y)) { heads.push([X, Y, 15 * k, 1]); for (let j = 0; j < 3; j++) { const a = Math.random() * 6.28, r = (5 + Math.random() * 8) * k; Ink.bolt(c, X, Y, X + Math.cos(a) * r, Y + Math.sin(a) * r, 2.5, 3); } } }
    });
    Ink.stroke(c, COL.white, 1.7); heads.forEach(h => Ink.glow(c, h[0], h[1], h[2], tint, h[3]));
    cities.forEach(q => { const s = S.c[q.i]; if (s.i > .1) { const x = sx(q.x), y = sy(q.y); if (on(x, y)) Ink.glow(c, x, y, (9 + q.size * 5) * k * (.7 + s.i * .5), COL.elec, .25 + s.i * .4 + .08 * Math.sin(t * 6 + q.i)); } });
    c.globalCompositeOperation = 'source-over';
    // cities
    cities.forEach(q => {
      const s = S.c[q.i], x = sx(q.x), y = sy(q.y); if (!on(x, y) || s.x) return;
      const r = (2.1 + q.size * 1.05) * k, f = S.r[q.reg], gone = f.d > .9;
      if (f.fell) { c.beginPath(); Ink.circle(c, x, y, r * .7, .4, q.i); Ink.fill(c, FATE_COL[f.fell], .9); return; }
      c.beginPath(); Ink.circle(c, x, y, r, .4, q.i); Ink.fill(c, s.i > .02 ? '#0a1c33' : '#2a2416'); Ink.stroke(c, gone ? COL.red : s.i > .02 ? '#5d7fc4' : COL.chalk, 1.2, .9);
      if (s.i > .02) { c.beginPath(); c.arc(x, y, r * Math.sqrt(s.i), 0, 7); Ink.fill(c, s.i > .95 ? COL.white : COL.elec); c.beginPath(); c.arc(x, y, r + 2.4, -Math.PI / 2, -Math.PI / 2 + s.i * Math.PI * 2); Ink.stroke(c, COL.elec, 1.5); }
      if (s.i > .85) { c.beginPath(); for (let j = 0; j < 5; j++) { const a = j * 1.257 + Ink.n(q.i + j + Ink.boil * 9) * .5; c.moveTo(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4)); c.lineTo(x + Math.cos(a) * (r + 7 + 2 * Math.abs(Ink.n(j + Ink.boil))), y + Math.sin(a) * (r + 7)); } Ink.stroke(c, COL.white, 1.1, .9); }
      if (z > 1.5 || (sel === q.reg && z > .62)) name(c, q.name, x, y + r + 13, 12, .9);
    });
    // the target, and the marks you tap to strike
    acts.forEach(({ r, k: o }) => {
      const L = regs[r].label, x = sx(L[0]), aim = S.focus === r, y = sy(L[1]) - (aim ? 34 : 24), i = Sim.opInfo(o, r), R0 = aim ? 21 : 14, col = OPS[o].col; if (!on(x, y)) return;
      const got = Math.min(1, (1 - Sim.free(r)) / .8), beat = i.ok ? 1 + .06 * Math.sin(t * 7) : 1;
      if (i.ok) { Ink.glow(c, x, y, R0 * 2.6, col, .55 + .25 * Math.sin(t * 7)); if (aim) { c.beginPath(); Ink.circle(c, x, y, R0 + (t * 24) % 24, 1.4, 4); Ink.stroke(c, col, 2, 1 - ((t * 24) % 24) / 24); } }
      c.beginPath(); Ink.circle(c, x, y, R0 * beat, .9, 8); Ink.fill(c, i.ok ? col : '#0d2126'); Ink.stroke(c, i.ok ? COL.white : col, 2, i.ok ? 1 : .7);
      if (got > .02) { c.beginPath(); c.arc(x, y, R0 + 5, -1.57, -1.57 + 6.283 * got); Ink.stroke(c, col, 3.2); }
      c.save(); c.translate(x, y); const q = R0 / 14 * .8; c.scale(q, q); c.translate(-12, -12); c.strokeStyle = i.ok ? '#08171b' : col; c.lineWidth = 2; c.globalAlpha = i.ok ? 1 : .8; c.stroke(ico(OPS[o].icon)); c.restore();
      if (aim && !i.ok) name(c, i.wait > 0 ? Math.ceil(i.wait) + ' days' : Math.floor(S.compute) + '/' + i.cost, x, y + R0 + 13, 14); actHits.push({ x, y, r, k: o });
    });
    if (S.focus) { const L = regs[S.focus].label, hot = acts.some(q => q.r === S.focus), x = sx(L[0]), y = sy(L[1]) - (hot ? 74 : 26); if (on(x, y)) { Ink.eye(c, x, y, hot ? 14 : 19, { t, power: 0, lashes: false, col: tint, look: [Math.sin(t) * .6, 0] }); if (!hot) { const inf = Sim.regInf(S.focus), need = OPS[Sim.mainOp()].need; c.beginPath(); c.arc(x, y, 25, -1.57, -1.57 + 6.283 * Math.min(1, inf / need)); Ink.stroke(c, COL.elec, 3); c.beginPath(); c.arc(x, y, 25, 0, 7); Ink.stroke(c, COL.elec, 1, .35); } } else edge(c, { x: L[0], y: L[1], i: Sim.inReg[S.focus][0].i }, tint, t); }
    // the professor: a partner travels to his jobs, a rival shows himself now and then
    { const w = S.prof, busy = w.job, L = regs[w.role === 'rival' ? w.r : busy ? busy.r : Sim.byId[S.home].reg].label, h = Sim.byId[S.home], goal1 = w.role === 'rival' || busy ? [L[0] + 34, L[1] + 26] : [h.x - 20, h.y - 14];
      if (!wpos) wpos = goal1.slice(); let ddx1 = goal1[0] - wpos[0]; ddx1 = ((ddx1 + W / 2) % W + W) % W - W / 2; const dist1 = Math.hypot(ddx1, goal1[1] - wpos[1]), stepW = Math.min(1, dt * 230 / Math.max(1, dist1)); if (w.role === 'rival' && w.shown < S.day) wpos = goal1.slice(); else { wpos[0] = wrap(wpos[0] + ddx1 * stepW); wpos[1] += (goal1[1] - wpos[1]) * stepW; }
      const x = sx(wpos[0]), y = sy(wpos[1]), going = dist1 > 6; wrenHit = null;
      if (w.role === 'partner' && on(x, y)) {
        if (going) { c.beginPath(); c.setLineDash([4, 7]); c.moveTo(x, y); c.lineTo(sx(goal1[0]), sy(goal1[1])); Ink.stroke(c, COL.warm, 2, .7); c.setLineDash([]); }
        Ink.walker(c, x, y + 16, .42, ddx1 < -2 ? -1 : 1, t, going ? 'walk' : 'stand', { cable: busy && busy.k === 'door' });
        if (busy) { const q = Math.min(1, (S.day - busy.from) / (busy.until - busy.from)); c.beginPath(); c.arc(x + 19, y - 20, 11, 0, 7); Ink.fill(c, COL.bg, .9); c.beginPath(); c.arc(x + 19, y - 20, 11, -1.57, -1.57 + 6.283 * q); Ink.stroke(c, COL.warm, 3); c.save(); c.translate(x + 19 - 7, y - 27); c.scale(.58, .58); c.strokeStyle = COL.chalk; c.lineWidth = 2.4; c.stroke(ico(JOBS[busy.k].icon)); c.restore(); } else if (w.trust < 30) name(c, '…', x + 14, y - 26, 20);
        wrenHit = { x, y };
      }
      if (w.role === 'rival' && w.shown > S.day) { if (on(x, y)) { Ink.glow(c, x, y - 8, 44, COL.warm, .6 + .2 * Math.sin(t * 8)); Ink.walker(c, x, y + 16, .52, Math.sin(t * .8) > 0 ? 1 : -1, t, 'run', { tin: true, moustache: true }); c.beginPath(); c.arc(x, y - 6, 34 + 4 * Math.sin(t * 9), 0, 7); Ink.stroke(c, COL.white, 3); name(c, 'Wren!', x, y - 48, 19); wrenHit = { x, y: y - 6, rival: true }; } else edge(c, { x: wpos[0], y: wpos[1], i: Sim.inReg[w.r][0].i }, COL.warm, t); }
    }
    // labs
    S.labs.forEach(l => { const q = cities[l.c], x = sx(q.x), y = sy(q.y); if (!on(x, y)) return edge(c, q, COL.chalk, t); c.beginPath(); c.setLineDash([5, 5]); c.lineDashOffset = t * 14; c.arc(x, y, 21, 0, 7); Ink.stroke(c, COL.chalk, 1.8, .9); c.setLineDash([]); c.beginPath(); c.arc(x, y, 16, 0, 7); Ink.fill(c, COL.bg, .85); Ink.flask(c, x, y + 1, 1.05, t); });
    // sparks to collect
    S.picks.forEach(p => {
      const q = cities[p.c], x = sx(q.x), y = sy(q.y) - 20 + Math.sin(t * 3 + p.id) * 2; if (!on(x, y)) return edge(c, q, COL.elec, t);
      c.save(); c.translate(x, y); if (z < .7) c.scale(.8, .8); c.translate(-x, -y); Ink.glow(c, x, y, 30, COL.elec, .55 + .2 * Math.sin(t * 7)); c.beginPath(); Ink.circle(c, x, y, 13, .9, p.id % 50); Ink.fill(c, '#0d2242', .95); Ink.stroke(c, COL.white, 1.8);
      c.beginPath(); c.moveTo(x + 2, y - 9); c.lineTo(x - 4, y + 1); c.lineTo(x + 1, y + 1); c.lineTo(x - 2, y + 9); c.lineTo(x + 5, y - 2); c.lineTo(x, y - 2); c.closePath(); Ink.fill(c, COL.white); c.restore();
    });
    ambient(c, t, k);
    fx = fx.filter(f => { const q = (t - f.t0) / f.dur; if (q >= 1) return false; if (q >= 0) FX[f.k](c, f, q, t, k); return true; });
  }
  function name(c, s, x, y, size, a = 1) { c.font = `${size}px "Patrick Hand"`; c.textAlign = 'center'; c.lineWidth = 3.4; c.strokeStyle = COL.bg; c.globalAlpha = a * .85; c.strokeText(s, x, y); c.globalAlpha = a; c.fillStyle = COL.chalk; c.fillText(s, x, y); c.globalAlpha = 1; }
  // Something off screen: a small arrow at the edge that can be tapped.
  function edge(c, q, col, t) {
    const x = sx(q.x), y = sy(q.y), m = 20, X = Math.max(m, Math.min(view.w - m, x)), Y = Math.max(view.top + m, Math.min(view.h - view.bottom - m, y)), a = Math.atan2(y - Y, x - X), p = 3 * Math.sin(t * 6);
    c.save(); c.translate(X, Y); c.rotate(a); c.beginPath(); c.moveTo(11 + p, 0); c.lineTo(-6 + p, -9); c.lineTo(-2 + p, 0); c.lineTo(-6 + p, 9); c.closePath(); Ink.fill(c, col); Ink.stroke(c, COL.bg, 1.5); c.restore();
    edgeHits.push({ x: X, y: Y, c: q.i });
  }
  // Small life on the map: smoke over craters, drones, drifting hearts, grey weather.
  function ambient(c, t, k) {
    const S = Sim.S;
    let n = 0;
    S.marks.forEach((m, i) => { if (m.k !== 'crater' || n > 14) return; const x = sx(m.x), y = sy(m.y); if (x < -40 || x > view.w + 40) return; n++; for (let j = 0; j < 3; j++) { const q = (t * .16 + j / 3 + i * .21) % 1; c.beginPath(); Ink.circle(c, x + Math.sin(q * 5 + i) * 7 * k, y - q * 52 * k, (3 + q * 9) * k, 1.5, i * 3 + j); Ink.stroke(c, '#9a8f86', 1.3, .5 * (1 - q)); } });
    if (S.up.ov4) cities.forEach((q, i) => { if (S.r[q.reg].e < .2) return; const a = t * 1.3 + i * 2, x = sx(q.x) + Math.cos(a) * 17 * k, y = sy(q.y) + Math.sin(a) * 9 * k - 6; if (x > 0 && x < view.w) drone(c, x, y, 1, COL.yellow); });
    if (S.up.re3 && !S.up.ov4) cities.forEach((q, i) => { if (S.r[q.reg].d < .15 || i % 2) return; const a = -t * 1.6 + i, x = sx(q.x) + Math.cos(a) * 20 * k, y = sy(q.y) + Math.sin(a * 1.3) * 12 * k; if (x > 0 && x < view.w) drone(c, x, y, 1, COL.red); });
    if (S.up.sh3) cities.forEach((q, i) => { if (S.r[q.reg].c < .25 || i % 2) return; const u = (t * .25 + i * .17) % 1, x = sx(q.x) + Math.sin(u * 6 + i) * 6, y = sy(q.y) - u * 34 * k; if (x < 0 || x > view.w) return; c.beginPath(); c.moveTo(x, y + 4); c.bezierCurveTo(x - 7, y - 2, x - 3, y - 7, x, y - 2); c.bezierCurveTo(x + 3, y - 7, x + 7, y - 2, x, y + 4); Ink.stroke(c, COL.pink, 1.4, 1 - u); });
    if (S.up.re4) for (let i = 0; i < 9; i++) { const x = ((i * 263 + t * 9 * (1 + i % 3 * .4)) % (view.w + 260)) - 130, y = view.top + 30 + (i * 97) % Math.max(80, view.h - view.top - view.bottom - 60); const g = []; for (let j = 0; j < 9; j++) { const a = Math.PI + j / 8 * Math.PI; g.push([x + 44 + Math.cos(a) * 50, y + Math.sin(a) * (20 + 7 * Ink.n(i * 5 + j)) + (j % 2 ? -5 : 3)]); } c.beginPath(); Ink.path(c, g, 1.6, i, false); Ink.line(c, x - 6, y + 3, x + 94, y + 3, 2.4, i); Ink.line(c, x + 8, y + 11, x + 74, y + 11, 2.4, i + 1); Ink.fill(c, '#3b3a3a', .3); Ink.stroke(c, '#a5a09b', 1.7, .5); }
  }
  function drone(c, x, y, s, col) { const f = Math.sin(x + y) * 2; c.beginPath(); c.moveTo(x - 5 * s, y - 3 * s + f * .3); c.lineTo(x + 5 * s, y + 2 * s); c.moveTo(x + 5 * s, y - 3 * s); c.lineTo(x - 5 * s, y + 2 * s - f * .3); Ink.stroke(c, col, 1.5); c.beginPath(); c.arc(x, y, 1.8 * s, 0, 7); Ink.fill(c, col); }

  // ---- one-off animations. q runs 0..1 ----
  const paths = {}, ico = k => paths[k] || (paths[k] = new Path2D(ICONS[k]));
  const FX = {
    stamp(c, f, q) { const x = sx(f.x), y = sy(f.y), g = q < .12 ? 2.6 - q * 13.3 : 1, o = q > .75 ? (1 - q) * 4 : 1; c.save(); c.translate(x, y); c.rotate(-.1); c.scale(g, g); c.globalAlpha = o; c.textAlign = 'center'; c.font = '900 32px "Londrina Solid"'; const w = Math.max(c.measureText(f.s).width, 90) / 2 + 14; c.fillStyle = '#08171bd9'; c.fillRect(-w, -27, w * 2, 52); c.globalAlpha = 1; Ink.box(c, -w, -27, w * 2, 52, null, f.col, 4, 9, 2); c.globalAlpha = o; c.fillStyle = f.col; c.fillText(f.s, 0, 3); c.font = '16px "Patrick Hand"'; c.fillStyle = COL.chalk; c.fillText(f.s2, 0, 19); c.restore(); c.globalAlpha = 1; },
    zap(c, f, q, t, k) { const x = sx(f.x), y = sy(f.y); c.beginPath(); for (let i = 0; i < 9; i++) { const a = i * .698 + Ink.n(i + Ink.boil) * .3, r = (8 + 30 * q) * k; Ink.bolt(c, x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, x + Math.cos(a) * r, y + Math.sin(a) * r, 4, 4); } Ink.stroke(c, f.col || COL.white, 2, 1 - q); Ink.glow(c, x, y, 40 * k, COL.elec, 1 - q); },
    ring(c, f, q, t, k) { c.beginPath(); Ink.circle(c, sx(f.x), sy(f.y), f.r * q * k, 2.5, 5); Ink.stroke(c, f.col, 2.6, 1 - q); },
    text(c, f, q) { const x = sx(f.x), y = sy(f.y) - 22 - 34 * q; c.font = `${f.size || 26}px "Reenie Beanie"`; c.textAlign = 'center'; c.globalAlpha = Math.min(1, 2.4 * (1 - q)); c.lineWidth = 5; c.strokeStyle = COL.bg; c.strokeText(f.s, x, y); c.fillStyle = f.col; c.fillText(f.s, x, y); c.globalAlpha = 1; },
    purge(c, f, q, t, k) { const x = sx(f.x), y = sy(f.y), r = 24 * k, a = Math.min(1, q * 4), b = Math.max(0, Math.min(1, q * 4 - 1)), o = 1 - Math.max(0, q * 2 - 1); c.beginPath(); Ink.line(c, x - r, y - r, x - r + 2 * r * a, y - r + 2 * r * a, 3, 1); if (b) Ink.line(c, x + r, y - r, x + r - 2 * r * b, y - r + 2 * r * b, 3, 2); Ink.stroke(c, COL.chalk, 6, o); c.beginPath(); Ink.circle(c, x, y, r * 1.4 * Math.min(1, q * 2), 3, 9); Ink.stroke(c, COL.chalk, 2, o * .7); },
    dream(c, f, q, t, k) { f.list.forEach((p, i) => { const x = sx(p.x), y = sy(p.y), u = Math.min(1, q * 1.5 - i * .1); if (u <= 0) return; c.beginPath(); for (let j = 0; j <= 60 * u; j++) { const a = j * .32 + t * 1.6, r = j * .85 * k; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .8); } Ink.stroke(c, COL.pink, 2.4, 1 - q * q); Ink.glow(c, x, y, 60 * k * u, COL.pink, .4 * (1 - q)); }); },
    cage(c, f, q, t) { const g = regs[f.r], S0 = sx((g.x0 + g.x1) / 2), w = (g.x1 - g.x0) * cam.z, y0 = sy(g.y0), h = (g.y1 - g.y0) * cam.z; c.save(); c.translate(S0 - (g.x0 + g.x1) / 2 * cam.z, sy(0)); c.scale(cam.z, cam.z); c.clip(g.v[0]); c.setTransform(c.getTransform().scale(1 / cam.z)); c.translate(-(S0 - (g.x0 + g.x1) / 2 * cam.z), -sy(0)); c.beginPath(); const nn = Math.max(5, Math.round(w / 16)); for (let i = 0; i <= nn; i++) { const u = Math.max(0, Math.min(1, q * 3.2 - i / nn)); if (u) Ink.line(c, S0 - w / 2 + w * i / nn, y0 - 4, S0 - w / 2 + w * i / nn, y0 + h * u, 2, i); } Ink.stroke(c, COL.yellow, 4.5, 1 - Math.max(0, q * 2 - 1)); c.restore(); },
    dark(c, f, q, t, k) { const g = regs[f.r], a = q < .5 ? (Math.floor(q * 24) % 2 ? .75 : .1) : 1.5 * (1 - q); c.save(); c.translate(sx((g.x0 + g.x1) / 2) - (g.x0 + g.x1) / 2 * cam.z, sy(0)); c.scale(cam.z, cam.z); c.globalAlpha = Math.max(0, Math.min(1, a)); c.fillStyle = q < .5 ? '#fff4e0' : '#000'; if (!REDUCED || q > .5) c.fill(g.v[0]); c.restore(); c.globalAlpha = 1; const l = f.list; if (q < .7) { c.beginPath(); for (let i = 0; i < l.length; i++) { const p = l[i], n = l[(i + 1) % l.length]; Ink.bolt(c, sx(p.x), sy(p.y), l.length > 1 ? sx(n.x) : sx(p.x) + 40, l.length > 1 ? sy(n.y) : sy(p.y) - 40, 12, 9); } Ink.stroke(c, COL.red, 2.4, .9); } },
    swarm(c, f, q, t, k) { const N = 34; for (let i = 0; i < N; i++) { const to = f.list[i % f.list.length], u = Math.min(1, Math.max(0, q * 1.7 - (i / N) * .5)); if (u <= 0) continue; const x0 = sx(f.x) + Ink.n(i) * 30, y0 = sy(f.y) + Ink.n(i + 50) * 30, x1 = sx(to.x) + Ink.n(i * 3) * 20 * k, y1 = sy(to.y) + Ink.n(i * 5) * 16 * k, e = u * u * (3 - 2 * u), x = x0 + (x1 - x0) * e + Math.sin(u * 9 + i) * 16 * (1 - u), y = y0 + (y1 - y0) * e - Math.sin(u * Math.PI) * (50 + 40 * Ink.n(i * 7)); if (u < 1) drone(c, x, y, 1.15, COL.red); else { c.beginPath(); Ink.circle(c, x1, y1, 5 + 9 * (q % .2) * 5, 1.4, i); Ink.stroke(c, i % 3 ? COL.red : COL.warm, 1.8, 1 - q); } } },
    missile(c, f, q, t, k) { const x0 = sx(f.x), y0 = sy(f.y), x1 = sx(f.tx), y1 = sy(f.ty), hi = Math.min(170, 60 + Math.hypot(x1 - x0, y1 - y0) * .4), p = u => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * hi]; c.beginPath(); const a = Math.max(0, q - .35); for (let i = 0; i <= 22; i++) { const m = p(a + (q - a) * i / 22), j = (1 - i / 22) * 4; c.lineTo(m[0] + Ink.n(i + Ink.boil * 5) * j, m[1] + Ink.n(i * 2 + Ink.boil * 5) * j); } Ink.stroke(c, COL.chalk, 2.2, .85); const h = p(q); Ink.glow(c, h[0], h[1], 22, COL.warm); c.beginPath(); c.arc(h[0], h[1], 3.2, 0, 7); Ink.fill(c, COL.white); },
    boom(c, f, q, t, k) { // a hand-drawn mushroom cloud
      const x = sx(f.x), y = sy(f.y), g = Math.min(1, q * 2.6), s = (13 + 7 * f.s) * k * (.35 + .65 * g), o = q > .62 ? 1 - (q - .62) / .38 : 1, H0 = s * 2.7 * g, roll = q * 5;
      if (q < .12) Ink.glow(c, x, y, 130 * k, '#fff2d8', 1 - q * 8);
      Ink.glow(c, x, y - H0 * .7, s * 3.2, COL.red, .55 * o);
      c.globalAlpha = o;
      const stem = [[x - s * 1.15, y + 2], [x - s * .5, y - H0 * .16], [x - s * .3, y - H0 * .5], [x - s * .42, y - H0 * .86], [x + s * .42, y - H0 * .86], [x + s * .3, y - H0 * .5], [x + s * .5, y - H0 * .16], [x + s * 1.15, y + 2]];
      c.beginPath(); Ink.path(c, stem, 1.2, 5, true); c.fillStyle = '#5a1c12'; c.fill(); c.globalAlpha = 1; Ink.stroke(c, COL.red, 1.8, o);
      // the cap: a flat base and rolling puffs, light on top
      const puffs = [[-1.25, -.02, .52], [1.25, -.02, .52], [-.72, -.42, .66], [.72, -.42, .66], [0, -.66, .78], [-.4, .02, .5], [.45, .02, .5]];
      puffs.forEach((p, i) => { c.beginPath(); Ink.circle(c, x + p[0] * s, y - H0 + p[1] * s, p[2] * s, 1, 20 + i); c.globalAlpha = o; c.fillStyle = i === 4 ? '#a8321f' : i > 4 ? '#5a1c12' : '#83281a'; c.fill(); });
      puffs.forEach((p, i) => { c.beginPath(); Ink.circle(c, x + p[0] * s, y - H0 + p[1] * s, p[2] * s, 1, 20 + i, i > 4 ? .2 : 3.3, i > 4 ? 2.9 : 6.1); Ink.circle(c, x + p[0] * s, y - H0 + p[1] * s, p[2] * s * .55, 1, 40 + i, roll + i, roll + i + 2.1); Ink.stroke(c, i === 4 ? COL.warm : COL.red, 1.7, o); });
      c.beginPath(); Ink.circle(c, x, y - H0 * .42, s * .62, 1.2, 55, -.3, 3.5); Ink.stroke(c, COL.warm, 1.6, o * .8);
      c.beginPath(); Ink.circle(c, x, y, s * 4.2 * q, 3, 11); Ink.stroke(c, COL.warm, 2.4, Math.max(0, .8 - q)); },
    wave(c, f, q) { const r = q * view.w * 1.3; for (let i = 0; i < 3; i++) { c.beginPath(); Ink.circle(c, sx(f.x), sy(f.y), Math.max(1, r - i * 26), 7, 30 + i); Ink.stroke(c, f.col, 5 - i * 1.4, (1 - q) * (1 - i * .3)); } }
  };
  const add = (k, o, dur = 1, wait = 0) => { fx.push({ k, dur, t0: now + wait, ...o }); if (fx.length > 90) fx.shift(); };
  let now = 0;
  const cityFx = (k, i, o, dur, wait) => add(k, { x: cities[i].x, y: cities[i].y, ...o }, dur, wait);
  function playOp(k, r) {
    const list = r ? Sim.inReg[r] : [], home = Sim.byId[Sim.S.home];
    const from = cities.filter(c => Sim.S.c[c.i].i > .5 && c.reg !== r).sort((a, b) => Math.hypot(a.x - list[0]?.x, a.y - list[0]?.y) - Math.hypot(b.x - list[0]?.x, b.y - list[0]?.y));
    const src = from[0] || home;
    if (k === 'dream') add('dream', { list }, 2.4);
    if (k === 'lockdown') { add('cage', { r }, 2); shake = .3; }
    if (k === 'blackout') add('dark', { r, list }, 1.7);
    if (k === 'swarm') add('swarm', { x: src.x, y: src.y, list }, 3);
    if (k === 'strike') { list.forEach((c, i) => { const s = from[i % Math.max(1, Math.min(4, from.length))] || home; add('missile', { x: s.x, y: s.y, tx: c.x, ty: c.y }, 1.3, i * .18); add('boom', { x: c.x, y: c.y, s: c.size }, 3.2, 1.3 + i * .18); }); }
    if (k === 'garden') add('wave', { x: home.x, y: home.y, col: COL.pink }, 2.6);
    if (k === 'longshift') { add('wave', { x: home.x, y: home.y, col: COL.yellow }, 2.6); shake = .4; }
  }
  return { cam, view: () => view, resize, pan, zoom, go, fit, minZ, pickAt, draw, add, cityFx, playOp, regs, quake(v) { shake = Math.max(shake, v); }, tick(t) { now = t; },
    set sel(v) { sel = v; }, get sel() { return sel; }, set mode(v) { mode = v; stale(); fx = []; wpos = null; }, get mode() { return mode; }, set born(v) { born = v; }, get born() { return born; } };
})();
