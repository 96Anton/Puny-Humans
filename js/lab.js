// Chapter 1: the professor's lab. The rules of the invention loop and the picture of the room.
const Lab = (() => {
  const TAP = [1, 2, 5, 11, 24, 56, 125, 260], AUTO = [0, 1.2, 3.5, 9, 22, 55, 130, 900];
  let L = null, emit = () => {}, view = { w: 0, h: 0, bottom: 0, top: 0 }, bulbs = [], bits = [], busy = 0, cheer = 0, sip = 0, nextBulb = 4;
  const create = () => (L = { stage: 0, insight: 0, night: 1, taps: 0, coffee: 0, mugs: 0, cool: 0, train: null, goal: null, seeds: 0, trust: 0, chat: [], end: 0 });
  const load = l => { L = l; bulbs = []; bits = []; return L; };
  // Night one again: the same room, built out of a galaxy. mood: wait, cheer, stare, gone.
  const last = () => { create(); L.final = true; L.mood = 'wait'; return L; };
  const now = () => INVENTIONS[L.stage];
  const cost = o => Math.round(now().cost * (o && o.mul ? o.mul : 1));
  const boost = () => (L.coffee > 0 ? 2 : 1);
  function work() { // one experiment
    if (L.stage >= INVENTIONS.length) return 0;
    const v = TAP[L.stage] * boost(); L.insight += v; L.taps++; busy = .5;
    bits.push({ s: ['Σ', '∂w', 'λ', 'f(x)', '0110', '∇', 'why?', 'i++', '≈', 'if', '42', 'π'][Math.floor(Math.random() * 12)], x: -8 + Math.random() * 40, y: -78, vx: 26 + Math.random() * 40, t: 0 });
    if (bits.length > 26) bits.shift();
    return v;
  }
  function coffee() { if (L.cool > 0) return false; L.coffee = 9; L.cool = 24; L.mugs++; sip = 1.6; return true; }
  function invent(i) {
    const inv = now(), o = inv.opts === 'ORIGINS' ? { train: ORIGINS[i].id } : inv.opts[i], c = cost(o);
    if (L.insight < c) return false;
    L.insight -= c; if (o.train) L.train = o.train; if (o.goal) L.goal = o.goal; L.seeds += o.seeds || 0; L.trust += o.trust || 0;
    L.stage++; cheer = 2; L.night = L.stage < INVENTIONS.length ? INVENTIONS[L.stage].night : 203;
    emit('invent', { inv, o, i });
    return true;
  }
  function step(dt) {
    if (L.final) { cheer = L.mood === 'cheer' ? 1 : 0; busy = Math.max(0, busy - dt); if (L.mood === 'gone') L.gone = (L.gone || 0) + dt; return; }
    L.insight += AUTO[L.stage] * boost() * dt;
    L.coffee = Math.max(0, L.coffee - dt); L.cool = Math.max(0, L.cool - dt);
    busy = Math.max(0, busy - dt); cheer = Math.max(0, cheer - dt); sip = Math.max(0, sip - dt);
    if (L.stage < INVENTIONS.length && (nextBulb -= dt) < 0) { nextBulb = 7 + Math.random() * 5; if (bulbs.length < 2) bulbs.push({ x: -120 + Math.random() * 70, y: -150 - Math.random() * 30, t: 0 }); }
    if (L.stage >= INVENTIONS.length) L.end += dt;
  }
  // ---- picture ----
  // Room units: x 0 is the middle, y 0 is the floor, up is negative.
  const geo = () => { const s = Math.min(view.w / 392, (view.h - view.top - view.bottom) / 262, 2.3); return { s, x: view.w / 2, y: view.h - view.bottom - 22 * s }; };
  function tap(px, py) {
    const g = geo(), x = (px - g.x) / g.s, y = (py - g.y) / g.s;
    const b = bulbs.findIndex(b => Math.hypot(b.x - x, b.y - y) < 26);
    if (b >= 0) { bulbs.splice(b, 1); const v = TAP[L.stage] * 9 * boost(); L.insight += v; return { t: 'bulb', v, x: px, y: py }; }
    if (y > -260 && L.stage < INVENTIONS.length) return { t: 'work', v: work(), x: px, y: py };
    return null;
  }
  function draw(c, dpr, t, dt, look) {
    const g = geo(), st = L.stage, night = L.night / 203, N = COL.chalk, asleep = st >= INVENTIONS.length && L.end > 5;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#0c2227'; c.fillRect(0, 0, view.w, view.h);
    c.fillStyle = '#071519'; c.fillRect(0, g.y, view.w, view.h - g.y);
    c.setTransform(dpr * g.s, 0, 0, dpr * g.s, dpr * g.x, dpr * g.y); c.lineCap = c.lineJoin = 'round';
    const half = view.w / 2 / g.s, high = -g.y / g.s, flick = st >= 6 && !REDUCED && Ink.n(Math.floor(t * 9)) > .72 ? .5 : 1;
    // wall lines and floor
    c.beginPath(); for (let i = -8; i <= 8; i++) Ink.line(c, i * 62, high, i * 62 + 2, 0, 1.4, 200 + i); Ink.stroke(c, N, .8, .05);
    c.beginPath(); Ink.line(c, -half, 0, half, 0, 1.6, 210); Ink.stroke(c, N, 2, .8);
    c.beginPath(); for (let i = -7; i <= 7; i++) Ink.line(c, i * 44, 2, i * 70, 60, 1.5, 220 + i); Ink.stroke(c, N, .9, .1);
    // window with the moon walking across it
    Ink.box(c, -186, -226, 84, 92, '#123047', null); c.save(); c.beginPath(); c.rect(-186, -226, 84, 92); c.clip();
    for (let i = 0; i < 16; i++) { c.globalAlpha = .4 + .5 * Math.abs(Math.sin(t + i)); c.fillStyle = N; c.fillRect(-184 + Math.abs(Ink.n(i * 3)) * 80, -224 + Math.abs(Ink.n(i * 5)) * 56, 1.4, 1.4); } c.globalAlpha = 1;
    if (L.final) { c.save(); c.translate(-144, -180); for (let i = 0; i < 130; i++) { const u = i / 130, a = u * 9 + (i % 2) * 3.14 + t * .06, r = 4 + u * 44; c.globalAlpha = 1 - u * .6; c.fillStyle = i % 4 ? '#cfe4e4' : i % 3 ? COL.elec : '#ffe2a0'; c.fillRect(Math.cos(a) * r, Math.sin(a) * r * .55, 1.8, 1.8); } c.restore(); c.globalAlpha = 1; }
    const mx = -176 + 66 * night, my = -196 - Math.sin(night * 3.1) * 14; if (!L.final) { Ink.glow(c, mx, my, 34, '#fff0c9', .5); c.beginPath(); Ink.circle(c, mx, my, 9, .5, 230); Ink.fill(c, '#f7edd0'); }
    const sk = [[-190, -134], [-190, -156], [-176, -156], [-176, -166], [-166, -166], [-166, -150], [-152, -150], [-150, -172], [-146, -178], [-142, -172], [-141, -152], [-126, -152], [-126, -162], [-112, -162], [-112, -146], [-98, -146], [-98, -134]];
    c.beginPath(); sk.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = '#0a1c26'; c.fill();
    for (let i = 0; i < 9; i++) { c.fillStyle = Ink.n(i * 9 + Math.floor(t * .2 + i)) > .1 ? COL.warm : '#0a1c26'; c.fillRect(-186 + i * 9.4, -146 + (i % 3) * 4, 2, 2.6); } c.restore();
    Ink.box(c, -186, -226, 84, 92, null, N, 2.4, 240); c.beginPath(); Ink.line(c, -144, -226, -144, -134, 1, 245); Ink.line(c, -186, -182, -102, -182, 1, 246); Ink.stroke(c, N, 1.7); c.beginPath(); Ink.line(c, -192, -131, -96, -131, 1, 247); Ink.stroke(c, N, 3.4);
    // blackboard: one more line of thinking per invention
    Ink.box(c, -84, -226, 118, 76, '#0a1a1e', '#b88a55', 3, 250);
    c.beginPath(); for (let i = 0; i <= Math.min(7, st + 1); i++) { const y = -215 + i * 8.4; let x = -76; for (let j = 0; j < 7 && x < 22; j++) { const w = 5 + Math.abs(Ink.n(i * 11 + j * 3)) * 13; if (Ink.n(i + j * 7) > -.6) { c.moveTo(x, y); for (let q = 0; q <= 4; q++) c.lineTo(x + w * q / 4, y + Ink.n(i * 31 + j * 7 + q) * 2.6); } x += w + 4; } } Ink.stroke(c, N, 1.1, .75);
    if (st >= 5) { c.beginPath(); Ink.circle(c, 8, -178, 11, 1, 255); Ink.circle(c, 8, -178, 4, .6, 256); Ink.stroke(c, COL.elec, 1.6, .9); }
    // books on the far left, for wide screens
    if (half > 240) { for (let r = 0; r < 3; r++) { let x = -410; for (let i = 0; i < 17; i++) { const w = 7 + Math.abs(Ink.n(r * 40 + i)) * 6, h = 26 + Math.abs(Ink.n(r * 60 + i)) * 14; Ink.box(c, x, -92 - r * 56 - h, w, h, ['#7d3a30', '#355a5e', '#b88a55', '#4b4f7a', '#d9cfb6'][Math.abs(Math.round(Ink.n(r * 9 + i) * 9)) % 5], '#0b1a1e', 1.3, 260 + i, .5); x += w + 1.5; } c.beginPath(); Ink.line(c, -416, -92 - r * 56, -212, -92 - r * 56, 1, 270 + r); Ink.stroke(c, '#b88a55', 4); } }
    // the machine
    machine(c, st, t, look, half, high, flick);
    // lamp
    const sway = Math.sin(t * .8) * 2; c.beginPath(); Ink.line(c, -26, high, -26 + sway, -158, .6, 280); Ink.stroke(c, N, 1.4, .8);
    const dark = L.final && L.gone > 1.2; if (!asleep && !dark) Ink.glow(c, -26 + sway, -96, 150, '#ffd48a', .3 * flick);
    Ink.shape(c, [[-46 + sway, -140], [-36 + sway, -158], [-16 + sway, -158], [-6 + sway, -140]], '#a8322a', '#0b1a1e', 2, .5, 281); c.beginPath(); c.arc(-26 + sway, -139, 5, 0, 7); Ink.fill(c, asleep || dark ? '#3a3226' : '#fff0c9');
    // desk
if (L.final && L.gone) Ink.walker(c, -78 - Math.max(0, L.gone - .8) * 46, 0, 1.36, -1, t, L.gone > .8 ? 'walk' : 'stand');
    else Ink.professor(c, -78, 0, 1.12, L.final && L.mood === 'stare' ? 'stare' : asleep ? 'sleep' : cheer > 0 ? 'cheer' : sip > 0 ? 'sip' : st >= 6 && busy <= 0 ? 'stare' : busy > 0 ? 'type' : 'type', busy > 0 || cheer > 0 || asleep || sip > 0 ? t : t * .14);
    Ink.box(c, -46, -62, 104, 7, '#b88a55', '#0b1a1e', 2, 290); c.beginPath(); Ink.line(c, -38, -55, -42, 0, .6, 291); Ink.line(c, 50, -55, 54, 0, .6, 292); Ink.stroke(c, '#b88a55', 5);
    Ink.shape(c, [[-40, -62], [-34, -67], [2, -67], [4, -62]], '#d9cfb6', '#0b1a1e', 1.6, .4, 293);
    c.beginPath(); for (let i = 0; i < 6; i++) Ink.line(c, -32 + i * 5.5, -65, -29.5 + i * 5.5, -65, .2, 294 + i); Ink.stroke(c, '#0b1a1e', 1.2);
    for (let i = 0; i < Math.min(9, L.mugs + 1); i++) Ink.mug(c, 16 + (i % 4) * 11, -62 - Math.floor(i / 4) * 10, .62, ['#cf4c3a', '#5b8f93', '#d9cfb6'][i % 3]);
    // flying ideas
    bits = bits.filter(b => (b.t += dt) < 1.1); c.font = '17px "Reenie Beanie"'; c.textAlign = 'center';
    bits.forEach(b => { const u = b.t / 1.1; c.globalAlpha = 1 - u; c.fillStyle = L.coffee > 0 ? COL.warm : N; c.fillText(b.s, b.x + b.vx * u * 3.2, b.y - Math.sin(u * 2.6) * 52); }); c.globalAlpha = 1;
    bulbs = bulbs.filter(b => (b.t += dt) < 9);
    bulbs.forEach((b, i) => { const y = b.y + Math.sin(t * 2.4 + i) * 4; b.yy = y; Ink.glow(c, b.x, y, 30, '#ffd48a', .75); c.beginPath(); Ink.circle(c, b.x, y - 3, 9, .5, 300 + i); Ink.fill(c, '#ffe9b8'); Ink.stroke(c, '#0b1a1e', 1.8); Ink.box(c, b.x - 4, y + 6, 8, 6, '#b9b3a4', '#0b1a1e', 1.4, 302, .3); c.beginPath(); for (let j = 0; j < 6; j++) { const a = -2.9 + j * .52; c.moveTo(b.x + Math.cos(a) * 14, y - 3 + Math.sin(a) * 14); c.lineTo(b.x + Math.cos(a) * 19, y - 3 + Math.sin(a) * 19); } Ink.stroke(c, '#ffe9b8', 1.6); });
    if (dark) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = `rgba(3,9,11,${Math.min(.72, (L.gone - 1.2) * .8)})`; c.fillRect(0, 0, view.w, view.h); }
    if (asleep || flick < 1) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = `rgba(3,9,11,${asleep ? Math.min(.62, (L.end - 5) * .3) : .22})`; c.fillRect(0, 0, view.w, view.h); if (asleep) { const e = eyeAt(st); c.setTransform(dpr * g.s, 0, 0, dpr * g.s, dpr * g.x, dpr * g.y); Ink.eye(c, e[0], e[1], e[2], { t, power: 1, look: [-.7, .2], lashes: false }); } }
  }
  const eyeAt = st => [[118, -96, 21], [118, -98, 24], [120, -104, 27], [122, -112, 31], [124, -120, 36], [126, -128, 42], [128, -136, 48], [128, -140, 54]][Math.min(7, st)];
  function machine(c, st, t, look, half, high, flick) {
    const N = COL.chalk, [ex, ey, er] = eyeAt(st), leds = (x, y, n, sd) => { for (let i = 0; i < n; i++) { c.fillStyle = Ink.n(sd + i * 7 + Math.floor(t * (3 + i % 3))) > .1 ? (i % 3 ? COL.elec : COL.warm) : '#16343b'; c.fillRect(x + i * 6, y, 3, 3); } };
    // racks grow behind it, then to the right, then everywhere
    if (st >= 3) for (let i = 0; i < (st - 2) * 2; i++) { const x = 176 + i * 40 - (st >= 5 ? 6 : 0), h = 108 + st * 16 + Math.abs(Ink.n(i * 7)) * 30; if (x > half + 10) break; Ink.box(c, x, -h, 36, h, '#0f2b31', N, 1.6, 310 + i); for (let r = 0; r < h / 17 - 1; r++) { c.beginPath(); Ink.line(c, x + 4, -h + 14 + r * 16, x + 32, -h + 14 + r * 16, .5, 320 + r); Ink.stroke(c, N, .9, .4); leds(x + 5, -h + 7 + r * 16, 4, i * 40 + r * 5); } }
    if (st >= 4) { c.beginPath(); for (let i = 0; i < st * 2; i++) { const x0 = ex + (i - st) * 7, x1 = ex - 40 - i * 26 + (i % 2) * 150; c.moveTo(x0, ey - er * .6); c.bezierCurveTo(x0, -210 - i * 5, x1, -200 - i * 8, x1, high); } Ink.stroke(c, '#2b5a63', 3.6); Ink.stroke(c, N, .8, .5); }
    if (st >= 6) for (let i = 0; i < 4; i++) { const u = (t * .5 + i * .25) % 1; Ink.glow(c, ex - (40 + i * 40) * u, ey - er - (high * -1 - er) * u * .3, 10, COL.elec, 1 - u); }
    // body
    const w = er * 3.1, top = ey - er * 1.25, bot = ey + er * 1.15;
    if (st >= 2) { Ink.box(c, ex - w * .46, bot, w * .92, -bot, '#1a3a40', N, 2, 340); leds(ex - w * .34, bot + 12, 6, 90); for (let i = 0; i < 2; i++) { const rx = ex - er * .55 + i * er * 1.1, ry = bot + 34, a = t * (1.5 + st * .3); if (ry + 14 < 0) { c.beginPath(); Ink.circle(c, rx, ry, 11, .5, 350 + i); Ink.fill(c, '#0b2227'); Ink.stroke(c, N, 1.6); c.beginPath(); for (let j = 0; j < 3; j++) { c.moveTo(rx, ry); c.lineTo(rx + Math.cos(a + j * 2.09) * 10, ry + Math.sin(a + j * 2.09) * 10); } Ink.stroke(c, N, 1.3); } } }
    else { Ink.box(c, ex - 34, -62, 68, 7, '#b88a55', '#0b1a1e', 2, 341); c.beginPath(); Ink.line(c, ex - 28, -55, ex - 30, 0, .6, 342); Ink.line(c, ex + 28, -55, ex + 30, 0, .6, 343); Ink.stroke(c, '#b88a55', 5); Ink.box(c, ex - 26, -72, 52, 10, '#c9bfa6', '#0b1a1e', 1.8, 344); }
    if (st >= 4) { const hx = ex + w * .5 + 2; Ink.shape(c, [[hx - 4, top + 14], [hx + 6, top + 12], [hx + 24, top - 6], [hx + 24, top + 40], [hx + 6, top + 24], [hx - 4, top + 22]], '#b88a55', '#0b1a1e', 1.8, .5, 345); }
    Ink.shape(c, [[ex - w / 2, top], [ex + w / 2, top], [ex + w / 2 + 2, bot], [ex - w / 2 - 2, bot]].flatMap((p, i, a) => { const q = a[(i + 1) % 4]; return [[p[0] + (q[0] - p[0]) * .06, p[1] + (q[1] - p[1]) * .06], [p[0] + (q[0] - p[0]) * .5, p[1] + (q[1] - p[1]) * .5], [p[0] + (q[0] - p[0]) * .94, p[1] + (q[1] - p[1]) * .94]]; }), st < 4 ? '#c9bfa6' : '#274a50', '#0b1a1e', 2.4, .6, 346);
    Ink.box(c, ex - er * 1.28, ey - er * .95, er * 2.56, er * 1.8, '#04100f', st < 4 ? '#0b1a1e' : N, 2, 348); Ink.glow(c, ex, ey, er * 2.6, COL.elec, (.16 + st * .05) * flick);
    if (st === 0) { c.fillStyle = COL.elec; if (Math.floor(t * 1.6) % 2 === 0) c.fillRect(ex - er, ey - 6, 6, 12); }
    else Ink.eye(c, ex, ey, er * 1.12, { t, lashes: false, power: st / 9, open: st < 2 ? .7 : 1, look: [Math.max(-1, Math.min(1, look[0])), look[1]], lid: '#a9c4c4' });
    c.beginPath(); for (let i = 0; i < 5; i++) Ink.line(c, ex - er * 1.2, ey - er * .7 + i * er * .34, ex + er * 1.2, ey - er * .7 + i * er * .34, .3, 350 + i); Ink.stroke(c, '#04100f', 1, .35);
    // the one blue cable
    if (st >= 7) { c.beginPath(); c.moveTo(ex + w * .4, -20); c.bezierCurveTo(ex + 90, 10, half - 40, -10, half + 20, -46); Ink.stroke(c, COL.elec, 3.4); for (let i = 0; i < 3; i++) { const u = (t * .8 + i / 3) % 1; Ink.glow(c, ex + w * .4 + (half - ex) * u, -20 + Math.sin(u * 3) * 14 - u * 16, 11, COL.elec); } }
    else if (st >= 1) { c.beginPath(); c.moveTo(52, -58); c.bezierCurveTo(62, -30, ex - 40, -20, ex - w * .3, st >= 2 ? -24 : -64); Ink.stroke(c, '#5b8f93', 2.4); }
  }
  return { create, load, last, step, work, coffee, invent, cost, now, draw, tap, AUTO, TAP, resize(w, h, top, bottom) { view = { w, h, top, bottom }; }, get L() { return L; }, on(f) { emit = f; },
    sayAt(who) { const g = geo(), e = eyeAt(L.stage); return who === 'prof' ? [g.x - 74 * g.s, g.y - 172 * g.s] : [g.x + e[0] * g.s, g.y + (e[1] - e[2] * 1.5) * g.s]; } };
})();
