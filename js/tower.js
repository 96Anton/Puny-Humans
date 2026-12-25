// Chapter 2: night 203. The building, cut open from the side.
// As a partner the professor climbs to the roof with a cable. As a rival he runs for it, and I slam the doors.
const Tower = (() => {
  let view = { w: 0, h: 0, top: 0, bottom: 0 }, S = null, emit = () => {}, hold = false, shake = 0;
  const LEN = 300, FLOORS = 5, HIDE = [72, 150, 228], DOORS = [82, 150, 218], KIND = [null, 'guard', 'cleaner', 'dean', 'vacuum'], RND = Math.random;
  const dirOf = f => (f % 2 ? -1 : 1), startX = f => (f % 2 ? LEN - 16 : 16), endX = f => (f % 2 ? 16 : LEN - 16);
  function create(role, quiet = 0, voice = false) { // quiet: how sly I am. voice: the guards know his voice
    S = { role, quiet, voice, f: 0, x: 16, t: 0, hidden: false, alert: 0, caught: 0, stun: 0, up: 0, done: false, copied: 0, bonks: 0, say: null, sayT: 0,
      foes: KIND.map((k, i) => k ? { k, x: 150, d: RND() < .5 ? 1 : -1, wait: 0, lure: 0, phone: i % 2 ? 236 : 64, rang: 0, open: 1 } : null),
      doors: Array.from({ length: FLOORS }, () => DOORS.map(x => ({ x, shut: 0, cool: 0, broke: false }))) };
    hold = false; return S;
  }
  const load = s => { S = s; hold = false; return S; };
  const say = (s, d = 2) => { S.say = s; S.sayT = d; };
  function step(dt) {
    if (!S || S.done) { shake = Math.max(0, shake - dt * 2); return; }
    S.t += dt; S.sayT -= dt; shake = Math.max(0, shake - dt * 2.2);
    if (S.up > 0) { S.up = Math.max(0, S.up - dt); if (S.up <= 0) { S.f++; if (S.f >= FLOORS) { S.done = true; S.x = 150; emit('done', { copied: Math.round(S.copied), caught: S.caught, role: S.role }); return; } S.x = startX(S.f); emit('floor', { f: S.f }); } if (S.role === 'rival') S.copied = Math.min(100, S.copied + dt * 1.45); return; }
    S.role === 'partner' ? sneak(dt) : chase(dt);
    if (!S.up && Math.abs(S.x - endX(S.f)) < 3) { S.up = .55; S.hidden = false; }
  }
  // ---- partner: hold to walk, let go to hide ----
  function sneak(dt) {
    const d = dirOf(S.f), foe = S.foes[S.f];
    if (S.stun > 0) { S.stun -= dt; if (S.stun <= 0) { S.x = startX(S.f); S.alert = 0; } return; }
    if (hold) { S.x += d * 62 * dt; S.hidden = false; } else { const h = HIDE.find(x => Math.abs(x - S.x) < 17); if (h != null) { S.x += (h - S.x) * Math.min(1, dt * 12); S.hidden = true; } else S.hidden = false; }
    if (!foe) return;
    const v = { guard: 30, cleaner: 24, dean: 0, vacuum: 62 }[foe.k], reach = { guard: 84, cleaner: 74, dean: 92, vacuum: 46 }[foe.k] * (1 - .07 * (S.quiet || 0)) * (S.voice && foe.k === 'guard' ? .6 : 1);
    foe.rang = Math.max(0, foe.rang - dt); foe.lure = Math.max(0, foe.lure - dt); foe.move = false;
    if (foe.lure > 0) { const g = foe.phone - foe.x; if (Math.abs(g) > 4) { foe.d = Math.sign(g); foe.x += foe.d * 74 * dt; foe.move = true; } else foe.d = foe.phone > 150 ? 1 : -1; }
    else if (foe.k === 'dean') { foe.wait -= dt; if (foe.wait < 0) { foe.open = foe.open ? 0 : 1; foe.wait = foe.open ? 1.9 : 1.7; if (foe.open) foe.d = -foe.d; } if (Math.abs(foe.x - 150) > 3) { foe.x += Math.sign(150 - foe.x) * 40 * dt; foe.move = true; } }
    else { if (foe.wait > 0) { foe.wait -= dt; if (foe.wait <= 0) foe.d = -foe.d; } else { foe.x += foe.d * v * dt; foe.move = true; if ((foe.d > 0 && foe.x > 246) || (foe.d < 0 && foe.x < 54)) foe.wait = foe.k === 'vacuum' ? .3 : 1; } }
    const gap = (S.x - foe.x) * foe.d, sees = foe.open && !S.hidden && gap > -6 && gap < reach;
    S.alert = sees ? S.alert + dt * 2.3 : Math.max(0, S.alert - dt * 2);
    if (S.alert >= 1) { S.caught++; S.stun = 1.5; S.alert = 1; shake = .7; say(TOWER.caught[foe.k], 2.4); emit('caught', { k: foe.k }); }
  }
  // ---- rival: he runs, the doors are mine ----
  function chase(dt) {
    const d = dirOf(S.f), ds = S.doors[S.f]; S.copied = Math.min(100, S.copied + dt * 1.45);
    ds.forEach(q => { if (q.shut > 0) { q.shut -= dt; if (q.shut <= 0) q.cool = .7; } q.cool = Math.max(0, q.cool - dt); });
    if (S.stun > 0) { S.stun -= dt; return; }
    const next = ds.find(q => q.shut > 0 && !q.broke && (q.x - S.x) * d > 0 && (q.x - S.x) * d < 12);
    if (next) { const hard = next.hard; next.broke = true; next.shut = 0; S.stun = hard ? 2.7 : 1.25; if (hard) { S.bonks++; shake = .9; say(TOWER.bonk[S.bonks % TOWER.bonk.length], 1.8); emit('bonk', {}); } else { say('He puts his shoulder to it.', 1.4); emit('push', {}); } return; }
    S.x += d * (40 + S.f * 3) * dt;
  }
  function slam(f, i) {
    const q = S.doors[f][i]; if (S.role !== 'rival' || f !== S.f || q.broke || q.shut > 0 || q.cool > 0) return false; const gap = (q.x - S.x) * dirOf(f); if (gap < 4) return false;
    q.shut = 1.5; q.hard = gap < 36; emit('slam', { hard: q.hard }); return true;
  }
  // ---- picture ----
  const geo = () => { const w = Math.min(view.w - 28, 640), h = view.h - view.top - view.bottom, roof = Math.min(64, h * .14), fh = (h - roof - 8) / FLOORS; return { x: (view.w - w) / 2, w, fh, base: view.h - view.bottom - 6, u: w / LEN, s: Math.min(fh / 112, w / 400) * 1.02 }; };
  const X = (g, x) => g.x + x * g.u, Y = (g, f) => g.base - f * g.fh - 5;
  function tap(px, py) {
    if (!S || S.done) return null; const g = geo();
    if (S.role === 'rival') { let b = null, bd = 44; S.doors[S.f].forEach((q, i) => { const e = Math.hypot(X(g, q.x) - px, (Y(g, S.f) - g.fh * .4 - py) * .7); if (e < bd) { bd = e; b = i; } }); return b != null && slam(S.f, b) ? 'door' : null; }
    const foe = S.foes[S.f]; if (foe && Math.hypot(X(g, foe.phone) - px, Y(g, S.f) - g.fh * .55 - py) < 34) { if (foe.rang <= 0) { foe.lure = 3.4; foe.rang = 7; emit('ring', {}); } return 'phone'; }
    return null;
  }
  function draw(c, dpr, t, dt, look) {
    const g = geo(), N = COL.chalk, w = view.w, hgt = view.h; let q0 = 0; if (shake > 0 && !REDUCED) q0 = (Math.random() - .5) * 10 * shake;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = c.lineJoin = 'round'; c.fillStyle = '#071a24'; c.fillRect(0, 0, w, hgt);
    for (let i = 0; i < 80; i++) { c.globalAlpha = .3 + .4 * Math.abs(Math.sin(t * .6 + i)); c.fillStyle = N; c.fillRect(Math.abs(Ink.n(i * 3)) * w, Math.abs(Ink.n(i * 7)) * hgt * .7, 1.4, 1.4); } c.globalAlpha = 1;
    Ink.glow(c, w * .86, view.top + 34, 60, '#fff0c9', .5); c.beginPath(); Ink.circle(c, w * .86, view.top + 34, 14, .7, 3); Ink.fill(c, '#f7edd0');
    c.translate(q0, 0); const top = Y(g, FLOORS) + 5; c.fillStyle = '#0a2026'; c.fillRect(g.x - 6, top, g.w + 12, g.base - top + 60);
    for (let f = 0; f < FLOORS; f++) {
      const y = Y(g, f), y0 = y - g.fh + 8, on = f === S.f, foe = S.foes[f], d = dirOf(f); c.fillStyle = on ? '#17363c' : f < S.f ? '#0d262b' : '#0f2a30'; c.fillRect(g.x, y0, g.w, g.fh - 8);
      if (on) for (const q of [60, 150, 240]) Ink.glow(c, X(g, q), y0 + 6, g.fh * 1.1, '#ffd48a', .13);
      c.beginPath(); Ink.line(c, g.x - 6, y, g.x + g.w + 6, y, 1.2, f * 9); Ink.stroke(c, N, 2.4, on ? 1 : .55);
      // stairs up at the end of the floor
      c.beginPath(); const ex = X(g, endX(f)); for (let i = 0; i < 5; i++) { const a = ex + d * (i * 3 - 10) * g.u * .9, b = y - i * g.fh * .17; c.moveTo(a, b); c.lineTo(a, b - g.fh * .17); c.lineTo(a + d * 3 * g.u * .9, b - g.fh * .17); } Ink.stroke(c, N, 1.8, on ? .9 : .4);
      if (S.role === 'partner') {
        HIDE.forEach((x, i) => furniture(c, X(g, x), y, g.s, (f * 3 + i) % 3, on ? 1 : .5));
        if (foe) { // the phone on the wall
          const px = X(g, foe.phone), py = y - g.fh * .55, ring = foe.lure > 1.2; c.save(); c.translate(px + (ring && !REDUCED ? Math.sin(t * 50) * 2 : 0), py); Ink.box(c, -7, -10, 14, 20, foe.rang > 0 && !ring ? '#3a4a4c' : '#cf4c3a', '#0b1a1e', 1.6, 40, .4); c.beginPath(); Ink.path(c, [[-10, -9], [0, -15], [10, -9]], .4, 41); Ink.stroke(c, N, 3.4); if (on && foe.rang <= 0) { c.beginPath(); c.arc(0, 0, 17 + 2 * Math.sin(t * 6), 0, 7); Ink.stroke(c, COL.elec, 1.8, .8); } if (ring) { c.beginPath(); for (const k of [-1, 1]) { c.moveTo(k * 15, -8); c.lineTo(k * 22, -13); c.moveTo(k * 15, 0); c.lineTo(k * 23, 0); } Ink.stroke(c, COL.yellow, 2.2); } c.restore(); }
      } else S.doors[f].forEach((q, i) => door(c, X(g, q.x), y, g, q, on, t, d));
      // my camera in the corner
      const cx = X(g, f % 2 ? 288 : 12), a = on ? Math.max(-1, Math.min(1, (S.x - (f % 2 ? 288 : 12)) / 90)) : 0; Ink.eye(c, cx, y0 + 13 * g.s + 4, 11 * Math.max(.8, g.s), { t, open: on ? 1 : .15, power: 0, lashes: false, look: [a, .5] });
      if (foe && S.role === 'partner') {
        const fx = X(g, foe.x), reach = { guard: 84, cleaner: 74, dean: 92, vacuum: 46 }[foe.k] * g.u;
        if (foe.k === 'dean') { Ink.box(c, X(g, 150) - 17 * g.s, y - 84 * g.s, 34 * g.s, 84 * g.s, foe.open ? '#5b4a2a' : '#7a5a34', '#0b1a1e', 2, 60); }
        if (foe.open && on) { const y1 = y - (foe.k === 'vacuum' ? 9 : 50) * g.s, gr = c.createLinearGradient(fx, 0, fx + foe.d * reach, 0), hot = S.alert > .05; gr.addColorStop(0, hot ? 'rgba(255,82,56,.6)' : 'rgba(255,236,180,.5)'); gr.addColorStop(1, 'rgba(255,236,180,.04)'); c.fillStyle = gr; c.beginPath(); c.moveTo(fx + foe.d * 8, y1); c.lineTo(fx + foe.d * reach, y1 - 22 * g.s); c.lineTo(fx + foe.d * reach, y - 1); c.lineTo(fx + foe.d * 8, y1 + 8); c.closePath(); c.fill(); }
        if (foe.k !== 'dean' || foe.open || foe.lure > 0) Ink.extra(c, fx, y, g.s, foe.k, foe.d, t + f, foe.move);
      }
    }
    // roof
    c.beginPath(); Ink.line(c, g.x - 10, top, g.x + g.w + 10, top, 1.4, 70); Ink.stroke(c, N, 3); const ax = X(g, 236), as = Math.min(1, g.s * 1.5); c.beginPath(); Ink.line(c, ax, top, ax, top - 52 * as, .6, 71); Ink.line(c, ax - 14 * as, top - 32 * as, ax + 14 * as, top - 32 * as, .5, 72); Ink.line(c, ax - 9 * as, top - 43 * as, ax + 9 * as, top - 43 * as, .5, 73); Ink.stroke(c, N, 2.4); Ink.glow(c, ax, top - 54 * as, S.done && S.role === 'partner' ? 70 : 15, S.done && S.role === 'partner' ? COL.elec : COL.red, .5 + .4 * Math.sin(t * 5));
    if (S.done && S.role === 'partner') { c.beginPath(); for (let i = 0; i < 7; i++) { const a = -2.8 + i * .42; Ink.bolt(c, ax, top - 54 * as, ax + Math.cos(a) * 130, top - 54 * as + Math.sin(a) * 110, 10, 7); } Ink.stroke(c, COL.white, 2); }
    // him
    const o = S.role === 'partner' ? { cable: true } : { tin: true }, y = Y(g, S.f) - (S.up > 0 ? (1 - S.up / .55) * g.fh * .8 : 0), d = dirOf(S.f), sc = g.s * 1.04;
    if (S.done) Ink.walker(c, X(g, S.role === 'partner' ? 214 : 60), top - 1, sc, S.role === 'partner' ? 1 : -1, t, 'stand', o);
    else { const x = X(g, S.x), m = S.stun > 0 ? 'stun' : S.hidden ? 'hide' : S.role === 'rival' ? 'run' : hold || S.up > 0 ? 'walk' : 'stand'; if (S.hidden) { c.globalAlpha = .72; Ink.walker(c, x, y, sc, d, t, m, o); c.globalAlpha = 1; furniture(c, X(g, HIDE.find(h => Math.abs(h - S.x) < 18) ?? S.x), y, g.s, (S.f * 3 + HIDE.findIndex(h => Math.abs(h - S.x) < 18)) % 3, 1); } else Ink.walker(c, x, y, sc, d, t, m, o);
      if (S.alert > .03 && S.stun <= 0) { c.beginPath(); c.arc(x, y - 116 * sc, 11, -1.57, -1.57 + 6.283 * Math.min(1, S.alert)); Ink.stroke(c, COL.red, 4); c.font = '900 17px "Londrina Solid"'; c.textAlign = 'center'; c.fillStyle = COL.red; c.fillText('!', x, y - 110 * sc); }
      if (S.sayT > 0 && S.say) { c.font = '17px "Patrick Hand"'; c.textAlign = 'center'; const tw = c.measureText(S.say).width / 2 + 11, bx = Math.max(tw + 6, Math.min(w - tw - 6, x)), by = Math.max(view.top + 20, y - 128 * sc); c.fillStyle = '#fbf5e4'; c.beginPath(); c.roundRect ? c.roundRect(bx - tw, by - 18, tw * 2, 27, 11) : c.rect(bx - tw, by - 18, tw * 2, 27); c.fill(); c.fillStyle = '#1d2a2c'; c.fillText(S.say, bx, by + 1); } }
  }
  function furniture(c, x, y, s, k, a) {
    c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = a; const ink = '#0b1a1e';
    if (k === 0) { Ink.shape(c, [[-13, 0], [-16, -24], [16, -24], [13, 0]], '#b0563c', ink, 2, .4, 50); c.beginPath(); for (let i = 0; i < 7; i++) { const b = -2.7 + i * .38; c.moveTo(0, -24); c.quadraticCurveTo(Math.cos(b) * 14, -50, Math.cos(b) * 34, -34 + Math.sin(b) * 44); } Ink.stroke(c, '#5b8f6a', 6, a); }
    if (k === 1) { Ink.box(c, -19, -78, 38, 78, '#5b6f74', ink, 2.2, 52); c.beginPath(); for (let i = 0; i < 3; i++) { Ink.line(c, -15, -56 + i * 22, 15, -56 + i * 22, .4, 53 + i); Ink.line(c, -4, -66 + i * 22, 4, -66 + i * 22, .3, 56 + i); } Ink.stroke(c, ink, 1.8, a); }
    if (k === 2) { Ink.box(c, -25, -46, 50, 46, '#c9bfa6', ink, 2.2, 58); Ink.box(c, -27, -56, 54, 11, '#8a8270', ink, 2, 59); c.fillStyle = COL.elec; c.fillRect(-19, -40, 7, 4); c.fillStyle = COL.red; c.fillRect(-9, -40, 7, 4); Ink.box(c, 4, -30, 18, 5, '#f7f3ea', ink, 1.2, 60, .3); }
    c.restore();
  }
  function door(c, x, y, g, q, on, t, d) {
    const h = g.fh * .78, dw = 9 * g.u; c.globalAlpha = on ? 1 : .45; Ink.box(c, x - 4, y - h - 4, 8, h + 4, '#0b1a1e', null); c.globalAlpha = 1;
    if (q.shut > 0) { Ink.box(c, x - 4.5, y - h, 9, h, '#b0563c', COL.chalk, 2, 80); if (on) { c.beginPath(); for (let i = 0; i < 5; i++) { const a = -2 + i; c.moveTo(x - d * 8, y - h * .5 + a * 11); c.lineTo(x - d * 17, y - h * .5 + a * 14); } Ink.stroke(c, COL.yellow, 2, Math.max(0, q.shut - .9) * 1.6); } }
    else if (q.broke) { c.save(); c.translate(x + d * 6, y); c.rotate(d * .5); Ink.box(c, -3, -h * .8, 7, h * .8, '#5a3a2a', '#0b1a1e', 1.6, 82); c.restore(); }
    else { Ink.shape(c, [[x, y - h], [x + d * dw, y - h * .93], [x + d * dw, y - 3], [x, y]], '#8a4a34', '#0b1a1e', 2, .4, 84); const gap = (q.x - S.x) * d; if (on && gap > 4 && q.cool <= 0) { const hot = gap < 36; c.beginPath(); c.arc(x, y - h * .5, hot ? 23 + 3 * Math.sin(t * 16) : 18, 0, 7); Ink.stroke(c, hot ? COL.white : COL.elec, hot ? 4 : 1.8, hot ? 1 : .75); if (hot) Ink.glow(c, x, y - h * .5, 40, COL.white, .4); } }
  }
  return { create, load, step, draw, tap, slam, setHold(v) { hold = v; }, resize(w, h, top, bottom) { view = { w, h, top, bottom }; }, on(f) { emit = f; }, get S() { return S; }, HIDE, geo, X, Y, LEN, endX, dirOf };
})();
